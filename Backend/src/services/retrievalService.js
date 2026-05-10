/**
 * @module services/retrievalService
 * @description Retrieval stage of the Cortex RAG pipeline.
 *
 * Given a user query and a collection name, this module:
 *   1. Looks up the corresponding MemoryVectorStore from the registry.
 *   2. Converts the query to an embedding via Gemini text-embedding-004.
 *   3. Performs cosine-similarity search to find the top-k relevant chunks.
 *   4. Returns the matched Document objects (with pageContent + metadata).
 *
 * The retriever uses k=4, meaning the 4 most similar chunks are returned
 * to the LLM as grounding context for answer generation.
 */

import { getVectorStore } from "../config/db.js";

/**
 * Retrieve the most relevant document chunks for a given query.
 *
 * @param {string} query - The user's natural language question.
 * @param {string} collectionName - The collection to search against.
 * @returns {Promise<import("@langchain/core/documents").Document[]>} Top-k chunks.
 * @throws {Error} If collectionName is missing or no index exists for it.
 */
export async function retrieveChunks(query, collectionName) {
  if (!collectionName || typeof collectionName !== "string") {
    throw new Error("collectionName is required for retrieval");
  }

  const vectorStore = getVectorStore(collectionName);
  if (!vectorStore) {
    throw new Error(
      `No indexed document found for collection "${collectionName}". ` +
        "Please upload a document first."
    );
  }

  // Retrieve the top 4 most semantically similar chunks
  const retriever = vectorStore.asRetriever({ k: 4 });
  return await retriever.invoke(query);
}
