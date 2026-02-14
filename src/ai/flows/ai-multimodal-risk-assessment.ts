'use server';
/**
 * @fileOverview This file implements a Genkit flow for multimodal risk assessment.
 *
 * - multimodalRiskAssessment - A function that combines chatbot answers, image classification,
 *   and patient information to generate a risk assessment.
 * - MultimodalRiskAssessmentInput - The input type for the multimodalRiskAssessment function.
 * - MultimodalRiskAssessmentOutput - The return type for the multimodalRiskAssessment function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const MultimodalRiskAssessmentInputSchema = z.object({
  chatbotSummary: z
    .string()
    .describe('Summarized answers from the chatbot regarding symptoms and history.'),
  imageClassification: z
    .enum(['Rash', 'Acne', 'Allergy', 'Unknown'])
    .describe('Broad classification of the affected area from image analysis.'),
  patientAge: z.number().int().min(0).describe('The age of the patient.'),
  patientName: z.string().optional().describe('The name of the patient (optional).'),
});
export type MultimodalRiskAssessmentInput = z.infer<
  typeof MultimodalRiskAssessmentInputSchema
>;

const MultimodalRiskAssessmentOutputSchema = z.object({
  riskLevel: z
    .enum(['Low', 'Medium', 'High'])
    .describe('The AI-generated risk level for the reported symptoms.'),
  urgencyScore: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe('A numerical score (0-100) indicating the urgency of the situation.'),
  aiConfidenceScore: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe(
      "A numerical score (0-100) indicating the AI's confidence in its assessment."
    ),
  recommendation: z
    .string()
    .describe(
      'Recommended next steps for the user (e.g., Monitor, Visit doctor, Urgent care).'
    ),
  disclaimer: z
    .string()
    .describe(
      'A clear medical disclaimer stating that this is AI-generated guidance, not a medical diagnosis.'
    ),
});
export type MultimodalRiskAssessmentOutput = z.infer<
  typeof MultimodalRiskAssessmentOutputSchema
>;

export async function multimodalRiskAssessment(
  input: MultimodalRiskAssessmentInput
): Promise<MultimodalRiskAssessmentOutput> {
  return multimodalRiskAssessmentFlow(input);
}

const multimodalRiskAssessmentPrompt = ai.definePrompt({
  name: 'multimodalRiskAssessmentPrompt',
  input: { schema: MultimodalRiskAssessmentInputSchema },
  output: { schema: MultimodalRiskAssessmentOutputSchema },
  prompt: `You are an AI assistant for a healthcare platform called "DermSight". Your purpose is to provide AI-based guidance and urgency suggestions for skin-related and visible symptoms. You MUST NEVER diagnose. You should only provide a summary, not a conversation.

Based on the following information, generate a risk assessment:

Chatbot Summary: {{{chatbotSummary}}}
Image Classification: {{{imageClassification}}}
Patient Age: {{{patientAge}}} years old
{{#if patientName}}Patient Name: {{{patientName}}}{{/if}}

Considering all the provided information, assess the situation and provide the following:
1. A risk level (Low, Medium, or High).
2. An urgency score from 0 (not urgent) to 100 (very urgent).
3. An AI confidence score from 0 (low confidence) to 100 (high confidence) in this assessment.
4. Recommended next steps for the user. These steps should be non-diagnostic and focus on actions like 'Monitor', 'Visit doctor', or 'Urgent care'.

Always include the following disclaimer: "This is AI-generated guidance, not a medical diagnosis."`,
});

const multimodalRiskAssessmentFlow = ai.defineFlow(
  {
    name: 'multimodalRiskAssessmentFlow',
    inputSchema: MultimodalRiskAssessmentInputSchema,
    outputSchema: MultimodalRiskAssessmentOutputSchema,
  },
  async (input) => {
    const { output } = await multimodalRiskAssessmentPrompt(input);
    return output!;
  }
);
