import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserOutlined,
  ShoppingCartOutlined,
  RiseOutlined,
  DollarOutlined,
  FileTextOutlined,
  TeamOutlined,
  ProjectOutlined,
  TagOutlined,
  FileDoneOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
} from "recharts";
import axios from "../../Axios";
import { Tag } from "antd";
import RefreshButton from "../button/RefreshButton";

// ─── Month labels ─────────────────────────────────────────────
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const buildMonthlyChartData = (expenses) => {
  const totals = Array(12).fill(0);
  expenses.forEach((e) => {
    const d = new Date(e.createdAt || e.expenseDate);
    if (!isNaN(d)) totals[d.getMonth()] += e.amount || e.totalAmount || 0;
  });
  return MONTHS.map((month, i) => ({ month, totalExpense: totals[i] }));
};

const getStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case "pending": return "gold";
    case "progress":
    case "ongoing": return "blue";
    case "completed":
    case "finished": return "green";
    case "hold": return "red";
    default: return "default";
  }
};

const getProjectStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case "active": return "blue";
    case "progress": return "gold";
    case "completed": return "green";
    case "upcoming": return "purple";
    case "hold": return "red";
    default: return "default";
  }
};

// ─── Inject shimmer keyframes once ───────────────────────────
if (typeof document !== "undefined" && !document.getElementById("shimmer-style")) {
  const style = document.createElement("style");
  style.id = "shimmer-style";
  style.textContent = `
    @keyframes shimmer {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `;
  document.head.appendChild(style);
}

const shimmer = {
  background: "linear-gradient(90deg, #f0f0f0 25%, #e8e8e8 50%, #f0f0f0 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.4s infinite",
  borderRadius: 8,
};

// ─── Skeleton Components ──────────────────────────────────────
const SkeletonStatCard = () => (
  <div style={{
    background: "#fff", borderRadius: 14, padding: "18px 20px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
    display: "flex", flexDirection: "column", gap: 12,
  }}>
    <div style={{ ...shimmer, width: 44, height: 44, borderRadius: "50%" }} />
    <div style={{ ...shimmer, width: "65%", height: 13 }} />
    <div style={{ ...shimmer, width: "40%", height: 28 }} />
  </div>
);

const SkeletonMiniCard = () => (
  <div style={{
    background: "#fff", borderRadius: 12, padding: "14px 16px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
    borderLeft: "4px solid #e8e8e8",
    display: "flex", alignItems: "center", gap: 12,
  }}>
    <div style={{ ...shimmer, width: 30, height: 30, borderRadius: "50%", flexShrink: 0 }} />
    <div style={{ flex: 1 }}>
      <div style={{ ...shimmer, width: "45%", height: 22, marginBottom: 6 }} />
      <div style={{ ...shimmer, width: "65%", height: 12 }} />
    </div>
  </div>
);

const SkeletonFinanceCard = () => (
  <div style={{
    background: "#fff", borderRadius: 14, padding: "20px 24px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
    display: "flex", alignItems: "center", gap: 16,
    borderTop: "4px solid #e8e8e8",
  }}>
    <div style={{ ...shimmer, width: 40, height: 40, borderRadius: 10, flexShrink: 0 }} />
    <div style={{ flex: 1 }}>
      <div style={{ ...shimmer, width: "55%", height: 13, marginBottom: 10 }} />
      <div style={{ ...shimmer, width: "50%", height: 28 }} />
    </div>
  </div>
);

const SkeletonSplitCard = () => (
  <div style={{
    background: "#fff", borderRadius: 14, padding: "18px 20px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
    display: "flex", flexDirection: "column", gap: 14,
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ ...shimmer, width: 34, height: 34, borderRadius: "50%", flexShrink: 0 }} />
      <div style={{ ...shimmer, width: "50%", height: 15 }} />
    </div>
    <div style={{ ...shimmer, width: "100%", height: 6, borderRadius: 4 }} />
    {[1, 2, 3].map((i) => (
      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ ...shimmer, width: 8, height: 8, borderRadius: "50%" }} />
          <div style={{ ...shimmer, width: 70, height: 13 }} />
        </div>
        <div style={{ ...shimmer, width: 36, height: 22, borderRadius: 20 }} />
      </div>
    ))}
  </div>
);

const SkeletonTableCard = () => (
  <div style={{
    background: "#fff", borderRadius: 16, padding: "18px 20px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  }}>
    <div style={{ ...shimmer, width: "50%", height: 15, marginBottom: 18 }} />
    {[1, 2, 3, 4].map((i) => (
      <div key={i} style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        marginBottom: 12, paddingBottom: 10,
        borderBottom: i < 4 ? "1px solid #f5f5f5" : "none",
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ ...shimmer, width: "60%", height: 14, marginBottom: 6 }} />
          <div style={{ ...shimmer, width: "40%", height: 11 }} />
        </div>
        <div style={{ ...shimmer, width: 64, height: 14, borderRadius: 6 }} />
      </div>
    ))}
  </div>
);

const SkeletonChartCard = () => (
  <div style={{
    background: "#fff", borderRadius: 16, padding: "20px 24px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
      <div>
        <div style={{ ...shimmer, width: 160, height: 16, marginBottom: 8 }} />
        <div style={{ ...shimmer, width: 220, height: 13 }} />
      </div>
      <div style={{ ...shimmer, width: 100, height: 32, borderRadius: 8 }} />
    </div>
    <div style={{
      ...shimmer, width: "100%", height: 62, borderRadius: 10, marginBottom: 16,
    }} />
    <div style={{ ...shimmer, width: "100%", height: 220, borderRadius: 8 }} />
  </div>
);

const SkeletonPieCard = () => (
  <div style={{
    background: "#fff", borderRadius: 16, padding: "20px 24px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    display: "flex", flexDirection: "column", gap: 14,
  }}>
    <div style={{ ...shimmer, width: "55%", height: 16 }} />
    <div style={{ ...shimmer, width: "35%", height: 34 }} />
    <div style={{ ...shimmer, width: "20%", height: 13 }} />
    <div style={{ display: "flex", justifyContent: "center" }}>
      <div style={{ ...shimmer, width: 120, height: 120, borderRadius: "50%" }} />
    </div>
    <div style={{ ...shimmer, width: "100%", height: 7, borderRadius: 4 }} />
    {[1, 2, 3].map((i) => (
      <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ ...shimmer, width: 8, height: 8, borderRadius: "50%" }} />
          <div style={{ ...shimmer, width: 90, height: 13 }} />
        </div>
        <div style={{ ...shimmer, width: 36, height: 22, borderRadius: 20 }} />
      </div>
    ))}
  </div>
);

// ─── Reusable Components ──────────────────────────────────────
const StatCard = ({ title, value, icon, color, onClick }) => (
  <div
    onClick={onClick}
    style={{
      background: "#fff", borderRadius: 14, padding: "18px 20px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.06)", display: "flex",
      flexDirection: "column", gap: 10,
      cursor: onClick ? "pointer" : "default",
      transition: "transform 0.15s, box-shadow 0.15s",
    }}
    onMouseEnter={e => { if (onClick) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)"; } }}
    onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.06)"; }}
  >
    <div style={{
      width: 44, height: 44, borderRadius: "50%", background: `${color}18`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 20, color,
    }}>
      {icon}
    </div>
    <div style={{ color: "#888", fontSize: 13, fontWeight: 500 }}>{title}</div>
    <div style={{ fontSize: 26, fontWeight: 800, color: "#1a1a2e", lineHeight: 1 }}>{value}</div>
  </div>
);

const MiniStatCard = ({ label, value, color, icon }) => (
  <div style={{
    background: "#fff", borderRadius: 12, padding: "14px 16px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
    borderLeft: `4px solid ${color}`,
    display: "flex", alignItems: "center", gap: 12,
  }}>
    <span style={{ fontSize: 22 }}>{icon}</span>
    <div>
      <div style={{ fontSize: 20, fontWeight: 800, color: "#1a1a2e" }}>{value}</div>
      <div style={{ fontSize: 12, color: "#888" }}>{label}</div>
    </div>
  </div>
);

const SectionTitle = ({ emoji, children }) => (
  <div style={{ fontWeight: 700, fontSize: 15, color: "#ffffff", marginBottom: 12, marginTop: 4 }}>
    {emoji} {children}
  </div>
);

const SplitCard = ({ title, icon, color, rows }) => (
  <div style={{
    background: "#fff", borderRadius: 14, padding: "18px 20px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)", display: "flex",
    flexDirection: "column", gap: 14,
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{
        width: 34, height: 34, borderRadius: "50%", background: `${color}18`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 16, color,
      }}>{icon}</div>
      <span style={{ fontWeight: 700, fontSize: 15, color: "#1a1a2e" }}>{title}</span>
    </div>
    <div style={{ display: "flex", borderRadius: 6, overflow: "hidden", height: 6, gap: 2 }}>
      {rows.map((r) => (
        <div key={r.label} style={{ flex: r.value || 1, background: r.color, borderRadius: 4 }} />
      ))}
    </div>
    {rows.map((r) => (
      <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: r.color }} />
          <span style={{ fontSize: 13, color: "#555" }}>{r.label}</span>
        </div>
        <span style={{
          fontSize: 13, fontWeight: 700, color: r.color,
          background: `${r.color}15`, padding: "2px 10px", borderRadius: 20,
        }}>{r.value}</span>
      </div>
    ))}
  </div>
);

// ─── Default empty state ──────────────────────────────────────
const DEFAULT_STATE = {
  // CRM (featureId: 2)
  totalLeads: 0, totalContacts: 0, totalCustomers: 0, totalSuppliers: 0,
  totalEmployees: 0, totalExpenses: 0, totalTasks: 0, totalProjects: 0,
  interestedLeads: 0, notInterestedLeads: 0, followUpLeads: 0,
  todayNewContacts: 0, todayNewLeads: 0,
  onGoingTasks: 0, onHoldTasks: 0, finishedTasks: 0, pendingTasks: 0,
  pendingProjects: 0, progressProjects: 0, completedProjects: 0, upcomingProjects: 0,
  totalExpenseAmount: 0,
  recentTasks: [], recentProjects: [],
  // INVENTORY (featureId: 3)
  totalProducts: 0, totalInvoices: 0, totalQuotations: 0, totalSalesOrders: 0,
  paidInvoices: 0, unpaidInvoices: 0,
  pendingQuotations: 0, approvedQuotations: 0,
  totalInvoiceAmount: 0, totalSalesAmount: 0, totalPurchaseAmount: 0,
  recentSalesOrders: [], recentQuotations: [], recentInvoices: [],
  recentPurchases: [],
  // PAYROLL (featureId: 4) — extend here when API supports it
  todayNewSalesOrders: 0, todayNewExpenses: 0,
};

// ─── Dashboard ────────────────────────────────────────────────
const Dashboard = () => {
  const navigate = useNavigate();
  const industryId = localStorage.getItem("industryId");

  const [expenseFilter, setExpenseFilter] = useState("Last Year");
  const [expenseChartData, setExpenseChartData] = useState([]);
  const [chartLoading, setChartLoading] = useState(true);
  const [loading, setLoading] = useState(true);

  const [d, setD] = useState(DEFAULT_STATE);

  const fetchDashboard = async () => {
    setLoading(true);
    setChartLoading(true);
    try {
      const rawFeatureIds = localStorage.getItem("featureIds") || "";
      const featureIds = rawFeatureIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id && id !== "4")
        .join("%2C");

      if (!featureIds) { setLoading(false); setChartLoading(false); return; }

      const res = await axios.get(
        `/Dashboard/features?featureIds=${featureIds}&industryId=${industryId}`
      );

      const features = res.data?.features ?? [];
      const merged = features.reduce((acc, feature) => ({ ...acc, ...(feature.data ?? {}) }), {});
      setD((prev) => ({ ...DEFAULT_STATE, ...merged }));
      setExpenseChartData(buildMonthlyChartData([]));
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
      setChartLoading(false);
    }
  };

  useEffect(() => {
    if (!industryId) return;
    fetchDashboard();
  }, [industryId]);

  const fmt = (n) => (n ?? 0).toLocaleString();
  const money = (n) => `₹${(n ?? 0).toLocaleString()}`;

  const leadPieData = [
    { name: "Interested", value: d.interestedLeads || 0, color: "#52c41a" },
    { name: "Follow Up", value: d.followUpLeads || 0, color: "#faad14" },
    { name: "Not Interested", value: d.notInterestedLeads || 0, color: "#ff4d4f" },
  ];

  const wrapperStyle = {
    padding: 24,
    borderRadius: 20,
    background: "rgba(255, 255, 255, 0.05)",
    backdropFilter: "blur(1px)",
    WebkitBackdropFilter: "blur(1px)",
    border: "1px solid rgba(255, 255, 255, 0.15)",
    boxShadow: "0 8px 32px 0 rgba(31, 38, 135, 0.2)",
    width: "100%",
  };

  // ── SKELETON LAYOUT ──────────────────────────────────────────
  if (loading) {
    return (
      <div style={wrapperStyle} bordered={false}>

        {/* ── Business Overview ── */}
          <SectionTitle emoji="📊">Business Overview</SectionTitle>
        


        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16, marginBottom: 16 }}>
          {Array(6).fill(0).map((_, i) => <SkeletonStatCard key={i} />)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginBottom: 28 }}>
          {Array(5).fill(0).map((_, i) => <SkeletonStatCard key={i} />)}
        </div>

        {/* Today's Activity */}
        <SectionTitle emoji="📅">Today's Activity</SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 28 }}>
          {Array(4).fill(0).map((_, i) => <SkeletonMiniCard key={i} />)}
        </div>

        {/* Financial Summary */}
        <SectionTitle emoji="💵">Financial Summary</SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
          {Array(3).fill(0).map((_, i) => <SkeletonFinanceCard key={i} />)}
        </div>

        {/* Status Breakdown */}
        <SectionTitle emoji="📋">Status Breakdown</SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
          {Array(3).fill(0).map((_, i) => <SkeletonSplitCard key={i} />)}
        </div>

        {/* Chart + Leads */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20, marginBottom: 28 }}>
          <SkeletonChartCard />
          <SkeletonPieCard />
        </div>

        {/* Recent Activity */}
        <SectionTitle emoji="🕒">Recent Activity</SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 12 }}>
          {Array(6).fill(0).map((_, i) => <SkeletonTableCard key={i} />)}
        </div>
      </div>
    );
  }

  // ── ACTUAL DASHBOARD ─────────────────────────────────────────
  return (
    <div style={wrapperStyle} bordered={false}>

      {/* ── Business Overview ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <SectionTitle emoji="📊">Business Overview</SectionTitle>
        <RefreshButton
          onRefresh={fetchDashboard}
          style={{
            background: "rgba(255,255,255,0.15)",
            border: "1px solid rgba(255,255,255,0.4)",
            color: "#ffffff",
            backdropFilter: "blur(4px)",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
          }}
        />
        
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16, marginBottom: 16 }}>
        <StatCard title="Total Leads" value={fmt(d.totalLeads)} icon={<RiseOutlined />} color="#6366f1" onClick={() => navigate("/app/leads/list")} />
        <StatCard title="Total Customers" value={fmt(d.totalCustomers)} icon={<UserOutlined />} color="#06b6d4" onClick={() => navigate("/app/contacts")} />
        <StatCard title="Total Suppliers" value={fmt(d.totalSuppliers)} icon={<TeamOutlined />} color="#f43f5e" onClick={() => navigate("/app/contacts")} />
        <StatCard title="Total Sales" value={fmt(d.totalSalesOrders)} icon={<ShoppingCartOutlined />} color="#ff6b35" onClick={() => navigate("/app/sales/sales-orders-history")} />
        <StatCard title="Total Products" value={fmt(d.totalProducts)} icon={<TagOutlined />} color="#1ac0c6" onClick={() => navigate("/app/product")} />
        <StatCard title="Total Employees" value={fmt(d.totalEmployees)} icon={<TeamOutlined />} color="#f59e0b" onClick={() => navigate("/app/employee/list")} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginBottom: 28 }}>
        <StatCard title="Total Tasks" value={fmt(d.totalTasks)} icon={<FileDoneOutlined />} color="#8b5cf6" onClick={() => navigate("/app/tasks")} />
        <StatCard title="Total Projects" value={fmt(d.totalProjects)} icon={<ProjectOutlined />} color="#10b981" onClick={() => navigate("/app/projects/projects")} />
        <StatCard title="Total Invoices" value={fmt(d.totalInvoices)} icon={<FileTextOutlined />} color="#ef4444" onClick={() => navigate("/app/sales/sales-invoices-history")} />
        <StatCard title="Total Quotations" value={fmt(d.totalQuotations)} icon={<FileDoneOutlined />} color="#0ea5e9" onClick={() => navigate("/app/sales/proposal-history")} />
        <StatCard title="Total Expenses" value={fmt(d.totalExpenses)} icon={<WalletOutlined />} color="#52c41a" onClick={() => navigate("/app/expenses")} />
      </div>

      {/* ── Today's Activity ── */}
      <SectionTitle emoji="📅">Today's Activity</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, marginBottom: 28 }}>
        <MiniStatCard label="New Contacts" value={d.todayNewContacts} color="#1677ff" icon="👤" />
        <MiniStatCard label="New Leads" value={d.todayNewLeads} color="#6366f1" icon="🎯" />
        <MiniStatCard label="New Expense" value={d.todayNewExpenses} color="#ff6b35" icon="💸" />
        <MiniStatCard label="New Purchase" value={d.todayNewPurchases} color="#f43f5e" icon="🛍️" />
        <MiniStatCard label="New Invoice" value={d.todayNewInvoices} color="#52c41a" icon="🧾" />
      </div>

      {/* ── Financial Summary ── */}
      <SectionTitle emoji="💵">Financial Summary</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
        {[
          { title: "Total Sales Amount", value: money(d.totalSalesAmount), color: "#ff6b35", icon: "💸" },
          { title: "Total Invoice Amount", value: money(d.totalInvoiceAmount), color: "#1677ff", icon: "🧾" },
          { title: "Total Expense Amount", value: money(d.totalExpenseAmount), color: "#52c41a", icon: "📉" },
        ].map((f) => (
          <div key={f.title} style={{
            background: "#fff", borderRadius: 14, padding: "20px 24px",
            boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
            display: "flex", alignItems: "center", gap: 16,
            borderTop: `4px solid ${f.color}`,
          }}>
            <span style={{ fontSize: 36 }}>{f.icon}</span>
            <div>
              <div style={{ fontSize: 13, color: "#888", fontWeight: 500 }}>{f.title}</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: "#1a1a2e", marginTop: 4 }}>{f.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Status Breakdowns ── */}
      <SectionTitle emoji="📋">Status Breakdown</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
        <SplitCard
          title="Invoices" icon={<FileTextOutlined />} color="#ef4444"
          rows={[
            { label: "Paid", color: "#52c41a", value: d.paidInvoices },
            { label: "Unpaid", color: "#ff4d4f", value: d.unpaidInvoices },
          ]}
        />
        <SplitCard
          title="Projects" icon={<ProjectOutlined />} color="#10b981"
          rows={[
            { label: "Pending", color: "#fadb14", value: d.pendingTasks },
            { label: "On Going", color: "#40a9ff", value: d.onGoingTasks },
            { label: "On Hold", color: "#ff7875", value: d.onHoldTasks },
            { label: "Finished", color: "#73d13d", value: d.finishedTasks },
          ]}
        />
        <SplitCard
          title="Tasks" icon={<FileDoneOutlined />} color="#8b5cf6"
          rows={[
            { label: "Active", color: "#1677ff", value: d.pendingProjects },
            { label: "In Progress", color: "#faad14", value: d.progressProjects },
            { label: "Completed", color: "#52c41a", value: d.completedProjects },
            { label: "Upcoming", color: "#722ed1", value: d.upcomingProjects },
          ]}
        />
      </div>

      {/* ── Chart + Leads Breakdown ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20, marginBottom: 28 }}>

        {/* Expense Chart */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "20px 24px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: "#1a1a2e" }}>Expense Overview</div>
              <div style={{ fontSize: 13, color: "#52c41a", marginTop: 2 }}>
                ✔ Monthly Expense Summary <span style={{ color: "#aaa" }}>— Month-wise breakdown</span>
              </div>
            </div>
            <select
              style={{ border: "1px solid #e8e8e8", borderRadius: 8, padding: "4px 10px", fontSize: 13, color: "#555", background: "#fafafa", cursor: "pointer" }}
              value={expenseFilter}
              onChange={(e) => setExpenseFilter(e.target.value)}
            >
              <option>Last 6 Month</option>
              <option>Last Year</option>
            </select>
          </div>

          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            background: "linear-gradient(135deg, #1677ff12, #52c41a0d)",
            border: "1px solid #1677ff22", borderRadius: 10,
            padding: "12px 18px", marginBottom: 16,
          }}>
            <div>
              <div style={{ fontSize: 12, color: "#888", fontWeight: 500 }}>Total Expense Amount</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#1677ff" }}>{money(d.totalExpenseAmount)}</div>
            </div>
            <div style={{ display: "flex", gap: 20 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 11, color: "#aaa" }}>Records</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#1a1a2e" }}>{fmt(d.totalExpenses)}</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 11, color: "#aaa" }}>Today</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#52c41a" }}>{d.todayNewExpenses}</div>
              </div>
            </div>
          </div>

          {chartLoading ? (
            <div style={{ height: 240, display: "flex", alignItems: "center", justifyContent: "center", color: "#aaa", fontSize: 13 }}>
              Loading chart...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={(() => {
                  if (!expenseChartData.length) return [];
                  if (expenseFilter === "Last 6 Month") {
                    const currentMonth = new Date().getMonth();
                    const start = Math.max(0, currentMonth - 5);
                    return expenseChartData.slice(start, currentMonth + 1);
                  }
                  return expenseChartData;
                })()}
                margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1677ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#1677ff" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#aaa" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#aaa" }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: "none", boxShadow: "0 4px 16px rgba(0,0,0,0.1)", fontSize: 13 }}
                  formatter={(v) => [`₹${v.toLocaleString()}`, "Total Expense"]}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} formatter={() => "Total Expense"} />
                <Area type="monotone" dataKey="totalExpense" stroke="#1677ff" strokeWidth={2.5} fill="url(#colorExpense)" dot={{ r: 3, fill: "#1677ff" }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Leads Breakdown */}
        <div style={{
          background: "#fff", borderRadius: 16, padding: "20px 24px",
          boxShadow: "0 2px 12px rgba(0,0,0,0.06)", display: "flex",
          flexDirection: "column", gap: 14,
        }}>
          <div style={{ fontWeight: 700, fontSize: 16, color: "#1a1a2e" }}>Leads Breakdown</div>
          <div>
            <div style={{ fontSize: 34, fontWeight: 800, color: "#1a1a2e", lineHeight: 1 }}>{fmt(d.totalLeads)}</div>
            <div style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>Total Leads</div>
          </div>

          <ResponsiveContainer width="100%" height={120}>
            <PieChart>
              <Pie data={leadPieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value" paddingAngle={3}>
                {leadPieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v, n) => [v, n]} />
            </PieChart>
          </ResponsiveContainer>

          <div style={{ display: "flex", borderRadius: 6, overflow: "hidden", height: 7, gap: 2 }}>
            <div style={{ flex: d.interestedLeads || 1, background: "#52c41a", borderRadius: 4 }} />
            <div style={{ flex: d.followUpLeads || 1, background: "#faad14", borderRadius: 4 }} />
            <div style={{ flex: d.notInterestedLeads || 1, background: "#ff4d4f", borderRadius: 4 }} />
          </div>

          {[
            { label: "Interested", color: "#52c41a", value: d.interestedLeads },
            { label: "Follow Up", color: "#faad14", value: d.followUpLeads },
            { label: "Not Interested", color: "#ff4d4f", value: d.notInterestedLeads },
          ].map((s) => (
            <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
                <span style={{ fontSize: 13, color: "#555" }}>{s.label}</span>
              </div>
              <span style={{
                fontSize: 13, fontWeight: 700, color: s.color,
                background: `${s.color}15`, padding: "2px 10px", borderRadius: 20,
              }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Recent Activity ── */}
      <SectionTitle emoji="🕒">Recent Activity</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 12 }}>

        {/* Recent Sales Orders */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "18px 20px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>🛒 Recent Sales Orders</div>
          {d.recentSalesOrders?.length ? (
            d.recentSalesOrders.map((order) => (
              <div key={order.salesOrderId} style={{
                display: "flex", justifyContent: "space-between",
                marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #f0f0f0",
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{order.salesOrderNumber}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>{order.customerName || "No Customer"}</div>
                </div>
                <div style={{ fontWeight: 700, color: "#1677ff" }}>₹{order.total?.toLocaleString()}</div>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13, color: "#aaa" }}>No recent sales</div>
          )}
        </div>

        {/* Recent Quotations */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "18px 20px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>📑 Recent Quotations</div>
          {d.recentQuotations?.length ? (
            d.recentQuotations.map((q) => (
              <div key={q.quotationId} style={{
                display: "flex", justifyContent: "space-between",
                marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #f0f0f0",
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{q.quotationNumber}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>{q.customerName || "No Customer"}</div>
                </div>
                <div style={{ fontWeight: 700, color: "#faad14" }}>₹{q.total?.toLocaleString()}</div>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13, color: "#aaa" }}>No recent quotations</div>
          )}
        </div>

        {/* Recent Invoices */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "18px 20px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>🧾 Recent Invoices</div>
          {d.recentInvoices?.length ? (
            d.recentInvoices.map((inv) => (
              <div key={inv.invoiceId} style={{
                display: "flex", justifyContent: "space-between",
                marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #f0f0f0",
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{inv.invoiceNumber}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>{inv.customerName || "No Customer"}</div>
                </div>
                <div style={{ fontWeight: 700, color: "#52c41a" }}>₹{inv.total?.toLocaleString()}</div>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13, color: "#aaa" }}>No recent invoices</div>
          )}
        </div>

        {/* Recent Purchases */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "18px 20px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>🛍️ Recent Purchases</div>
          {d.recentPurchases?.length ? (
            d.recentPurchases.map((p) => (
              <div key={p.purchaseId} style={{
                display: "flex", justifyContent: "space-between",
                marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #f0f0f0",
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{p.purchaseNumber}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>{p.supplierName || "No Supplier"} · {p.invoiceNumber}</div>
                </div>
                <div style={{ fontWeight: 700, color: "#f43f5e" }}>₹{p.totalAmount?.toLocaleString()}</div>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13, color: "#aaa" }}>No recent purchases</div>
          )}
        </div>

        {/* Recent Projects */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "18px 20px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>📁 Recent Projects</div>
          {d.recentProjects?.length ? (
            d.recentProjects.map((p) => (
              <div key={p.projectId} style={{
                display: "flex", justifyContent: "space-between",
                marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #f0f0f0",
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {p.projectName}{" "}
                    <Tag color={getProjectStatusColor(p.projectStatusName)}>
                      {p.projectStatusName}
                    </Tag>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "#10b981", fontWeight: 600 }}>
                  {new Date(p.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13, color: "#aaa" }}>No recent projects</div>
          )}
        </div>

        {/* Recent Tasks */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "18px 20px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>📝 Recent Tasks</div>
          {d.recentTasks?.length ? (
            d.recentTasks.map((task) => (
              <div key={task.taskId} style={{
                display: "flex", justifyContent: "space-between",
                marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #f0f0f0",
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {task.taskName}{" "}
                    <Tag color={getStatusColor(task.statusName)}>
                      {task.statusName}
                    </Tag>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "#8b5cf6", fontWeight: 600 }}>
                  {new Date(task.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13, color: "#aaa" }}>No recent tasks</div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Dashboard;