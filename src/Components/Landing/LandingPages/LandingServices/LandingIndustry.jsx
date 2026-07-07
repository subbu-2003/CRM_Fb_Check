import React, { useLayoutEffect, useState } from "react";
import {
  PlayCircleOutlined,
  ArrowRightOutlined,
  MedicineBoxOutlined,
  ReadOutlined,
  ShopOutlined,
  ToolOutlined,
  CalendarOutlined,
  UserOutlined,
  DollarOutlined,
  BarcodeOutlined,
  BarChartOutlined,
  TeamOutlined,
  SettingOutlined,
  FileTextOutlined,
  ExperimentOutlined,
  BuildOutlined,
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
      fontSize: 22,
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
    //   minHeight: 180,
    //   background:
    //     "linear-gradient(135deg,rgba(140,82,255,0.12),rgba(56,182,255,0.15))",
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

const industries = [
  {
    id: "healthcare",
    icon: <MedicineBoxOutlined />,
    name: "Healthcare",
    tagline: "Smart Hospital & Clinic Management",
    desc: "Digitize patient operations, automate medical workflows, and centralize healthcare administration for hospitals, clinics, diagnostics, labs, and pharmacies.",
    features: [
      {
        icon: <UserOutlined />,
        title: "Electronic Medical Records (EMR)",
        desc: "Digital patient profiles, medical history, prescriptions, and doctor consultation notes in one secure system.",
      },
      {
        icon: <CalendarOutlined />,
        title: "Appointment & Queue Management",
        desc: "Online scheduling, doctor availability, token management, and SMS/WhatsApp patient reminders.",
      },
      {
        icon: <ExperimentOutlined />,
        title: "Lab & Pharmacy Integration",
        desc: "Connected lab reports, prescription tracking, and medicine inventory with billing integration.",
      },
      {
        icon: <DollarOutlined />,
        title: "Hospital Billing & Finance",
        desc: "Patient billing, insurance tracking, and complete financial management integrated with operations.",
      },
    ],
    color: "rgba(92,225,230,0.18)",
    borderColor: "rgba(92,225,230,0.25)",
  },
  {
    id: "education",
    icon: <ReadOutlined />,
    name: "Education",
    tagline: "Complete School & College ERP",
    desc: "Digitize administration, automate academic workflows, manage student data, and centralize campus operations for schools, colleges, universities, and coaching centers.",
    features: [
      {
        icon: <UserOutlined />,
        title: "Student Information System",
        desc: "Digital student profiles, academic records, parent information, and document management.",
      },
      {
        icon: <FileTextOutlined />,
        title: "Admission & Enrollment Management",
        desc: "Online admission forms, enrollment tracking, document verification, and admission analytics.",
      },
      {
        icon: <DollarOutlined />,
        title: "Fee & Attendance Automation",
        desc: "Fee collection tracking, payment reminders, and automated student attendance with parent communication.",
      },
      {
        icon: <BarChartOutlined />,
        title: "Exam & Result Processing",
        desc: "Exam scheduling, marks entry, automated report cards, and student performance analytics.",
      },
    ],
    color: "rgba(140,82,255,0.18)",
    borderColor: "rgba(140,82,255,0.25)",
  },
  {
    id: "retail",
    icon: <ShopOutlined />,
    name: "Retail & POS",
    tagline: "Smart Billing & Store Management",
    desc: "Automate billing, manage inventory, monitor sales, and centralize multi-store retail operations for supermarkets, fashion stores, electronics, and restaurants.",
    features: [
      {
        icon: <BarcodeOutlined />,
        title: "Billing & Checkout System",
        desc: "Barcode billing, fast GST checkout, customer billing history, and accurate invoice generation.",
      },
      {
        icon: <BarChartOutlined />,
        title: "Product & Pricing Management",
        desc: "Centralized product catalog, pricing automation, discount management, and inventory visibility.",
      },
      {
        icon: <ShopOutlined />,
        title: "Multi-Store Operations",
        desc: "Synchronized inventory across all locations, branch sales tracking, and unified reporting dashboards.",
      },
      {
        icon: <TeamOutlined />,
        title: "Sales Analytics & Insights",
        desc: "Daily sales reports, product performance, customer purchase patterns, and revenue dashboards.",
      },
    ],
    color: "rgba(56,182,255,0.18)",
    borderColor: "rgba(56,182,255,0.25)",
  },
  {
    id: "manufacturing",
    icon: <BuildOutlined />,
    name: "Manufacturing",
    tagline: "Smart Production & Factory Operations",
    desc: "Automate production planning, optimize resources, monitor workflows, and centralize factory operations for factories, FMCG, textile, and engineering industries.",
    features: [
      {
        icon: <SettingOutlined />,
        title: "Production Planning & Control",
        desc: "Production scheduling, manufacturing workflow tracking, and material allocation monitoring.",
      },
      {
        icon: <ToolOutlined />,
        title: "Bill of Materials (BOM) Management",
        desc: "BOM creation, material requirement tracking, and production resource planning.",
      },
      {
        icon: <FileTextOutlined />,
        title: "Work Order & Quality Management",
        desc: "Work order tracking, production status monitoring, quality inspection, and defect management.",
      },
      {
        icon: <BarChartOutlined />,
        title: "Factory Analytics & Optimization",
        desc: "Machine utilization, workforce productivity, production efficiency, and resource optimization.",
      },
    ],
    color: "rgba(255,160,80,0.15)",
    borderColor: "rgba(255,160,80,0.20)",
  },
];

export default function LandingIndustry() {
  const navigate = useNavigate();
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);
  const [activeIndustry, setActiveIndustry] = useState("healthcare");
  const active = industries.find((i) => i.id === activeIndustry);

  return (
    <>
      <Helmet>
        <title>
          Byposs Industry Solutions – Healthcare, Education, Retail &
          Manufacturing
        </title>
        <meta
          name="description"
          content="Specialized Byposs software built for healthcare, education, retail, and manufacturing workflows."
        />
        <link rel="canonical" href="https://www.byposs.com/industry" />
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
            Industry Solutions
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 920, margin: "12px auto 0" }}
          >
            Specialized Software Built for{" "}
            <span className="grad">Your Industry</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 40 }}>
            Byposs Industry Solutions go beyond generic software — delivering
            operational ecosystems designed around real workflows, compliance
            needs, and growth requirements of specific industries.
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

        {/* INDUSTRY SELECTOR */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Choose Your Industry
            </div>
            <h2 className="s-title">
              Solutions Built Around <span>Real Operations</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 48px" }}>
              Select your industry to explore the specific capabilities built
              for your workflows.
            </p>

            {/* Industry Tabs */}
            <div
              style={{
                display: "flex",
                gap: 12,
                justifyContent: "center",
                flexWrap: "wrap",
                marginBottom: 48,
              }}
            >
              {industries.map((ind) => (
                <button
                  key={ind.id}
                  onClick={() => setActiveIndustry(ind.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    background:
                      activeIndustry === ind.id
                        ? "var(--accent-gradient)"
                        : "rgba(255,255,255,0.04)",
                    border:
                      activeIndustry === ind.id
                        ? "none"
                        : "1px solid rgba(140,82,255,0.22)",
                    borderRadius: 14,
                    padding: "12px 22px",
                    cursor: "pointer",
                    color:
                      activeIndustry === ind.id
                        ? "#fff"
                        : "rgba(200,185,255,0.75)",
                    fontWeight: 700,
                    fontSize: 14,
                    transition: "all 0.2s",
                    boxShadow:
                      activeIndustry === ind.id
                        ? "0 4px 20px rgba(140,82,255,0.30)"
                        : "none",
                  }}
                >
                  <span style={{ fontSize: 16 }}>
                    <GradIcon icon={ind.icon} />
                  </span>
                  {ind.name}
                </button>
              ))}
            </div>

            {/* Active Industry Panel */}
            {active && (
              <div
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: `1px solid ${active.borderColor}`,
                  borderRadius: 28,
                  overflow: "hidden",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    padding: "40px 48px 36px",
                    background: active.color,
                    borderBottom: `1px solid ${active.borderColor}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 20,
                    }}
                  >
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 16,
                        background: "rgba(255,255,255,0.10)",
                        border: `1px solid ${active.borderColor}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <GradIcon icon={active.icon} />
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 800,
                          color: "#fff",
                          marginBottom: 6,
                        }}
                      >
                        {active.tagline}
                      </div>
                      <p
                        style={{
                          fontSize: 15,
                          lineHeight: 1.7,
                          color: "rgba(210,200,255,0.80)",
                          margin: 0,
                        }}
                      >
                        {active.desc}
                      </p>
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    padding: "36px 48px 40px",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 24,
                  }}
                >
                  {active.features.map((f, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        gap: 16,
                        alignItems: "flex-start",
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: "rgba(140,82,255,0.12)",
                          border: "1px solid rgba(140,82,255,0.22)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <GradIcon icon={f.icon} />
                      </div>
                      <div>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 700,
                            color: "#fff",
                            marginBottom: 6,
                          }}
                        >
                          {f.title}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            lineHeight: 1.7,
                            color: "rgba(210,200,255,0.70)",
                          }}
                        >
                          {f.desc}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div
                  style={{ padding: "0 48px 36px", display: "flex", gap: 16 }}
                >
                  <CTAButton label={`Explore ${active.name} Pricing`} />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* IMAGE CTA SECTION */}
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
            <ImagePlaceholder label="Industry Solution Preview" />
            <div>
              <div className="s-eyebrow">The Byposs Difference</div>
              <h2 className="s-title">
                Not Just Software — <span>Complete Ecosystems</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                Most industry software solves only one operational area. Byposs
                creates complete digital ecosystems by connecting CRM, ERP,
                HRMS, accounting, inventory, billing, and automation for your
                specific industry.
              </p>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 32 }}
              >
                This eliminates operational silos and enables true digital
                transformation — not just digitization of one department.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {[
                  "CRM",
                  "ERP",
                  "HRMS",
                  "Inventory",
                  "Billing",
                  "Analytics",
                  "Automation",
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
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Industry-Specific Operations.
              <br />
              Enterprise-Grade Intelligence.
            </h2>
            <p className="cta-s">
              Stop using generic software for specialized work. Get a complete
              operational ecosystem built around your industry's unique
              workflows, compliance requirements, and growth opportunities.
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
              No credit card required · Industry-ready setup · Cancel anytime
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
