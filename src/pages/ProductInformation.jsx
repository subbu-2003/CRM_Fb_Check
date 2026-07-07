import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Row, Col, Typography } from "antd";
import { CheckCircleFilled } from "@ant-design/icons";

const { Title } = Typography;

// ─────────────────────────────────────────────────────────────
//  COLOR PALETTE
//  Edit these values to change colors across the whole page
// ─────────────────────────────────────────────────────────────
const colors = {
  pageBg:      "#f0f9ff",                          // light blue page background
  headingTop:  "rgb(11, 29, 58)",                  // dark navy
  headingBot:  "rgb(17, 73, 141)",                 // medium blue
  accent:      "rgb(9, 109, 217)",                 // blue for icons & badges
  accentLight: "rgba(9, 109, 217, 0.08)",          // very light blue tint
  cardBg:      "#ffffff",                          // white card
  cardBorder:  "#bfdbfe",                          // soft blue border
  titleText:   "rgb(11, 29, 58)",                  // dark navy card title
  bodyText:    "rgb(51, 65, 85)",                  // slate body text
  badgeBg:     "rgb(11, 29, 58)",                  // dark badge background
  badgeText:   "#ffffff",                          // white badge number
  divider:     "rgba(9, 109, 217, 0.15)",          // subtle blue divider line
};

// ─────────────────────────────────────────────────────────────
//  PRODUCT DATA
//  Add/remove/edit cards here — rest of the UI updates auto
// ─────────────────────────────────────────────────────────────
const products = [
  {
    title: "Contact Management",
    points: [
      "Centralized storage of all customer profiles and records",
      "Full interaction history — calls, emails, meetings, and notes",
      "Custom fields and tags to segment your contacts",
      "Bulk import and export of contacts via CSV",
      "Duplicate detection and smart data merging",
      "Contact activity timeline for complete visibility",
    ],
  },
  {
    title: "Sales Pipeline",
    points: [
      "Visual drag-and-drop kanban pipeline view",
      "Create multiple pipelines for different products or teams",
      "Deal stage tracking with probability scoring",
      "Automated deal progression based on activity triggers",
      "Win/loss analysis and sales cycle reporting",
      "Real-time pipeline value and forecast summary",
    ],
  },
  {
    title: "Leads & Opportunities",
    points: [
      "Capture leads from web forms, email, and social media",
      "Lead scoring based on engagement and behavior",
      "Auto-assign leads to the right sales representative",
      "Nurture leads through personalized drip campaigns",
      "Track lead source to measure marketing ROI",
      "Convert qualified leads to deals in one click",
    ],
  },
  {
    title: "Workflow Automation",
    points: [
      "Build automated workflows using a visual flow builder",
      "Trigger actions based on events, time, or field changes",
      "Auto-send emails and notifications to leads or customers",
      "Create task reminders for follow-ups automatically",
      "Approval workflows for deals, discounts, and documents",
      "Reduce manual effort and eliminate repetitive tasks",
    ],
  },
  {
    title: "Analytics & Reporting",
    points: [
      "Customizable dashboards for sales and management teams",
      "Real-time reports on leads, deals, and revenue",
      "Team performance metrics and individual KPI tracking",
      "Funnel analysis to identify drop-off points",
      "Reports exportable in PDF and Excel formats",
      "Trend analysis for long-term business planning",
    ],
  },
  {
    title: "Team Collaboration",
    points: [
      "Shared notes, tasks, and activity logs per contact or deal",
      "Mention teammates in comments and activity threads",
      "Role-based access control for data security",
      "Internal chat and notification center",
      "Assign and track tasks across team members",
      "Collaborative deal rooms for major accounts",
    ],
  },
  {
    title: "Multi-Channel Communication",
    points: [
      "Unified inbox for email, phone, chat, and social media",
      "Two-way email sync with Gmail and Outlook",
      "SMS and WhatsApp messaging integration",
      "Call logging with automatic duration tracking",
      "Scheduled follow-up reminders across all channels",
      "Communication history linked to each contact record",
    ],
  },
  {
    title: "Integrations & API",
    points: [
      "Native integration with popular ERP and accounting tools",
      "REST API for building custom integrations",
      "Webhook support for real-time data sync",
      "Connect with marketing platforms like Mailchimp and HubSpot",
      "Payment gateway integration for invoicing and billing",
      "Zapier and third-party automation platform support",
    ],
  },
  {
    title: "Technology & Security",
    points: [
      "Cloud-based infrastructure with 99.9% uptime guarantee",
      "End-to-end encrypted data storage and transmission",
      "Role-based access control and granular permissions",
      "Full audit trail and activity log for compliance",
      "GDPR-ready with data export and deletion controls",
      "Mobile and web access from any device, anywhere",
    ],
  },
];

// ─────────────────────────────────────────────────────────────
//  SINGLE PRODUCT CARD COMPONENT
//  Accepts: index (card number), title, emoji, points array
//  Cards alternate between two styles based on even/odd index
// ─────────────────────────────────────────────────────────────
const ProductCard = ({ product, index }) => {
  // Track whether the mouse is hovering over this card
  const [hovered, setHovered] = useState(false);

  // Even-index cards get a white background
  // Odd-index cards get a light blue tinted background
  const isAlternate = index % 2 !== 0;

  return (
    <div
      // Hover events to change shadow and lift card up slightly
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        /* ── Card Container ── */
        background: isAlternate ? colors.accentLight : colors.cardBg,
        border: `1.5px solid ${hovered ? colors.accent : colors.cardBorder}`,
        borderRadius: "20px",
        padding: "0",                        // padding handled inside sections
        height: "100%",
        overflow: "hidden",                  // keeps inner sections inside rounded corners
        boxShadow: hovered
          ? "0 16px 48px rgba(9, 109, 217, 0.18)"
          : "0 4px 20px rgba(9, 109, 217, 0.07)",
        transform: hovered ? "translateY(-6px)" : "translateY(0)",
        transition: "all 0.3s ease",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ══════════════════════════════════════
           CARD HEADER
           — Contains the badge number, emoji, and title
          ══════════════════════════════════════ */}
      <div
        style={{
          /* Blue top strip that contains title area */
          background: hovered
            ? "linear-gradient(135deg, rgb(11, 29, 58), rgb(9, 109, 217))"
            : "linear-gradient(135deg, rgb(17, 73, 141), rgb(11, 29, 58))",
          padding: "24px 28px 20px",
          display: "flex",
          alignItems: "center",
          gap: "14px",
          transition: "background 0.3s ease",
        }}
      >
        {/* ── Badge: shows the card number ── */}
        <div
          style={{
            background: "rgba(255,255,255,0.15)",
            border: "1.5px solid rgba(255,255,255,0.3)",
            borderRadius: "10px",
            width: "38px",
            height: "38px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,                   // don't let badge shrink
            fontFamily: "'Courier New', monospace",
            fontSize: "13px",
            fontWeight: 700,
            color: "#ffffff",
            letterSpacing: "0.5px",
          }}
        >
          {/* Shows "01", "02", etc. with leading zero */}
          {String(index + 1).padStart(2, "0")}
        </div>

        {/* ── Card Title ── */}
        <Title
          level={4}
          style={{
            fontFamily: "'Montserrat', sans-serif",
            fontSize: "17px",
            fontWeight: 700,
            color: "#ffffff",
            margin: 0,
            lineHeight: 1.3,
          }}
        >
          {product.title}
        </Title>
      </div>

      {/* ── Decorative zigzag divider between header and body ── */}
      <div style={{ lineHeight: 0 }}>
        <svg
          viewBox="0 0 400 12"
          width="100%"
          height="12"
          preserveAspectRatio="none"
          style={{ display: "block" }}
        >
          {/* A wavy path that acts as a visual separator */}
          <path
            d="M0,0 L20,10 L40,0 L60,10 L80,0 L100,10 L120,0 L140,10 L160,0 L180,10 L200,0 L220,10 L240,0 L260,10 L280,0 L300,10 L320,0 L340,10 L360,0 L380,10 L400,0 L400,12 L0,12 Z"
            fill={isAlternate ? colors.accentLight : colors.cardBg}
          />
        </svg>
      </div>

      {/* ══════════════════════════════════════
           CARD BODY
           — Contains the list of feature bullet points
          ══════════════════════════════════════ */}
      <div
        style={{
          padding: "20px 28px 28px",
          flex: 1,                           // fill remaining card height
          background: isAlternate ? colors.accentLight : colors.cardBg,
        }}
      >
        {/* Loop over each feature point and render it */}
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {product.points.map((point, i) => (
            <li
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "10px",
                /* Add a thin divider line between items (not after the last one) */
                borderBottom:
                  i < product.points.length - 1
                    ? `1px dashed ${colors.divider}`
                    : "none",
                paddingBottom: i < product.points.length - 1 ? "11px" : 0,
                marginBottom: i < product.points.length - 1 ? "11px" : 0,
              }}
            >
              {/* ── Blue check icon ── */}
              <CheckCircleFilled
                style={{
                  color: colors.accent,
                  fontSize: "16px",
                  flexShrink: 0,             // prevent icon from shrinking
                  marginTop: "3px",
                }}
              />

              {/* ── Feature text ── */}
              <span
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  lineHeight: 1.65,
                  color: colors.bodyText,
                }}
              >
                {point}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
//  MAIN PAGE COMPONENT
// ─────────────────────────────────────────────────────────────
const ProductInformation = () => {
  return (
    <div
      style={{
        padding: "100px 80px 100px",
        background: colors.pageBg,
        minHeight: "100vh",
      }}
    >
      {/* ── SEO Meta Tags ── */}
      <Helmet>
        <title>Product Information - E2o CRM</title>
        <meta
          name="description"
          content="Explore detailed product information for E2o CRM — contact management, sales pipeline, automation, reporting, integrations, and more."
        />
        {/* Load Google Fonts used in this page */}
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </Helmet>

      {/* ══════════════════════════════════════
           PAGE HEADER SECTION
           — Large gradient heading + subtitle text
          ══════════════════════════════════════ */}
      <Row justify="center" style={{ marginBottom: 26 }}>
        <Col xs={24} md={16} style={{ textAlign: "center" }}>

          {/* ── Small label above the main title ── */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(9, 109, 217, 0.1)",
              border: "1px solid rgba(9, 109, 217, 0.2)",
              borderRadius: "100px",
              padding: "6px 18px",
              marginBottom: "20px",
              fontFamily: "'Inter', sans-serif",
              fontSize: "13px",
              fontWeight: 600,
              color: colors.accent,
              letterSpacing: "0.5px",
              textTransform: "uppercase",
            }}
          >
            ✦ E2o CRM Platform
          </div>

          {/* ── Main gradient page title ── */}
          <Title
            style={{
              fontFamily: "'Montserrat', sans-serif",
              fontSize: "46px",
              fontWeight: 800,
              background: `linear-gradient(135deg, ${colors.headingTop} 0%, ${colors.headingBot} 100%)`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              display: "block",
              marginBottom: "16px",
              letterSpacing: "-0.5px",
              lineHeight: 1.15,
            }}
          >
            Product Information
          </Title>
        </Col>
      </Row>

      {/* ══════════════════════════════════════
           PRODUCT CARDS GRID
           — 3 columns on desktop, 2 on tablet, 1 on mobile
          ══════════════════════════════════════ */}
      <Row gutter={[28, 28]}>
        {products.map((product, index) => (
          <Col xs={24} sm={12} lg={8} key={index}>
            {/* Render each card using the ProductCard component above */}
            <ProductCard product={product} index={index} />
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default ProductInformation;