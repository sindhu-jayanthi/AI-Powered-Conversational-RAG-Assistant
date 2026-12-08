# AI-Powered Conversational RAG Assistant

An AI-powered conversational application that allows users to upload documents and ask questions using Retrieval-Augmented Generation (RAG). The application retrieves relevant information from uploaded documents, generates context-aware answers using an LLM, maintains conversation history, and provides source references.

## Overview

The AI-Powered Conversational RAG Assistant enables users to interact with their own documents through a conversational interface.

Instead of relying entirely on an LLM's pretrained knowledge, the application retrieves relevant document chunks from a vector database and supplies them as context to the language model.

The application supports:

- PDF, DOCX and TXT document uploads.
- Document parsing and text extraction.
- Intelligent text chunking.
- Embedding generation using Hugging Face.
- Vector storage and semantic retrieval using ChromaDB.
- Context-aware answer generation using Groq LLM.
- Conversational question rewriting for follow-up questions.
- Persistent conversation history using PostgreSQL.
- Session-specific document association.
- Source references with document names and page information.
- React-based conversational interface.

## Key Features

### Document Processing

- Upload PDF, DOCX and TXT files.
- Extract text and document metadata.
- Split documents into manageable chunks.
- Generate vector embeddings.
- Store document chunks in ChromaDB.

### Conversational RAG

- Ask natural-language questions about uploaded documents.
- Retrieve relevant document chunks.
- Generate answers grounded in retrieved context.
- Support follow-up questions using conversational history.
- Rewrite contextual questions into standalone questions before retrieval.

### Session Management

- Create and manage multiple chat sessions.
- Associate each conversation with its original document.
- Retrieve the correct document chunks for each session.
- Restore previous conversations after browser refresh.
- Maintain persistent chat history in PostgreSQL.

### Source References

- Display source documents used to generate answers.
- Provide page references where available.
- Preserve document-specific retrieval using document IDs.

## Technology Stack

| Component           | Technology                                              |
| ------------------- | ------------------------------------------------------- |
| Frontend            | React.js, Vite, JavaScript                              |
| Backend             | Python, FastAPI                                         |
| LLM orchestration   | LangChain                                               |
| Language model      | Groq – `openai/gpt-oss-120b`                            |
| Embedding model     | Hugging Face – `sentence-transformers/all-MiniLM-L6-v2` |
| Vector database     | ChromaDB                                                |
| Relational database | PostgreSQL                                              |
| Database hosting    | Neon PostgreSQL                                         |
| ORM                 | SQLAlchemy                                              |
| Chat history        | LangChain PostgreSQL Chat Message History               |
| API communication   | REST API                                                |
| Deployment          | Render (planned/target deployment)                      |

## System Architecture

The application follows a modular architecture with separate responsibilities for the frontend, API layer, document processing, retrieval, LLM orchestration and persistence.

### High-Level Architecture

```mermaid
flowchart TD
    A[User] --> B[React + Vite Frontend]
    B --> C[FastAPI Backend]

    C --> D[Document Upload API]
    C --> E[Chat API]
    C --> F[Session Management API]

    D --> G[Document Loaders]
    G --> H[Text Extraction]
    H --> I[Text Chunking]
    I --> J[Embedding Service]
    J --> K[(ChromaDB)]

    E --> L[Conversational RAG Service]
    L --> M[Question Rewriter]
    M --> N[Document Retriever]
    N --> K
    N --> O[Retrieved Context]

    O --> P[Prompt Service]
    P --> Q[Groq LLM]
    Q --> R[Generated Answer]

    L <--> S[(PostgreSQL Chat History)]
    F <--> T[(PostgreSQL Sessions)]

    R --> C
    C --> B
```

## Project Structure

```text
AI-Powered-Conversational-RAG-Assistant/
│
├── database/
│   ├── base.py
│   ├── connection.py
│   ├── models.py
│   └── init_db.py
│
├── loaders/
│   ├── txt_loader.py
│   ├── pdf_loader.py
│   ├── docx_loader.py
│   └── document_loader.py
│
├── services/
│   ├── chunk_service.py
│   ├── embedding_service.py
│   ├── vector_service.py
│   ├── retriever_service.py
│   ├── llm_service.py
│   ├── prompt_service.py
│   ├── rag_chain.py
│   ├── chat_history_service.py
│   ├── conversational_rag_service.py
│   ├── ingestion_service.py
│   ├── title_service.py
│   └── active_document_service.py
│
├── uploads/
│
├── chroma_db/
│
├── tests/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   └── App.jsx
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── main.py
├── requirements.txt
├── .env.example
└── README.md
```

*Note: This structure describes the current project architecture; adjust filenames if the repository has evolved.*

## How Retrieval-Augmented Generation (RAG) Works

RAG combines information retrieval with generative AI.

Rather than asking the LLM to answer using only its pretrained knowledge, the application first retrieves relevant information from the uploaded document and then provides that information to the LLM.

The workflow has two main stages:

1. Document ingestion.
2. Conversational question answering.

### Stage 1: Document Ingestion Pipeline

When a user uploads a document, the following process takes place:

```mermaid
flowchart TD
    A[Upload PDF / DOCX / TXT] --> B[Document Loader]
    B --> C[Extract Text and Metadata]
    C --> D[Text Chunking]
    D --> E[Generate Embeddings]
    E --> F[Store Vectors in ChromaDB]
    F --> G[Document Indexed]
```

**Step 1: Document Loading**

The application identifies the uploaded file type and uses the corresponding loader.

- PDF Loader
- DOCX Loader
- TXT Loader

The loaders extract text and relevant metadata.

**Step 2: Text Chunking**

Large documents are split into smaller text segments.

Current configuration:

- Chunk size: 800 characters
- Chunk overlap: 150 characters

Chunking helps the retrieval system identify relevant sections without passing the entire document to the LLM.

Overlap helps preserve context between consecutive chunks.

**Step 3: Embedding Generation**

Each text chunk is converted into a numerical vector using:

`sentence-transformers/all-MiniLM-L6-v2`

The embedding model generates 384-dimensional vectors.

These vectors represent the semantic meaning of the text.

**Step 4: Vector Storage**

The generated embeddings and their associated metadata are stored in ChromaDB.

Metadata includes document identification and source information, allowing retrieval to be restricted to the document associated with a conversation.

### Stage 2: Conversational Question Answering

When a user submits a question, the following workflow takes place:

```mermaid
flowchart TD
    A[User Question] --> B[Load Chat History]
    B --> C{Previous Messages?}
    C -->|Yes| D[Question Rewriting]
    C -->|No| E[Original Question]
    D --> F[Standalone Question]
    E --> F
    F --> G[Document-Specific Retriever]
    G --> H[ChromaDB Similarity Search]
    H --> I[Retrieve Relevant Chunks]
    I --> J[Build Context]
    J --> K[Construct RAG Prompt]
    K --> L[Groq LLM]
    L --> M[Generate Answer]
    M --> N[Return Answer and Sources]
    N --> O[Persist Chat History]
```

**Step 1: Retrieve Conversation History**

The application retrieves previous messages associated with the selected session from PostgreSQL.

**Step 2: Conversational Question Rewriting**

Follow-up questions can depend on previous messages.

For example:

First question:
"What is the employee leave policy?"

Follow-up:
"How many days are allowed?"

The second question is rewritten into a standalone question using the previous conversation as context.

This helps the retriever understand what information to search for.

**Step 3: Document-Specific Retrieval**

The retriever searches ChromaDB for relevant chunks.

The retrieval process uses the session's `document_id` to filter results.

This is important because multiple conversations can reference different uploaded documents.

**Step 4: Context Construction**

The retrieved chunks are combined into context and passed to the RAG prompt.

**Step 5: LLM Answer Generation**

The Groq-hosted language model receives:

- The retrieved document context.
- The standalone question.
- The RAG system instructions.

The LLM generates an answer grounded in the retrieved information.

**Step 6: Source References**

The application returns source information associated with the retrieved chunks, including filenames and page numbers where available.

**Step 7: Chat History Persistence**

The original user question and generated answer are stored using LangChain PostgreSQL Chat Message History.

This allows conversations to continue across browser sessions.

## Database Design

The application uses PostgreSQL for relational data and conversation history, while ChromaDB stores document embeddings.

### PostgreSQL

The relational database manages users and chat sessions.

Important entities:

**ChatSession**

- Session ID
- User ID
- Conversation title
- Document ID
- Document name
- Created timestamp

**LangChain Chat History**

- Session ID
- Message type
- Message content

Chat messages are persisted using LangChain's PostgreSQL chat history integration.

### ChromaDB

ChromaDB stores:

- Text chunks.
- Embedding vectors.
- Document metadata.
- Document IDs.
- Source and page information.

The `document_id` metadata filter ensures that each session retrieves information from its associated document.

### Document Identity

The application separates three concepts:

| Field             | Purpose                               |
| ----------------- | ------------------------------------- |
| document_id       | Unique document identity              |
| file_name         | Internal UUID-based physical filename |
| original_filename | Filename provided by the user         |

The session's existing `document_name` field stores the original filename for display.

## API Endpoints

| Method | Endpoint                          | Description                              |
| ------ | --------------------------------- | ---------------------------------------- |
| GET    | `/`                               | Backend health check                     |
| POST   | `/documents/upload`               | Upload and index a document              |
| POST   | `/sessions`                       | Create a chat session                    |
| GET    | `/sessions`                       | Retrieve chat sessions                   |
| GET    | `/sessions/{session_id}/messages` | Retrieve conversation history            |
| POST   | `/chat`                           | Submit a question and generate an answer |

## Installation and Local Setup

### Prerequisites

- Python 3.10 or compatible version required by the dependencies.
- Node.js and npm.
- PostgreSQL database or Neon PostgreSQL.
- Groq API key.

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/AI-Powered-Conversational-RAG-Assistant.git

cd AI-Powered-Conversational-RAG-Assistant
```

### 2. Backend Setup

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```bash
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Environment Variables

Create a `.env` file in the backend root directory.

Configure the environment variables using the names expected by the application.

Example:

```env
DATABASE_URL=your_postgresql_connection_string
GROQ_API_KEY=your_groq_api_key
```

Additional environment variables may be required depending on the current application configuration.

Never commit `.env` or API keys to GitHub.

### 4. Start the Backend

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8001
```

Backend API documentation:

`http://127.0.0.1:8001/docs`

### 5. Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
```

Configure the frontend API URL using the appropriate environment variable:

```env
VITE_API_BASE_URL=http://127.0.0.1:8001
```

Start the frontend:

```bash
npm run dev
```

Open the local Vite URL displayed in your terminal.

## Deployment Architecture

The application can be deployed as separate frontend and backend services.

### Backend

Deploy the FastAPI application using a Python-compatible hosting platform.

Configure:

- Python dependencies.
- Database connection string.
- Groq API key.
- CORS origins.
- Persistent storage for uploaded files and ChromaDB.

**Important:** ChromaDB's local persistent directory and the uploads directory must survive application restarts and deployments. Use a persistent disk or an appropriately configured persistent vector-storage solution. Do not rely on an ephemeral filesystem for production data.

### Frontend

Build the React application:

```bash
npm run build
```

Deploy the generated `dist/` directory as a static site.

Set:

```env
VITE_API_BASE_URL=https://YOUR_BACKEND_URL
```

Configure the backend CORS settings to allow the deployed frontend domain.

### PostgreSQL

Configure Neon PostgreSQL and use its connection string through the backend environment variables.

Never expose database credentials in frontend environment variables.

## Testing

The project includes automated tests for backend functionality and frontend behaviour.

Areas covered include:

- Document upload and indexing behaviour.
- Original filename persistence.
- Session-document association.
- Document-specific retrieval integration behaviour.
- Session restoration.
- Browser refresh handling.
- Conversation switching.
- Legacy session handling.
- Frontend production build.

Some automated tests use mocked database, vector-store and LLM integrations. A separate live integration test against the actual PostgreSQL, ChromaDB and Groq services is recommended before production release.

## Future Improvements

Potential areas for further development:

- Hybrid retrieval combining semantic and keyword search.
- More advanced PDF and DOCX parsing.
- Streaming LLM responses.
- User authentication and multi-user access.
- Persistent source citations in PostgreSQL.
- Evaluation using retrieval precision, recall and answer faithfulness.
- Document deletion and management.
- Improved handling of large documents.

##

