/**
 * @module services/DocumentLoader
 * @description Loads raw text content from uploaded files into LangChain Document objects.
 *
 * Supported file formats:
 *   - PDF  (.pdf)  — Parsed via pdf-parse v2.
 *   - Text (.txt)  — Read as UTF-8 plain text.
 *   - CSV  (.csv)  — Each row becomes a separate Document for granular retrieval.
 *
 * Each Document carries metadata (source path, file type) which propagates
 * through the chunking and embedding stages for citation tracking.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { Document } from "@langchain/core/documents";
import { parse } from "csv-parse/sync";
import { PDFParse } from "pdf-parse";

/**
 * Load a file from disk and return an array of LangChain Documents.
 * @param {string} filePath - Absolute path to the uploaded file.
 * @returns {Promise<Document[]>} Parsed document segments.
 * @throws {Error} If the file type is not supported.
 */
export async function loadDocument(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  // ── PDF Parsing ──────────────────────────────────────────────────────────
  if (ext === ".pdf") {
    const buffer = await readFile(filePath);
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return [
        new Document({
          pageContent: result.text,
          metadata: { source: filePath, type: "pdf" },
        }),
      ];
    } finally {
      await parser.destroy();
    }
  }

  // ── Plain Text Parsing ───────────────────────────────────────────────────
  if (ext === ".txt") {
    const text = await readFile(filePath, "utf8");
    return [
      new Document({
        pageContent: text,
        metadata: { source: filePath, type: "text" },
      }),
    ];
  }

  // ── CSV Parsing (row-level Documents) ────────────────────────────────────
  if (ext === ".csv") {
    const csv = await readFile(filePath, "utf8");
    const records = parse(csv, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
    });

    return records.map(
      (record, index) =>
        new Document({
          pageContent: Object.entries(record)
            .map(([key, value]) => `${key}: ${value}`)
            .join("\n"),
          metadata: { source: filePath, type: "csv", row: index + 1 },
        })
    );
  }

  throw new Error(
    `Unsupported file type "${ext}". Supported formats: .pdf, .txt, .csv`
  );
}
