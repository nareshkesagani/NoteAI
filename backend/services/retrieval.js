
const db = require("../db");
const { isIndexReady } = require("../indexState");

const PYTHON_URL =
  process.env.PYTHON_URL || "http://127.0.0.1:8000";

// Retrieve relevant document passages
async function retrieveSources(question, documentId) {
  // Check whether the FAISS index is ready
  if (!isIndexReady()) {
    throw new Error("Search index is not ready. Please rebuild the index.");
  }
// Get chunk IDs belonging only to the selected document
const documentResult = await db.query(
  `
    SELECT c.id
    FROM chunks c
    INNER JOIN documents d
      ON c.document_id = d.id
    WHERE d.id = $1
      AND d.status = 'ready'
    ORDER BY c.id
  `,
  [documentId]
);

const allowedIds = documentResult.rows.map((row) => row.id);

if (allowedIds.length === 0) {
  return [];
}
  // Send the question to Python FAISS search
  const pythonResponse = await fetch(`${PYTHON_URL}/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
  question,
  top_k: 5,
  allowed_ids: allowedIds,
}),
    signal: AbortSignal.timeout(30000),
  });

  if (!pythonResponse.ok) {
    throw new Error("Python search service failed.");
  }

  const pythonData = await pythonResponse.json();
  const hits = pythonData.hits || [];
  const MIN_SIMILARITY = 0.50;

const filteredHits = hits.filter(
  (hit) => hit.score >= MIN_SIMILARITY
);
  console.log(
  "FAISS similarity scores:",
  hits.map((hit) => hit.score)
);

 if (filteredHits.length === 0) {
  return [];
}

  // Keep the IDs and scores returned by FAISS
 const chunkIds = filteredHits.map((hit) => hit.id);
const scoreMap = new Map(
  filteredHits.map((hit) => [hit.id, hit.score])
);

  // Fetch original text and document details from Neon
  const result = await db.query(
    `
      SELECT
        c.id,
        c.content,
        c.page_number,
        d.filename
      FROM chunks c
      INNER JOIN documents d
        ON c.document_id = d.id
  WHERE c.id = ANY($1::int[])
  AND c.document_id = $2
  AND d.status = 'ready'
    `,
   [chunkIds, documentId]
  );

  // Preserve the ranking returned by FAISS
  const sources = result.rows
    .map((row) => ({
      chunk_id: row.id,
      filename: row.filename,
      page_number: row.page_number,
      content: row.content,
      score: scoreMap.get(row.id),
    }))
    .filter((source) => source.score !== undefined);

  return sources;
}

module.exports = { retrieveSources };
