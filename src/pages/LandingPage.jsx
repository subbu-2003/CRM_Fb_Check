import React, { useState } from "react";
import { Layout, Button, Typography, Space, Row, Col, Card, Tag, Tooltip } from "antd";
import {
  CheckCircleFilled,
  CloseCircleFilled,
  TeamOutlined,
  EnvironmentOutlined,
  DollarOutlined,
  MailOutlined,
  BarChartOutlined,
  ApiOutlined,
  MobileOutlined,
  TrophyOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import dashboardpreview from "../assets/dashboard.webp";
import Footer from "../StaticLayout/Footer";
import StaticNavbar from "../StaticLayout/StaticNavbar";

const { Content } = Layout;
const { Title, Text } = Typography;

// ─── Data ────────────────────────────────────────────────────────────────────
const competitors = [
  { name: "CRM E2O", sub: "Growth", highlight: true, badge: "BEST VALUE" },
  { name: "Zoho", sub: "Professional", highlight: false },
  { name: "Leadsquared", sub: "Pro", highlight: false },
  { name: "Hubspot", sub: "Professional", highlight: false },
  { name: "Pipedrive", sub: "Advanced", highlight: false },
  { name: "Salesforce", sub: "Professional", highlight: false },
];

const pricing = [
  { value: "₹4,990", highlight: true },
  { value: "₹14,400", highlight: false },
  { value: "₹25,000", highlight: false },
  { value: "₹82,624", highlight: false },
  { value: "₹16,550", highlight: false },
  { value: "₹61,290", highlight: false },
];

const features = [
  { label: "Lead Management",      icon: <TeamOutlined />,        values: [true,  true,  true,  true,  true,  true]  },
  { label: "Field Sales Tracking", icon: <EnvironmentOutlined />, values: [true,  false, false, false, false, false] },
  { label: "Deal Management",      icon: <DollarOutlined />,      values: [true,  true,  true,  true,  true,  false] },
  { label: "Email Automation",     icon: <MailOutlined />,        values: [true,  true,  false, true,  true,  true]  },
  { label: "Custom Reports",       icon: <BarChartOutlined />,    values: [true,  true,  false, true,  false, true]  },
  { label: "API Access",           icon: <ApiOutlined />,         values: [true,  true,  true,  true,  true,  true]  },
  { label: "Mobile App",           icon: <MobileOutlined />,      values: [true,  true,  false, true,  true,  false] },
];

// ─── Brand palette derived from rgb(126,179,247) → rgb(58,123,213)
//   light-tint  : #deeeff  (10% of brand on white)
//   mid-tint    : #b8d8fa  (30%)
//   brand-light : #7eb3f7  (100% light stop)
//   brand-dark  : #3a7bd5  (100% dark stop)
//   highlight bg: #e8f2fe  (column highlight cells)
//   hover row   : #d4e8fc
//   hover col   : #c2dcfb
//   intersect   : #a8ceF9

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

  /* ── Section wrapper ── */
  .comparison-section {
    padding: 100px 32px 96px;
    background: linear-gradient(180deg, #f5f9ff 0%, #eaf3ff 100%);
    font-family: 'Inter', sans-serif;
  }

  /* ── Card shell ── */
  .comparison-wrap {
    border-radius: 28px;
    overflow: hidden;
    box-shadow:
      0 32px 96px rgba(58, 123, 213, 0.18),
      0 6px 24px rgba(58, 123, 213, 0.08);
    background: #fff;
    border: 1.5px solid #b8d8fa;
  }

  /* ── Table base ── */
  .cmp-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }

  /* ── THEAD ── */
  .cmp-table thead {
    background: linear-gradient(135deg, rgb(126,179,247) 0%, rgb(58,123,213) 100%);
  }
  .cmp-table thead th {
    padding: 30px 18px 26px;
    color: #fff;
    font-weight: 600;
    font-size: 15px;
    text-align: center;
    border: none;
    transition: background 0.22s ease;
    cursor: default;
    user-select: none;
  }
  .cmp-table thead th.col-feature {
    text-align: left;
    padding-left: 36px;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    width: 240px;
    color: rgba(255,255,255,0.78);
  }
  .cmp-table thead th.col-highlight {
    background: rgba(255,255,255,0.18);
  }
  .cmp-table thead th.col-hovered:not(.col-feature) {
    background: rgba(255,255,255,0.28) !important;
  }
  .cmp-table thead th.col-highlight.col-hovered {
    background: rgba(255,255,255,0.34) !important;
  }

  .col-name-main {
    font-size: 16px;
    font-weight: 800;
    display: block;
    color: #fff;
    line-height: 1.3;
  }
  .col-name-sub {
    font-size: 12px;
    font-weight: 400;
    color: rgba(255,255,255,0.68);
    display: block;
    margin-top: 4px;
  }

  /* ── PRICING ROW ── */
  .row-pricing td {
    padding: 28px 18px;
    text-align: center;
    border-bottom: 2px solid #deeeff;
    font-size: 15px;
    color: #4a6080;
    font-weight: 500;
    background: #f7fbff;
    transition: background 0.18s ease;
    cursor: default;
  }
  .row-pricing td.col-feature {
    text-align: left;
    padding-left: 36px;
    font-size: 16px;
    font-weight: 700;
    color: #1a3355;
    background: #f7fbff;
  }
  .row-pricing td.col-highlight {
    background: #deeeff !important;
  }

  /* ── FEATURE ROWS ── */
  .row-feature td {
    padding: 20px 18px;
    text-align: center;
    border-bottom: 1px solid #edf4fd;
    vertical-align: middle;
    transition: background 0.18s ease;
    cursor: default;
    background: #fff;
  }
  .row-feature:last-child td { border-bottom: none; }
  .row-feature td.col-feature {
    text-align: left;
    padding-left: 36px;
    background: #fff;
  }
  .row-feature td.col-highlight {
    background: #edf6ff !important;
  }
  .row-feature:nth-child(even) td {
    background: #f9fcff;
  }
  .row-feature:nth-child(even) td.col-highlight {
    background: #e4f1fd !important;
  }

  /* ── ROW HOVER ── */
  .row-pricing:hover td,
  .row-pricing:hover td.col-feature {
    background: #d4e8fc !important;
  }
  .row-pricing:hover td.col-highlight {
    background: #bddafa !important;
  }
  .row-feature:hover td,
  .row-feature:hover td.col-feature {
    background: #d4e8fc !important;
  }
  .row-feature:hover td.col-highlight {
    background: #bddafa !important;
  }

  /* ── COLUMN HOVER ── */
  .cmp-table td.col-hovered {
    background: #c2dcfb !important;
  }
  .cmp-table td.col-hovered.col-highlight {
    background: #aacef9 !important;
  }

  /* ── ROW + COL intersect ── */
  .row-pricing:hover td.col-hovered,
  .row-feature:hover td.col-hovered {
    background: #97c3f8 !important;
  }
  .row-pricing:hover td.col-hovered.col-highlight,
  .row-feature:hover td.col-hovered.col-highlight {
    background: #7eb3f7 !important;
  }

  /* ── PRICES ── */
  .price-main {
    font-size: 28px;
    font-weight: 900;
    background: linear-gradient(135deg, rgb(126,179,247) 0%, rgb(58,123,213) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    line-height: 1.15;
    display: block;
  }
  .price-mo {
    font-size: 12px;
    color: #8aa8c8;
    font-weight: 500;
    margin-top: 2px;
    display: block;
  }
  .price-normal {
    font-size: 17px;
    font-weight: 700;
    color: #3a5070;
    display: block;
  }

  /* ── FEATURE LABEL ── */
  .feat-label {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 15px;
    font-weight: 600;
    color: #1e3a5f;
    white-space: nowrap;
  }
  .feat-icon {
    width: 40px;
    height: 40px;
    border-radius: 11px;
    background: linear-gradient(135deg, #deeeff 0%, #b8d8fa 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #3a7bd5;
    font-size: 17px;
    flex-shrink: 0;
    box-shadow: 0 3px 10px rgba(58,123,213,0.18);
  }

  /* ── BADGE ── */
  .best-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: linear-gradient(90deg, #f59e0b 0%, #f97316 100%);
    color: #fff;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.09em;
    padding: 4px 12px;
    border-radius: 20px;
    text-transform: uppercase;
    margin-bottom: 10px;
    box-shadow: 0 3px 10px rgba(249,115,22,0.40);
  }

  /* ── SCROLL ── */
  .cmp-scroll {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  @media (max-width: 768px) {
    .comparison-section { padding: 60px 16px 60px; }
    .cmp-table { min-width: 740px; }
    .cmp-table thead th,
    .row-pricing td,
    .row-feature td { padding: 14px 10px; font-size: 12px; }
    .cmp-table thead th.col-feature,
    .row-pricing td.col-feature,
    .row-feature td.col-feature { padding-left: 16px; width: 160px; }
    .price-main { font-size: 18px; }
    .price-normal { font-size: 13px; }
    .feat-icon { width: 30px; height: 30px; font-size: 13px; border-radius: 8px; }
    .feat-label { font-size: 12px; gap: 9px; }
    .col-name-main { font-size: 13px; }
  }
`;

// ─── ComparisonTable Component ────────────────────────────────────────────────
const ComparisonTable = () => {
  const [hoveredCol, setHoveredCol] = useState(null);

  const tdClass = (colIdx) => {
    const cls = [];
    if (colIdx === 1) cls.push("col-highlight");
    if (hoveredCol === colIdx) cls.push("col-hovered");
    return cls.join(" ");
  };

  const thClass = (colIdx) => {
    const cls = [];
    if (colIdx === 1) cls.push("col-highlight");
    if (hoveredCol === colIdx) cls.push("col-hovered");
    return cls.join(" ");
  };

  return (
    <>
      <style>{css}</style>
      <section className="comparison-section">

        {/* Section heading */}
        <Row justify="center" style={{ marginBottom: 56 }}>
          <Col xs={24} style={{ textAlign: "center" }}>
            <Tag
              icon={<TrophyOutlined />}
              style={{
                marginBottom: 18,
                fontSize: 13,
                padding: "6px 20px",
                borderRadius: 20,
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                background: "linear-gradient(135deg, #deeeff 0%, #b8d8fa 100%)",
                color: "#3a7bd5",
                border: "1.5px solid #7eb3f7",
              }}
            >
              Why Choose Us
            </Tag>
            <Title
              level={2}
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 900,
                color: "#1a3355",
                marginBottom: 14,
                fontSize: "clamp(28px, 4vw, 42px)",
                lineHeight: 1.2,
              }}
            >
              CRM - Competitor Comparison
            </Title>
          </Col>
        </Row>

        {/* Table card — full width container */}
        <Row justify="center">
          <Col xs={24} xxl={22}>
            <div className="comparison-wrap">
              <div className="cmp-scroll">
                <table className="cmp-table">

                  {/* THEAD */}
                  <thead>
                    <tr>
                      <th className="col-feature">Features</th>
                      {competitors.map((c, ci) => (
                        <th
                          key={ci}
                          className={thClass(ci + 1)}
                          onMouseEnter={() => setHoveredCol(ci + 1)}
                          onMouseLeave={() => setHoveredCol(null)}
                        >
                          {c.badge && (
                            <div>
                              <span className="best-badge">
                                <ThunderboltOutlined style={{ fontSize: 10 }} />
                                {c.badge}
                              </span>
                            </div>
                          )}
                          <span className="col-name-main">{c.name}</span>
                          <span className="col-name-sub">{c.sub}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  {/* TBODY */}
                  <tbody>
                    {/* Pricing row */}
                    <tr className="row-pricing">
                      <td className="col-feature">Pricing for 10 users</td>
                      {pricing.map((p, pi) => (
                        <td
                          key={pi}
                          className={tdClass(pi + 1)}
                          onMouseEnter={() => setHoveredCol(pi + 1)}
                          onMouseLeave={() => setHoveredCol(null)}
                        >
                          {p.highlight ? (
                            <>
                              <span className="price-main">{p.value}</span>
                              <span className="price-mo">/month</span>
                            </>
                          ) : (
                            <>
                              <span className="price-normal">{p.value}</span>
                              <span className="price-mo">/month</span>
                            </>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Feature rows */}
                    {features.map((f, fi) => (
                      <tr key={fi} className="row-feature">
                        <td className="col-feature">
                          <div className="feat-label">
                            <div className="feat-icon">{f.icon}</div>
                            {f.label}
                          </div>
                        </td>
                        {f.values.map((val, vi) => (
                          <td
                            key={vi}
                            className={tdClass(vi + 1)}
                            onMouseEnter={() => setHoveredCol(vi + 1)}
                            onMouseLeave={() => setHoveredCol(null)}
                          >
                            <Tooltip
                              title={val ? "Available" : "Not available"}
                              placement="top"
                              mouseEnterDelay={0.25}
                              color={val ? "#3a7bd5" : "#f87171"}
                            >
                              {val ? (
                                <CheckCircleFilled style={{ fontSize: 24, color: "#3a9e5f" }} />
                              ) : (
                                <CloseCircleFilled style={{ fontSize: 24, color: "#f87171" }} />
                              )}
                            </Tooltip>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Col>
        </Row>
      </section>
    </>
  );
};

// ─── LandingPage ─────────────────────────────────────────────────────────────
const LandingPage = () => {
  return (
    <Layout
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(180deg, #dff3ff 0%, #f8fbff 60%, #ffffff 100%)",
      }}
    >
      {/* NAVBAR */}

      {/* <Header
        style={{
          background: "transparent",
          padding: "0 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 22, letterSpacing: "0.6px" }}>
          CRM E2O
        </div>
        <Space wrap>
          <Button className="btn-secondary">Login</Button>
          <Button className="btn-primary">Get Started</Button>
        </Space>
      </Header> */}

      {/* HERO SECTION */}
      <Content style={{ padding: "80px 24px 0", marginTop: 64 }}>
        <Row justify="center" style={{ marginBottom: 64 }}>
          <Col xs={24} md={20} lg={16} style={{ textAlign: "center" }}>
            <Title
              level={1}
              style={{
                fontSize: "clamp(28px, 6vw, 48px)",
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              Gain Clarity With Smart, <br /> Real-Time Business Insights
            </Title>

            <Text
              style={{
                fontSize: "clamp(14px, 3.5vw, 18px)",
                maxWidth: 640,
                display: "inline-block",
                marginTop: 16,
              }}
            >
              Simplify complex metrics and discover opportunities faster with
              visual reports designed for accuracy, clarity, and growth.
            </Text>

            <Space size="large" wrap style={{ marginTop: 32, justifyContent: "center" }}>
              <Button size="large" className="btn-secondary">Watch Demo</Button>
              <Button size="large" className="btn-primary">Get Started for Free</Button>
            </Space>
          </Col>
        </Row>

        {/* DASHBOARD PREVIEW */}
        <Row justify="center">
          <Col xs={24} md={22} lg={20}>
            <Card
              bordered={false}
              style={{
                borderRadius: 24,
                boxShadow: "0 30px 60px rgba(0,0,0,0.18)",
                padding: 0,
                overflow: "hidden",
                background: "#ffffff",
              }}
            >
              <div className="dashboard-image-wrapper">
                <img
                  src={dashboardpreview}
                  alt="Dashboard Preview"
                  className="dashboard-image"
                />
                <div className="dashboard-blur-bottom" />
              </div>
            </Card>
          </Col>
        </Row>
      </Content>

      {/* COMPARISON TABLE */}
      <ComparisonTable />

    </Layout>
  );
};

export default LandingPage;