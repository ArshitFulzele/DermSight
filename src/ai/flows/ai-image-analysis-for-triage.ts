'use server';
/**
 * @fileOverview This file implements an AI-powered image analysis flow for skin symptom triage.
 *
 * - aiImageAnalysisForTriage - A function that analyzes multiple user-uploaded images of skin areas,
 *   classifies visible symptoms, highlights affected regions, and provides a risk message and disclaimer.
 * - AiImageAnalysisForTriageInput - The input type for the aiImageAnalysisForTriage function.
 * - AiImageAnalysisForTriageOutput - The return type for the aiImageAnalysisForTriage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// 1. Define Input Schema
const AiImageAnalysisForTriageInputSchema = z.object({
  imageUris: z.array(
    z.string().describe(
      "A photo of an affected skin area, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    )
  ).min(1, 'At least one image is required for analysis.').describe('An array of images of the affected skin area.'),
});
export type AiImageAnalysisForTriageInput = z.infer<typeof AiImageAnalysisForTriageInputSchema>;

// 2. Define the Prompt's Text Output Schema (what the LLM is expected to return as text)
const PromptTextOutputSchema = z.object({
  overallClassification: z.enum(['Rash', 'Acne', 'Allergy', 'Unknown']).describe('Broad classification of the visible symptoms based on all provided images.'),
  highlightDescriptions: z.array(
    z.string().describe('A textual description of the highlighted affected region for each image, corresponding to the order of input images.')
  ).describe('Textual descriptions of the highlighted regions for each image.'),
  message: z.string().describe("A message indicating 'Possible visual similarity detected.'"),
  disclaimer: z.string().describe("A medical disclaimer: 'This is AI-generated guidance, not a medical diagnosis.'"),
});
export type PromptTextOutput = z.infer<typeof PromptTextOutputSchema>;

// 3. Define Final Output Schema for the Flow (combining text output and generated media)
const AiImageAnalysisForTriageOutputSchema = z.object({
  overallClassification: PromptTextOutputSchema.shape.overallClassification,
  imageAnalyses: z.array(z.object({
    highlightDescription: z.string().describe('Textual description of the highlighted affected region.'),
    highlightedImageUrl: z.string().describe('Data URI of the image with the affected region highlighted.'),
  })).describe('Detailed analysis for each input image, including generated highlighted images.'),
  message: PromptTextOutputSchema.shape.message,
  disclaimer: PromptTextOutputSchema.shape.disclaimer,
});
export type AiImageAnalysisForTriageOutput = z.infer<typeof AiImageAnalysisForTriageOutputSchema>;

// Define the prompt
const aiImageAnalysisPrompt = ai.definePrompt({
  name: 'aiImageAnalysisPrompt',
  input: { schema: AiImageAnalysisForTriageInputSchema },
  output: { schema: PromptTextOutputSchema },
  model: 'googleai/gemini-2.5-flash-image', // Use the image-capable model
  config: {
    responseModalities: ['TEXT', 'IMAGE'], // Crucial for getting both text and generated images
    // safetySettings can be added here if needed
  },
  prompt: `You are an AI-powered medical assistant specializing in skin symptom analysis.
Your task is to analyze the provided images of skin areas.
Based on all images, provide a broad classification of the visible symptoms from the following categories: 'Rash', 'Acne', 'Allergy', 'Unknown'.
For each image, identify the affected region and visually highlight it in a new image.
Also, for each image, provide a brief textual description of the highlighted affected region.
Return your response as a JSON object strictly following the provided schema for textual information, and return the highlighted images as media.
Ensure the order of highlight descriptions in your JSON output strictly corresponds to the order of the input images, and that the generated highlighted images also follow this order.

Images for analysis:
{{#each imageUris}}
{{media url=this}}
{{/each}}
`,
});

// Define the flow
const aiImageAnalysisForTriageFlow = ai.defineFlow(
  {
    name: 'aiImageAnalysisForTriageFlow',
    inputSchema: AiImageAnalysisForTriageInputSchema,
    outputSchema: AiImageAnalysisForTriageOutputSchema,
  },
  async (input) => {
    // Call the prompt with the input images
    const { output, media } = await aiImageAnalysisPrompt(input);

    if (!output || !media) {
      throw new Error('Failed to get both text output and media from the AI model.');
    }

    const textOutput: PromptTextOutput = output;

    // Ensure the number of generated images matches the number of descriptions and input images
    if (media.length !== input.imageUris.length) {
      console.warn(`Mismatch in number of generated images (${media.length}) and input images (${input.imageUris.length}). Attempting best match.`);
      // Depending on strictness, an error could be thrown here instead.
    }

    const imageAnalyses = input.imageUris.map((_, index) => ({
      highlightDescription: textOutput.highlightDescriptions[index] || 'No specific description provided.',
      highlightedImageUrl: media[index]?.url || 'data:,', // Default to empty data URI if image is missing
    }));

    return {
      overallClassification: textOutput.overallClassification,
      imageAnalyses: imageAnalyses,
      message: textOutput.message,
      disclaimer: textOutput.disclaimer,
    };
  }
);

// Export wrapper function
export async function aiImageAnalysisForTriage(
  input: AiImageAnalysisForTriageInput
): Promise<AiImageAnalysisForTriageOutput> {
  return aiImageAnalysisForTriageFlow(input);
}
