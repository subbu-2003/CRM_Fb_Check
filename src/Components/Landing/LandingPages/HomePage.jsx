import { useState, useEffect, useLayoutEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  UserOutlined,
  ApartmentOutlined,
  InboxOutlined,
  DollarOutlined,
  TeamOutlined,
  MedicineBoxOutlined,
  ReadOutlined,
  ShopOutlined,
  BuildOutlined,
  LinkOutlined,
  SafetyCertificateOutlined,
  ApiOutlined,
  GlobalOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  BarChartOutlined,
  AppstoreOutlined,
  AimOutlined, // ← add this
  HeartOutlined,
  StarFilled,
  CustomerServiceOutlined,
  MailOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { FileTextOutlined } from "@ant-design/icons";
import { ASSET_URL } from "../../../Axios";

const modules = [
  {
    label: "CRM",
    route: "/crm",
    image: `${ASSET_URL}/CRM-home.webp`,
    sectionImage: "/images/Static Images/crm.png",
    icon: <UserOutlined />,
    title: "Customer Intelligence Engine",
    desc: "Turn leads into long-term customers with AI-driven CRM.",
    points: [
      "Smart Lead Management",
      "Sales Pipeline Automation",
      "Omnichannel Communication (WhatsApp, Email)",
      "Forecasting & Analytics",
    ],
    heroSub: "Turn leads into loyal customers, faster.",
    heroPoints: [
      "Lead & pipeline management",
      "Call tracking & follow-ups",
      "Customer insights & history",
      "Sales performance analytics",
    ],
  },
  {
    label: "ERP",
    route: "/erp",
    image: `${ASSET_URL}/ERP-home.webp`,
    sectionImage: "/images/Static Images/Project.png",
    icon: <ApartmentOutlined />,
    title: "Business Control Center",
    desc: "Gain complete control over operations and resources.",
    points: [
      "Finance & Procurement",
      "Vendor & Asset Management",
      "Project Tracking",
      "Multi-Location Management",
    ],
    heroSub: "Run your entire business from one unified system.",
    heroPoints: [
      "Centralized business operations",
      "Real-time reporting & insights",
      "Workflow automation",
      "Scalable for growing businesses",
    ],
  },
  {
    label: "Inventory",
    route: "/inventory",
    image: `${ASSET_URL}/Inventory-home.webp`,
    sectionImage: `${ASSET_URL}/Inventory-feature.webp`,
    icon: <InboxOutlined />,
    title: "Real-Time Stock Intelligence",
    desc: "Never lose track of your stock again.",
    points: [
      "Live Inventory Tracking",
      "Warehouse Automation",
      "Barcode / QR Integration",
      "Expiry & Batch Monitoring",
    ],
    heroSub: "Stay in control of your stock, always.",
    heroPoints: [
      "Real-time stock tracking",
      "Multi-location management",
      "Low-stock alerts & automation",
      "Barcode & batch tracking",
    ],
  },
  {
    label: "Finance",
    route: "/finance",
    image: `${ASSET_URL}/Finance-home.webp`,
    sectionImage: `${ASSET_URL}/Finance-feature.webp`,
    icon: <DollarOutlined />,
    title: "Smart Accounting Suite",
    desc: "Modern accounting built for compliance and clarity.",
    points: [
      "GST Billing & Invoicing",
      "Expense & Cash Flow Tracking",
      "Profit & Loss Insights",
      "Tax-Ready Reports",
    ],
    heroSub: "Take control of your business finances.",
    heroPoints: [
      "Expense & income tracking",
      "Profit & loss reports",
      "Cash flow management",
      "Financial forecasting",
    ],
  },
  {
    label: "HRMS",
    route: "/hrms",
    image: `${ASSET_URL}/HRMS-home.webp`,
    sectionImage: `${ASSET_URL}/HRMS-feature.webp`,
    icon: <TeamOutlined />,
    title: "Workforce Automation",
    desc: "Manage your team with precision and transparency.",
    points: [
      "Attendance & Payroll",
      "Employee Self-Service",
      "Recruitment & Performance",
      "Leave & Policy Management",
    ],
    heroSub: "Simplify your workforce management.",
    heroPoints: [
      "Employee database management",
      "Attendance & leave tracking",
      "Payroll automation",
      "Performance monitoring",
    ],
  },
  {
    label: "Billing",
    route: "/inventory",
    image: `${ASSET_URL}/Billing-home.webp`,
    sectionImage: `${ASSET_URL}/Billing-feature.webp`,
    icon: <FileTextOutlined />,
    title: "Professional Billing & Invoicing",
    desc: "Simplify your billing process with powerful automation.",
    points: [
      "GST / Tax Ready Invoicing",
      "Automated Billing Cycles",
      "Payment Tracking",
      "Custom Invoice Templates",
    ],
    heroSub: "Professional billing made simple.",
    heroPoints: [
      "GST/Tax-ready invoicing",
      "Automated billing cycles",
      "Payment tracking",
      "Custom invoice templates",
    ],
  },
  {
    label: "POS",
    route: "/industry",
    image: `${ASSET_URL}/POS-home.webp`,
    sectionImage: `${ASSET_URL}/POS-feature.webp`,
    icon: <ShopOutlined />,
    title: "Fast, Seamless POS System",
    desc: "Speed up sales with a modern point-of-sale experience.",
    points: [
      "Easy & Fast Billing",
      "Multi-Device Compatibility",
      "Offline + Online Sync",
      "Inventory Integration",
    ],
    heroSub: "Fast, seamless billing for modern businesses.",
    heroPoints: [
      "Easy & fast billing",
      "Multi-device compatibility",
      "Offline + online sync",
      "Integrated with inventory",
    ],
  },
];

const orbitSatellites = [
  { label: "CRM", desc: "Manage relationships", icon: <UserOutlined /> },
  { label: "Finance", desc: "Financial operations", icon: <DollarOutlined /> },
  { label: "Inventory", desc: "Stock & warehouse", icon: <InboxOutlined /> },
  { label: "HRMS", desc: "People management", icon: <TeamOutlined /> },
  { label: "ERP", desc: "Enterprise planning", icon: <ApartmentOutlined /> },
  {
    label: "Analytics",
    desc: "Insights & reports",
    icon: <BarChartOutlined />,
  },
  {
    label: "Industry Solutions",
    desc: "Tailored for you",
    icon: <AppstoreOutlined />,
  },
];

const ORBIT_RADIUS = 168; // px — distance of pills from center hub
const ORBIT_DOT_RADIUS = 128; // px — distance of the small ring dots

const moduleBadgeGradients = [
  "linear-gradient(135deg,#6c63ff,#4f46e5)", // CRM
  "linear-gradient(135deg,#14b8a6,#0d9488)", // ERP
  "linear-gradient(135deg,#f97316,#ea580c)", // Inventory
  "linear-gradient(135deg,#22c55e,#16a34a)", // Finance
  "linear-gradient(135deg,#3b82f6,#2563eb)", // HRMS
  "linear-gradient(135deg,#a855f7,#9333ea)", // Billing
  "linear-gradient(135deg,#ec4899,#db2777)", // POS
];

const modulePointIcons = [
  <BarChartOutlined />,
  <TeamOutlined />,
  <ApiOutlined />,
  <SafetyCertificateOutlined />,
];

const industries = [
  {
    icon: <MedicineBoxOutlined />,
    label: "Healthcare",
    title: "Hospital Management System",
    desc: "EMR & patient records, appointment scheduling, lab, pharmacy & billing integration — all digitally unified.",
  },
  {
    icon: <ReadOutlined />,
    label: "Education",
    title: "School ERP",
    desc: "Student lifecycle management, fees, exams & attendance, and parent & staff communication simplified.",
  },
  {
    icon: <ShopOutlined />,
    label: "Retail & POS",
    title: "Modern Retail",
    desc: "Smart billing, multi-store management, and real-time sales & inventory sync for speed and accuracy.",
  },
  {
    icon: <BuildOutlined />,
    label: "Manufacturing",
    title: "Production to Delivery",
    desc: "Production planning, BOM & work orders, quality & resource management to drive efficiency.",
  },
];

const whyItems = [
  {
    icon: <LinkOutlined />,
    title: "All-in-One Unified Platform",
    desc: "Every module, every department, one login. No silos, no switching tabs.",
  },
  {
    icon: <SafetyCertificateOutlined />,
    title: "Enterprise-Grade Security",
    desc: "High-level data encryption, role-based access control, and cloud backup & disaster recovery.",
  },
  {
    icon: <ApartmentOutlined />,
    title: "Modular & Scalable",
    desc: "Start with what you need. Add modules as your business grows — no forced bundles.",
  },
  {
    icon: <GlobalOutlined />,
    title: "Built for India, Ready for Global",
    desc: "Indian compliance standards, multi-language, multi-currency, and global-ready architecture.",
  },
  {
    icon: <ApiOutlined />,
    title: "Seamless Integrations & API Ready",
    desc: "Connect to your existing tools and workflows via open APIs and pre-built integrations.",
  },
  {
    icon: <DollarOutlined />,
    title: "Cost-Effective SaaS Pricing",
    desc: "Enterprise-grade performance at startup-friendly prices. Maximum value, zero bloat.",
  },
];

const testimonials = [
  {
    name: "Ramesh Kumar",
    role: "CEO, NovaTech Industries",
    initials: "RK",
    text: "Byposs replaced three separate tools we were using. Our operations team went from chaos to full clarity in under a month.",
  },
  {
    name: "Sneha Pillai",
    role: "Founder, MediCare Clinics",
    initials: "SP",
    text: "The HMS module is a game changer. Patient records, billing, and appointments — all in one place. Our staff loves it.",
  },
  {
    name: "Arjun Menon",
    role: "Director, BrightPath Schools",
    initials: "AM",
    text: "School ERP from Byposs cut our admin workload by 70%. Fee collection, attendance, exams — everything automated now.",
  },
];

const competitors = ["Byposs", "Zoho", "SAP", "Oracle", "Tally"];
const competitorSubs = [
  "Business OS",
  "One",
  "Business One",
  "NetSuite",
  "Prime",
];
const pricing = ["₹9,999", "₹28,000", "₹85,000", "₹1,20,000", "₹8,500"];
const tableFeatures = [
  { label: "CRM + ERP + HRMS", values: [true, false, true, true, false] },
  {
    label: "GST & Indian Compliance",
    values: [true, true, false, false, true],
  },
  {
    label: "Healthcare / School ERP",
    values: [true, false, false, false, false],
  },
  { label: "Inventory Management", values: [true, true, true, true, false] },
  { label: "Mobile App", values: [true, true, false, true, false] },
  { label: "API & Integrations", values: [true, true, true, true, false] },
  {
    label: "Multi-Currency & Language",
    values: [true, true, true, true, false],
  },
];

const flowSteps = [
  {
    step: "Leads",
    desc: "Capture and manage potential customers effortlessly.",
  },
  {
    step: "Sales",
    desc: "Convert opportunities into revenue with smarter workflows.",
  },
  {
    step: "Operations",
    desc: "Streamline processes to improve operational efficiency.",
  },
  {
    step: "Finance",
    desc: "Take control of your finances with real-time insights.",
  },
  {
    step: "Growth",
    desc: "Scale your business sustainably with data-driven decisions.",
  },
];

const flowIcons = [
  <TeamOutlined />,
  <AimOutlined />,
  <ApartmentOutlined />,
  <DollarOutlined />,
  <BarChartOutlined />,
];

const scaleItems = [
  {
    icon: <ThunderboltOutlined />,
    iconBg: "linear-gradient(135deg,#8c52ff,#5a32c8)",
    title: "Startups & Growing Businesses",
    desc: "Launch fast with sales, finance, and operations on one flexible platform.",
    points: [
      "Quick Onboarding",
      "Pay-as-you-grow",
      "No Setup Fees",
      "Core Modules Included",
    ],
  },
  {
    icon: <ApartmentOutlined />,
    iconBg: "linear-gradient(135deg,#3b82f6,#2563eb)",
    title: "Enterprises & Corporates",
    desc: "Unify complex teams, branches, approvals, and reporting in one control layer.",
    points: [
      "Multi-Branch Support",
      "Approval Workflows",
      "Role-Based Access",
      "Advanced Reporting",
    ],
  },
  {
    icon: <MedicineBoxOutlined />,
    iconBg: "linear-gradient(135deg,#14b8a6,#0d9488)",
    title: "Hospitals & Healthcare Providers",
    desc: "Connect patient care, appointments, billing, labs, and records without gaps.",
    points: [
      "EMR & Patient Records",
      "Appointment Scheduling",
      "Lab & Pharmacy",
      "Billing Integration",
    ],
  },
  {
    icon: <ReadOutlined />,
    iconBg: "linear-gradient(135deg,#f97316,#ea580c)",
    title: "Schools & Educational Institutions",
    desc: "Manage admissions, fees, attendance, exams, and communication from one system.",
    points: [
      "Admissions Management",
      "Fee Collection",
      "Attendance & Exams",
      "Parent Communication",
    ],
  },
  {
    icon: <ShopOutlined />,
    iconBg: "linear-gradient(135deg,#a855f7,#9333ea)",
    title: "Retail Chains & E-commerce",
    desc: "Keep stores, stock, orders, and customer activity synced in real time.",
    points: [
      "Multi-Store Sync",
      "Real-Time Stock",
      "Order Management",
      "Customer Insights",
    ],
  },
  {
    icon: <BuildOutlined />,
    iconBg: "linear-gradient(135deg,#ec4899,#db2777)",
    title: "Manufacturing & Industrial Units",
    desc: "Move from planning to production, quality, and dispatch with better visibility.",
    points: [
      "Production Planning",
      "BOM & Work Orders",
      "Quality Control",
      "Dispatch Tracking",
    ],
  },
];

const platformArchTags = [
  "Multi-Tenant SaaS Infrastructure",
  "Role-Based Access Control (RBAC)",
  "High-Level Data Encryption",
  "Cloud Backup & Disaster Recovery",
  "Multi-Language & Multi-Currency",
  "Mobile-Optimized Experience",
];

const growthItems = [
  {
    badge: "CORE",
    badgeColor: "linear-gradient(135deg,#8c52ff,#6c3ce0)",
    icon: <TeamOutlined />,
    iconBg: "linear-gradient(135deg,#8c52ff,#5a32c8)",
    eyebrow: "Lead Generation",
    title: "Marketing Automation",
    desc: "Run email, SMS, and funnel campaigns that nurture leads automatically across every channel.",
    tags: ["Email", "SMS", "Funnels"],
  },
  {
    badge: "POPULAR",
    badgeColor: "linear-gradient(135deg,#3b82f6,#2563eb)",
    icon: <DollarOutlined />,
    iconBg: "linear-gradient(135deg,#3b82f6,#1d4ed8)",
    eyebrow: "Sales Performance",
    title: "Sales Team Tracking",
    desc: "Track rep activity, targets, and payouts with a built-in commission engine that runs itself.",
    tags: ["Targets", "Commissions", "Leaderboards"],
  },
  {
    badge: "NEW",
    badgeColor: "linear-gradient(135deg,#14b8a6,#0d9488)",
    icon: <UserOutlined />,
    iconBg: "linear-gradient(135deg,#14b8a6,#0d9488)",
    eyebrow: "Customer Care",
    title: "Support Helpdesk",
    desc: "Resolve tickets faster with a unified inbox, SLAs, and customer history in one place.",
    tags: ["Tickets", "SLAs", "Live Chat"],
  },
  {
    badge: "ADVANCED",
    badgeColor: "linear-gradient(135deg,#f97316,#ea580c)",
    icon: <ApartmentOutlined />,
    iconBg: "linear-gradient(135deg,#f97316,#ea580c)",
    eyebrow: "Process Automation",
    title: "Workflow Engine",
    desc: "Automate approvals, notifications, and hand-offs across every department with no-code rules.",
    tags: ["Triggers", "Approvals", "No-Code"],
  },
  {
    badge: "PREMIUM",
    badgeColor: "linear-gradient(135deg,#a855f7,#9333ea)",
    icon: <BarChartOutlined />,
    iconBg: "linear-gradient(135deg,#a855f7,#9333ea)",
    eyebrow: "Insights & Reporting",
    title: "BI Dashboards",
    desc: "Turn raw operational data into live dashboards your leadership team actually checks daily.",
    tags: ["Live Data", "Custom Reports", "KPIs"],
  },
  {
    badge: "INTEGRATIONS",
    badgeColor: "linear-gradient(135deg,#ec4899,#db2777)",
    icon: <ApiOutlined />,
    iconBg: "linear-gradient(135deg,#ec4899,#db2777)",
    eyebrow: "Connectivity",
    title: "E-commerce & APIs",
    desc: "Plug Byposs into your storefront, payment gateway, and existing tools with open APIs.",
    tags: ["Open API", "Webhooks", "Storefronts"],
  },
];

/* ── Reusable gradient icon ── */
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

export default function HomePage() {
  const [active, setActive] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [, setHoveredMod] = useState(null);
  const navigate = useNavigate();

  // ── KEY CHANGE: useLayoutEffect adds the class BEFORE the first paint.
  // The cleanup removes it when navigating away so other pages are unaffected.
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => {
      document.body.classList.remove("landing-active");
    };
  }, []);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const interval = setInterval(
      () => setActive((p) => (p + 1) % modules.length),
      2300,
    );
    return () => clearInterval(interval);
  }, []);

  const total = modules.length;

  return (
    <>
      <Helmet>
        <title>
          Byposs – All-in-One Business Operating System | CRM, ERP, HRMS
        </title>
        <meta
          name="description"
          content="Byposs unifies CRM, ERP, HRMS, Finance, Inventory, and industry-specific systems into one intelligent business platform."
        />
        <link rel="canonical" href="https://www.byposs.com/" />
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
        {/* ── SPLIT HERO WITH CAROUSEL ── */}
        <section className="hero-split-section" style={{ paddingTop: 100, marginBottom: 30 }}>
          <div className="container hero-split">
            {/* LEFT: dynamic copy tied to active carousel card */}
            <div className="hero-split-left">
              <div className="hero-badge" style={{ marginBottom: -50 }}>
                <span className="badge-dot" />
                All-in-One Business Platform
              </div>

              <h1 className="hero-title-left" key={`title-${active}`}>
                {modules[active].label}
                <br />
                <span className="grad">{modules[active].heroSub}</span>
              </h1>

              <div
                className="hero-split-points"
                key={`points-${active}`}
                style={{ marginTop: 30 }}
              >
                {modules[active].heroPoints.map((p, i) => (
                  <div className="hero-split-point" key={i}>
                    <CheckCircleOutlined /> {p}
                  </div>
                ))}
              </div>

              <div
                className="hero-acts"
                style={{ justifyContent: "flex-start" }}
              >
                <button
                  className="btn-primarys"
                  onClick={() => navigate("/pricing")}
                >
                  Start Free Trial
                </button>
                <button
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
                </button>
              </div>
            </div>

            {/* RIGHT: carousel (moved from old full-width hero) */}
            <div className="hero-split-right" style={{ marginTop: 82 }}>
              <div className="carousel-wrap-side">
                <div
                  className="carousel-stage-side"
                  style={{ transform: "translateX(-50%)" }}
                >
                  {modules.map((m, i) => {
                    let diff = i - active;
                    const total = modules.length;
                    if (diff > total / 2) diff -= total;
                    if (diff < -total / 2) diff += total;

                    // Only show center card + one on each side
                    const isVisible = Math.abs(diff) <= 1;

                    return (
                      <div
                        key={i}
                        className={`c-card-side ${diff === 0 ? "is-active" : ""}`}
                        onClick={() => navigate(m.route)}
                        style={{
                          transform: `translateX(${diff * 250}px)
                translateZ(${-Math.abs(diff) * 90}px)
                rotateY(${diff * -28}deg)
                scale(${diff === 0 ? 1 : 0.82})`,
                          opacity: isVisible ? (diff === 0 ? 1 : 0.55) : 0,
                          pointerEvents: isVisible ? "auto" : "none",
                          zIndex: 100 - Math.abs(diff),
                          left: "-150px",
                          top: 0,
                          cursor: "pointer",
                          transition: "all 0.6s cubic-bezier(0.4, 0, 0.2, 1)",
                        }}
                      >
                        <div className="card-inner">
                          <img
                            src={m.image}
                            alt={m.label}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              display: "block",
                              pointerEvents: "none",
                              userSelect: "none",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── STATS ── */}
        <div className="stats-row">
          {[
            { n: "500", e: "+", l: "Businesses Onboarded" },
            { n: "7", e: " Modules", l: "Fully Integrated" },
            { n: "4", e: " Industries", l: "Served & Expanding" },
            { n: "4.9", e: "★", l: "Average Rating" },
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

        {/* ── HERO (split: text left, orbit right) ── */}
        <section
          className="hero-split-section dark-bg-1"
          style={{ paddingTop: 76, paddingBottom: 76 }}
        >
          <div className="container hero-split">
            {/* LEFT: copy + CTAs */}
            <div className="hero-split-left">
              {/* <div className="hero-badge">
                <span className="badge-dot" />
                All-in-One Business Platform
              </div> */}

              <h1 className="hero-title-left">
                One <span className="purple">Platform.</span>
                <br />
                Every <span className="grad">Business.</span>
                <br />
                Everywhere.
              </h1>

              <p className="hero-sub-left">
                Run your entire organization on one powerful platform. Byposs
                unifies CRM, ERP, HRMS, Finance, Inventory, and
                industry-specific systems into a single intelligent ecosystem.
              </p>

              <div
                className="hero-acts"
                style={{ justifyContent: "flex-start" }}
              >
                {/* <button
                  className="btn-primarys"
                  onClick={() => navigate("/pricing")}
                >
                  Start Free Trial
                </button>
                <button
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
            </div>

            {/* RIGHT: hero image */}
            <div className="hero-split-right">
              <div className="hero-image-wrap" style={{marginTop:-40}}>
                <img src="\images\Static Images\sample1.png" alt="dashboard" />
              </div>
            </div>
          </div>
        </section>


        {/* ── WHAT IS BYPOSS ── */}
        <section className="section dark-bg-2">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              What is Byposs?
            </div>
            <h2 className="s-title">
              A Complete
              <br />
              <span>Business Management OS</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto" }}>
              Byposs is not just software — it's a Business Operating System
              (BOS) that connects every department, process, and workflow into
              one unified digital infrastructure.
            </p>
            <div style={{ maxWidth: 1100, margin: "64px auto 0" }}>
              {/* Step indicator row */}
              <div className="wib-flow">
                {/* Numbered circles + connecting line */}
                <div className="wib-track">
                  {flowSteps.map((item, i, arr) => (
                    <div key={i} className="wib-node">
                      <div className="wib-circle">
                        {String(i + 1).padStart(2, "0")}
                      </div>
                      {i < arr.length - 1 && <div className="wib-line" />}
                    </div>
                  ))}
                </div>

                {/* Dashed connectors + cards */}
                <div className="wib-cards">
                  {flowSteps.map((item, i) => (
                    <div key={i} className="wib-card-col">
                      <div className="wib-dash" />
                      <div className="wib-card">
                        <div className="wib-icon-circle">{flowIcons[i]}</div>
                        <div className="wib-title">{item.step}</div>
                        <div className="wib-underline" />
                        <div className="wib-desc">{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p
              style={{
                marginTop: 26,
                fontsize: "17px",
                fontweight: "520",
                color: "rgb(214, 207, 254)",
                maxWidth: 580,
                margin: "26px auto 0",
              }}
            >
              Every department is connected in real-time — ensuring visibility,
              control, and automation across your entire business.
            </p>
          </div>
        </section>

        {/* ── CORE MODULES ── */}
        <section className="section dark-bg-1">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Core Platform Modules
            </div>
            <h2 className="s-title">
              Seven Powerful <span>Modules,</span>
              <br />
              One <span>Unified Platform</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto" }}>
              Each module is enterprise-grade on its own. Together, they form a
              seamless Business Operating System tailored for India and beyond.
            </p>
          </div>

          <div className="module-section-card">
            <div className="module-row-wrap">
              {modules.map((m, i) => (
                <div
                  key={i}
                  className={`module-row ${i % 2 === 1 ? "reverse" : ""}`}
                >
                  {/* TEXT SIDE */}
                  <div className="module-row-content">
                    <div
                      className="module-badge"
                      style={{
                        background:
                          moduleBadgeGradients[i % moduleBadgeGradients.length],
                      }}
                    >
                      {m.icon}
                    </div>
                    <div className="module-row-title">{m.title}</div>
                    <div className="module-row-desc">{m.desc}</div>

                    <div className="module-points-grid">
                      {m.points.map((p, pi) => (
                        <div key={pi} className="module-point">
                          <span className="module-point-icon">
                            {modulePointIcons[pi % modulePointIcons.length]}
                          </span>
                          <span className="module-point-text">{p}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* MEDIA SIDE */}
                  <div className="module-row-media">
                    <div className="module-media">
                      <div className="module-media-bar">
                        <span
                          className="module-media-dot"
                          style={{ background: "#ff5f57" }}
                        />
                        <span
                          className="module-media-dot"
                          style={{ background: "#febc2e" }}
                        />
                        <span
                          className="module-media-dot"
                          style={{ background: "#28c840" }}
                        />
                      </div>
                      <img
                        src={m.sectionImage}
                        alt={m.title}
                        className="module-media-img"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── INDUSTRIES ── */}
        <section className="section dark-bg-2">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Industry Solutions
            </div>
            <h2 className="s-title">
              Scalable Solutions for
              <br />
              <span>Every Industry</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto" }}>
              Beyond the core platform, Byposs delivers specialized modules
              built for the unique demands of your industry.
            </p>
          </div>
          <div className="ind-grid-new">
            {industries.map((ind, i) => (
              <div key={i} className="ind-card-new">
                <div className="ind-card-new-top">
                  <div
                    className="ind-icon-new"
                    style={{
                      background:
                        moduleBadgeGradients[i % moduleBadgeGradients.length],
                    }}
                  >
                    {ind.icon}
                  </div>
                  <span className="ind-badge-new">{ind.label}</span>
                </div>
                <div className="ind-title-new">
                  <span className="ind-sparkle">✦</span> {ind.title}
                </div>
                <div className="ind-desc-new">{ind.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── WHY BYPOSS ── */}
        <section className="section dark-bg-1">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Why Byposs
            </div>
            <h2 className="s-title">
              Not Just <span>Software.</span>
              <br />A <span>Competitive Advantage.</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto" }}>
              Byposs is engineered for performance, built for Indian compliance,
              and scaled for global ambitions.
            </p>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 20,
              maxWidth: 1100,
              margin: "60px auto 0",
            }}
          >
            {whyItems.map((w, i) => (
              <div
                key={i}
                style={{
                  background: "#ffffff",
                  border: "1px solid rgba(0,0,0,0.06)",
                  borderRadius: 24,
                  overflow: "hidden",
                  boxShadow: "0 12px 32px rgba(20,40,80,0.08)",
                  transition: "transform 0.22s, box-shadow 0.22s",
                  cursor: "default",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow =
                    "0 18px 40px rgba(20,40,80,0.14)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 12px 32px rgba(20,40,80,0.08)";
                }}
              >
                {/* Illustration panel */}
                <div
                  style={{
                    height: 200,
                    background:
                      "linear-gradient(160deg, #eaf4ff 0%, #dbeeff 55%, #eef7ff 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: 84,
                      height: 84,
                      borderRadius: 20,
                      background:
                        "linear-gradient(135deg, #1677ff 0%, #38b6ff 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 34,
                      color: "#fff",
                      boxShadow:
                        "0 16px 32px rgba(22,119,255,0.35), 0 0 0 6px rgba(255,255,255,0.6)",
                    }}
                  >
                    {w.icon}
                  </div>
                </div>

                {/* Text body */}
                <div style={{ padding: "28px 26px 32px", textAlign: "center" }}>
                  <div
                    style={{
                      fontFamily: "Georgia, 'Times New Roman', serif",
                      fontSize: 21,
                      fontWeight: 700,
                      color: "#0f172a",
                      lineHeight: 1.3,
                      marginBottom: 12,
                    }}
                  >
                    {w.title}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 400,
                      color: "#5b6472",
                      lineHeight: 1.7,
                    }}
                  >
                    {w.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Platform Architecture */}
          <div
            style={{
              maxWidth: 1100,
              margin: "60px auto 0",
              textAlign: "center",
            }}
          >
            {/* <div
              className="s-eyebrow"
              style={{ justifyContent: "center", marginBottom: 28 }}
            >
              Platform Architecture
            </div> */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                justifyContent: "center",
              }}
            >
              {platformArchTags.map((t, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#1e0f5c",
                    background:
                      "linear-gradient(135deg, #f5f7fa 0%, #eef2f6 50%, #f7f9fb 100%)",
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
          </div>
        </section>

        {/* ── WHO IS IT FOR ── */}
        <section className="section dark-bg-2">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Who Is Byposs For
            </div>
            <h2 className="s-title">
              Built for <span>Every Scale</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto" }}>
              From lean startups to large enterprises — Byposs adapts to your
              size, industry, and growth stage.
            </p>
            <div className="scale-grid-new">
              {scaleItems.map((item, i) => (
                <div key={i} className="scale-card-new">
                  <div
                    className="scale-icon-new"
                    style={{ background: item.iconBg }}
                  >
                    {item.icon}
                  </div>
                  <div className="scale-title-new">{item.title}</div>
                  <div className="scale-desc-new">{item.desc}</div>

                  <ul className="scale-points-new">
                    {item.points.map((p, pi) => (
                      <li key={pi}>
                        <CheckCircleOutlined /> {p}
                      </li>
                    ))}
                  </ul>

                  <a
                    className="scale-link-new"
                    onClick={() => navigate("/pricing")}
                  >
                    View Use Case <span>→</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── COMPARISON ── */}
        <section className="section dark-bg-1">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Why Choose Us
            </div>
            <h2 className="s-title">
              Byposs <span>vs The Rest</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto" }}>
              More modules. Indian compliance. A fraction of the cost.
            </p>
          </div>
          <div className="cmp-outer">
            <table className="cmp-t">
              <thead>
                <tr>
                  <th className="cf">Features</th>
                  {competitors.map((c, ci) => (
                    <th key={ci} className={ci === 0 ? "hl" : ""}>
                      {ci === 0 && (
                        <div>
                          <span className="cb">BEST VALUE</span>
                        </div>
                      )}
                      <span className="cn">{c}</span>
                      <span className="cs">{competitorSubs[ci]}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="rp">
                  <td className="cf">Annual Pricing</td>
                  {pricing.map((p, pi) => (
                    <td key={pi} className={pi === 0 ? "hl" : ""}>
                      {pi === 0 ? (
                        <>
                          <span className="pm">{p}</span>
                          <span className="pmo">/month</span>
                        </>
                      ) : (
                        <>
                          <span className="pn">{p}</span>
                          <span className="pmo">/month</span>
                        </>
                      )}
                    </td>
                  ))}
                </tr>
                {tableFeatures.map((f, fi) => (
                  <tr key={fi} className="rf">
                    <td className="cf">{f.label}</td>
                    {f.values.map((v, vi) => (
                      <td key={vi} className={vi === 0 ? "hl" : ""}>
                        {v ? (
                          <CheckCircleOutlined className="ck" />
                        ) : (
                          <CloseCircleOutlined className="cx" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── TESTIMONIALS ── */}
        <section className="section dark-bg-2">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Loved By Teams
            </div>
            <h2 className="s-title">
              Loved by Teams <span className="testi-orange">Across India</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto" }}>
              Trusted by businesses and teams nationwide. Here's what they have
              to say about Byposs.
            </p>
          </div>
          <div className="testi-grid-new">
            {testimonials.map((t, i) => (
              <div key={i} className="testi-card-new">
                <div className="testi-stars">
                  {Array.from({ length: 5 }).map((_, si) => (
                    <StarFilled key={si} />
                  ))}
                </div>
                <p className="testi-text-new">{t.text}</p>
                <div className="testi-avatar-row">
                  <div className="testi-avatar-box">
                    <TeamOutlined />
                  </div>
                  <div>
                    <div className="testi-name-new">{t.name}</div>
                    <div className="testi-role-new">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── GROWTH LAYER ── */}
        <section className="section dark-bg-1">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Growth & Automation
            </div>
            <h2 className="s-title">
              Built to <span>Scale Your Business</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 50px" }}>
              A powerful layer of automation and intelligence sits on top of
              every module — powering growth across your entire organization.
            </p>
            <div className="growth-grid-new">
              {growthItems.map((g, i) => (
                <div key={i} className="growth-card-new">
                  <div className="growth-preview">
                    <span
                      className="growth-card-badge"
                      style={{ background: g.badgeColor }}
                    >
                      {g.badge}
                    </span>
                    <div className="growth-preview-bar">
                      <span
                        className="growth-preview-dot"
                        style={{ background: "#ff5f57" }}
                      />
                      <span
                        className="growth-preview-dot"
                        style={{ background: "#febc2e" }}
                      />
                      <span
                        className="growth-preview-dot"
                        style={{ background: "#28c840" }}
                      />
                    </div>
                    <div className="growth-preview-body">
                      <div className="growth-skel-line w-70" />
                      <div className="growth-skel-line w-40" />
                      <div className="growth-skel-block" />
                    </div>
                    <span
                      className="growth-icon-float"
                      style={{ background: g.iconBg }}
                    >
                      {g.icon}
                    </span>
                  </div>

                  <div className="growth-body">
                    <div className="growth-eyebrow">{g.eyebrow}</div>
                    <div className="growth-title">{g.title}</div>
                    <div className="growth-desc">{g.desc}</div>
                    <div className="growth-tags">
                      {g.tags.map((t, ti) => (
                        <span key={ti} className="growth-tag">
                          {t}
                        </span>
                      ))}
                    </div>
                    {/* <a
                      className="growth-link"
                      onClick={() => navigate("/pricing")}
                    >
                      Explore Feature <span>→</span>
                    </a> */}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="cta-section dark-bg-2">
          <div className="cta-box-new">
            <div className="cta-badge-new">
              <StarFilled /> Trusted by 500+ Businesses
            </div>

            <h2 className="cta-t-new">
              Ready to Run Your{" "}
              <span className="cta-grad-new">Business on</span>
              <br />
              <span className="cta-grad-new">Autopilot?</span>
            </h2>

            <p className="cta-s-new">
              Switch to Byposs and experience the future of business management.
              CRM, ERP, HRMS, Finance, and Inventory — all in one platform.
            </p>

            <div className="cta-meta-row">
              <span>
                <InboxOutlined /> 7 Integrated Modules
              </span>
              <span>
                <SafetyCertificateOutlined /> Enterprise-Grade Security
              </span>
              <span>
                <CustomerServiceOutlined /> 24/7 Support
              </span>
            </div>

            <div className="cta-acts-new">
              <button
                className="btn-primarys"
                onClick={() => navigate("/pricing")}
              >
                Start Free Trial <span>→</span>
              </button>
              <button
                className="btn-outline-new"
                onClick={() => navigate("/contact")}
              >
                Book a Live Demo
              </button>
            </div>

            <p className="cta-note-new">
              <MailOutlined /> Questions? Contact us at hello@byposs.com — we
              respond within 24 hours
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
