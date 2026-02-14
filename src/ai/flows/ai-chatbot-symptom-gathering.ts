'use server';
/**
 * @fileOverview A Genkit flow for DermSight's AI chatbot triage.
 * It gathers symptom information from the user through a guided conversation.
 * The flow processes the current state of gathered information and the user's latest input,
 * then determines the next question to ask or finalizes the symptom gathering process.
 *
 * - aiChatbotSymptomGathering - A function that handles the conversational symptom gathering process.
 * - ChatbotSymptomGatheringInput - The input type for the aiChatbotSymptomGathering function.
 * - ChatbotSymptomGatheringOutput - The return type for the aiChatbotSymptomGathering function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Input Schema: Represents the accumulated state of the conversation
const ChatbotSymptomGatheringInputSchema = z.object({
  symptomDescription: z.string().optional().nullable().describe('The user\u0027s initial description of their symptom.'),
  areaOfInterest: z.string().optional().nullable().describe('Whether the symptom relates to haircare or skincare. Expected values: "haircare", "skincare", "both", or "neither".'),
  skinOrScalpType: z.string().optional().nullable().describe('The user\u0027s skin type (e.g., "dry", "oily", "combination", "sensitive") or scalp type.'),
  symptomOnset: z.string().optional().nullable().describe('When the symptom started (e.g., "2 days ago", "a week ago", "last month").'),
  painItchSpread: z.string().optional().nullable().describe('Description of whether the symptom is painful, itchy, or spreading (e.g., "painful and itchy", "not spreading", "mildly itchy").'),
  feverAllergies: z.string().optional().nullable().describe('Information about any fever or known allergies (e.g., "no fever", "allergic to peanuts", "mild fever recently").'),
  lastUserMessage: z.string().optional().nullable().describe('The last message provided by the user in the conversation. Use this to update one of the above fields if applicable.'),
});
export type ChatbotSymptomGatheringInput = z.infer<typeof ChatbotSymptomGatheringInputSchema>;

// Output Schema: The AI's response and updated conversation state
const ChatbotSymptomGatheringOutputSchema = z.object({
  aiResponse: z.string().describe('The AI\u0027s response, either a question or the final summary of gathered information.'),
  nextQuestionIdentifier: z.enum([
    'SYMPTOM_DESCRIPTION',
    'AREA_OF_INTEREST',
    'SKIN_OR_SCALP_TYPE',
    'SYMPTOM_ONSET',
    'PAIN_ITCH_SPREAD',
    'FEVER_ALLERGIES',
    'COMPLETE'
  ]).describe('An identifier indicating what type of information the AI is currently asking for, or "COMPLETE" if gathering is done.'),
  gatheredInfo: z.object({
    symptomDescription: z.string().optional().nullable().describe('The user\u0027s initial description of their symptom.'),
    areaOfInterest: z.string().optional().nullable().describe('Whether the symptom relates to haircare or skincare.'),
    skinOrScalpType: z.string().optional().nullable().describe('The user\u0027s skin type or scalp type.'),
    symptomOnset: z.string().optional().nullable().describe('When the symptom started.'),
    painItchSpread: z.string().optional().nullable().describe('Description of whether the symptom is painful, itchy, or spreading.'),
    feverAllergies: z.string().optional().nullable().describe('Information about any fever or known allergies.'),
  }).describe('The information successfully gathered and parsed by the AI so far.'),
  isConversationComplete: z.boolean().describe('True if all necessary information has been gathered.'),
  disclaimer: z.string().describe('The medical disclaimer to be displayed to the user.'),
});
export type ChatbotSymptomGatheringOutput = z.infer<typeof ChatbotSymptomGatheringOutputSchema>;

const SYMPTOM_GATHERING_DISCLAIMER = "This is AI-generated guidance, not a medical diagnosis.";

// Wrapper function for the flow
export async function aiChatbotSymptomGathering(
  input: ChatbotSymptomGatheringInput
): Promise<ChatbotSymptomGatheringOutput> {
  return chatbotSymptomGatheringFlow(input);
}

// Prompt definition
const symptomGatheringPrompt = ai.definePrompt({
  name: 'symptomGatheringPrompt',
  input: { schema: ChatbotSymptomGatheringInputSchema },
  output: { schema: ChatbotSymptomGatheringOutputSchema },
  prompt: `You are an AI medical assistant for DermSight, a multimodal triage platform. Your goal is to gather comprehensive information about a user's visible symptoms to help generate a risk and urgency summary.
You MUST NOT diagnose or provide medical advice. You only provide AI-based guidance and urgency suggestions.

Here is the information gathered so far, represented as a JSON object. Fields that are null or missing indicate information that needs to be gathered:
{{{JSON input}}}

The user's last message, which may contain new information, is: "{{{lastUserMessage}}}"

Your task is to:
1.  **Parse and Update gatheredInfo**: Start by populating the 'gatheredInfo' object in the output with all the non-null fields from the 'input' object. Then, analyze the 'lastUserMessage' and, if it provides new information for a field that is currently null or can be clarified, update that specific field within 'gatheredInfo'. Ensure that 'gatheredInfo' always reflects the most complete and up-to-date set of parsed information.
2.  **Determine Next Question**: Based on the *updated* 'gatheredInfo', identify the *first* piece of information that is still missing (i.e., null or undefined).
3.  **Formulate Response**:
    *   If information is still missing, formulate a polite and concise question to gather the next piece of information.
    *   If all required information (symptomDescription, areaOfInterest, skinOrScalpType, symptomOnset, painItchSpread, feverAllergies) has been gathered, generate a summary of all collected information and state clearly that the information gathering is complete.
4.  **Set Status**: Set 'isConversationComplete' to true if all information is gathered, otherwise false. Set 'nextQuestionIdentifier' to match the missing field or 'COMPLETE'.
5.  **Include Disclaimer**: Always include the exact disclaimer "${SYMPTOM_GATHERING_DISCLAIMER}" in the 'disclaimer' field.

Follow the question order strictly if multiple fields are missing:
1.  **symptomDescription**: "Welcome to DermSight! Please describe your visible symptom in detail."
2.  **areaOfInterest**: "Thank you. Is this symptom primarily related to haircare or skincare?"
3.  **skinOrScalpType**: "Understood. What is your general skin type (e.g., dry, oily, combination, sensitive) or scalp type?"
4.  **symptomOnset**: "When did you first notice this symptom? Please provide as much detail as you can about when it started."
5.  **painItchSpread**: "Can you describe the symptom's characteristics? Is it painful or itchy? Is it spreading on your body?"
6.  **feverAllergies**: "Lastly, do you have any fever or known allergies that might be relevant?"

Your output MUST be a JSON object conforming to the `ChatbotSymptomGatheringOutputSchema`. Do not include any other text outside the JSON object.
When extracting values for `areaOfInterest`, try to map to "haircare", "skincare", "both", or "neither".
For `skinOrScalpType`, try to extract common types like "dry", "oily", "combination", "sensitive".
For other fields, just capture the user's description.
`,
});

// Genkit Flow definition
const chatbotSymptomGatheringFlow = ai.defineFlow(
  {
    name: 'aiChatbotSymptomGathering',
    inputSchema: ChatbotSymptomGatheringInputSchema,
    outputSchema: ChatbotSymptomGatheringOutputSchema,
  },
  async (input) => {
    // The prompt is designed to directly produce the output schema.
    const { output } = await symptomGatheringPrompt(input);

    if (!output) {
      throw new Error('AI did not return a valid output for symptom gathering.');
    }

    // Ensure the disclaimer is always present and correct.
    output.disclaimer = SYMPTOM_GATHERING_DISCLAIMER;

    return output;
  }
);
