
import { useState, useEffect } from "react";
import "./App.css";
import Notes from "./components/Notes";
import Documents from "./components/Documents";
import Chat from "./components/Chat";
import { getNotes, getDocuments } from "./api";

export default function App() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [apiStatus, setApiStatus] = useState("Checking...");

  const [noteCount, setNoteCount] = useState(0);
  const [documentCount, setDocumentCount] = useState(0);
  const [countError, setCountError] = useState("");

  const tabs = ["Overview", "Notes", "Documents", "Ask AI"];

  // Load dashboard counts
  useEffect(() => {
    async function loadDashboardCounts() {
      try {
        const [notesData, documentsData] = await Promise.all([
          getNotes(),
          getDocuments(),
        ]);

        const notes = Array.isArray(notesData)
          ? notesData
          : notesData.notes || [];

        const documents = Array.isArray(documentsData)
          ? documentsData
          : documentsData.documents || [];

        setNoteCount(notes.length);
        setDocumentCount(documents.length);
        setCountError("");
      } catch (error) {
        console.error("Dashboard count error:", error);
        setCountError("Could not load dashboard counts.");
      }
    }

    loadDashboardCounts();
  }, []);

  // Check backend connection
  useEffect(() => {
    fetch("http://127.0.0.1:5000/api/health")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend connection failed");
        }
        return response.json();
      })
      .then((data) => {
        setApiStatus(data.message);
      })
      .catch((error) => {
        console.error("API Error:", error);
        setApiStatus("Backend disconnected");
      });
  }, []);

  return (
    <div className="app">
      <header className="header">
        <h2>NoteAI</h2>
        <span>Your personal AI workspace</span>
      </header>

      <div className="api-status">
        <span>Backend Status:</span>
        <strong>{apiStatus}</strong>
      </div>

      <nav className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? "tab active" : "tab"}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      <main className="content">
        {activeTab === "Overview" && (
          <section>
            <h1>Welcome to NoteAI 👋</h1>
            <p>Organize your notes, manage documents and explore AI.</p>

            <div className="cards">
              <div className="card">
                <h3>My Notes</h3>
                <p>{noteCount} notes created</p>
              </div>

              <div className="card">
                <h3>My Documents</h3>
                <p>{documentCount} documents uploaded</p>
              </div>

              <div className="card">
                <h3>AI Assistant</h3>
                <p>Ready to help you</p>
              </div>
            </div>

            {countError && <p>{countError}</p>}
          </section>
        )}

        {activeTab === "Notes" && <Notes />}

        {activeTab === "Documents" && <Documents />}

        {activeTab === "Ask AI" && <Chat />}
      </main>
    </div>
  );
}
