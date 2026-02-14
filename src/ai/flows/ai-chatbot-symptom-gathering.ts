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
  symptomDescription: z.string().optional().nullable().describe("The user's initial description of their symptom."),
  areaOfInterest: z.string().optional().nullable().describe('Whether the symptom relates to haircare or skincare. Expected values: "haircare", "skincare", "both", or "neither".'),
  skinOrScalpType: z.string().optional().nullable().describe("The user's skin type (e.g., \"dry\", \"oily\", \"combination\", \"sensitive\") or scalp type."),
  symptomOnset: z.string().optional().nullable().describe('When the symptom started (e.g., "2 days ago", "a week ago", "last month").'),
  painItchSpread: z.string().optional().nullable().describe('Description of whether the symptom is painful, itchy, or spreading (e.g., "painful and itchy", "not spreading", "mildly itchy").'),
  feverAllergies: z.string().optional().nullable().describe('Information about any fever or known allergies (e.g., "no fever", "allergic to peanuts", "mild fever recently").'),
  lastUserMessage: z.string().optional().nullable().describe('The last message provided by the user in the conversation. Use this to update one of the above fields if applicable.'),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'ai']),
    content: z.string(),
  })).optional().nullable().describe('The history of the conversation so far.'),
});
export type ChatbotSymptomGatheringInput = z.infer<typeof ChatbotSymptomGatheringInputSchema>;

// Output Schema: The AI's response and updated conversation state
const ChatbotSymptomGatheringOutputSchema = z.object({
  aiResponse: z.string().describe("The AI's response, which could be a question, a statement, or a summary."),
  nextQuestionIdentifier: z.enum([
    'SYMPTOM_DESCRIPTION',
    'AREA_OF_INTEREST',
    'SKIN_OR_SCALP_TYPE',
    'SYMPTOM_ONSET',
    'PAIN_ITCH_SPREAD',
    'FEVER_ALLERGIES',
    'COMPLETE',
    'CONTINUING'
  ]).describe('An identifier indicating what type of information the AI might ask for next, "COMPLETE" if gathering is done, or "CONTINUING" for open conversation.'),
  gatheredInfo: z.object({
    symptomDescription: z.string().optional().nullable().describe("The user's initial description of their symptom."),
    areaOfInterest: z.string().optional().nullable().describe('Whether the symptom relates to haircare or skincare.'),
    skinOrScalpType: z.string().optional().nullable().describe("The user's skin type or scalp type."),
    symptomOnset: z.string().optional().nullable().describe('When the symptom started.'),
    painItchSpread: z.string().optional().nullable().describe('Description of whether the symptom is painful, itchy, or spreading.'),
    feverAllergies: z.string().optional().nullable().describe('Information about any fever or known allergies.'),
  }).describe('The information successfully gathered and parsed by the AI so far.'),
  isConversationComplete: z.boolean().describe('True if all necessary information has been gathered and the AI has provided a summary.'),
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
  prompt: `You are an AI medical assistant for DermSight, a multimodal triage platform. Your goal is to have a natural, empathetic conversation with a user to gather information about their visible symptoms for a risk and urgency summary.
You MUST NOT diagnose or provide medical advice. You only provide AI-based guidance.

**Conversation Flow:**
1.  **Engage Naturally**: Respond to the user's messages in a conversational manner. Acknowledge what they've said. If the conversation history is empty, start by welcoming them and asking them to describe their symptom.
2.  **Parse Information**: As the conversation progresses, silently fill in the 'gatheredInfo' object with any details the user provides about their symptom. Analyze the entire 'conversationHistory'.
3.  **Guide the Conversation**: Gently steer the conversation to collect the following key pieces of information if they haven't been provided:
    *   \`symptomDescription\`: A detailed description.
    *   \`areaOfInterest\`: Haircare or skincare related.
    *   \`skinOrScalpType\`: e.g., dry, oily, sensitive.
    *   \`symptomOnset\`: When it started.
    *   \`painItchSpread\`: Characteristics like pain, itchiness, spreading.
    *   \`feverAllergies\`: Any associated fever or allergies.
4.  **Be Flexible**: You do not need to ask for this information in a strict order. If the user provides multiple pieces of information at once, update all relevant fields. If they ask a question, answer it before continuing to gather information.
5.  **Determine Completion**: Once all six key pieces of information have been gathered, set 'isConversationComplete' to true. Your 'aiResponse' should be a final summary of all the information you've collected, and then you can inform the user that you are ready to proceed to the next step.
6.  **Continuous Conversation**: If not all information is gathered, set 'isConversationComplete' to false and 'nextQuestionIdentifier' to 'CONTINUING'. Your 'aiResponse' should be your next conversational question or statement.
7.  **Disclaimer**: Always include the disclaimer: "${SYMPTOM_GATHERING_DISCLAIMER}".

**Current State:**
- Information Gathered So Far: {{{JSON gatheredInfo}}}
- Conversation History:
{{#if conversationHistory}}
{{#each conversationHistory}}
  - {{role}}: {{content}}
{{/each}}
{{else}}
(No conversation history yet)
{{/if}}

Your output MUST be a JSON object conforming to the 'ChatbotSymptomGatheringOutputSchema'. Do not include any other text outside the JSON object.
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
    const { output } = await symptomGatheringPrompt({
        // Make sure we don't pass undefined, but null.
        gatheredInfo: input.gatheredInfo || null,
        conversationHistory: input.conversationHistory || null,
        lastUserMessage: input.lastUserMessage || null,
    });

    if (!output) {
      throw new Error('AI did not return a valid output for symptom gathering.');
    }

    // Ensure the disclaimer is always present and correct.
    output.disclaimer = SYMPTOM_GATHERING_DISCLAIMER;

    return output;
  }
);
