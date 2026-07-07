import React, { useEffect, useLayoutEffect } from "react";
import { Row, Col } from "antd";
import { Helmet } from "react-helmet-async";
import {
  GlobalOutlined,
  RocketOutlined,
  ThunderboltOutlined,
  SafetyCertificateOutlined,
  FlagOutlined,
  AimOutlined,
  BulbOutlined,
  CheckCircleOutlined,
  ExpandOutlined,
  LockOutlined,
  UserOutlined,
  StarOutlined,
} from "@ant-design/icons";

export default function LandingAbout() {
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => {
      document.body.classList.remove("landing-active");
    };
  }, []);

  const coreValues = [
    {
      icon: <BulbOutlined />,
      title: "Innovation",
      desc: "We continuously evolve to deliver intelligent and future-ready solutions.",
    },
    {
      icon: <CheckCircleOutlined />,
      title: "Reliability",
      desc: "We build systems businesses can depend on every single day.",
    },
    {
      icon: <ExpandOutlined />,
      title: "Scalability",
      desc: "Our platform grows effortlessly alongside your business.",
    },
    {
      icon: <LockOutlined />,
      title: "Security",
      desc: "We prioritize data protection and system integrity at every layer.",
    },
    {
      icon: <UserOutlined />,
      title: "Customer-Centric",
      desc: "We design solutions based on real, everyday business needs.",
    },
    {
      icon: <StarOutlined />,
      title: "Excellence",
      desc: "We are committed to delivering world-class software experiences.",
    },
  ];

  const whyPoints = [
    {
      bold: "Cloud-Based Platform",
      text: "Access your business anytime, anywhere with secure cloud infrastructure.",
    },
    {
      bold: "Scalable Architecture",
      text: "Seamlessly grow from startup to enterprise without system limitations.",
    },
    {
      bold: "Unified System",
      text: "Replace multiple tools with one fully integrated platform.",
    },
    {
      bold: "Intelligent Automation",
      text: "Automate workflows and reduce operational overhead significantly.",
    },
    {
      bold: "Real-Time Insights",
      text: "Make data-driven decisions with advanced analytics and dashboards.",
    },
    {
      bold: "Enterprise-Grade Security",
      text: "Ensure data protection with the highest security standards.",
    },
  ];

  const keywords = [
    "Business Operating System",
    "All-in-One Business Management Software",
    "SaaS ERP CRM Platform India",
    "Cloud Business Software",
    "Enterprise Business Automation Platform",
    "Inventory Billing HRMS Software",
    "CRM ERP Integrated System",
    "Scalable Business Software Solution",
  ];

  return (
    <>
      <Helmet>
        <title>
          About Byposs – Business Operating System | The E2o Technologies
        </title>
        <meta
          name="description"
          content="Byposs is a Business Operating System unifying CRM, ERP, HRMS, Inventory, and Finance into one platform."
        />
        <link rel="canonical" href="https://www.byposs.com/about" />
      </Helmet>
      {/* ── BACKGROUND ORBS (same as HomePage) ── */}
      <div className="bg-orbs">
        <div className="orb orb1" />
        <div className="orb orb2" />
        <div className="orb orb3" />
        <div className="orb orb4" />
        <div className="orb orb5" />
      </div>

      <div className="page-wrap">
        {/* ── HERO ── */}
        {/* <section
          className="hero"
          style={{ minHeight: "52vh", paddingBottom: 0, paddingTop: 140 }}
        >
          <div className="s-eyebrow" style={{ justifyContent: "center" }}>
            Who We Are
          </div>
          <h1 className="hero-title" style={{ marginTop: 12 }}>
            About <span className="grad">Byposs</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            The Business Operating System for Modern Enterprises — unifying
            every team, tool, and workflow into one intelligent platform.
          </p>
        </section> */}

        {/* ── ABOUT BYPOSS ── */}
        <section className="section">
          <div className="container">
            <Row gutter={[60, 40]} align="middle">
              <Col xs={24} md={12}>
                <div className="s-eyebrow" style={{ marginTop: -60 }}>
                  About Byposs
                </div>
                <h2
                  className="s-title"
                  style={{ fontSize: 62, marginBottom: 30 }}
                >
                  A Complete
                  <br />
                  <span>Business Operating System</span>
                </h2>
                <p
                  className="s-sub"
                  style={{ maxWidth: "100%", marginBottom: 18 }}
                >
                  Unlike traditional standalone tools, Byposs integrates CRM,
                  ERP, HRMS, Inventory, Finance, and industry-specific solutions
                  into one intelligent, connected platform.
                </p>
                <p
                  className="s-sub"
                  style={{ maxWidth: "100%", marginBottom: 18 }}
                >
                  We believe businesses don't just need software — they need a
                  central operating system that connects people, processes, and
                  data seamlessly.
                </p>
                <p className="s-sub" style={{ maxWidth: "100%" }}>
                  At{" "}
                  <strong style={{ color: "#fff" }}>
                    The E2o Technologies Private Limited
                  </strong>
                  , we combine advanced technology, intelligent automation, and
                  business-focused design to deliver solutions that simplify
                  complexity and drive measurable growth.
                </p>
              </Col>

              <Col
                xs={24}
                md={12}
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "flex-end",
                  }}
                >
                  <img
                    src="\images\Static Images\dashboard-1.webp"
                    alt="About Image"
                    style={{
                      width: 1000,
                      maxWidth: "100%",
                      height: "auto",
                      objectFit: "contain",
                    }}
                  />
                </div>
              </Col>
            </Row>
          </div>
        </section>

        {/* ── VISION & MISSION ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Mission &amp; Vision
            </div>
            <h2 className="s-title">
              What <span>Drives Us</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              Every decision we make is guided by a clear vision and a
              commitment to empowering businesses through technology.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 16,
              maxWidth: 1100,
              margin: "0 auto",
            }}
          >
            {/* Vision Card */}
            <div className="why-card" style={{ padding: "36px 32px" }}>
              <div className="why-icon">
                <AimOutlined />
              </div>
              <div className="why-title">Our Vision</div>
              <div
                className="s-eyebrow"
                style={{
                  fontSize: 14,
                  marginBottom: 16,
                  justifyContent: "flex-start",
                }}
              >
                Redefining How Businesses Operate
              </div>
              <p className="why-desc" style={{ fontSize: 16, lineHeight: 1.8 }}>
                To become a globally trusted Business Operating System that
                transforms how organizations manage operations, data, and growth
                — delivering complete visibility, automation, and intelligence
                through one unified platform.
              </p>
              <p
                className="why-desc"
                style={{ fontSize: 16, lineHeight: 1.8, marginTop: 12 }}
              >
                Byposs is built to be the digital backbone of modern
                organizations, delivering scalable, secure, and future-ready
                infrastructure that evolves with business needs.
              </p>
            </div>

            {/* Mission Card */}
            <div className="why-card" style={{ padding: "36px 32px" }}>
              <div className="why-icon">
                <FlagOutlined />
              </div>
              <div className="why-title">Our Mission</div>
              <div
                className="s-eyebrow"
                style={{
                  fontSize: 14,
                  marginBottom: 16,
                  justifyContent: "flex-start",
                }}
              >
                Empowering Through a Unified Ecosystem
              </div>
              <p
                className="why-desc"
                style={{ fontSize: 16, lineHeight: 1.8, marginBottom: 16 }}
              >
                To empower organizations with a powerful, cloud-based platform
                that simplifies operations, enhances productivity, and
                accelerates sustainable growth.
              </p>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "20px 0 0",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {[
                  "Deliver a secure, scalable, high-performance SaaS platform",
                  "Unify CRM, ERP, HRMS, Finance & Operations into one system",
                  "Automate workflows to eliminate manual inefficiencies",
                  "Provide real-time insights for smarter decision-making",
                  "Enhance collaboration across teams and departments",
                ].map((pt, i) => (
                  <li
                    key={i}
                    style={{
                      fontWeight: 600,
                      fontSize: 15,
                      color: "rgba(50, 20, 140, 0.966)",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      lineHeight: 1.65,
                    }}
                  >
                    <span
                      style={{
                        color: "var(--accent)",
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      ✦
                    </span>
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── WHO WE ARE ── */}
        <section className="section">
          <div className="container">
            <Row gutter={[60, 40]} align="middle">
              {/* Image placeholder - LEFT */}
              <Col xs={24} md={12}>
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "flex-end",
                  }}
                >
                  <img
                    src="/images/About/landingAbout3.png"
                    alt="About Image"
                    style={{
                      marginTop: 160,
                      width: 1000,
                      maxWidth: "100%",
                      height: "auto",
                      objectFit: "contain",
                    }}
                  />
                </div>
              </Col>

              {/* Content - RIGHT */}
              <Col xs={24} md={12}>
                <div className="s-eyebrow">The Company</div>
                <h2 className="s-title">
                  Who <span>We Are</span>
                </h2>
                <p
                  className="s-sub"
                  style={{ maxWidth: "100%", marginBottom: 18 }}
                >
                  The E2o Technologies Private Limited is a technology-driven
                  company focused on developing enterprise-grade software
                  solutions for modern businesses.
                </p>
                <p
                  className="s-sub"
                  style={{ maxWidth: "100%", marginBottom: 18 }}
                >
                  With expertise in scalable architecture, cloud systems, and
                  business automation, we create platforms that help
                  organizations operate efficiently in a digitally connected
                  world.
                </p>
                <p className="s-sub" style={{ maxWidth: "100%" }}>
                  Byposs represents our vision of combining performance,
                  security, and usability into a single, powerful platform
                  trusted by growing and established businesses alike.
                </p>
              </Col>
            </Row>
          </div>
        </section>

        {/* ── WHY BYPOSS ── */}
        <section className="section">
          <div className="container">
            <Row gutter={[60, 40]} align="middle">
              {/* Content - LEFT */}
              <Col xs={24} md={12}>
                <div className="s-eyebrow">Why Byposs</div>
                <h2
                  className="s-title"
                  style={{ fontSize: 62, marginBottom: 30 }}
                >
                  Built for Performance.
                  <br />
                  <span>Designed for Scale.</span>
                </h2>
                <p
                  className="s-sub"
                  style={{ maxWidth: "100%", marginBottom: 32 }}
                >
                  Byposs stands apart as a Business Operating System, offering
                  unmatched flexibility, integration, and performance.
                </p>
                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    margin: "20px 0 0",
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  {whyPoints.map((pt, i) => (
                    <li
                      key={i}
                      style={{
                        fontSize: 17.5,
                        color: "rgb(229 215 255 / 77%)",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 12,
                        lineHeight: 1.7,
                      }}
                    >
                      <span
                        style={{
                          color: "var(--accent)",
                          flexShrink: 0,
                          marginTop: 3,
                          fontSize: 18,
                        }}
                      >
                        ✦
                      </span>
                      <span>
                        <strong style={{ color: "#fff", fontWeight: 700 }}>
                          {pt.bold}:
                        </strong>{" "}
                        {pt.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </Col>

              {/* Image placeholder - RIGHT */}
              <Col xs={24} md={12}>
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "flex-end",
                  }}
                >
                  <img
                    src="/images/About/landingAbout4.png"
                    alt="About Image"
                    style={{
                      width: 1000,
                      maxWidth: "100%",
                      height: "auto",
                      objectFit: "contain",
                    }}
                  />
                </div>
              </Col>
            </Row>
          </div>
        </section>

        {/* ── CORE VALUES ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Core Values
            </div>
            <h2 className="s-title">
              What We <span>Stand For</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              The principles that guide everything we build and every decision
              we make.
            </p>
          </div>

          <div className="why-grid">
            {coreValues.map((v, i) => (
              <div key={i} className="why-card">
                <div className="why-icons">{v.icon}</div>
                <div className="why-titles">{v.title}</div>
                <div className="why-descs">{v.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── COMMITMENT / FINAL ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Our Commitment
            </div>
            <h2 className="s-title">
              More Than Software —<br />
              <span>A Strategic Advantage</span>
            </h2>
            <p
              className="s-sub"
              style={{ margin: "0 auto 16px", maxWidth: 640 }}
            >
              We are committed to helping businesses transform how they operate
              through a unified, intelligent platform that enables long-term
              growth, operational excellence, and complete organizational
              control.
            </p>
            <p
              className="s-sub"
              style={{ margin: "0 auto 48px", maxWidth: 640 }}
            >
              Byposs is a leading business management software offering a
              powerful cloud-based SaaS platform that integrates CRM, ERP, HRMS,
              Inventory, and Accounting into one seamless solution.
            </p>

            {/* Keyword Tags — same pill style as Platform Architecture on HomePage */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                justifyContent: "center",
              }}
            >
              {keywords.map((tag, i) => (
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
          </div>
        </section>

        {/* ── CTA ── */}
        {/* <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Ready to Transform
              <br />
              Your Business?
            </h2>
            <p className="cta-s">
              Join 500+ businesses running on Byposs — the all-in-one Business
              Operating System.
            </p>
            <div className="cta-acts">
              <button className="btn-primarys">Start Free Trial</button>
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
            <p className="cta-note">
              No credit card required · Setup in minutes · Cancel anytime
            </p>
          </div>
        </section> */}
      </div>
    </>
  );
}
