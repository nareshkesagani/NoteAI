
const express = require("express");
const db = require("../db");

const router = express.Router();
const { setIndexReady } = require("../indexState");

const PYTHON_URL = "http://127.0.0.1:8000";

router.post("/rebuild", async (req, res) => {
  try {
    setIndexReady(false);
    // Get chunks belonging to ready documents
    const result = await db.query(`
      SELECT c.id, c.content
      FROM chunks c
      INNER JOIN documents d
        ON c.document_id = d.id
      WHERE d.status = 'ready'
      ORDER BY c.id
    `);

    // Send chunks to Python for FAISS index creation
    const pythonResponse = await fetch(
      `${PYTHON_URL}/rebuild`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chunks: result.rows
        }),
        signal: AbortSignal.timeout(120000)
      }
    );

    if (!pythonResponse.ok) {
      throw new Error("Python index rebuild failed.");
    }

    const pythonData = await pythonResponse.json();
    setIndexReady(true);

    res.json({
      message: "Search index rebuilt successfully",
      indexed: pythonData.indexed
    });

  } catch (error) {
    setIndexReady(false);
    console.error("Index rebuild failed:", error.message);

    res.status(500).json({
      message: "Could not rebuild search index."
    });
  }
});

module.exports = router;