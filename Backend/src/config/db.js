/**
 * @module config/db
 * @description Vector store configuration for the Cortex RAG pipeline.
 *
 * Uses a custom LangChain-compatible embeddings wrapper around the official
 * Google Generative AI SDK, targeting the `gemini-embedding-001` model.
 *
 * Architecture:
 *   - Each uploaded document gets its own MemoryVectorStore instance.
 *   - A Map (vectorStoreRegistry) acts as the collection registry, keyed by
 *     a deterministic collection name derived from file content hash.
 *   - Google Gemini's gemini-embedding-001 model generates 768-dim embeddings.
 *
 * Trade-offs:
 *   - Pro: Zero external dependencies — no Qdrant/Pinecone API key required.
 *   - Pro: Sub-millisecond retrieval for typical document sizes.
 *   - Con: Data is ephemeral (lost on server restart). Acceptable for a demo.
 */

import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Embeddings } from "@langchain/core/embeddings";

// ─── Custom Gemini Embeddings Wrapper ───────────────────────────────────────
// The @langchain/google-genai package ships with outdated model names.
// This wrapper uses the official SDK directly with the current model names.

class GeminiEmbeddings extends Embeddings {
  constructor(params = {}) {
    super(params);
    const apiKey = params.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is required for embeddings");
    }
    this.modelName = params.modelName || "gemini-embedding-001";
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: this.modelName });
  }

  async embedDocuments(texts) {
    // Use batchEmbedContents to embed ALL texts in a single API call
    // (supports up to 100 per batch). This turns 51 chunks into 1 request.
    const allResults = [];
    const BATCH_SIZE = 100;

    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const batch = texts.slice(i, i + BATCH_SIZE);
      console.log(`[Embed] Batch ${Math.floor(i / BATCH_SIZE) + 1}: embedding ${batch.length} texts in a single API call`);

      const response = await this.model.batchEmbedContents({
        requests: batch.map((text) => ({
          content: { parts: [{ text }] },
        })),
      });

      allResults.push(...response.embeddings.map((e) => e.values));
    }

    return allResults;
  }

  async embedQuery(text) {
    const result = await this.model.embedContent(text);
    return result.embedding.values;
  }
}

// ─── Gemini Embedding Instance ──────────────────────────────────────────────
export const embeddings = new GeminiEmbeddings({
  apiKey: process.env.GEMINI_API_KEY,
  modelName: "gemini-embedding-001",
});

// ─── In-Memory Vector Store Registry ────────────────────────────────────────
// Each key is a collection name; each value is a MemoryVectorStore instance.
const vectorStoreRegistry = new Map();

/** Retrieve an existing vector store by collection name. */
export function getVectorStore(collectionName) {
  return vectorStoreRegistry.get(collectionName) || null;
}

/** Register a new vector store under the given collection name. */
export function setVectorStore(collectionName, store) {
  vectorStoreRegistry.set(collectionName, store);
}

/** Remove a vector store (used before re-indexing a document). */
export function deleteVectorStore(collectionName) {
  vectorStoreRegistry.delete(collectionName);
}
