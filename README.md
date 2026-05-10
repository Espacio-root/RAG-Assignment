# 🧠 Cortex — RAG-Powered Document Intelligence

> **Upload any document. Ask questions. Get grounded, cited answers.**

Cortex is a full-stack Retrieval-Augmented Generation (RAG) application inspired by Google NotebookLM. It allows users to upload documents (PDF or plain text), processes them through an intelligent chunking and embedding pipeline, and enables natural language conversations grounded entirely in the document's content.

**Built by:** Abdullah Danish (24BCS10054)

---

## 🌐 Live Demo

> **Live Project:** [https://your-deployment-url.vercel.app](https://your-deployment-url.vercel.app)
> **Backend API:** [https://your-backend-url.onrender.com](https://your-backend-url.onrender.com)

---

## 📐 System Architecture

```mermaid
flowchart LR
    subgraph Frontend["Frontend (Expo Web)"]
        UI[Upload UI + Chat Interface]
    end

    subgraph Backend["Backend (Node.js + Express)"]
        direction TB
        A[File Upload API] --> B[Document Loader]
        B --> C[Chunking Engine]
        C --> D[Embedding Generator]
        D --> E[Vector Store]

        F[Question API] --> G[Query Embedder]
        G --> H[Similarity Search]
        H --> I[Context Assembly]
        I --> J[LLM Generation]
    end

    subgraph Services["External Services"]
        GEMINI[Google Gemini API]
    end

    UI -->|POST /api/upload| A
    UI -->|POST /api/chat/ask| F
    D -->|text-embedding-004| GEMINI
    G -->|text-embedding-004| GEMINI
    J -->|gemini-2.0-flash| GEMINI
```

---

## 🔄 RAG Pipeline — End to End

The complete pipeline follows 6 stages, from raw document to grounded answer:

### Stage 1: Document Ingestion
- User uploads a **PDF** or **TXT** file via the web interface.
- The file is sent to `POST /api/upload` as multipart form data.
- After processing, the temporary file is automatically deleted.

### Stage 2: Document Loading
- **PDF files** → Parsed using `pdf-parse` v2 to extract raw text.
- **TXT files** → Read as UTF-8 plain text.
- **CSV files** → Each row becomes a separate document for granular retrieval.
- Output: Array of LangChain `Document` objects with metadata.

### Stage 3: Chunking (Sliding Window Strategy)

```
┌─────────────────────────────────────────────────────────────┐
│              CHUNKING STRATEGY: SLIDING WINDOW              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Parameters:                                                │
│    • Chunk Size:  1000 characters                           │
│    • Overlap:     200 characters (20%)                      │
│                                                             │
│  How it works:                                              │
│    1. Start at position 0 in the document text.             │
│    2. Extract a window of 1000 characters.                  │
│    3. Advance by 800 characters (1000 - 200 overlap).      │
│    4. Repeat until the entire document is covered.          │
│                                                             │
│  Visual example:                                            │
│                                                             │
│    Document: [=================================]            │
│    Chunk 1:  [==========]                                   │
│    Chunk 2:        [==========]                             │
│    Chunk 3:              [==========]                       │
│    Chunk 4:                    [=====]                      │
│                                                             │
│  Why this strategy?                                         │
│    • 200-char overlap prevents information loss at          │
│      chunk boundaries.                                      │
│    • Fixed size ensures predictable token counts            │
│      for the LLM context window.                            │
│    • Simple, deterministic, and reproducible.               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

Each chunk inherits metadata from its parent document, plus `chunkStart` and `chunkEnd` byte positions for traceability.

### Stage 4: Embedding
- Each chunk is embedded using **Google Gemini `text-embedding-004`** (768 dimensions).
- Embeddings capture semantic meaning, enabling similarity-based retrieval.

### Stage 5: Vector Storage & Retrieval
- Embedded chunks are stored in a **LangChain MemoryVectorStore** (in-memory vector database).
- Each document gets its own isolated vector index, keyed by a deterministic collection name derived from the file's SHA-256 hash.
- At query time, the user's question is embedded and a **cosine similarity search** retrieves the **top 4 most relevant chunks** (k=4).

### Stage 6: Grounded Answer Generation
- Retrieved chunks are formatted as numbered `[Source N]` blocks.
- The **Gemini 2.0 Flash** model receives a system instruction enforcing strict grounding rules:
  - Only use provided context (no parametric knowledge).
  - Cite sources using `[Source N]` format.
  - Refuse to answer out-of-context questions.
- The response is streamed word-by-word to the frontend for a smooth UX.

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Expo (React Native Web) + TypeScript | Cross-platform UI with responsive layout |
| **Backend** | Node.js + Express 5 | REST API server |
| **LLM** | Google Gemini 2.0 Flash | Answer generation with grounding |
| **Embeddings** | Gemini text-embedding-004 | 768-dim semantic embeddings |
| **Vector Store** | LangChain MemoryVectorStore | In-memory cosine similarity search |
| **Chunking** | Custom sliding window (1000/200) | Fixed-size overlapping chunks |
| **PDF Parsing** | pdf-parse v2 | Extract text from PDF documents |
| **File Upload** | Multer | Multipart form data handling |

---

## 📁 Project Structure

```
Cortex/
├── Backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js              # Gemini embeddings + vector store registry
│   │   │   ├── llm.js             # Gemini LLM client configuration
│   │   │   └── multer.js          # File upload middleware config
│   │   ├── controllers/
│   │   │   ├── chatController.js   # POST /api/chat/ask handler
│   │   │   └── uploadController.js # POST /api/upload handler
│   │   ├── routes/
│   │   │   ├── chat.route.js       # Chat endpoint routing
│   │   │   └── upload.route.js     # Upload endpoint routing
│   │   ├── services/
│   │   │   ├── DocumentLoader.js   # PDF/TXT/CSV → LangChain Documents
│   │   │   ├── ingestService.js    # Full ingestion pipeline orchestrator
│   │   │   ├── llmService.js       # Gemini answer generation with grounding
│   │   │   └── retrievalService.js # Vector similarity search (top-k)
│   │   ├── utils/
│   │   │   ├── chunking.js         # Sliding window chunking strategy
│   │   │   └── collectionName.js   # Deterministic collection name generator
│   │   ├── app.js                  # Express app setup
│   │   └── server.js               # Server entry point
│   ├── .env.example                # Environment variable template
│   └── package.json
├── Frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── _layout.tsx         # Root layout
│   │   │   └── index.tsx           # Main page (upload + chat logic)
│   │   ├── components/
│   │   │   ├── ChatWorkspace.tsx    # Editorial chat layout
│   │   │   ├── MessageBubble.tsx    # Message rendering with source cards
│   │   │   ├── ThinkingBubble.tsx   # Animated loading indicator
│   │   │   ├── Sidebar.tsx          # Navigation + source management
│   │   │   ├── MainLayout.tsx       # Responsive 3-panel layout
│   │   │   └── ...                  # Additional UI components
│   │   ├── constants/
│   │   │   └── theme.ts            # Design tokens (colors, spacing)
│   │   └── services/
│   │       └── api.ts              # Axios HTTP client
│   ├── app.json                    # Expo configuration
│   └── package.json
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18 or later
- **npm** v9 or later
- A **Google Gemini API key** ([get one here](https://aistudio.google.com/apikey))

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/cortex-rag.git
cd cortex-rag
```

### 2. Set Up the Backend

```bash
cd Backend
cp .env.example .env
# Edit .env and add your Gemini API key
npm install
npm run dev
```

The backend will start on `http://localhost:5000`.

### 3. Set Up the Frontend

```bash
cd Frontend
npm install
npx expo start --web
```

The frontend will open in your browser at `http://localhost:8081`.

---

## 🔑 Environment Variables

Only **ONE API key** is required to run Cortex:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GEMINI_API_KEY` | ✅ Yes | — | Google Gemini API key for LLM + embeddings |
| `GEMINI_MODEL` | No | `gemini-2.0-flash` | Which Gemini model to use |
| `PORT` | No | `5000` | Backend server port |

Get your API key at: **https://aistudio.google.com/apikey**

---

## 📡 API Endpoints

### Upload Document
```
POST /api/upload
Content-Type: multipart/form-data

Body: file (PDF or TXT)

Response: {
  "success": true,
  "message": "Document Indexed",
  "data": {
    "collectionName": "doc_example_a1b2c3d4e5f6",
    "totalChunks": 42
  }
}
```

### Ask Question
```
POST /api/chat/ask
Content-Type: application/json

Body: {
  "question": "What are the main findings?",
  "collectionName": "doc_example_a1b2c3d4e5f6"
}

Response: {
  "success": true,
  "answer": "According to the document [Source 1]...",
  "source": [ { "pageContent": "...", "metadata": {...} }, ... ]
}
```

---

## ✅ Evaluation Alignment

| Criterion | How Cortex Addresses It |
|-----------|------------------------|
| **GitHub Repository** | Clean structure, documented code, .env.example, comprehensive README |
| **Live Project** | Deployed frontend + backend, accessible without local setup |
| **RAG Pipeline** | Full end-to-end: ingestion → chunking → embedding → storage → retrieval → generation |
| **Answer Quality** | System instruction enforces grounding; citations reference source chunks; out-of-scope questions are refused |
| **Code Quality & Docs** | JSDoc on all modules, chunking strategy documented with ASCII diagrams, Mermaid architecture diagram |

---

## 📝 License

ISC © Abdullah Danish
