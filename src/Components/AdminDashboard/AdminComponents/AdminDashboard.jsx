// ============================================================
//  AdminDashboard.jsx
//  A clean admin dashboard that shows stats, industry data,
//  and recent activity (sales, quotes, invoices).
// ============================================================

import React, { useState, useEffect, useCallback } from "react";
import { Spin } from "antd";
import {
  UserOutlined,
  TeamOutlined,
  DollarOutlined,
  FileTextOutlined,
  ProjectOutlined,
  ShoppingOutlined,
  CheckSquareOutlined,
  RiseOutlined,
  ReloadOutlined,
  InboxOutlined,
  BarChartOutlined,
  FileDoneOutlined,
  BankOutlined,
  CalendarOutlined,
  PieChartOutlined,
  MedicineBoxOutlined,
  CarOutlined,
  HomeOutlined,
  RocketOutlined,
  ThunderboltOutlined,
  ExperimentOutlined,
  GlobalOutlined,
  LaptopOutlined,
  ShopOutlined,
  TruckOutlined,
  BuildOutlined,
  CoffeeOutlined,
  BookOutlined,
  SafetyOutlined,
  EnvironmentOutlined,
  FundOutlined,
  ApartmentOutlined,
  ToolOutlined,
  GoldOutlined,
  CloudOutlined,
  WifiOutlined,
  BulbOutlined,
  StarOutlined,
} from "@ant-design/icons";
import { ConfigProvider } from "antd";
import instance from "../../../Axios";

// ============================================================
//  DESIGN TOKENS
// ============================================================
const BRAND  = "#1a237e";
const BRAND2 = "#283593";
const FONT   = '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const PALETTE = {
  blue:    { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe", icon: "#3b82f6" },
  indigo:  { bg: "#eef2ff", text: "#4338ca", border: "#c7d2fe", icon: "#6366f1" },
  violet:  { bg: "#f5f3ff", text: "#6d28d9", border: "#ddd6fe", icon: "#8b5cf6" },
  emerald: { bg: "#ecfdf5", text: "#065f46", border: "#a7f3d0", icon: "#10b981" },
  teal:    { bg: "#f0fdfa", text: "#0f766e", border: "#99f6e4", icon: "#14b8a6" },
  amber:   { bg: "#fffbeb", text: "#92400e", border: "#fde68a", icon: "#f59e0b" },
  sky:     { bg: "#f0f9ff", text: "#0c4a6e", border: "#bae6fd", icon: "#0ea5e9" },
  lime:    { bg: "#f7fee7", text: "#3f6212", border: "#d9f99d", icon: "#84cc16" },
  pink:    { bg: "#fdf2f8", text: "#9d174d", border: "#f9a8d4", icon: "#ec4899" },
  rose:    { bg: "#fff1f2", text: "#9f1239", border: "#fecdd3", icon: "#f43f5e" },
};

// Professional palette — slightly lighter version
const INDUSTRY_ACCENTS = [
  { grad: "linear-gradient(135deg,#2c4bb3,#3b82f6)", light: "#eaf2ff", dot: "#1e40af", borderColor: "#3b82f6", iconBg: "#eff6ff", iconColor: "#1d4ed8" }, // Royal Blue
  { grad: "linear-gradient(135deg,#159e8c,#2dd4bf)", light: "#e6fffb", dot: "#0f766e", borderColor: "#14b8a6", iconBg: "#f0fdfa", iconColor: "#0f766e" }, // Teal
  { grad: "linear-gradient(135deg,#d97706,#fbbf24)", light: "#fff8e6", dot: "#92400e", borderColor: "#f59e0b", iconBg: "#fffbeb", iconColor: "#92400e" }, // Amber
  { grad: "linear-gradient(135deg,#9333ea,#c084fc)", light: "#f5edff", dot: "#6b21a8", borderColor: "#a855f7", iconBg: "#f5f3ff", iconColor: "#6d28d9" }, // Purple
  { grad: "linear-gradient(135deg,#e11d48,#fb7185)", light: "#ffeaf0", dot: "#9f1239", borderColor: "#f43f5e", iconBg: "#fff1f2", iconColor: "#9f1239" }, // Rose
  { grad: "linear-gradient(135deg,#0d8f63,#34d399)", light: "#eafff6", dot: "#065f46", borderColor: "#10b981", iconBg: "#ecfdf5", iconColor: "#065f46" }, // Emerald
];

// ============================================================
//  INDUSTRY ICON MAPPER
// ============================================================
const getIndustryIcon = (name = "") => {
  const n = name.toLowerCase();

  if (n.includes("health") || n.includes("pharma") || n.includes("medical") || n.includes("hospital"))
    return <MedicineBoxOutlined />;
  if (n.includes("auto") || n.includes("vehicle") || n.includes("transport") || n.includes("car"))
    return <CarOutlined />;
  if (n.includes("real estate") || n.includes("property") || n.includes("housing") || n.includes("construction") || n.includes("builder"))
    return <HomeOutlined />;
  if (n.includes("aerospace") || n.includes("aviation") || n.includes("space") || n.includes("defence") || n.includes("defense"))
    return <RocketOutlined />;
  if (n.includes("energy") || n.includes("power") || n.includes("electric") || n.includes("solar") || n.includes("utility"))
    return <ThunderboltOutlined />;
  if (n.includes("chemical") || n.includes("biotech") || n.includes("research") || n.includes("lab") || n.includes("science"))
    return <ExperimentOutlined />;
  if (n.includes("telecom") || n.includes("communication") || n.includes("media") || n.includes("broadcast"))
    return <WifiOutlined />;
  if (n.includes("software") || n.includes("tech") || n.includes("it ") || n.includes("digital") || n.includes("saas") || n.includes("cloud"))
    return <LaptopOutlined />;
  if (n.includes("retail") || n.includes("ecommerce") || n.includes("fmcg") || n.includes("consumer"))
    return <ShopOutlined />;
  if (n.includes("logistics") || n.includes("shipping") || n.includes("freight") || n.includes("supply chain") || n.includes("warehouse"))
    return <TruckOutlined />;
  if (n.includes("manufactur") || n.includes("industrial") || n.includes("factory") || n.includes("plant"))
    return <BuildOutlined />;
  if (n.includes("food") || n.includes("beverage") || n.includes("restaurant") || n.includes("hospitality") || n.includes("hotel"))
    return <CoffeeOutlined />;
  if (n.includes("education") || n.includes("school") || n.includes("college") || n.includes("university") || n.includes("training"))
    return <BookOutlined />;
  if (n.includes("insurance") || n.includes("risk") || n.includes("safety"))
    return <SafetyOutlined />;
  if (n.includes("environment") || n.includes("agriculture") || n.includes("farming") || n.includes("green") || n.includes("eco"))
    return <EnvironmentOutlined />;
  if (n.includes("finance") || n.includes("banking") || n.includes("investment") || n.includes("capital") || n.includes("fund"))
    return <FundOutlined />;
  if (n.includes("government") || n.includes("public") || n.includes("ngo") || n.includes("nonprofit"))
    return <ApartmentOutlined />;
  if (n.includes("engineer") || n.includes("machinery") || n.includes("equipment") || n.includes("hardware"))
    return <ToolOutlined />;
  if (n.includes("mining") || n.includes("metal") || n.includes("steel") || n.includes("gold") || n.includes("jewel"))
    return <GoldOutlined />;
  if (n.includes("global") || n.includes("international") || n.includes("export") || n.includes("import"))
    return <GlobalOutlined />;
  if (n.includes("cloud") || n.includes("data") || n.includes("server") || n.includes("hosting"))
    return <CloudOutlined />;
  if (n.includes("startup") || n.includes("venture") || n.includes("innovation"))
    return <BulbOutlined />;

  return <BankOutlined />;
};

// ============================================================
//  HELPER FUNCTIONS
// ============================================================
const fmt = (n) => {
  if (n === undefined || n === null) return "—";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000)    return (n / 1000).toFixed(1) + "K";
  return String(n);
};

const fmtCurrency = (n) => {
  if (n === undefined || n === null) return "—";
  return "₹ " + Number(n).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

const safeNum = (v) => Number(v) || 0;

// ============================================================
//  STAT CARD COMPONENT
// ============================================================
const StatCard = ({ icon, label, value, color, todayValue, todayLabel, sub, delay }) => {
  const p = PALETTE[color] || PALETTE.blue;
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "#fff",
        border: "1px solid " + p.border,
        borderRadius: 14,
        padding: "18px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        boxShadow: hovered ? "0 6px 20px rgba(0,0,0,0.09)" : "0 1px 3px rgba(0,0,0,0.06)",
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        transition: "transform 0.18s, box-shadow 0.18s",
        animationDelay: (delay || 0) + "ms",
        animation: "fadeSlideUp 0.45s ease both",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{
          fontSize: 11, fontWeight: 600, color: "#6b7280",
          fontFamily: FONT, letterSpacing: "0.04em", textTransform: "uppercase",
        }}>
          {label}
        </span>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: p.bg, display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {React.cloneElement(icon, { style: { fontSize: 18, color: p.icon } })}
        </div>
      </div>

      <div style={{ fontSize: 28, fontWeight: 800, color: "#111827", fontFamily: FONT, lineHeight: 1 }}>
        {value}
      </div>

      {sub && <div style={{ fontSize: 12, color: "#6b7280", fontFamily: FONT }}>{sub}</div>}

      {todayValue !== undefined && todayValue > 0 && (
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 4,
          background: p.bg, borderRadius: 6, padding: "3px 8px",
          fontSize: 11, fontWeight: 600, color: p.text,
          fontFamily: FONT, alignSelf: "flex-start",
        }}>
          <RiseOutlined style={{ fontSize: 10 }} />
          +{todayValue} {todayLabel || "today"}
        </div>
      )}
    </div>
  );
};

// ============================================================
//  MINI DONUT CHART COMPONENT
// ============================================================
const MiniDonut = ({ segments, size = 56, strokeWidth = 8 }) => {
  const r    = (size / 2) - strokeWidth;
  const cx   = size / 2;
  const cy   = size / 2;
  const circ = 2 * Math.PI * r;
  const total = segments.reduce((acc, s) => acc + safeNum(s.value), 0);

  if (!total) {
    return (
      <div style={{
        width: size, height: size, borderRadius: "50%",
        background: "#f3f4f6", flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <span style={{ fontSize: 10, color: "#9ca3af" }}>0</span>
      </div>
    );
  }

  const cumulative = segments.reduce((acc, seg, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + safeNum(segments[i - 1].value));
    return acc;
  }, []);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
      {segments.map((seg, i) => {
        const val  = safeNum(seg.value);
        const pct  = val / total;
        const dash = pct * circ;
        const gap  = circ - dash;
        const rot  = (cumulative[i] / total) * 360 - 90;

        return (
          <circle
            key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={seg.color} strokeWidth={strokeWidth}
            strokeDasharray={`${dash} ${gap}`}
            strokeLinecap="round"
            transform={`rotate(${rot} ${cx} ${cy})`}
          />
        );
      })}
    </svg>
  );
};

// ============================================================
//  SECTION HEADER COMPONENT
// ============================================================
const SectionHeader = ({ title, icon }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
    <div style={{ width: 3, height: 18, background: BRAND, borderRadius: 2 }} />
    {React.cloneElement(icon, { style: { fontSize: 15, color: BRAND } })}
    <span style={{ fontSize: 14, fontWeight: 700, color: "#111827", fontFamily: FONT }}>{title}</span>
  </div>
);

// ============================================================
//  PROGRESS ROW COMPONENT
// ============================================================
const ProgressRow = ({ label, value, max, color }) => {
  const pct = max > 0 ? Math.round((safeNum(value) / max) * 100) : 0;

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: "#374151", fontFamily: FONT }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#111827", fontFamily: FONT }}>{safeNum(value)}</span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: "#f3f4f6", overflow: "hidden" }}>
        <div style={{
          height: "100%", borderRadius: 99,
          width: pct + "%", background: color,
          transition: "width 0.8s ease",
        }} />
      </div>
    </div>
  );
};

// ============================================================
//  TABLE ROW COMPONENT
// ============================================================
const TRow = ({ row, columns, isLast }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <tr
      style={{
        borderBottom: !isLast ? "1px solid #f9fafb" : "none",
        background: hovered ? "#f8fafc" : "transparent",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {columns.map((col) => (
        <td key={col.key} style={{
          padding: "10px 10px",
          fontSize: 12,
          color: "#374151",
          fontFamily: FONT,
          textAlign: col.align || "left",
          whiteSpace: col.nowrap ? "nowrap" : "normal",
        }}>
          {col.render ? col.render(row) : row[col.key]}
        </td>
      ))}
    </tr>
  );
};

// ============================================================
//  RECENT TABLE COMPONENT
// ============================================================
const RecentTable = ({ rows, columns, emptyText }) => {
  const safeRows = rows || [];

  if (safeRows.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "24px 0" }}>
        <InboxOutlined style={{ fontSize: 28, color: "#d1d5db" }} />
        <div style={{ marginTop: 6, fontSize: 12, color: "#9ca3af", fontFamily: FONT }}>{emptyText}</div>
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={{
                fontSize: 11, fontWeight: 600, color: "#6b7280",
                fontFamily: FONT, textTransform: "uppercase", letterSpacing: "0.05em",
                padding: "6px 10px", textAlign: col.align || "left",
                borderBottom: "1px solid #f3f4f6", whiteSpace: "nowrap",
              }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {safeRows.map((row, i) => (
            <TRow key={i} row={row} columns={columns} isLast={i === safeRows.length - 1} />
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ============================================================
//  CARD COMPONENT
// ============================================================
const Card = ({ children, style }) => (
  <div style={{
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 14,
    padding: "18px 20px",
    ...style,
  }}>
    {children}
  </div>
);

// ============================================================
//  BREAKDOWN CHIP COMPONENT
// ============================================================
const BreakdownChip = ({ label, value, color }) => (
  <div style={{
    display: "flex", flexDirection: "column", alignItems: "center",
    background: color + "18",
    borderRadius: 10, padding: "8px 10px", minWidth: 56, flex: 1,
  }}>
    <span style={{ fontSize: 17, fontWeight: 800, color, fontFamily: FONT, lineHeight: 1 }}>
      {safeNum(value)}
    </span>
    <span style={{ fontSize: 9, color: "#6b7280", fontFamily: FONT, marginTop: 3, textAlign: "center", lineHeight: 1.3 }}>
      {label}
    </span>
  </div>
);

// ============================================================
//  RING STAT COMPONENT
// ============================================================
const RingStat = ({ value, max, color, label, size = 52 }) => {
  const r    = (size / 2) - 5;
  const circ = 2 * Math.PI * r;
  const pct  = max > 0 ? safeNum(value) / max : 0;
  const dash = pct * circ;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f3f4f6" strokeWidth={5} />
          <circle
            cx={size/2} cy={size/2} r={r} fill="none"
            stroke={color} strokeWidth={5}
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            transform={`rotate(-90 ${size/2} ${size/2})`}
          />
        </svg>
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 12, fontWeight: 800, color, fontFamily: FONT,
        }}>
          {safeNum(value)}
        </div>
      </div>
      <span style={{ fontSize: 10, color: "#6b7280", fontFamily: FONT, textAlign: "center", lineHeight: 1.3 }}>
        {label}
      </span>
    </div>
  );
};

// ============================================================
//  INDUSTRY EXPANDED CARD COMPONENT
//  Accent color used as left border + icon background instead
//  of the gradient header background.
// ============================================================
const IndustryExpandedCard = ({ industry, rank }) => {
  const [expanded]         = useState(false);
  const [hovered, setHovered] = useState(false);

  const accent       = INDUSTRY_ACCENTS[rank % INDUSTRY_ACCENTS.length];
  const industryIcon = getIndustryIcon(industry.industryName);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "#fff",
        border: `1px solid ${accent.borderColor}`,
        borderLeft: `4px solid ${accent.borderColor}`,
        borderRadius: 16,
        overflow: "hidden",
        boxShadow: hovered
          ? `0 12px 36px ${accent.borderColor}40`
          : `0 4px 14px ${accent.borderColor}22`,
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        transition: "all 0.2s ease",
      }}
    >
      {/* ── Card Header: icon + industry name + ID ── */}
      <div style={{
        padding: "14px 18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid #f3f4f6",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>

          {/* Industry icon bubble — uses accent tint */}
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: accent.iconBg,
            border: `1px solid ${accent.borderColor}33`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}>
            {React.cloneElement(industryIcon, { style: { fontSize: 18, color: accent.iconColor } })}
          </div>

          {/* Industry name and ID */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#111827", fontFamily: FONT, lineHeight: 1.2 }}>
              {industry.industryName}
            </div>
            <div style={{ fontSize: 10, color: "#9ca3af", fontFamily: FONT, marginTop: 2 }}>
              Industry #{industry.industryId}
            </div>
          </div>
        </div>
      </div>

      {/* ── Financial Tiles: Sales / Invoice / Expense ── */}
      <div style={{
        padding: "14px 18px",
        display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10,
      }}>
        {[
          { label: "Sales",   value: fmtCurrency(industry.totalSales),   color: "#059669", bg: "#ecfdf5" },
          { label: "Invoice", value: fmtCurrency(industry.totalInvoice), color: "#3b82f6", bg: "#eff6ff" },
          { label: "Expense", value: fmtCurrency(industry.totalExpense), color: "#f43f5e", bg: "#fff1f2" },
        ].map((item) => (
          <div key={item.label} style={{ background: item.bg, borderRadius: 10, padding: "10px 12px" }}>
            <div style={{ fontSize: 9, color: "#6b7280", fontFamily: FONT, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {item.label}
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, color: item.color, fontFamily: FONT, marginTop: 3, lineHeight: 1.2 }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* ── Contacts / Leads / Last Sale Date ── */}
      <div style={{ paddingInline: "18px", paddingBottom: 14, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, background: "#f5f3ff", borderRadius: 8, padding: "5px 10px" }}>
          <TeamOutlined style={{ fontSize: 11, color: "#6366f1" }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: "#6366f1", fontFamily: FONT }}>{industry.totalContacts}</span>
          <span style={{ fontSize: 10, color: "#6b7280", fontFamily: FONT }}>contacts</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5, background: "#fef3c7", borderRadius: 8, padding: "5px 10px" }}>
          <UserOutlined style={{ fontSize: 11, color: "#d97706" }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: "#d97706", fontFamily: FONT }}>{industry.totalLeads}</span>
          <span style={{ fontSize: 10, color: "#6b7280", fontFamily: FONT }}>leads</span>
        </div>
        {industry.lastSalesDate && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: "#9ca3af", fontFamily: FONT, marginLeft: "auto" }}>
            <CalendarOutlined style={{ fontSize: 10 }} />
            {fmtDate(industry.lastSalesDate)}
          </div>
        )}
      </div>

      {/* ── Expandable Breakdown Panel ── */}
      {expanded && (
        <div style={{
          borderTop: "1px solid #f3f4f6",
          padding: "16px 18px",
          background: "#fafafa",
          animation: "fadeSlideUp 0.25s ease both",
        }}>
        </div>
      )}
    </div>
  );
};

// ============================================================
//  MAIN DASHBOARD COMPONENT
// ============================================================
const AdminDashboard = () => {
  const [data,        setData]        = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [btnHover,    setBtnHover]    = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instance.get("/AdminDashboard/Admin");
      setData(res.data);
      setLastRefresh(new Date());
    } catch (e) {
      console.error("Dashboard fetch error:", e);
      setError("Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 400 }}>
        <div style={{ textAlign: "center" }}>
          <Spin size="large" />
          <div style={{ marginTop: 16, fontSize: 13, color: "#6b7280", fontFamily: FONT }}>Loading dashboard…</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 400 }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 13, color: "#dc2626", fontFamily: FONT, marginBottom: 12 }}>{error}</div>
          <button
            onClick={fetchDashboard}
            style={{ padding: "8px 20px", background: BRAND, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontFamily: FONT }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const d = data;

  const salesCols = [
    {
      key: "salesOrderNumber", label: "Order #", nowrap: true,
      render: (r) => <span style={{ fontWeight: 700, color: BRAND, fontSize: 12 }}>{r.salesOrderNumber}</span>,
    },
    { key: "customerName", label: "Customer", render: (r) => r.customerName || "—" },
    {
      key: "total", label: "Total", align: "right",
      render: (r) => <span style={{ fontWeight: 700, color: "#059669" }}>{fmtCurrency(r.total)}</span>,
    },
    {
      key: "createdAt", label: "Date", nowrap: true,
      render: (r) => <span style={{ color: "#9ca3af", fontSize: 11 }}>{fmtDate(r.createdAt)}</span>,
    },
  ];

  const quoteCols = [
    {
      key: "quotationNumber", label: "Quote #", nowrap: true,
      render: (r) => <span style={{ fontWeight: 700, color: "#6d28d9", fontSize: 12 }}>{r.quotationNumber}</span>,
    },
    {
      key: "customerName", label: "Customer",
      render: (r) => r.customerName
        ? r.customerName
        : <span style={{ color: "#d1d5db", fontStyle: "italic" }}>N/A</span>,
    },
    {
      key: "total", label: "Total", align: "right",
      render: (r) => <span style={{ fontWeight: 700, color: "#059669" }}>{fmtCurrency(r.total)}</span>,
    },
    {
      key: "quotationDate", label: "Date", nowrap: true,
      render: (r) => <span style={{ color: "#9ca3af", fontSize: 11 }}>{fmtDate(r.quotationDate)}</span>,
    },
  ];

  const invoiceCols = [
    {
      key: "invoiceNumber", label: "Invoice #", nowrap: true,
      render: (r) => <span style={{ fontWeight: 700, color: "#1d4ed8", fontSize: 12 }}>{r.invoiceNumber}</span>,
    },
    { key: "customerName", label: "Customer", render: (r) => r.customerName || "—" },
    {
      key: "total", label: "Total", align: "right",
      render: (r) => <span style={{ fontWeight: 700, color: "#059669" }}>{fmtCurrency(r.total)}</span>,
    },
    {
      key: "invoiceDate", label: "Date", nowrap: true,
      render: (r) => <span style={{ color: "#9ca3af", fontSize: 11 }}>{fmtDate(r.invoiceDate)}</span>,
    },
  ];

  return (
    <ConfigProvider theme={{ token: { fontFamily: FONT } }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div style={{ padding: "20px 24px", background: "#f8fafc" }}>

        {/* ── Page Header ── */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          marginBottom: 24, animation: "fadeSlideUp 0.4s ease both",
        }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#111827", fontFamily: FONT }}>
              Dashboard
            </h1>
            {lastRefresh && (
              <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: FONT, marginTop: 2 }}>
                Last updated: {lastRefresh.toLocaleTimeString()}
              </div>
            )}
          </div>
          <button
            onClick={fetchDashboard}
            onMouseEnter={() => setBtnHover(true)}
            onMouseLeave={() => setBtnHover(false)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: 8,
              background: btnHover ? "#f3f4f6" : "#fff", cursor: "pointer",
              fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: FONT,
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)", transition: "background 0.15s",
            }}
          >
            <ReloadOutlined style={{ fontSize: 13 }} />
            Refresh
          </button>
        </div>

        {/* ── Today's Summary Banner ── */}
        <div style={{
          background: "linear-gradient(135deg," + BRAND + " 0%," + BRAND2 + " 60%,#3949ab 100%)",
          borderRadius: 16, padding: "20px 24px", marginBottom: 24,
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 20,
          animation: "fadeSlideUp 0.4s ease 0.05s both",
        }}>
          {[
            { label: "Today's Contacts",  value: safeNum(d.todayNewContacts),         big: true  },
            { label: "Today's Leads",     value: safeNum(d.todayNewLeads),            big: true  },
            { label: "Today's Sales",     value: safeNum(d.todayNewSalesOrders),      big: true  },
            { label: "Today's Invoices",  value: safeNum(d.todayNewInvoices),         big: true  },
            { label: "Today's Expenses",  value: safeNum(d.todayNewExpenses),         big: true  },
            { label: "Total Sales Amt",   value: fmtCurrency(d.totalSalesAmount),     big: false },
            { label: "Total Invoice Amt", value: fmtCurrency(d.totalInvoiceAmount),   big: false },
            { label: "Total Expense Amt", value: fmtCurrency(d.totalExpenseAmount),   big: false },
            { label: "Total Quote Amt",   value: fmtCurrency(d.totalQuotationAmount), big: false },
          ].map((item) => (
            <div key={item.label}>
              <div style={{
                fontSize: 11, color: "rgba(255,255,255,0.65)", fontFamily: FONT,
                fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4,
              }}>
                {item.label}
              </div>
              <div style={{ fontSize: item.big ? 28 : 16, fontWeight: 800, color: "#fff", fontFamily: FONT, lineHeight: 1 }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* ── Primary Stat Cards ── */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: 14, marginBottom: 24,
        }}>
          <StatCard icon={<UserOutlined />}       label="Leads"        value={fmt(d.totalLeads)}        color="rose"    todayValue={safeNum(d.todayNewLeads)}       todayLabel="new today" delay={60}  />
          <StatCard icon={<TeamOutlined />}        label="Contacts"     value={fmt(d.totalContacts)}     color="blue"    todayValue={safeNum(d.todayNewContacts)}    todayLabel="new today" delay={90}  />
          <StatCard icon={<ShoppingOutlined />}    label="Sales Orders" value={fmt(d.totalSalesOrders)}  color="emerald" todayValue={safeNum(d.todayNewSalesOrders)} todayLabel="new today" delay={120} />
          <StatCard icon={<FileTextOutlined />}    label="Invoices"     value={fmt(d.totalInvoices)}     color="indigo"  todayValue={safeNum(d.todayNewInvoices)}    todayLabel="new today" delay={150} />
          <StatCard icon={<FileDoneOutlined />}    label="Quotations"   value={fmt(d.totalQuotations)}   color="violet"  sub={"Total: " + fmtCurrency(d.totalQuotationAmount)} delay={180} />
          <StatCard icon={<DollarOutlined />}      label="Expenses"     value={fmt(d.totalExpenses)}     color="amber"   todayValue={safeNum(d.todayNewExpenses)}    todayLabel="new today" delay={210} />
          <StatCard icon={<ProjectOutlined />}     label="Projects"     value={fmt(d.totalProjects)}     color="teal"    delay={240} />
          <StatCard icon={<CheckSquareOutlined />} label="Tasks"        value={fmt(d.totalTasks)}        color="sky"     delay={270} />
          <StatCard icon={<BarChartOutlined />}    label="Products"     value={fmt(d.totalProducts)}     color="lime"    delay={300} />
          <StatCard icon={<TeamOutlined />}        label="Employees"    value={fmt(d.totalEmployees)}    color="pink"    delay={330} />
          <StatCard icon={<BankOutlined />}        label="Industries"   value={fmt(d.totalIndustries)}   color="indigo"  delay={360} />
        </div>

        {/* ── Industry-wise Overview Section ── */}
        {d.industryWiseSales && d.industryWiseSales.length > 0 && (
          <div style={{ marginBottom: 24, animation: "fadeSlideUp 0.5s ease 0.45s both" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 4, height: 22, background: BRAND, borderRadius: 2 }} />
              <BankOutlined style={{ fontSize: 17, color: BRAND }} />
              <span style={{ fontSize: 16, fontWeight: 800, color: "#111827", fontFamily: FONT }}>
                Industry-wise Overview
              </span>
              <div style={{
                marginLeft: 8, background: "#eef2ff", borderRadius: 20,
                padding: "2px 10px", fontSize: 11, fontWeight: 700, color: BRAND, fontFamily: FONT,
              }}>
                {d.industryWiseSales.length} shown · {d.totalIndustries} total
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14 }}>
              {d.industryWiseSales.map((industry, i) => (
                <IndustryExpandedCard
                  key={industry.industryId}
                  industry={industry}
                  rank={i}
                  globalData={d}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── Recent Activity Tables ── */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
          gap: 14,
          animation: "fadeSlideUp 0.5s ease 0.5s both",
        }}>
          <Card>
            <SectionHeader title="Latest Sales Orders" icon={<ShoppingOutlined />} />
            <RecentTable rows={d.latestSalesOrders} columns={salesCols} emptyText="No recent sales orders" />
          </Card>
          <Card>
            <SectionHeader title="Latest Quotations" icon={<FileDoneOutlined />} />
            <RecentTable rows={d.latestQuotations} columns={quoteCols} emptyText="No recent quotations" />
          </Card>
          <Card>
            <SectionHeader title="Latest Invoices" icon={<FileTextOutlined />} />
            <RecentTable rows={d.latestInvoices} columns={invoiceCols} emptyText="No recent invoices" />
          </Card>
        </div>

      </div>
    </ConfigProvider>
  );
};

export default AdminDashboard;