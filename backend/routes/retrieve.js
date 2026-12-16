
const express = require("express");
const { retrieveSources } = require("../services/retrieval");

const router = express.Router();

router.post("/retrieve", async (req, res) => {
 const { question, document_id } = req.body;
if (!Number.isInteger(document_id) || document_id <= 0) {
  return res.status(400).json({
    message: "Please select a valid document.",
  });
}
  // Validate the user's question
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
   const sources = await retrieveSources(
  question.trim(),
  document_id
);

    res.json({ sources });
  } catch (error) {
    console.error("Retrieval failed:", error.message);

    res.status(503).json({
      message: "Could not retrieve document passages. Check the search index and Python service.",
    });
  }
});

module.exports = router;
