/**
 * @module utils/chunking
 * @description Fixed-size sliding window chunking strategy for the Cortex RAG pipeline.
 *
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │                     CHUNKING STRATEGY: SLIDING WINDOW                  │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │                                                                         │
 * │  Parameters:                                                            │
 * │    • Chunk Size:    1000 characters                                     │
 * │    • Overlap:       200 characters (20% of chunk size)                  │
 * │                                                                         │
 * │  How it works:                                                          │
 * │    1. Start at position 0 in the document text.                         │
 * │    2. Extract a window of [chunkSize] characters.                       │
 * │    3. Advance the window by (chunkSize - overlap) characters.           │
 * │    4. Repeat until the entire document is covered.                      │
 * │                                                                         │
 * │  Visual example (simplified, chunkSize=10, overlap=3):                  │
 * │                                                                         │
 * │    Text:    [A B C D E F G H I J K L M N O P Q R]                      │
 * │    Chunk 1: [A B C D E F G H I J]                                      │
 * │    Chunk 2:             [H I J K L M N O P Q]                           │
 * │    Chunk 3:                      [O P Q R]                              │
 * │                                                                         │
 * │  Why this strategy?                                                     │
 * │    • Overlap prevents information loss at chunk boundaries.             │
 * │    • Fixed size ensures predictable token counts for the LLM context.   │
 * │    • Simple, deterministic, and reproducible.                           │
 * │                                                                         │
 * │  Trade-offs vs. alternatives:                                           │
 * │    • Recursive/semantic chunking preserves paragraph boundaries better  │
 * │      but adds complexity. Sliding window is optimal for mixed-format    │
 * │      documents (PDFs with tables, headers, etc.).                       │
 * │    • 200-char overlap (20%) balances context continuity with storage    │
 * │      efficiency — higher overlap means better recall but more chunks.   │
 * │                                                                         │
 * └─────────────────────────────────────────────────────────────────────────┘
 */

import { Document } from "@langchain/core/documents";

/** Number of characters per chunk. */
const CHUNK_SIZE = 1000;

/** Number of overlapping characters between consecutive chunks. */
const CHUNK_OVERLAP = 200;

/**
 * Split an array of LangChain Documents into overlapping chunks.
 *
 * @param {Document[]} docs - The source documents to chunk.
 * @returns {Promise<Document[]>} An array of chunked Documents with
 *   inherited metadata plus chunkStart/chunkEnd positions.
 */
export async function chunkDocs(docs) {
  const chunks = [];

  for (const doc of docs) {
    const text = doc.pageContent || "";
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + CHUNK_SIZE, text.length);
      const pageContent = text.slice(start, end).trim();

      if (pageContent) {
        chunks.push(
          new Document({
            pageContent,
            metadata: {
              ...doc.metadata,
              chunkStart: start,
              chunkEnd: end,
            },
          })
        );
      }

      // If we've reached the end, stop
      if (end === text.length) break;

      // Advance window: move forward by (chunkSize - overlap)
      start = Math.max(end - CHUNK_OVERLAP, start + 1);
    }
  }

  return chunks;
}
