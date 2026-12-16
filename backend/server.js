
const express = require("express");
const cors = require("cors");

require("dotenv").config();

const pool = require("./db");

const notesRouter = require("./routes/notes");
const documentsRouter = require("./routes/documents");
const indexRouter = require("./routes/index");
const retrieveRouter = require("./routes/retrieve");
const llmRouter = require("./routes/llm");
const chatRouter = require("./routes/chat");
const chatsRouter = require("./routes/chats");

const app = express();

app.use(cors({
 origin: "http://localhost:5173"
}));
app.use(express.json());
app.use("/api/notes", notesRouter);
app.use("/api/documents", documentsRouter);
app.use("/api/index", indexRouter);
app.use("/api", retrieveRouter);
app.use("/api", llmRouter);
app.use("/api", chatRouter);
app.use("/api", chatsRouter);

// Backend health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Express is running"
  });
});

// Neon PostgreSQL health check
app.get("/api/db-health", async (req, res) => {
  try {
    const result = await pool.query("SELECT 1 AS ok");

    res.json({
      status: "ok",
      message: "Database connected successfully",
      result: result.rows[0]
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed"
    });
  }
});


// Start server
app.listen(5000, "127.0.0.1", async () => {
  console.log("API: http://127.0.0.1:5000");

  // Rebuild FAISS index when backend starts
  try {
    const response = await fetch("http://127.0.0.1:8000/health");

    if (!response.ok) {
      throw new Error("Python service is not healthy.");
    }

    const rebuildResponse = await fetch(
      "http://127.0.0.1:5000/api/index/rebuild",
      { method: "POST" }
    );

    if (!rebuildResponse.ok) {
      throw new Error("Index rebuild failed.");
    }

    const result = await rebuildResponse.json();
    console.log("Startup index rebuild successful:", result.indexed);
  } catch (error) {
    console.error("Startup index rebuild failed:", error.message);
    console.log("Please start Python and retry the index rebuild.");
  }
});