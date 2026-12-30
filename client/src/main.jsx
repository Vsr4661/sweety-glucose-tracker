import React, { useEffect, useState, useCallback, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Droplet,
  LayoutDashboard,
  List,
  LogOut,
  Moon,
  Plus,
  Pencil,
  Trash2,
  Sun,
  Sunrise,
  Utensils,
  X,
  Check,
  Sparkles,
  ArrowUpRight,
  ClipboardList,
  Coffee,
  CircleAlert,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "@fontsource-variable/manrope";
import "@fontsource-variable/dm-sans";
import "./styles.css";

const publicDemo = import.meta.env.VITE_PUBLIC_DEMO === "true";
const slots = [
  {
    id: "morning",
    label: "Morning",
    detail: "Fasting",
    icon: Sunrise,
    color: "sunrise",
  },
  {
    id: "breakfast",
    label: "After breakfast",
    detail: "Post-meal",
    icon: Coffee,
    color: "breakfast",
  },
  {
    id: "lunch",
    label: "After lunch",
    detail: "Post-meal",
    icon: Sun,
    color: "lunch",
  },
  {
    id: "dinner",
    label: "After dinner",
    detail: "Post-meal",
    icon: Moon,
    color: "dinner",
  },
];
const labelFor = (id) => slots.find((s) => s.id === id)?.label || id;
const fmt = (
  date,
  options = { month: "short", day: "numeric", year: "numeric" },
) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(date + "T00:00:00Z"),
  );
const shift = (date, n) => {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

async function api(path, opts = {}) {
  const response = await fetch("/api" + path, {
    credentials: "same-origin",
    ...opts,
    headers: { "Content-Type": "application/json", ...opts.headers },
  });
  if (response.status === 204) return null;
  const data = await response
    .json()
    .catch(() => ({ message: "The server returned an unexpected response." }));
  if (!response.ok) {
    const error = new Error(data.message || "Request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}
const initialForm = { email: "", password: "", name: "" };

function Logo() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <Droplet size={25} fill="currentColor" />
        <div className="brand-pulse">
          <Activity size={14} />
        </div>
      </div>
      <span>
        sweety<span className="brand-dot">.</span>
      </span>
    </div>
  );
}
function Auth({ onLogin }) {
  const [signup, setSignup] = useState(false),
    [form, setForm] = useState(initialForm),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const submit = async (e, override) => {
    e?.preventDefault();
    setError("");
    setBusy(true);
    try {
      onLogin(
        await api(
          "/auth/" + (override ? "login" : signup ? "register" : "login"),
          { method: "POST", body: JSON.stringify(override || form) },
        ),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-layout">
      <section className="auth-visual">
        <Logo />
        <div className="auth-sculpture">
          <Meter value="118.0" count={3} />
        </div>
        <div>
          <h1>
            Small readings.
            <br />
            Better awareness.
          </h1>
          <p>
            A calm space to record your glucose readings and understand your
            daily and monthly patterns.
          </p>
        </div>
        <span className="auth-note">
          <Droplet size={15} /> Your personal glucose journal
        </span>
      </section>
      <section className="auth-main">
        <div className="auth-form">
          <Logo />
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p className="muted">
            {signup
              ? "Start your personal glucose journal."
              : "Sign in to continue to your glucose journal."}
          </p>
          {publicDemo && <p className="demo-box" role="note">Portfolio demonstration only. Use sample data, not real health information. Your demo session is temporary and separate from other visitors.</p>}
          {!publicDemo && <form onSubmit={submit}>
            {signup && (
              <label>
                Name
                <input
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
                required
                minLength={signup ? 8 : undefined}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={
                  signup ? "At least 8 characters" : "Enter password"
                }
              />
            </label>
            {error && (
              <div role="alert" className="error">
                <CircleAlert size={17} />
                {error}
              </div>
            )}
            <button className="primary full" disabled={busy}>
              {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
              <ArrowRight size={18} />
            </button>
          </form>}
          {!publicDemo && <p className="auth-switch">
            {signup ? "Already have an account?" : "New to Sweety?"}{" "}
            <button
              className="text-button"
              onClick={() => {
                setSignup(!signup);
                setError("");
              }}
            >
              {signup ? "Sign in" : "Create account"}
            </button>
          </p>}
          <div className="demo-box">
            <p>
              <strong>Try the demo</strong>
              <br />
              Explore with sample glucose data.
            </p>
            <button
              className="secondary"
              disabled={busy}
              onClick={(e) =>
                submit(e, {
                  email: "demo@sweety.test",
                  password: "SweetyDemo123!",
                })
              }
            >
              Demo login <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
function Meter({ value, count }) {
  return (
    <div className="meter-scene" aria-hidden="true">
      <div className="orbit orbit-a" />
      <div className="orbit orbit-b" />
      <div className="meter-shadow" />
      <div className="meter-plate">
        <div className="meter-body">
          <div className="meter-top">
            <Droplet size={16} fill="currentColor" /> sweety
          </div>
          <div className="meter-screen">
            <span>DAILY AVG</span>
            <strong>{value ?? "—"}</strong>
            <small>mg/dL</small>
            <div className="meter-signal">
              <Activity size={24} />
              <span>{count}/4</span>
            </div>
          </div>
          <div className="meter-button">
            <div />
          </div>
        </div>
        <div className="test-strip" />
      </div>
      <div className="floating-drop">
        <Droplet size={26} fill="currentColor" strokeWidth={1.3} />
      </div>
      <div className="floating-star">
        <Sparkles size={22} />
      </div>
    </div>
  );
}
function Metric({ label, value, icon: Icon, tone, unit = "mg/dL" }) {
  return (
    <div className="metric">
      <div className={"metric-icon " + tone}>
        <Icon size={21} />
      </div>
      <span>{label}</span>
      <div className="metric-number">
        {value ?? "—"}{" "}
        {value !== null && value !== undefined && <small>{unit}</small>}
      </div>
    </div>
  );
}
function Metrics({ report }) {
  return (
    <div className="metrics">
      <Metric
        label="Highest"
        value={report?.highest}
        icon={ArrowUp}
        tone="coral"
      />
      <Metric
        label="Lowest"
        value={report?.lowest}
        icon={ArrowDown}
        tone="lavender"
      />
      <Metric
        label="Average"
        value={report?.average == null ? null : report.average.toFixed(1)}
        icon={Activity}
        tone="mint"
      />
      <Metric
        label="Readings"
        value={report?.count ?? 0}
        icon={ClipboardList}
        tone="yellow"
        unit="total"
      />
    </div>
  );
}
function Empty({ message = "Nothing recorded for this period.", onAdd }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Droplet size={28} />
      </div>
      <strong>{message}</strong>
      <p>
        {onAdd
          ? "Add a reading to start tracking."
          : "Readings will appear here once you record them."}
      </p>
      {onAdd && (
        <button className="secondary" onClick={onAdd}>
          <Plus size={16} /> Add reading
        </button>
      )}
    </div>
  );
}
function ReadingChart({ report }) {
  const grouped = {};
  for (const r of report?.readings || []) {
    (grouped[r.date] ??= []).push(r.value);
  }
  const data = Object.keys(grouped)
    .sort()
    .map((date) => ({
      date,
      value: Number(
        (
          grouped[date].reduce((a, b) => a + b, 0) / grouped[date].length
        ).toFixed(1),
      ),
    }));
  return (
    <div className="chart-container">
      {data.length ? (
        <ResponsiveContainer width="100%" height={230}>
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
          >
            <defs>
              <linearGradient id="glow" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#70a685" stopOpacity=".38" />
                <stop offset="100%" stopColor="#70a685" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="4 5"
              vertical={false}
              stroke="#e9ede7"
            />
            <XAxis
              dataKey="date"
              tickFormatter={(v) => fmt(v, { day: "numeric", month: "short" })}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#73827a" }}
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#73827a" }}
              tickLine={false}
              axisLine={false}
              domain={["auto", "auto"]}
            />
            <Tooltip
              labelFormatter={(v) => fmt(v)}
              formatter={(v) => [v + " mg/dL", "Daily average"]}
              contentStyle={{ borderRadius: 14, border: "1px solid #e5e9e2" }}
            />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="value"
              stroke="#397654"
              strokeWidth={3}
              fill="url(#glow)"
              dot={{ r: 3, fill: "#397654", stroke: "white", strokeWidth: 2 }}
              activeDot={{ r: 6 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <Empty message="No trend data yet." />
      )}
    </div>
  );
}
function DateControl({ date, setDate, today }) {
  return (
    <div className="date-controls">
      <button
        className="icon-button"
        title="Previous day"
        aria-label="Previous day"
        onClick={() => setDate(shift(date, -1))}
      >
        <ChevronLeft size={18} />
      </button>
      <label className="date-field">
        <CalendarDays size={17} />
        <input
          aria-label="Selected date"
          type="date"
          value={date}
          max={today}
          onChange={(e) => {
            if (e.target.value && e.target.value <= today)
              setDate(e.target.value);
          }}
        />
      </label>
      <button
        className="icon-button"
        title="Next day"
        aria-label="Next day"
        disabled={date >= today}
        onClick={() => setDate(shift(date, 1))}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
function ReadingsTable({ readings, onEdit, onDelete, onAdd, showDate = true }) {
  return readings.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {showDate && <th>Date</th>}
            <th>Time slot</th>
            <th>Glucose</th>
            <th className="actions-cell">Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((r) => {
            const s = slots.find((s) => s.id === r.slot),
              Icon = s?.icon || Clock3;
            return (
              <tr key={r.id}>
                {showDate && <td>{fmt(r.date)}</td>}
                <td>
                  <div className="table-slot">
                    <span className={"tiny-icon " + s?.color}>
                      <Icon size={16} />
                    </span>
                    {labelFor(r.slot)}
                    {r.slot === "morning" && <small> (fasting)</small>}
                  </div>
                </td>
                <td className="tabular">
                  <strong>{r.value}</strong> <small>mg/dL</small>
                </td>
                <td className="actions-cell">
                  <button
                    className="icon-button"
                    title="Edit reading"
                    aria-label={"Edit " + labelFor(r.slot)}
                    onClick={() => onEdit(r)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button danger-quiet"
                    title="Delete reading"
                    aria-label={"Delete " + labelFor(r.slot)}
                    onClick={() => onDelete(r)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty onAdd={onAdd} />
  );
}
function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-content">
        <header>
          <h2>{title}</h2>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
function ReadingDialog({ initial, date, today, onClose, onSaved }) {
  const [form, setForm] = useState({
      date: initial?.date || date,
      slot: initial?.slot || "morning",
      value: initial?.value ?? "",
    }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    setError("");
    if (form.value === "") {
      setError("Please enter a glucose value.");
      return;
    }
    const value = Number(form.value);
    if (!Number.isInteger(value) || value < 40 || value > 600) {
      setError("Value must be a whole number between 40 and 600 mg/dl.");
      return;
    }
    if (form.date > today) {
      setError("Date cannot be in the future.");
      return;
    }
    setBusy(true);
    try {
      const data = await api(
        "/readings" + (initial?.id ? "/" + initial.id : ""),
        {
          method: initial?.id ? "PUT" : "POST",
          body: JSON.stringify({ ...form, value }),
        },
      );
      onSaved(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={initial?.id ? "Edit reading" : "Add reading"}
      onClose={onClose}
    >
      <p className="muted">
        Record a glucose value for a specific date and time slot.
      </p>
      <form onSubmit={save} noValidate>
        <label>
          Date
          <input
            type="date"
            value={form.date}
            max={today}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </label>
        <fieldset>
          <legend>Time slot</legend>
          <div className="slot-picker">
            {slots.map((s) => (
              <label
                className={form.slot === s.id ? "selected" : ""}
                key={s.id}
              >
                <input
                  type="radio"
                  name="slot"
                  value={s.id}
                  checked={form.slot === s.id}
                  onChange={() => setForm({ ...form, slot: s.id })}
                />
                <s.icon size={19} />
                <span>
                  {s.label}
                  {s.id === "morning" ? " (fasting)" : ""}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Glucose value
          <div className="input-unit">
            <input
              autoFocus
              type="number"
              inputMode="numeric"
              min="40"
              max="600"
              step="1"
              placeholder="e.g. 120"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
            />
            <span>mg/dL</span>
          </div>
          <small className="muted">Whole number from 40 to 600.</small>
        </label>
        {error && (
          <div className="error" role="alert">
            <CircleAlert size={17} />
            {error}
          </div>
        )}
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save reading"}
            <Check size={17} />
          </button>
        </div>
      </form>
    </Dialog>
  );
}
const tabs = [
  { id: "overview", name: "Overview", icon: LayoutDashboard },
  { id: "readings", name: "Readings", icon: List },
  { id: "reports", name: "Reports", icon: ChartNoAxesCombined },
];
function Dashboard({ session, onLogout }) {
  const { user, today } = session,
    [date, setDate] = useState(today),
    [view, setView] = useState("overview"),
    [reportType, setReportType] = useState("monthToDate"),
    [reports, setReports] = useState(null),
    [rows, setRows] = useState([]),
    [total, setTotal] = useState(0),
    [page, setPage] = useState(1),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [dialog, setDialog] = useState(null),
    [deleting, setDeleting] = useState(null),
    [deleteBusy, setDeleteBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      api("/reports?date=" + date),
      api("/readings?page=" + page + "&limit=8"),
    ])
      .then(([r, list]) => {
        if (active) {
          setReports(r);
          setRows(list.readings);
          setTotal(list.total);
        }
      })
      .catch((e) => {
        if (active) {
          if (e.status === 401) onLogout();
          else setError(e.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, page, revision, onLogout]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  const day = reports?.daily,
    count = day?.count ?? 0,
    todayReadings = day?.readings || [],
    avg = day?.average == null ? null : day.average.toFixed(1);
  const selectDate = (d) => {
    setDate(d);
    setReports(null);
  };
  const openAdd = (slot) => setDialog({ initial: slot ? { slot } : null });
  const openEdit = (r) => setDialog({ initial: r });
  const onSaved = (r) => {
    setDialog(null);
    setNotice("Reading saved.");
    setDate(r.date);
    setPage(1);
    setRevision((v) => v + 1);
  };
  async function remove() {
    setDeleteBusy(true);
    try {
      await api("/readings/" + deleting.id, { method: "DELETE" });
      setDeleting(null);
      setPage(1);
      setNotice("Reading deleted.");
      setRevision((v) => v + 1);
    } catch (e) {
      setNotice(e.message);
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  }
  const activeReport = reports?.[reportType];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <div className="side-label">WORKSPACE</div>
        <nav>
          {tabs.map((t) => (
            <button
              key={t.id}
              className={"nav-item " + (view === t.id ? "active" : "")}
              onClick={() => setView(t.id)}
            >
              <t.icon size={21} />
              <span>{t.name}</span>
              {view === t.id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="privacy-note">
            <div className="privacy-icon">
              <Droplet size={21} />
            </div>
            <strong>Your journal, your pace.</strong>
            <p>Keep track of readings in one place.</p>
          </div>
          <button onClick={onLogout} className="nav-item logout">
            <LogOut size={20} /> <span>Sign out</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Your health <ChevronRight size={14} />{" "}
            <strong>{tabs.find((t) => t.id === view)?.name}</strong>
          </div>
          <div className="profile">
            <div className="avatar">
              {user.name
                .split(" ")
                .slice(0, 2)
                .map((s) => s[0])
                .join("")
                .toUpperCase()}
            </div>
            <div className="profile-name">
              <strong>{user.name}</strong>
              <small>Personal account</small>
            </div>
          </div>
        </header>
        <main className="content">
          <div className="page-heading">
            <div>
              <div className="date-kicker">
                <CalendarDays size={15} />
                {fmt(date, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </div>
              <h1>
                {view === "overview"
                  ? "Hello, " + user.name.split(" ")[0] + "."
                  : view === "reports"
                    ? "Your reports"
                    : "Your readings"}
              </h1>
              <p>
                {view === "overview"
                  ? "Here’s your glucose journal at a glance."
                  : view === "reports"
                    ? "Explore daily and monthly glucose summaries."
                    : "View, edit and manage your saved glucose readings."}
              </p>
            </div>
            <div className="heading-actions">
              {view !== "readings" && (
                <DateControl date={date} setDate={selectDate} today={today} />
              )}
              <button className="primary" onClick={() => openAdd()}>
                <Plus size={20} /> Add reading
              </button>
            </div>
          </div>
          {error && (
            <div className="error" role="alert">
              <CircleAlert size={18} />
              {error}
              <button
                className="text-button"
                onClick={() => setRevision((v) => v + 1)}
              >
                Retry
              </button>
            </div>
          )}
          {loading && (
            <div role="status" className="loading-line">
              Updating your journal…
            </div>
          )}
          {view === "overview" && (
            <>
              <section className="hero-grid">
                <article className="hero">
                  <div className="hero-content">
                    <span className="eyebrow">
                      <span className="status-dot" /> DAILY OVERVIEW
                    </span>
                    <h2>
                      Your daily
                      <br />
                      glucose average
                    </h2>
                    <div className="hero-value">
                      {avg ?? "—"} <small>mg/dL</small>
                    </div>
                    <div className="hero-caption">
                      <span className="hero-progress">
                        <span style={{ width: (count / 4) * 100 + "%" }} />
                      </span>
                      {count} of 4 readings logged
                    </div>
                  </div>
                  <Meter value={avg} count={count} />
                </article>
                <article className="panel daily-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>
                        {date === today ? "Today's schedule" : "Daily schedule"}
                      </h2>
                      <p>
                        {date === today
                          ? "Record your four daily slots."
                          : fmt(date)}
                      </p>
                    </div>
                    <div
                      className="ring"
                      style={{ "--progress": count * 25 + "%" }}
                    >
                      <span>{count}/4</span>
                    </div>
                  </div>
                  <div className="schedule-list">
                    {slots.map((s) => {
                      const r = todayReadings.find((r) => r.slot === s.id);
                      return (
                        <button
                          className="schedule-row"
                          key={s.id}
                          onClick={() => (r ? openEdit(r) : openAdd(s.id))}
                        >
                          <span className={"slot-icon " + s.color}>
                            <s.icon size={20} />
                          </span>
                          <span className="schedule-label">
                            <strong>{s.label}</strong>
                            <small>{s.detail}</small>
                          </span>
                          {r ? (
                            <span className="schedule-value">
                              {r.value}
                              <small> mg/dL</small>
                            </span>
                          ) : (
                            <span className="add-slot">
                              <Plus size={18} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </article>
              </section>
              <section className="section">
                <div className="section-heading">
                  <h2>Daily summary</h2>
                  <button
                    className="text-button"
                    onClick={() => {
                      setReportType("daily");
                      setView("reports");
                    }}
                  >
                    View report <ArrowRight size={16} />
                  </button>
                </div>
                <Metrics report={day} />
              </section>
              <section className="panel trend-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Glucose trend</h2>
                    <p>Daily averages · Month-to-date</p>
                  </div>
                  <button
                    className="secondary"
                    onClick={() => {
                      setReportType("monthToDate");
                      setView("reports");
                    }}
                  >
                    View reports <ArrowUpRight size={16} />
                  </button>
                </div>
                <ReadingChart report={reports?.monthToDate} />
              </section>
              <section className="panel history-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Daily readings</h2>
                    <p>{fmt(date)}</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setView("readings")}
                  >
                    All readings <ArrowRight size={16} />
                  </button>
                </div>
                <ReadingsTable
                  readings={todayReadings}
                  showDate={false}
                  onAdd={() => openAdd()}
                  onEdit={openEdit}
                  onDelete={setDeleting}
                />
              </section>
            </>
          )}
          {view === "readings" && (
            <section className="panel history-panel">
              <div className="panel-heading">
                <div>
                  <h2>Reading history</h2>
                  <p>{total} saved readings · All dates</p>
                </div>
              </div>
              <ReadingsTable
                readings={rows}
                onAdd={() => openAdd()}
                onEdit={openEdit}
                onDelete={setDeleting}
              />
              <div className="pagination">
                <span>
                  Page {page} of {Math.max(1, Math.ceil(total / 8))}
                </span>
                <div>
                  <button
                    className="secondary"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft size={17} /> Previous
                  </button>
                  <button
                    className="secondary"
                    disabled={page * 8 >= total}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </section>
          )}
          {view === "reports" && (
            <>
              <div
                className="report-tabs"
                role="group"
                aria-label="Report type"
              >
                {[
                  ["daily", "Daily"],
                  ["monthToDate", "Month-to-date"],
                  ["monthly", "Previous month"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    className={reportType === id ? "selected" : ""}
                    aria-pressed={reportType === id}
                    onClick={() => setReportType(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="report-title">
                <div>
                  <h2>
                    {reportType === "daily"
                      ? "Daily report"
                      : reportType === "monthToDate"
                        ? "Month-to-date report"
                        : "Monthly report"}
                  </h2>
                  <p>
                    {activeReport
                      ? fmt(activeReport.start) +
                        (activeReport.start !== activeReport.end
                          ? " – " + fmt(activeReport.end)
                          : "")
                      : ""}
                  </p>
                </div>
                <span className="pill">
                  <CalendarDays size={15} /> {activeReport?.count ?? 0} readings
                </span>
              </div>
              <Metrics report={activeReport} />
              {activeReport?.count === 0 ? (
                <section className="panel">
                  <Empty />
                </section>
              ) : reportType === "daily" ? (
                <section className="panel history-panel">
                  <div className="panel-heading">
                    <h2>Readings by slot</h2>
                  </div>
                  <ReadingsTable
                    showDate={false}
                    readings={activeReport?.readings || []}
                    onEdit={openEdit}
                    onDelete={setDeleting}
                  />
                </section>
              ) : (
                <section className="panel trend-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Daily glucose averages</h2>
                      <p>mg/dL · Recorded days only</p>
                    </div>
                  </div>
                  <ReadingChart report={activeReport} />
                </section>
              )}
            </>
          )}
          <footer>
            {" "}
            <Droplet size={13} /> Sweety is a tracking tool, not a medical
            diagnosis.
          </footer>
        </main>
      </div>
      {dialog && (
        <ReadingDialog
          initial={dialog.initial}
          date={date}
          today={today}
          onClose={() => setDialog(null)}
          onSaved={onSaved}
        />
      )}
      {deleting && (
        <Dialog
          title="Delete reading?"
          onClose={() => !deleteBusy && setDeleting(null)}
        >
          <p className="muted">
            Remove the {labelFor(deleting.slot).toLowerCase()} reading of{" "}
            <strong>{deleting.value} mg/dL</strong> on {fmt(deleting.date)}?
            This cannot be undone.
          </p>
          <div className="dialog-actions">
            <button
              className="secondary"
              disabled={deleteBusy}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button className="danger" disabled={deleteBusy} onClick={remove}>
              {deleteBusy ? "Deleting…" : "Delete reading"}
            </button>
          </div>
        </Dialog>
      )}
      {notice && (
        <div role="status" className="toast">
          <Check size={19} />
          {notice}
          <button
            aria-label="Dismiss notification"
            className="icon-button"
            onClick={() => setNotice("")}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
function App() {
  const [session, setSession] = useState(undefined),
    [initError, setInitError] = useState("");
  useEffect(() => {
    api("/auth/me")
      .then(setSession)
      .catch((e) => {
        if (e.status !== 401) setInitError(e.message);
        setSession(null);
      });
  }, []);
  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
      setSession(null);
    } catch (e) {
      alert("Could not sign out: " + e.message);
    }
  }, []);
  if (session === undefined)
    return (
      <div className="splash">
        <Logo />
        <p>Loading your journal…</p>
      </div>
    );
  return session ? (
    <>
      {publicDemo && <div role="note" style={{textAlign:"center",padding:"8px 12px",background:"#e2f2e6",color:"#144d36",fontSize:"13px"}}>Demo only · Synthetic readings · Do not enter real health data</div>}
      <Dashboard session={session} onLogout={logout} />
    </>
  ) : (
    <>
      <Auth onLogin={setSession} />
      {initError && (
        <div role="alert" className="toast">
          {initError}
          <button
            className="icon-button"
            onClick={() => setInitError("")}
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
