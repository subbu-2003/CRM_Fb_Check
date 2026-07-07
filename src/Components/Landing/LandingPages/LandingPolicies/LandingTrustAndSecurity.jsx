import React, { useEffect } from "react";
import { Row, Col } from "antd";
import {
  SafetyCertificateOutlined,
  LockOutlined,
  GlobalOutlined,
  CreditCardOutlined,
  TeamOutlined,
  EyeInvisibleOutlined,
  CloudOutlined,
  SyncOutlined,
} from "@ant-design/icons";

const trustCss = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

*{margin:0;padding:0;box-sizing:border-box}

body {
  font-family: 'Plus Jakarta Sans', sans-serif;
  background: linear-gradient(90deg, #06040f 0%, #14103a 38%, #0b2f73 70%, #03163f 100%);
  color: #f0eeff;
  overflow-x: hidden;
  line-height: 1.6
}

body::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image: linear-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.14) 1px, transparent 1px);
  background-size: 44px 44px
}

body::after {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(ellipse 75% 60% at 8% 0%, rgba(120, 60, 255, 0.30) 0%, transparent 65%),
    radial-gradient(ellipse 70% 55% at 52% 38%, rgba(74, 88, 255, 0.20) 0%, rgba(93, 63, 230, 0.16) 44%, transparent 70%),
    radial-gradient(ellipse 65% 55% at 100% 8%, rgba(0, 126, 255, 0.34) 0%, rgba(20, 80, 255, 0.22) 42%, transparent 68%),
    radial-gradient(ellipse 55% 45% at 50% 98%, rgba(80, 40, 200, 0.18) 0%, transparent 60%),
    radial-gradient(ellipse 40% 35% at 20% 60%, rgba(100, 50, 220, 0.14) 0%, transparent 55%)
}


.page-wrap{
  position:relative;
  z-index:1;
}

.hero-sub{
  font-weight:400;
}

.terms-page{
  padding:0 24px 100px;
}

.terms-title{
  text-align:center;
  font-size:clamp(42px,6vw,72px);
  font-weight:800;
  color:#fff;
  margin-bottom:46px;
  line-height:0.96;
  letter-spacing:-0.04em;
}

.terms-title span{
  background:var(--accent-gradient);
  -webkit-background-clip:text;
  -webkit-text-fill-color:transparent;
  background-clip:text;
}

.terms-card{
  max-width:1350px;
  margin:auto;

  position:relative;
  overflow:hidden;

  background:
    linear-gradient(
      135deg,
      rgba(255,255,255,0.08),
      rgba(255,255,255,0.03)
    );

  backdrop-filter:blur(22px);
  -webkit-backdrop-filter:blur(22px);

  border:1px solid rgba(255,255,255,0.12);

  border-radius:28px;

  padding:36px 50px;   /* was 50px */

  box-shadow:
    0 10px 40px rgba(0,0,0,0.28),
    inset 0 1px 0 rgba(255,255,255,0.08),
    inset 0 -1px 0 rgba(255,255,255,0.03);

  transition:all 0.35s ease;
}

.terms-card::before{
  content:'';
  position:absolute;
  top:0;
  left:-60%;
  width:45%;
  height:100%;

  background:linear-gradient(
    90deg,
    transparent,
    rgba(255,255,255,0.08),
    transparent
  );

  transform:skewX(-20deg);

  pointer-events:none;
}

.terms-card:hover{
  transform:translateY(-4px);

  border-color:rgba(125,170,255,0.28);

  box-shadow:
    0 18px 55px rgba(0,0,0,0.38),
    0 0 30px rgba(125,170,255,0.08);
}

.extra-card{
  position:relative;
  overflow:hidden;

  background:
    linear-gradient(
      135deg,
      rgba(255,255,255,0.08),
      rgba(255,255,255,0.03)
    );

  backdrop-filter:blur(18px);
  -webkit-backdrop-filter:blur(18px);

  border:1px solid rgba(255,255,255,0.12);

  border-radius:24px;

  padding:40px;

  box-shadow:
    0 10px 35px rgba(0,0,0,0.28),
    inset 0 1px 0 rgba(255,255,255,0.06);

  height:100%;

  transition:all 0.35s ease;
}

.extra-card::before{
  content:'';
  position:absolute;
  inset:0;

  background:
    radial-gradient(
      circle at top left,
      rgba(125,170,255,0.12),
      transparent 45%
    );

  pointer-events:none;
}

.extra-card:hover{
  transform:translateY(-6px);

  border-color:rgba(125,170,255,0.28);

  box-shadow:
    0 20px 50px rgba(0,0,0,0.42),
    0 0 25px rgba(125,170,255,0.12);
}

.terms-layout{
  position:relative;
}

.terms-image{
  width:500px;
  height:480px;   /* was 720px */
  object-fit:cover;

  float:left;
  margin-right:40px;
  margin-bottom:24px;

  border-radius:16px;
  border:1px solid rgba(140,82,255,0.22);
}

.terms-content{
  width:100%;
}

.t-sub{
  font-size:11px;
  font-weight:800;
  letter-spacing:0.12em;
  text-transform:uppercase;

  color:#94a3b8;

  margin-bottom:12px;
}

strong{
  color:#ffffff;
  font-weight:800;
}

.t-heading span{
  color:#7dd3fc;
}

.t-text{
  font-size:15px;
  color:#cbd5e1;
  line-height:1.9;
  margin-bottom:14px;
}

.t-list{
  padding-left:0;
}

.t-list li{
  margin-bottom:10px;
  font-size:15px;
  color:#b6c2d1;
  line-height:1.8;
  list-style:none;
}

.t-list li::before{
  content:'✓';
  color:#0ea5e9;
  margin-right:10px;
  font-weight:bold;
}

.extra-sections{
  max-width:1350px;
  margin:60px auto 0;
}

.t-heading{
  font-size:19px;
  font-weight:800;
  color:#7dd3fc;
  margin-top:28px;
  margin-bottom:8px;
}

.extra-heading{
  font-size:20px;
  font-weight:800;
  color:#e2e8f0;
  margin-bottom:14px;
  letter-spacing:0.01em;
}

.extra-heading span{
  color:#7dd3fc;
}

.extra-text{
  font-size:15px;
  color:#cbd5e1;
  line-height:1.9;
}

.bottom-space{
  margin-bottom:80px;
}

/* TRUST BADGE CARDS */
.trust-badges-section{
  max-width:1350px;
  margin:60px auto 0;
}

.trust-badge-card{
  position:relative;
  overflow:hidden;

  background:
    linear-gradient(
      135deg,
      rgba(255,255,255,0.08),
      rgba(255,255,255,0.03)
    );

  backdrop-filter:blur(18px);
  -webkit-backdrop-filter:blur(18px);

  border:1px solid rgba(255,255,255,0.12);

  border-radius:20px;

  padding:28px 24px;

  box-shadow:
    0 8px 28px rgba(0,0,0,0.24),
    inset 0 1px 0 rgba(255,255,255,0.06);

  height:100%;

  transition:all 0.35s ease;

  cursor:default;
}

.trust-badge-card::before{
  content:'';
  position:absolute;
  inset:0;

  background:
    radial-gradient(
      circle at top left,
      rgba(125,170,255,0.10),
      transparent 50%
    );

  pointer-events:none;
}

.trust-badge-card:hover{
  transform:translateY(-4px);

  border-color:rgba(125,170,255,0.28);

  box-shadow:
    0 14px 40px rgba(0,0,0,0.34),
    0 0 20px rgba(125,170,255,0.10);
}

.trust-badge-icon{
  font-size:32px;
  margin-bottom:14px;
}

.trust-badge-title{
  font-size:15px;
  font-weight:800;
  color:#e2e8f0;
  margin-bottom:8px;
}

.trust-badge-text{
  font-size:13.5px;
  color:#94a3b8;
  line-height:1.7;
}

/* TRUST STRIP */
.trust-strip{
  max-width:1350px;
  margin:40px auto 0;

  background:
    linear-gradient(
      90deg,
      rgba(125,170,255,0.08),
      rgba(14,165,233,0.08)
    );

  border:1px solid rgba(125,170,255,0.18);

  border-radius:14px;

  padding:18px 30px;

  display:flex;
  flex-wrap:wrap;
  gap:10px;
  justify-content:center;
  align-items:center;
}

.trust-strip-item{
  font-size:13px;
  font-weight:700;
  color:#cbd5e1;
  letter-spacing:0.04em;
}

.trust-strip-sep{
  color:rgba(125,170,255,0.40);
  font-size:16px;
}

@media(max-width:768px){
  .terms-content{
    padding-left:0;
    margin-top:20px;
  }
  .terms-title{
    font-size:34px;
  }
  .terms-card{
    padding:30px;
  }
  .terms-image{
    width:100%;
    height:320px;
    float:none;
    margin-right:0;
    margin-bottom:24px;
  }
  .trust-strip{
    flex-direction:column;
  }
}
`;

const badges = [
  {
    icon: <CloudOutlined style={{ color: "#38bdf8" }} />,
    title: "Secure Cloud Infrastructure",
    text: "Your data is hosted on secure, high-performance cloud servers with continuous monitoring and protection.",
  },
  {
    icon: <LockOutlined style={{ color: "#7dd3fc" }} />,
    title: "SSL Encrypted Platform",
    text: "All data transmissions are protected using advanced SSL encryption to ensure safe and secure communication.",
  },
  {
    icon: <GlobalOutlined style={{ color: "#0ea5e9" }} />,
    title: "GDPR-Ready Data Protection",
    text: "Byposs follows global data protection practices aligned with GDPR and international privacy standards.",
  },
  {
    icon: <CreditCardOutlined style={{ color: "#38bdf8" }} />,
    title: "Payment Gateway Secure",
    text: "All transactions are processed through trusted and secure payment providers such as Razorpay and Stripe.",
  },
  {
    icon: <TeamOutlined style={{ color: "#7dd3fc" }} />,
    title: "Role-Based Access Control",
    text: "Control who accesses what with advanced permission and user management systems.",
  },
  {
    icon: <EyeInvisibleOutlined style={{ color: "#38bdf8" }} />,
    title: "Data Privacy First Approach",
    text: "We do not sell or misuse your business data. Your data belongs entirely to you.",
  },
  {
    icon: <SafetyCertificateOutlined style={{ color: "#0ea5e9" }} />,
    title: "99.9% Uptime Infrastructure",
    text: "Reliable cloud architecture ensures high availability and minimal downtime for uninterrupted business operations.",
  },
  {
    icon: <SyncOutlined style={{ color: "#7dd3fc" }} />,
    title: "Regular Updates & Security",
    text: "We continuously improve the platform with updates focused on performance, security, and new features.",
  },
];

const LandingTrustAndSecurity = () => {
  useEffect(() => {
    import("../landing.css");
  }, []);

  return (
    <>
      <style>{trustCss}</style>

      <div className="bg-orbs">
        <div className="orb orb1" />
        <div className="orb orb2" />
        <div className="orb orb3" />
        <div className="orb orb4" />
        <div className="orb orb5" />
      </div>

      <div className="page-wrap">
        <section
          className="hero"
          style={{ minHeight: "52vh", paddingBottom: 0, paddingTop: 140 }}
        >
          <h1 className="hero-title" style={{ marginTop: 12 }}>
            Trust &amp; <span className="grad">Security</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            Trusted. Secure. Built for Modern Businesses — enterprise-grade
            security with global compliance standards.
          </p>
        </section>

        <div className="terms-page">
          <div className="terms-card">
            <div className="terms-layout">
              <img
                src="\images\Static Images\LandingTrust.webp"
                alt="Trust & Security"
                className="terms-image"
              />

              <div className="terms-content">
                <div className="t-sub">Byposs – Business Operating System</div>

                <div className="t-heading">
                  <span>TRUSTED. SECURE. BUILT FOR MODERN BUSINESSES.</span>
                </div>
                <div className="t-text">
                  Byposs, developed by{" "}
                  <strong>The E2o Technologies Private Limited,</strong> is
                  designed with enterprise-grade security, global compliance
                  standards, and reliable infrastructure to ensure your business
                  data is always protected.
                </div>

                <div className="t-heading">
                  <span>OUR SECURITY COMMITMENTS</span>
                </div>
                <ul className="t-list">
                  <li>
                    Your data is fully secure and encrypted at rest and in
                    transit
                  </li>
                  <li>
                    Trusted by growing businesses across India and global
                    markets
                  </li>
                  <li>
                    No hidden charges or risks — transparent pricing always
                  </li>
                  <li>
                    Start free with zero commitment through our Lead Management
                    module
                  </li>
                </ul>

                <div className="t-heading">
                  <span>WHERE WE PRIORITIZE SECURITY</span>
                </div>
                <div className="t-text">
                  Security is embedded throughout your Byposs experience:
                </div>
                <ul className="t-list">
                  <li>
                    Above pricing — giving you confidence before you commit
                  </li>
                  <li>
                    Near payment &amp; checkout — critical protection at every
                    transaction
                  </li>
                  <li>
                    Platform-wide infrastructure — compliance reinforcement at
                    every layer
                  </li>
                </ul>

                <div className="t-heading">
                  <span>PAYMENT SECURITY</span>
                </div>
                <div className="t-text">
                  Secure payments powered by industry-standard gateways. Your
                  transactions are encrypted and protected at every step.
                  Byposs integrates with <strong>Razorpay</strong> and{" "}
                  <strong>Stripe</strong> — globally recognized secure payment
                  providers — ensuring your billing data never passes through
                  our servers unencrypted.
                </div>

                <div className="t-heading">
                  <span>DATA ENCRYPTION &amp; STORAGE</span>
                </div>
                <div className="t-text">
                  All data stored on Byposs infrastructure is encrypted using
                  industry-standard AES-256 encryption at rest. Data in transit
                  is secured using TLS 1.2 / 1.3 protocols. Access to stored
                  data is strictly controlled and monitored at all times.
                </div>

                <div className="t-heading">
                  <span>ACCESS CONTROL &amp; PERMISSIONS</span>
                </div>
                <div className="t-text">
                  Byposs implements granular role-based access control (RBAC)
                  across all modules:
                </div>
                <ul className="t-list">
                  <li>
                    Define roles and permissions at the user, module, and data
                    level
                  </li>
                  <li>
                    Multi-factor authentication (MFA) support for added login
                    security
                  </li>
                  <li>
                    Session management with automatic timeouts and audit logs
                  </li>
                  <li>
                    Comprehensive activity logs for compliance and monitoring
                  </li>
                </ul>

                <div className="t-heading">
                  <span>COMPLIANCE &amp; PRIVACY STANDARDS</span>
                </div>
                <div className="t-text">
                  Byposs is designed and operated in alignment with:
                </div>
                <ul className="t-list">
                  <li>
                    GDPR (General Data Protection Regulation) — for EU users
                  </li>
                  <li>
                    India's Information Technology Act, 2000 and applicable data
                    protection laws
                  </li>
                  <li>
                    Global SaaS security best practices and compliance
                    frameworks
                  </li>
                </ul>

                <div className="t-heading">
                  <span>INFRASTRUCTURE &amp; UPTIME</span>
                </div>
                <div className="t-text">
                  Byposs operates on high-availability cloud infrastructure with
                  redundant systems, automated failovers, and regular disaster
                  recovery testing. We target{" "}
                  <strong>99.9% uptime</strong> across all production
                  environments and continuously monitor platform health
                  round-the-clock.
                </div>

                <div className="t-heading">
                  <span>OUR PLATFORM GUARANTEE</span>
                </div>
                <div className="t-text">
                  Byposs is a secure and reliable cloud-based business
                  management software built with enterprise-grade security,
                  GDPR-ready compliance, and trusted payment gateway
                  integrations. It ensures safe data handling, secure
                  transactions, and scalable infrastructure for businesses
                  worldwide.
                </div>
                <div className="t-text">
                  Start free with lead management. No risk. No commitment. Full
                  control.
                </div>

                <div className="t-heading">
                  <span>CONTACT FOR SECURITY QUERIES</span>
                </div>
                <div className="t-text">
                  For security, compliance, or trust-related queries:
                  <br />
                  <br />
                  <strong>Email:</strong> team@byposs.com
                  <br />
                  <strong>Phone:</strong> +91 93447 23010
                  <br />
                  <strong>Address:</strong> 2A, 1st Floor, Ashok Nagar 1st
                  Street, Koodal Nagar Main, Madurai – 625018, Tamil Nadu, India
                </div>
              </div>
            </div>
          </div>

          {/* TRUST BADGES */}
          <div className="trust-badges-section">
            <Row gutter={[24, 24]}>
              {badges.map((b, i) => (
                <Col xs={24} sm={12} md={6} key={i}>
                  <div className="trust-badge-card">
                    <div className="trust-badge-icon">{b.icon}</div>
                    <div className="trust-badge-title">{b.title}</div>
                    <div className="trust-badge-text">{b.text}</div>
                  </div>
                </Col>
              ))}
            </Row>
          </div>

          {/* TRUST STRIP */}
          <div className="trust-strip">
            {[
              "Secure Platform",
              "GDPR Ready",
              "Cloud-Based",
              "Payment Protected",
              "Scalable Infrastructure",
            ].map((item, i, arr) => (
              <React.Fragment key={i}>
                <span className="trust-strip-item">{item}</span>
                {i < arr.length - 1 && (
                  <span className="trust-strip-sep">|</span>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* EXTRA SECTIONS */}
          <div className="extra-sections bottom-space">
            <Row gutter={[30, 30]}>
              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">
                    LEGAL <span>OWNERSHIP</span>
                  </div>
                  <div className="extra-text">
                    Byposs is a proprietary SaaS platform owned and operated by:
                  </div>
                  <div className="extra-text">
                    <strong>The E2o Technologies Private Limited</strong>
                    <br />
                    Madurai, Tamil Nadu, India
                  </div>
                </div>
              </Col>

              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">
                    CONTACT &amp; <span>SUPPORT</span>
                  </div>
                  <div className="extra-text">
                    For security, compliance, or trust-related queries:
                  </div>
                  <div className="extra-text">
                    Email: team@byposs.com
                    <br />
                    Phone: +91 93447 23010
                  </div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>
                    Byposs is built with enterprise-grade security and
                    GDPR-ready compliance for businesses worldwide.
                  </div>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      </div>
    </>
  );
};

export default LandingTrustAndSecurity;