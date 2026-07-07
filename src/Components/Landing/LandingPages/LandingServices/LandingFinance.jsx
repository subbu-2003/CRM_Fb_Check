import React, { useLayoutEffect } from "react";
import {
  BarChartOutlined,
  PlayCircleOutlined,
  DollarOutlined,
  FileTextOutlined,
  SafetyCertificateOutlined,
  GlobalOutlined,
  FundOutlined,
  LineChartOutlined,
  CalendarOutlined,
  CreditCardOutlined,
  ArrowRightOutlined,
  BankOutlined,
  PieChartOutlined,
  RiseOutlined,
  AuditOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const GradIcon = ({ icon }) => (
  <span
    style={{
      background: "var(--accent-gradient)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
      backgroundClip: "text",
      fontSize: 20,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    {icon}
  </span>
);

const CTAButton = ({ label = "Explore Pricing", sub, href = "/pricing" }) => (
  <a
    href={href}
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      background: "var(--accent-gradient)",
      border: "none",
      borderRadius: 14,
      padding: sub ? "14px 28px" : "13px 26px",
      cursor: "pointer",
      textDecoration: "none",
      color: "#fff",
      fontWeight: 700,
      fontSize: sub ? 15 : 14,
      letterSpacing: "0.01em",
      boxShadow: "0 4px 24px rgba(140,82,255,0.28)",
      transition: "transform 0.18s, box-shadow 0.18s",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateY(-2px)";
      e.currentTarget.style.boxShadow = "0 8px 32px rgba(140,82,255,0.40)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "";
      e.currentTarget.style.boxShadow = "0 4px 24px rgba(140,82,255,0.28)";
    }}
  >
    {label} <ArrowRightOutlined style={{ fontSize: 13 }} />
  </a>
);

const ImagePlaceholder = ({ label }) => (
  <div style={{ position: "relative" }}>
    <div
    // style={{
    //   minHeight: 200,
    //   background:
    //     "linear-gradient(135deg,rgba(56,182,255,0.10),rgba(92,225,230,0.15))",
    //   borderRadius: 20,
    //   border: "1px solid rgba(92,225,230,0.18)",
    //   display: "flex",
    //   alignItems: "center",
    //   justifyContent: "center",
    //   color: "rgba(160,230,240,0.35)",
    //   fontSize: 13,
    //   letterSpacing: "0.08em",
    //   textTransform: "uppercase",
    //   marginBottom: 16,
    // }}
    >
      {label}
    </div>
    <div style={{ textAlign: "center" }}>
      <CTAButton label="See It in Action" />
    </div>
  </div>
);

const featureCards = [
  {
    icon: <FileTextOutlined />,
    label: "BILLING",
    title: "Smart Billing & Invoice Management",
    desc: "Generate GST-compliant invoices instantly. Automate recurring billing, track payments, and eliminate manual invoice errors.",
    points: [
      "GST-compliant invoice generation",
      "Recurring invoice automation",
      "Multi-format templates with QR support",
    ],
  },
  {
    icon: <SafetyCertificateOutlined />,
    label: "GST",
    title: "GST Accounting & Tax Compliance",
    desc: "Automated GST calculation, input/output tax tracking, and compliance-friendly reporting built for Indian businesses.",
    points: [
      "GST invoice generation",
      "Input/output tax tracking",
      "Tax reporting dashboards",
    ],
  },
  {
    icon: <DollarOutlined />,
    label: "EXPENSES",
    title: "Expense Management System",
    desc: "Track every rupee — daily expenses, department spending, vendor payments, and employee reimbursements centralized.",
    points: [
      "Department-wise expense tracking",
      "Vendor payment records",
      "Financial approval workflows",
    ],
  },
  {
    icon: <LineChartOutlined />,
    label: "CASH FLOW",
    title: "Cash Flow Intelligence",
    desc: "Real-time cash flow visibility — monitor income cycles, outstanding invoices, and liquidity health before problems arise.",
    points: [
      "Income & expense tracking",
      "Outstanding invoice monitoring",
      "Financial forecasting",
    ],
  },
  {
    icon: <PieChartOutlined />,
    label: "REPORTS",
    title: "Profit & Loss Reporting",
    desc: "Know your actual profitability — not just sales numbers. Branch-wise and product-wise P&L at your fingertips.",
    points: [
      "Product & branch profitability",
      "Revenue analytics",
      "Business growth intelligence",
    ],
  },
  {
    icon: <CreditCardOutlined />,
    label: "PAYMENTS",
    title: "Customer Payment Tracking",
    desc: "Eliminate outstanding payment confusion with centralized receivables management, due reminders, and collection dashboards.",
    points: [
      "Outstanding invoice tracking",
      "Customer due reminders",
      "Credit management dashboard",
    ],
  },
];

const financeProblems = [
  "Billing errors from manual invoice creation",
  "GST calculation mistakes causing compliance issues",
  "Untracked expenses creating budget confusion",
  "Cash flow blindness leading to liquidity crises",
  "Scattered payment records slowing collections",
  "No real profitability visibility — only sales data",
];

const industries = [
  "Retail Businesses",
  "Healthcare",
  "Education",
  "Distribution",
  "Service Businesses",
  "Manufacturing",
];

const steps = [
  {
    num: "01",
    icon: "",
    title: "Generate GST-Ready Invoices",
    desc: "Create professional, tax-compliant invoices in seconds — with auto-calculated GST and multi-format support.",
  },
  {
    num: "02",
    icon: "",
    title: "Track All Expenses",
    desc: "Categorize and monitor every expense across departments, vendors, and operational categories in real time.",
  },
  {
    num: "03",
    icon: "",
    title: "Monitor Cash Flow",
    desc: "Get real-time dashboards showing incoming revenue, outstanding dues, and upcoming payment liabilities.",
  },
  {
    num: "04",
    icon: "",
    title: "Analyze Profitability",
    desc: "Run P&L reports by branch, product, or department to identify revenue leakages and growth opportunities.",
  },
];

export default function LandingFinance() {
  const navigate = useNavigate();
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  return (
    <>
      <Helmet>
        <title>
          Byposs Accounting & Billing – GST-Compliant Financial Software
        </title>
        <meta
          name="description"
          content="Automate invoicing, GST compliance, expense tracking, and cash flow monitoring with Byposs Finance."
        />
        <link rel="canonical" href="https://www.byposs.com/finance" />
      </Helmet>
      <div className="bg-orbs">
        <div className="orb orb1" />
        <div className="orb orb2" />
        <div className="orb orb3" />
        <div className="orb orb4" />
        <div className="orb orb5" />
      </div>

      <div className="page-wrap">
        {/* HERO */}
        <section
          className="hero"
          style={{ minHeight: "56vh", paddingBottom: 0, paddingTop: 140 }}
        >
          <div className="s-eyebrow" style={{ justifyContent: "center" }}>
            Accounting & Billing Software
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 920, margin: "12px auto 0" }}
          >
            Complete Financial Intelligence for{" "}
            <span className="grad">Growing Businesses</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 40 }}>
            Byposs Accounting & Billing automates invoicing, GST compliance,
            expense tracking, and cash flow monitoring — giving you real-time
            financial visibility from one cloud platform.
          </p>
          <div
            style={{
              display: "flex",
              gap: 16,
              justifyContent: "center",
              flexWrap: "wrap",
              marginBottom: 60,
            }}
          >
            <CTAButton label="View Pricing Plans" sub />
            <button className="btn-ghost" onClick={() => navigate("/contact")}>
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  background: "rgba(92,225,230,0.12)",
                  border: "1px solid rgba(92,225,230,0.28)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 9,
                  color: "var(--accent)",
                }}
              >
                ▶
              </span>
              Book a Live Demo
            </button>
          </div>
        </section>

        {/* STATS */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px" }}>
          <div
            className="stats-row"
            style={{ borderRadius: 24, overflow: "hidden", fontSize: 16 }}
          >
            {[
              { n: "GST", e: "", l: "Compliant Billing" },
              { n: "0", e: "", l: "Billing Errors" },
              { n: "100", e: "%", l: "Financial Visibility" },
              { n: "∞", e: "", l: "Transaction History" },
            ].map((s, i) => (
              <div key={i} className="stat">
                <div className="stat-n">
                  {s.n}
                  <em>{s.e}</em>
                </div>
                <div className="stat-l">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* PROBLEMS + IMAGE */}
        <section className="section">
          <div
            className="container"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 72,
              alignItems: "center",
            }}
          >
            <div>
              <div className="s-eyebrow">The Financial Gap</div>
              <h2 className="s-title">
                Most Businesses Grow <span>Financially Blind</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 24 }}
              >
                Knowing your sales number isn't knowing your business. Without
                real financial intelligence, revenue leakages go undetected
                until they become crises.
              </p>
              <ul
                style={{
                  padding: 0,
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {financeProblems.map((p, i) => (
                  <li
                    key={i}
                    style={{
                      fontSize: 14,
                      color: "rgba(210,200,255,0.80)",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      lineHeight: 1.7,
                      listStyle: "none",
                    }}
                  >
                    <span
                      style={{
                        color: "#ff9f43",
                        flexShrink: 0,
                        marginTop: 3,
                        fontSize: 13,
                      }}
                    >
                      ⚠
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <ImagePlaceholder label="Finance Dashboard Preview" />
          </div>
        </section>

        {/* FEATURES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Platform Features
            </div>
            <h2 className="s-title">
              Beyond Invoicing — <span>Full Financial Intelligence</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Every financial workflow your business needs, connected in one
              intelligent cloud platform.
            </p>
          </div>
          <div className="modules-grid">
            {featureCards.map((item, i) => (
              <div key={i} className="mc static-points-mc">
                <div className="mc-chip">{item.label}</div>
                <div className="mc-icon">
                  <GradIcon icon={item.icon} />
                </div>
                <div className="mc-title">{item.title}</div>
                <div className="mc-desc">{item.desc}</div>
                {item.points && (
                  <ul className="mc-pts">
                    {item.points.map((p, j) => (
                      <li key={j}>{p}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS - horizontal timeline */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              How It Works
            </div>
            <h2 className="s-title">
              From Invoice to <span>Profit Intelligence</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Four financial workflows that replace manual confusion with
              automated clarity.
            </p>
          </div>
          <div
            style={{
              maxWidth: 1050,
              margin: "0 auto",
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 16,
              padding: "0 24px",
            }}
          >
            {steps.map((s, i) => (
              <div
                key={i}
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(92,225,230,0.18)",
                  borderRadius: 24,
                  padding: "28px 22px",
                  textAlign: "center",
                  position: "relative",
                }}
              >
                <div style={{ fontSize: 36, marginBottom: 12 }}>{s.icon}</div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: "rgba(92,225,230,0.70)",
                    letterSpacing: "0.06em",
                    marginBottom: 10,
                  }}
                >
                  STEP {s.num}
                </div>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: "#fff",
                    marginBottom: 10,
                  }}
                >
                  {s.title}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    lineHeight: 1.7,
                    color: "rgba(210,200,255,0.70)",
                  }}
                >
                  {s.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* INDUSTRIES + RIGHT PANEL */}
        <section className="section">
          <div
            className="container"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 72,
              alignItems: "flex-start",
            }}
          >
            <div>
              <div className="s-eyebrow">Who It's For</div>
              <h2 className="s-title">
                Designed for <span>Every Industry</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 28 }}
              >
                From retail billing to hospital invoicing, from educational fee
                collection to manufacturing procurement accounting — Byposs
                handles every financial workflow.
              </p>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  marginBottom: 32,
                }}
              >
                {industries.map((ind, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "rgba(200,185,255,0.80)",
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(140,82,255,0.20)",
                      padding: "8px 16px",
                      borderRadius: 100,
                    }}
                  >
                    {ind}
                  </span>
                ))}
              </div>
              <CTAButton label="See Pricing" />
            </div>
            <div
              className="why-grid"
              style={{ gridTemplateColumns: "1fr 1fr", marginTop: 0 }}
            >
              {[
                {
                  icon: <BankOutlined />,
                  title: "Cloud Accounting",
                  desc: "Access your full financial system from any device, anywhere — real-time and secure.",
                },
                {
                  icon: <AuditOutlined />,
                  title: "GST-Ready",
                  desc: "Built specifically for Indian tax compliance — invoices, filing, and reporting included.",
                },
                {
                  icon: <RiseOutlined />,
                  title: "Connected Platform",
                  desc: "Links with CRM, ERP, inventory, and POS — one source of financial truth across operations.",
                },
                {
                  icon: <GlobalOutlined />,
                  title: "Multi-Branch Finance",
                  desc: "Track revenue, expenses, and profitability separately for every location or department.",
                },
              ].map((b, i) => (
                <div key={i} className="why-card">
                  <div className="why-icon">
                    <GradIcon icon={b.icon} />
                  </div>
                  <div className="why-title">{b.title}</div>
                  <div className="why-desc">{b.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Know Your Numbers.
              <br />
              Control Your Profitability.
            </h2>
            <p className="cta-s">
              Automate billing, track every expense, monitor cash flow in real
              time, and generate GST-compliant reports — all from one
              intelligent financial platform built for Indian businesses.
            </p>
            <div className="cta-acts">
              <CTAButton label="View Pricing Plans" sub href="/pricing" />
              {/* <button
                className="btn-ghost"
                onClick={() => navigate("/contact")}
              >
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    background: "rgba(92,225,230,0.12)",
                    border: "1px solid rgba(92,225,230,0.28)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 9,
                    color: "var(--accent)",
                  }}
                >
                  ▶
                </span>
                Book a Live Demo
              </button> */}
            </div>
            <p className="cta-note">
              No credit card required · GST-compliant · Setup in minutes
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
