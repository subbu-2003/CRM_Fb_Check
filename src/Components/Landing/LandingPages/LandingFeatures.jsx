import React from "react";

const css = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --green: #00ff80;
  --green-dim: rgba(0,255,128,0.12);
  --green-line: rgba(0,255,128,0.22);
  --navy: #060f23;
  --navy2: #091529;
  --blue-mid: #0555b5;
  --text: rgba(210,232,255,0.88);
  --text-dim: rgba(170,210,255,0.55);
  --white: #fff;
  --card-bg: rgba(255,255,255,0.035);
  --card-border: rgba(0,255,128,0.14);
  --transition: 0.28s cubic-bezier(.4,0,.2,1);
}

body {
  background: linear-gradient(90deg, #0b1d3a 0%, #0555b5 100%);
  min-height: 100vh;
  color: var(--text);
  overflow-x: hidden;
}

body::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(rgba(0,255,128,0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,255,128,0.04) 1px, transparent 1px);
  background-size: 48px 48px;
}

body::after {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(ellipse 80% 60% at 10% 0%, rgba(0,100,255,0.15) 0%, transparent 60%),
    radial-gradient(ellipse 60% 50% at 90% 100%, rgba(0,200,255,0.10) 0%, transparent 60%);
}

.wrap { position: relative; z-index: 1; }

.section { padding: 96px 32px 0; }
.container { max-width: 1200px; margin: auto; }

/* ── HERO ── */
.hero { padding: 120px 32px 0; text-align: center; }

.hero-badge {
  display: inline-flex; align-items: center; gap: 8px;
  background: var(--green-dim); border: 1px solid var(--green-line);
  border-radius: 100px; padding: 6px 18px; margin-bottom: 28px;
  font-size: 12px; font-weight: 500; color: var(--green); letter-spacing: 0.08em; text-transform: uppercase;
}
.hero-badge span {
  width: 6px; height: 6px; border-radius: 50%; background: var(--green);
  display: inline-block; animation: pulse 2s infinite;
}
@keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.7)} }

/* ── TYPOGRAPHY ── */
.display {
  font-size: clamp(40px, 5vw, 62px);
  font-weight: 800;
  color: #fff;
  line-height: 1.12;
  letter-spacing: -0.02em;
  margin-bottom: 20px;
}
.display em { color: var(--green); font-style: normal; }

.headline {
  font-size: clamp(28px, 3.5vw, 42px);
  font-weight: 700;
  color: #fff;
  line-height: 1.18;
  letter-spacing: -0.02em;
  margin-bottom: 14px;
}
.headline em { color: var(--green); font-style: normal; }

.label {
  font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase;
  color: var(--green); margin-bottom: 10px; display: flex; align-items: center; gap: 8px;
}
.label::before { content: ''; display: inline-block; width: 24px; height: 1.5px; background: var(--green); }

.subtext { font-size: 17px; color: var(--text); line-height: 1.75; }
.subtext-sm { font-size: 14.5px; color: var(--text-dim); line-height: 1.7; }

/* ── DIVIDER ── */
.divider {
  width: 100%; height: 1px;
  background: linear-gradient(90deg, transparent, var(--green-line) 30%, var(--green-line) 70%, transparent);
  margin: 80px 0 0;
}

/* ── TWO-COL ── */
.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 72px; align-items: center; }
@media(max-width:768px){ .two-col{ grid-template-columns:1fr; gap:40px; } }

/* ── IMAGE WRAPPER ── */
.img-wrap {
  position: relative; border-radius: 20px; overflow: hidden;
  border: 1px solid var(--green-line);
  background: rgba(255,255,255,0.03);
  display: flex; align-items: center; justify-content: center;
  min-height: 320px;
  padding: 32px;
}
.img-wrap img { width: 100%; max-width: 440px; border-radius: 12px; }
.img-glow {
  position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse at 50% 100%, rgba(0,255,128,0.06), transparent 60%);
}

/* ── FEATURE LIST ── */
.feat-list { list-style: none; display: flex; flex-direction: column; gap: 10px; margin-top: 20px; }
.feat-list li {
  display: flex; align-items: flex-start; gap: 12px;
  font-size: 14.5px; color: var(--text); line-height: 1.5;
}
.feat-list li .icon-wrap {
  flex-shrink: 0; margin-top: 1px;
  width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;
  color: var(--green);
}

/* ── CARDS GRID ── */
.cards-grid { display: grid; gap: 20px; }
.cols-3 { grid-template-columns: repeat(3, 1fr); }
.cols-2 { grid-template-columns: repeat(2, 1fr); }
.cols-4 { grid-template-columns: repeat(4, 1fr); }
@media(max-width:1100px){ .cols-4{ grid-template-columns: repeat(2,1fr); } }
@media(max-width:900px){ .cols-3{ grid-template-columns: 1fr 1fr; } }
@media(max-width:600px){ .cols-3,.cols-2,.cols-4{ grid-template-columns: 1fr; } }

/* ── CARD ── */
.card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  padding: 26px 24px;
  transition: var(--transition);
  position: relative; overflow: hidden;
  display: flex; flex-direction: column; gap: 12px;
}
.card::before {
  content: ''; position: absolute; inset: 0; opacity: 0;
  background: radial-gradient(ellipse at 50% 0%, rgba(0,255,128,0.05), transparent 60%);
  transition: var(--transition);
}
.card:hover { transform: translateY(-4px); border-color: rgba(0,255,128,0.35); }
.card:hover::before { opacity: 1; }

.card-icon-box {
  width: 44px; height: 44px; border-radius: 12px;
  background: var(--green-dim); border: 1px solid var(--green-line);
  display: flex; align-items: center; justify-content: center;
  color: var(--green); flex-shrink: 0;
}
.card-icon-box svg { width: 20px; height: 20px; }

.card-title { font-size: 16px; font-weight: 700; color: #fff; }
.card-sub { font-size: 12.5px; color: var(--green); font-weight: 500; margin-top: -6px; }
.card-desc { font-size: 13.5px; color: var(--text-dim); line-height: 1.65; }

.card-list { list-style: none; display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.card-list li {
  display: flex; align-items: flex-start; gap: 9px;
  font-size: 13px; color: var(--text); line-height: 1.5;
}
.card-list li svg { flex-shrink: 0; margin-top: 2px; color: var(--green); width: 13px; height: 13px; }

/* ── STAT ROW ── */
.stats-row {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px;
  background: var(--green-line); border-radius: 16px; overflow: hidden;
  border: 1px solid var(--green-line);
  margin-top: 60px;
}
@media(max-width:700px){ .stats-row{ grid-template-columns: repeat(2,1fr); } }
.stat-cell { background: var(--navy2); padding: 28px 20px; text-align: center; }
.stat-num { font-size: 32px; font-weight: 800; color: #fff; }
.stat-label { font-size: 12px; color: var(--text-dim); margin-top: 4px; }

/* ── PLATFORM CAPS ── */
.platform-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;
  margin-top: 32px;
}
.platform-item {
  display: flex; align-items: center; gap: 14px;
  background: var(--card-bg); border: 1px solid var(--card-border);
  border-radius: 12px; padding: 16px 18px;
  transition: var(--transition);
}
.platform-item:hover { border-color: rgba(0,255,128,0.35); background: rgba(0,255,128,0.04); }
.platform-item svg { color: var(--green); width: 18px; height: 18px; flex-shrink: 0; }
.platform-item span { font-size: 13.5px; color: var(--text); }

/* ── PAIN GRID ── */
.pain-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 24px; }
@media(max-width:600px){ .pain-grid{ grid-template-columns:1fr; } }
.pain-card { border-radius: 12px; padding: 18px 20px; }
.pain-bad { background: rgba(255,60,60,0.06); border: 1px solid rgba(255,60,60,0.15); }
.pain-good { background: rgba(0,255,128,0.05); border: 1px solid var(--green-line); }
.pain-head { font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 12px; }
.pain-bad .pain-head { color: #ff6060; }
.pain-good .pain-head { color: var(--green); }
.pain-list { list-style: none; display: flex; flex-direction: column; gap: 8px; }
.pain-list li { display: flex; gap: 10px; font-size: 13px; color: var(--text); align-items: flex-start; }

/* ── CTA SECTION ── */
.cta-section { padding: 100px 32px 80px; text-align: center; }
.cta-box {
  max-width: 700px; margin: auto;
  background: rgba(255,255,255,0.03); border: 1px solid var(--green-line);
  border-radius: 24px; padding: 60px 48px;
  position: relative; overflow: hidden;
}
.cta-box::after {
  content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
  width: 60%; height: 1px; background: var(--green); opacity: 0.4;
}
.cta-tag-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 24px; }
.cta-tag {
  font-size: 11px; padding: 5px 14px; border-radius: 100px;
  background: var(--green-dim); border: 1px solid var(--green-line);
  color: var(--green); font-weight: 500; letter-spacing: 0.06em;
}

/* ── CAPABILITY BADGE ── */
.cap-badge {
  display: inline-flex; align-items: center; gap: 8px;
  background: var(--green-dim); border: 1px solid var(--green-line);
  border-radius: 8px; padding: 10px 16px;
  font-size: 13.5px; color: var(--text);
  transition: var(--transition);
}
.cap-badge:hover { border-color: rgba(0,255,128,0.5); color: #fff; }
.cap-badge svg { color: var(--green); width: 15px; height: 15px; flex-shrink: 0; }
.caps-wrap { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }

/* ── PERF ROW ── */
.perf-grid {
  display: grid; grid-template-columns: repeat(3,1fr); gap: 20px; margin-top: 28px;
}
@media(max-width:700px){ .perf-grid{ grid-template-columns:1fr; } }
.perf-item {
  border-radius: 14px; padding: 24px;
  background: var(--card-bg); border: 1px solid var(--card-border);
  display: flex; flex-direction: column; gap: 8px;
}
.perf-num { font-size: 36px; font-weight: 800; color: var(--green); }
.perf-label { font-size: 13px; color: var(--text-dim); }

/* ── SEO TAGS ── */
.seo-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
.seo-tag {
  font-size: 11px; padding: 4px 12px; border-radius: 100px;
  background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
  color: var(--text-dim);
}
`;

/* ── ICONS ── */
const Icon = ({ d, size = 20 }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" style={{ width: size, height: size }}>
    {Array.isArray(d) ? d.map((path, i) => <path key={i} d={path} />) : <path d={d} />}
  </svg>
);

const icons = {
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18M6 6l12 12",
  layers: ["M12 2L2 7l10 5 10-5-10-5z","M2 17l10 5 10-5","M2 12l10 5 10-5"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2","M23 21v-2a4 4 0 00-3-3.87","M9 7a4 4 0 100 8 4 4 0 000-8z","M16 3.13a4 4 0 010 7.75"],
  funnel: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z",
  barChart: ["M18 20V10","M12 20V4","M6 20v-6"],
  database: ["M12 2C6.48 2 2 4.24 2 7s4.48 5 10 5 10-2.24 10-5-4.48-5-10-5z","M2 7v5c0 2.76 4.48 5 10 5s10-2.24 10-5V7","M2 12v5c0 2.76 4.48 5 10 5s10-2.24 10-5v-5"],
  cpu: ["M9 2H7a2 2 0 00-2 2v2M9 22H7a2 2 0 01-2-2v-2M15 2h2a2 2 0 012 2v2M15 22h2a2 2 0 002-2v-2M2 9v2M2 13v2M22 9v2M22 13v2","M7 7h10v10H7z"],
  package: ["M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z","M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"],
  receipt: ["M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z","M14 2v6h6M16 13H8M16 17H8M10 9H8"],
  briefcase: ["M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z","M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  globe: ["M12 2a10 10 0 100 20A10 10 0 0012 2z","M2 12h20","M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"],
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  settings: ["M12 15a3 3 0 100-6 3 3 0 000 6z","M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"],
  lock: ["M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z","M7 11V7a5 5 0 0110 0v4"],
  key: ["M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"],
  trending: ["M23 6l-9.5 9.5-5-5L1 18","M17 6h6v6"],
  megaphone: ["M3 11l18-5v12L3 13v-2z","M11.6 16.8a3 3 0 11-5.8-1.6"],
  headset: ["M3 18v-6a9 9 0 0118 0v6","M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"],
  workflow: ["M22 12h-4M2 12h4","M6 6l12 12M18 6L6 18"],
  server: ["M2 3h20a1 1 0 011 1v4a1 1 0 01-1 1H2a1 1 0 01-1-1V4a1 1 0 011-1z","M2 11h20a1 1 0 011 1v4a1 1 0 01-1 1H2a1 1 0 01-1-1v-4a1 1 0 011-1z","M2 19h20a1 1 0 011 1v1a1 1 0 01-1 1H2a1 1 0 01-1-1v-1a1 1 0 011-1z"],
  inbox: "M22 12h-6l-2 3H10l-2-3H2M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z",
  api: ["M10 20l4-16M4 11l6 6 6-6","M4 7l6-4 6 4"],
  language: ["M5 8l6 6","M4 14s1-1 2-1 5 2 6 2 2-1 2-1","M12 2a10 10 0 100 20A10 10 0 0012 2z","M2 12h5"],
};

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" style={{ width: 13, height: 13, color: "var(--green)" }}>
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" style={{ width: 13, height: 13, color: "#ff6060" }}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

const CardIcon = ({ name }) => (
  <div className="card-icon-box">
    <Icon d={icons[name]} />
  </div>
);

/* ── DATA ── */
const coreFeatures = [
  {
    icon: "layers",
    title: "Unified Business Management",
    sub: "Central Control Hub",
    desc: "All critical business functions in one centralized system, eliminating disconnected tools.",
    points: [
      "Single dashboard for all operations",
      "CRM, ERP, HRMS, Finance integration",
      "Real-time visibility across departments",
      "Reduced operational errors",
    ],
  },
  {
    icon: "funnel",
    title: "Free Lead Management",
    sub: "Zero Cost. Full Power.",
    desc: "Capture, organize, and track leads with a full pipeline — completely free, forever.",
    points: [
      "Unlimited lead capture and storage",
      "Pipeline tracking system",
      "Follow-up automation",
      "Startup-friendly free access",
    ],
  },
  {
    icon: "users",
    title: "Advanced CRM System",
    sub: "Customer Intelligence",
    desc: "Manage the entire customer lifecycle with precision, automation, and deep insights.",
    points: [
      "Customer lifecycle tracking",
      "Deal & pipeline management",
      "Sales forecasting",
      "Communication history",
    ],
  },
  {
    icon: "briefcase",
    title: "ERP Integration",
    sub: "Operations Command",
    desc: "Centralized system for managing operations, finance, resources, and procurement.",
    points: [
      "Finance & operations control",
      "Vendor management",
      "Project tracking",
      "Procurement workflows",
    ],
  },
  {
    icon: "package",
    title: "Inventory Management",
    sub: "Smart Stock Control",
    desc: "Real-time inventory control with warehouse accuracy and automated stock alerts.",
    points: [
      "Stock tracking in real-time",
      "Warehouse control system",
      "Batch & expiry tracking",
      "Auto stock alerts",
    ],
  },
  {
    icon: "receipt",
    title: "Accounting & Billing",
    sub: "Financial Intelligence",
    desc: "Modern GST-compliant accounting system for complete financial visibility.",
    points: [
      "GST billing system",
      "Expense tracking",
      "Profit & loss reports",
      "Financial analytics",
    ],
  },
  {
    icon: "users",
    title: "HRMS System",
    sub: "Workforce Management",
    desc: "Comprehensive HR platform covering the complete employee lifecycle.",
    points: [
      "Payroll & attendance",
      "Employee lifecycle management",
      "Performance tracking",
      "Recruitment system",
    ],
  },
  {
    icon: "zap",
    title: "Automation & AI",
    sub: "Intelligent Operations",
    desc: "Automate workflows, run campaigns, and get business intelligence in real time.",
    points: [
      "Workflow automation",
      "Marketing automation",
      "Business intelligence dashboards",
      "Customer support system",
    ],
  },
];

const platformCaps = [
  { icon: "server", text: "Cloud-Based Architecture" },
  { icon: "layers", text: "Multi-Tenant SaaS System" },
  { icon: "key", text: "Role-Based Access Control" },
  { icon: "cpu", text: "API & Integration Ready" },
  { icon: "language", text: "Multi-Language & Multi-Currency" },
  { icon: "lock", text: "High-Level Security" },
];

const automationFeatures = [
  {
    icon: "workflow",
    title: "Workflow Automation",
    desc: "Automates repetitive tasks and business processes, reducing manual effort and improving operational efficiency across all departments.",
  },
  {
    icon: "barChart",
    title: "Business Intelligence & Analytics",
    desc: "Real-time dashboards and reports provide actionable insights, helping businesses make data-driven decisions and track performance.",
  },
  {
    icon: "megaphone",
    title: "Marketing & Sales Automation",
    desc: "Run campaigns, manage leads, track funnels, and automate customer engagement for better conversion rates.",
  },
  {
    icon: "headset",
    title: "Customer Support System",
    desc: "Integrated helpdesk and ticketing systems improve customer satisfaction and streamline support operations with SLA management.",
  },
];

const perfStats = [
  { num: "99.9%", label: "Platform Uptime" },
  { num: "8+", label: "Integrated Modules" },
  { num: "∞", label: "Free Lead Management" },
  { num: "4+", label: "Target Regions" },
];

const seoKeywords = [
  "business operating system",
  "SaaS ERP CRM HRMS software India",
  "cloud business management platform",
  "free CRM lead management software",
  "enterprise business automation system",
  "global SaaS platform for business",
];

export default function LandingFeatures() {
  return (
    <>
      <style>{css}</style>
      <div className="wrap">

        {/* ── HERO ── */}
        <section className="hero">
          <div className="container">
            {/* <div className="hero-badge">
              <span /> Enterprise-Grade. Startup-Friendly.
            </div> */}
            <h1 className="display">Platform <em>Features</em></h1>
            <p className="subtext" style={{ maxWidth: 640, margin: "0 auto 0" }}>
              Byposs is a complete Business Operating System designed to unify CRM, ERP, HRMS,
              Inventory, Accounting, and Automation into one intelligent cloud platform.
            </p>

            {/* Stats Row */}
            {/* <div className="stats-row">
              {perfStats.map((s, i) => (
                <div className="stat-cell" key={i}>
                  <div className="stat-num">{s.num}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div> */}
          </div>
        </section>


        {/* ── COMPLETE BUSINESS OS ── */}
        <section className="section">
          <div className="container">
            <div className="two-col">
              <div>
                <div className="label">What is Byposs</div>
                <h2 className="headline">Complete <em>Business OS</em></h2>
                <p className="subtext" style={{ marginBottom: 16 }}>
                  Built by The E2o Technologies Private Limited, Byposs is a next-generation
                  cloud-based Business Operating System designed to unify, automate, and scale
                  modern business operations across industries.
                </p>
                <p className="subtext" style={{ marginBottom: 16 }}>
                  Byposs eliminates tool fragmentation and provides a single cloud-based
                  ecosystem — connecting CRM, ERP, HRMS, inventory, accounting, and automation
                  into one intelligent platform.
                </p>
                <ul className="feat-list">
                  {[
                    { icon: "check", text: "Built for India, ready for global markets" },
                    { icon: "check", text: "Enterprise-grade performance with startup simplicity" },
                    { icon: "check", text: "Single login to run your entire business" },
                  ].map((item, i) => (
                    <li key={i}>
                      <span className="icon-wrap"><Icon d={icons.check} size={16} /></span>
                      {item.text}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="img-wrap">
                <img src="/images/business-os.png" alt="Business OS Platform" />
                <div className="img-glow" />
              </div>
            </div>
          </div>
        </section>

        <div className="divider" style={{ margin: "80px 32px 0", width: "auto" }} />


        {/* ── CORE FEATURES ── */}
        <section className="section">
          <div className="container">
            <div className="label">Core Offerings</div>
            <h2 className="headline">Core Platform <em>Features</em></h2>
            <p className="subtext" style={{ maxWidth: 560, marginBottom: 36 }}>
              Eight powerful modules covering every dimension of your business — from
              customer acquisition to employee management.
            </p>
            <div className="cards-grid cols-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px,1fr))" }}>
              {coreFeatures.map((f, i) => (
                <div className="card" key={i}>
                  <CardIcon name={f.icon} />
                  <div>
                    <div className="card-title">{f.title}</div>
                    <div className="card-sub">{f.sub}</div>
                  </div>
                  <p className="card-desc">{f.desc}</p>
                  <ul className="card-list">
                    {f.points.map((p, j) => (
                      <li key={j}><CheckIcon />{p}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="divider" style={{ margin: "80px 32px 0", width: "auto" }} />

        {/* ── AUTOMATION & INTELLIGENCE ── */}
        <section className="section">
          <div className="container">
            <div className="label">Scale & Automate</div>
            <h2 className="headline">Automation & <em>Intelligence Features</em></h2>
            <p className="subtext" style={{ maxWidth: 540, marginBottom: 36 }}>
              Drive revenue, streamline communication, and make smarter decisions with
              intelligent automation and real-time analytics.
            </p>
            <div className="cards-grid cols-2">
              {automationFeatures.map((a, i) => (
                <div className="card" key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: 20 }}>
                  <CardIcon name={a.icon} />
                  <div>
                    <div className="card-title">{a.title}</div>
                    <p className="card-desc" style={{ marginTop: 8 }}>{a.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="divider" style={{ margin: "80px 32px 0", width: "auto" }} />

        {/* ── PLATFORM CAPABILITIES ── */}
        <section className="section">
          <div className="container">
            <div className="two-col">
              <div>
                <div className="label">Infrastructure</div>
                <h2 className="headline">Advanced <em>Platform Capabilities</em></h2>
                <p className="subtext" style={{ marginBottom: 8 }}>Built for Global SaaS Standards</p>
                <p className="subtext-sm" style={{ marginBottom: 24 }}>
                  Byposs is engineered to meet global SaaS performance, security, and
                  scalability standards — ensuring businesses run with confidence anywhere in the world.
                </p>
                <div className="caps-wrap">
                  {platformCaps.map((cap, i) => (
                    <div className="cap-badge" key={i}>
                      <Icon d={icons[cap.icon]} size={15} />
                      <span>{cap.text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {[
                  {
                    icon: "shield",
                    title: "Enterprise Security",
                    desc: "Data encryption, secure authentication, and compliance with global data protection standards. Access control at every level.",
                  },
                  {
                    icon: "globe",
                    title: "Global Readiness",
                    desc: "Multi-currency, multi-language support with cloud-first international access. Built in India, ready for the world.",
                  },
                  {
                    icon: "activity",
                    title: "Performance & Scalability",
                    desc: "Supports startups to enterprise-level operations. Handles large data volumes efficiently with high uptime and reliability.",
                  },
                ].map((item, i) => (
                  <div className="card" key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: 16 }}>
                    <CardIcon name={item.icon} />
                    <div>
                      <div className="card-title">{item.title}</div>
                      <p className="card-desc" style={{ marginTop: 4 }}>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="divider" style={{ margin: "80px 32px 0", width: "auto" }} />

        {/* ── WHY BYPOSS ── */}
        <section className="section">
          <div className="container">
            <div className="label">Why Byposs Features Stand Out</div>
            <h2 className="headline">One Platform. <em>Every Feature.</em></h2>
            <p className="subtext" style={{ maxWidth: 600, marginBottom: 40 }}>
              Byposs is not just feature-rich — it is strategically designed as a Business
              Operating System. One platform replacing multiple tools.
            </p>

            <div className="pain-grid">
              <div className="pain-card pain-bad">
                <div className="pain-head">Traditional Tools</div>
                <ul className="pain-list">
                  {[
                    "Data silos across disconnected tools",
                    "High costs from multiple subscriptions",
                    "Integration challenges and breakages",
                    "Reduced team productivity",
                    "No unified analytics or reporting",
                  ].map((p, i) => (
                    <li key={i}><XIcon />{p}</li>
                  ))}
                </ul>
              </div>
              <div className="pain-card pain-good">
                <div className="pain-head">With Byposs</div>
                <ul className="pain-list">
                  {[
                    "One platform replacing multiple systems",
                    "Free lead management to start instantly",
                    "Modular pricing for cost efficiency",
                    "Scalable architecture for growth",
                    "Built for Indian compliance & global scale",
                  ].map((p, i) => (
                    <li key={i}><CheckIcon />{p}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* SEO Block */}
            <div style={{ marginTop: 48 }}>
              <div className="label" style={{ marginBottom: 12 }}>SEO Keywords</div>
              <div className="seo-row">
                {seoKeywords.map((k, i) => (
                  <span className="seo-tag" key={i}>{k}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="cta-section">
          <div className="cta-box">
            <div className="label" style={{ justifyContent: "center" }}>Start Today</div>
            <h2 className="headline" style={{ marginBottom: 16 }}>
              Start Free.<br /><em>Scale Without Limits.</em>
            </h2>
            <p className="subtext-sm" style={{ maxWidth: 480, margin: "0 auto 16px" }}>
              Capture leads for free. Automate operations. Grow with confidence.
              Byposs gives you complete control — one platform, endless possibilities.
            </p>
            <p className="subtext-sm" style={{ marginBottom: 24 }}>
              Byposs is a powerful all-in-one business management software offering CRM, ERP,
              HRMS, inventory, accounting, and automation tools in a cloud-based SaaS platform.
            </p>
            <div className="cta-tag-row">
              {["Free Forever Lead Management", "8+ Integrated Modules", "GST Compliant", "Multi-Language", "Enterprise Security", "Global SaaS Standards"].map((t, i) => (
                <span className="cta-tag" key={i}>{t}</span>
              ))}
            </div>
          </div>
        </section>

      </div>
    </>
  );
}