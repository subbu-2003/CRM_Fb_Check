import React, { useEffect } from "react";
import { Row, Col } from "antd";

const termsCss = `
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

  padding:36px 50px;   /* reduced top/bottom padding from 50px to 36px */

  box-shadow:
    0 10px 40px rgba(0,0,0,0.28),
    inset 0 1px 0 rgba(255,255,255,0.08),
    inset 0 -1px 0 rgba(255,255,255,0.03);

  transition:all 0.35s ease;
}

/* Glass Shine */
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

/* top glow */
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
  height:480px;  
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

/* LIST ITEMS */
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
}

`;

const LandingTermsAndConditions = () => {
  useEffect(() => {
    import("../landing.css");
  }, []);

  return (
    <>
      <style>{termsCss}</style>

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
            Terms &amp; <span className="grad">Conditions</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            The legal terms that govern access to Byposs and its cloud-based
            Business Operating System modules.
          </p>
        </section>

        <div className="terms-page">
          <div className="terms-card">
            <div className="terms-layout">
              <img
                src="\images\Static Images\LandingTerms.webp"
                alt="Terms and Conditions"
                className="terms-image"
              />

              {/* RIGHT CONTENT */}
              <div className="terms-content">
                <div className="t-sub">Byposs – Business Operating System</div>

                <div className="t-heading">
                  1.{" "}
                  <span>
                    INTRODUCTION, DEFINITIONS &amp; ACCEPTANCE OF TERMS
                  </span>
                </div>
                <div className="t-text">
                  Welcome to Byposs, a cloud-based Business Operating System
                  (SaaS Platform) developed, owned, and operated by{" "}
                  <strong>The E2o Technologies Private Limited.</strong>
                </div>
                <div className="t-text">
                  These Terms &amp; Conditions govern your access to and use of
                  Byposs, including all modules such as CRM, ERP, HRMS,
                  Inventory, Accounting, and industry-specific systems.
                </div>
                <div className="t-text">
                  By accessing, registering, subscribing, or using Byposs, you
                  agree to be legally bound by these Terms, along with our
                  Privacy Policy, Refund Policy, and other applicable policies.
                </div>
                <div className="t-text">
                  If you do not agree, you must discontinue use immediately.
                </div>

                <div className="t-heading">
                  2. <span>SCOPE OF SERVICES</span>
                </div>
                <div className="t-text">
                  Byposs is designed to help businesses manage and optimize
                  operations through a unified platform. Services include:
                </div>
                <ul className="t-list">
                  <li>
                    Lead management (free forever) and customer data management
                  </li>
                  <li>Sales pipeline, workflow automation, and analytics</li>
                  <li>Financial management, billing, and reporting</li>
                  <li>HRMS and employee management</li>
                  <li>Inventory and operational tracking</li>
                  <li>
                    Industry-specific solutions (Healthcare, Education, Retail,
                    Manufacturing)
                  </li>
                  <li>Integrations and automation tools</li>
                </ul>
                <div className="t-text">
                  Byposs is a productivity platform and does not provide legal,
                  financial, or professional advisory services.
                </div>

                <div className="t-heading">
                  3. <span>ELIGIBILITY &amp; AUTHORITY</span>
                </div>
                <div className="t-text">By using Byposs, you confirm that:</div>
                <ul className="t-list">
                  <li>
                    You are legally capable of entering into binding agreements
                  </li>
                  <li>You are authorized to represent your organization</li>
                  <li>Your business complies with applicable laws</li>
                </ul>
                <div className="t-text">
                  Unauthorized use is strictly prohibited.
                </div>

                <div className="t-heading">
                  4. <span>SUBSCRIPTION, PRICING &amp; ACCESS</span>
                </div>
                <div className="t-text">
                  Byposs operates on a SaaS subscription model:
                </div>
                <ul className="t-list">
                  <li>₹199 / user / month and $2.49 / user / month</li>
                  <li>₹199 / module / month and $2.49 / module / month</li>
                  <li>Lead Management is provided free forever</li>
                </ul>
                <div className="t-text">
                  Subscriptions grant a limited, non-exclusive, non-transferable
                  license to use the platform.
                </div>
                <div className="t-text">
                  Access is valid only during an active subscription period.
                  Non-payment may result in suspension or termination.
                </div>

                <div className="t-heading">
                  5. <span>USER ACCOUNTS &amp; SECURITY</span>
                </div>
                <div className="t-text">Users agree to:</div>
                <ul className="t-list">
                  <li>Provide accurate and updated information</li>
                  <li>Maintain confidentiality of login credentials</li>
                  <li>Restrict access to authorized personnel</li>
                  <li>Report unauthorized access immediately</li>
                </ul>
                <div className="t-text">
                  The Company is not liable for losses caused by compromised
                  credentials.
                </div>

                <div className="t-heading">
                  6. <span>DATA OWNERSHIP &amp; RESPONSIBILITY</span>
                </div>
                <ul className="t-list">
                  <li>All business data belongs to the Client</li>
                  <li>The Company acts as a data processor only</li>
                  <li>
                    Clients are responsible for data accuracy, legality, and
                    compliance
                  </li>
                </ul>
                <div className="t-text">
                  Byposs does not verify or control client data.
                </div>

                <div className="t-heading">
                  7. <span>THIRD-PARTY SERVICES</span>
                </div>
                <div className="t-text">
                  Byposs may integrate with third-party services such as:
                </div>
                <ul className="t-list">
                  <li>Payment gateways (e.g., Razorpay or global providers)</li>
                  <li>Communication tools</li>
                  <li>Analytics platforms</li>
                </ul>
                <div className="t-text">
                  The Company is not responsible for third-party service
                  performance or failures.
                </div>

                <div className="t-heading">
                  8. <span>PAYMENTS, BILLING &amp; TAXES</span>
                </div>
                <ul className="t-list">
                  <li>All payments must be made in advance</li>
                  <li>
                    Payments are processed under{" "}
                    <strong>The E2o Technologies Private Limited</strong>
                  </li>
                  <li>
                    Applicable taxes (GST or others) will be charged as per law
                  </li>
                  <li>Pricing may be revised for future billing cycles</li>
                </ul>
                <div className="t-text">
                  Refunds are governed by the Refund Policy.
                </div>

                <div className="t-heading">
                  9. <span>SERVICE AVAILABILITY</span>
                </div>
                <div className="t-text">While we aim for high uptime:</div>
                <ul className="t-list">
                  <li>Continuous availability is not guaranteed</li>
                  <li>
                    Downtime may occur due to maintenance or external factors
                  </li>
                  <li>Features may be updated or modified</li>
                </ul>
                <div className="t-text">
                  No SLA is implied unless explicitly agreed.
                </div>

                <div className="t-heading">
                  10. <span>INTELLECTUAL PROPERTY</span>
                </div>
                <div className="t-text">
                  All rights related to Byposs including:
                </div>
                <ul className="t-list">
                  <li>Software, code, architecture</li>
                  <li>Branding, UI/UX, workflows</li>
                  <li>Documentation and systems</li>
                </ul>
                <div className="t-text">
                  are owned exclusively by{" "}
                  <strong>The E2o Technologies Private Limited.</strong>
                </div>
                <div className="t-text">
                  Unauthorized use, copying, or resale is strictly prohibited.
                </div>

                <div className="t-heading">
                  11. <span>LIMITATION OF LIABILITY</span>
                </div>
                <div className="t-text">
                  To the maximum extent permitted by law:
                </div>
                <ul className="t-list">
                  <li>The platform is provided "as is"</li>
                  <li>
                    The Company is not liable for business losses, downtime, or
                    data-driven decisions
                  </li>
                  <li>Indirect or consequential damages are excluded</li>
                </ul>

                <div className="t-heading">
                  12. <span>SUSPENSION &amp; TERMINATION</span>
                </div>
                <div className="t-text">
                  Access may be suspended or terminated if:
                </div>
                <ul className="t-list">
                  <li>Terms are violated</li>
                  <li>Payments are overdue</li>
                  <li>Misuse or unlawful activity is detected</li>
                </ul>
                <div className="t-text">
                  Data access may be restricted after termination.
                </div>

                <div className="t-heading">
                  13. <span>CONFIDENTIALITY</span>
                </div>
                <div className="t-text">
                  Both parties agree to maintain confidentiality of:
                </div>
                <ul className="t-list">
                  <li>Business data</li>
                  <li>Credentials and system access</li>
                  <li>Technical and operational information</li>
                </ul>
                <div className="t-text">
                  This obligation continues after termination.
                </div>

                <div className="t-heading">
                  14. <span>GOVERNING LAW</span>
                </div>
                <div className="t-text">
                  These Terms are governed by the laws of India.
                </div>
                <div className="t-text">
                  Jurisdiction: Courts of Tamil Nadu, India.
                </div>

                <div className="t-heading">
                  15. <span>AMENDMENTS</span>
                </div>
                <div className="t-text">
                  The Company may update these Terms at any time.
                </div>
                <div className="t-text">
                  Continued use of Byposs constitutes acceptance of updated
                  Terms.
                </div>

                <div className="t-heading">
                  16. <span>FINAL ACKNOWLEDGMENT</span>
                </div>
                <div className="t-text">By using Byposs, you confirm that:</div>
                <ul className="t-list">
                  <li>You have authority to bind your organization</li>
                  <li>You understand the platform capabilities</li>
                  <li>You agree to comply with all applicable laws</li>
                </ul>
              </div>
            </div>
          </div>

          {/* EXTRA SECTIONS */}
          <div className="extra-sections bottom-space">
            <Row gutter={[30, 30]}>
              {/* LEGAL OWNERSHIP */}
              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">
                    LEGAL <span>OWNERSHIP</span>
                  </div>
                  <div className="extra-text">
                    Byposs – Business Operating System (SaaS Platform) is a
                    proprietary product owned and operated by:
                  </div>
                  <div className="extra-text">
                    <strong>The E2o Technologies Private Limited</strong>
                    <br />
                    Madurai, Tamil Nadu, India
                  </div>
                </div>
              </Col>

              {/* CONTACT & SUPPORT */}
              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">
                    CONTACT &amp; <span>SUPPORT</span>
                  </div>
                  <div className="extra-text">
                    For legal, billing, or support queries:
                  </div>
                  <div className="extra-text">
                    Email: team@byposs.com
                    <br />
                    Phone: +91 93447 23010
                  </div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>
                    Byposs provides legally compliant SaaS terms and conditions
                    for business management software, including CRM, ERP, HRMS,
                    and cloud-based systems aligned with global compliance
                    standards.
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

export default LandingTermsAndConditions;
