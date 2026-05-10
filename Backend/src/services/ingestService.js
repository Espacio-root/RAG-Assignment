/**
 * @module services/ingestService
 * @description Document ingestion pipeline for the Cortex RAG system.
 *
 * Pipeline stages:
 *   1. LOAD    — Parse the uploaded file into LangChain Documents.
 *   2. CHUNK   — Split documents using a fixed-size sliding window strategy.
 *   3. EMBED   — Generate vector embeddings via Google Gemini text-embedding-004.
 *   4. STORE   — Index the embedded chunks in an in-memory vector store.
 *
 * Each uploaded file gets its own isolated vector store (keyed by a
 * deterministic collection name derived from the file's SHA-256 hash).
 */

import { MemoryVectorStore } from "langchain/vectorstores/memory";
import {
  embeddings,
  setVectorStore,
  deleteVectorStore,
} from "../config/db.js";
import { loadDocument } from "./DocumentLoader.js";
import { chunkDocs } from "../utils/chunking.js";
import { getCollectionNameForFile } from "../utils/collectionName.js";

/**
 * Ingest a document through the full RAG pipeline.
 *
 * @param {string} filePath - Path to the uploaded file on disk.
 * @param {Object} options
 * @param {string} [options.originalName] - Original filename from the upload.
 * @returns {Promise<{success: boolean, collectionName: string, totalChunks: number}>}
 */
export async function ingestDocument(filePath, options = {}) {
  // ── Step 0: Generate deterministic collection name ───────────────────────
  const collectionName = await getCollectionNameForFile(
    filePath,
    options.originalName
  );

  // ── Step 1: LOAD — Parse the raw file ────────────────────────────────────
  console.log(`[Ingest] Loading document from: ${filePath}`);
  const docs = await loadDocument(filePath);
  console.log(`[Ingest] Loaded ${docs.length} document segment(s)`);

  // Attach provenance metadata to every segment
  const docsWithMetadata = docs.map((doc) => ({
    ...doc,
    metadata: {
      ...doc.metadata,
      originalName: options.originalName,
      collectionName,
    },
  }));

  // ── Step 2: CHUNK — Fixed-size sliding window ────────────────────────────
  const chunks = await chunkDocs(docsWithMetadata);
  console.log(
    `[Ingest] Generated ${chunks.length} chunks (1000 chars, 200 overlap)`
  );

  // ── Step 3 & 4: EMBED + STORE ────────────────────────────────────────────
  // Clear any previous index for this collection (handles re-uploads)
  deleteVectorStore(collectionName);

  console.log(`[Ingest] Embedding chunks via Gemini text-embedding-004...`);
  const vectorStore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
  setVectorStore(collectionName, vectorStore);

  console.log(`[Ingest] ✓ Document indexed: ${collectionName}`);
  return { success: true, collectionName, totalChunks: chunks.length };
}
