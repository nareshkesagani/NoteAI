# NoteAI Build Log

## Stage 06 — Notes CRUD (2026-12-08)

### Completed
- Created Notes table in Neon PostgreSQL.
- Built GET, POST, PUT and DELETE API endpoints.
- Connected React Notes page to Express backend.
- Tested creating, editing, refreshing and deleting notes.
- Verified database connection and CRUD operations.

### Files involved
- backend/routes/notes.js
- backend/server.js
- backend/db.js
- frontend/src/api.js
- frontend/src/components/Notes.jsx
- frontend/src/App.jsx
- database/schema.sql
- .gitignore

### Verification
- Backend health check successful.
- Neon database connection successful.
- Notes CRUD tested successfully in browser.
- Deleted test note and confirmed empty list.


## Stage 07–12 — Remaining Application Development (2026-12-16)

### Completed
- Implemented PDF upload and document management.
- Integrated Python FastAPI for PDF text extraction.
- Implemented text chunking and page references.
- Generated embeddings using MiniLM.
- Integrated FAISS vector search.
- Built document retrieval preview.
- Integrated Groq for grounded AI responses.
- Added chat history.
- Added dashboard note and document counts.
- Tested application recovery after restarting services.

### GitHub Handover
- Created a public GitHub repository.
- Added project source files and documentation.
- Successfully pushed the master branch.

### Repository
https://github.com/nareshkesagani/NoteAI

### Next step
Stage 07 — PDF Upload and Document Management.