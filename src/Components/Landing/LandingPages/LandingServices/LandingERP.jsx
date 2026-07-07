import React, { useEffect, useLayoutEffect } from "react";
import {
  BarChartOutlined,
  TeamOutlined,
  SyncOutlined,
  GlobalOutlined,
  PlayCircleOutlined,
  ApiOutlined,
  ApartmentOutlined,
  SettingOutlined,
  SafetyCertificateOutlined,
  BranchesOutlined,
  CloudOutlined,
  ControlOutlined,
  FundOutlined,
  RocketOutlined,
  ArrowRightOutlined,
  PartitionOutlined,
  DeploymentUnitOutlined,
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
    //     "linear-gradient(135deg,rgba(140,82,255,0.15),rgba(56,182,255,0.12))",
    //   borderRadius: 20,
    //   border: "1px solid rgba(140,82,255,0.20)",
    //   display: "flex",
    //   alignItems: "center",
    //   justifyContent: "center",
    //   color: "rgba(180,160,255,0.35)",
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

const modules = [
  {
    icon: <FundOutlined />,
    label: "FINANCE",
    title: "Financial Management",
    desc: "Centralize revenue tracking, expenses, P&L, and cash flow across all departments and branches with GST-ready workflows.",
    points: [
      "Multi-branch finance visibility",
      "Automated accounting entries",
      "Department-wise financial reporting",
    ],
  },
  {
    icon: <DeploymentUnitOutlined />,
    label: "PROCUREMENT",
    title: "Procurement & Vendor Management",
    desc: "Automate purchasing workflows, approval chains, and supplier coordination to cut costs and speed cycles.",
    points: [
      "Purchase order automation",
      "Supplier performance tracking",
      "Procurement analytics",
    ],
  },
  {
    icon: <BranchesOutlined />,
    label: "MULTI-BRANCH",
    title: "Multi-Branch Operations",
    desc: "Centralized dashboards for all locations — monitor inventory, staff, finance, and performance from one screen.",
    points: [
      "Branch-wise dashboards",
      "Unified operational monitoring",
      "Real-time branch analytics",
    ],
  },
  {
    icon: <ApartmentOutlined />,
    label: "WORKFLOW",
    title: "Project & Workflow Automation",
    desc: "Automate approvals, task assignments, deadlines, and cross-department coordination — no more WhatsApp workflows.",
    points: [
      "Workflow automation engine",
      "Approval chains & escalations",
      "Department coordination",
    ],
  },
  {
    icon: <ControlOutlined />,
    label: "ASSETS",
    title: "Resource & Asset Management",
    desc: "Track company assets, equipment allocation, utilization rates, and maintenance schedules in real time.",
    points: [
      "Asset tracking & allocation",
      "Maintenance scheduling",
      "Resource utilization analytics",
    ],
  },
  {
    icon: <BarChartOutlined />,
    label: "INTELLIGENCE",
    title: "ERP Analytics & BI",
    desc: "Real-time enterprise dashboards showing operational performance, revenue forecasting, and department efficiency.",
    points: [
      "Operational performance reports",
      "Growth forecasting",
      "Department analytics",
    ],
  },
];

const problems = [
  {
    icon: "",
    title: "Data Silos",
    desc: "Finance, inventory, HR, and sales running on disconnected systems with no unified view.",
  },
  {
    icon: "",
    title: "Delayed Approvals",
    desc: "Manual approval workflows on WhatsApp causing operational bottlenecks daily.",
  },
  {
    icon: "",
    title: "Duplicate Work",
    desc: "Teams re-entering the same data across multiple tools, wasting hours every week.",
  },
  {
    icon: "",
    title: "Poor Visibility",
    desc: "Management making decisions on assumptions instead of real-time operational data.",
  },
];

const connectedWith = [
  "CRM",
  "HRMS",
  "Inventory",
  "Accounting",
  "Billing",
  "POS",
  "Manufacturing",
  "Automation",
];

export default function LandingERP() {
  const navigate = useNavigate();
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  return (
    <>
      <Helmet>
        <title>Byposs ERP – One System to Run Your Entire Business</title>
        <meta
          name="description"
          content="Byposs ERP connects finance, procurement, inventory, HR, and workflows into one centralized cloud platform."
        />
        <link rel="canonical" href="https://www.byposs.com/erp" />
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
            ERP Software
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 920, margin: "12px auto 0" }}
          >
            One System to Run Your <span className="grad">Entire Business</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 40 }}>
            Byposs ERP connects finance, operations, procurement, inventory, HR,
            and workflows into one centralized cloud platform — replacing
            disconnected tools with operational clarity.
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
              { n: "8+", e: "", l: "Integrated Modules" },
              { n: "∞", e: "", l: "Branches Supported" },
              { n: "100", e: "%", l: "Cloud-Based" },
              { n: "0", e: "", l: "Data Silos" },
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

        {/* PROBLEMS */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              The Problem
            </div>
            <h2 className="s-title">
              Disconnected Systems <span>Kill Business Growth</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 50px" }}>
              Most businesses operate with Excel sheets, separate tools, and
              WhatsApp-based approvals. As they scale, this creates operational
              chaos.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: 20,
                maxWidth: 860,
                margin: "0 auto",
              }}
            >
              {problems.map((p, i) => (
                <div
                  key={i}
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,100,100,0.15)",
                    borderRadius: 20,
                    padding: "26px 24px",
                    textAlign: "left",
                  }}
                >
                  <div style={{ fontSize: 28, marginBottom: 12 }}>{p.icon}</div>
                  <div
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#fff",
                      marginBottom: 8,
                    }}
                  >
                    {p.title}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      lineHeight: 1.7,
                      color: "rgba(210,200,255,0.70)",
                    }}
                  >
                    {p.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MODULES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              ERP Modules
            </div>
            <h2 className="s-title">
              Every Department. <span>One Platform.</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Modular architecture means you activate what you need — and every
              module connects natively with the rest.
            </p>
          </div>
          <div className="modules-grid">
            {modules.map((item, i) => (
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

        {/* CONNECTED ECOSYSTEM */}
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
              <div className="s-eyebrow">The Byposs Difference</div>
              <h2 className="s-title">
                Not Just ERP — A Complete <span>Business OS</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 24 }}
              >
                Traditional ERP systems are expensive, complex, and built only
                for enterprises. Byposs ERP is cloud-first, modular, and
                startup-to-enterprise ready.
              </p>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 32 }}
              >
                Most importantly, it connects natively with every other Byposs
                module — creating a true Business Operating System instead of
                isolated software.
              </p>
              <div
                style={{
                  marginBottom: 16,
                  fontSize: 13,
                  fontWeight: 700,
                  color: "rgba(180,160,255,0.70)",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                Connected With
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  marginBottom: 32,
                }}
              >
                {connectedWith.map((item, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: "rgba(180,240,245,0.92)",
                      background: "rgba(92,225,230,0.08)",
                      border: "1px solid rgba(92,225,230,0.22)",
                      padding: "7px 14px",
                      borderRadius: 100,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <CTAButton label="See Pricing" />
            </div>
            <ImagePlaceholder label="ERP Control Center Preview" />
          </div>
        </section>

        {/* INDUSTRIES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Industry Coverage
            </div>
            <h2 className="s-title">
              Built for Every <span>Industry & Scale</span>
            </h2>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                justifyContent: "center",
                marginTop: 40,
              }}
            >
              {[
                "Manufacturing",
                "Retail Chains",
                "Healthcare",
                "Education",
                "Logistics",
                "Enterprises",
                "SMBs",
                "Startups",
              ].map((ind, i) => (
                <div
                  key={i}
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(140,82,255,0.20)",
                    borderRadius: 16,
                    padding: "16px 24px",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "rgba(210,200,255,0.85)",
                  }}
                >
                  {ind}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Replace Disconnected Tools.
              <br />
              Run Everything from One Platform.
            </h2>
            <p className="cta-s">
              Centralize finance, operations, procurement, inventory, and HR —
              and connect every department into one intelligent, cloud-based ERP
              built for modern businesses.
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
              No credit card required · Setup in minutes · Cancel anytime
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
