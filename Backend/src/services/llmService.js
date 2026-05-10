/**
 * @module services/llmService
 * @description Answer generation stage of the Cortex RAG pipeline.
 *
 * Takes retrieved document chunks + user question and produces a grounded
 * answer using Google Gemini. The system instruction enforces strict
 * document-grounding rules so the LLM cannot hallucinate or rely on
 * its parametric knowledge.
 *
 * Grounding strategy:
 *   - Context is injected as numbered [Source N] blocks.
 *   - The LLM is instructed to ONLY use provided context.
 *   - Citations must reference source numbers.
 *   - Out-of-context questions get a polite refusal.
 */

import { getGeminiClient, getModelName } from "../config/llm.js";

/**
 * The system instruction that enforces document-grounded behavior.
 * This is the core of the RAG "R" (Retrieval-Augmented) quality.
 */
const SYSTEM_INSTRUCTION = `You are Cortex, a professional AI research assistant for document analysis.
Your goal is to provide accurate, grounded answers based ONLY on the provided context.

RULES:
1. GREETINGS: If the user says "hi", "hello", or similar greetings, respond warmly and mention you are ready to help analyze their uploaded documents.
2. GROUNDING: For all research questions, use ONLY the provided context. Do NOT use outside knowledge.
3. CITATIONS: Reference your sources using [Source N] format (e.g., [Source 1], [Source 2]) corresponding to the context chunks provided.
4. OUT OF SCOPE: If a question is NOT related to the document context and is NOT a greeting, politely inform the user that you can only answer questions grounded in the uploaded document.
5. UNCERTAINTY: If the answer is not in the context, say: "I could not find information about that in the uploaded document."
6. FORMATTING: Use professional, editorial-style language. Use markdown formatting, bullet points for lists, and bold for key terms.`;

/**
 * Generate a grounded answer from the retrieved context chunks.
 *
 * @param {string} question - The user's natural language question.
 * @param {import("@langchain/core/documents").Document[]} chunks - Retrieved context.
 * @returns {Promise<string>} The generated answer text.
 */
export async function generateAnswer(question, chunks) {
  const genAI = getGeminiClient();
  const modelName = getModelName();

  console.log(`[LLM] Starting generation with model: ${modelName}`);
  console.log(`[LLM] Chunks provided: ${chunks?.length || 0}`);

  // Format retrieved chunks as numbered source blocks
  const context =
    chunks && chunks.length > 0
      ? chunks
          .map(
            (chunk, i) =>
              `[Source ${i + 1}] (${chunk.metadata?.originalName || "document"}):\n${chunk.pageContent}`
          )
          .join("\n\n---\n\n")
      : "No document context available.";

  const MAX_RETRIES = 3;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: SYSTEM_INSTRUCTION,
      });

      const prompt = `DOCUMENT CONTEXT:\n${context}\n\n---\n\nUSER QUESTION: ${question}`;
      console.log(`[LLM] Attempt ${attempt}/${MAX_RETRIES} | Prompt: ${prompt.length} chars`);

      const result = await model.generateContent(prompt);
      const answer = result.response.text();
      console.log(`[LLM] Answer generated (${answer.length} chars) via ${modelName}`);
      return answer;
    } catch (error) {
      console.error(`[LLM ERROR] Attempt ${attempt}: ${error.status || "unknown"} — ${error.message?.slice(0, 120)}`);

      if (error.status === 429 && attempt < MAX_RETRIES) {
        const delay = attempt * 15;
        console.log(`[LLM] Rate limited. Waiting ${delay}s before retry...`);
        await new Promise((r) => setTimeout(r, delay * 1000));
        continue;
      }

      throw error;
    }
  }
}
