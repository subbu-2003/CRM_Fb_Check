import React, { useState } from "react";
import { Row, Col, Typography } from "antd";
import {
  ThunderboltOutlined,
  UserOutlined,
  ApiOutlined,
  SafetyOutlined,
  BarChartOutlined,
  CloudOutlined,
  LaptopOutlined,
  RobotOutlined,
  CustomerServiceOutlined,
  TrophyOutlined,
} from "@ant-design/icons";

const { Title } = Typography;

// ─────────────────────────────────────────────────────────────
//  COLOR PALETTE
// ─────────────────────────────────────────────────────────────
const colors = {
  pageBg:        "linear-gradient(135deg, rgb(240, 249, 255) 0%, rgb(224, 242, 254) 100%)",
  headingGrad:   "linear-gradient(135deg, rgb(11, 29, 58) 0%, rgb(17, 73, 141) 100%)",
  navyDark:      "rgb(11, 29, 58)",
  bodyText:      "rgb(51, 65, 85)",
  subText:       "rgb(100, 116, 139)",
  cardBg:        "#ffffff",
  cardBorder:    "#dbeafe",
  cardBorderHov: "rgb(9, 109, 217)",
  cardShadow:    "0 4px 20px rgba(9, 109, 217, 0.07)",
  cardShadowHov: "0 14px 40px rgba(9, 109, 217, 0.18)",
  iconBg:        "rgba(9, 109, 217, 0.09)",
  iconBgHov:     "linear-gradient(135deg, rgb(0, 21, 41), rgb(9, 109, 217))",
  iconColor:     "rgb(9, 109, 217)",
  iconColorHov:  "#ffffff",
};

// ─────────────────────────────────────────────────────────────
//  FEATURE DATA
// ─────────────────────────────────────────────────────────────
const features = [
  {
    icon: <ThunderboltOutlined />,
    title: "End-to-End CRM Automation",
    desc: "From lead capture to deal closure, every process is streamlined and digitized for maximum sales efficiency.",
  },
  {
    icon: <UserOutlined />,
    title: "Customer-Centric Approach",
    desc: "We prioritize customers with quick access to data, automated follow-ups, and transparent communication.",
  },
  // ── removed: Seamless Department Integration ──
  {
    icon: <SafetyOutlined />,
    title: "Secure & Compliant",
    desc: "Protects customer data with enterprise-grade encryption and compliance with global data standards.",
  },
  {
    icon: <BarChartOutlined />,
    title: "Real-Time Analytics",
    desc: "Empowers data-driven decisions with intelligent dashboards and fully customizable sales reports.",
  },
  // ── removed: Cloud & On-Premise Options ──
  {
    icon: <LaptopOutlined />,
    title: "User-Friendly Experience",
    desc: "An intuitive interface that's easy to adopt for sales reps, managers, and administrators alike.",
  },
  {
    icon: <RobotOutlined />,
    title: "Future-Ready Technology",
    desc: "Engineered to integrate AI, smart automation, and advanced analytics — building tomorrow's CRM today.",
  },
  {
    icon: <CustomerServiceOutlined />,
    title: "Dedicated Support",
    desc: "Powered by E2o Technologies — offering 24/7 technical support and continuous product innovation.",
  },
];

// ─────────────────────────────────────────────────────────────
//  FEATURE CARD COMPONENT
// ─────────────────────────────────────────────────────────────
const FeatureCard = ({ icon, title, desc, compact = false }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background:   colors.cardBg,
        border:       `1.5px solid ${hovered ? colors.cardBorderHov : colors.cardBorder}`,
        borderRadius: "16px",
        padding:      compact ? "20px 24px" : "28px 24px",
        boxShadow:    hovered ? colors.cardShadowHov : colors.cardShadow,
        transform:    hovered ? "translateY(-5px)" : "translateY(0)",
        transition:   "all 0.3s ease",
        cursor:       "default",
        height:       "100%",
      }}
    >
      {/* Icon Circle */}
      <div
        style={{
          width:          50,
          height:         50,
          borderRadius:   "50%",
          background:     hovered ? colors.iconBgHov : colors.iconBg,
          display:        "flex",
          alignItems:     "center",
          justifyContent: "center",
          marginBottom:   "14px",
          transition:     "background 0.3s ease",
          flexShrink:     0,
        }}
      >
        <span
          style={{
            fontSize:   "20px",
            color:      hovered ? colors.iconColorHov : colors.iconColor,
            display:    "flex",
            alignItems: "center",
            transition: "color 0.3s ease",
          }}
        >
          {icon}
        </span>
      </div>

      {/* Card Title */}
      <Title
        level={5}
        style={{
          fontFamily:   "'Montserrat', sans-serif",
          fontSize:     "16px",
          fontWeight:   700,
          color:        colors.navyDark,
          marginBottom: "8px",
          lineHeight:   1.3,
        }}
      >
        {title}
      </Title>

      {/* Description */}
      <p
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize:   "14px",
          color:      colors.bodyText,
          lineHeight: 1.7,
          margin:     0,
        }}
      >
        {desc}
      </p>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
//  MAIN PAGE COMPONENT
// ─────────────────────────────────────────────────────────────
const WhyChooseUs = () => {
  return (
    <div style={{ background: colors.pageBg, minHeight: "100vh", marginTop:"46px" }}>

      {/* SECTION 1 — PAGE HEADING */}
      <div
        style={{
          textAlign: "center",
          padding:   "80px 40px 48px",
          maxWidth:  "720px",
          margin:    "0 auto",
        }}
      >
        {/* Main heading */}
        <Title
          style={{
            fontFamily:           "'Montserrat', sans-serif",
            fontSize:             "38px",
            fontWeight:           800,
            background:           colors.headingGrad,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor:  "transparent",
            backgroundClip:       "text",
            display:              "block",
            marginBottom:         14,
            letterSpacing:        "-0.5px",
            lineHeight:           1.2,
          }}
        >
          Why Choose E2o CRM?
        </Title>

        {/* Subtitle */}
        <p
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize:   "17px",
            color:      colors.subText,
            lineHeight: 1.8,
            margin:     0,
          }}
        >
          E2o CRM redefines sales management by merging technology, automation,
          and intelligence - creating a business ecosystem built for efficiency,
          growth, and customer excellence.
        </p>
      </div>

      {/* SECTION 2 — SPLIT LAYOUT + GRID */}
      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 40px 60px" }}>
        <Row gutter={[36, 28]} align="top">

          {/* LEFT: Stats Panel */}
          <Col xs={24} lg={10}>
            <div
              style={{
                background:     "linear-gradient(135deg, rgb(0,21,41) 0%, rgb(9,109,217) 100%)",
                borderRadius:   "20px",
                padding:        "40px 32px",
                display:        "flex",
                flexDirection:  "column",
                alignItems:     "center",
                justifyContent: "center",
                gap:            "24px",
                textAlign:      "center",
                position:       "sticky",
                top:            "100px",
                boxShadow:      "0 20px 60px rgba(9, 109, 217, 0.25)",
              }}
            >
              {/* Trophy Icon */}
              <div
                style={{
                  width:          100,
                  height:         100,
                  borderRadius:   "50%",
                  background:     "rgba(255,255,255,0.12)",
                  display:        "flex",
                  alignItems:     "center",
                  justifyContent: "center",
                }}
              >
                <TrophyOutlined style={{ fontSize: "40px", color: "#ffffff" }} />
              </div>

              {/* Panel heading */}
              <div>
                <p
                  style={{
                    fontFamily: "'Montserrat', sans-serif",
                    fontSize:   "20px",
                    fontWeight: 800,
                    color:      "#ffffff",
                    margin:     "0 0 8px",
                  }}
                >
                  Trusted by 500+ Businesses
                </p>
                <p
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize:   "14px",
                    color:      "#bfdbfe",
                    margin:     0,
                    lineHeight: 1.7,
                  }}
                >
                  Empowering sales teams across industries with smarter CRM tools
                  built for real growth.
                </p>
              </div>

              {/* Stat badges */}
              <div
                style={{
                  display:        "flex",
                  gap:            "10px",
                  flexWrap:       "wrap",
                  justifyContent: "center",
                }}
              >
                {[
                  { val: "99.9%", label: "Uptime"  },
                  { val: "24/7",  label: "Support" },
                  { val: "500+",  label: "Clients" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{
                      background:   "rgba(255,255,255,0.12)",
                      border:       "1px solid rgba(255,255,255,0.25)",
                      borderRadius: "12px",
                      padding:      "10px 18px",
                      textAlign:    "center",
                      minWidth:     "75px",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "'Montserrat', sans-serif",
                        fontSize:   "18px",
                        fontWeight: 800,
                        color:      "#ffffff",
                      }}
                    >
                      {stat.val}
                    </div>
                    <div
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize:   "12px",
                        color:      "#bfdbfe",
                        marginTop:  "2px",
                      }}
                    >
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Col>

          {/* RIGHT: 2 stacked feature cards (was 3) */}
          <Col xs={24} lg={14}>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {features.slice(0, 2).map((feature, i) => (
                <FeatureCard
                  key={i}
                  icon={feature.icon}
                  title={feature.title}
                  desc={feature.desc}
                  compact={true}
                />
              ))}
            </div>
          </Col>

          {/* 2-column grid: remaining 5 feature cards (was 6) */}
          <Col xs={24}>
            <Row gutter={[20, 20]}>
              {features.slice(2).map((feature, i) => (
                <Col xs={24} sm={12} key={i}>
                  <FeatureCard
                    icon={feature.icon}
                    title={feature.title}
                    desc={feature.desc}
                  />
                </Col>
              ))}
            </Row>
          </Col>

        </Row>
      </div>

    </div>
  );
};

export default WhyChooseUs;