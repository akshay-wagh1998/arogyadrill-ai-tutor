import React, { useEffect, useRef, useState } from "react";
import { createTutor, askTutor, onDeviceStatus, isOfflineTutor } from "./tutor.js";
import { Drills } from "./drills.jsx";

export default function App() {
  const [tab, setTab] = useState("tutor");
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [device, setDevice] = useState("checking");
  const [offlineMode, setOfflineMode] = useState(false);
  const [error, setError] = useState("");
  const tutorRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    onDeviceStatus().then(setDevice);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns]);

  async function ask(e) {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setQuestion("");
    setError("");
    setBusy(true);
    setTurns((t) => [...t, { role: "user", text: q }]);
    try {
      if (!tutorRef.current) {
        tutorRef.current = createTutor();
        if (isOfflineTutor(tutorRef.current)) setOfflineMode(true);
      }
      const history = turns.map((t) => ({ role: t.role === "user" ? "user" : "model", text: t.text }));
      const answer = await askTutor(tutorRef.current, q, history.slice(-6));
      setTurns((t) => [...t, { role: "model", text: answer }]);
    } catch (err) {
      setError(err?.message || "Could not reach a model. Check your connection and Firebase setup.");
    } finally {
      setBusy(false);
    }
  }

  const deviceBadge = {
    checking: "Checking on-device model…",
    unavailable: "Cloud AI (on-device not available in this browser)",
    "downloadable": "Cloud AI (on-device model ready to download)",
    "downloadable-wifi-only": "Cloud AI (on-device model needs Wi-Fi to download)",
    downloading: "Downloading on-device model…",
    available: "On-device AI ready (Gemini Nano)",
    unknown: "Cloud AI",
  }[device] || "Cloud AI";

  const badge = offlineMode
    ? "Offline reference mode (built-in answers)"
    : deviceBadge;

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>ArogyaDrill AI Tutor</h1>
          <p className="tagline">Study drills and an AI tutor for ASHA &amp; ANM workers. Works offline first.</p>
        </div>
        <span className={"badge " + (!offlineMode && device === "available" ? "on" : "off")}>{badge}</span>
      </header>

      <nav className="tabs">
        <button className={tab === "tutor" ? "active" : ""} onClick={() => setTab("tutor")}>Ask the tutor</button>
        <button className={tab === "drills" ? "active" : ""} onClick={() => setTab("drills")}>Daily drills</button>
      </nav>

      {tab === "tutor" && (
        <main className="chat">
          <div className="messages">
            {turns.length === 0 && (
              <p className="hint">
                Ask anything from your training: immunisation schedules, ANC visits, TB screening,
                nutrition counselling. Short questions work best.
              </p>
            )}
            {turns.map((t, i) => (
              <div key={i} className={"bubble " + t.role}>{t.text}</div>
            ))}
            {busy && <div className="bubble model typing">Thinking…</div>}
            <div ref={chatEndRef} />
          </div>
          {error && <p className="error">{error}</p>}
          <form className="composer" onSubmit={ask}>
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. When is the second dose of HPV vaccine given?"
              disabled={busy}
            />
            <button type="submit" disabled={busy || !question.trim()}>Send</button>
          </form>
          <p className="footnote">
            Answers come from the on-device model when available, otherwise from the cloud.
            Always follow your supervisor's guidance for urgent cases.
          </p>
        </main>
      )}

      {tab === "drills" && <Drills />}
    </div>
  );
}
