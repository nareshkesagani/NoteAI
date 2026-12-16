
const express = require("express");
const { generate } = require("../services/llm");

const router = express.Router();

router.post("/llm-test", async (req, res) => {
  const { question } = req.body;

  if (
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 1000
  ) {
    return res.status(400).json({
      message: "Question must be between 1 and 1000 characters.",
    });
  }

  try {
    const answer = await generate([
      {
        role: "user",
        content: question.trim(),
      },
    ]);

    res.json({ answer });
  } catch (error) {
    console.error("LLM test failed:", error.status || "Unknown error");

    const status =
      error.status === 401 ? 401 :
      error.status === 429 ? 429 : 502;

    res.status(status).json({
      message: "Could not generate an AI response. Check your Groq configuration.",
    });
  }
});

module.exports = router;
