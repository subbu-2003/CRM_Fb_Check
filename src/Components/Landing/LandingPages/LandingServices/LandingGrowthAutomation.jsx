import React, { useLayoutEffect } from "react";
import {
  ThunderboltOutlined,
  PlayCircleOutlined,
  ArrowRightOutlined,
  RocketOutlined,
  SyncOutlined,
  ApartmentOutlined,
  ApiOutlined,
  BarChartOutlined,
  RiseOutlined,
  GlobalOutlined,
  BulbOutlined,
  PartitionOutlined,
  DeploymentUnitOutlined,
  FundOutlined,
  InteractionOutlined,
  NodeIndexOutlined,
  RadarChartOutlined,    
  SortAscendingOutlined,     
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
      //     "linear-gradient(135deg,rgba(140,82,255,0.15),rgba(56,182,255,0.15))",
      //   borderRadius: 20,
      //   border: "1px solid rgba(140,82,255,0.22)",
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

const automationPillars = [
  {
    icon: <SyncOutlined />,
    label: "WORKFLOW",
    title: "Workflow Automation Engine",
    desc: "Automate repetitive tasks, approval chains, and department handoffs — eliminating manual bottlenecks that slow operations.",
    points: [
      "Multi-step workflow builders",
      "Cross-department automation",
      "Approval chain automation",
    ],
  },
  {
    icon: <ApartmentOutlined />,
    label: "LEAD & SALES",
    title: "Sales Pipeline Automation",
    desc: "Auto-assign leads, trigger follow-up sequences, and move opportunities through stages without manual intervention.",
    points: [
      "Automated lead assignment",
      "Follow-up sequence triggers",
      "Pipeline stage automation",
    ],
  },
  {
    icon: <ApiOutlined />,
    label: "INTEGRATIONS",
    title: "Cross-Platform Integration",
    desc: "Connect CRM, ERP, inventory, billing, and HRMS into one seamless operational ecosystem with zero data silos.",
    points: [
      "CRM ↔ ERP data sync",
      "Billing ↔ inventory automation",
      "Real-time cross-module updates",
    ],
  },
  {
    icon: <BarChartOutlined />,
    label: "ANALYTICS",
    title: "Growth Intelligence Dashboards",
    desc: "Real-time dashboards tracking KPIs, revenue trends, conversion rates, and operational performance across the business.",
    points: [
      "Revenue forecasting",
      "Lead-to-closure analytics",
      "Department KPI tracking",
    ],
  },
  {
    icon: <InteractionOutlined />,
    label: "COMMUNICATION",
    title: "Automated Customer Communication",
    desc: "Trigger personalized WhatsApp messages, email notifications, and reminders based on customer actions or time triggers.",
    points: [
      "WhatsApp automation",
      "Email & SMS triggers",
      "Customer journey sequences",
    ],
  },
  {
    icon: <FundOutlined />,
    label: "REPORTING",
    title: "Automated Business Reporting",
    desc: "Schedule and auto-generate daily, weekly, and monthly reports — delivered to managers without manual compilation.",
    points: [
      "Scheduled report generation",
      "Multi-department reports",
      "Executive dashboards auto-sent",
    ],
  },
];

const growthStages = [
  {
    stage: "Stage 1",
    title: "Capture",
    icon: <RadarChartOutlined style={{ fontSize: 28, color: "var(--accent)" }} />,
    desc: "Automatically capture leads, customer data, and operational inputs from every channel — web, WhatsApp, campaigns, calls.",
  },
  {
    stage: "Stage 2",
    title: "Organize",
    icon: <SortAscendingOutlined style={{ fontSize: 28, color: "var(--accent)" }} />,
    desc: "Auto-sort, assign, and categorize data across CRM, inventory, finance, and HR without manual entry.",
  },
  {
    stage: "Stage 3",
    title: "Automate",
    icon: <ThunderboltOutlined style={{ fontSize: 28, color: "var(--accent)" }} />,
    desc: "Trigger follow-ups, approvals, alerts, and workflows based on conditions — running 24/7 without manual effort.",
  },
  {
    stage: "Stage 4",
    title: "Analyze",
    icon: <BarChartOutlined style={{ fontSize: 28, color: "var(--accent)" }} />,
    desc: "Real-time intelligence dashboards surface the insights that matter — so decisions are data-driven, not gut-driven.",
  },
  {
    stage: "Stage 5",
    title: "Scale",
    icon: <RocketOutlined style={{ fontSize: 28, color: "var(--accent)" }} />,
    desc: "Replicate automated processes across teams, branches, and products as your business grows — without operational chaos.",
  },
];

const integrations = [
  "CRM",
  "ERP",
  "HRMS",
  "Inventory",
  "Accounting",
  "Billing",
  "POS",
  "WhatsApp",
  "Analytics",
  "Procurement",
];

const manualVsAutomated = [
  {
    manual: "Manually assigning leads to sales reps",
    automated: "Auto-assign based on territory & availability rules",
  },
  {
    manual: "WhatsApp follow-up reminders to team",
    automated: "Automated sequence triggers per lead stage",
  },
  {
    manual: "Copying data between billing and inventory",
    automated: "Real-time sync across all connected modules",
  },
  {
    manual: "Monthly report compilation in Excel",
    automated: "Scheduled auto-reports delivered to managers",
  },
  {
    manual: "Manual GST calculation for invoices",
    automated: "Auto-calculated, compliant invoices in seconds",
  },
];

export default function LandingGrowthAutomation() {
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
          style={{ minHeight: "58vh", paddingBottom: 0, paddingTop: 140 }}
        >
          <div className="s-eyebrow" style={{ justifyContent: "center" }}>
            Growth Automation
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 960, margin: "12px auto 0" }}
          >
            Automate Operations.{" "}
            <span className="grad">Accelerate Growth.</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 40 }}>
            Byposs Growth Automation connects every part of your business — CRM,
            ERP, inventory, billing, and HR — into one intelligent system that
            runs workflows, triggers actions, and surfaces insights
            automatically.
          </p>
          <div
            style={{
              display: "flex",
              gap: 16,
              justifyContent: "center",
              flexWrap: "wrap",
              marginBottom: 20,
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
          {/* Animated tags */}
          <div
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "center",
              flexWrap: "wrap",
              marginBottom: 60,
            }}
          >
            {[
              "Zero Manual Handoffs",
              "24/7 Automated Workflows",
              "Real-Time Intelligence",
            ].map((t, i) => (
              <span
                key={i}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "rgba(180,240,245,0.92)",
                  background: "rgba(92,225,230,0.08)",
                  border: "1px solid rgba(92,225,230,0.22)",
                  padding: "8px 16px",
                  borderRadius: 100,
                  letterSpacing: "0.02em",
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </section>

        {/* STATS */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px" }}>
          <div
            className="stats-row"
            style={{ borderRadius: 24, overflow: "hidden", fontSize: 16 }}
          >
            {[
              { n: "10+", e: "", l: "Modules Connected" },
              { n: "24/7", e: "", l: "Automated Operations" },
              { n: "0", e: "", l: "Manual Handoffs Needed" },
              { n: "100", e: "%", l: "Real-Time Visibility" },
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

        {/* MANUAL VS AUTOMATED */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              The Transformation
            </div>
            <h2 className="s-title">
              Replace Manual Processes with <span>Intelligent Automation</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 50px" }}>
              Every hour spent on manual tasks is an hour not spent on growth.
              Here's what automation replaces.
            </p>
            <div
              style={{
                maxWidth: 900,
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              {manualVsAutomated.map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 52px 1fr",
                    gap: 12,
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      background: "rgba(255,100,100,0.06)",
                      border: "1px solid rgba(255,100,100,0.15)",
                      borderRadius: 16,
                      padding: "16px 20px",
                      textAlign: "left",
                      fontSize: 14,
                      color: "rgba(255,180,180,0.80)",
                      lineHeight: 1.6,
                    }}
                  >
                    ✕ {item.manual}
                  </div>
                  <div
                    style={{
                      textAlign: "center",
                      fontSize: 18,
                      color: "rgba(140,82,255,0.70)",
                      fontWeight: 700,
                    }}
                  >
                    →
                  </div>
                  <div
                    style={{
                      background: "rgba(56,182,255,0.06)",
                      border: "1px solid rgba(56,182,255,0.18)",
                      borderRadius: 16,
                      padding: "16px 20px",
                      textAlign: "left",
                      fontSize: 14,
                      color: "rgba(160,220,255,0.85)",
                      lineHeight: 1.6,
                    }}
                  >
                    ✓ {item.automated}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AUTOMATION PILLARS */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Automation Capabilities
            </div>
            <h2 className="s-title">
              Six Automation Engines That <span>Power Growth</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Every capability works independently — and delivers exponentially
              more power when combined.
            </p>
          </div>
          <div className="modules-grid">
            {automationPillars.map((item, i) => (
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

        {/* GROWTH STAGES */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              The Growth Framework
            </div>
            <h2 className="s-title">
              Capture → Automate → <span>Scale Without Limits</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              A repeatable, automated framework that turns operational chaos
              into scalable business growth.
            </p>
          </div>
          <div
            style={{
              maxWidth: 1050,
              margin: "0 auto",
              display: "flex",
              gap: 0,
              padding: "0 24px",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: 60,
                right: 60,
                height: 2,
                background:
                  "linear-gradient(90deg, rgba(140,82,255,0.3), rgba(56,182,255,0.3))",
                transform: "translateY(-50%)",
                zIndex: 0,
              }}
            />
            {growthStages.map((s, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  position: "relative",
                  zIndex: 1,
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: "50%",
                    background:
                      "linear-gradient(135deg, rgba(140,82,255,0.25), rgba(56,182,255,0.25))",
                    border: "2px solid rgba(140,82,255,0.35)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 28,
                    marginBottom: 16,
                    backdropFilter: "blur(12px)",
                  }}
                >
                  {s.icon}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: "rgba(140,82,255,0.80)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    marginBottom: 6,
                  }}
                >
                  {s.stage}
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
                    fontSize: 12,
                    lineHeight: 1.7,
                    color: "rgba(210,200,255,0.65)",
                    padding: "0 8px",
                  }}
                >
                  {s.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CONNECTED ECOSYSTEM + IMAGE */}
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
              <div className="s-eyebrow">The Connected Platform</div>
              <h2 className="s-title">
                One Automation Layer Across <span>Your Entire Business</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 24 }}
              >
                Growth automation isn't one tool — it's the intelligence layer
                that connects every part of your business. Byposs automates
                across all modules simultaneously, so your entire operation runs
                as one synchronized system.
              </p>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "rgba(180,160,255,0.70)",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  marginBottom: 14,
                }}
              >
                Connects Across
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  marginBottom: 32,
                }}
              >
                {integrations.map((item, i) => (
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
            <ImagePlaceholder label="Automation Dashboard Preview" />
          </div>
        </section>

        {/* CTA */}
        <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Stop Running Your Business Manually.
              <br />
              Start Growing on Autopilot.
            </h2>
            <p className="cta-s">
              Connect every department, automate every workflow, and surface
              real-time intelligence — so you can focus on strategy while Byposs
              handles execution across your entire operation.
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
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                justifyContent: "center",
                marginTop: 28,
              }}
            >
              {[
                "Zero Manual Operations",
                "Connected Business Intelligence",
                "Scalable Automation Infrastructure",
                "Growth Without Complexity",
              ].map((tag, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: "rgba(180,240,245,0.92)",
                    background: "rgba(92,225,230,0.08)",
                    border: "1px solid rgba(92,225,230,0.22)",
                    padding: "8px 16px",
                    borderRadius: 100,
                    letterSpacing: "0.02em",
                  }}
                >
                  {tag}
                </span>
              ))}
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
