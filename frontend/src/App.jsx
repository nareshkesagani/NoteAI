
import { useState, useEffect } from "react";
import "./App.css";
import Notes from "./components/Notes"; 

export default function App() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [apiStatus, setApiStatus] = useState("Checking...");

  const tabs = ["Overview", "Notes", "Documents", "Ask AI"];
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
                <p>0 notes created</p>
              </div>

              <div className="card">
                <h3>My Documents</h3>
                <p>0 documents uploaded</p>
              </div>

              <div className="card">
                <h3>AI Assistant</h3>
                <p>Ready to help you</p>
              </div>
            </div>
          </section>
        )}

       {activeTab === "Notes" && <Notes />}

        {activeTab === "Documents" && (
          <section>
            <h1>My Documents</h1>
            <div className="card">
              <h3>No documents yet</h3>
              <p>Your uploaded PDF documents will appear here.</p>
            </div>
          </section>
        )}

        {activeTab === "Ask AI" && (
          <section>
            <h1>Ask AI</h1>
            <div className="card">
              <p>Hello! I am your NoteAI assistant.</p>
              <p>In a later stage, we will connect this section to an AI model.</p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

