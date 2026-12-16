
import { useEffect, useState } from "react";

function Chat() {
  const [question, setQuestion] = useState("");
  const [documents, setDocuments] = useState([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDocuments() {
      try {
        const response = await fetch(
          "http://127.0.0.1:5000/api/documents"
        );

        if (!response.ok) {
          throw new Error("Could not load documents.");
        }

        const data = await response.json();

        setDocuments(
          (Array.isArray(data) ? data : data.documents || [])
            .filter((doc) => doc.status === "ready")
        );
      } catch (err) {
        setError(err.message);
      }
    }

    loadDocuments();
  }, []);

  useEffect(() => {
    async function loadChatHistory() {
      try {
        const response = await fetch(
          "http://127.0.0.1:5000/api/chats"
        );

        if (!response.ok) {
          throw new Error("Could not load chat history.");
        }

        const data = await response.json();
        setChatHistory(data.chats || []);
      } catch (err) {
        setError(err.message);
      }
    }

    loadChatHistory();
  }, []);

  // Load complete conversation
  async function loadChat(id) {
    try {
      setError("");

      const response = await fetch(
        `http://127.0.0.1:5000/api/chats/${id}/messages`
      );

      if (!response.ok) {
        throw new Error("Could not load this chat.");
      }

      const data = await response.json();

      setChatId(id);
      setMessages(data.messages || []);
      setQuestion("");
    } catch (err) {
      setError(err.message);
    }
  }

  // Ask a question
  async function handleAsk(event) {
    event.preventDefault();

    if (!question.trim()) {
      setError("Please enter a question.");
      return;
    }

    setLoading(true);
    setError("");

    const currentQuestion = question.trim();

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: currentQuestion,
            document_id: Number(selectedDocumentId),
            ...(chatId ? { chat_id: chatId } : {}),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Retrieval failed.");
      }

      setChatId(data.chat_id);

      // Add both messages to the conversation
      setMessages((previousMessages) => [
        ...previousMessages,
        {
          role: "user",
          content: currentQuestion,
        },
        {
          role: "assistant",
          content: data.answer || "",
          sources: data.sources || [],
        },
      ]);

      setQuestion("");

      const historyResponse = await fetch(
        "http://127.0.0.1:5000/api/chats"
      );

      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        setChatHistory(historyData.chats || []);
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-history">
        <button
          type="button"
          onClick={() => {
            setChatId(null);
            setQuestion("");
            setMessages([]);
            setError("");
          }}
        >
          + New Chat
        </button>

        <h3>Previous Chats</h3>

        {chatHistory.map((chat) => (
          <button
            key={chat.id}
            type="button"
            onClick={() => loadChat(chat.id)}
          >
            {chat.title}
          </button>
        ))}
      </div>

      <h2>Ask Your Documents</h2>
      <p>Ask a question and find relevant passages from your PDFs.</p>

      <select
        value={selectedDocumentId}
        onChange={(event) => setSelectedDocumentId(event.target.value)}
      >
        <option value="">Select a document</option>

        {documents.map((doc) => (
          <option key={doc.id} value={doc.id}>
            {doc.filename}
          </option>
        ))}
      </select>

      <div className="conversation">
        {messages.map((message, index) => (
          <div
            className="message-card"
            key={message.id || `${message.role}-${index}`}
          >
            <h3>
              {message.role === "user" ? "You" : "AI Assistant"}
            </h3>

            <p>{message.content}</p>

            {message.role === "assistant" &&
              message.sources?.map((source, sourceIndex) => (
                <div
                  className="source-card"
                  key={source.chunk_id || sourceIndex}
                >
                  <h4>{source.filename}</h4>
                  <p>Page: {source.page_number ?? "Unknown"}</p>
                  <p>
                    Similarity score:{" "}
                    {Number(source.score).toFixed(3)}
                  </p>
                  <p>{source.content}</p>
                </div>
              ))}
          </div>
        ))}
      </div>

      <form onSubmit={handleAsk}>
        <input
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Enter your question..."
          maxLength={1000}
        />

        <button
          type="submit"
          disabled={loading || !selectedDocumentId}
        >
          {loading ? "Searching..." : "Ask"}
        </button>
      </form>

      {error && <p className="error-message">{error}</p>}

      {messages.length === 0 && !error && (
        <p>No messages yet. Ask your first question!</p>
      )}
    </div>
  );
}

export default Chat;
