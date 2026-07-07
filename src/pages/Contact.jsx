import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { 
  Typography, 
  Row, 
  Col, 
  Card, 
  Form, 
  Input, 
  Button, 
  Select,
  DatePicker,
  Space,
  Divider,
  message
} from "antd";
import {
  PhoneOutlined,
  MailOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  RocketOutlined,
  SafetyOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  CustomerServiceOutlined,
  TeamOutlined,
  GlobalOutlined
} from "@ant-design/icons";

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const Contact = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  // Professional color palette
  const colors = {
    primary: "#1890ff",
    primaryDark: "#096dd9",
    secondary: "#001529",
    accent: "#40a9ff",
    textDark: "#262626",
    textMedium: "#595959",
    textLight: "#8c8c8c",
    background: "#fafafa",
    cardBg: "#ffffff",
    border: "#f0f0f0",
    success: "#52c41a",
  };

  // Page container
  const pageStyle = {
    padding: "60px 80px",
    background: "#ffffff",
    minHeight: "100vh",
  };

  // Typography styles - Professional and reduced
  const mainHeadingStyle = {
    fontFamily: "'Inter', sans-serif",
    fontSize: "36px",
    fontWeight: 600,
    color: colors.textDark,
    marginBottom: 12,
    letterSpacing: "-0.5px",
    lineHeight: 1.2,
  };

  const taglineStyle = {
    fontFamily: "'Inter', sans-serif",
    fontSize: "16px",
    fontWeight: 400,
    lineHeight: 1.6,
    color: colors.textMedium,
    marginBottom: 16,
  };

  const sectionHeadingStyle = {
    fontFamily: "'Inter', sans-serif",
    fontSize: "24px",
    fontWeight: 600,
    color: colors.textDark,
    marginBottom: 16,
    lineHeight: 1.3,
  };

  const paragraphStyle = {
    fontFamily: "'Inter', sans-serif",
    fontSize: "14px",
    lineHeight: 1.7,
    color: colors.textMedium,
    marginBottom: 16,
  };

  const cardStyle = {
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    padding: "24px",
    height: "100%",
    transition: "all 0.3s ease",
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)",
  };

  const contactInfoCardStyle = {
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    padding: "20px",
    height: "100%",
    transition: "all 0.3s ease",
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)",
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      console.log("Form Values:", values);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      message.success("Demo request submitted successfully! We will contact you soon.");
      form.resetFields();
    } catch (err) {
      console.error("Form submit error:", err);
      message.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <Helmet>
        <title>Contact Us - E2o CRM | Get in Touch with Our Team</title>
        <meta
          name="description"
          content="Contact E2o CRM for product inquiries, technical support, demo requests, and business consultation. Call +91 93447 23010 or email team@e2o.in"
        />
        <meta
          name="keywords"
          content="contact CRM software company, CRM support contact, CRM software contact India, cloud CRM support team, customer relationship management support, CRM demo request"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </Helmet>

      {/* PAGE HEADER */}
      <Row style={{ marginTop: 40, marginBottom: 48 }}>
        <Col xs={24} md={20}>
          <Title style={mainHeadingStyle}>Contact Us</Title>
          <Paragraph style={taglineStyle}>
            We're here to help your business grow
          </Paragraph>
          <Paragraph style={{ ...paragraphStyle, maxWidth: 700 }}>
            Have questions about E2o CRM, need technical support, or want to explore how our cloud-based 
            CRM can transform your business? Our team is ready to assist you.
          </Paragraph>
        </Col>
      </Row>

      {/* CONTACT INFORMATION CARDS */}
      <Row gutter={[24, 24]} style={{ marginBottom: 64 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={contactInfoCardStyle} hoverable>
            <PhoneOutlined style={{ fontSize: 28, color: colors.primary, marginBottom: 12 }} />
            <Title level={5} style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "15px",
              fontWeight: 600,
              color: colors.textDark,
              marginBottom: 8,
              marginTop: 0,
            }}>
              Call Us
            </Title>
            <Text style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "14px",
              color: colors.textMedium,
              display: "block",
            }}>
              +91 93447 23010
            </Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={contactInfoCardStyle} hoverable>
            <MailOutlined style={{ fontSize: 28, color: colors.primary, marginBottom: 12 }} />
            <Title level={5} style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "15px",
              fontWeight: 600,
              color: colors.textDark,
              marginBottom: 8,
              marginTop: 0,
            }}>
              Email Us
            </Title>
            <Text style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "14px",
              color: colors.textMedium,
              display: "block",
            }}>
              team@e2o.in
            </Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={contactInfoCardStyle} hoverable>
            <EnvironmentOutlined style={{ fontSize: 28, color: colors.primary, marginBottom: 12 }} />
            <Title level={5} style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "15px",
              fontWeight: 600,
              color: colors.textDark,
              marginBottom: 8,
              marginTop: 0,
            }}>
              Location
            </Title>
            <Text style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "14px",
              color: colors.textMedium,
              display: "block",
            }}>
              Madurai, Tamil Nadu, India
            </Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={contactInfoCardStyle} hoverable>
            <ClockCircleOutlined style={{ fontSize: 28, color: colors.primary, marginBottom: 12 }} />
            <Title level={5} style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "15px",
              fontWeight: 600,
              color: colors.textDark,
              marginBottom: 8,
              marginTop: 0,
            }}>
              Business Hours
            </Title>
            <Text style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "13px",
              color: colors.textMedium,
              display: "block",
              lineHeight: 1.6,
            }}>
              Mon-Sat: <br />
              9:30 AM - 6:30 PM IST<br />
              Sunday: Closed
            </Text>
          </Card>
        </Col>
      </Row>

      {/* COMPANY INFORMATION */}
      <Row style={{ marginBottom: 64 }}>
        <Col xs={24}>
          <Card
            bordered={false}
            style={{
              background: colors.background,
              borderRadius: 8,
              border: `1px solid ${colors.border}`,
              padding: "32px",
            }}
          >
            <Row gutter={[32, 24]}>
              <Col xs={24} md={12}>
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <div>
                    <Text style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: colors.textLight,
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}>
                      Company Name
                    </Text>
                    <Title level={5} style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: "16px",
                      fontWeight: 600,
                      color: colors.textDark,
                      marginTop: 6,
                      marginBottom: 0,
                    }}>
                      The E2o Technologies Private Limited
                    </Title>
                  </div>

                  <div style={{ marginTop: 16 }}>
                    <Text style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: colors.textLight,
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}>
                      Product
                    </Text>
                    <Title level={5} style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: "16px",
                      fontWeight: 600,
                      color: colors.primary,
                      marginTop: 6,
                      marginBottom: 0,
                    }}>
                      E2o CRM – Cloud-Based Customer Relationship Management Platform
                    </Title>
                  </div>
                </Space>
              </Col>

              <Col xs={24} md={12}>
                <Paragraph style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  lineHeight: 1.7,
                  color: colors.textMedium,
                  marginBottom: 12,
                }}>
                  We are committed to providing fast, reliable, and professional support to ensure your 
                  experience with E2o CRM is smooth and successful.
                </Paragraph>
                <Paragraph style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  lineHeight: 1.7,
                  color: colors.textMedium,
                  marginBottom: 0,
                }}>
                  Our team typically responds within <Text strong style={{ color: colors.primary }}>
                  24 business hours</Text>.
                </Paragraph>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      {/* GET IN TOUCH SECTION */}
      <Row style={{ marginBottom: 48 }}>
        <Col xs={24}>
          <Title level={2} style={sectionHeadingStyle}>
            Get in Touch with Our Team
          </Title>
          <Paragraph style={{ ...paragraphStyle, maxWidth: 800, marginBottom: 24 }}>
            Whether you are a startup, growing business, or enterprise, our CRM experts are available to help you with:
          </Paragraph>

          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={8}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleOutlined style={{ color: colors.success, fontSize: 16, marginTop: 2 }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  color: colors.textMedium,
                  lineHeight: 1.6,
                }}>
                  CRM product inquiries
                </Text>
              </div>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleOutlined style={{ color: colors.success, fontSize: 16, marginTop: 2 }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  color: colors.textMedium,
                  lineHeight: 1.6,
                }}>
                  Demo and onboarding support
                </Text>
              </div>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleOutlined style={{ color: colors.success, fontSize: 16, marginTop: 2 }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  color: colors.textMedium,
                  lineHeight: 1.6,
                }}>
                  Technical assistance
                </Text>
              </div>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleOutlined style={{ color: colors.success, fontSize: 16, marginTop: 2 }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  color: colors.textMedium,
                  lineHeight: 1.6,
                }}>
                  Subscription and billing support
                </Text>
              </div>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleOutlined style={{ color: colors.success, fontSize: 16, marginTop: 2 }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  color: colors.textMedium,
                  lineHeight: 1.6,
                }}>
                  Enterprise implementation consultation
                </Text>
              </div>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleOutlined style={{ color: colors.success, fontSize: 16, marginTop: 2 }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  color: colors.textMedium,
                  lineHeight: 1.6,
                }}>
                  Partnership and integration opportunities
                </Text>
              </div>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* DEMO REQUEST FORM */}
      <Row gutter={[48, 48]} style={{ marginBottom: 64 }}>
        <Col xs={24} lg={12}>
          <Title level={2} style={sectionHeadingStyle}>
            Request a Free CRM Demo
          </Title>
          <Paragraph style={paragraphStyle}>
            Discover how E2o CRM can help you manage leads, automate workflows, and grow your business 
            with a secure, scalable cloud CRM platform.
          </Paragraph>
          <Paragraph style={{ ...paragraphStyle, marginBottom: 24 }}>
            Schedule a free demo and experience the power of modern CRM technology.
          </Paragraph>

          {/* Why Choose E2o CRM */}
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <RocketOutlined style={{ color: colors.primary, fontSize: 18, marginTop: 2 }} />
              <div>
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: colors.textDark,
                  display: "block",
                }}>
                  Lifetime Free CRM Access Available
                </Text>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <SafetyOutlined style={{ color: colors.primary, fontSize: 18, marginTop: 2 }} />
              <div>
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: colors.textDark,
                  display: "block",
                }}>
                  Secure Cloud-Based CRM Platform
                </Text>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <ThunderboltOutlined style={{ color: colors.primary, fontSize: 18, marginTop: 2 }} />
              <div>
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: colors.textDark,
                  display: "block",
                }}>
                  AI-Ready and Scalable Architecture
                </Text>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <TeamOutlined style={{ color: colors.primary, fontSize: 18, marginTop: 2 }} />
              <div>
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: colors.textDark,
                  display: "block",
                }}>
                  Trusted by Growing Businesses
                </Text>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <GlobalOutlined style={{ color: colors.primary, fontSize: 18, marginTop: 2 }} />
              <div>
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: colors.textDark,
                  display: "block",
                }}>
                  Developed by The E2o Technologies Private Limited
                </Text>
              </div>
            </div>
          </Space>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            bordered={false}
            style={{
              ...cardStyle,
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.06)",
            }}
          >
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              requiredMark={false}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="name"
                    label={
                      <Text style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: colors.textDark,
                      }}>
                        Name
                      </Text>
                    }
                    rules={[{ required: true, message: 'Please enter your name' }]}
                  >
                    <Input
                      size="large"
                      placeholder="Your full name"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "14px",
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="email"
                    label={
                      <Text style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: colors.textDark,
                      }}>
                        Email
                      </Text>
                    }
                    rules={[
                      { required: true, message: 'Please enter your email' },
                      { type: 'email', message: 'Please enter a valid email' }
                    ]}
                  >
                    <Input
                      size="large"
                      placeholder="your.email@company.com"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "14px",
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="phone"
                    label={
                      <Text style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: colors.textDark,
                      }}>
                        Phone
                      </Text>
                    }
                    rules={[{ required: true, message: 'Please enter your phone number' }]}
                  >
                    <Input
                      size="large"
                      placeholder="+91 xxxxx xxxxx"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "14px",
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="companyName"
                    label={
                      <Text style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: colors.textDark,
                      }}>
                        Company Name
                      </Text>
                    }
                    rules={[{ required: true, message: 'Please enter your company name' }]}
                  >
                    <Input
                      size="large"
                      placeholder="Your company name"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "14px",
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="numberOfUsers"
                    label={
                      <Text style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: colors.textDark,
                      }}>
                        Number of Users
                      </Text>
                    }
                    rules={[{ required: true, message: 'Please select number of users' }]}
                  >
                    <Select
                      size="large"
                      placeholder="Select number of users"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "14px",
                      }}
                    >
                      <Option value="1-5">1-5 users</Option>
                      <Option value="6-10">6-10 users</Option>
                      <Option value="11-25">11-25 users</Option>
                      <Option value="26-50">26-50 users</Option>
                      <Option value="51-100">51-100 users</Option>
                      <Option value="100+">100+ users</Option>
                    </Select>
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="demoDate"
                    label={
                      <Text style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: colors.textDark,
                      }}>
                        Preferred Demo Date
                      </Text>
                    }
                    rules={[{ required: true, message: 'Please select a preferred date' }]}
                  >
                    <DatePicker
                      size="large"
                      placeholder="Select date"
                      style={{
                        width: '100%',
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "14px",
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24}>
                  <Form.Item
                    name="message"
                    label={
                      <Text style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: colors.textDark,
                      }}>
                        Message
                      </Text>
                    }
                  >
                    <TextArea
                      rows={4}
                      placeholder="Tell us about your requirements..."
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "14px",
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24}>
                  <Form.Item>
                    <Button
                      type="primary"
                      htmlType="submit"
                      size="large"
                      loading={loading}
                      block
                      style={{
                        background: colors.primary,
                        borderColor: colors.primary,
                        borderRadius: 6,
                        fontFamily: "'Inter', sans-serif",
                        fontWeight: 500,
                        fontSize: "14px",
                        height: "44px",
                      }}
                    >
                      Schedule Free Demo
                    </Button>
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          </Card>
        </Col>
      </Row>

      {/* CONNECT WITH US SECTION */}
      <Row justify="center">
        <Col xs={24} md={20} lg={18}>
          <Card
            bordered={false}
            style={{
              background: `linear-gradient(135deg, ${colors.secondary} 0%, ${colors.primaryDark} 100%)`,
              borderRadius: 12,
              padding: "48px 40px",
              textAlign: "center",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
            }}
          >
            <CustomerServiceOutlined style={{ fontSize: 42, color: "#ffffff", marginBottom: 20 }} />
            
            <Title
              level={2}
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: "28px",
                fontWeight: 600,
                color: "#ffffff",
                marginBottom: 16,
                letterSpacing: "-0.3px",
              }}
            >
              Connect with Us
            </Title>

            <Paragraph
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: "15px",
                lineHeight: 1.6,
                color: "#e6f7ff",
                marginBottom: 28,
                maxWidth: 600,
                margin: "0 auto 28px",
              }}
            >
              Stay connected with us for product updates, feature releases, and CRM insights.
            </Paragraph>

            <Space direction="vertical" size={12} style={{ width: '100%', maxWidth: 450, margin: '0 auto' }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                gap: 10,
                background: 'rgba(255, 255, 255, 0.1)',
                padding: '14px 20px',
                borderRadius: 8,
              }}>
                <MailOutlined style={{ fontSize: 18, color: "#ffffff" }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#ffffff",
                }}>
                  team@e2o.in
                </Text>
              </div>

              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                gap: 10,
                background: 'rgba(255, 255, 255, 0.1)',
                padding: '14px 20px',
                borderRadius: 8,
              }}>
                <PhoneOutlined style={{ fontSize: 18, color: "#ffffff" }} />
                <Text style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#ffffff",
                }}>
                  +91 93447 23010
                </Text>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Contact;