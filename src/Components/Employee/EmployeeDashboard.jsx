import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import instance from "../../Axios";
import RefreshButton from "../button/RefreshButton";

const API_BASE = "/employee/dashboard";

const CRM = {
  gradStart:  "#0b1d3a",
  gradEnd:    "#11498d",
  gradient:   "linear-gradient(90deg, #0b1d3a 0%, #11498d 100%)",
  gradDiag:   "linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)",
  surface:    "#ffffff",
  surfaceAlt: "#f4f7fc",
  border:     "#dce6f5",
  textPrimary:"#0b1d3a",
  textMuted:  "#6b7a95",
  textLight:  "#a0aec0",
};

const ACCENTS = {
  leads:      { accent: "#2563eb", glow: "rgba(37,99,235,0.10)",  light: "#eff6ff" },
  expenses:   { accent: "#d97706", glow: "rgba(217,119,6,0.10)",   light: "#fffbeb" },
  tasks:      { accent: "#059669", glow: "rgba(5,150,105,0.10)",   light: "#ecfdf5" },
  projects:   { accent: "#7c3aed", glow: "rgba(124,58,237,0.10)", light: "#f5f3ff" },
  incentives: { accent: "#dc2626", glow: "rgba(220,38,38,0.10)",  light: "#fef2f2" },
};

const fmt = (n) => (n ?? 0).toLocaleString("en-IN");
const fmtDate = (v) =>
  v ? new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const Icons = {
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  dollar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  folder: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>,
  trophy: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="8 21 12 17 16 21"/><line x1="12" y1="17" x2="12" y2="11"/><path d="M7 4H4a2 2 0 0 0-2 2v2c0 2.21 1.79 4 4 4h.5"/><path d="M17 4h3a2 2 0 0 1 2 2v2c0 2.21-1.79 4-4 4h-.5"/><rect x="7" y="2" width="10" height="9" rx="2"/></svg>,
  close: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  phone: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="12" height="12"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.39 2 2 0 0 1 3.6 1.21h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.09 6.09l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21.73 16.92z"/></svg>,
  cal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="12" height="12"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" width="13" height="13"><polyline points="9 18 15 12 9 6"/></svg>,
};

const SCREEN_CARD_MAP = {
  "Leads":      "leads",       // ← match exact API screenName
  "Expenses":   "expenses",    // ← match exact API screenName
  "Task":       "tasks",       // ← already matches
  "Projects":   "projects",    // ← already matches
  "Incentives": "incentives",  // ← match exact API screenName
};

const MULTI_SCREEN_CARDS = [
  {
    cardKey: "incentives",
    requiredScreens: ["Leads", "Invoice"], // show if either exists
  },
];


const CARDS = [
  {
    key: "leads", label: "Total Leads", icon: Icons.users, ...ACCENTS.leads,
    getValue: (d) => d.leads.totalLeads,
    getSubs: (d) => [{ val: d.leads.followupsToday, label: "Follow-ups Today" }],
    listKey: "leadList",
    headers: ["Name / Company", "Phone", "Status", "Next Follow-up"],
    renderRow: (item) => ({
      primary: item.leadName || "—",
      secondary: item.companyName || "—",
      meta: item.phoneNumber,
      badge: item.leadStatusName,
      badgeColor: ACCENTS.leads.accent,
      date: fmtDate(item.nextFollowupDate),
    }),
  },
  {
    key: "expenses",
    label: "Total Expenses",
    icon: Icons.dollar,
    ...ACCENTS.expenses,
    getValue: (d) => `₹${fmt(d.expenses.totalExpenses)}`,
    getSubs: (d) => [{ val: d.expenses.recentExpenses?.length || 0, label: "Recent Records" }],
    listKey: "recentExpenses",
    headers: ["Title", "Mode", "Amount", "Date"],
    renderRow: (item) => ({
      primary: item.expenseTitle || "—",
      secondary: null,
      meta: item.paymentMode || null,
      badge: null,
      amount: `₹${fmt(item.amount)}`,
      date: fmtDate(item.expenseDate),
    }),
  },
  {
  key: "tasks", label: "Total Tasks", icon: Icons.check, ...ACCENTS.tasks,
  getValue: (d) => d.tasks.totalTasks,
  getSubs: (d) => [
    { val: d.tasks.pendingTasks, label: "Pending" },
    { val: d.tasks.completedTasks, label: "Completed" },
  ],
  listKey: "taskList",
  headers: ["Task Name", "Project", "Status", "Due Date"],
 renderRow: (item) => ({
  primary: item.title || "—",
  secondary: null,                        // ← remove projectName from here
  meta: item.projectName || null,         // ← move projectName to meta (column 2)
  badge: item.statusName || null,
  badgeColor: ACCENTS.tasks.accent,
  date: fmtDate(item.dueDate),
}),
},
  {
  key: "projects", label: "Total Projects", icon: Icons.folder, ...ACCENTS.projects,
  getValue: (d) => d.projects.totalProjects,
  getSubs: (d) => [
    { val: d.projects.activeProjects, label: "Active" },
    { val: d.projects.completedProjects, label: "Completed" },
  ],
  listKey: "projectList",
  headers: ["Project Name", "Code", "Status", "Start Date"],
  renderRow: (item) => ({
    primary: item.projectName || "—",
    secondary: item.roleName || null,   // ← roleName here
    meta: item.projectCode || null,
    badge: item.status || null,
    badgeColor: ACCENTS.projects.accent,
    date: fmtDate(item.startDate),
  }),
},
  {
    key: "incentives", label: "Incentives", icon: Icons.trophy, ...ACCENTS.incentives,
    getValue: (d) => `₹${fmt(d.incentives.totalIncentive)}`,
    getSubs: (d) => [
      { val: `₹${fmt(d.incentives.pending)}`, label: "Pending" },
      { val: `₹${fmt(d.incentives.approved)}`, label: "Approved" },
    ],
    listKey: "recentIncentives",
    headers: ["Invoice ID", "Discount Type", "Status", "Amount", "Date"],
   renderRow: (item) => ({
  primary: item.invoiceNumber || "—",
  secondary: `${item.incentiveValue}${item.incentiveType === "PERCENT" ? "%" : "₹"} of ₹${fmt(item.invoiceAmount)}`,
  meta: item.incentiveType || null,
  badge: item.paymentStatus || "—",
  badgeColor:
    item.paymentStatus === "Paid"
      ? "#16a34a"
      : item.paymentStatus === "Partial Paid"
      ? "#d97706"
      : "#dc2626",
  amount: `₹${fmt(item.incentiveAmount)}`,
  date: fmtDate(item.createdAt),
}),
  },
];

function StatusBadge({ label, color }) {
  if (!label) return <span style={{ color: CRM.textLight }}>—</span>;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: "3px 10px", borderRadius: 20,
      fontSize: 11, fontWeight: 600, letterSpacing: 0.3,
      background: color + "18", color, border: `1px solid ${color}30`,
    }}>{label}</span>
  );
}

function Modal({ card, list, onClose }) {
  const ref = useRef();
  const hasAmountCol = card.headers.includes("Amount");

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(11,29,58,0.55)", backdropFilter: "blur(5px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20, animation: "fadeIn .18s ease",
    }}>
      <div ref={ref} style={{
        background: CRM.surface, borderRadius: 20,
        width: "100%", maxWidth: 860, maxHeight: "82vh",
        display: "flex", flexDirection: "column",
        boxShadow: "0 24px 64px rgba(11,29,58,0.28), 0 0 0 1px rgba(11,29,58,0.1)",
        animation: "slideUp .22s cubic-bezier(.22,1,.36,1)",
        overflow: "hidden",
      }}>
        {/* Gradient header */}
        <div style={{
          background: CRM.gradient,
          padding: "18px 24px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          flexShrink: 0,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 9,
              background: "rgba(255,255,255,0.15)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff",
            }}>
              <span style={{ width: 17, height: 17, display: "flex", alignItems: "center", justifyContent: "center" }}>{card.icon}</span>
            </div>
            <div>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 15, fontFamily: "'Poppins', sans-serif" }}>
                {card.label}
              </div>
              <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 11 }}>
                {list.length} record{list.length !== 1 ? "s" : ""}
              </div>
            </div>
          </div>

          <button onClick={onClose} style={{
            background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 8,
            width: 32, height: 32, cursor: "pointer", color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background .15s", flexShrink: 0, padding: 0,
          }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.28)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.15)"}
          >
            <span style={{ width: 15, height: 15, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {Icons.close}
            </span>
          </button>
        </div>

        {/* Table */}
        <div style={{ overflowY: "auto", flex: 1 }}>
          {list.length === 0 ? (
            <div style={{ textAlign: "center", padding: "64px 0", color: CRM.textLight }}>
              <div style={{ width: 36, height: 36, margin: "0 auto 12px", opacity: 0.3, color: card.accent }}>{card.icon}</div>
              <div style={{ fontSize: 14 }}>No records found</div>
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "'Poppins', sans-serif" }}>
              <thead>
                <tr style={{ background: CRM.surfaceAlt }}>
                  {card.headers.filter(Boolean).map((h, i) => (
                    <th key={i} style={{
                      padding: "10px 18px", textAlign: "left",
                      fontSize: 10, fontWeight: 700, letterSpacing: 1,
                      color: CRM.textMuted, textTransform: "uppercase",
                      borderBottom: `1px solid ${CRM.border}`,
                      position: "sticky", top: 0, background: CRM.surfaceAlt,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((item, i) => {
                  const row = card.renderRow(item);
                  return (
                    <tr key={i}
                      onMouseEnter={e => e.currentTarget.style.background = CRM.surfaceAlt}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      style={{ transition: "background .1s" }}
                    >
                      {/* Column 1: primary + secondary */}
                      <td style={{ padding: "12px 18px", borderBottom: `1px solid ${CRM.border}` }}>
                        <div style={{ color: CRM.textPrimary, fontWeight: 600, fontSize: 13 }}>{row.primary}</div>
                        {row.secondary && (
                          <div style={{ color: CRM.textMuted, fontSize: 11, marginTop: 2 }}>{row.secondary}</div>
                        )}
                      </td>

                      {/* Column 2: meta (phone / mode / code / type) */}
                      <td style={{ padding: "12px 18px", borderBottom: `1px solid ${CRM.border}` }}>
                        {row.meta
                          ? <span style={{ color: CRM.textMuted, fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                             {row.meta}
                            </span>
                          : <span style={{ color: CRM.textLight }}>—</span>}
                      </td>

                      {/* Column 3: status badge */}
                     {/* Column 3: status badge */}
                      {card.headers.includes("Status") && (
                        <td style={{ padding: "12px 18px", borderBottom: `1px solid ${CRM.border}` }}>
                          <StatusBadge label={row.badge} color={row.badgeColor || card.accent} />
                        </td>
                      )}

                      {/* Column 4 (conditional): amount — only for cards with "Amount" header */}
                      {hasAmountCol && (
                        <td style={{ padding: "12px 18px", borderBottom: `1px solid ${CRM.border}` }}>
                          {row.amount
                            ? <span style={{ color: CRM.textPrimary, fontWeight: 600, fontSize: 13 }}>{row.amount}</span>
                            : <span style={{ color: CRM.textLight }}>—</span>}
                        </td>
                      )}

                      {/* Last column: date */}
                      <td style={{ padding: "12px 18px", borderBottom: `1px solid ${CRM.border}` }}>
                        {row.date && row.date !== "—"
                          ? <span style={{ color: CRM.textMuted, fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                              {Icons.cal}{row.date}
                            </span>
                          : <span style={{ color: CRM.textLight }}>—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ cfg, data, onClick }) {
  const val = cfg.getValue(data);
  const subs = cfg.getSubs(data);
  const [hovered, setHovered] = useState(false);

  // Get preview rows (first 3 items)
  const previewList = (data[cfg.key]?.[cfg.listKey] || []).slice(0, 3);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? cfg.light : CRM.surface,
        border: hovered ? `1.5px solid ${cfg.accent}45` : `1.5px solid ${CRM.border}`,
        borderRadius: 16, padding: "22px 20px", cursor: "pointer",
        transition: "all .2s cubic-bezier(.22,1,.36,1)",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hovered
          ? `0 10px 28px ${cfg.glow}, 0 2px 8px rgba(11,29,58,0.08)`
          : "0 1px 4px rgba(11,29,58,0.06)",
        position: "relative", overflow: "hidden", userSelect: "none",
      }}
    >
      {/* Top accent bar */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 3,
        background: hovered ? CRM.gradient : `linear-gradient(90deg, ${cfg.accent}88, ${cfg.accent}22)`,
        transition: "background .25s",
        borderRadius: "16px 16px 0 0",
      }} />

      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 11,
          background: hovered ? CRM.gradDiag : cfg.glow,
          color: hovered ? "#fff" : cfg.accent,
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all .2s", flexShrink: 0,
        }}>
          <span style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>{cfg.icon}</span>
        </div>
        <span style={{ color: hovered ? CRM.gradEnd : CRM.textLight, transition: "color .2s", display: "flex", alignItems: "center" }}>
          {Icons.arrow}
        </span>
      </div>

      {/* Value + label */}
      <div style={{ fontSize: 28, fontWeight: 700, color: CRM.textPrimary, fontFamily: "'Poppins', sans-serif", letterSpacing: -0.5, lineHeight: 1, marginBottom: 4 }}>
        {val}
      </div>
      <div style={{ fontSize: 12, color: CRM.textMuted, marginBottom: 14, fontWeight: 500 }}>{cfg.label}</div>

      {/* Sub stats */}
      <div style={{ height: 1, background: CRM.border, marginBottom: 12 }} />
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: previewList.length ? 14 : 0 }}>
        {subs.map((s, i) => (
          <div key={i}>
            <div style={{ fontSize: 13, fontWeight: 700, color: cfg.accent }}>{s.val}</div>
            <div style={{ fontSize: 10, color: CRM.textLight, marginTop: 1 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Mini preview list (shown when card is wide) ── */}
      {previewList.length > 0 && (
        <>
          <div style={{ height: 1, background: CRM.border, marginBottom: 10 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {previewList.map((item, i) => {
              const row = cfg.renderRow(item);
              return (
                <div key={i} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "6px 10px", borderRadius: 8,
                  background: cfg.glow,
                }}>
                  <div style={{ overflow: "hidden" }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: CRM.textPrimary, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 220 }}>
                      {row.primary}
                    </div>
                    {row.secondary && (
                      <div style={{ fontSize: 10, color: CRM.textMuted, marginTop: 1 }}>{row.secondary}</div>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, marginLeft: 8 }}>
                    {row.badge && (
                      <span style={{
                        padding: "2px 8px", borderRadius: 20,
                        fontSize: 10, fontWeight: 600,
                        background: (row.badgeColor || cfg.accent) + "18",
                        color: row.badgeColor || cfg.accent,
                        border: `1px solid ${(row.badgeColor || cfg.accent)}30`,
                        whiteSpace: "nowrap",
                      }}>{row.badge}</span>
                    )}
                    {row.amount && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: CRM.textPrimary }}>{row.amount}</span>
                    )}
                    {row.date && row.date !== "—" && (
                      <span style={{ fontSize: 10, color: CRM.textMuted, whiteSpace: "nowrap" }}>{row.date}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: cfg.accent, fontWeight: 600, textAlign: "right" }}>
            View all →
          </div>
        </>
      )}
    </div>
  );
}

export default function EmployeeDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);

  // Route each card key to its destination
  const CARD_ROUTES = {
    leads:      "/app/leads/list",
    expenses:   "/app/expenses",
    tasks:      "/app/projects/projecttasks",
    projects:   "/app/projects/projects",
    incentives: "/app/employee/incentive",
  };

  const allowedScreens = JSON.parse(localStorage.getItem("screenAccesses") || "[]");

// console.log("screenPermissions:", allowedScreens.map(s => s.screenName));

  const employeeId = (typeof sessionStorage !== "undefined" && localStorage.getItem("employeeId")) || "5";
  const industryId = (typeof sessionStorage !== "undefined" && localStorage.getItem("industryId")) || "1";

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instance.get(`${API_BASE}/${employeeId}/${industryId}`);
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const openModal = (cfg) => {
    const route = CARD_ROUTES[cfg.key];
    if (route) {
      navigate(route);
    } else {
      const list = data[cfg.key][cfg.listKey] || [];
      setModal({ card: cfg, list });
    }
  };

  const allowedScreenNames = new Set(allowedScreens.map((s) => s.screenName));

  // Build a Set of allowed card keys from the permissions list
const allowedCardKeys = new Set(
  Object.entries(SCREEN_CARD_MAP)
    .filter(([screenName]) => allowedScreenNames.has(screenName))
    .map(([, cardKey]) => cardKey)
);

MULTI_SCREEN_CARDS.forEach(({ cardKey, requiredScreens }) => {
  const hasAny = requiredScreens.some((s) => allowedScreenNames.has(s));
  if (hasAny) allowedCardKeys.add(cardKey);
});

// If no permissions passed, show all cards (fallback)
const visibleCards = allowedCardKeys.size > 0
  ? CARDS.filter((c) => allowedCardKeys.has(c.key))
  : CARDS;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: #f4f7fc; }
        ::-webkit-scrollbar-thumb { background: #c5d3e8; border-radius: 4px; }
        @keyframes fadeIn  { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px) scale(.98) } to { opacity: 1; transform: none } }
        @keyframes spin    { to { transform: rotate(360deg) } }
        @keyframes pulse   { 0%,100% { opacity: 1 } 50% { opacity: .4 } }
        @keyframes fadeUp  { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
      `}</style>

      <div>
        <div style={{ minHeight: "100vh", fontFamily: "'Poppins', sans-serif", overflow: "auto" }}>
          <div style={{
            background: CRM.surface,
            borderRadius: 18,
            padding: "22px 24px",
            boxShadow: "0 1px 6px rgba(11,29,58,0.07)",
            border: `1px solid ${CRM.border}`,
          }}>
            <div style={{ marginBottom: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: CRM.textPrimary }}>Overview</div>
                  <div style={{ fontSize: 11, color: CRM.textMuted, marginTop: 3 }}>
                    {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  </div>
                </div>
                <RefreshButton onRefresh={fetchDashboard} />
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 280, gap: 14 }}>
                <div style={{
                  width: 38, height: 38,
                  border: `3px solid ${CRM.border}`,
                  borderTopColor: CRM.gradEnd,
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }} />
                <div style={{ color: CRM.textMuted, fontSize: 13, animation: "pulse 1.5s ease-in-out infinite" }}>
                  Loading dashboard…
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={{
                background: "#fef2f2", border: "1px solid #fecaca",
                borderRadius: 12, padding: "14px 18px", color: "#dc2626", fontSize: 13,
              }}>⚠ Failed to load: {error}</div>
            )}

            {/* Cards grid */}
           {/* Cards grid */}
{data && (
  <div style={{
    display: "grid",
    gridTemplateColumns: `repeat(${Math.min(visibleCards.length, 4)}, 1fr)`,
    gap: 16,
  }}>
    {visibleCards.map((cfg, idx) => (
      <div key={cfg.key} style={{ animation: `fadeUp .3s ease ${idx * 0.07}s both` }}>
        <StatCard cfg={cfg} data={data} onClick={() => openModal(cfg)} />
      </div>
    ))}
  </div>
)}
          </div>
        </div>
      </div>

      {/* Modal */}
      {modal && <Modal card={modal.card} list={modal.list} onClose={() => setModal(null)} />}
    </>
  );
}