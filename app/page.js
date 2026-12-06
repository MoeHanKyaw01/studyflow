"use client";

import { useEffect, useState } from "react";
import AssignmentControls from "./assignment-controls";

const columns = [
  {
    key: "pending",
    label: "To do",
    description: "Ready when you are",
  },
  {
    key: "in_progress",
    label: "In progress",
    description: "Keep the momentum",
  },
  {
    key: "completed",
    label: "Completed",
    description: "One step closer",
  },
];

function localToday() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function daysBetween(date, today) {
  if (!today) return NaN;

  const toUTC = (value) => {
    const [year, month, day] = value.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };

  return Math.round((toUTC(date) - toUTC(today)) / 86400000);
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function matchesDeadline(item, filter, today) {
  if (filter === "all") return true;
  if (item.status === "completed") return false;

  const days = daysBetween(item.due_date, today);

  if (filter === "overdue") return days < 0;
  if (filter === "today") return days === 0;

  return days > 0 && days <= 7;
}

export default function Home() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [today, setToday] = useState("");
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState("all");
  const [deadline, setDeadline] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);

  function refreshAssignments() {
    setRefreshKey((current) => current + 1);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadAssignments() {
      setError("");

      try {
        const response = await fetch("/api/assignments", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load assignments.");
        }

        if (!Array.isArray(data.assignments)) {
          throw new Error("The API returned an unexpected response.");
        }

        setAssignments(data.assignments);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load assignments.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    setToday(localToday());
    loadAssignments();

    const timer = setInterval(() => {
      setToday(localToday());
    }, 60000);

    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [refreshKey]);

  const courses = [
    ...new Set(assignments.map((item) => item.course)),
  ].sort();

  const pending = assignments.filter(
    (item) => item.status === "pending"
  ).length;

  const inProgress = assignments.filter(
    (item) => item.status === "in_progress"
  ).length;

  const completed = assignments.filter(
    (item) => item.status === "completed"
  ).length;

  const progress = assignments.length
    ? Math.round((completed / assignments.length) * 100)
    : 0;

  const visible = assignments.filter((item) => {
    const text = `${item.title} ${item.course}`.toLowerCase();

    return (
      text.includes(search.trim().toLowerCase()) &&
      (course === "all" || item.course === course) &&
      matchesDeadline(item, deadline, today)
    );
  });

  const deadlines = [
    { key: "all", label: "All assignments" },
    { key: "overdue", label: "Overdue" },
    { key: "today", label: "Due today" },
    { key: "week", label: "Next 7 days" },
  ];

  const stats = [
    {
      label: "Total assignments",
      value: assignments.length,
      caption: "Everything in one place",
    },
    {
      label: "To do",
      value: pending,
      caption: "Your next starting point",
    },
    {
      label: "In progress",
      value: inProgress,
      caption: "Small steps count",
    },
    {
      label: "Completed",
      value: completed,
      caption: "Give yourself some credit",
    },
  ];

  return (
    <main className="workspace sf-redesign">
      <header className="topbar">
        <a className="brand" href="/" aria-label="StudyFlow home">
          <span className="brand-icon">sf</span>
          StudyFlow<span className="brand-dot">.</span>
        </a>

        <div className="header-actions">
          <span className="workspace-label">
            STUDENT WORKSPACE
          </span>

          {!loading && !error && (
            <AssignmentControls onChanged={refreshAssignments} />
          )}
        </div>
      </header>
      <div className="sf-breadcrumb">Workspace <span>/</span> Overview</div>

      <section className="intro">
        <div>
          <p className="eyebrow">YOUR STUDY COMMAND CENTER</p>
          <h1>Stay focused.<br /><span>Get things done.</span></h1>
          <p className="subtitle">
            Manage your coursework, track deadlines, and make progress every day.
          </p>
        </div>

        {!loading && !error && (
          <span className="live-label">
            <span />
            Connected to MySQL
          </span>
        )}
      </section>

      {loading ? (
        <div className="message" role="status">
          Loading your workspace…
        </div>
      ) : error ? (
        <div className="message error" role="alert">
          <p>{error}</p>
          <p>Check that the application and MySQL service are running.</p>
          <button
            type="button"
            className="small-button"
            onClick={refreshAssignments}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="stats" aria-label="Assignment summary">
            {stats.map((stat) => (
              <article className="stat" key={stat.label}>
                <div className="stat-label"><span className="stat-symbol" aria-hidden="true">{["▦", "◷", "↗", "✓"][stats.indexOf(stat)]}</span><p>{stat.label}</p></div>
                <strong>{String(stat.value).padStart(2, "0")}</strong>
                <small>{stat.caption}</small>
              </article>
            ))}
          </section>

          <div className="content-layout">
            <section
              className="board-area"
              aria-label="Assignment board"
            >
              <div className="section-heading">
                <div>
                  <p className="eyebrow">
                    WORKSPACE / TASKS
                  </p>
                  <h2>Assignment board</h2>
                </div>

                <span className="result-count">
                  {visible.length} showing
                </span>
              </div>

              <div className="filters">
                <input
                  aria-label="Search assignments"
                  placeholder="Search assignments or courses…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />

                <select
                  aria-label="Filter by course"
                  value={course}
                  onChange={(event) => setCourse(event.target.value)}
                >
                  <option value="all">All courses</option>

                  {courses.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="board">
                {columns.map((column) => {
                  const items = visible.filter(
                    (item) => item.status === column.key
                  );

                  return (
                    <section
                      className={`column ${column.key}`}
                      key={column.key}
                    >
                      <div className="column-heading">
                        <h3>
                          <span className="status-dot" />
                          {column.label}
                        </h3>

                        <span className="column-count">
                          {items.length}
                        </span>
                      </div>

                      <p className="column-description">
                        {column.description}
                      </p>

                      <div className="card-list">
                        {items.length === 0 && (
                          <div className="empty-column">
                            No assignments here.
                          </div>
                        )}

                        {items.map((item) => {
                          const overdue =
                            item.status !== "completed" &&
                            daysBetween(item.due_date, today) < 0;

                          return (
                            <article
                              className="assignment-card"
                              key={item.id}
                            >
                              <div className="card-top">
                                <span className="course-tag">
                                  {item.course}
                                </span>

                                <span
                                  className={`priority ${item.priority}`}
                                >
                                  {item.priority}
                                </span>
                              </div>

                              <h4>{item.title}</h4>

                              {item.notes && (
                                <p className="notes">
                                  {item.notes}
                                </p>
                              )}

                              <footer className="card-footer">
                                <time dateTime={item.due_date}>
                                  {formatDate(item.due_date)}
                                </time>

                                {overdue ? (
                                  <span className="overdue-tag">
                                    Overdue
                                  </span>
                                ) : item.status === "completed" ? (
                                  <span className="done-tag">
                                    Done ✓
                                  </span>
                                ) : null}
                              </footer>

                              <AssignmentControls
                                item={item}
                                onChanged={refreshAssignments}
                              />
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </section>

            <aside className="sidebar">
              <section className="side-panel">
                <p className="eyebrow">
                  SMART FILTERS
                </p>
                <h2>Deadline focus</h2>

                <p className="panel-description">
                  Choose a view to narrow your board.
                </p>

                <div className="deadline-list">
                  {deadlines.map((filter) => {
                    const count = assignments.filter((item) =>
                      matchesDeadline(item, filter.key, today)
                    ).length;

                    return (
                      <button
                        type="button"
                        key={filter.key}
                        className={
                          deadline === filter.key ? "active" : ""
                        }
                        aria-pressed={deadline === filter.key}
                        onClick={() => setDeadline(filter.key)}
                      >
                        <span>{filter.label}</span>
                        <strong>{count}</strong>
                      </button>
                    );
                  })}
                </div>

                <small className="helper">
                  Deadline counts exclude completed work,
                  except “All”.
                </small>
              </section>

              <section className="progress-panel">
                <p className="eyebrow">
                  YOUR PERFORMANCE
                </p>
                <h2>Overall completion</h2>

                <strong className="progress-number">
                  {progress}%
                </strong>

                <progress
                  aria-label="Overall assignment completion"
                  value={progress}
                  max="100"
                />

                <p>
                  {completed} of {assignments.length} assignments
                  completed.
                </p>
              </section>
            </aside>
          </div>

          <footer className="site-footer">
            StudyFlow © {new Date().getFullYear()} · Built for better study habits.
          </footer>
        </>
      )}
      <style jsx global>{`
.sf-redesign.workspace { --sf-bg:#0b1020; --sf-panel:#131b2e; --sf-line:#28334a; --sf-text:#eef2ff; --sf-muted:#a2aec6; --sf-accent:#a99aff; box-sizing:border-box; min-height:100vh; width:100%; max-width:none; margin:0; padding:0 clamp(18px,4vw,64px) 24px; background:radial-gradient(ellipse at 75% 0%,#222044 0%,transparent 45%),var(--sf-bg); color:var(--sf-text); font-family:Inter,ui-sans-serif,system-ui,-apple-system,sans-serif; font-size:14px; line-height:1.5; color-scheme:dark; }
.sf-redesign *, .sf-redesign *::before,.sf-redesign *::after {box-sizing:border-box;}
.sf-redesign h1,.sf-redesign h2,.sf-redesign h3,.sf-redesign h4,.sf-redesign p {margin:0;}
.sf-redesign button,.sf-redesign input,.sf-redesign select {font:inherit;}
.sf-redesign button {cursor:pointer;}
.sf-redesign button:focus-visible,.sf-redesign input:focus-visible,.sf-redesign select:focus-visible,.sf-redesign a:focus-visible {outline:2px solid #b4a6ff;outline-offset:3px;}
.sf-redesign .topbar {display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:82px;padding:16px 0;border-bottom:1px solid var(--sf-line);background:transparent;position:relative;}
.sf-redesign .brand {display:flex;align-items:center;gap:10px;color:#fff;font-size:23px;font-weight:800;letter-spacing:-1px;text-decoration:none;}
.sf-redesign .brand-icon {display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#7864ed;color:white;font-size:18px;letter-spacing:-1px;box-shadow:0 5px 20px #7864ed44;}
.sf-redesign .brand-dot {color:#a99aff;margin-left:-10px;}
.sf-redesign .header-actions {display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:flex-end;}
.sf-redesign .workspace-label {font-size:10px;letter-spacing:1.5px;color:var(--sf-muted);font-weight:700;}
.sf-redesign .sf-breadcrumb {display:flex;gap:10px;color:var(--sf-muted);font-size:12px;padding:22px 0 16px;}
.sf-redesign .sf-breadcrumb span {color:#686e91;}
.sf-redesign .intro {display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding:30px clamp(20px,3vw,40px);margin:0 0 24px;border:1px solid #38365e;border-radius:24px;background:linear-gradient(115deg,#1b2541,#211c40 70%,#302357);}
.sf-redesign .eyebrow {font-size:10px;letter-spacing:1.7px;font-weight:800;color:var(--sf-accent);margin-bottom:8px;}
.sf-redesign .intro h1 {font-size:clamp(30px,4vw,49px);letter-spacing:-1.8px;line-height:1.12;font-weight:800;color:#fff;}
.sf-redesign .intro h1 span {color:#b7a7ff;}
.sf-redesign .subtitle {color:#bac5dc;font-size:14px;max-width:530px;margin-top:14px;}
.sf-redesign .live-label {display:flex;align-items:center;gap:8px;white-space:nowrap;color:#a7e8ce;background:#183a37;border:1px solid #2c5750;border-radius:999px;padding:8px 12px;font-size:11px;}
.sf-redesign .live-label span {width:7px;height:7px;background:#4ade9e;border-radius:50%;box-shadow:0 0 10px #4ade9e88;}
.sf-redesign .stats {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:0 0 28px;}
.sf-redesign .stat {min-width:0;background:var(--sf-panel);border:1px solid var(--sf-line);border-radius:17px;padding:18px;box-shadow:none;}
.sf-redesign .stat-label {display:flex;align-items:center;gap:9px;color:#b8c2d7;font-weight:600;font-size:12px;}
.sf-redesign .stat-symbol {display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:9px;background:#302a52;color:#c1b2ff;font-size:19px;}
.sf-redesign .stat:nth-child(2) .stat-symbol {background:#343044;color:#c6c7db;}.sf-redesign .stat:nth-child(3) .stat-symbol {background:#3b3022;color:#ffd18a;}.sf-redesign .stat:nth-child(4) .stat-symbol {background:#1b3b36;color:#80e1b8;}
.sf-redesign .stat strong {display:block;font-size:36px;letter-spacing:-1.5px;line-height:1.3;margin:12px 0 3px;color:#f4f6ff;}.sf-redesign .stat small {font-size:11px;color:var(--sf-muted);}
.sf-redesign .content-layout {display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:22px;align-items:start;}
.sf-redesign .board-area {min-width:0;background:transparent;padding:0;border:0;box-shadow:none;}
.sf-redesign .section-heading {display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 16px;}.sf-redesign h2 {font-size:21px;letter-spacing:-.5px;color:var(--sf-text);font-weight:750;}.sf-redesign .result-count,.sf-redesign .column-count {color:#c3c9e1;background:#252d43;padding:4px 10px;border-radius:8px;font-size:12px;white-space:nowrap;}
.sf-redesign .filters {display:grid;grid-template-columns:minmax(0,1fr) minmax(130px,190px);gap:10px;margin-bottom:16px;}
.sf-redesign .filters input,.sf-redesign .filters select {min-width:0;width:100%;padding:12px 14px;border:1px solid var(--sf-line);border-radius:10px;background:#141d30;color:var(--sf-text);outline-offset:2px;}.sf-redesign .filters input::placeholder {color:#8e9bb5;}
.sf-redesign .board {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start;}
.sf-redesign .column {min-width:0;padding:13px;border:1px solid var(--sf-line);border-top:3px solid #8290b0;border-radius:14px;background:#101829;min-height:270px;}.sf-redesign .column.in_progress {border-top-color:#e4ad58;}.sf-redesign .column.completed {border-top-color:#4ad5a2;}
.sf-redesign .column-heading {display:flex;align-items:center;justify-content:space-between;gap:5px;}.sf-redesign .column-heading h3 {display:flex;align-items:center;gap:7px;font-size:13px;font-weight:750;color:#e9edfa;}.sf-redesign .status-dot {width:8px;height:8px;border-radius:50%;background:#8290b0;flex:none;}.sf-redesign .in_progress .status-dot {background:#e4ad58;}.sf-redesign .completed .status-dot {background:#4ad5a2;}
.sf-redesign .column-description {color:#9daac2;font-size:11px;margin:5px 0 15px;}.sf-redesign .card-list {display:flex;flex-direction:column;gap:10px;}.sf-redesign .empty-column {border:1px dashed #34415b;border-radius:10px;color:#9daac2;text-align:center;padding:25px 8px;font-size:12px;}
.sf-redesign .assignment-card {min-width:0;border:1px solid #303b53;border-radius:12px;background:#1a2438;padding:13px;box-shadow:0 4px 10px #0002;transition:border-color .2s,transform .2s;}.sf-redesign .assignment-card:hover {border-color:#7770b3;transform:translateY(-2px);}.sf-redesign .card-top {display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;}.sf-redesign .course-tag,.sf-redesign .priority,.sf-redesign .overdue-tag,.sf-redesign .done-tag {border-radius:6px;padding:3px 7px;font-size:10px;font-weight:700;overflow-wrap:anywhere;}.sf-redesign .course-tag {background:#34305b;color:#c9bbff;}.sf-redesign .priority {background:#2c384d;color:#c5d0e6;text-transform:capitalize;}.sf-redesign .priority.high,.sf-redesign .overdue-tag {background:#492b3b;color:#ffb1bf;}.sf-redesign .priority.medium {background:#443727;color:#ffd28e;}.sf-redesign .priority.low,.sf-redesign .done-tag {background:#1d403b;color:#8ce8c3;}.sf-redesign .assignment-card h4 {font-size:15px;font-weight:700;line-height:1.4;margin:12px 0 7px;color:#f2f4fd;overflow-wrap:anywhere;}.sf-redesign .notes {font-size:12px;color:#aebbd0;overflow-wrap:anywhere;white-space:pre-wrap;}.sf-redesign .card-footer {display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:14px 0 10px;padding-top:10px;border-top:1px solid #303b53;color:#aebbd0;font-size:11px;}
.sf-redesign .sidebar {display:flex;flex-direction:column;gap:15px;min-width:0;}.sf-redesign .side-panel,.sf-redesign .progress-panel {background:var(--sf-panel);border:1px solid var(--sf-line);border-radius:16px;padding:19px;color:var(--sf-text);box-shadow:none;}.sf-redesign .panel-description,.sf-redesign .progress-panel p,.sf-redesign .helper {color:var(--sf-muted);font-size:12px;margin-top:8px;}.sf-redesign .deadline-list {display:flex;flex-direction:column;gap:6px;margin:16px 0;}.sf-redesign .deadline-list button {width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left;background:transparent;border:1px solid transparent;color:#bac5db;border-radius:9px;padding:9px 10px;font-size:12px;}.sf-redesign .deadline-list button:hover {background:#202b41;}.sf-redesign .deadline-list button.active {background:#30294f;border-color:#54467c;color:#d6caff;}.sf-redesign .deadline-list button strong {font-size:12px;}.sf-redesign .progress-number {display:block;font-size:43px;line-height:1.3;letter-spacing:-2px;color:#b9a8ff;margin:10px 0;}.sf-redesign progress {width:100%;height:9px;border:0;border-radius:20px;overflow:hidden;appearance:none;background:#29334a;accent-color:#9a85ff;}.sf-redesign progress::-webkit-progress-bar {background:#29334a;}.sf-redesign progress::-webkit-progress-value {background:linear-gradient(90deg,#7864ed,#b6a4ff);border-radius:20px;}.sf-redesign progress::-moz-progress-bar {background:#9a85ff;border-radius:20px;}
.sf-redesign .message {padding:25px;border:1px solid var(--sf-line);border-radius:14px;background:var(--sf-panel);color:var(--sf-text);}.sf-redesign .message.error {border-color:#754354;}.sf-redesign .small-button {background:#7864ed;color:#fff;border:0;border-radius:8px;padding:9px 13px;margin-top:10px;}.sf-redesign .site-footer {margin-top:32px;padding:18px 0;border-top:1px solid var(--sf-line);text-align:center;color:var(--sf-muted);font-size:11px;}
@media(max-width:1150px){.sf-redesign .content-layout{grid-template-columns:minmax(0,1fr);}.sf-redesign .sidebar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));}.sf-redesign .column{padding:14px;}}
@media(max-width:700px){.sf-redesign .stats{grid-template-columns:repeat(2,minmax(0,1fr));}.sf-redesign .intro{align-items:flex-start;flex-direction:column;}.sf-redesign .board{grid-template-columns:1fr;}.sf-redesign .sidebar{grid-template-columns:1fr;}.sf-redesign .workspace-label{display:none;}.sf-redesign .filters{grid-template-columns:1fr;}.sf-redesign .stat{padding:13px;}.sf-redesign .topbar{flex-wrap:wrap;}.sf-redesign .column{min-height:0;}}
@media(prefers-reduced-motion:reduce){.sf-redesign .assignment-card{transition:none;}.sf-redesign .assignment-card:hover{transform:none;}}
`}</style>
    </main>
  );
}