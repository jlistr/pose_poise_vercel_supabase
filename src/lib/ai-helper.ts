
import { GoogleGenerativeAI } from '@google/generative-ai';

const MODELS_TO_TRY = [
  "gemini-1.5-flash",
  "gemini-1.5-pro",
  "gemini-2.0-flash" // Try experimental if others fail
];

export async function generateContentWithFallback(genAI: GoogleGenerativeAI, prompt: string, images: any[] = []) {
  let lastError;

  for (const modelName of MODELS_TO_TRY) {
    try {
      console.log(`Attempting generation with model: ${modelName}`);
      const model = genAI.getGenerativeModel({ model: modelName });
      
      const result = await model.generateContent([prompt, ...images]);
      const response = await result.response;
      return response.text();
      
    } catch (e: any) {
      console.warn(`Model ${modelName} failed:`, e.message?.substring(0, 100));
      lastError = e;
      // Continue to next model
    }
  }

  throw lastError || new Error("All models failed");
}
