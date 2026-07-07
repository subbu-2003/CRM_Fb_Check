import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Row, Col, Card, Typography, Button } from "antd";
import {
  UserOutlined,
  RocketOutlined,
  BarChartOutlined,
  BellOutlined,
  SafetyOutlined,
  CloudOutlined,
  ThunderboltOutlined,
  TeamOutlined,
  GlobalOutlined,
  FileTextOutlined,
  ApiOutlined,
  FundOutlined,
} from "@ant-design/icons";

const { Title, Paragraph } = Typography;

// ─────────────────────────────────────────────────────────────
//  FEATURES DATA
//  → To add a new feature: copy one object and update icon/title/description
//  → To remove: just delete the object from the array
// ─────────────────────────────────────────────────────────────
const features = [
  {
    icon: <UserOutlined />,
    title: "Contact Management",
    description:
      "Store, organize, and access all your customer contacts and interaction history in one central place.",
  },
  {
    icon: <RocketOutlined />,
    title: "Sales Pipeline",
    description:
      "Visualize your sales stages, track deals in real time, and move leads smoothly from prospect to close.",
  },
  {
    icon: <BarChartOutlined />,
    title: "Analytics & Reporting",
    description:
      "Get powerful insights with custom dashboards, performance metrics, and data-driven reports.",
  },
  {
    icon: <ThunderboltOutlined />,
    title: "Workflow Automation",
    description:
      "Automate repetitive tasks, follow-ups, and approvals so your team can focus on what matters most.",
  },
  {
    icon: <BellOutlined />,
    title: "Smart Notifications",
    description:
      "Never miss a lead or follow-up with intelligent real-time alerts and activity reminders.",
  },
  {
    icon: <TeamOutlined />,
    title: "Team Collaboration",
    description:
      "Assign tasks, share notes, and collaborate across departments for a unified customer experience.",
  },
  {
    icon: <FileTextOutlined />,
    title: "Leads & Opportunities",
    description:
      "Capture, qualify, and nurture leads through every stage of the customer journey with ease.",
  },
  {
    icon: <GlobalOutlined />,
    title: "Multi-Channel Support",
    description:
      "Manage customer interactions from email, phone, chat, and social media in a single unified inbox.",
  },
  {
    icon: <ApiOutlined />,
    title: "Seamless Integrations",
    description:
      "Connect E2o CRM with your favorite tools — ERP, email platforms, payment gateways, and more.",
  },
  {
    icon: <SafetyOutlined />,
    title: "Security & Compliance",
    description:
      "Enterprise-grade data protection with role-based access control, encryption, and full audit logs.",
  },
  {
    icon: <CloudOutlined />,
    title: "Cloud Infrastructure",
    description:
      "Reliable, scalable cloud hosting ensures 99.9% uptime and secure access from any device, anywhere.",
  },
  {
    icon: <FundOutlined />,
    title: "Revenue Forecasting",
    description:
      "Predict future revenue with AI-driven forecasting models and historical sales trend analysis.",
  },
];

// ─────────────────────────────────────────────────────────────
//  COLOR PALETTE
//  → All colors are defined here — change one place, updates everywhere
// ─────────────────────────────────────────────────────────────
const colors = {
  gradientStart: "rgb(0, 21, 41)",      // deep navy (from brief)
  gradientEnd:   "rgb(9, 109, 217)",    // bright blue (from brief)
  primary:       "#096dd9",             // main blue used across the page
  primaryLight:  "#1890ff",            // slightly lighter blue
  iconBg:        "rgba(9, 109, 217, 0.09)",  // soft blue circle behind icons
  iconColor:     "#096dd9",            // icon color (normal state)
  cardBg:        "#ffffff",            // white card background
  border:        "#dbeafe",            // light blue border (normal)
  borderHover:   "#096dd9",           // blue border on hover
  textDark:      "#0a1628",            // dark heading text
  textMedium:    "#3b5068",           // medium text (subtitles)
  textLight:     "#64748b",           // light text (descriptions)
  // ↓ Updated page background as requested
  pageBg:        "linear-gradient(135deg, rgb(240, 249, 255) 0%, rgb(224, 242, 254) 100%)",
};

// ─────────────────────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────────────────────
const Features = () => {

  // Tracks which card index is currently hovered (null = none)
  const [hovered, setHovered] = useState(null);

  return (
    <div
      style={{
        padding: "120px 120px 100px",
        background: colors.pageBg,
        minHeight: "100vh",
      }}
    >
      {/* ── SEO Meta Tags ── */}
      <Helmet>
        <title>Features - E2o CRM | Intelligent CRM for Modern Businesses</title>
        <meta
          name="description"
          content="Explore E2o CRM's powerful features — contact management, sales pipeline, automation, analytics, integrations, and more."
        />
        <meta
          name="keywords"
          content="crm features, sales pipeline, contact management, workflow automation, crm analytics, cloud crm"
        />
        {/* Load custom fonts */}
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </Helmet>

      {/* ══════════════════════════════
           SECTION 1 — PAGE HEADER
          ══════════════════════════════ */}
      <Row justify="center" style={{ marginBottom: 24 }}>
        <Col xs={24} md={18} lg={14} style={{ textAlign: "center" }}>

          {/* Main heading — gradient text as requested */}
          <Title
            style={{
              fontFamily: "'Montserrat', sans-serif",
              fontSize: "42px",
              fontWeight: 800,
              // Gradient text effect
              background: "linear-gradient(135deg, rgb(11, 29, 58) 0%, rgb(17, 73, 141) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              display: "block",
              marginBottom: 16,
              letterSpacing: "-0.5px",
              lineHeight: 1.2,
            }}
          >
            Features
          </Title>
        </Col>
      </Row>

      {/* ══════════════════════════════
           SECTION 2 — FEATURE CARDS
           3 columns on desktop, 2 on tablet, 1 on mobile
          ══════════════════════════════ */}
      <Row gutter={[28, 28]}>
        {/* Loop through features array and render one card per feature */}
        {features.map((feature, index) => (
          <Col xs={24} sm={12} lg={8} key={index}>
            <Card
              bordered={false}
              // Set hovered index on mouse enter, clear on leave
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              style={{
                background: colors.cardBg,
                borderRadius: "16px",
                // Border changes color when this card is hovered
                border: `1.5px solid ${hovered === index ? colors.borderHover : colors.border}`,
                padding: "32px 28px",
                height: "100%",
                cursor: "pointer",
                transition: "all 0.3s ease",
                // Card lifts up when hovered
                transform: hovered === index ? "translateY(-6px)" : "translateY(0)",
                // Shadow deepens on hover
                boxShadow:
                  hovered === index
                    ? "0 16px 48px rgba(9, 109, 217, 0.15)"
                    : "0 2px 12px rgba(0, 0, 0, 0.04)",
              }}
              bodyStyle={{ padding: 0 }} // Remove Ant Design default inner padding
            >
              {/* — Icon Circle —
                  Background switches to gradient when hovered */}
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: "50%",
                  background:
                    hovered === index
                      ? `linear-gradient(135deg, ${colors.gradientStart}, ${colors.gradientEnd})`
                      : colors.iconBg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 22,
                  transition: "background 0.3s ease",
                }}
              >
                <span
                  style={{
                    fontSize: "26px",
                    // Icon color: white on hover, blue on normal
                    color: hovered === index ? "#ffffff" : colors.iconColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "color 0.3s ease",
                  }}
                >
                  {feature.icon}
                </span>
              </div>

              {/* — Feature Title — */}
              <Title
                level={4}
                style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "18px",
                  fontWeight: 700,
                  color: colors.textDark,
                  marginBottom: 10,
                }}
              >
                {feature.title}
              </Title>

              {/* — Feature Description — */}
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "15px",
                  lineHeight: 1.75,
                  color: colors.textLight,
                  margin: 0,
                }}
              >
                {feature.description}
              </p>
            </Card>
          </Col>
        ))}
      </Row>
    </div> // end page wrapper
  );
};

export default Features;