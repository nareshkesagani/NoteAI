
import { useEffect, useState } from "react";

function Documents() {
  const [documents, setDocuments] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [processingIds, setProcessingIds] = useState([]);
  const [error, setError] = useState("");
  const [rebuildingIndex, setRebuildingIndex] = useState(false);

  const API_URL = "http://127.0.0.1:5000/api/documents";

  // Load documents from backend
  async function loadDocuments() {
    try {
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Could not load documents");
      }

      const data = await response.json();
      setDocuments(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  // Upload PDF
  async function handleUpload(event) {
    event.preventDefault();

    if (!selectedFile) {
      setError("Please select a PDF file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      setUploading(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || "PDF upload failed");
      }

      setSelectedFile(null);
      event.target.reset();

      await loadDocuments();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  // Process PDF
  async function handleProcess(id) {
    try {
      setError("");

      setProcessingIds((previous) => [...previous, id]);

      const response = await fetch(`${API_URL}/${id}/process`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || data.detail || "PDF processing failed"
        );
      }

      await loadDocuments();

      alert(`PDF processed successfully! Chunks saved: ${data.chunks_saved}`);
    } catch (err) {
      await loadDocuments();
      setError(err.message);
    } finally {
      setProcessingIds((previous) =>
        previous.filter((documentId) => documentId !== id)
      );
    }
  }

  // Delete document
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this PDF?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Could not delete document");
      }

      await loadDocuments();
    } catch (err) {
      setError(err.message);
    }
  }

  // Rebuild FAISS search index
  async function handleRebuildIndex() {
    try {
      setRebuildingIndex(true);
      setError("");

      const response = await fetch(
        "http://127.0.0.1:5000/api/index/rebuild",
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Index rebuild failed.");
      }

      alert(
        `Index rebuilt successfully! Indexed chunks: ${data.indexed}`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setRebuildingIndex(false);
    }
  }

  return (
    <div style={{ padding: "24px" }}>
      <h2>Documents</h2>
      <p>Upload and manage your PDF documents.</p>

      <form onSubmit={handleUpload}>
        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={(event) =>
            setSelectedFile(event.target.files[0] || null)
          }
        />

        <button type="submit" disabled={uploading || rebuildingIndex}>
          {uploading ? "Uploading..." : "Upload PDF"}
        </button>
      </form>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      <hr />

      <h3>Search Index</h3>

      <button
        type="button"
        onClick={handleRebuildIndex}
        disabled={rebuildingIndex || uploading || processingIds.length > 0}
      >
        {rebuildingIndex ? "Rebuilding Index..." : "Rebuild Index"}
      </button>

      <hr />

      <h3>Uploaded Documents ({documents.length})</h3>

      {loading ? (
        <p>Loading documents...</p>
      ) : documents.length === 0 ? (
        <p>No documents uploaded yet.</p>
      ) : (
        documents.map((document) => {
          const isProcessing = processingIds.includes(document.id);

          return (
            <div
              key={document.id}
              style={{
                border: "1px solid #ccc",
                padding: "12px",
                marginBottom: "10px",
                borderRadius: "8px",
              }}
            >
              <strong>{document.filename}</strong>

              <p>Status: {isProcessing ? "processing" : document.status}</p>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  marginTop: "10px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    window.open(
                      `${API_URL}/${document.id}/view`,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                >
                  View PDF
                </button>

                <button
                  type="button"
                  onClick={() => handleProcess(document.id)}
                  disabled={
                    isProcessing ||
                    rebuildingIndex ||
                    uploading ||
                    document.status === "processing" ||
                    document.status === "ready"
                  }
                >
                  {isProcessing
                    ? "Processing..."
                    : document.status === "failed"
                    ? "Retry"
                    : document.status === "ready"
                    ? "Processed"
                    : "Process PDF"}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(document.id)}
                  disabled={rebuildingIndex || uploading || isProcessing}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

export default Documents;
