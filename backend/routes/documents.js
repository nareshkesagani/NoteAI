
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const db = require("../db");

const router = express.Router();
const { setIndexReady } = require("../indexState");

// Rebuild FAISS search index using all ready document chunks

async function rebuildSearchIndex() {
  setIndexReady(false);

  const result = await db.query(`
    SELECT c.id, c.content
    FROM chunks c
    INNER JOIN documents d ON c.document_id = d.id
    WHERE d.status = 'ready'
    ORDER BY c.id
  `);

  const response = await fetch("http://127.0.0.1:8000/rebuild", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ chunks: result.rows }),
    signal: AbortSignal.timeout(120000)
  });

  if (!response.ok) {
    throw new Error("FAISS index rebuild failed");
  }

  const data = await response.json();

  setIndexReady(true);

  return data;
}


// 1. Create the uploads directory
const uploadDir = path.resolve(__dirname, "../uploads");

fs.mkdirSync(uploadDir, { recursive: true });

// 2. Configure Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    cb(null, crypto.randomUUID() + ".pdf");
  }
});

// 3. Allow PDF files up to 10 MB
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// Helper: check that the file is a real PDF
function isValidPdf(filePath) {
  const buffer = Buffer.alloc(5);

  const fd = fs.openSync(filePath, "r");

  try {
    const bytesRead = fs.readSync(fd, buffer, 0, 5, 0);
    return bytesRead === 5 && buffer.toString() === "%PDF-";
  } finally {
    fs.closeSync(fd);
  }
}

// POST: Upload a PDF
router.post("/", (req, res) => {
  upload.single("file")(req, res, async (error) => {
    if (error) {
      if (error instanceof multer.MulterError &&
          error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          error: "PDF must be 10 MB or smaller"
        });
      }

      return res.status(400).json({
        error: "PDF upload failed"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: "Please select a PDF file"
      });
    }

    const filePath = path.resolve(uploadDir, req.file.filename);

    try {
      const extension = path.extname(req.file.originalname).toLowerCase();

      if (
        extension !== ".pdf" ||
        req.file.mimetype !== "application/pdf" ||
        !isValidPdf(filePath)
      ) {
        fs.unlinkSync(filePath);

        return res.status(400).json({
          error: "Only valid PDF files are allowed"
        });
      }

      const result = await db.query(
        `INSERT INTO documents (filename, stored_name, status)
         VALUES ($1, $2, 'uploaded')
         RETURNING id, filename, stored_name, status, created_at`,
        [req.file.originalname, req.file.filename]
      );

      return res.status(201).json(result.rows[0]);

    } catch (error) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      console.error("PDF upload failed:", error.message);

      return res.status(500).json({
        error: "Could not save document"
      });
    }
  });
});

// GET: List uploaded documents
router.get("/", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, filename, status, created_at
       FROM documents
       ORDER BY id DESC`
    );

    res.json(result.rows);

  } catch (error) {
    console.error("Get documents failed:", error.message);

    res.status(500).json({
      error: "Could not fetch documents"
    });
  }
});


// PROCESS: Extract PDF text using Python and save chunks in Neon
router.post("/:id/process", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid document ID" });
  }

  let client;
  let transactionStarted = false;

  try {
    // 1. Find the document
    const result = await db.query(
      "SELECT filename, stored_name FROM documents WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Document not found" });
    }

    const { filename, stored_name: storedName } = result.rows[0];

    // 2. Safely locate the PDF
    const filePath = path.resolve(uploadDir, storedName);

    if (
      path.basename(storedName) !== storedName ||
      !filePath.startsWith(uploadDir + path.sep)
    ) {
      return res.status(400).json({ error: "Invalid file path" });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "PDF file not found" });
    }

    // 3. Update document status
    await db.query(
      "UPDATE documents SET status = 'processing' WHERE id = $1",
      [id]
    );

    // 4. Read the PDF
    const pdfBuffer = await fs.promises.readFile(filePath);

    // 5. Send PDF to Python FastAPI
    const form = new FormData();

    form.append(
      "file",
      new Blob([pdfBuffer], { type: "application/pdf" }),
      filename
    );

    let pythonResponse;

    try {
      pythonResponse = await fetch(
        "http://127.0.0.1:8000/extract",
        {
          method: "POST",
          body: form
        }
      );
    } catch (error) {
      const serviceError = new Error(
        "Python service is unavailable. Please check that it is running."
      );
      serviceError.statusCode = 503;
      throw serviceError;
    }

    // 6. Read Python response
    const pythonData = await pythonResponse.json();

    if (!pythonResponse.ok) {
      const extractionError = new Error(
        pythonData.detail || "PDF text extraction failed"
      );
      extractionError.statusCode = 422;
      throw extractionError;
    }

    const chunks = pythonData.chunks;

    if (!Array.isArray(chunks) || chunks.length === 0) {
      throw new Error("No readable text chunks were returned.");
    }

    // 7. Save chunks using a database transaction
    client = await db.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // Remove previous chunks when retrying
    await client.query(
      "DELETE FROM chunks WHERE document_id = $1",
      [id]
    );

    for (const chunk of chunks) {
      if (
        !Number.isInteger(chunk.page_number) ||
        chunk.page_number <= 0 ||
        typeof chunk.content !== "string" ||
        !chunk.content.trim()
      ) {
        throw new Error("Python returned an invalid text chunk.");
      }

      await client.query(
        `INSERT INTO chunks (document_id, page_number, content)
         VALUES ($1, $2, $3)`,
        [id, chunk.page_number, chunk.content]
      );
    }

    // 8. Mark document as ready
    await client.query(
      "UPDATE documents SET status = 'ready' WHERE id = $1",
      [id]
    );

    // Save the chunks and Ready status permanently
      await client.query("COMMIT");
      transactionStarted = false;

    // Rebuild FAISS index after successful PDF processing
let indexResult = null;
let indexRebuildFailed = false;

try {
  indexResult = await rebuildSearchIndex();
} catch (error) {
  indexRebuildFailed = true;
  console.error("Automatic index rebuild failed:", error.message);
}

    if (indexRebuildFailed) {
  return res.status(503).json({
    message: "PDF processed, but search index rebuild failed. Please retry.",
    document_id: id,
    chunks_saved: chunks.length,
    status: "ready",
    index_status: "failed"
  });
}

res.json({
  message: "PDF processed successfully",
  document_id: id,
  chunks_saved: chunks.length,
  status: "ready",
  index_status: "ready",
  indexed: indexResult.indexed
});

  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError.message);
      }
    }

    // Mark document as failed so it can be retried
    try {
      await db.query(
        "UPDATE documents SET status = 'failed' WHERE id = $1",
        [id]
      );
    } catch (statusError) {
      console.error("Status update failed:", statusError.message);
    }

    console.error("PDF processing failed:", error.message);

    if (!res.headersSent) {
      res.status(error.statusCode || 500).json({
        error: error.message || "PDF processing failed"
      });
    }

  } finally {
    if (client) {
      client.release();
    }
  }
});


// VIEW a PDF document
router.get("/:id/view", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid document ID" });
  }

  try {
    const result = await db.query(
      "SELECT filename, stored_name FROM documents WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Document not found" });
    }

    const storedName = result.rows[0].stored_name;
    const filePath = path.resolve(uploadDir, storedName);

    // Ensure the file stays inside the uploads folder
    if (
      path.basename(storedName) !== storedName ||
      !filePath.startsWith(uploadDir + path.sep)
    ) {
      return res.status(400).json({ error: "Invalid file path" });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "PDF file not found" });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${result.rows[0].filename.replace(/["\\]/g, "_")}"`
    );

    const fileStream = fs.createReadStream(filePath);
    fileStream.on("error", (error) => {
      console.error("PDF viewing failed:", error.message);
      if (!res.headersSent) {
        res.status(500).end("Could not open PDF");
      } else {
        res.destroy(error);
      }
    });

    fileStream.pipe(res);
  } catch (error) {
    console.error("View document failed:", error.message);
    res.status(500).json({ error: "Could not open PDF" });
  }
});


// DELETE: Delete a document
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      error: "Invalid document ID"
    });
  }

  try {
    const result = await db.query(
      `SELECT stored_name FROM documents WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Document not found"
      });
    }

    const storedName = result.rows[0].stored_name;
    const filePath = path.resolve(uploadDir, storedName);

    // Ensure the file is inside the uploads directory
    if (path.dirname(filePath) !== uploadDir) {
      return res.status(400).json({
        error: "Invalid stored file path"
      });
    }

    await db.query(
      "DELETE FROM documents WHERE id = $1",
      [id]
    );

    if (fs.existsSync(filePath)) {
  fs.unlinkSync(filePath);
}

// Rebuild FAISS after document deletion
try {
  await rebuildSearchIndex();
} catch (error) {
  console.error("Index rebuild after deletion failed:", error.message);

  return res.status(503).json({
    message: "Document deleted, but index rebuild failed. Please retry.",
    index_status: "failed"
  });
}

res.status(204).send();

  } catch (error) {
    console.error("Delete document failed:", error.message);

    res.status(500).json({
      error: "Could not delete document"
    });
  }
});

module.exports = router;
