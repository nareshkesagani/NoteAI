
import { useState, useEffect } from "react";

import {
  getNotes,
  createNote,
  updateNote,
  deleteNote
} from "../api";

export default function Notes() {
  const [notes, setNotes] = useState([]);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load notes from the backend
  async function loadNotes() {
    try {
      setLoading(true);
      setError("");

      const data = await getNotes();

      setNotes(data);
    } catch (err) {
      setError("Unable to load notes. Please check your backend.");
    } finally {
      setLoading(false);
    }
  }

  // Load notes when the component opens
  useEffect(() => {
    loadNotes();
  }, []);

  // Create or update a note
  async function handleSubmit(event) {
    event.preventDefault();

    if (!title.trim()) {
      setError("Please enter a note title.");
      return;
    }

    try {
      setError("");

      const note = {
        title: title.trim(),
        content
      };

      if (editingId !== null) {
        await updateNote(editingId, note);
      } else {
        await createNote(note);
      }

      setTitle("");
      setContent("");
      setEditingId(null);

      await loadNotes();
    } catch (err) {
      setError("Unable to save note. Please try again.");
    }
  }

  // Prepare a note for editing
  function handleEdit(note) {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
  }

  // Delete a note
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await deleteNote(id);

      await loadNotes();
    } catch (err) {
      setError("Unable to delete note.");
    }
  }

  // Clear the form
  function handleCancel() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setError("");
  }

  return (
    <section>
      <h1>My Notes</h1>

      <div className="card">
        <h3>
          {editingId !== null ? "Edit Note" : "Create New Note"}
        </h3>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Enter note title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
          />

          <br />
          <br />

          <textarea
            placeholder="Write your note here..."
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={5}
          />

          <br />
          <br />

          <button type="submit">
            {editingId !== null ? "Update Note" : "Save Note"}
          </button>

          {editingId !== null && (
            <button type="button" onClick={handleCancel}>
              Cancel
            </button>
          )}
        </form>
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <h2>Saved Notes ({notes.length})</h2>

      {loading ? (
        <p>Loading notes...</p>
      ) : notes.length === 0 ? (
        <p>No notes yet. Create your first note!</p>
      ) : (
        notes.map((note) => (
          <div className="card" key={note.id}>
            <h3>{note.title}</h3>

            <p>{note.content}</p>

            <button onClick={() => handleEdit(note)}>
              Edit
            </button>

            <button onClick={() => handleDelete(note.id)}>
              Delete
            </button>
          </div>
        ))
      )}
    </section>
  );
}
