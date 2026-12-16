
const express = require("express");
const db = require("../db");

const router = express.Router();

// Create a new chat
router.post("/chats", async (req, res) => {
  const { title } = req.body;

  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Chat title must be between 1 and 100 characters.",
    });
  }

  try {
    const result = await db.query(
      `INSERT INTO chats (title)
       VALUES ($1)
       RETURNING id, title, created_at`,
      [title.trim()]
    );

    res.status(201).json({ chat: result.rows[0] });
  } catch (error) {
    console.error("Create chat failed:", error.message);
    res.status(500).json({
      message: "Could not create chat.",
    });
  }
});

// Get all chats
router.get("/chats", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, title, created_at
       FROM chats
       ORDER BY created_at DESC`
    );

    res.json({ chats: result.rows });
  } catch (error) {
    console.error("Get chats failed:", error.message);
    res.status(500).json({
      message: "Could not load chat history.",
    });
  }
});

// Get messages for one chat
router.get("/chats/:id/messages", async (req, res) => {
  const chatId = Number(req.params.id);

  if (!Number.isInteger(chatId) || chatId <= 0) {
    return res.status(400).json({
      message: "Invalid chat ID.",
    });
  }

  try {
    const result = await db.query(
      `SELECT id, chat_id, role, content, sources, created_at
       FROM messages
       WHERE chat_id = $1
       ORDER BY created_at ASC, id ASC`,
      [chatId]
    );

    res.json({ messages: result.rows });
  } catch (error) {
    console.error("Get messages failed:", error.message);
    res.status(500).json({
      message: "Could not load chat messages.",
    });
  }
});

module.exports = router;
