import React, { useLayoutEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ThunderboltOutlined,
  InboxOutlined,
  ApartmentOutlined,
  BarChartOutlined,
  TeamOutlined,
  AppstoreOutlined,
  RiseOutlined,
  CustomerServiceOutlined,
  AimOutlined,
  SyncOutlined,
  SafetyCertificateOutlined,
  GlobalOutlined,
  PlayCircleOutlined,
  ApiOutlined,
  WhatsAppOutlined,
  FunnelPlotOutlined,
  LineChartOutlined,
  BranchesOutlined,
  ArrowRightOutlined,
} from "@ant-design/icons";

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
      style={{
        minHeight: 200,
        background:
          "linear-gradient(135deg,rgba(92,225,230,0.12),rgba(140,82,255,0.18))",
        borderRadius: 20,
        border: "1px solid rgba(140,82,255,0.20)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "rgba(180,160,255,0.35)",
        fontSize: 13,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        marginBottom: 16,
      }}
    >
      {label}
    </div>
    <div style={{ textAlign: "center" }}>
      <CTAButton label="Choose Your Solution" />
    </div>
  </div>
);

const featureCards = [
  {
    icon: <InboxOutlined />,
    label: "LEAD CAPTURE",
    title: "Omnichannel Lead Capture",
    desc: "Capture leads from WhatsApp, Facebook, Instagram, website forms, and calls automatically into one centralized dashboard.",
    points: [
      "Auto-import from all digital channels",
      "Duplicate detection built-in",
      "Instant lead assignment to teams",
    ],
  },
  {
    icon: <FunnelPlotOutlined />,
    label: "PIPELINE",
    title: "Visual Sales Pipeline",
    desc: "Track every customer journey through drag-and-drop stages — from first inquiry to closed deal.",
    points: [
      "Customizable pipeline stages",
      "Deal value & forecasting",
      "Priority tagging & conversion analytics",
    ],
  },
  {
    icon: <WhatsAppOutlined />,
    label: "WHATSAPP CRM",
    title: "WhatsApp Business Integration",
    desc: "Convert WhatsApp conversations into structured CRM workflows — shared team inbox, chat history, and automated follow-ups.",
    points: [
      "Shared team inbox",
      "Customer chat history",
      "Automated WhatsApp responses",
    ],
  },
  {
    icon: <ApartmentOutlined />,
    label: "AUTOMATION",
    title: "Automated Follow-Up System",
    desc: "Never miss a follow-up again. Smart reminders, escalation alerts, and task notifications keep every lead moving.",
    points: [
      "Automated reminders & escalations",
      "Daily pending follow-up dashboard",
      "Workflow automation engine",
    ],
  },
  {
    icon: <BarChartOutlined />,
    label: "ANALYTICS",
    title: "CRM Analytics & BI",
    desc: "Real-time dashboards showing lead sources, conversion trends, sales performance, and revenue forecasting.",
    points: [
      "Sales team performance reports",
      "Lead source analytics",
      "Revenue forecasting",
    ],
  },
  {
    icon: <TeamOutlined />,
    label: "MULTI-BRANCH",
    title: "Multi-Team & Branch Management",
    desc: "Centralized CRM management across multiple locations with role-based permissions and branch-level visibility.",
    points: [
      "Branch-wise dashboards",
      "Role-based access control",
      "Unified reporting",
    ],
  },
];

const steps = [
  {
    num: "01",
    title: "Centralize All Leads",
    desc: "Pull leads from every channel — Facebook, WhatsApp, website, calls — into one dashboard automatically.",
  },
  {
    num: "02",
    title: "Assign & Pipeline",
    desc: "Auto-assign leads to team members, set stages, and track every opportunity through the visual sales funnel.",
  },
  {
    num: "03",
    title: "Automate Follow-Ups",
    desc: "Set reminders, trigger workflows, and ensure every customer gets timely communication.",
  },
  {
    num: "04",
    title: "Analyze & Optimize",
    desc: "Monitor conversion rates, identify bottlenecks, and forecast revenue with real-time analytics.",
  },
  {
    num: "05",
    title: "Scale Operations",
    desc: "Add branches, teams, and integrations as your business grows — your data carries over seamlessly.",
  },
];

const problems = [
  "Leads scattered across WhatsApp, Facebook, and calls",
  "Sales teams forget follow-ups costing revenue",
  "No centralized customer conversation history",
  "Managers can't track team performance",
  "Multiple staff contacting the same customer",
  "Old customer data lost when staff leaves",
];

const solutions = [
  {
    icon: <CustomerServiceOutlined />,
    title: "360° Customer View",
    text: "Complete customer history, interactions, documents, and purchase records in one place.",
  },
  {
    icon: <BranchesOutlined />,
    title: "Smart Lead Routing",
    text: "Auto-assign leads based on territory, product, or availability rules.",
  },
  {
    icon: <LineChartOutlined />,
    title: "Revenue Forecasting",
    text: "Predict monthly sales with pipeline value and conversion trend analysis.",
  },
  {
    icon: <GlobalOutlined />,
    title: "Cloud-Based Access",
    text: "Manage your CRM from any device, anywhere — with enterprise-grade security.",
  },
];

export default function LandingCRM() {
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>Byposs CRM – Capture, Manage & Convert Every Customer</title>
        <meta
          name="description"
          content="Byposs CRM centralizes leads, pipelines, and customer communication — WhatsApp, email, and analytics in one platform."
        />
        <link rel="canonical" href="https://www.byposs.com/crm" />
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
            CRM Software
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 900, margin: "12px auto 0" }}
          >
            One Platform to <span className="grad">Capture, Manage</span> &
            Convert Every Customer
          </h1>
          <p className="hero-sub" style={{ marginBottom: 40 }}>
            Byposs CRM centralizes every lead and customer interaction into one
            intelligent cloud platform — eliminating scattered data, missed
            follow-ups, and lost revenue.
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
              { n: "7+", e: "", l: "Lead Sources Integrated" },
              { n: "360", e: "°", l: "Customer View" },
              { n: "0", e: " Leads", l: "Lost to Follow-Up" },
              { n: "∞", e: "", l: "Scalable Branches" },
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

        {/* THE PROBLEM */}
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
              <div className="s-eyebrow">The Real Problem</div>
              <h2 className="s-title">
                Why Businesses Lose <span>Revenue Every Day</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 28 }}
              >
                Most businesses lose customers not because their product is bad
                — but because they fail to manage customer communication
                systematically.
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
                {problems.map((p, i) => (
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
                        color: "#ff6b6b",
                        flexShrink: 0,
                        marginTop: 3,
                        fontSize: 13,
                      }}
                    >
                      ✕
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            {/* <ImagePlaceholder label="CRM Dashboard Preview" /> */}
          </div>
        </section>

        {/* FEATURES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Platform Features
            </div>
            <h2 className="s-title">
              Complete CRM Built for <span>Real Sales Teams</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Every feature is designed around the real operational challenges
              Indian sales teams face daily.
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
              From Scattered Leads to <span>Closed Deals</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              A structured workflow that converts chaos into a repeatable,
              scalable sales engine.
            </p>
          </div>
          <div
            style={{
              maxWidth: 900,
              margin: "0 auto",
              display: "flex",
              flexDirection: "column",
              gap: 24,
              padding: "0 24px",
            }}
          >
            {steps.map((s, i) => (
              <React.Fragment key={i}>
                <div
                  style={{
                    display: "flex",
                    gap: 22,
                    alignItems: "flex-start",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(56,182,255,0.18)",
                    borderRadius: 24,
                    padding: "26px 24px",
                    backdropFilter: "blur(12px)",
                  }}
                >
                  <div
                    style={{
                      minWidth: 72,
                      height: 72,
                      borderRadius: "50%",
                      background:
                        "linear-gradient(135deg, rgba(56,182,255,0.22), rgba(140,82,255,0.22))",
                      border: "1px solid rgba(56,182,255,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 24,
                      fontWeight: 800,
                      color: "var(--accent)",
                      flexShrink: 0,
                    }}
                  >
                    {s.num}
                  </div>
                  <div style={{ textAlign: "left" }}>
                    <div
                      style={{
                        fontSize: 20,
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
                </div>
                {i !== steps.length - 1 && (
                  <div
                    style={{
                      textAlign: "center",
                      fontSize: 34,
                      color: "rgba(56,182,255,0.7)",
                      marginTop: -6,
                      marginBottom: -6,
                      fontWeight: 700,
                    }}
                  >
                    ↓
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* SOLUTIONS GRID */}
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
              <div className="s-eyebrow">Why Byposs CRM</div>
              <h2 className="s-title">
                Not Just a Sales Tool — <span>A Growth Engine</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                Unlike traditional CRMs that only track contacts, Byposs
                connects CRM with ERP, billing, inventory, HRMS, and workflow
                automation — creating a complete Business Operating System.
              </p>
              <p className="s-sub" style={{ maxWidth: "100%" }}>
                From retail to healthcare, from startups to enterprises — Byposs
                CRM scales with your growth at every stage.
              </p>
              <div style={{ marginTop: 32 }}>
                <CTAButton label="See Pricing" />
              </div>
            </div>
            <div
              className="why-grid"
              style={{ gridTemplateColumns: "1fr 1fr", marginTop: 0 }}
            >
              {solutions.map((b, i) => (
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
              Stop Losing Leads.
              <br />
              Start Closing More.
            </h2>
            <p className="cta-s">
              Centralize your leads, automate follow-ups, and track every
              customer interaction — all from one intelligent CRM platform built
              for growing Indian businesses.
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
