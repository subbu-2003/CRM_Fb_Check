import React, { useEffect, useLayoutEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  InboxOutlined,
  FunnelPlotOutlined,
  CalendarOutlined,
  DatabaseOutlined,
  BarChartOutlined,
  SafetyCertificateOutlined,
  GlobalOutlined,
  ThunderboltOutlined,
  TeamOutlined,
  ApartmentOutlined,
  DollarOutlined,
  ShopOutlined,
  ApiOutlined,
  FileTextOutlined,
  MedicineBoxOutlined,
  ReadOutlined,
  BuildOutlined,
  NotificationOutlined,
  CustomerServiceOutlined,
  RiseOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlayCircleOutlined,
  ArrowRightOutlined,
} from "@ant-design/icons";
import { Helmet } from "react-helmet-async";

/* ── Reusable gradient icon box (matches HomePage GradIcon) ── */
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

const IconBox = ({ icon }) => (
  <div
    style={{
      width: 46,
      height: 46,
      borderRadius: 12,
      background:
        "linear-gradient(135deg,rgba(140,82,255,0.22),rgba(56,182,255,0.22))",
      border: "1px solid rgba(140,82,255,0.28)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    <GradIcon icon={icon} />
  </div>
);

/* ── Bullet point row ── */
const Bullet = ({ children }) => (
  <li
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
        color: "var(--accent)",
        flexShrink: 0,
        marginTop: 3,
        fontSize: 13,
      }}
    >
      ✦
    </span>
    {children}
  </li>
);

/* ── DATA ── */
const coreServices = [
  {
    icon: <TeamOutlined />,
    label: "CRM",
    title: "CRM Software",
    subtitle: "Customer Intelligence Platform",
    desc: "Manage the complete customer lifecycle with precision and automation.",
    points: [
      "Lead-to-customer conversion tracking",
      "Sales pipeline automation",
      "Omnichannel communication (WhatsApp, Email)",
      "Customer history and engagement tracking",
      "Forecasting and performance analytics",
    ],
  },
  {
    icon: <ApartmentOutlined />,
    label: "ERP",
    title: "ERP Software",
    subtitle: "Centralized Business Control",
    desc: "A unified ERP system to manage operations, finance, and resources in one place.",
    points: [
      "Financial and operational management",
      "Vendor and procurement workflows",
      "Asset and resource tracking",
      "Multi-branch and multi-location management",
      "Project and workflow coordination",
    ],
  },
  {
    icon: <InboxOutlined />,
    label: "INVENTORY",
    title: "Inventory Management",
    subtitle: "Smart Stock Control",
    desc: "A real-time inventory system designed for accuracy and efficiency.",
    points: [
      "Warehouse and stock tracking",
      "Barcode and QR code integration",
      "Batch, expiry, and order management",
      "Automated stock alerts and reporting",
    ],
  },
  {
    icon: <DollarOutlined />,
    label: "FINANCE",
    title: "Accounting & Billing",
    subtitle: "Financial Intelligence",
    desc: "A modern, GST-compliant accounting system for complete financial visibility.",
    points: [
      "Smart invoicing and billing",
      "Expense and cash flow management",
      "Profit and loss reporting",
      "Tax-ready compliance system",
    ],
  },
  {
    icon: <TeamOutlined />,
    label: "HRMS",
    title: "HRMS",
    subtitle: "Workforce Management System",
    desc: "A comprehensive HR platform to manage employees and performance.",
    points: [
      "Attendance, leave, and payroll",
      "Employee lifecycle management",
      "Recruitment and onboarding",
      "Performance and productivity tracking",
    ],
  },
];

const industries = [
  {
    icon: <MedicineBoxOutlined />,
    label: "HEALTHCARE",
    title: "Healthcare Management Software",
    points: [
      "Electronic medical records (EMR)",
      "Appointment and patient management",
      "Lab and pharmacy integration",
      "Billing and insurance workflows",
    ],
  },
  {
    icon: <ReadOutlined />,
    label: "EDUCATION",
    title: "Education Management Software",
    points: [
      "Student information system",
      "Admission and enrollment",
      "Fee and attendance tracking",
      "Exam and result processing",
    ],
  },
  {
    icon: <ShopOutlined />,
    label: "RETAIL",
    title: "Retail POS Software",
    points: [
      "Billing and checkout system",
      "Product and pricing management",
      "Multi-store operations",
      "Sales analytics",
    ],
  },
  {
    icon: <BuildOutlined />,
    label: "MANUFACTURING",
    title: "Manufacturing Management Software",
    points: [
      "Production planning and control",
      "Bill of materials (BOM)",
      "Work order and quality management",
      "Resource optimization",
    ],
  },
];

const growthServices = [
  {
    icon: <NotificationOutlined />,
    title: "Marketing Automation",
    points: [
      "Campaign and funnel management",
      "Email and SMS automation",
      "Lead nurturing workflows",
      "Customer segmentation",
    ],
  },
  {
    icon: <RiseOutlined />,
    title: "Sales Management",
    points: [
      "Sales team tracking",
      "Target and performance monitoring",
      "Incentive and commission management",
    ],
  },
  {
    icon: <CustomerServiceOutlined />,
    title: "Customer Support & Helpdesk",
    points: [
      "Ticketing system",
      "SLA management",
      "Knowledge base",
      "Customer communication tools",
    ],
  },
];

const platformCaps = [
  { icon: <ApiOutlined />, text: "Workflow Automation Engine" },
  { icon: <BarChartOutlined />, text: "Business Intelligence Dashboards" },
  { icon: <DatabaseOutlined />, text: "Document Management System" },
  { icon: <ThunderboltOutlined />, text: "API-First Integration Architecture" },
  { icon: <FileTextOutlined />, text: "Subscription & Billing System" },
];

const seoKeywords = [
  "Business Operating System",
  "SaaS ERP CRM HRMS Software India",
  "Cloud Business Management Platform",
  "Free Lead Management Software",
  "All-in-One Business Software",
  "Inventory Billing HRMS System",
  "Enterprise SaaS Platform India",
  "Global Business Automation Software",
];

const targetRegions = [
  "India",
  "Middle East",
  "Southeast Asia",
  "Global SMB & Enterprises",
];

const freeLeadPoints = [
  { icon: <InboxOutlined />, text: "Unlimited lead capture and storage" },
  {
    icon: <FunnelPlotOutlined />,
    text: "Lead status tracking and pipeline visibility",
  },
  { icon: <CalendarOutlined />, text: "Follow-up scheduling and reminders" },
  { icon: <DatabaseOutlined />, text: "Centralized lead database" },
  { icon: <BarChartOutlined />, text: "Basic sales insights" },
];

/* ── COMPONENT ── */
export default function LandingServices() {
  const navigate = useNavigate();

  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  useEffect(() => {
    if (window.location.hash !== "#core-offerings") return;

    window.requestAnimationFrame(() => {
      document
        .getElementById("core-offerings")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  return (
    <>
      <Helmet>
        <title>Byposs Services – CRM, ERP, HRMS, Inventory & Finance</title>
        <meta
          name="description"
          content="Explore Byposs's core services: CRM, ERP, Inventory, Finance, HRMS, and industry-specific solutions."
        />
        <link rel="canonical" href="https://www.byposs.com/services" />
      </Helmet>
      {/* ── BACKGROUND ORBS ── */}
      <div className="bg-orbs">
        <div className="orb orb1" />
        <div className="orb orb2" />
        <div className="orb orb3" />
        <div className="orb orb4" />
        <div className="orb orb5" />
      </div>

      <div className="page-wrap">
        {/* ── HERO ── */}
        <section
          className="hero"
          style={{ minHeight: "52vh", paddingBottom: 0, paddingTop: 140 }}
        >
          <div className="s-eyebrow" style={{ justifyContent: "center" }}>
            What We Offer
          </div>
          <h1 className="hero-title" style={{ marginTop: 12 }}>
            Our <span className="grad">Services</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            Byposs is a unified Business Operating System combining CRM, ERP,
            HRMS, Inventory, Finance and Automation — built for India, ready for
            the world.
          </p>
        </section>

        {/* ── WHAT IS BYPOSS ── */}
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
              <div className="s-eyebrow">What is Byposs</div>
              <h2 className="s-title">
                The Complete
                <br />
                <span>Business OS</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                Byposs, developed by The E2o Technologies Private Limited, is a
                next-generation cloud-based Business Operating System (BOS)
                designed to unify, automate, and scale modern business
                operations.
              </p>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                Unlike traditional tools, Byposs connects CRM, ERP, HRMS,
                Inventory, Finance, and Industry Systems into a single,
                intelligent platform — eliminating fragmentation and enabling
                businesses to operate with clarity, speed, and control.
              </p>
              <p className="s-sub" style={{ maxWidth: "100%" }}>
                Built for India and ready for global markets, Byposs delivers
                enterprise-grade performance with startup-friendly simplicity.
              </p>
            </div>

            {/* Image placeholder */}
            {/* <div
              style={{
                width: "100%",
                minHeight: 320,
                borderRadius: 20,
                background:
                  "linear-gradient(135deg,rgba(140,82,255,0.14),rgba(56,182,255,0.14))",
                border: "1px solid rgba(140,82,255,0.28)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "rgba(180,160,255,0.35)",
                fontSize: 13,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Business OS Image
            </div> */}
          </div>
        </section>

        {/* ── FREE LEAD MANAGEMENT ── */}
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
            {/* Image placeholder */}
            <div
            // style={{
            //   width: "100%",
            //   minHeight: 300,
            //   borderRadius: 20,
            //   background:
            //     "linear-gradient(135deg,rgba(92,225,230,0.10),rgba(140,82,255,0.14))",
            //   border: "1px solid rgba(92,225,230,0.22)",
            //   display: "flex",
            //   alignItems: "center",
            //   justifyContent: "center",
            //   color: "rgba(180,160,255,0.35)",
            //   fontSize: 13,
            //   letterSpacing: "0.08em",
            //   textTransform: "uppercase",
            // }}
            >
              {/* Lead Management Image */}
            </div>

            <div>
              <div className="s-eyebrow">Zero Cost. Full Power.</div>
              <h2 className="s-title">
                Free Forever
                <br />
                <span>Lead Management</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 20 }}
              >
                Byposs offers Lead Management completely free forever — enabling
                businesses to start building and managing their sales pipeline
                without any cost.
              </p>
              <ul
                style={{
                  padding: 0,
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {freeLeadPoints.map((pt, i) => (
                  <Bullet key={i}>{pt.text}</Bullet>
                ))}
              </ul>
              <p
                className="s-sub"
                style={{
                  maxWidth: "100%",
                  marginTop: 20,
                  fontSize: 13,
                  color: "rgba(180,160,255,0.55)",
                }}
              >
                No subscription. No limitations on getting started.
              </p>
            </div>
          </div>
        </section>

        {/* ── CORE SERVICES ── */}
        <section
          className="section"
          id="core-offerings"
          style={{ scrollMarginTop: 120 }}
        >
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Core Offerings
            </div>
            <h2 className="s-title">
              Five Powerful <span>Core Services</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Every dimension of your business operations — covered by a single
              intelligent platform.
            </p>
          </div>

          <div className="modules-grid">
            {coreServices.map((s, i) => (
              <div key={i} className="mc service-mc static-points-mc">
                {/* Default (non-hovered) state */}
                <div className="mc-chip">{s.label}</div>
                <div className="mc-icon">
                  <GradIcon icon={s.icon} />
                </div>
                <div className="mc-title">{s.title}</div>
                <div className="mc-desc">{s.subtitle}</div>
                <p className="mc-copy">{s.desc}</p>
                <ul className="mc-pts">
                  {s.points.map((p, j) => (
                    <li key={j}>{p}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="service-pricing-arrow"
                  onClick={() => navigate("/pricing")}
                  aria-label={`View pricing for ${s.title}`}
                >
                  <ArrowRightOutlined />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* ── INDUSTRY SOLUTIONS ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Vertical Solutions
            </div>
            <h2 className="s-title">
              Industry Specific <span>Solutions</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Purpose-built systems tailored for the unique workflows of each
              industry.
            </p>
          </div>

          <div className="ind-grid">
            {industries.map((ind, i) => (
              <div key={i} className="ind-card">
                <div className="ind-icon">
                  <GradIcon icon={ind.icon} />
                </div>
                <div>
                  <div className="ind-label">{ind.label}</div>
                  <div className="ind-title">{ind.title}</div>
                  <ul
                    style={{
                      padding: 0,
                      margin: "12px 0 0",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    {ind.points.map((p, j) => (
                      <Bullet key={j}>{p}</Bullet>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── GROWTH & AUTOMATION ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Scale & Automate
            </div>
            <h2 className="s-title">
              Growth &amp; <span>Automation Services</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Drive revenue, streamline communication, and delight customers
              with intelligent automation.
            </p>
          </div>

          <div className="why-grid">
            {growthServices.map((g, i) => (
              <div key={i} className="why-card">
                <div className="why-icon">{g.icon}</div>
                <div
                  className="why-title"
                  style={{ fontSize: 15, marginBottom: 12 }}
                >
                  {g.title}
                </div>
                <ul
                  style={{
                    padding: 0,
                    margin: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  {g.points.map((p, j) => (
                    <Bullet key={j}>{p}</Bullet>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* ── PLATFORM CAPABILITIES ── */}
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
              <div className="s-eyebrow">Infrastructure</div>
              <h2 className="s-title">
                Advanced
                <br />
                <span>Platform Capabilities</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 32 }}
              >
                Byposs is engineered to meet global SaaS performance, security,
                and scalability standards.
              </p>

              {/* Platform capability pills — same style as "Platform Architecture" on HomePage */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {platformCaps.map((cap, i) => (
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
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <GradIcon icon={cap.icon} />
                    {cap.text}
                  </span>
                ))}
              </div>
            </div>

            {/* Security / Global / Analytics mini-cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {[
                {
                  icon: <SafetyCertificateOutlined />,
                  title: "Enterprise Security",
                  desc: "Cloud-based access with enterprise-grade security, data encryption, and compliance.",
                },
                {
                  icon: <GlobalOutlined />,
                  title: "Global Readiness",
                  desc: "Multi-currency, multi-language support with cloud-first international access.",
                },
                {
                  icon: <BarChartOutlined />,
                  title: "Real-Time Analytics",
                  desc: "Live dashboards and performance metrics across all modules in one view.",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="why-card"
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 16,
                  }}
                >
                  <IconBox icon={item.icon} />
                  <div>
                    <div className="why-title">{item.title}</div>
                    <div className="why-desc" style={{ marginTop: 4 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── WHY BYPOSS ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Why Byposs
            </div>
            <h2 className="s-title">
              A Unified <span>Business Ecosystem</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 48px" }}>
              Byposs is not a collection of tools. It is complete business
              infrastructure.
            </p>
          </div>

          {/* Pain / Gain grid — reuses scale-card style */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 16,
              maxWidth: 1100,
              margin: "0 auto",
            }}
          >
            {/* Without Byposs */}
            <div
              className="scale-card"
              style={{
                border: "1px solid rgba(248,113,113,0.25)",
                background:
                  "linear-gradient(180deg,rgba(80,10,10,0.60),rgba(40,5,5,0.80))",
              }}
            >
              <div className="scale-kicker" style={{ color: "#f87171" }}>
                Without Byposs
              </div>
              <ul
                style={{
                  padding: 0,
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  marginTop: 8,
                }}
              >
                {[
                  "Data silos across disconnected tools",
                  "High operational costs",
                  "Integration challenges",
                  "Reduced team productivity",
                ].map((p, i) => (
                  <li
                    key={i}
                    style={{
                      fontSize: 14,
                      color: "rgba(255,180,180,0.80)",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      listStyle: "none",
                      lineHeight: 1.65,
                    }}
                  >
                    <CloseCircleOutlined
                      style={{ color: "#f87171", flexShrink: 0, marginTop: 3 }}
                    />
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            {/* With Byposs */}
            <div className="scale-card">
              <div className="scale-kicker">With Byposs</div>
              <ul
                style={{
                  padding: 0,
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  marginTop: 8,
                }}
              >
                {[
                  "One platform replacing multiple systems",
                  "Free lead management to start instantly",
                  "Modular pricing for cost efficiency",
                  "Scalable architecture for growth",
                ].map((p, i) => (
                  <li
                    key={i}
                    style={{
                      fontSize: 14,
                      color: "rgba(210,200,255,0.85)",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      listStyle: "none",
                      lineHeight: 1.65,
                    }}
                  >
                    <CheckCircleOutlined
                      style={{
                        color: "var(--accent)",
                        flexShrink: 0,
                        marginTop: 3,
                      }}
                    />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Built in India + SEO */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 48,
              maxWidth: 1100,
              margin: "48px auto 0",
              padding: "0 24px",
            }}
          >
            <div>
              <div className="s-eyebrow" style={{ marginBottom: 20 }}>
                Built in India. Ready for the World.
              </div>
              <ul
                style={{
                  padding: 0,
                  margin: "0 0 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {[
                  "Indian business compliance (GST, local workflows)",
                  "Global scalability (multi-currency, multi-language)",
                  "Cloud-first international access",
                ].map((p, i) => (
                  <Bullet key={i}>{p}</Bullet>
                ))}
              </ul>
              <div className="s-eyebrow" style={{ marginBottom: 12 }}>
                Target Regions
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {targetRegions.map((r, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "rgba(200,185,255,0.70)",
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(140,82,255,0.18)",
                      padding: "5px 14px",
                      borderRadius: 100,
                    }}
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="s-eyebrow" style={{ marginBottom: 20 }}>
                Platform Architecture
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {seoKeywords.map((k, i) => (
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
                    {k}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        {/* <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Stop Managing Tools.<br />
              Start Managing Your Business.
            </h2>
            <p className="cta-s">
              Capture leads for free. Automate operations. Scale without limits.
              Byposs gives you complete control — one platform, endless
              possibilities.
            </p>
            <div className="cta-acts">
              <button className="btn-primarys">Start Free Trial</button>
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
            <p className="cta-note">
              No credit card required · Setup in minutes · Cancel anytime
            </p>
          </div>
        </section> */}
      </div>
    </>
  );
}
