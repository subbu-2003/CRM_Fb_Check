import React, { useLayoutEffect } from "react";
import {
  TeamOutlined,
  PlayCircleOutlined,
  UserOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  CalendarOutlined,
  TrophyOutlined,
  GlobalOutlined,
  BranchesOutlined,
  ArrowRightOutlined,
  FileSearchOutlined,
  RiseOutlined,
  BarChartOutlined,
  CheckSquareOutlined,
  SolutionOutlined,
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
    //     "linear-gradient(135deg,rgba(140,82,255,0.12),rgba(92,225,230,0.10))",
    //   borderRadius: 20,
    //   border: "1px solid rgba(140,82,255,0.18)",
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

const featureCards = [
  {
    icon: <UserOutlined />,
    label: "EMPLOYEE DB",
    title: "Centralized Employee Database",
    desc: "Manage complete employee profiles, documents, designations, departments, and lifecycle records in one secure system.",
    points: [
      "Digital employee records & documents",
      "Department & role management",
      "Employee lifecycle tracking",
    ],
  },
  {
    icon: <ClockCircleOutlined />,
    label: "ATTENDANCE",
    title: "Smart Attendance Tracking",
    desc: "Eliminate proxy attendance and manual registers with automated shift scheduling, late tracking, and overtime calculation.",
    points: [
      "Shift scheduling & tracking",
      "Late entry & overtime calculation",
      "Mobile attendance support",
    ],
  },
  {
    icon: <DollarOutlined />,
    label: "PAYROLL",
    title: "Automated Payroll Processing",
    desc: "Attendance-linked payroll with automatic salary calculations, deductions, incentives, and professional payslip generation.",
    points: [
      "Attendance-linked salary processing",
      "Incentive & bonus management",
      "Payslip generation & reporting",
    ],
  },
  {
    icon: <CalendarOutlined />,
    label: "LEAVE",
    title: "Leave Management System",
    desc: "Digital leave requests, automated approvals, leave balance tracking, and workforce availability planning.",
    points: [
      "Leave request & approval workflows",
      "Leave balance tracking",
      "Department availability dashboard",
    ],
  },
  {
    icon: <SolutionOutlined />,
    label: "RECRUITMENT",
    title: "Recruitment & Onboarding",
    desc: "Streamline hiring with candidate pipelines, interview scheduling, and automated employee onboarding workflows.",
    points: [
      "Candidate database & tracking",
      "Interview scheduling",
      "Employee onboarding automation",
    ],
  },
  {
    icon: <BarChartOutlined />,
    label: "PERFORMANCE",
    title: "Productivity & Performance Tracking",
    desc: "Monitor employee performance, track KPIs, and generate department-level productivity reports with real data.",
    points: [
      "Employee KPI tracking",
      "Department performance reports",
      "Workforce efficiency dashboards",
    ],
  },
];

const hrProblems = [
  {
    emoji: "",
    issue: "Manual attendance registers",
    impact: "Proxy attendance & payroll errors",
  },
  {
    emoji: "",
    issue: "Manual salary calculations",
    impact: "Payment mistakes & delayed processing",
  },
  {
    emoji: "",
    issue: "WhatsApp leave approvals",
    impact: "Leave confusion & attendance mismatches",
  },
  {
    emoji: "",
    issue: "Paper-based employee files",
    impact: "Lost data when employees leave",
  },
  {
    emoji: "",
    issue: "No performance tracking",
    impact: "Productivity drops go undetected",
  },
  {
    emoji: "",
    issue: "No multi-branch HR control",
    impact: "Inconsistent workforce management",
  },
];

const lifecycle = [
  {
    stage: "Recruit",
    icon: "",
    desc: "Find, track, and hire the right candidates with structured pipelines.",
  },
  {
    stage: "Onboard",
    icon: "",
    desc: "Automate documentation, system access, and onboarding workflows.",
  },
  {
    stage: "Manage",
    icon: "",
    desc: "Track attendance, process leaves, and run payroll automatically.",
  },
  {
    stage: "Grow",
    icon: "",
    desc: "Monitor performance, assign goals, and develop your workforce.",
  },
  {
    stage: "Retain",
    icon: "",
    desc: "Use analytics to identify high performers and prevent attrition.",
  },
];

export default function LandingHRMS() {
  const navigate = useNavigate();
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  return (
    <>
      <Helmet>
        <title>
          Byposs HRMS – Manage Your Entire Workforce from One Platform
        </title>
        <meta
          name="description"
          content="Byposs HRMS automates attendance, payroll, leave management, recruitment, and performance tracking."
        />
        <link rel="canonical" href="https://www.byposs.com/hrms" />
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
            HRMS Software
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 920, margin: "12px auto 0" }}
          >
            Manage Your Entire Workforce from{" "}
            <span className="grad">One Cloud Platform</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 40 }}>
            Byposs HRMS automates attendance, payroll, leave management,
            recruitment, and performance tracking — replacing manual HR chaos
            with intelligent workforce operations.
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
              { n: "0", e: "", l: "Payroll Errors" },
              { n: "∞", e: "", l: "Employees Managed" },
              { n: "100", e: "%", l: "Attendance Accuracy" },
              { n: "Multi", e: "", l: "Branch HR Control" },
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

        {/* PROBLEMS GRID */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              The HR Crisis
            </div>
            <h2 className="s-title">
              Manual HR Costs You More <span>Than You Think</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 50px" }}>
              As your team grows, every manual HR process becomes an expensive,
              time-consuming liability.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3,1fr)",
                gap: 16,
                maxWidth: 960,
                margin: "0 auto",
              }}
            >
              {hrProblems.map((p, i) => (
                <div
                  key={i}
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,150,50,0.15)",
                    borderRadius: 20,
                    padding: "24px 20px",
                    textAlign: "left",
                  }}
                >
                  <div style={{ fontSize: 26, marginBottom: 10 }}>
                    {p.emoji}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: "#fff",
                      marginBottom: 6,
                    }}
                  >
                    {p.issue}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "rgba(255,180,120,0.75)",
                      lineHeight: 1.6,
                    }}
                  >
                    → {p.impact}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              HRMS Modules
            </div>
            <h2 className="s-title">
              Complete Workforce Intelligence <span>Built In</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Every HR module connects natively — attendance drives payroll,
              recruitment flows into onboarding, performance informs decisions.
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

        {/* EMPLOYEE LIFECYCLE */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Employee Lifecycle
            </div>
            <h2 className="s-title">
              Manage Every Stage of the <span>Employee Journey</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 50px" }}>
              From first interview to long-term retention — Byposs HRMS covers
              the complete employee lifecycle.
            </p>
          </div>
          <div
            style={{
              maxWidth: 1050,
              margin: "0 auto",
              display: "flex",
              gap: 12,
              padding: "0 24px",
              overflowX: "auto",
            }}
          >
            {lifecycle.map((item, i) => (
              <div
                key={i}
                style={{
                  flex: "1 1 0",
                  minWidth: 160,
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(140,82,255,0.20)",
                  borderRadius: 22,
                  padding: "28px 20px",
                  textAlign: "center",
                  position: "relative",
                }}
              >
                {i < lifecycle.length - 1 && (
                  <div
                    style={{
                      position: "absolute",
                      right: -18,
                      top: "50%",
                      transform: "translateY(-50%)",
                      fontSize: 20,
                      color: "rgba(140,82,255,0.45)",
                      zIndex: 2,
                    }}
                  >
                    →
                  </div>
                )}
                <div style={{ fontSize: 32, marginBottom: 14 }}>
                  {item.icon}
                </div>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 800,
                    color: "var(--accent)",
                    marginBottom: 10,
                  }}
                >
                  {item.stage}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    lineHeight: 1.7,
                    color: "rgba(210,200,255,0.70)",
                  }}
                >
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* IMAGE + COMMITMENT */}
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
            <ImagePlaceholder label="HRMS Dashboard Preview" />
            <div>
              <div className="s-eyebrow">Multi-Branch HR</div>
              <h2 className="s-title">
                One HR System for <span>Every Location</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                Businesses with multiple branches struggle with inconsistent HR
                processes, separate attendance systems, and payroll confusion
                across locations.
              </p>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 32 }}
              >
                Byposs HRMS centralizes all workforce operations — manage
                employees across every branch from one dashboard with
                branch-level permissions and unified reporting.
              </p>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  marginBottom: 32,
                }}
              >
                {[
                  "Retail",
                  "Healthcare",
                  "Education",
                  "Manufacturing",
                  "Enterprises",
                  "SMBs",
                ].map((t, i) => (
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
                    {t}
                  </span>
                ))}
              </div>
              <CTAButton label="See Pricing" />
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Automate HR Operations.
              <br />
              Empower Your Workforce.
            </h2>
            <p className="cta-s">
              Replace attendance registers, manual payroll, and WhatsApp leave
              approvals with one intelligent workforce management platform —
              built for growing teams of every size.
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
              No credit card required · Multi-branch ready · Cancel anytime
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
