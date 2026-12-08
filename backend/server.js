
const express = require("express");
const cors = require("cors");

require("dotenv").config();

const pool = require("./db");

const notesRouter = require("./routes/notes");

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());
app.use("/api/notes", notesRouter);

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
app.listen(5000, "127.0.0.1", () => {
  console.log("API: http://127.0.0.1:5000");
});

