import { useEffect, useState } from "react";
import api from "./services/api";
import "./App.css";

function App() {
  const [status, setStatus] = useState("Checking...");
  const [database, setDatabase] = useState("Checking...");
  const [error, setError] = useState("");

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await api.get("./api/health");

        setStatus(response.data.server);
        setDatabase(response.data.database);
        setError("");

      } catch (err) {
        setStatus("Offline");
        setDatabase("Disconnected");
        setError(
          err.response?.data?.message || "cannot connect to backend"
        );
      }
    };

    checkBackend();
  }, []);

  return(
    <div className="app">
      <header className="navbar">
        <h2>TestPilot AI</h2>
        <span className="tag"> Autonomous Testing Platform </span>
      </header>

      <main className="container">
        <h1> Welcome to TestPilot AI</h1>

        <p className="subtitle">
          Your intelligent website testing assistant.
        </p>

        <div className="status-grid">

          <div className="status-card">
            <h3> Backend Status </h3>
            <p>{status}</p>
          </div>

          <div className="status-card">
            <h3>Database Status</h3>
            <p>{database}</p>
          </div>
          
        </div>

        {error && (
          <p className="error">{error}</p>
        )}

        <div className="welcome-card">
          <h2>Development Environment Ready</h2>
          <p>
            Your TestPilot AI development
            foundation is being built.
          </p>
        </div>
      </main>
    </div>
  );
}

export default App;