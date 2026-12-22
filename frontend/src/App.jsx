import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle
} from "lucide-react";

import {
  createTest,
  getAllTests,
  getScreenshotUrl
} from "./services/testService";

import "./App.css";

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleString();
}

function StatusBadge({ status }) {
  const config = {
    queued: {
      label: "Queued",
      className: "queued",
      icon: Clock3
    },
    running: {
      label: "Running",
      className: "running",
      icon: LoaderCircle
    },
    completed: {
      label: "Completed",
      className: "completed",
      icon: CheckCircle2
    },
    failed: {
      label: "Failed",
      className: "failed",
      icon: XCircle
    }
  };

  const item = config[status] || config.queued;
  const Icon = item.icon;

  return (
    <span className={`status-badge ${item.className}`}>
      <Icon size={14} />
      {item.label}
    </span>
  );
}

function App() {
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [tests, setTests] = useState([]);
  const [selectedTest, setSelectedTest] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const fetchTests = useCallback(async () => {
    try {
      const response = await getAllTests();

      const records = response.data || [];

      setTests(records);

      setSelectedTest((current) => {
        if (!current) return null;

        return (
          records.find((item) => item._id === current._id) ||
          current
        );
      });

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load test history. Check your backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial data loading and automatic refresh.
  useEffect(() => {
    fetchTests();

    const interval = setInterval(() => {
      fetchTests();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchTests]);

  // Dashboard statistics.
  const statistics = useMemo(() => {
    return {
      total: tests.length,

      completed: tests.filter(
        (test) => test.status === "completed"
      ).length,

      running: tests.filter(
        (test) =>
          test.status === "running" ||
          test.status === "queued"
      ).length,

      issues: tests.reduce(
        (total, test) =>
          total + (test.results?.errorsFound || 0),
        0
      )
    };
  }, [tests]);

  // Search test history.
  const filteredTests = useMemo(() => {
    return tests.filter((test) =>
      test.targetUrl
        ?.toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [tests, search]);

  // Submit new website test.
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!websiteUrl.trim()) {
      setError("Please enter a website URL.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await createTest(websiteUrl.trim());

      const newTest = response.data;

      setWebsiteUrl("");
      setSelectedTest(newTest);

      setSuccess("Your website test has been queued successfully.");

      await fetchTests();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create test. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectTest = (test) => {
    setSelectedTest(test);
    setSuccess("");
  };

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={23} />
          </div>

          <div>
            <h2>TestPilot AI</h2>
            <span>Autonomous Testing</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <a href="#overview" className="nav-item active">
            <LayoutDashboard size={18} />
            Dashboard
          </a>

          <a href="#history" className="nav-item">
            <Activity size={18} />
            Test History
          </a>

          <a href="#new-test" className="nav-item">
            <Globe size={18} />
            New Website Test
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="online-dot"></span>
            <div>
              <strong>System online</strong>
              <small>Testing service ready</small>
            </div>
          </div>
        </div>

      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <span className="breadcrumb">
              Workspace / Dashboard
            </span>
            <h1>Testing Dashboard</h1>
          </div>

          <button
            className="refresh-button"
            onClick={fetchTests}
            title="Refresh test history"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        <div className="content-container">

          {/* Welcome section */}
          <section className="welcome-section" id="overview">
            <div>
              <h2>Welcome to TestPilot AI</h2>

              <p>
                Automate website inspection and discover
                potential issues with Playwright.
              </p>
            </div>

            <div className="welcome-icon">
              <ShieldCheck size={42} />
            </div>
          </section>

          {/* Notifications */}
          {error && (
            <div className="alert error-alert">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {success && (
            <div className="alert success-alert">
              <CheckCircle2 size={18} />
              {success}
            </div>
          )}

          {/* Statistics */}
          <section className="stats-grid">

            <div className="stat-card">
              <div className="stat-icon blue">
                <Activity size={20} />
              </div>

              <div>
                <p>Total Tests</p>
                <h3>{statistics.total}</h3>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon green">
                <CheckCircle2 size={20} />
              </div>

              <div>
                <p>Completed</p>
                <h3>{statistics.completed}</h3>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon purple">
                <Clock3 size={20} />
              </div>

              <div>
                <p>Active Tests</p>
                <h3>{statistics.running}</h3>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon orange">
                <AlertCircle size={20} />
              </div>

              <div>
                <p>Issues Found</p>
                <h3>{statistics.issues}</h3>
              </div>
            </div>

          </section>

          {/* New test form */}
          <section className="panel new-test-panel" id="new-test">

            <div className="panel-heading">
              <div>
                <h2>Start a new website test</h2>
                <p>
                  Enter the URL of a website you are authorized to test.
                </p>
              </div>

              <div className="panel-icon">
                <Globe size={22} />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="test-form">

              <div className="url-input-wrapper">
                <Globe size={19} />

                <input
                  type="url"
                  placeholder="https://your-website.com"
                  value={websiteUrl}
                  onChange={(event) =>
                    setWebsiteUrl(event.target.value)
                  }
                  required
                />
              </div>

              <button
                type="submit"
                className="primary-button"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={18} className="spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Start Testing
                    <ArrowUpRight size={18} />
                  </>
                )}
              </button>

            </form>

            <div className="form-note">
              <ShieldCheck size={15} />
              Only submit websites you own or have permission to test.
            </div>

          </section>

          {/* Test history */}
          <section className="panel history-panel" id="history">

            <div className="panel-heading history-heading">
              <div>
                <h2>Recent Test Runs</h2>
                <p>Monitor your website testing activity.</p>
              </div>

              <div className="search-box">
                <Search size={17} />

                <input
                  type="text"
                  placeholder="Search website..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>
            </div>

            {loading ? (
              <div className="empty-state">
                <LoaderCircle className="spin" size={28} />
                <p>Loading test history...</p>
              </div>
            ) : filteredTests.length === 0 ? (
              <div className="empty-state">
                <Globe size={32} />
                <h3>No test runs found</h3>
                <p>
                  Submit a website URL to start your first test.
                </p>
              </div>
            ) : (

              <div className="table-wrapper">
                <table>

                  <thead>
                    <tr>
                      <th>Website</th>
                      <th>Status</th>
                      <th>Pages</th>
                      <th>Issues</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredTests.map((test) => (
                      <tr key={test._id}>

                        <td>
                          <div className="website-cell">
                            <div className="website-icon">
                              <Globe size={17} />
                            </div>

                            <span>{test.targetUrl}</span>
                          </div>
                        </td>

                        <td>
                          <StatusBadge status={test.status} />
                        </td>

                        <td>
                          {test.results?.pagesVisited || 0}
                        </td>

                        <td>
                          {test.results?.errorsFound || 0}
                        </td>

                        <td className="date-cell">
                          {new Date(test.createdAt).toLocaleDateString()}
                        </td>

                        <td>
                          <button
                            className="view-button"
                            onClick={() => selectTest(test)}
                          >
                            View
                            <ArrowUpRight size={15} />
                          </button>
                        </td>

                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            )}

          </section>

          {/* Selected test details */}
          {selectedTest && (
            <section className="panel detail-panel">

              <div className="panel-heading">
                <div>
                  <h2>Test Details</h2>
                  <p>{selectedTest.targetUrl}</p>
                </div>

                <StatusBadge status={selectedTest.status} />
              </div>

              <div className="detail-grid">

                <div className="detail-item">
                  <span>Pages visited</span>
                  <strong>
                    {selectedTest.results?.pagesVisited || 0}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Links checked</span>
                  <strong>
                    {selectedTest.results?.linksChecked || 0}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Buttons inspected</span>
                  <strong>
                    {selectedTest.results?.buttonsChecked || 0}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Forms inspected</span>
                  <strong>
                    {selectedTest.results?.formsChecked || 0}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Issues detected</span>
                  <strong>
                    {selectedTest.results?.errorsFound || 0}
                  </strong>
                </div>

              </div>

              <div className="detail-meta">
                <p>
                  <strong>Created:</strong>{" "}
                  {formatDate(selectedTest.createdAt)}
                </p>

                <p>
                  <strong>Started:</strong>{" "}
                  {formatDate(selectedTest.startedAt)}
                </p>

                <p>
                  <strong>Completed:</strong>{" "}
                  {formatDate(selectedTest.completedAt)}
                </p>
              </div>

              {selectedTest.errorMessage && (
                <div className="alert error-alert">
                  <AlertCircle size={18} />
                  {selectedTest.errorMessage}
                </div>
              )}

              <h3 className="subheading">Detected Issues</h3>

              {!selectedTest.issues?.length ? (
                <p className="muted-text">
                  No issues have been recorded for this test.
                </p>
              ) : (
                <div className="issue-list">
                  {selectedTest.issues.map((issue, index) => (
                    <div className="issue-item" key={index}>
                      <AlertCircle size={17} />

                      <div>
                        <strong>{issue.type}</strong>
                        <p>{issue.message}</p>
                        <small>{issue.pageUrl}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <h3 className="subheading">Screenshots</h3>

              {!selectedTest.screenshots?.length ? (
                <p className="muted-text">
                  Screenshots will appear here when available.
                </p>
              ) : (
                <div className="screenshot-grid">
                  {selectedTest.screenshots.map((screenshot, index) => (
                    <a
                      key={index}
                      href={getScreenshotUrl(selectedTest._id, index)}
                      target="_blank"
                      rel="noreferrer"
                      className="screenshot-card"
                    >
                      <img
                        src={getScreenshotUrl(selectedTest._id, index)}
                        alt={`Screenshot ${index + 1}`}
                        loading="lazy"
                      />

                      <span>
                        Screenshot {index + 1}
                        <ExternalLink size={14} />
                      </span>
                    </a>
                  ))}
                </div>
              )}

            </section>
          )}

          <footer className="footer">
            TestPilot AI · Autonomous Website Testing Platform
          </footer>

        </div>
      </main>

    </div>
  );
}

export default App;