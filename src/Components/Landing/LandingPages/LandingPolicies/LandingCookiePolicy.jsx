import React, { useEffect } from "react";
import { Row, Col } from "antd";

const css = `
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

.page-wrap{position:relative;z-index:1;}
.hero-sub{font-weight:400;}
.policy-page{padding:0 24px 100px;}

.policy-card{
  max-width:1350px;
  margin:auto;
  position:relative;
  overflow:hidden;
  background:linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03));
  backdrop-filter:blur(22px);
  -webkit-backdrop-filter:blur(22px);
  border:1px solid rgba(255,255,255,0.12);
  border-radius:28px;
  padding:36px 50px;   /* was 50px */
  box-shadow:0 10px 40px rgba(0,0,0,0.28),inset 0 1px 0 rgba(255,255,255,0.08),inset 0 -1px 0 rgba(255,255,255,0.03);
  transition:all 0.35s ease;
}

.policy-card::before{
  content:'';
  position:absolute;
  top:0;
  left:-60%;
  width:45%;
  height:100%;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,0.08),transparent);
  transform:skewX(-20deg);
  pointer-events:none;
}

.policy-card:hover{
  transform:translateY(-4px);
  border-color:rgba(125,170,255,0.28);
  box-shadow:0 18px 55px rgba(0,0,0,0.38),0 0 30px rgba(125,170,255,0.08);
}

.extra-card{
  position:relative;
  overflow:hidden;
  background:linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03));
  backdrop-filter:blur(18px);
  -webkit-backdrop-filter:blur(18px);
  border:1px solid rgba(255,255,255,0.12);
  border-radius:24px;
  padding:40px;
  box-shadow:0 10px 35px rgba(0,0,0,0.28),inset 0 1px 0 rgba(255,255,255,0.06);
  height:100%;
  transition:all 0.35s ease;
}

.extra-card::before{
  content:'';
  position:absolute;
  inset:0;
  background:radial-gradient(circle at top left,rgba(125,170,255,0.12),transparent 45%);
  pointer-events:none;
}

.extra-card:hover{
  transform:translateY(-6px);
  border-color:rgba(125,170,255,0.28);
  box-shadow:0 20px 50px rgba(0,0,0,0.42),0 0 25px rgba(125,170,255,0.12);
}

.policy-layout{
  position:relative;
}

.policy-image{
  width:500px;
  height:480px;   /* was 720px */
  object-fit:cover;
  float:left;
  margin-right:40px;
  margin-bottom:24px;
  border-radius:16px;
  border:1px solid rgba(140,82,255,0.22);
}

.policy-content{
  width:100%;
}

.p-eyebrow{
  font-size:11px;
  font-weight:800;
  letter-spacing:0.12em;
  text-transform:uppercase;
  color:#94a3b8;
  margin-bottom:12px;
}

strong{color:#ffffff;font-weight:800;}

.p-heading{
  font-size:19px;
  font-weight:800;
  color:#7dd3fc;
  margin-top:28px;
  margin-bottom:8px;
}

.p-heading span{color:#7dd3fc;}

.p-sub{
  font-size:15px;
  font-weight:700;
  color:#e2e8f0;
  margin-top:18px;
  margin-bottom:6px;
}

.p-text{
  font-size:15px;
  color:#cbd5e1;
  line-height:1.9;
  margin-bottom:14px;
}

.p-list{padding-left:0;}

.p-list li{
  margin-bottom:10px;
  font-size:15px;
  color:#b6c2d1;
  line-height:1.8;
  list-style:none;
}

.p-list li::before{
  content:'✓';
  color:#0ea5e9;
  margin-right:10px;
  font-weight:bold;
}

.extra-sections{max-width:1350px;margin:60px auto 0;}

.extra-heading{
  font-size:20px;
  font-weight:800;
  color:#e2e8f0;
  margin-bottom:14px;
  letter-spacing:0.01em;
}

.extra-heading span{color:#7dd3fc;}
.extra-text{font-size:15px;color:#cbd5e1;line-height:1.9;}
.bottom-space{margin-bottom:80px;}

@media(max-width:768px){
  .policy-image{width:100%;height:auto;float:none;margin-right:0;}
  .policy-card{padding:30px;}
}
`;

const LandingCookiePolicy = () => {
  useEffect(() => { import("../landing.css"); }, []);

  return (
    <>
      <style>{css}</style>
      <div className="bg-orbs">
        <div className="orb orb1" /><div className="orb orb2" />
        <div className="orb orb3" /><div className="orb orb4" /><div className="orb orb5" />
      </div>
      <div className="page-wrap">
        <section className="hero" style={{ minHeight: "52vh", paddingBottom: 0, paddingTop: 140 }}>
          <h1 className="hero-title" style={{ marginTop: 12 }}>
            Cookie <span className="grad">Policy</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            How Byposs uses cookies and similar technologies to improve your platform experience.
          </p>
        </section>

        <div className="policy-page">
          <div className="policy-card">
            <div className="policy-layout">
              <img
                src="\images\Static Images\LandingCookie.webp"
                alt="Cookie Policy"
                className="policy-image"
              />

              <div className="policy-content">
                <div className="p-eyebrow">Byposs – Business Operating System</div>

                <div className="p-heading">1. <span>INTRODUCTION</span></div>
                <div className="p-text">This Cookie Policy explains how Byposs, a cloud-based Business Operating System (SaaS Platform) operated by <strong>The E2o Technologies Private Limited</strong>, uses cookies and similar technologies when you access our website and platform.</div>
                <div className="p-text">By continuing to use Byposs, you consent to the use of cookies as described in this Policy, unless you disable them through your browser or cookie settings.</div>

                <div className="p-heading">2. <span>WHAT ARE COOKIES</span></div>
                <div className="p-text">Cookies are small text files stored on your device (computer, mobile, tablet) when you visit a website. They help us:</div>
                <ul className="p-list">
                  <li>Recognize your device</li>
                  <li>Maintain secure sessions</li>
                  <li>Improve user experience</li>
                  <li>Analyze platform performance</li>
                </ul>
                <div className="p-text">Cookies do not typically contain personally identifiable information but may be linked to data you provide.</div>

                <div className="p-heading">3. <span>TYPES OF COOKIES WE USE</span></div>
                <div className="p-sub">3.1 Essential Cookies</div>
                <div className="p-text">These cookies are necessary for the platform to function properly.</div>
                <ul className="p-list">
                  <li>User authentication and login sessions</li>
                  <li>Security and fraud prevention</li>
                  <li>Core system functionality</li>
                </ul>
                <div className="p-sub">3.2 Performance &amp; Analytics Cookies</div>
                <div className="p-text">These cookies help us understand how users interact with Byposs.</div>
                <ul className="p-list">
                  <li>Page visits and navigation tracking</li>
                  <li>Feature usage analysis</li>
                  <li>Performance monitoring</li>
                </ul>
                <div className="p-sub">3.3 Functional Cookies</div>
                <div className="p-text">These cookies enhance user experience.</div>
                <ul className="p-list">
                  <li>Remembering preferences and settings</li>
                  <li>Language and region selection</li>
                  <li>Dashboard personalization</li>
                </ul>
                <div className="p-sub">3.4 Third-Party Cookies</div>
                <div className="p-text">We may use third-party services such as:</div>
                <ul className="p-list">
                  <li>Payment gateways (e.g., Razorpay, Stripe)</li>
                  <li>Analytics providers (e.g., Google Analytics or similar tools)</li>
                  <li>Communication tools</li>
                </ul>

                <div className="p-heading">4. <span>PURPOSE OF COOKIES</span></div>
                <div className="p-text">We use cookies to:</div>
                <ul className="p-list">
                  <li>Ensure secure access to the platform</li>
                  <li>Improve usability and performance</li>
                  <li>Analyze user behavior and optimize features</li>
                  <li>Maintain session continuity</li>
                  <li>Enable integrations with third-party services</li>
                </ul>

                <div className="p-heading">5. <span>COOKIE CONSENT (GDPR COMPLIANCE)</span></div>
                <div className="p-text">For users in regions governed by GDPR and similar laws:</div>
                <ul className="p-list">
                  <li>You will be presented with a cookie consent banner</li>
                  <li>You can accept, reject, or customize cookie preferences</li>
                  <li>Non-essential cookies will only be activated after consent</li>
                  <li>You may withdraw or modify your consent at any time</li>
                </ul>

                <div className="p-heading">6. <span>MANAGING COOKIES</span></div>
                <div className="p-text">You can control or disable cookies through browser settings (Chrome, Firefox, Safari, Edge) or cookie consent preferences on our website. Please note that disabling essential cookies may affect platform functionality and user experience.</div>

                <div className="p-heading">7. <span>DATA PROTECTION &amp; SECURITY</span></div>
                <div className="p-text">Cookies used by Byposs do not store sensitive financial information such as full card details. We implement security measures to ensure that cookie data is handled securely and in compliance with global standards.</div>

                <div className="p-heading">8. <span>DATA RETENTION</span></div>
                <div className="p-text">Cookies are stored for different durations:</div>
                <ul className="p-list">
                  <li>Session cookies: Deleted when you close your browser</li>
                  <li>Persistent cookies: Stored for a defined period or until manually deleted</li>
                </ul>
                <div className="p-text">Retention depends on the purpose of the cookie.</div>

                <div className="p-heading">9. <span>THIRD-PARTY RESPONSIBILITY</span></div>
                <div className="p-text">Third-party cookies are governed by the respective providers. Byposs is not responsible for third-party cookie practices. Users are encouraged to review their privacy policies.</div>

                <div className="p-heading">10. <span>UPDATES TO THIS POLICY</span></div>
                <div className="p-text">We may update this Cookie Policy to reflect legal or regulatory changes, technology updates, or platform improvements. Updated versions will be published on our website. Continued use of Byposs indicates acceptance of the updated Policy.</div>

                <div className="p-heading">11. <span>CONTACT INFORMATION</span></div>
                <div className="p-text">
                  Company Name: <strong>The E2o Technologies Private Limited</strong><br />
                  Product: Byposs – Business Operating System<br />
                  Email: team@byposs.com<br />
                  Phone: +91 93447 23010<br />
                  Address: 2A, 1st Floor, Ashok Nagar 1st Street, Koodal Nagar Main, Madurai – 625018, Tamil Nadu, India
                </div>
              </div>
            </div>
          </div>

          <div className="extra-sections bottom-space">
            <Row gutter={[30, 30]}>
              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">LEGAL <span>OWNERSHIP</span></div>
                  <div className="extra-text">Byposs is a proprietary SaaS platform owned and operated by:</div>
                  <div className="extra-text"><strong>The E2o Technologies Private Limited</strong><br />Madurai, Tamil Nadu, India</div>
                </div>
              </Col>
              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">CONTACT &amp; <span>SUPPORT</span></div>
                  <div className="extra-text">For questions regarding this Cookie Policy:</div>
                  <div className="extra-text">Email: team@byposs.com<br />Phone: +91 93447 23010</div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>Byposs provides a GDPR-compliant cookie policy ensuring transparency in cookie usage, user consent, and data protection.</div>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      </div>
    </>
  );
};

export default LandingCookiePolicy;