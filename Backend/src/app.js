/**
 * @module app
 * @description Express application setup for the Cortex RAG backend.
 *
 * Mounts two route groups:
 *   - POST /api/upload   — Document ingestion (PDF, TXT, CSV)
 *   - POST /api/chat/ask — Question answering with RAG retrieval
 */

import express from "express";
import cors from "cors";
import uploadRoutes from "./routes/upload.route.js";
import chatRoutes from "./routes/chat.route.js";
import fs from "fs";

const app = express();

// Ensure uploads directory exists (required for cloud platforms like Render)
const uploadDir = "./uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// ─── Request Logger ────────────────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`
    );
  });
  next();
});

app.use(cors());
app.use(express.json());

// ─── API Routes ────────────────────────────────────────────────────────────
app.use("/api/upload", uploadRoutes);
app.use("/api/chat", chatRoutes);

export default app;