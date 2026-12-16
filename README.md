# NoteAI – AI-Powered Notes and PDF Assistant

## Project Overview

NoteAI is a full-stack AI application that helps users manage personal notes and interact with PDF documents using Generative AI.

Users can create, edit and delete notes, upload and process PDF documents, and ask questions based on the content of uploaded documents.

The application uses Retrieval-Augmented Generation (RAG) to retrieve relevant information from PDF documents and generate answers with source references.

## Key Features

- Create, view, edit and delete notes.
- Upload and manage PDF documents.
- Extract text and split it into smaller chunks.
- Generate embeddings and store them in a FAISS vector index.
- Retrieve relevant document content based on user questions.
- Generate AI answers using Groq.
- Display source document names and page references.
- Maintain chat history.
- View notes and document counts on the dashboard.

## Technology Stack

### Frontend
- React.js
- Vite
- HTML
- CSS
- JavaScript

### Backend
- Node.js
- Express.js
- REST API

### Database
- Neon PostgreSQL
- pg (Node.js PostgreSQL driver)

### AI and Machine Learning
- Python
- FastAPI
- PyMuPDF – PDF text extraction
- Sentence Transformers – Text embeddings
- all-MiniLM-L6-v2 – Embedding model
- FAISS – Vector similarity search
- Groq API – Large Language Model (LLM)

### Development Tools
- Visual Studio Code
- Git and GitHub
- PowerShell / Command Prompt

## System Architecture

NoteAI consists of three main services:

### 1. Frontend – React
- Runs on `http://localhost:5173`
- Provides the user interface.
- Allows users to manage notes, upload PDFs and ask AI questions.
- Sends API requests to the Express backend.

### 2. Backend – Node.js and Express
- Runs on `http://127.0.0.1:5000`
- Handles frontend API requests.
- Performs database operations using Neon PostgreSQL.
- Manages PDF uploads and document processing.
- Coordinates retrieval and AI answer generation using Groq.
- Communicates with the Python service.

### 3. AI Service – Python and FastAPI
- Runs on `http://127.0.0.1:8000`
- Extracts text from PDF documents using PyMuPDF.
- Splits extracted text into chunks.
- Converts text into vector embeddings.
- Uses FAISS to retrieve relevant document chunks.

### RAG Workflow

1. User uploads a PDF.
2. Backend sends the PDF to the Python service.
3. Python extracts text and creates chunks.
4. Text chunks are converted into embeddings.
5. FAISS stores the vectors for similarity search.
6. User asks a question.
7. FAISS retrieves relevant chunks.
8. Backend fetches the matching text and source details from Neon.
9. Groq generates an answer using the retrieved evidence.
10. Frontend displays the answer and document references.

## Prerequisites

Before running NoteAI, install the following tools:

- Node.js and npm
- Python
- Visual Studio Code
- Git
- A Neon PostgreSQL account
- A Groq API account

## Project Requirements

- Internet connection for Neon, Groq and initial AI model download.
- Sample text-based PDF documents for testing.
- Python virtual environment with the required packages.
- Node.js dependencies installed in the frontend and backend folders.

## How to Run the Project

NoteAI requires three services to run simultaneously.

### Terminal 1 – Start the Python AI Service

```powershell
cd "C:\Ai note taker\rag_engine"
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### Terminal 2 – Start the Express Backend

```powershell
cd "C:\Ai note taker\backend"
node server.js
```

### Terminal 3 – Start the React Frontend

```powershell
cd "C:\Ai note taker\frontend"
cmd /c npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

### Open the Application

Frontend: http://localhost:5173

Backend: http://127.0.0.1:5000

Python AI Service: http://127.0.0.1:8000

Keep all three terminals running while using NoteAI.

## First-Time Setup

### 1. Clone the Repository

```bash
git clone https://github.com/nareshkesagani/NoteAI.git
cd NoteAI
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Install Backend Dependencies

Open a new terminal:

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create `backend/.env` using the `.env.example` template.

Configure your own:
- Neon PostgreSQL connection string.
- Groq API key.
- Groq model ID.

Never upload `.env` or share API keys publicly.

### 5. Set Up the Python Environment

Open another terminal:

```bash
cd rag_engine
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

### 6. Set Up the Database

Run the SQL statements from `database/schema.sql` in your Neon PostgreSQL SQL Editor.

Use your own Neon database credentials.