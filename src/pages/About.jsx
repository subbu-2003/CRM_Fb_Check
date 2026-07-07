import React from "react";
import { Helmet } from "react-helmet-async";
import { Typography, Row, Col, Image, Divider, Card, Button, Space } from "antd";
import { 
  CheckCircleOutlined, 
  RocketOutlined, 
  SafetyOutlined,
  ThunderboltOutlined,
  GlobalOutlined,
  TeamOutlined
} from '@ant-design/icons';

const { Title, Paragraph, Text } = Typography;

const About = () => {
  // Color palette
  const colors = {
    primary: "#2563eb",
    primaryDark: "#1e40af",
    secondary: "#0f172a",
    accent: "#3b82f6",
    textDark: "#0f172a",
    textMedium: "#475569",
    textLight: "#64748b",
    background: "#f8fafc",
    cardBg: "#ffffff",
    border: "#e2e8f0",
  };

  // Page container
  const pageStyle = {
    padding: "100px 120px",
    background: "linear-gradient(135deg, rgb(240, 249, 255) 0%, rgb(224, 242, 254) 100%)",
    minHeight: "100vh",
  };

  // Typography styles
  // const mainHeadingStyle = {
  //   fontFamily: "'Montserrat', sans-serif",
  //   fontSize: "56px",
  //   fontWeight: 700,
  //   color: "#0f172a",
  //   marginBottom: 16,
  //   letterSpacing: "-1px",
  //   lineHeight: 1.1,
  // };

  // const taglineStyle = {
  //   fontFamily: "'Inter', sans-serif",
  //   fontSize: "20px",
  //   fontWeight: 400,
  //   lineHeight: 1.6,
  //   color: colors.textMedium,
  //   marginBottom: 20,
  // };

  const sectionHeadingStyle = {
    fontFamily: "'Montserrat', sans-serif",
    fontSize: "40px",
    fontWeight: 700,
    color: "#1e293b",
    marginBottom: 24,
    lineHeight: 1.2,
    letterSpacing: "-0.5px",
  };

  const subsectionHeadingStyle = {
    fontFamily: "'Montserrat', sans-serif",
    fontSize: "28px",
    fontWeight: 600,
    color: "#1e293b",
    marginBottom: 16,
    lineHeight: 1.3,
  };

  const paragraphStyle = {
    fontFamily: "'Inter', sans-serif",
    fontSize: "17px",
    lineHeight: 1.8,
    color: "#475569",
    marginBottom: 20,
  };

  const listItemStyle = {
    fontFamily: "'Inter', sans-serif",
    fontSize: "16px",
    lineHeight: 1.7,
    color: "#64748b",
  };

  const listItemBoldStyle = {
    color: colors.textDark,
    fontWeight: 600,
    fontSize: "17px",
  };

  const sectionSpacing = {
    marginBottom: 100,
  };

  const imageStyle = {
    borderRadius: 16,
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.08)",
  };

  const valueCardStyle = {
    borderRadius: 12,
    border: `1px solid ${colors.border}`,
    padding: "28px 24px",
    height: "100%",
    transition: "all 0.3s ease",
    cursor: "pointer",
  };

  return (
    <div style={pageStyle}>
      <Helmet>
        <title>About Us - E2o CRM | Intelligent CRM Built for Modern Businesses</title>
        <meta
          name="description"
          content="E2o CRM - Next-generation cloud-based Customer Relationship Management platform by The E2o Technologies Private Limited. Empowering businesses with intelligent, scalable CRM solutions."
        />
        <meta
          name="keywords"
          content="cloud crm software, crm software india, best crm for business, enterprise crm platform, cloud based crm system, customer relationship management software, secure scalable crm platform"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Inter:wght@400;500;600;700&family=Roboto:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </Helmet>

      {/* PAGE HEADER */}
      {/* <Row style={{ marginBottom: 80 }}>
        <Col xs={24} md={20}>
          <Title style={mainHeadingStyle}>
            Intelligent CRM Built for Modern Businesses
          </Title>
          <Paragraph style={taglineStyle}>
            E2o CRM - Empowering businesses with a next-generation, cloud-based Customer Relationship 
            Management platform designed to build stronger relationships, streamline operations, and 
            accelerate sustainable growth.
          </Paragraph>
          <Divider style={{ borderColor: colors.primary, borderWidth: 2, margin: "32px 0 0 0", width: "80px" }} />
        </Col>
      </Row> */}

      {/* SECTION 1: About E2o CRM */}
      <Row gutter={[80, 60]} align="middle" style={{sectionSpacing, marginTop: 40}}>
        <Col xs={24} md={12}>
          <Title level={2} style={sectionHeadingStyle}>
            About E2o CRM
          </Title>

          <Paragraph style={paragraphStyle}>
            E2o CRM, powered by <Text strong style={{ color: colors.primary }}>The E2o Technologies Private Limited</Text>, 
            is a next-generation platform that empowers businesses with an elegant, scalable, and intelligent solution 
            that centralizes customer data, automates workflows, and delivers real-time insights.
          </Paragraph>

          <Paragraph style={paragraphStyle}>
            We believe customer relationships are the foundation of every successful organization. Our platform 
            enables teams to work smarter, faster, and more efficiently with a modern, intuitive interface built 
            on secure cloud infrastructure.
          </Paragraph>

          <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
            Built to adapt to organizations of all sizes—from startups and growing enterprises to large-scale 
            institutions—E2o CRM ensures flexibility, reliability, and performance without technological limitations.
          </Paragraph>
        </Col>

        <Col xs={24} md={12}>
          <Image
            src="/images/About/about.webp"
            alt="E2o CRM Dashboard"
            preview={false}
            width="100%"
            style={imageStyle}
          />
        </Col>
      </Row>

      {/* SECTION 2: Vision & Mission */}
      <Row gutter={[60, 60]} style={{sectionSpacing, marginTop: 80}}>
        <Col xs={24} md={12}>
          <Card
            bordered={false}
            style={{
              background: "linear-gradient(135deg, #1e40af 0%, #2563eb 100%)",
              borderRadius: 16,
              padding: "40px 36px",
              height: "100%",
            }}
          >
            <GlobalOutlined style={{ fontSize: 48, color: "#ffffff", marginBottom: 24 }} />
            <Title level={3} style={{ 
              fontFamily: "'Montserrat', sans-serif",
              fontSize: "32px",
              fontWeight: 700,
              color: "#ffffff",
              marginBottom: 20,
            }}>
              Our Vision
            </Title>
            <Paragraph style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "17px",
              lineHeight: 1.8,
              color: "#e0e7ff",
              marginBottom: 16,
            }}>
              To become a globally trusted CRM platform that transforms the way organizations manage 
              customer relationships, optimize operations, and unlock their full business potential.
            </Paragraph>
            <Paragraph style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "17px",
              lineHeight: 1.8,
              color: "#e0e7ff",
              marginBottom: 0,
            }}>
              We envision a future where businesses operate with complete clarity, data-driven intelligence, 
              and seamless collaboration—empowered by a CRM that is powerful, intuitive, and built for scalability.
            </Paragraph>
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card
            bordered={false}
            style={{
              background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
              borderRadius: 16,
              padding: "40px 36px",
              height: "100%",
            }}
          >
            <RocketOutlined style={{ fontSize: 48, color: "#ffffff", marginBottom: 24 }} />
            <Title level={3} style={{ 
              fontFamily: "'Montserrat', sans-serif",
              fontSize: "32px",
              fontWeight: 700,
              color: "#ffffff",
              marginBottom: 20,
            }}>
              Our Mission
            </Title>
            <Paragraph style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "17px",
              lineHeight: 1.8,
              color: "#cbd5e1",
              marginBottom: 16,
            }}>
              Empowering organizations with a robust, cloud-based CRM platform that enhances productivity, 
              improves customer engagement, and drives sustainable growth.
            </Paragraph>
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <Text style={{ fontFamily: "'Inter', sans-serif", fontSize: "16px", color: "#cbd5e1" }}>
                ✓ Delivering secure, reliable, and scalable cloud solutions
              </Text>
              <Text style={{ fontFamily: "'Inter', sans-serif", fontSize: "16px", color: "#cbd5e1" }}>
                ✓ Simplifying management through intelligent automation
              </Text>
              <Text style={{ fontFamily: "'Inter', sans-serif", fontSize: "16px", color: "#cbd5e1" }}>
                ✓ Providing actionable insights for informed decisions
              </Text>
              <Text style={{ fontFamily: "'Inter', sans-serif", fontSize: "16px", color: "#cbd5e1" }}>
                ✓ Enhancing operational efficiency across teams
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* SECTION 3: Why E2o CRM */}
      <Row gutter={[80, 60]} align="middle" style={{sectionSpacing, marginTop: 80}}>
        <Col xs={24} md={12} order={2}>
          <Title level={2} style={sectionHeadingStyle}>
            Why Choose E2o CRM
          </Title>
          <Paragraph style={{ ...paragraphStyle, fontSize: "18px", marginBottom: 32 }}>
            Built for Performance. Designed for Growth.
          </Paragraph>

          <Space direction="vertical" size={20} style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <GlobalOutlined style={{ color: colors.primary, fontSize: 24, marginTop: 4 }} />
              <div>
                <Text style={{ ...listItemBoldStyle, display: 'block' }}>Cloud-Based Architecture</Text>
                <Text style={listItemStyle}>
                  Access your CRM securely from anywhere, anytime with enterprise-grade cloud infrastructure.
                </Text>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <ThunderboltOutlined style={{ color: colors.primary, fontSize: 24, marginTop: 4 }} />
              <div>
                <Text style={{ ...listItemBoldStyle, display: 'block' }}>Scalable Infrastructure</Text>
                <Text style={listItemStyle}>
                  Built to grow alongside your business without performance limitations or technical constraints.
                </Text>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <CheckCircleOutlined style={{ color: colors.primary, fontSize: 24, marginTop: 4 }} />
              <div>
                <Text style={{ ...listItemBoldStyle, display: 'block' }}>Elegant User Experience</Text>
                <Text style={listItemStyle}>
                  Clean, modern interface designed for productivity and ease of use across all devices.
                </Text>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <RocketOutlined style={{ color: colors.primary, fontSize: 24, marginTop: 4 }} />
              <div>
                <Text style={{ ...listItemBoldStyle, display: 'block' }}>Advanced Automation</Text>
                <Text style={listItemStyle}>
                  Streamline workflows and eliminate repetitive tasks with intelligent automation.
                </Text>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <SafetyOutlined style={{ color: colors.primary, fontSize: 24, marginTop: 4 }} />
              <div>
                <Text style={{ ...listItemBoldStyle, display: 'block' }}>Secure & Reliable</Text>
                <Text style={listItemStyle}>
                  Enterprise-grade security and data protection standards you can trust.
                </Text>
              </div>
            </div>
          </Space>
        </Col>

        <Col xs={24} md={12} order={1}>
          <Image
            src="/images/About/about1.webp"
            alt="E2o CRM Features"
            preview={false}
            width="100%"
            style={imageStyle}
          />
        </Col>
      </Row>

      {/* SECTION 4: Core Values */}
      <Row style={sectionSpacing}>
        <Col xs={24}>
          <Title level={2} style={{ ...sectionHeadingStyle, textAlign: 'center', marginBottom: 50, marginTop: 80 }}>
            Our Core Values
          </Title>
          <Row gutter={[32, 32]}>
            <Col xs={24} sm={12} lg={8}>
              <Card
                bordered={false}
                style={valueCardStyle}
                hoverable
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 40px rgba(37, 99, 235, 0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <ThunderboltOutlined style={{ fontSize: 36, color: colors.primary, marginBottom: 16 }} />
                <Title level={4} style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: colors.textDark,
                  marginBottom: 12,
                }}>
                  Innovation
                </Title>
                <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
                  We continuously evolve to deliver modern, intelligent CRM solutions that stay ahead of 
                  industry trends.
                </Paragraph>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={8}>
              <Card
                bordered={false}
                style={valueCardStyle}
                hoverable
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 40px rgba(37, 99, 235, 0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <CheckCircleOutlined style={{ fontSize: 36, color: colors.primary, marginBottom: 16 }} />
                <Title level={4} style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: colors.textDark,
                  marginBottom: 12,
                }}>
                  Reliability
                </Title>
                <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
                  We build systems businesses can depend on every day with consistent uptime and performance.
                </Paragraph>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={8}>
              <Card
                bordered={false}
                style={valueCardStyle}
                hoverable
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 40px rgba(37, 99, 235, 0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <RocketOutlined style={{ fontSize: 36, color: colors.primary, marginBottom: 16 }} />
                <Title level={4} style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: colors.textDark,
                  marginBottom: 12,
                }}>
                  Scalability
                </Title>
                <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
                  Our platform grows seamlessly with your business, from startup to enterprise scale.
                </Paragraph>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={8}>
              <Card
                bordered={false}
                style={valueCardStyle}
                hoverable
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 40px rgba(37, 99, 235, 0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <SafetyOutlined style={{ fontSize: 36, color: colors.primary, marginBottom: 16 }} />
                <Title level={4} style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: colors.textDark,
                  marginBottom: 12,
                }}>
                  Security
                </Title>
                <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
                  We prioritize data protection and platform integrity with enterprise-grade security measures.
                </Paragraph>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={8}>
              <Card
                bordered={false}
                style={valueCardStyle}
                hoverable
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 40px rgba(37, 99, 235, 0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <TeamOutlined style={{ fontSize: 36, color: colors.primary, marginBottom: 16 }} />
                <Title level={4} style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: colors.textDark,
                  marginBottom: 12,
                }}>
                  Customer-First Approach
                </Title>
                <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
                  We design technology focused on real business needs and meaningful customer outcomes.
                </Paragraph>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={8}>
              <Card
                bordered={false}
                style={valueCardStyle}
                hoverable
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 40px rgba(37, 99, 235, 0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <CheckCircleOutlined style={{ fontSize: 36, color: colors.primary, marginBottom: 16 }} />
                <Title level={4} style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: colors.textDark,
                  marginBottom: 12,
                }}>
                  Excellence
                </Title>
                <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
                  We are committed to delivering high-quality, enterprise-grade solutions in everything we do.
                </Paragraph>
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* SECTION 5: Who We Are */}
      <Row gutter={[80, 60]} align="middle" style={sectionSpacing}>
        <Col xs={24} md={12}>
          <Image
            src="/images/About/about2.webp"
            alt="The E2o Technologies Team"
            preview={false}
            width="100%"
            style={imageStyle}
          />
        </Col>

        <Col xs={24} md={12}>
          <Title level={2} style={sectionHeadingStyle}>
            Who We Are
          </Title>
          <Title level={3} style={subsectionHeadingStyle}>
            Technology Experts Focused on Business Excellence
          </Title>

          <Paragraph style={paragraphStyle}>
            <Text strong style={{ color: colors.primary }}>The E2o Technologies Private Limited</Text> is 
            a technology company dedicated to building enterprise-grade software solutions that solve 
            real-world business challenges.
          </Paragraph>

          <Paragraph style={paragraphStyle}>
            With a focus on innovation, performance, and scalability, our team designs and develops 
            software platforms that empower organizations to operate efficiently in a digitally connected world.
          </Paragraph>

          <Paragraph style={{ ...paragraphStyle, marginBottom: 0 }}>
            E2o CRM represents our commitment to excellence—combining advanced technology, security, and 
            usability into a single, powerful platform trusted by businesses across industries.
          </Paragraph>
        </Col>
      </Row>

      {/* CTA SECTION */}
      <Row justify="center">
        <Col xs={24} md={20} lg={18}>
          <Card
            bordered={false}
            style={{
              background: `linear-gradient(135deg, ${colors.secondary} 0%, ${colors.primaryDark} 100%)`,
              borderRadius: 20,
              padding: "20px 70px",
              textAlign: "center",
              boxShadow: "0 20px 60px rgba(15, 23, 42, 0.15)",
            }}
          >
            <Title
              level={2}
              style={{
                fontFamily: "'Montserrat', sans-serif",
                fontSize: "38px",
                fontWeight: 700,
                color: "#ffffff",
                marginBottom: 20,
                letterSpacing: "-0.5px",
              }}
            >
              Experience a Smarter CRM
            </Title>

            <Paragraph
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: "16px",
                lineHeight: 1.7,
                color: "#e0e7ff",
                marginBottom: 36,
                maxWidth: 700,
                margin: "0 auto 36px",
              }}
            >
              Transform your customer management processes through intelligent technology, seamless automation, 
              and powerful insights. E2o CRM is more than just software - it is a strategic platform designed to 
              support long-term growth and operational excellence.
            </Paragraph>

            <Button
              type="primary"
              size="large"
              href="/contact"
              style={{
                background: colors.primary,
                borderColor: colors.primary,
                borderRadius: 10,
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: "17px",
                height: "52px",
                padding: "0 40px",
                boxShadow: "0 4px 14px rgba(37, 99, 235, 0.4)",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.target.style.background = colors.accent;
                e.target.style.transform = "translateY(-2px)";
                e.target.style.boxShadow = "0 6px 20px rgba(37, 99, 235, 0.5)";
              }}
              onMouseLeave={(e) => {
                e.target.style.background = colors.primary;
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow = "0 4px 14px rgba(37, 99, 235, 0.4)";
              }}
            >
              Request a Demo
            </Button>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default About;