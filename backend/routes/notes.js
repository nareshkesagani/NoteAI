
const express = require("express");
const router = express.Router();
const db = require("../db");

// 1. GET all notes
router.get("/", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM notes ORDER BY id DESC"
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get notes failed:", error.message);
    res.status(500).json({ error: "Could not fetch notes" });
  }
});

// 2. CREATE a new note
router.post("/", async (req, res) => {
  const { title, content } = req.body;

  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 200 ||
    (content !== undefined && typeof content !== "string")
  ) {
    return res.status(400).json({ error: "Invalid note" });
  }

  try {
    const result = await db.query(
      "INSERT INTO notes (title, content) VALUES ($1, $2) RETURNING *",
      [title.trim(), content ?? ""]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Create note failed:", error.message);
    res.status(500).json({ error: "Could not create note" });
  }
});

// 3. UPDATE an existing note
router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { title, content } = req.body;

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 200 ||
    typeof content !== "string"
  ) {
    return res.status(400).json({ error: "Invalid note" });
  }

  try {
    const result = await db.query(
      `UPDATE notes
       SET title = $1, content = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [title.trim(), content, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Update notes failed:", error.message);
    res.status(500).json({ error: "Could not update note" });
  }
});

// 4. DELETE a note
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid note ID" });
  }

  try {
    const result = await db.query(
      "DELETE FROM notes WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.status(204).send();
  } catch (error) {
    console.error("Delete note failed:", error.message);
    res.status(500).json({ error: "Could not delete note" });
  }
});

module.exports = router;
