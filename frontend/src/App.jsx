import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Flame,
  HelpCircle,
  Landmark,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { API_BASE_URL, analyzeComplaint, checkBackendHealth } from "./api";

const SAMPLE_COMPLAINTS = [
  {
    label: "Road Damage (EN)",
    text: "There is a deep pothole near MG Road Metro Station causing traffic jams and two-wheeler accidents for the past week.",
  },
  {
    label: "Garbage (HI)",
    text: "अंधेरी वेस्ट में स्टेशन रोड के पास पिछले 4 दिनों से कचरा नहीं उठाया गया है और बहुत बदबू आ रही है।",
  },
  {
    label: "Water Leakage (MR)",
    text: "कोथरूडमधील कर्वे रोडवर पाण्याची पाईपलाईन फुटली असून मोठ्या प्रमाणात पाणी वाया जात आहे.",
  },
  {
    label: "Missing Location",
    text: "Streetlights are not working since yesterday and the whole area is pitch dark at night.",
  },
];

const HISTORY_STORAGE_KEY = "civichelp_history_v1";

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [backendStatus, setBackendStatus] = useState("checking");
  const [backendMessage, setBackendMessage] = useState("Checking API...");

  const [message, setMessage] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [approved, setApproved] = useState(false);
  const [history, setHistory] = useState(loadHistory);

  async function refreshHealth() {
    setBackendStatus("checking");
    try {
      const data = await checkBackendHealth();
      setBackendStatus("online");
      setBackendMessage(data?.message || "API Online");
    } catch {
      setBackendStatus("offline");
      setBackendMessage("Backend offline");
    }
  }

  useEffect(() => {
    refreshHealth();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  async function runAnalysis(textToAnalyze) {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) {
      setError("Please enter a civic complaint before submitting.");
      return;
    }

    setLoading(true);
    setError("");
    setApproved(false);
    setCopied(false);

    try {
      const data = await analyzeComplaint(trimmed);
      setResult(data);

      if (data?.status === "completed") {
        setHistory((prev) => {
          const entry = {
            id: Date.now(),
            input: trimmed,
            result: data,
            createdAt: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          };
          return [entry, ...prev].slice(0, 6);
        });
      }
    } catch (err) {
      setError(
        err.message ||
          `Could not connect to backend at ${API_BASE_URL}. Make sure FastAPI is running.`
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runAnalysis(message);
  }

  function handleFollowUpSubmit(e) {
    e.preventDefault();
    const extra = followUp.trim();
    if (!extra) return;

    const combined = `${message.trim()}\nAdditional details: ${extra}`;
    setMessage(combined);
    setFollowUp("");
    runAnalysis(combined);
  }

  function handleReset() {
    setMessage("");
    setFollowUp("");
    setResult(null);
    setError("");
    setApproved(false);
    setCopied(false);
  }

  function handleCopyDraft() {
    if (!result || result.status !== "completed") return;
    const text = [
      `To: ${result.suggested_department}`,
      `Subject: ${result.subject}`,
      "",
      result.complaint,
      "",
      `Recommended Action: ${result.recommended_action}`,
    ].join("\n");

    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleDownloadDraft() {
    if (!result || result.status !== "completed") return;
    const content = [
      `Department: ${result.suggested_department}`,
      `Category: ${result.category}`,
      `Location: ${result.location}`,
      `Urgency: ${result.urgency}`,
      `Subject: ${result.subject}`,
      "",
      result.complaint,
      "",
      `Recommended Action: ${result.recommended_action}`,
      "",
      `Note: ${result.disclaimer}`,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "civic-complaint-draft.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  function getUrgencyClass(urgency) {
    if (urgency === "High") return "urgency-badge urgency-high";
    if (urgency === "Medium") return "urgency-badge urgency-medium";
    return "urgency-badge urgency-low";
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <Building2 size={22} />
            </div>
            <div>
              <div className="brand-title">CivicHelp AI</div>
              <div className="brand-subtitle">
                Multilingual Civic Issue Extraction &amp; Formal Complaint
                Assistant
              </div>
            </div>
          </div>

          <button
            type="button"
            className="status-pill"
            onClick={refreshHealth}
            title={`API Base URL: ${API_BASE_URL} (click to re-check)`}
          >
            <span className={`status-dot ${backendStatus}`} />
            <span>{backendMessage}</span>
          </button>
        </div>
      </header>

      <main className="main-container">
        <div className="stack">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Describe Your Civic Issue</h2>
              <span className="lang-badge">English • हिन्दी • मराठी</span>
            </div>

            <form onSubmit={handleSubmit}>
              <textarea
                className="textarea"
                placeholder="Describe the issue, location/landmark, and how urgent it is..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={loading}
              />

              <div className="examples-row">
                <span className="examples-label">Try sample:</span>
                {SAMPLE_COMPLAINTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setMessage(sample.text);
                      setError("");
                    }}
                    disabled={loading}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              <div className="actions-row">
                <span className="char-hint">
                  {message.trim().length} characters
                </span>

                <div className="btn-group">
                  {(message || result) && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleReset}
                      disabled={loading}
                    >
                      <RotateCcw size={16} />
                      Reset
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading || !message.trim()}
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Send size={16} />
                        Generate Complaint
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </section>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Unable to process complaint</strong>
                <div>{error}</div>
              </div>
            </div>
          )}

          {result?.status === "needs_more_information" && (
            <section className="card followup-card">
              <div className="card-header">
                <h2 className="card-title">
                  <HelpCircle size={19} color="#d97706" />
                  More Information Needed
                </h2>
                {result.category && (
                  <span className="lang-badge">
                    Detected: {result.category}
                  </span>
                )}
              </div>

              <p style={{ margin: 0, color: "var(--text-muted)" }}>
                {result.message}
              </p>

              {Array.isArray(result.questions) && result.questions.length > 0 && (
                <ul className="question-list">
                  {result.questions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              )}

              <form className="followup-form" onSubmit={handleFollowUpSubmit}>
                <input
                  type="text"
                  className="input"
                  placeholder="Add location, road name, landmark, or extra details..."
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="submit"
                  className="btn btn-teal"
                  disabled={loading || !followUp.trim()}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      Updating...
                    </>
                  ) : (
                    "Add Details & Retry"
                  )}
                </button>
              </form>
            </section>
          )}

          {result?.status === "completed" && (
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <CheckCircle2 size={19} color="#0f766e" />
                  Generated Civic Complaint Draft
                </h2>
              </div>

              <div className="meta-grid">
                <div className="meta-box">
                  <div className="meta-label">
                    <Tag size={13} /> Category
                  </div>
                  <div className="meta-value">{result.category}</div>
                </div>

                <div className="meta-box">
                  <div className="meta-label">
                    <Flame size={13} /> Urgency
                  </div>
                  <div className="meta-value">
                    <span className={getUrgencyClass(result.urgency)}>
                      {result.urgency}
                    </span>
                  </div>
                </div>

                <div className="meta-box">
                  <div className="meta-label">
                    <MapPin size={13} /> Location
                  </div>
                  <div className="meta-value">{result.location}</div>
                </div>

                <div className="meta-box">
                  <div className="meta-label">
                    <Landmark size={13} /> Suggested Department
                  </div>
                  <div className="meta-value">
                    {result.suggested_department}
                  </div>
                </div>
              </div>

              <div className="draft-section">
                <div className="draft-field">
                  <div className="draft-label">Subject</div>
                  <div className="draft-subject">{result.subject}</div>
                </div>

                <div className="draft-field">
                  <div className="draft-label">Formal Complaint</div>
                  <div className="draft-body">{result.complaint}</div>
                </div>

                <div className="draft-field">
                  <div className="draft-label">Recommended Action</div>
                  <div className="draft-body">{result.recommended_action}</div>
                </div>
              </div>

              <div className="draft-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleCopyDraft}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? "Copied to Clipboard" : "Copy Draft"}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleDownloadDraft}
                >
                  <Download size={16} />
                  Download .txt
                </button>
              </div>

              {result.disclaimer && (
                <div className="approval-box">
                  <div className="approval-text">
                    <strong>Human Review Required:</strong> {result.disclaimer}
                  </div>
                  <button
                    type="button"
                    className={
                      approved ? "btn btn-teal" : "btn btn-secondary"
                    }
                    onClick={() => setApproved((prev) => !prev)}
                  >
                    <ShieldCheck size={16} />
                    {approved ? "Reviewed & Approved" : "Mark as Reviewed"}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="stack">
          <section className="card">
            <div className="card-header">
              <h3 className="card-title">How It Works</h3>
            </div>
            <ul className="pipeline-list">
              <li className="pipeline-item">
                <span className="pipeline-step">1</span>
                <div>
                  <div className="pipeline-title">Multilingual Extraction</div>
                  <div className="pipeline-desc">
                    Parses English, Hindi, or Marathi text to identify category,
                    location, description, and urgency.
                  </div>
                </div>
              </li>
              <li className="pipeline-item">
                <span className="pipeline-step">2</span>
                <div>
                  <div className="pipeline-title">Completeness Check</div>
                  <div className="pipeline-desc">
                    Verifies required details and asks follow-up questions if
                    location or description is missing.
                  </div>
                </div>
              </li>
              <li className="pipeline-item">
                <span className="pipeline-step">3</span>
                <div>
                  <div className="pipeline-title">
                    Department Routing &amp; Draft
                  </div>
                  <div className="pipeline-desc">
                    Routes to the appropriate municipal department and prepares a
                    formal complaint for your review.
                  </div>
                </div>
              </li>
            </ul>
          </section>

          {history.length > 0 && (
            <section className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Clock size={16} /> Recent Drafts
                </h3>
                <button
                  type="button"
                  className="chip"
                  onClick={() => setHistory([])}
                >
                  Clear
                </button>
              </div>
              <div className="history-list">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="history-item"
                    onClick={() => {
                      setMessage(item.input);
                      setResult(item.result);
                      setError("");
                    }}
                  >
                    <div className="history-top">
                      <span>{item.result.category}</span>
                      <span>{item.createdAt}</span>
                    </div>
                    <div className="history-snippet">
                      {item.result.location} — {item.result.subject}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </aside>
      </main>
    </div>
  );
}
