/**
 * @module config/llm
 * @description Google Gemini LLM client configuration for the Cortex RAG pipeline.
 *
 * Uses the official @google/generative-ai SDK to interact with Gemini models.
 * The client is lazily instantiated and cached as a singleton.
 */

import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";

let genAI = null;

/**
 * Returns a cached GoogleGenerativeAI client instance.
 * @returns {GoogleGenerativeAI} The Gemini client singleton.
 * @throws {Error} If GEMINI_API_KEY is not set in the environment.
 */
export function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is required. Get one at https://aistudio.google.com/apikey"
    );
  }

  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }

  return genAI;
}

/**
 * Returns the configured Gemini model name.
 * Defaults to "gemini-2.0-flash" if GEMINI_MODEL is not set.
 * @returns {string} The model identifier.
 */
export function getModelName() {
  return process.env.GEMINI_MODEL || "gemini-2.5-flash";
}
