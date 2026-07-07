import React, { useEffect, useState, useLayoutEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Divider, message, Modal, Spin } from "antd";
import { Helmet } from "react-helmet-async";
import {
  ApartmentOutlined,
  AppstoreOutlined,
  ArrowUpOutlined,
  CheckOutlined,
  DeleteOutlined,
  DatabaseOutlined,
  DollarOutlined,
  FileTextOutlined,
  GlobalOutlined,
  InboxOutlined,
  MinusOutlined,
  PlusOutlined,
  ProjectOutlined,
  RiseOutlined,
  SwapOutlined,
  TeamOutlined,
  ToolOutlined,
  UserOutlined,
  LogoutOutlined,
  ThunderboltOutlined,
  SafetyCertificateOutlined,
  ReloadOutlined,
  AimOutlined,
  CloudUploadOutlined,
  ImportOutlined,
  BarChartOutlined,
  LockOutlined,
  CustomerServiceOutlined,
  CalculatorOutlined,
  StarOutlined,
  HeartOutlined,
} from "@ant-design/icons";
import instance from "../../../Axios";
import IndustryCreate from "../../../pages/IndustryCreate";
import { invalidateResourceCache } from "../../../utils/Useresourcelimits";

const USER_BASE = 1;
const STORAGE_BASE = 1;
const STORAGE_STEP = 1;

const FEATURE_META = {
  CRM: {
    icon: <UserOutlined />,
    desc: "Manage leads, contacts and customer pipeline",
  },
  SALES: { icon: <RiseOutlined />, desc: "Pipeline and deals" },
  PROJECTS: { icon: <ProjectOutlined />, desc: "Tasks and timelines" },
  HRMS: {
    icon: <TeamOutlined />,
    desc: "Manage employees, payroll and attendance",
  },
  DOS: { icon: <FileTextOutlined />, desc: "Docs and office" },
  INVENTORY: {
    icon: <InboxOutlined />,
    desc: "Track stock, manage warehouses and orders",
  },
  ERP: { icon: <ApartmentOutlined />, desc: "Finance and ops" },
};

const SUBSUMES = {
  CRM: ["Lead"],
};

const fmt = (n) =>
  Math.round(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

// CHANGE TO — apply offer percent discount
const calcModulePrice = (module, billing) => {
  if (billing === "yearly") {
    const base = module.yearlyPrice ?? 0;
    const offer = module.yearlyOffer ?? 0;
    return offer > 0 ? parseFloat((base * (1 - offer / 100)).toFixed(2)) : base;
  } else {
    const base = module.monthlyPrice ?? 0;
    const offer = module.monthlyOffer ?? 0;
    return offer > 0 ? parseFloat((base * (1 - offer / 100)).toFixed(2)) : base;
  }
};

/**
 * Returns the highest PerEmployeeAmount / PerStorageAmount among currently
 * selected (or owned) modules. Falls back to 0 when nothing is selected
 * (prevents charging for add-ons when there's no active plan at all).
 */
const getEffectiveRates = (selected, modules, ownedActiveIds = []) => {
  const combinedIds = new Set([...selected, ...ownedActiveIds]);
  const active = modules.filter((m) => combinedIds.has(m.id));
  return {
    perEmployeeRate: active.reduce(
      (max, m) => Math.max(max, m.perEmployeeAmount ?? 0),
      0,
    ),
    perStorageRate: active.reduce(
      (max, m) => Math.max(max, m.perStorageAmount ?? 0),
      0,
    ),
  };
};

const calcCosts = (
  selected,
  modules,
  billing,
  users,
  storage,
  freeUnits = 1,
  ownedActiveIds = [],
) => {
  const { perEmployeeRate, perStorageRate } = getEffectiveRates(
    selected,
    modules,
    ownedActiveIds,
  );

  const extraUsers = Math.max(0, users - freeUnits);
  const userCost =
    billing === "yearly"
      ? Math.round(extraUsers * perEmployeeRate * 12 * 0.8)
      : extraUsers * perEmployeeRate;

  const extraStorage = Math.max(0, storage - freeUnits);
  const storageCost = Math.round(
    (extraStorage / STORAGE_STEP) * perStorageRate,
  );

  const modulesTotal = modules
    .filter((module) => selected.has(module.id))
    .reduce((sum, module) => {
      const base = calcModulePrice(module, billing);
      const gstAmt = parseFloat(
        ((base * (module.gstPercent ?? 0)) / 100).toFixed(2),
      );
      return sum + base + gstAmt;
    }, 0);

  return {
    extraUsers,
    userCost,
    extraStorage,
    storageCost,
    total: modulesTotal + userCost + storageCost,
    perEmployeeRate,
    perStorageRate,
  };
};

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return isMobile;
};

const GradIcon = ({ icon }) => (
  <span className="landing-pricing-grad-icon">{icon}</span>
);

const isUserLoggedIn = () =>
  !!(localStorage.getItem("token") || localStorage.getItem("user"));

function PricingContent({
  costs,
  billing,
  selectedModules,
  users,
  storage,
  modules,
  selected,
  toggleModule,
  setUsers,
  setStorage,
  freeBaseline,
  ownedActiveIds,
}) {
  const [calcBilling, setCalcBilling] = React.useState(billing);

  React.useEffect(() => {
    setCalcBilling(billing);
  }, [billing]);

  const period = calcBilling === "yearly" ? "/yr" : "/mo";

  const gradText = {
    background: "linear-gradient(90deg,#8c52ff,#38b6ff,#5ce1e6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  };

  /* ── SOFTENED CARD SHELL (flat white, single soft shadow) ── */
  const card = {
    background: "#ffffff",
    border: "1px solid rgba(120,80,230,0.12)",
    borderRadius: 20,
    boxShadow: "0 8px 24px rgba(20,40,80,0.06)",
  };

  const t = {
    primary: "#1e0f5c",
    muted: "rgba(50,20,140,0.65)",
    price: "#1457a8",
    purple: "#3b1fa8",
    accent: "rgba(120,80,230,0.28)",
    accentSoft: "rgba(120,80,230,0.10)",
    accentLine: "rgba(120,80,230,0.18)",
    bad: "rgba(180,30,30,0.65)",
    good: "#0f6e56",
  };

  const competitors = [
    {
      name: "Zoho",
      challenges: [
        "Requires multiple apps — CRM, Books, Inventory, HR",
        "Pricing varies per app and per user",
        "Integration setup required between modules",
        "Total cost increases significantly over time",
      ],
      advantages: [
        "Single platform for all business operations",
        "Unified data across all modules",
        "Simple ₹199 + ₹199 pricing model",
        "No integration complexity",
      ],
    },
    {
      name: "Odoo",
      challenges: [
        "Paid modules increase cost quickly",
        "Requires technical setup and customization",
        "Hosting and maintenance complexity",
        "Steep learning curve for non-technical teams",
      ],
      advantages: [
        "Ready-to-use SaaS platform",
        "No technical setup required",
        "Transparent and affordable pricing",
        "Faster onboarding and deployment",
      ],
    },
    {
      name: "Tally Solutions",
      challenges: [
        "Focused mainly on accounting",
        "Not designed for CRM, HRMS, or operations",
        "Desktop-centric approach",
        "Limited automation capabilities",
      ],
      advantages: [
        "Complete business management ecosystem",
        "Fully cloud-based and accessible anywhere",
        "Covers CRM, ERP, HRMS, Inventory, and more",
        "Automation-first platform",
      ],
    },
    {
      name: "SAP ERP",
      challenges: [
        "Extremely high implementation cost",
        "Long deployment cycles",
        "Requires dedicated IT teams",
        "Complex user interface",
      ],
      advantages: [
        "Affordable for all business sizes",
        "Quick deployment within minutes",
        "Simple and user-friendly interface",
        "No dependency on large IT teams",
      ],
    },
  ];

  const diffCards = [
    {
      icon: <AppstoreOutlined />,
      title: "Modular, not bundled",
      desc: "Activate only the modules your business actually uses. No paying for features collecting dust.",
    },
    {
      icon: <ArrowUpOutlined />,
      title: "Scales with your growth",
      desc: "Start with 5 users and 1 module. Scale to 500+ — pricing grows linearly, never penalises you.",
    },
    {
      icon: <AimOutlined />,
      title: "No hidden charges",
      desc: "What you configure is what you pay. No onboarding fees, no support add-ons, no lock-in.",
    },
    {
      icon: <ThunderboltOutlined />,
      title: "Zero upfront investment",
      desc: "No implementation cost or infrastructure spend. Your first invoice is your first month.",
    },
    {
      icon: <GlobalOutlined />,
      title: "India-ready, globally priced",
      desc: "GST-compliant billing, multi-currency support — consistent ₹ and $ pricing worldwide.",
    },
    {
      icon: <ReloadOutlined />,
      title: "Cancel anytime",
      desc: "No long-term contracts. Yearly billing saves 20%, but monthly is always available.",
    },
  ];

  /* ── PRODUCT-PREVIEW MOCKUP CARDS (visual-only, theme-matched) ──
     Inspired by reference screenshots (data import / invoicing /
     analytics-style preview tiles). Uses only existing palette
     tokens (t.*, gradText) and the Georgia serif already applied to
     headings elsewhere on this page, so it blends with the rest of
     the site. Purely decorative — no state, no logic. */
  const previewCards = [
    {
      icon: <ImportOutlined />,
      title: "Bring your data with you",
      desc: "Import contacts, leads and records in one click — drop in a CSV, no setup wizards to click through.",
      mockup: (
        <>
          <div
            style={{
              display: "flex",
              gap: 6,
              marginBottom: 8,
            }}
          >
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 10,
                  borderRadius: 4,
                  background:
                    i === 3
                      ? "linear-gradient(90deg,#8c52ff,#38b6ff)"
                      : "rgba(120,80,230,0.14)",
                }}
              />
            ))}
          </div>
          {[0, 1, 2].map((row) => (
            <div key={row} style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              {[0, 1, 2, 3].map((col) => (
                <div
                  key={col}
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: 4,
                    background:
                      row === 0 && col === 2
                        ? "linear-gradient(90deg,#8c52ff,#38b6ff)"
                        : "rgba(120,80,230,0.10)",
                  }}
                />
              ))}
            </div>
          ))}
          <span
            style={{
              position: "absolute",
              right: 14,
              top: 14,
              fontSize: 10,
              fontWeight: 800,
              color: "#fff",
              background: "linear-gradient(135deg,#8c52ff,#38b6ff)",
              padding: "4px 10px",
              borderRadius: 8,
              boxShadow: "0 4px 12px rgba(140,82,255,0.35)",
            }}
          >
            Import
          </span>
        </>
      ),
    },
    {
      icon: <CalculatorOutlined />,
      title: "Get started in minutes",
      desc: "Pick a module, hit activate — no templates to configure, no implementation team required.",
      mockup: (
        <>
          <div
            style={{
              position: "absolute",
              top: 12,
              right: 12,
              width: 30,
              height: 30,
              borderRadius: "50%",
              background: "linear-gradient(135deg,#8c52ff,#38b6ff)",
              color: "#fff",
              fontSize: 9,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              lineHeight: 1.1,
              boxShadow: "0 4px 12px rgba(140,82,255,0.35)",
            }}
          >
            2 min
          </div>
          <div
            style={{
              textAlign: "center",
              fontSize: 26,
              fontWeight: 900,
              color: t.purple,
              marginTop: 18,
              marginBottom: 6,
            }}
          >
            ₹199
          </div>
          <div
            style={{
              height: 6,
              borderRadius: 999,
              background: "rgba(120,80,230,0.12)",
              overflow: "hidden",
              marginBottom: 4,
            }}
          >
            <div
              style={{
                width: "62%",
                height: "100%",
                background: "linear-gradient(90deg,#8c52ff,#38b6ff,#5ce1e6)",
              }}
            />
          </div>
        </>
      ),
    },
    {
      icon: <BarChartOutlined />,
      title: "Watch your cockpit come alive",
      desc: "Every invoice, payment and lead you log instantly shapes your dashboard — clarity from day one.",
      mockup: (
        <>
          <svg
            viewBox="0 0 160 56"
            width="100%"
            height="56"
            style={{ display: "block" }}
          >
            <polyline
              points="4,44 28,30 52,36 76,18 100,24 124,8 156,12"
              fill="none"
              stroke="url(#lpGrad)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <defs>
              <linearGradient id="lpGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#8c52ff" />
                <stop offset="50%" stopColor="#38b6ff" />
                <stop offset="100%" stopColor="#5ce1e6" />
              </linearGradient>
            </defs>
          </svg>
          <span
            style={{
              position: "absolute",
              right: 14,
              bottom: 14,
              fontSize: 9,
              fontWeight: 800,
              color: "#fff",
              background: "linear-gradient(135deg,#8c52ff,#38b6ff)",
              padding: "4px 10px",
              borderRadius: 8,
              boxShadow: "0 4px 12px rgba(140,82,255,0.35)",
            }}
          >
            ₹95K ↑48%
          </span>
        </>
      ),
    },
  ];

  /* ── FAQ-STYLE TRUST CARDS (visual-only) ──
     Inspired by reference "What's the ROI / How secure / Support"
     tile layout — adapted to Byposs copy & palette. */
  const trustCards = [
    {
      icon: <StarOutlined />,
      title: "What's the ROI?",
      desc: "Most teams report meaningful time savings within the first billing cycle — pay only for what you switch on.",
    },
    {
      icon: <LockOutlined />,
      title: "How secure is Byposs?",
      desc: "Security is foundational, not an add-on. Encrypted data, GST-compliant billing and regular reviews — by design.",
    },
    {
      icon: <CustomerServiceOutlined />,
      title: "What's support like?",
      desc: "Real help when you need it — onboarding guidance and responsive support, not a ticket queue.",
    },
  ];

  const StepBtn = ({ onClick, children, disabled }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        width: 32,
        height: 32,
        borderRadius: 10,
        border: "1.5px solid rgba(109,40,217,0.35)",
        background: "rgba(196,148,255,0.22)",
        color: t.purple,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 14,
        flexShrink: 0,
        transition: "all 0.18s",
        padding: 0,
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        e.currentTarget.style.background = "rgba(196,148,255,0.40)";
        e.currentTarget.style.borderColor = "rgba(109,40,217,0.60)";
        e.currentTarget.style.transform = "translateY(-1px)";
        e.currentTarget.style.boxShadow = "0 4px 12px rgba(109,40,217,0.20)";
      }}
      onMouseLeave={(e) => {
        if (disabled) return;
        e.currentTarget.style.background = "rgba(196,148,255,0.22)";
        e.currentTarget.style.borderColor = "rgba(109,40,217,0.35)";
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      {children}
    </button>
  );

  const usdRate = 0.0125;

  const calcModulePriceLocal = (module) => {
    if (calcBilling === "yearly") {
      const base = module.yearlyPrice ?? 0;
      const offer = module.yearlyOffer ?? 0;
      return offer > 0
        ? parseFloat((base * (1 - offer / 100)).toFixed(2))
        : base;
    } else {
      const base = module.monthlyPrice ?? 0;
      const offer = module.monthlyOffer ?? 0;
      return offer > 0
        ? parseFloat((base * (1 - offer / 100)).toFixed(2))
        : base;
    }
  };

  const LEAD_CODE = "Lead";
  const CRM_CODE = "CRM";

  const handleCalcToggle = (moduleId) => {
    const clicked = modules.find((m) => m.id === moduleId);
    if (!clicked) return;

    const isCurrentlySelected = selected.has(moduleId);

    if (isCurrentlySelected) {
      toggleModule(moduleId);
      return;
    }

    if (clicked.code === LEAD_CODE || clicked.code === CRM_CODE) {
      const rivalCode = clicked.code === LEAD_CODE ? CRM_CODE : LEAD_CODE;
      const rival = modules.find((m) => m.code === rivalCode);
      if (rival && selected.has(rival.id)) {
        toggleModule(rival.id);
      }
    }

    toggleModule(moduleId);
  };

  const calcModuleLines = modules.map((module) => {
    const isSelected = selected.has(module.id);
    const base = isSelected ? calcModulePriceLocal(module) : 0;
    const gstAmt = isSelected
      ? parseFloat(((base * (module.gstPercent ?? 0)) / 100).toFixed(2))
      : 0;
    return { ...module, isSelected, base, gstAmt };
  });

  const effectiveFreeUnits = freeBaseline ?? 0;

  // Use the highest rate among selected features (mirrors calcCosts logic)
  const { perEmployeeRate, perStorageRate } = getEffectiveRates(
    selected,
    modules,
    ownedActiveIds,
  );

  const extraUsers = Math.max(0, users - effectiveFreeUnits);
  const userCostLocal =
    calcBilling === "yearly"
      ? Math.round(extraUsers * perEmployeeRate * 12 * 0.8)
      : extraUsers * perEmployeeRate;

  const extraStorage = Math.max(0, storage - effectiveFreeUnits);
  const storageCostLocal = Math.round(
    (extraStorage / STORAGE_STEP) * perStorageRate,
  );

  const calcModulesTotal = calcModuleLines.reduce((s, m) => s + m.base, 0);
  const calcGstTotal = calcModuleLines.reduce((s, m) => s + m.gstAmt, 0);
  const calcGrandTotal =
    calcModulesTotal + calcGstTotal + userCostLocal + storageCostLocal;

  const calcRow = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 0",
    borderBottom: `1px solid ${t.accentLine}`,
    flexWrap: "wrap",
    gap: 6,
  };

  const IconBox = ({ icon, size = 52 }) => (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size <= 44 ? 12 : 14,
        background:
          "linear-gradient(135deg, rgba(196,148,255,0.38), rgba(96,210,255,0.26))",
        border: "1.5px solid rgba(109,40,217,0.28)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <span style={{ color: t.purple, fontSize: size * 0.38, display: "flex" }}>
        {icon}
      </span>
    </div>
  );

  /* ── BLOB-STYLE ICON (soft radial gradient circle, no hard border) ── */
  const BlobIcon = ({ icon, size = 46 }) => (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background:
          "radial-gradient(circle at 35% 30%, rgb(140 82 255 / 85%), rgb(56 182 255 / 64%) 65%, transparent)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <span style={{ color: "#fff", fontSize: size * 0.4, display: "flex" }}>
        {icon}
      </span>
    </div>
  );

  /* ── CHECKLIST MARKER (square swatch, replaces ✕ / ✦ glyphs) ── */
  const CheckMark = ({ good }) => (
    <span
      style={{
        width: 16,
        height: 16,
        borderRadius: 4,
        flexShrink: 0,
        marginTop: 3,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 9,
        background: good ? "rgba(15,110,86,0.14)" : "rgba(180,30,30,0.08)",
        border: good
          ? "1px solid rgba(15,110,86,0.35)"
          : "1px solid rgba(180,30,30,0.18)",
        color: good ? t.good : t.bad,
      }}
    >
      {good ? <CheckOutlined style={{ fontSize: 9 }} /> : "✕"}
    </span>
  );

  const hoverCard = { transition: "all 0.2s ease", cursor: "default" };

  const Eyebrow = ({ children }) => (
    <div className="bp-eyebrow" style={{ justifyContent: "center" }}>
      {children}
    </div>
  );

  const SectionTitle = ({ children }) => (
    <h2 className="bp-title" style={{ textAlign: "center", marginBottom: 10 }}>
      {children}
    </h2>
  );

  const SectionSub = ({ children }) => (
    <p
      className="bp-sub"
      style={{
        margin: "0 auto",
        textAlign: "center",
        fontSize: 15,
        lineHeight: 1.8,
        maxWidth: 560,
      }}
    >
      {children}
    </p>
  );

  return (
    <>
      <Helmet>
        <title>Byposs Pricing – Simple, Modular, Pay-As-You-Grow</title>
        <meta
          name="description"
          content="Transparent Byposs pricing — pay only for the modules, users, and storage you need. No hidden fees."
        />
        <link rel="canonical" href="https://www.byposs.com/pricing" />
      </Helmet>
      <section className="bp-section">
        <div className="bp-container">
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <Eyebrow>How pricing works</Eyebrow>
            <SectionTitle>
              Simple. <span>Transparent.</span> Scalable.
            </SectionTitle>
            <SectionSub>
              Two numbers. That's all it takes. Pay only for the users and
              modules you actually use — nothing more, ever.
            </SectionSub>
          </div>

          {/* Two price pillars */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 20,
              maxWidth: 680,
              margin: "0 auto 28px",
            }}
          >
            {[
              {
                icon: <UserOutlined />,
                label: "Per User",
                inr: "₹199",
                usd: "$2.49",
                sub: "per user · per month",
                note: "First user free. Add or remove anytime.",
              },
              {
                icon: <AppstoreOutlined />,
                label: "Per Feature",
                inr: "₹199",
                usd: "$2.49",
                sub: "per feature · per month",
                note: "Enable only what your business needs.",
              },
            ].map((c, i) => (
              <div
                key={i}
                style={{
                  ...card,
                  padding: "26px 24px",
                  textAlign: "left",
                  ...hoverCard,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow =
                    "0 14px 32px rgba(20,40,80,0.10)";
                  e.currentTarget.style.borderColor = "rgba(109,40,217,0.30)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 8px 24px rgba(20,40,80,0.06)";
                  e.currentTarget.style.borderColor = "rgba(120,80,230,0.12)";
                }}
              >
                <div style={{ display: "flex", justifyContent: "center" }}>
                  <IconBox icon={c.icon} size={64} />
                </div>
                <div style={{ marginTop: 16 }} />
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    letterSpacing: "0.13em",
                    textTransform: "uppercase",
                    color: "rgb(120 80 230)",
                    marginBottom: 8,
                    justifyContent: "center",
                    display: "flex",
                  }}
                >
                  {c.label}
                </div>
                <div
                  style={{
                    fontSize: 38,
                    fontWeight: 900,
                    color: t.purple,
                    lineHeight: 1,
                    marginBottom: 5,
                    justifyContent: "center",
                    display: "flex",
                  }}
                >
                  {c.inr}
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: t.muted,
                    marginBottom: 16,
                    lineHeight: 1.5,
                    justifyContent: "center",
                    display: "flex",
                  }}
                >
                  {c.usd} · {c.sub}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    color: t.muted,
                    lineHeight: 1.6,
                    paddingTop: 12,
                    borderTop: `1px solid ${t.accentLine}`,
                    justifyContent: "center",
                    display: "flex",
                  }}
                >
                  {c.note}
                </div>
              </div>
            ))}
          </div>

          {/* Check the Calculator */}
          <div style={{ ...card, padding: "24px 32px", borderRadius: 24 }}>
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 18,
                paddingBottom: 14,
                borderBottom: `1px solid ${t.accentLine}`,
              }}
            >
              <IconBox icon={<DollarOutlined />} size={58} />
              <div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    color: t.primary,
                    marginBottom: 2,
                    letterSpacing: "-0.01em",
                    fontFamily: "Georgia, 'Times New Roman', serif",
                  }}
                >
                  Check the Calculation
                </div>
                <div style={{ fontSize: 12, color: t.muted, lineHeight: 1.5 }}>
                  Toggle modules and adjust users &amp; storage to see your
                  exact total.
                </div>
              </div>

              {/* Local Monthly / Yearly toggle */}
              <div
                style={{
                  marginLeft: "auto",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color:
                      calcBilling === "monthly"
                        ? t.purple
                        : "rgba(50,20,140,0.40)",
                    transition: "color 0.2s",
                  }}
                >
                  Monthly
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCalcBilling((p) =>
                      p === "monthly" ? "yearly" : "monthly",
                    )
                  }
                  style={{
                    width: 44,
                    height: 22,
                    border: "1.5px solid rgba(120,80,230,0.35)",
                    borderRadius: 999,
                    background:
                      calcBilling === "yearly"
                        ? "linear-gradient(90deg, #8c52ff, #38b6ff)"
                        : "rgba(196,148,255,0.22)",
                    cursor: "pointer",
                    padding: 2,
                    transition: "all 0.22s ease",
                    flexShrink: 0,
                    position: "relative",
                  }}
                  aria-label="Toggle calculator billing"
                >
                  <span
                    style={{
                      display: "block",
                      width: 15,
                      height: 15,
                      borderRadius: "50%",
                      background: calcBilling === "yearly" ? "#fff" : t.purple,
                      boxShadow: "0 2px 6px rgba(59,31,168,0.35)",
                      transform:
                        calcBilling === "yearly"
                          ? "translateX(22px)"
                          : "translateX(0)",
                      transition: "transform 0.22s ease, background 0.22s",
                    }}
                  />
                </button>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color:
                      calcBilling === "yearly"
                        ? t.purple
                        : "rgba(50,20,140,0.40)",
                    transition: "color 0.2s",
                  }}
                >
                  Yearly
                </span>
                {calcBilling === "yearly" && (
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 900,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      padding: "2px 7px",
                      borderRadius: 999,
                      background: "rgba(59,31,168,0.10)",
                      border: "1px solid rgba(59,31,168,0.22)",
                      color: t.purple,
                      whiteSpace: "nowrap",
                    }}
                  >
                    Save{" "}
                    {modules.length > 0
                      ? Math.max(...modules.map((m) => m.yearlyOffer ?? 0))
                      : 20}
                    %
                  </span>
                )}
              </div>
            </div>

            {/* Users row */}
            <div style={calcRow}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    flexShrink: 0,
                  }}
                >
                  <StepBtn
                    disabled={effectiveFreeUnits === 0}
                    onClick={() =>
                      setUsers((v) => Math.max(effectiveFreeUnits, v - 1))
                    }
                  >
                    <MinusOutlined />
                  </StepBtn>
                  <span
                    style={{
                      minWidth: 26,
                      textAlign: "center",
                      fontSize: 14,
                      fontWeight: 800,
                      color: t.primary,
                    }}
                  >
                    {users}
                  </span>
                  <StepBtn
                    disabled={effectiveFreeUnits === 0}
                    onClick={() => setUsers((v) => Math.min(500, v + 1))}
                  >
                    <PlusOutlined />
                  </StepBtn>
                </div>
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: t.primary,
                    fontFamily: "Georgia, 'Times New Roman', serif",
                  }}
                >
                  Users
                </span>
                <span
                  style={{
                    fontSize: 14,
                    color: t.muted,
                    fontFamily: "monospace",
                  }}
                >
                  {extraUsers === 0
                    ? `${effectiveFreeUnits} user${effectiveFreeUnits === 1 ? "" : "s"} free, billed: ₹0`
                    : `${extraUsers} extra × ₹${perEmployeeRate} = ₹${Math.round(userCostLocal).toLocaleString("en-IN")}`}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: t.price }}>
                  ₹{Math.round(userCostLocal).toLocaleString("en-IN")}
                </span>
                <span
                  style={{
                    fontSize: 14,
                    color: t.muted,
                    minWidth: 48,
                    textAlign: "right",
                  }}
                >
                  ${(userCostLocal * usdRate).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Module rows */}
            {calcModuleLines.map((m) => {
              const isLeadOrCrm = m.code === LEAD_CODE || m.code === CRM_CODE;
              const isFree =
                (m.monthlyPrice ?? 0) === 0 && (m.yearlyPrice ?? 0) === 0;

              return (
                <div key={m.id} style={calcRow}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={m.isSelected}
                      onChange={() => handleCalcToggle(m.id)}
                      style={{
                        width: 18.5,
                        height: 18.5,
                        accentColor: t.purple,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 16,
                        fontWeight: 600,
                        fontFamily: "Georgia, 'Times New Roman', serif",
                        color: t.primary,
                      }}
                    >
                      {m.name}
                    </span>
                    <span
                      style={{
                        fontSize: 14,
                        color: t.muted,
                        fontFamily: "monospace",
                      }}
                    >
                      {isFree
                        ? "Free"
                        : `1 × ₹${Math.round(calcModulePriceLocal(m)).toLocaleString("en-IN")} = ₹${Math.round(m.base).toLocaleString("en-IN")}`}
                    </span>

                    {/* {isFree && (
                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 900,
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: "rgba(15,110,86,0.10)",
                          border: "1px solid rgba(15,110,86,0.28)",
                          color: t.good,
                          whiteSpace: "nowrap",
                        }}
                      >
                        Free
                      </span>
                    )} */}

                    {isLeadOrCrm && (
                      <span
                        style={{
                          fontSize: 14,
                          color: "rgba(120,80,230,0.55)",
                          fontStyle: "italic",
                        }}
                      >
                        {m.code === CRM_CODE
                          ? "(includes Lead)"
                          : "(or use CRM for more)"}
                      </span>
                    )}
                  </label>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 14 }}
                  >
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 800,
                        color: isFree ? t.good : t.price,
                      }}
                    >
                      {isFree
                        ? "Free"
                        : `₹${Math.round(m.base).toLocaleString("en-IN")}`}
                    </span>
                    <span
                      style={{
                        fontSize: 14,
                        color: t.muted,
                        minWidth: 48,
                        textAlign: "right",
                      }}
                    >
                      {isFree ? "—" : `$${(m.base * usdRate).toFixed(2)}`}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Storage row */}
            <div style={calcRow}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexShrink: 0,
                  }}
                >
                  <StepBtn
                    disabled={effectiveFreeUnits === 0}
                    onClick={() =>
                      setStorage((v) => Math.max(effectiveFreeUnits, v - 1))
                    }
                  >
                    <MinusOutlined />
                  </StepBtn>
                  <span
                    style={{
                      minWidth: 54,
                      textAlign: "center",
                      fontSize: 14,
                      fontWeight: 800,
                      color: t.primary,
                    }}
                  >
                    {storage} GB
                  </span>
                  <StepBtn
                    disabled={effectiveFreeUnits === 0}
                    onClick={() => setStorage((v) => Math.min(500, v + 1))}
                  >
                    <PlusOutlined />
                  </StepBtn>
                </div>
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: t.primary,
                    fontFamily: "Georgia, 'Times New Roman', serif",
                  }}
                >
                  Storage
                </span>
                <span
                  style={{
                    fontSize: 14,
                    color: t.muted,
                    fontFamily: "monospace",
                  }}
                >
                  {extraStorage === 0
                    ? `${effectiveFreeUnits} GB free, billed: ₹0`
                    : `${extraStorage} extra GB × ₹${perStorageRate} = ₹${Math.round(storageCostLocal).toLocaleString("en-IN")}`}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: t.price }}>
                  ₹{Math.round(storageCostLocal).toLocaleString("en-IN")}
                </span>
                <span
                  style={{
                    fontSize: 14,
                    color: t.muted,
                    minWidth: 48,
                    textAlign: "right",
                  }}
                >
                  ${(storageCostLocal * usdRate).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Grand total */}
            <div
              style={{
                marginTop: 16,
                padding: "16px 20px",
                borderRadius: 14,
                background: "rgba(120,80,230,0.05)",
                border: `1px solid ${t.accentLine}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: t.primary,
                    marginBottom: 3,
                    letterSpacing: "-0.01em",
                    fontFamily: "Georgia, 'Times New Roman', serif",
                  }}
                >
                  {calcBilling === "yearly" ? "Yearly" : "Monthly"} total
                </div>
                <div style={{ fontSize: 12, color: t.muted }}>
                  Changes here also update the plan summary above
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    ...gradText,
                    fontSize: 32,
                    fontWeight: 900,
                    lineHeight: 1,
                  }}
                >
                  ₹{Math.round(calcGrandTotal).toLocaleString("en-IN")}{" "}
                  <span
                    style={{
                      fontSize: 16,
                      WebkitTextFillColor: t.muted,
                      color: t.muted,
                    }}
                  >
                    {period}
                  </span>
                </div>
                <div style={{ fontSize: 14, color: t.muted, marginTop: 4 }}>
                  ${(calcGrandTotal * usdRate).toFixed(2)} /{" "}
                  {calcBilling === "yearly" ? "year" : "month"}
                </div>
              </div>
            </div>
          </div>

          {/* Business stages */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 16,
              marginTop: 36,
            }}
          >
            {[
              {
                label: "Startups",
                icon: <RiseOutlined />,
                desc: "Begin with minimal cost. Activate one module, grow into the platform at your own pace.",
              },
              {
                label: "Growing companies",
                icon: <TeamOutlined />,
                desc: "Expand module by module. Pricing scales linearly — no surprise jumps as headcount grows.",
              },
              {
                label: "Enterprises",
                icon: <ApartmentOutlined />,
                desc: "Build a complete digital ecosystem. One login, one platform, zero integration overhead.",
              },
            ].map((s, i) => (
              <div
                key={i}
                style={{ ...card, padding: "22px 20px", ...hoverCard }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-3px)";
                  e.currentTarget.style.boxShadow =
                    "0 14px 32px rgba(20,40,80,0.10)";
                  e.currentTarget.style.borderColor = "rgba(109,40,217,0.30)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 8px 24px rgba(20,40,80,0.06)";
                  e.currentTarget.style.borderColor = "rgba(120,80,230,0.12)";
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <IconBox icon={s.icon} size={44} />
                  <div
                    style={{
                      fontFamily: "Georgia, 'Times New Roman', serif",
                      fontSize: 15,
                      fontWeight: 700,
                      color: t.primary,
                      letterSpacing: "-0.01em",
                    }}
                  >
                    {s.label}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: t.muted,
                    lineHeight: 1.8,
                    fontWeight: 400,
                  }}
                >
                  {s.desc}
                </div>
              </div>
            ))}
          </div>

          {/* ── Product preview strip (visual-only, matches reference screenshots) ── */}
          <div style={{ marginTop: 52 }}>
            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <Eyebrow>See it in action</Eyebrow>
              <h3
                style={{
                  fontFamily: "Georgia, 'Times New Roman', serif",
                  fontWeight: 700,
                  letterSpacing: "-0.01em",
                  fontSize: "clamp(26px, 8vw, 66px)",
                  marginBottom: 8,
                }}
              >
                From <span style={gradText}>setup to insight</span> in minutes
              </h3>
              <p
                style={{
                  margin: "0 auto",
                  maxWidth: 520,
                  fontSize: 13.5,
                  color: t.muted,
                  lineHeight: 1.8,
                }}
              >
                A quick look at what your team experiences once a module goes
                live.
              </p>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3,1fr)",
                gap: 18,
                height: 280,
              }}
            >
              {previewCards.map((p, i) => (
                <div
                  key={i}
                  style={{ ...card, padding: 22, ...hoverCard }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-3px)";
                    e.currentTarget.style.boxShadow =
                      "0 14px 32px rgba(20,40,80,0.10)";
                    e.currentTarget.style.borderColor = "rgba(109,40,217,0.30)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow =
                      "0 8px 24px rgba(20,40,80,0.06)";
                    e.currentTarget.style.borderColor = "rgba(120,80,230,0.12)";
                  }}
                >
                  <div
                    style={{
                      position: "relative",
                      borderRadius: 14,
                      padding: 16,
                      minHeight: 126,
                      marginBottom: 16,
                      background:
                        "linear-gradient(135deg, rgba(196,148,255,0.16), rgba(96,210,255,0.12))",
                      border: "1px solid rgba(120,80,230,0.16)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                    }}
                  >
                    {p.mockup}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <BlobIcon icon={p.icon} size={42} />
                    <div
                      style={{
                        fontFamily: "Georgia, 'Times New Roman', serif",
                        fontSize: 14.5,
                        fontWeight: 700,
                        color: t.primary,
                      }}
                    >
                      {p.title}
                    </div>
                  </div>
                  <div
                    style={{ fontSize: 12.5, color: t.muted, lineHeight: 1.7 }}
                  >
                    {p.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Trust / FAQ strip (visual-only, matches reference card layout) ── */}
          <div
            style={{
              marginTop: 18,
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 18,
            }}
          >
            {trustCards.map((f, i) => (
              <div
                key={i}
                style={{ ...card, padding: "22px 20px", ...hoverCard }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-3px)";
                  e.currentTarget.style.boxShadow =
                    "0 14px 32px rgba(20,40,80,0.10)";
                  e.currentTarget.style.borderColor = "rgba(109,40,217,0.30)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 8px 24px rgba(20,40,80,0.06)";
                  e.currentTarget.style.borderColor = "rgba(120,80,230,0.12)";
                }}
              >
                <IconBox icon={f.icon} size={40} />
                <div
                  style={{
                    fontFamily: "Georgia, 'Times New Roman', serif",
                    fontSize: 14.5,
                    fontWeight: 700,
                    color: t.primary,
                    marginTop: 14,
                    marginBottom: 6,
                  }}
                >
                  {f.title}
                </div>
                <div
                  style={{ fontSize: 12.5, color: t.muted, lineHeight: 1.75 }}
                >
                  {f.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2 — Competitor Comparison */}
      <section className="bp-section">
        <div className="bp-container">
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <Eyebrow>Competitor comparison</Eyebrow>
            <SectionTitle>
              Byposs <span>vs The Rest</span>
            </SectionTitle>
            <SectionSub>
              More capability. Less complexity. A fraction of the cost.
            </SectionSub>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2,1fr)",
              gap: 20,
            }}
          >
            {competitors.map((c, i) => (
              <div
                key={i}
                style={{ ...card, padding: "28px 28px", ...hoverCard }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow =
                    "0 14px 32px rgba(20,40,80,0.10)";
                  e.currentTarget.style.borderColor = "rgba(109,40,217,0.30)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 8px 24px rgba(20,40,80,0.06)";
                  e.currentTarget.style.borderColor = "rgba(120,80,230,0.12)";
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 20,
                    paddingBottom: 16,
                    borderBottom: `1px solid ${t.accentLine}`,
                  }}
                >
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 900,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      padding: "3px 10px",
                      borderRadius: 100,
                      background: t.accentSoft,
                      border: `1px solid ${t.accentLine}`,
                      color: t.muted,
                    }}
                  >
                    vs
                  </span>
                  <span
                    style={{
                      fontSize: 18,
                      fontWeight: 900,
                      color: t.primary,
                      letterSpacing: "-0.02em",
                      fontFamily: "Georgia, 'Times New Roman', serif",
                    }}
                  >
                    {c.name}
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 20,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 1200,
                        letterSpacing: "0.11em",
                        textTransform: "uppercase",
                        color: t.bad,
                        marginBottom: 12,
                        fontFamily: "Georgia, 'Times New Roman', serif",
                      }}
                    >
                      Their limitations
                    </div>
                    {c.challenges.map((pt, j) => (
                      <div
                        key={j}
                        style={{
                          display: "flex",
                          gap: 8,
                          alignItems: "flex-start",
                          padding: "6px 0",
                          borderBottom: `1px solid ${t.accentLine}`,
                        }}
                      >
                        <CheckMark good={false} />
                        <span
                          style={{
                            fontSize: 12.9,
                            color: t.primary,
                            lineHeight: 1.65,
                            fontWeight: 530,
                            fontFamily: "Georgia, 'Times New Roman', serif",
                          }}
                        >
                          {pt}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 1200,
                        letterSpacing: "0.11em",
                        textTransform: "uppercase",
                        color: t.good,
                        marginBottom: 12,
                        fontFamily: "Georgia, 'Times New Roman', serif",
                      }}
                    >
                      Byposs advantage
                    </div>
                    {c.advantages.map((pt, j) => (
                      <div
                        key={j}
                        style={{
                          display: "flex",
                          gap: 8,
                          alignItems: "flex-start",
                          padding: "6px 0",
                          borderBottom: `1px solid ${t.accentLine}`,
                        }}
                      >
                        <CheckMark good={true} />
                        <span
                          style={{
                            fontSize: 12.9,
                            color: t.primary,
                            lineHeight: 1.65,
                            fontWeight: 530,
                            fontFamily: "Georgia, 'Times New Roman', serif",
                          }}
                        >
                          {pt}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary strip */}
          <div
            style={{
              marginTop: 28,
              display: "grid",
              gridTemplateColumns: "1fr 52px 1fr",
              ...card,
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            {[
              {
                label: "With Byposs",
                accent: t.good,
                pts: [
                  "One platform for everything",
                  "One login, one subscription",
                  "One predictable pricing model",
                  "Complete business control",
                ],
                good: true,
              },
              null,
              {
                label: "With competitors",
                accent: t.bad,
                pts: [
                  "Multiple tools to manage",
                  "Multiple subscriptions to track",
                  "Complex integrations to maintain",
                  "Higher cumulative cost",
                ],
                good: false,
              },
            ].map((col, i) =>
              col === null ? (
                <div
                  key="div"
                  style={{
                    borderLeft: `1px solid ${t.accentLine}`,
                    borderRight: `1px solid ${t.accentLine}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 900,
                    letterSpacing: "0.08em",
                    color: t.muted,
                  }}
                >
                  VS
                </div>
              ) : (
                <div key={i} style={{ padding: "28px 30px" }}>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 900,
                      letterSpacing: "0.13em",
                      textTransform: "uppercase",
                      color: col.accent,
                      marginBottom: 16,
                      fontFamily: "Georgia, 'Times New Roman', serif",
                    }}
                  >
                    {col.label}
                  </div>
                  {col.pts.map((pt, j) => (
                    <div
                      key={j}
                      style={{
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                        padding: "8px 0",
                        borderBottom: `1px solid ${t.accentLine}`,
                        fontSize: 16,
                        fontWeight: col.good ? 600 : 600,
                        color: t.primary,
                        lineHeight: 1.5,
                        fontFamily: "Georgia, 'Times New Roman', serif",
                      }}
                    >
                      <CheckMark good={col.good} />
                      {pt}
                    </div>
                  ))}
                </div>
              ),
            )}
          </div>
        </div>
      </section>

      {/* SECTION 3 — Why Different + CTA */}
      <section className="bp-section">
        <div className="bp-container">
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <Eyebrow>What makes us different</Eyebrow>
            <SectionTitle>
              Pricing <span>Built Around You</span>
            </SectionTitle>
            <SectionSub>
              Every decision in our pricing model was made with your business
              growth in mind — not our revenue targets.
            </SectionSub>
          </div>

          {/* Platform OS card */}
          <div
            style={{
              ...card,
              borderRadius: 22,
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "44px 40px",
                borderRight: `1px solid ${t.accentLine}`,
              }}
            >
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 900,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  ...gradText,
                  marginBottom: 14,
                }}
              >
                Business Operating System
              </div>
              <div
                style={{
                  fontFamily: "Georgia, 'Times New Roman', serif",
                  fontSize: 28,
                  fontWeight: 700,
                  color: t.primary,
                  lineHeight: 1.3,
                  marginBottom: 14,
                  letterSpacing: "-0.01em",
                }}
              >
                One Platform.
                <br />
                Every Department.
              </div>
              <div
                style={{
                  fontSize: 14,
                  color: t.muted,
                  lineHeight: 1.85,
                  marginBottom: 26,
                  fontWeight: 400,
                }}
              >
                Businesses don't fail because of lack of tools. They fail
                because of too many disconnected tools. Byposs eliminates that
                problem completely.
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {[
                  "The OS Your Business Deserves",
                  "Replace 5 Tools with 1 Platform",
                  "From Startup to Enterprise",
                ].map((tag, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      padding: "5px 14px",
                      borderRadius: 100,
                      background: t.accentSoft,
                      border: `1px solid ${t.accent}`,
                      color: t.purple,
                      letterSpacing: "0.02em",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ padding: "44px 40px" }}>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 900,
                  letterSpacing: "0.13em",
                  textTransform: "uppercase",
                  color: t.good,
                  marginBottom: 20,
                }}
              >
                Byposs replaces
              </div>
              {[
                {
                  icon: <UserOutlined />,
                  name: "CRM Tools",
                  ex: "Salesforce, HubSpot",
                },
                {
                  icon: <ApartmentOutlined />,
                  name: "ERP Systems",
                  ex: "SAP, Oracle",
                },
                {
                  icon: <TeamOutlined />,
                  name: "HR Software",
                  ex: "Workday, BambooHR",
                },
                {
                  icon: <DollarOutlined />,
                  name: "Accounting Platforms",
                  ex: "Tally, QuickBooks",
                },
                {
                  icon: <InboxOutlined />,
                  name: "Inventory Systems",
                  ex: "Zoho Inventory, Fishbowl",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "11px 0",
                    borderBottom: `1px solid ${t.accentLine}`,
                    transition: "background 0.15s",
                  }}
                >
                  <span
                    style={{
                      color: "#2e1bc0",
                      fontSize: 22,
                      display: "flex",
                      flexShrink: 0,
                    }}
                  >
                    {item.icon}
                  </span>
                  <div>
                    <div
                      style={{
                        fontFamily: "Georgia, 'Times New Roman', serif",
                        fontSize: 16,
                        fontWeight: 700,
                        color: t.primary,
                        marginBottom: 2,
                      }}
                    >
                      {item.name}
                    </div>
                    <div
                      style={{ fontSize: 13, color: t.muted, fontWeight: 500 }}
                    >
                      {item.ex}
                    </div>
                  </div>
                  <span
                    style={{ marginLeft: "auto", color: t.good, fontSize: 18 }}
                  >
                    ✦
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Why-different cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 16,
              marginTop: 24,
            }}
          >
            {diffCards.map((d, i) => (
              <div
                key={i}
                style={{ ...card, padding: "26px 22px", ...hoverCard }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-3px)";
                  e.currentTarget.style.boxShadow =
                    "0 14px 32px rgba(20,40,80,0.10)";
                  e.currentTarget.style.borderColor = "rgba(109,40,217,0.30)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 8px 24px rgba(20,40,80,0.06)";
                  e.currentTarget.style.borderColor = "rgba(120,80,230,0.12)";
                }}
              >
                <div style={{ marginBottom: 14 }}>
                  <BlobIcon icon={d.icon} size={44} />
                </div>
                <div
                  style={{
                    fontFamily: "Georgia, 'Times New Roman', serif",
                    fontSize: 16,
                    fontWeight: 700,
                    color: t.primary,
                    marginBottom: 8,
                    letterSpacing: "-0.01em",
                  }}
                >
                  {d.title}
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: t.muted,
                    lineHeight: 1.8,
                    fontWeight: 400,
                  }}
                >
                  {d.desc}
                </div>
              </div>
            ))}
          </div>

          {/* Final CTA */}
          <div
            className="bp-cta-bar"
            style={{
              marginTop: 36,
              ...card,
              borderRadius: 22,
              padding: "56px 60px",
              textAlign: "center",
              boxShadow: "0 12px 32px rgba(20,40,80,0.08)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* decorative corner pattern (subtle, theme-colored) */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                top: -40,
                right: -40,
                width: 220,
                height: 220,
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(140,82,255,0.10), transparent 70%)",
                pointerEvents: "none",
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                bottom: -50,
                left: -50,
                width: 200,
                height: 200,
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(92,225,230,0.08), transparent 70%)",
                pointerEvents: "none",
              }}
            />
            <h2
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontSize: "clamp(22px, 4vw, 44px)",
                fontWeight: 700,
                color: t.primary,
                letterSpacing: "-0.01em",
                marginBottom: 14,
                lineHeight: 1.15,
                position: "relative",
              }}
            >
              Stop Managing Software.
              <br />
              <span style={gradText}>Start Managing Your Business.</span>
            </h2>
            <p
              style={{
                fontSize: 15,
                color: t.muted,
                marginBottom: 34,
                lineHeight: 1.8,
                maxWidth: 680,
                marginLeft: "auto",
                marginRight: "auto",
                fontWeight: 400,
                position: "relative",
              }}
            >
              Businesses don't fail because of lack of tools. They fail because
              of too many disconnected tools. Byposs eliminates that problem
              completely — a powerful all-in-one SaaS platform offering CRM,
              ERP, HRMS, inventory, and more at an affordable global price.
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                justifyContent: "center",
                flexWrap: "wrap",
                position: "relative",
              }}
            >
              {[
                "The Operating System Your Business Deserves",
                "Replace 5 Tools with 1 Platform",
                "Built for Growth. Priced for Everyone",
                "From Startup to Enterprise — One System",
              ].map((p, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "8px 18px",
                    borderRadius: 100,
                    background: t.accentSoft,
                    border: `1px solid ${t.accentLine}`,
                    color: t.purple,
                    letterSpacing: "0.01em",
                    transition: "all 0.18s",
                  }}
                >
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────────────────────── */
export default function LandingPricing() {
  const [billing, setBilling] = useState("monthly");
  const [selected, setSelected] = useState(new Set());

  const [ownedFeatureIds, setOwnedFeatureIds] = useState([]);
  const [expiredOwnedFeatureIds, setExpiredOwnedFeatureIds] = useState([]);
  const [planExpired, setPlanExpired] = useState(false);
  const [renewalSeeded, setRenewalSeeded] = useState(false);
  const [users, setUsers] = useState(0);
  const [storage, setStorage] = useState(0);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [createIndustryModal, setCreateIndustryModal] = useState(false);
  const [logoutGateOpen, setLogoutGateOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [addonPaymentLoading, setAddonPaymentLoading] = useState(false);
  const [subscriptionActive, setSubscriptionActive] = useState(true);
  const navigate = useNavigate();

  // Load Razorpay checkout script so the standalone add-on flow works even
  // when IndustryCreate modal is never opened (it's the only other loader).
  useEffect(() => {
    if (document.querySelector('script[src*="checkout.razorpay.com"]')) return;
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
    return () => {
      if (document.body.contains(s)) document.body.removeChild(s);
    };
  }, []);

  const isMobile = useIsMobile();
  const location = useLocation();

  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  useEffect(() => {
    const fetchModules = async () => {
      try {
        setLoading(true);
        const res = await instance.get("/Feature/GetAll");
        const normalized = res.data.map((item) => {
          const meta = FEATURE_META[item.featureCode] || {
            icon: <ToolOutlined />,
            desc: "Capture, organize and manage your leads.",
          };
          // CHANGE TO — add the two offer fields
          return {
            id: item.featureId,
            name: item.featureName,
            code: item.featureCode,
            gstPercent: item.gst ?? 0,
            monthlyPrice: item.monthlyPrice ?? 0,
            monthlyOffer: item.monthlyOffer ?? 0, // ← ADD THIS
            yearlyPrice: item.yearlyPrice ?? 0,
            yearlyOffer: item.yearlyOffer ?? 0, // ← ADD THIS
            perEmployeeAmount: item.perEmployeeAmount ?? 0,
            perStorageAmount: item.perStorageAmount ?? 0,
            icon: meta.icon,
            desc: meta.desc,
          };
        });
        setModules(normalized);
      } catch (err) {
        console.error("Failed to fetch modules:", err);
        setError("Failed to load modules. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchModules();
  }, []);

  useEffect(() => {
    if (location.state?.openCreateIndustryModal) {
      setCreateIndustryModal(true);
    }
  }, [location.state]);

  useEffect(() => {
    const loadSubscriptionStatus = async () => {
      const industryId = Number(localStorage.getItem("industryId") || 0);
      if (!industryId) return;

      try {
        const res = await instance.get(
          `/IndustrySubscription/by-industry/${industryId}`,
        );
        const subs = Array.isArray(res.data) ? res.data : [];

        if (!subs.length) {
          setSubscriptionActive(false);
          setOwnedFeatureIds([]);
          return;
        }

        const now = Date.now();

        // Separate active vs expired subscriptions
        const activeSubs = subs.filter((s) => {
          const end = s.endDate ? new Date(s.endDate) : null;
          return (
            s.isActiveSubscription !== false &&
            s.isActiveSubscription !== 0 &&
            (!end || end.getTime() >= now)
          );
        });

        const expiredSubs = subs.filter((s) => {
          const end = s.endDate ? new Date(s.endDate) : null;
          return (
            s.isActiveSubscription === false ||
            s.isActiveSubscription === 0 ||
            (end && end.getTime() < now)
          );
        });

        // Feature IDs from ACTIVE subscriptions only
        const activeFeatureIds = [
          ...new Set(
            activeSubs.flatMap((s) =>
              (s.featureIds || "").split(",").map(Number).filter(Boolean),
            ),
          ),
        ];

        // Feature IDs from EXPIRED subscriptions (excluding ones still active)
        const expiredFeatureIds = [
          ...new Set(
            expiredSubs
              .flatMap((s) =>
                (s.featureIds || "").split(",").map(Number).filter(Boolean),
              )
              .filter((id) => !activeFeatureIds.includes(id)),
          ),
        ];

        // All owned (active + expired) for reference
        const allOwnedIds = [
          ...new Set([...activeFeatureIds, ...expiredFeatureIds]),
        ];

        setOwnedFeatureIds(allOwnedIds);
        setExpiredOwnedFeatureIds(expiredFeatureIds);

        const hasExpired = expiredFeatureIds.length > 0;
        const hasActive = activeFeatureIds.length > 0;

        setPlanExpired(hasExpired && !hasActive); // fully expired = no active subs at all
        setSubscriptionActive(hasActive);
      } catch (err) {
        console.error(err);
      }
    };
    loadSubscriptionStatus();
  }, []);

  // Pre-select expired features for renewal
  useEffect(() => {
    if (renewalSeeded) return;
    if (modules.length === 0 || expiredOwnedFeatureIds.length === 0) return;

    setSelected((prev) => {
      const next = new Set(prev);
      expiredOwnedFeatureIds.forEach((id) => next.add(id));
      return next;
    });

    setRenewalSeeded(true);
  }, [modules, expiredOwnedFeatureIds, renewalSeeded]);

  // Free allowance: 1 free user + 1 free storage GB per active feature
  // (owned active OR newly selected). Expired features do NOT count toward
  // the free baseline — they must be re-purchased first.

  const ownedActiveIds = React.useMemo(() => {
    return subscriptionActive
      ? ownedFeatureIds.filter((id) => !expiredOwnedFeatureIds.includes(id))
      : [];
  }, [subscriptionActive, ownedFeatureIds, expiredOwnedFeatureIds]);

  // AFTER:
  // AFTER
  const freeBaseline = React.useMemo(() => {
    if (subscriptionActive && ownedActiveIds.length > 0 && selected.size === 0)
      return 0;
    // Renewal: all selected are expired — no free baseline, they pay for everything
    const allSelectedAreRenewing =
      selected.size > 0 &&
      Array.from(selected).every((id) => expiredOwnedFeatureIds.includes(id));
    if (allSelectedAreRenewing) return 0;
    return selected.size;
  }, [selected, subscriptionActive, ownedActiveIds, expiredOwnedFeatureIds]);

  // For the UI counter & stepper: only newly selected modules count.
  // Already-owned features don't pre-fill users/storage on return visits.
  // AFTER
  const newSelectionBaseline = React.useMemo(() => {
    // Renewal-only selections should not auto-fill users/storage
    const allSelectedAreRenewing =
      selected.size > 0 &&
      Array.from(selected).every((id) => expiredOwnedFeatureIds.includes(id));
    if (allSelectedAreRenewing) return 0;
    return selected.size;
  }, [selected, expiredOwnedFeatureIds]);

  // Steppers should be active if the user has new selections OR already owns
  // an active subscription (so they can buy extra seats/storage without
  // having to re-select already-purchased modules).
  // AFTER
  const addonBaseline = React.useMemo(() => {
    if (newSelectionBaseline > 0) return newSelectionBaseline;
    if (ownedActiveIds.length > 0) return ownedActiveIds.length;
    // Renewal: selected exist but all are expired — enable steppers but start at 0
    if (selected.size > 0) return selected.size;
    // Has any owned features at all (active or expired) — allow addon-only purchase
    if (ownedFeatureIds.length > 0) return ownedFeatureIds.length;
    return 0;
  }, [newSelectionBaseline, ownedActiveIds, selected, ownedFeatureIds]);

  // Keep users/storage in sync with the free baseline WITHOUT discarding
  // any manually-purchased extra seats/storage.
  const prevBaselineRef = React.useRef(newSelectionBaseline);
  useEffect(() => {
    const prevBaseline = prevBaselineRef.current;

    if (newSelectionBaseline === 0) {
      // Always reset users/storage to 0 when no new features are selected.
      // Addon-only mode (active sub, no new selection) keeps steppers enabled
      // via addonBaseline, but users/storage counters should return to 0
      // so the user starts fresh when adding extra seats/storage.
      setUsers(0);
      setStorage(0);
    } else if (prevBaseline === 0) {
      setUsers(newSelectionBaseline);
      setStorage(newSelectionBaseline);
    } else {
      const delta = newSelectionBaseline - prevBaseline;
      setUsers((u) => Math.max(newSelectionBaseline, u + delta));
      setStorage((s) => Math.max(newSelectionBaseline, s + delta));
    }

    prevBaselineRef.current = newSelectionBaseline;
  }, [newSelectionBaseline]);

  useEffect(() => {
    if (modules.length === 0) return;

    if (process.env.NODE_ENV !== "production") {
      const allCodes = new Set(modules.map((m) => m.code));
      Object.entries(SUBSUMES).forEach(([parentCode, childCodes]) => {
        if (!allCodes.has(parentCode)) {
          console.warn(
            `[SUBSUMES] "${parentCode}" not found in fetched featureCodes:`,
            [...allCodes],
          );
        }
        childCodes.forEach((childCode) => {
          if (!allCodes.has(childCode)) {
            console.warn(
              `[SUBSUMES] "${childCode}" (declared under "${parentCode}") not found in fetched featureCodes:`,
              [...allCodes],
            );
          }
        });
      });
    }

    setSelected((prev) => {
      let next = new Set(prev);
      let changed = false;
      modules.forEach((parent) => {
        if (!next.has(parent.id)) return;
        const subsumedCodes = SUBSUMES[parent.code] || [];
        if (!subsumedCodes.length) return;
        modules.forEach((child) => {
          if (subsumedCodes.includes(child.code) && next.has(child.id)) {
            next.delete(child.id);
            changed = true;
          }
        });
      });
      return changed ? next : prev;
    });
  }, [modules]);

  const costs = calcCosts(
    selected,
    modules,
    billing,
    users,
    storage,
    freeBaseline,
    ownedActiveIds,
  );
  const period = billing === "yearly" ? "/yr" : "/mo";
  const selectedModules = modules.filter((module) => selected.has(module.id));
  const newlySelectedCount = Array.from(selected).filter(
    (id) => !ownedFeatureIds.includes(id),
  ).length;

  const toggleModule = (id) => {
    const clicked = modules.find((m) => m.id === id);
    if (!clicked) return;

    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        return next;
      }
      const isSubsumedByExisting = modules.some(
        (m) =>
          next.has(m.id) && (SUBSUMES[m.code] || []).includes(clicked.code),
      );
      if (isSubsumedByExisting) return prev;

      const subsumedCodes = SUBSUMES[clicked.code] || [];
      if (subsumedCodes.length) {
        modules.forEach((m) => {
          if (subsumedCodes.includes(m.code)) next.delete(m.id);
        });
      }
      next.add(id);
      return next;
    });
  };

  const openIndustryCreate = () => {
    const selectedIds = Array.from(selected);
    const isTrial =
      selectedIds.length === 1 &&
      selectedModules[0]?.monthlyPrice === 0 &&
      selectedModules[0]?.yearlyPrice === 0;

    const state = JSON.stringify({
      selectedModules: selectedIds,
      selectedModuleNames: selectedModules.map((m) => m.name),
      selectedModuleGst: selectedModules.map((m) => ({
        id: m.id,
        gstPercent: m.gstPercent ?? 0,
        basePrice: calcModulePrice(m, billing),
      })),
      users,
      storage,
      billing,
      total: costs.total,
      isTrial,
    });

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("screenAccesses");
    localStorage.removeItem("industryId");
    localStorage.removeItem("industryName");
    localStorage.removeItem("industryCode");
    localStorage.removeItem("industrySlug");
    localStorage.removeItem("featureIds");
    localStorage.removeItem("featureNames");
    localStorage.setItem("pricingState", state);
    sessionStorage.setItem("pricingState", state);
    setCreateIndustryModal(true);
  };

  const openUpgradeFlow = () => {
    const purchasedFeatureIds = (localStorage.getItem("featureIds") || "")
      .split(",")
      .map(Number)
      .filter(Boolean);

    const selectedIds = Array.from(selected);

    const newFeatureIds = selectedIds.filter(
      (id) => !purchasedFeatureIds.includes(id),
    );

    const allFeatureIds = planExpired
      ? selectedIds
      : Array.from(new Set([...purchasedFeatureIds, ...selectedIds]));

    const allSelectedModules = modules.filter((m) =>
      allFeatureIds.includes(m.id),
    );

    console.log("Purchased Features:", purchasedFeatureIds);
    console.log("Selected Features:", selectedIds);
    console.log("New Features:", newFeatureIds);
    console.log("All Features:", allFeatureIds);

    const newFeatureNames = modules
      .filter((m) => newFeatureIds.includes(m.id))
      .map((m) => m.name);

    const state = JSON.stringify({
      selectedModules: allFeatureIds,
      newFeatureIds,
      newFeatureNames,
      selectedModuleNames: allSelectedModules.map((m) => m.name),
      selectedModuleGst: allSelectedModules.map((m) => ({
        id: m.id,
        gstPercent: m.gstPercent ?? 0,
        basePrice: calcModulePrice(m, billing),
      })),
      users,
      storage,
      billing,
      total: costs.total,
      isTrial: false,
      isUpgrade: true,
      industryId: Number(localStorage.getItem("industryId") || 0),
      industryName: localStorage.getItem("industryName") || "",
    });

    sessionStorage.setItem("pricingState", state);
    setCreateIndustryModal(true);
  };

  const navigateAfterAddonPurchase = async (ownedIds) => {
    const SCREEN_ROUTE_MAP = {
      Dashboard: "/dashboard",
      Leads: "/leads",
      Contacts: "/contacts",
      Products: "/products",
      Expenses: "/expenses",
      Projects: "/projects",
      Modules: "/modules",
      Sales: "/sales",
      Employee: "/employee",
      Settings: "/settings",
      Task: "/task",
      Reports: "/reports",
      "Activity Log": "/activity-log",
      Asset: "/asset",
      Shift: "/shift",
      Leave: "/leave",
      "Approval Request": "/approval-request",
      Payroll: "/payroll",
      "Punch Control": "/punch-control",
      Request: "/request",
      Attendance: "/attendance",
    };

    const rankedFeatures = modules
      .filter((m) => ownedIds.includes(m.id))
      .sort((a, b) => (b.perEmployeeAmount ?? 0) - (a.perEmployeeAmount ?? 0));

    for (const feature of rankedFeatures) {
      try {
        const res = await instance.get(
          `/FeatureScreenAccess/GetByFeatureId/${feature.id}`,
        );
        const activeScreens = (Array.isArray(res.data) ? res.data : []).filter(
          (s) => s.isActive,
        );

        if (!activeScreens.length) continue;

        // 1st priority: screen named "Dashboard" (case-insensitive)
        // 2nd priority: screen with the lowest screenId
        const dashboardScreen = activeScreens.find(
          (s) => s.screenName?.toLowerCase() === "dashboard",
        );
        const targetScreen =
          dashboardScreen ??
          activeScreens.reduce((min, s) =>
            s.screenId < min.screenId ? s : min,
          );

        const route = SCREEN_ROUTE_MAP[targetScreen.screenName];
        if (route) {
          navigate(route);
          return;
        }
      } catch (err) {
        console.warn(
          `Could not fetch screen access for feature ${feature.id}:`,
          err,
        );
      }
    }

    navigate("/dashboard");
  };

  // Standalone add-on purchase (seats or storage, no new feature).
  // Called when selected.size === 0 but the user bumped users/storage above
  // the free baseline. Runs its own Razorpay flow via /api/Addon/*.
  const handleBuyAddonsOnly = async () => {
    const industryId = Number(localStorage.getItem("industryId") || 0);
    if (!industryId) {
      message.error("Could not determine your industry. Please log in again.");
      return;
    }

    // Use localStorage featureIds first; fall back to all ownedFeatureIds
    // (active + expired) so renewal-stage users can still buy addons.
    const localIds = (localStorage.getItem("featureIds") || "")
      .split(",")
      .map(Number)
      .filter(Boolean);
    const ownedIds = localIds.length > 0 ? localIds : ownedFeatureIds;

    // AFTER — uses all owned IDs (active + selected) to match getEffectiveRates exactly
    const allReferenceIds = [
      ...new Set([...ownedIds, ...Array.from(selected)]),
    ];
    const bestEmployeeFeature = modules
      .filter((m) => allReferenceIds.includes(m.id))
      .sort(
        (a, b) => (b.perEmployeeAmount ?? 0) - (a.perEmployeeAmount ?? 0),
      )[0];
    const bestStorageFeature = modules
      .filter((m) => allReferenceIds.includes(m.id))
      .sort((a, b) => (b.perStorageAmount ?? 0) - (a.perStorageAmount ?? 0))[0];

    const addonsToBuy = [];
    if (costs.extraUsers > 0 && bestEmployeeFeature) {
      addonsToBuy.push({
        type: "EMPLOYEE",
        qty: costs.extraUsers,
        featureId: bestEmployeeFeature.id,
        label: `${costs.extraUsers} extra seat${costs.extraUsers > 1 ? "s" : ""}`,
      });
    }
    if (costs.extraStorage > 0 && bestStorageFeature) {
      addonsToBuy.push({
        type: "STORAGE",
        qty: costs.extraStorage,
        featureId: bestStorageFeature.id,
        label: `${costs.extraStorage} GB extra storage`,
      });
    }

    if (addonsToBuy.length === 0) {
      message.warning(
        "Select at least one feature to determine add-on pricing.",
      );
      return;
    }

    if (!window.Razorpay) {
      message.error("Payment gateway not ready. Please refresh and try again.");
      return;
    }

    setAddonPaymentLoading(true);

    try {
      // Single combined order for all addons
      const orderRes = await instance.post("/Addon/create-combined-order", {
        industryId,
        billing,
        addons: addonsToBuy.map((a) => ({
          type: a.type,
          qty: a.qty,
          featureId: a.featureId,
        })),
      });

      const order = orderRes.data;
      if (!order.success || !order.orderId) {
        throw new Error("Order creation failed");
      }

      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: "rzp_live_T4fUG1MycxrOCp",
          amount: order.amountPaise, // combined total incl. GST
          currency: "INR",
          name: "Add-on Purchase",
          description: addonsToBuy.map((a) => a.label).join(" + "),
          order_id: order.orderId,
          theme: { color: "#8c52ff" },
          handler: async (response) => {
            try {
              message.loading({
                content: "Verifying payment…",
                key: "addonPay",
              });
              const verifyRes = await instance.post(
                "/Addon/verify-capture-combined",
                {
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  industryId,
                  billing,
                  addons: addonsToBuy.map((a) => ({
                    type: a.type,
                    qty: a.qty,
                    featureId: a.featureId,
                  })),
                  createdByName:
                    localStorage.getItem("employeeName") || "Admin",
                  createdById:
                    Number(localStorage.getItem("employeeId") || 0) || null,
                },
              );
              if (!verifyRes.data?.success) {
                throw new Error("Activation failed.");
              }
              message.success({
                content: "Add-ons activated!",
                key: "addonPay",
              });
              invalidateResourceCache();
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: () => reject(new Error("Payment cancelled")),
          },
        });
        rzp.open();
      });

      message.success({
        content: "All add-ons purchased successfully!",
        key: "addonPay",
      });
      await navigateAfterAddonPurchase(ownedIds);
    } catch (err) {
      if (err?.message !== "Payment cancelled") {
        message.error(
          err?.message || "Add-on purchase failed. Please try again.",
        );
      }
    } finally {
      setAddonPaymentLoading(false);
    }
  };

  const handleGetStarted = () => {
    if (isUserLoggedIn()) {
      const hasExtraToBuy = costs.extraUsers > 0 || costs.extraStorage > 0;
      if (selected.size === 0 && !hasExtraToBuy) return;

      // All selected are renewal-only (no newly chosen features) AND user only
      // wants to buy extra seats/storage → treat as standalone addon purchase
      const allSelectedAreRenewing =
        selected.size > 0 &&
        Array.from(selected).every((id) => expiredOwnedFeatureIds.includes(id));

      if (selected.size === 0 && hasExtraToBuy) {
        handleBuyAddonsOnly();
        return;
      }
      // Renewal pre-selected but user only bumped users/storage, not intending
      // to renew yet → route to addon-only flow
      if (allSelectedAreRenewing && hasExtraToBuy && newlySelectedCount === 0) {
        handleBuyAddonsOnly();
        return;
      }
      openUpgradeFlow();
      return;
    }
    if (selected.size === 0) return;
    openIndustryCreate();
  };

  const handleLogoutAndProceed = () => {
    setLogoutLoading(true);
    try {
      const selectedIds = Array.from(selected);
      const isTrial =
        selectedIds.length === 1 &&
        selectedModules[0]?.monthlyPrice === 0 &&
        selectedModules[0]?.yearlyPrice === 0;

      const state = JSON.stringify({
        selectedModules: selectedIds,
        selectedModuleNames: selectedModules.map((m) => m.name),
        selectedModuleGst: selectedModules.map((m) => ({
          id: m.id,
          gstPercent: m.gstPercent ?? 0,
          basePrice: calcModulePrice(m, billing),
        })),
        users,
        storage,
        billing,
        total: costs.total,
        isTrial,
      });

      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem("pricingState", state);
      sessionStorage.setItem("pricingState", state);
      window.dispatchEvent(new Event("authChange"));
    } catch (e) {
      console.error("Logout error:", e);
    } finally {
      setLogoutLoading(false);
      setLogoutGateOpen(false);
      setCreateIndustryModal(true);
    }
  };

  const StepButton = ({ onClick, children, label, disabled }) => (
    <button
      type="button"
      className="landing-pricing-step"
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      style={disabled ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
    >
      {children}
    </button>
  );

  const SummaryPanel = () => {
    const moduleLines = selectedModules.map((module) => {
      const base = calcModulePrice(module, billing);
      const gstAmt = parseFloat(
        ((base * (module.gstPercent ?? 0)) / 100).toFixed(2),
      );
      return { ...module, base, gstAmt };
    });

    const totalBase = moduleLines.reduce((sum, m) => sum + m.base, 0);
    const totalGst = moduleLines.reduce((sum, m) => sum + m.gstAmt, 0);

    const hasAnythingToPay =
      selected.size > 0 || costs.extraUsers > 0 || costs.extraStorage > 0;

    const gstPercents = [
      ...new Set(
        moduleLines.filter((m) => m.gstAmt > 0).map((m) => m.gstPercent),
      ),
    ];
    const halfPct =
      gstPercents.length === 1 ? `${gstPercents[0] / 2}%` : "applicable";

    // Addon GST: computed the same way the backend does —
    // gstPercent comes from the highest-rate owned feature.
    // costs.userCost and costs.storageCost are SUBTOTALS (no GST).
    // We add GST on top so the displayed total matches Razorpay exactly.
    const addonGstPercent = modules
      .filter((m) =>
        [...ownedFeatureIds, ...Array.from(selected)].includes(m.id),
      )
      .reduce((max, m) => Math.max(max, m.gstPercent ?? 0), 0);
    const addonSubtotal = costs.userCost + costs.storageCost;
    // CGST and SGST are always equal — each is independently half of total GST,
    // both rounded to 2 decimals the same way. The displayed total uses
    // addonGstAmount (the full computed value) so there is no paisa gap.
    const addonGstAmount = parseFloat(
      ((addonSubtotal * addonGstPercent) / 100).toFixed(2),
    );
    const addonCgst = parseFloat((addonGstAmount / 2).toFixed(2));
    const addonSgst = parseFloat((addonGstAmount / 2).toFixed(2));
    const addonGstPct = addonGstPercent > 0 ? `${addonGstPercent / 2}%` : null;

    // True grand total = module totals (already incl. GST) + addon subtotal + addon GST
    const grandTotal = totalBase + totalGst + addonSubtotal + addonGstAmount;

    // Show users/storage rows when:
    // 1. Feature is selected (new purchase or renewal), OR
    // 2. No feature selected but user has active subscription (addon-only mode)
    const showAddonRows =
      selected.size > 0 ||
      ownedActiveIds.length > 0 ||
      ownedFeatureIds.length > 0;

    const scrollItems = [
      ...moduleLines.map((module) => {
        const isFree = module.base === 0;
        return {
          key: `mod-${module.id}`,
          label: module.name,
          sub: isFree ? "Free module" : `1 × ₹${fmt(module.base)}`,
          value: isFree ? "Free" : `₹${fmt(module.base)}`,
          isFree,
          onDelete: () => toggleModule(module.id),
        };
      }),
      // Users row — only when there's something to show and context is valid
      ...(showAddonRows && costs.extraUsers > 0
        ? [
            {
              key: "users",
              label: "Users",
              // Show subtotal only; GST is broken out separately below subtotal line
              sub:
                freeBaseline > 0
                  ? `${freeBaseline} free · ${costs.extraUsers} extra × ₹${costs.perEmployeeRate}`
                  : `${costs.extraUsers} user${costs.extraUsers > 1 ? "s" : ""} × ₹${costs.perEmployeeRate}`,
              value: `₹${fmt(costs.userCost)}`,
              onDelete: () => setUsers(freeBaseline),
            },
          ]
        : showAddonRows && users > 0 && freeBaseline > 0
          ? [
              {
                key: "users",
                label: "Users",
                sub: `${users} user${users > 1 ? "s" : ""} — free`,
                value: "₹0",
                isFree: true,
              },
            ]
          : []),
      // Storage row — same guard
      ...(showAddonRows && costs.extraStorage > 0
        ? [
            {
              key: "storage",
              label: "Storage",
              // Show subtotal only; GST is broken out separately below subtotal line
              sub:
                freeBaseline > 0
                  ? `${freeBaseline} GB free · ${costs.extraStorage} GB extra × ₹${costs.perStorageRate}`
                  : `${costs.extraStorage} GB × ₹${costs.perStorageRate}`,
              value: `₹${fmt(costs.storageCost)}`,
              onDelete: () => setStorage(freeBaseline),
            },
          ]
        : showAddonRows && storage > 0 && freeBaseline > 0
          ? [
              {
                key: "storage",
                label: "Storage",
                sub: `${storage} GB — free`,
                value: "₹0",
                isFree: true,
              },
            ]
          : []),
    ];

    return (
      <aside className="landing-pricing-summary">
        <div className="landing-pricing-summary-body">
          <div className="landing-pricing-scroll-area">
            {scrollItems.length === 0 ? (
              <div className="landing-pricing-empty">
                No features selected yet
              </div>
            ) : (
              scrollItems.map((item) => (
                <div
                  className="landing-pricing-line lp-summary-item"
                  key={item.key}
                >
                  <div className="lp-summary-item-left">
                    <span className="lp-summary-item-name">
                      {item.label}
                      {item.sub && (
                        <span className="lp-summary-item-sub">{item.sub}</span>
                      )}
                    </span>
                  </div>
                  <div className="lp-summary-item-right">
                    <strong
                      style={{
                        color: item.isFree
                          ? "#0f6e56"
                          : "var(--shell-purple-dark)",
                      }}
                    >
                      {item.value}
                    </strong>
                    {item.onDelete && (
                      <button
                        type="button"
                        className="landing-pricing-del"
                        onClick={item.onDelete}
                        title={`Remove ${item.label}`}
                      >
                        <DeleteOutlined />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="landing-pricing-summary-footer">
            {scrollItems.length > 0 && (
              <div
                className="landing-pricing-line"
                style={{ fontSize: 12, borderBottom: "none", paddingTop: -10 }}
              >
                <span>Subtotal</span>
                <strong>Rs. {fmt(totalBase + addonSubtotal)}</strong>
              </div>
            )}

            {(() => {
              const combinedGst = totalGst + addonGstAmount;
              if (combinedGst <= 0) return null;
              const combinedCgst = parseFloat((combinedGst / 2).toFixed(2));
              const combinedSgst = parseFloat((combinedGst / 2).toFixed(2));
              return (
                <>
                  <div className="landing-pricing-line">
                    <span>CGST</span>
                    <strong>Rs. {combinedCgst.toFixed(2)}</strong>
                  </div>
                  <div className="landing-pricing-line">
                    <span>SGST</span>
                    <strong>Rs. {combinedSgst.toFixed(2)}</strong>
                  </div>
                </>
              );
            })()}

            <Divider className="landing-pricing-divider" />

            <div className="landing-pricing-total-row">
              <div>
                <span>Total</span>
                <small>
                  {billing === "yearly"
                    ? "per year (incl. GST)"
                    : "per month (incl. GST)"}
                </small>
              </div>
              <strong>
                Rs. {Math.round(grandTotal)}
                <small>{period}</small>
              </strong>
            </div>

            {billing === "yearly" && grandTotal > 0 && (
              <p className="landing-pricing-save">
                Approx. Rs. {fmt(Math.round(grandTotal / 12))}/mo. Save Rs.{" "}
                {fmt(Math.round(grandTotal / 0.8 - grandTotal))}
              </p>
            )}

            <Button
              type="primary"
              block
              disabled={!hasAnythingToPay || addonPaymentLoading}
              loading={addonPaymentLoading}
              onClick={handleGetStarted}
              className="landing-pricing-primary"
            >
              {addonPaymentLoading
                ? "Processing payment…"
                : !hasAnythingToPay
                  ? "Select a feature to continue"
                  : isUserLoggedIn()
                    ? newlySelectedCount > 0
                      ? "Add Feature & Pay"
                      : selected.size > 0 &&
                          (costs.extraUsers > 0 || costs.extraStorage > 0) &&
                          Array.from(selected).every((id) =>
                            expiredOwnedFeatureIds.includes(id),
                          )
                        ? costs.extraUsers > 0 && costs.extraStorage > 0
                          ? "Upgrade Users & Storage"
                          : costs.extraUsers > 0
                            ? "Upgrade Users"
                            : "Upgrade Storage"
                        : selected.size > 0 && newlySelectedCount === 0
                          ? "Renew Plan"
                          : costs.extraUsers > 0 && costs.extraStorage > 0
                            ? "Upgrade Users & Storage"
                            : costs.extraUsers > 0
                              ? "Upgrade Users"
                              : costs.extraStorage > 0
                                ? "Upgrade Storage"
                                : "Update Plan"
                    : "Get Started"}
            </Button>
          </div>
        </div>
      </aside>
    );
  };

  const ModuleGrid = () => {
    if (loading) {
      return (
        <div className="landing-pricing-state">
          <Spin size="large" />
        </div>
      );
    }
    if (error) {
      return <div className="landing-pricing-error">{error}</div>;
    }

    return (
      <div className="landing-pricing-modules">
        {modules.map((module) => {
          const isSelected = selected.has(module.id);
          const isCurrentPlan = ownedFeatureIds.includes(module.id);
          // isOwned = active subscription and NOT in the expired list
          const isOwned =
            subscriptionActive &&
            isCurrentPlan &&
            !expiredOwnedFeatureIds.includes(module.id);
          // isRenewing = feature is in the expired list (needs renewal)
          const isRenewing = expiredOwnedFeatureIds.includes(module.id);

          const subsumedBy = modules.find(
            (m) =>
              selected.has(m.id) &&
              (SUBSUMES[m.code] || []).includes(module.code),
          );

          // Check if a parent that SUBSUMES this module is already owned (active)
          const subsumedByOwned = modules.find(
            (m) =>
              ownedFeatureIds.includes(m.id) &&
              subscriptionActive &&
              !expiredOwnedFeatureIds.includes(m.id) &&
              (SUBSUMES[m.code] || []).includes(module.code),
          );

          const isDisabled = !!subsumedBy || isOwned || !!subsumedByOwned;

          const price = calcModulePrice(module, billing);

          return (
            <button
              type="button"
              key={module.id}
              onClick={() => toggleModule(module.id)}
              disabled={isDisabled}
              className={`landing-pricing-module ${isSelected ? "is-selected" : ""} ${isDisabled ? "is-disabled" : ""} ${isOwned ? "is-owned" : ""}`}
              style={
                isOwned || subsumedByOwned
                  ? { cursor: "not-allowed" }
                  : undefined
              }
              title={
                isOwned
                  ? "Already purchased"
                  : subsumedByOwned
                    ? `Included in ${subsumedByOwned.name} (Already Purchased)`
                    : isRenewing
                      ? "Part of your current plan — renewing"
                      : isDisabled
                        ? `Included in ${subsumedBy?.name}`
                        : undefined
              }
            >
              {isSelected && (
                <span className="landing-pricing-check">
                  <CheckOutlined />
                </span>
              )}
              <GradIcon icon={module.icon} />
              <span className="landing-pricing-module-name">{module.name}</span>
              <span className="landing-pricing-module-desc">{module.desc}</span>

              {isRenewing && !isOwned && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "#d97706",
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 10px",
                    borderRadius: 20,
                    marginTop: 6,
                  }}
                >
                  <CheckOutlined /> Renewal Plan
                </span>
              )}

              {isOwned && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "#7c3aed",
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 10px",
                    borderRadius: 20,
                    marginTop: 6,
                  }}
                >
                  <SafetyCertificateOutlined /> Already Purchased
                </span>
              )}

              {!isOwned && !!subsumedByOwned && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "#6d28d9",
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 10px",
                    borderRadius: 20,
                    marginTop: 6,
                  }}
                >
                  <SafetyCertificateOutlined /> Included in{" "}
                  {subsumedByOwned.name}
                </span>
              )}

              {!isOwned && !subsumedByOwned && isDisabled && (
                <span className="landing-pricing-module-included">
                  Included in {subsumedBy?.name}
                </span>
              )}

              <div className="landing-pricing-module-divider" />
              {(() => {
                const isFreeModule =
                  module.monthlyPrice === 0 && module.yearlyPrice === 0;
                if (isFreeModule) return <strong>Free</strong>;

                const originalPrice =
                  billing === "yearly"
                    ? (module.yearlyPrice ?? 0)
                    : (module.monthlyPrice ?? 0);
                const offer =
                  billing === "yearly"
                    ? (module.yearlyOffer ?? 0)
                    : (module.monthlyOffer ?? 0);
                const hasOffer = offer > 0;

                return (
                  <>
                    {hasOffer && (
                      <span
                        style={{
                          fontSize: 14,
                          color: "rgba(50,20,140,0.45)",
                          textDecoration: "line-through",
                          marginBottom: 2,
                          display: "block",
                        }}
                      >
                        ₹{fmt(originalPrice)}
                        {/* {period} */}
                      </span>
                    )}
                    <strong>
                      ₹{fmt(price)}
                      {/* {period} */}
                    </strong>
                    {/* {hasOffer && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          color: "#0f6e56",
                          background: "rgba(15,110,86,0.10)",
                          border: "1px solid rgba(15,110,86,0.28)",
                          borderRadius: 999,
                          padding: "1px 7px",
                          marginTop: 3,
                          display: "inline-block",
                        }}
                      >
                        Save {offer}%
                      </span>
                    )} */}
                  </>
                );
              })()}
              {!(module.monthlyPrice === 0 && module.yearlyPrice === 0) && (
                <span className="landing-pricing-module-billed">
                  Billed {billing === "yearly" ? "Yearly" : "Monthly"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <div className="bg-orbs">
        <div className="orb orb1" />
        <div className="orb orb2" />
        <div className="orb orb3" />
        <div className="orb orb4" />
        <div className="orb orb5" />
      </div>

      <main className="page-wrap landing-pricing-page">
        <section className="landing-pricing-hero" style={{ marginTop: -20 }}>
          <h1 className="hero-title" style={{ fontSize: 70 }}>
            Flexible <span className="grad">Pricing</span>
          </h1>
          <p className="hero-sub" style={{ marginTop: -10 }}>
            Pay only for what you need, start small, scale anytime
          </p>
        </section>

        <section className="landing-pricing-shell" style={{ marginTop: -30 }}>
          <div className="landing-pricing-toolbar">
            <div className="landing-pricing-toolbar-left">
              <div className="landing-pricing-toggle">
                <span className={billing === "monthly" ? "active" : ""}>
                  Monthly
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setBilling((prev) =>
                      prev === "monthly" ? "yearly" : "monthly",
                    )
                  }
                  className={billing === "yearly" ? "is-yearly" : ""}
                  aria-label="Toggle billing"
                >
                  <i />
                </button>
                <span className={billing === "yearly" ? "active" : ""}>
                  Yearly
                </span>
                {billing === "yearly" && (
                  <strong
                    className="landing-pricing-badge"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: "linear-gradient(135deg, #6d28d9, #4f46e5)",
                      color: "#fff",
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: "0.08em",
                      padding: "5px 14px",
                      borderRadius: 999,
                      boxShadow: "0 2px 8px rgba(109,40,217,0.35)",
                      textTransform: "uppercase",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Save{" "}
                    {modules.length > 0
                      ? Math.max(...modules.map((m) => m.yearlyOffer ?? 0))
                      : 20}
                    %
                  </strong>
                )}
              </div>
            </div>

            <div className="landing-pricing-toolbar-right">
              <div>
                <div className="lp-summary-title">Feature Summary</div>
                <div className="lp-summary-sub"></div>
              </div>
            </div>
          </div>

          <div className="landing-pricing-layout">
            <div className="landing-pricing-config">
              <div>
                <ModuleGrid />
              </div>
              <div>
                <div className="landing-pricing-scale-grid">
                  <div className="landing-pricing-scale-card">
                    <div>
                      <strong>Users</strong>
                      <span>
                        {addonBaseline > 0
                          ? newSelectionBaseline > 0
                            ? `First ${newSelectionBaseline} user${newSelectionBaseline > 1 ? "s" : ""} free`
                            : selected.size > 0
                              ? "All users billed — renewing plan"
                              : "All users billed — add on to existing plan"
                          : "Select a feature to unlock free users"}
                      </span>
                    </div>
                    <div className="landing-pricing-counter">
                      <StepButton
                        label="Decrease users"
                        disabled={addonBaseline === 0}
                        onClick={() =>
                          setUsers((value) => Math.max(0, value - 1))
                        }
                      >
                        <MinusOutlined />
                      </StepButton>
                      <strong>{users}</strong>
                      <StepButton
                        label="Increase users"
                        disabled={addonBaseline === 0}
                        onClick={() =>
                          setUsers((value) => Math.min(500, value + 1))
                        }
                      >
                        <PlusOutlined />
                      </StepButton>
                    </div>
                  </div>

                  <div className="landing-pricing-scale-card">
                    <div>
                      <strong>Storage</strong>
                      <span>
                        {addonBaseline > 0
                          ? newSelectionBaseline > 0
                            ? `First ${newSelectionBaseline} GB free`
                            : selected.size > 0
                              ? "All storage billed — renewing plan"
                              : "Add extra storage to your existing plan"
                          : "Select a feature to unlock free storage"}
                      </span>
                    </div>
                    <div className="landing-pricing-counter">
                      <StepButton
                        label="Decrease storage"
                        disabled={addonBaseline === 0}
                        onClick={() =>
                          setStorage((value) => Math.max(0, value - 1))
                        }
                      >
                        <MinusOutlined />
                      </StepButton>
                      <strong>{storage} GB</strong>
                      <StepButton
                        label="Increase storage"
                        disabled={addonBaseline === 0}
                        onClick={() =>
                          setStorage((value) => Math.min(500, value + 1))
                        }
                      >
                        <PlusOutlined />
                      </StepButton>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {!isMobile && <SummaryPanel />}
          </div>
        </section>

        {isMobile && (
          <div className="landing-pricing-mobile-bar">
            <div>
              <span>
                {selected.size > 0
                  ? `${selected.size} module${selected.size > 1 ? "s" : ""}`
                  : "No modules"}
              </span>
              <strong>
                Rs. {Math.round(costs.total)}
                <small>{period}</small>
              </strong>
            </div>
            <button type="button" onClick={() => setSummaryOpen(true)}>
              Summary
            </button>
          </div>
        )}

        <PricingContent
          costs={costs}
          billing={billing}
          selectedModules={selectedModules}
          users={users}
          storage={storage}
          modules={modules}
          selected={selected}
          toggleModule={toggleModule}
          setUsers={setUsers}
          setStorage={setStorage}
          freeBaseline={freeBaseline} // ← was newSelectionBaseline
          ownedActiveIds={ownedActiveIds}
        />
      </main>

      {isMobile && summaryOpen && (
        <div
          className="landing-pricing-drawer"
          onClick={() => setSummaryOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <SummaryPanel />
          </div>
        </div>
      )}

      {/* Logout Gate Modal */}
      <Modal
        open={logoutGateOpen}
        onCancel={() => setLogoutGateOpen(false)}
        footer={null}
        centered
        width={420}
        closable={!logoutLoading}
        maskClosable={!logoutLoading}
        title={null}
      >
        <div style={{ textAlign: "center", padding: "8px 0 4px" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #f0e6ff 0%, #e0d0ff 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
            }}
          >
            <LogoutOutlined style={{ fontSize: 24, color: "#7c3aed" }} />
          </div>
          <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700 }}>
            You're currently logged in
          </h3>
          <p style={{ color: "#6b7280", margin: "0 0 24px", fontSize: 14 }}>
            To create a new account and complete your purchase, you'll need to
            log out of your current session first.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <Button
              onClick={() => setLogoutGateOpen(false)}
              disabled={logoutLoading}
              style={{ minWidth: 110 }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              loading={logoutLoading}
              onClick={handleLogoutAndProceed}
              icon={<LogoutOutlined />}
              style={{
                minWidth: 160,
                background: "#7c3aed",
                borderColor: "#7c3aed",
              }}
            >
              Logout & Continue
            </Button>
          </div>
        </div>
      </Modal>

      {/* Industry Create Modal */}
      <Modal
        title={null}
        open={createIndustryModal}
        onCancel={() => setCreateIndustryModal(false)}
        footer={null}
        width={isMobile ? "100%" : 480}
        styles={{ body: { padding: 0, borderRadius: 16, overflow: "hidden" } }}
        centered
        style={isMobile ? { top: 0 } : {}}
        rootClassName="industry-create-modal"
        destroyOnClose
      >
        <IndustryCreate
          onClose={() => setCreateIndustryModal(false)}
          isTrial={
            !isUserLoggedIn() &&
            selected.size === 1 &&
            selectedModules[0]?.monthlyPrice === 0 &&
            selectedModules[0]?.yearlyPrice === 0
          }
          isUpgrade={isUserLoggedIn()}
        />
      </Modal>
    </>
  );
}
