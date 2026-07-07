import React, { useLayoutEffect } from "react";
import {
  BarChartOutlined,
  TeamOutlined,
  SyncOutlined,
  GlobalOutlined,
  PlayCircleOutlined,
  ApiOutlined,
  BarcodeOutlined,
  AlertOutlined,
  ShopOutlined,
  DeploymentUnitOutlined,
  BoxPlotOutlined,
  ArrowRightOutlined,
  DatabaseOutlined,
  PartitionOutlined,
  DashboardOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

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
      //     "linear-gradient(135deg,rgba(56,182,255,0.12),rgba(140,82,255,0.18))",
      //   borderRadius: 20,
      //   border: "1px solid rgba(56,182,255,0.20)",
      //   display: "flex",
      //   alignItems: "center",
      //   justifyContent: "center",
      //   color: "rgba(160,200,255,0.35)",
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
    icon: <SyncOutlined />,
    label: "REAL-TIME",
    title: "Live Stock Tracking",
    desc: "Every stock movement — purchase, sale, transfer, return — updates instantly across all warehouses and counters.",
    points: [
      "Live inventory dashboards",
      "Multi-location visibility",
      "Stock movement history",
    ],
  },
  {
    icon: <DeploymentUnitOutlined />,
    label: "WAREHOUSE",
    title: "Multi-Warehouse Management",
    desc: "Centralize operations across all storage locations. Track transfers, dispatch, and warehouse-level analytics.",
    points: [
      "Internal stock transfers",
      "Dispatch tracking",
      "Product location mapping",
    ],
  },
  {
    icon: <BarcodeOutlined />,
    label: "BARCODE",
    title: "Barcode & QR Code Tracking",
    desc: "Scan products for instant identification, faster billing, and accurate stock operations with zero manual errors.",
    points: [
      "Barcode scanning integration",
      "Fast product search",
      "Billing system integration",
    ],
  },
  {
    icon: <AlertOutlined />,
    label: "ALERTS",
    title: "Low Stock & Expiry Alerts",
    desc: "Automated notifications before stock runs out or products expire — preventing lost sales and compliance issues.",
    points: [
      "Low stock notifications",
      "Expiry & batch alerts",
      "Overstock warnings",
    ],
  },
  {
    icon: <BoxPlotOutlined />,
    label: "BATCH",
    title: "Batch & Expiry Management",
    desc: "Essential for healthcare, FMCG, and distribution — track every batch and expiry cycle automatically.",
    points: [
      "Batch-wise stock tracking",
      "Product recall support",
      "Pharma & food compliance",
    ],
  },
  {
    icon: <BarChartOutlined />,
    label: "ANALYTICS",
    title: "Inventory Intelligence",
    desc: "Identify fast-moving products, dead stock, and profitability trends with real-time analytics dashboards.",
    points: [
      "Fast vs slow-moving reports",
      "Dead stock analysis",
      "Inventory valuation",
    ],
  },
];

const industries = [
  {
    icon: <ShopOutlined />,
    name: "Retail",
    desc: "Fashion, electronics, supermarkets",
  },
  {
    icon: <DatabaseOutlined />,
    name: "Healthcare",
    desc: "Hospitals, pharmacies, clinics",
  },
  {
    icon: <PartitionOutlined />,
    name: "Manufacturing",
    desc: "Production, factories, supply chains",
  },
  {
    icon: <DeploymentUnitOutlined />,
    name: "Distribution",
    desc: "FMCG, wholesale, logistics",
  },
  {
    icon: <GlobalOutlined />,
    name: "eCommerce",
    desc: "Online stores, multi-channel",
  },
  {
    icon: <DashboardOutlined />,
    name: "Enterprises",
    desc: "Multi-branch, large-scale ops",
  },
];

const steps = [
  {
    num: "01",
    title: "Connect All Stock Points",
    desc: "Link every warehouse, retail counter, and storage location to one unified inventory system in real time.",
  },
  {
    num: "02",
    title: "Track Every Movement",
    desc: "Every purchase, sale, transfer, and return auto-updates stock levels across all locations instantly.",
  },
  {
    num: "03",
    title: "Set Alerts & Automation",
    desc: "Configure low stock thresholds, expiry alerts, and reorder triggers to prevent shortages before they happen.",
  },
  {
    num: "04",
    title: "Analyze & Optimize",
    desc: "Use inventory intelligence to reduce dead stock, improve procurement, and maximize product profitability.",
  },
];

export default function LandingInventory() {
const navigate = useNavigate();
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  return (
    <>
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
            Inventory Management
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 920, margin: "12px auto 0" }}
          >
            Real-Time Stock Control Across{" "}
            <span className="grad">Every Warehouse & Location</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 40 }}>
            Byposs Inventory Management eliminates stock confusion, prevents
            shortages, and gives complete supply chain visibility — all from one
            cloud-based platform.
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
            <button className="btn-ghost"
          onClick={() => navigate("/contact")}>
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
              { n: "100", e: "%", l: "Real-Time Sync" },
              { n: "∞", e: "", l: "Warehouses Managed" },
              { n: "0", e: "", l: "Stock Mismatch Errors" },
              { n: "5+", e: "", l: "Industries Served" },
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

        {/* PROBLEM + IMAGE */}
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
            <ImagePlaceholder label="Inventory Dashboard Preview" />
            <div>
              <div className="s-eyebrow">The Core Problem</div>
              <h2 className="s-title">
                Inventory Chaos <span>Kills Profitability</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 24 }}
              >
                Most businesses manage stock with Excel sheets, manual
                registers, and WhatsApp updates. As they grow, this creates
                stock mismatches, missed deliveries, and revenue leakage.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {[
                  "Stock mismatches",
                  "Manual entry errors",
                  "No expiry tracking",
                  "Delayed dispatch",
                  "Dead stock losses",
                  "Missing low-stock alerts",
                ].map((t, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: "rgba(255,180,180,0.85)",
                      background: "rgba(255,100,100,0.08)",
                      border: "1px solid rgba(255,100,100,0.20)",
                      padding: "7px 14px",
                      borderRadius: 100,
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Core Features
            </div>
            <h2 className="s-title">
              Smart Inventory Built for <span>Operational Control</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              From barcode scanning to batch tracking — every feature solves a
              real warehouse problem.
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

        {/* HOW IT WORKS */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              How It Works
            </div>
            <h2 className="s-title">
              From Manual Chaos to <span>Automated Clarity</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Four steps to complete inventory control across your entire
              operation.
            </p>
          </div>
          <div
            style={{
              maxWidth: 900,
              margin: "0 auto",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 20,
              padding: "0 24px",
            }}
          >
            {steps.map((s, i) => (
              <div
                key={i}
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(56,182,255,0.18)",
                  borderRadius: 24,
                  padding: "28px 26px",
                  backdropFilter: "blur(12px)",
                }}
              >
                <div
                  style={{
                    fontSize: 36,
                    fontWeight: 800,
                    color: "rgba(56,182,255,0.25)",
                    marginBottom: 12,
                    lineHeight: 1,
                  }}
                >
                  {s.num}
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: "#fff",
                    marginBottom: 10,
                  }}
                >
                  {s.title}
                </div>
                <div
                  style={{
                    fontSize: 14,
                    lineHeight: 1.8,
                    color: "rgba(210,200,255,0.78)",
                  }}
                >
                  {s.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* INDUSTRIES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Industries We Serve
            </div>
            <h2 className="s-title">
              Built for Every <span>Business Type</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 50px" }}>
              Whether you run a single store or a multi-warehouse distribution
              network, Byposs scales to your needs.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 20,
                maxWidth: 900,
                margin: "0 auto",
              }}
            >
              {industries.map((ind, i) => (
                <div
                  key={i}
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(140,82,255,0.18)",
                    borderRadius: 20,
                    padding: "28px 24px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: 28, marginBottom: 12 }}>
                    <GradIcon icon={ind.icon} />
                  </div>
                  <div
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#fff",
                      marginBottom: 6,
                    }}
                  >
                    {ind.name}
                  </div>
                  <div
                    style={{ fontSize: 13, color: "rgba(200,185,255,0.60)" }}
                  >
                    {ind.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              End Stock Confusion.
              <br />
              Start Inventory Intelligence.
            </h2>
            <p className="cta-s">
              Get real-time visibility across every warehouse, automate
              low-stock alerts, and connect inventory directly with billing,
              ERP, and procurement — all in one platform.
            </p>
            <div className="cta-acts">
              <CTAButton label="View Pricing Plans" sub href="/pricing" />
              {/* <button className="btn-ghost"
          onClick={() => navigate("/contact")}>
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
              No credit card required · Setup in minutes · Cancel anytime
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
