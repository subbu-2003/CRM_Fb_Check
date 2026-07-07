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
  height:480px;   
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

const LandingPrivacyPolicy = () => {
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
            Privacy <span className="grad">Policy</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            How Byposs collects, uses, and protects your data across our cloud-based Business Operating System.
          </p>
        </section>

        <div className="policy-page">
          <div className="policy-card">
            <div className="policy-layout">
              <img
                src="images\Static Images\LandingPrivacy.webp"
                alt="Privacy Policy"
                className="policy-image"
              />

              <div className="policy-content">
                <div className="p-eyebrow">Byposs – Business Operating System</div>

                <div className="p-heading">1. <span>INTRODUCTION</span></div>
                <div className="p-text">Byposs is a cloud-based Business Operating System (SaaS Platform) developed and operated by <strong>The E2o Technologies Private Limited</strong> ("Company", "We", "Us", or "Our").</div>
                <div className="p-text">We are committed to protecting the privacy, confidentiality, and security of all information entrusted to us by our customers, users, and partners across global markets.</div>
                <div className="p-text">By using Byposs, you acknowledge that you have read, understood, and agreed to this Privacy Policy.</div>

                <div className="p-heading">2. <span>SCOPE &amp; APPLICABILITY</span></div>
                <div className="p-text">This Privacy Policy applies to:</div>
                <ul className="p-list">
                  <li>Businesses and organizations using Byposs</li>
                  <li>Authorized users accessing the platform</li>
                  <li>Website visitors and demo request users</li>
                  <li>Customers interacting with support or communication channels</li>
                </ul>
                <div className="p-text">This policy applies globally, including users in India and international jurisdictions.</div>

                <div className="p-heading">3. <span>INFORMATION WE COLLECT</span></div>
                <div className="p-sub">a. Business &amp; User Information</div>
                <ul className="p-list">
                  <li>Company name, business address, and industry</li>
                  <li>User names, email addresses, phone numbers</li>
                  <li>Roles, permissions, and login credentials</li>
                </ul>
                <div className="p-sub">b. Business Data (Client-Controlled Data)</div>
                <ul className="p-list">
                  <li>Leads, contacts, and customer records</li>
                  <li>Sales activities, transactions, and workflows</li>
                  <li>Notes, documents, and uploaded files</li>
                  <li>Operational and business data stored in modules (CRM, ERP, HRMS, etc.)</li>
                </ul>
                <div className="p-sub">c. Payment &amp; Billing Information</div>
                <ul className="p-list">
                  <li>Subscription details and billing history</li>
                  <li>Transaction references and invoices</li>
                  <li>All payments are securely processed via third-party payment gateways</li>
                  <li>We do not store full card or banking details</li>
                </ul>
                <div className="p-sub">d. Technical &amp; Usage Data</div>
                <ul className="p-list">
                  <li>IP address and device information</li>
                  <li>Browser type and operating system</li>
                  <li>Usage logs and access timestamps</li>
                  <li>Feature usage and system performance data</li>
                </ul>

                <div className="p-heading">4. <span>PURPOSE OF DATA PROCESSING</span></div>
                <div className="p-text">We process data only for legitimate business purposes, including:</div>
                <ul className="p-list">
                  <li>Providing and maintaining the Byposs platform</li>
                  <li>Enabling CRM, ERP, HRMS, and business operations</li>
                  <li>User authentication and access control</li>
                  <li>Customer support and issue resolution</li>
                  <li>Improving platform performance and user experience</li>
                  <li>Analytics, reporting, and system optimization</li>
                  <li>Compliance with legal and regulatory obligations</li>
                </ul>
                <div className="p-text">We do not sell, rent, or misuse user data for advertising or unauthorized purposes.</div>

                <div className="p-heading">5. <span>DATA OWNERSHIP &amp; ROLE</span></div>
                <ul className="p-list">
                  <li>All business data belongs to the Client (organization using Byposs)</li>
                  <li>The Company acts only as a data processor</li>
                  <li>We do not claim ownership or commercial rights over client data</li>
                </ul>
                <div className="p-text">Clients retain full control over how their data is used within the platform.</div>

                <div className="p-heading">6. <span>DATA SHARING &amp; DISCLOSURE</span></div>
                <div className="p-text">We do not sell user data. Data may be shared only under the following conditions:</div>
                <ul className="p-list">
                  <li>With trusted service providers (cloud hosting, payment gateways, email services)</li>
                  <li>To comply with legal obligations or government requests</li>
                  <li>To protect the rights, security, and integrity of users and the Company</li>
                </ul>
                <div className="p-text">All third-party providers are bound by strict confidentiality and data protection agreements.</div>

                <div className="p-heading">7. <span>DATA SECURITY</span></div>
                <div className="p-text">We implement industry-standard security measures, including:</div>
                <ul className="p-list">
                  <li>Secure cloud infrastructure</li>
                  <li>Data encryption and storage protection</li>
                  <li>Role-based access control (RBAC)</li>
                  <li>Firewalls and monitoring systems</li>
                  <li>Internal access restrictions</li>
                </ul>
                <div className="p-text">While we follow best practices, no system can guarantee absolute security. Users are responsible for maintaining secure credentials.</div>

                <div className="p-heading">8. <span>DATA RETENTION</span></div>
                <div className="p-text">We retain data only as long as necessary:</div>
                <ul className="p-list">
                  <li>To provide active services</li>
                  <li>To comply with legal and regulatory requirements</li>
                  <li>For internal business and audit purposes</li>
                </ul>
                <div className="p-text">Upon termination or request, data may be deleted or archived as per applicable laws and policies.</div>

                <div className="p-heading">9. <span>GLOBAL DATA PROTECTION COMPLIANCE</span></div>
                <div className="p-text">Byposs is designed to align with global data protection standards, including:</div>
                <ul className="p-list">
                  <li>Information Technology Act, 2000 (India)</li>
                  <li>General Data Protection Regulation (GDPR), where applicable</li>
                  <li>International data security best practices</li>
                </ul>

                <div className="p-heading">10. <span>USER RIGHTS</span></div>
                <div className="p-text">Depending on applicable laws, users may have the right to:</div>
                <ul className="p-list">
                  <li>Access their data</li>
                  <li>Correct inaccurate information</li>
                  <li>Request deletion of data</li>
                  <li>Request data export</li>
                  <li>Withdraw consent (where applicable)</li>
                </ul>

                <div className="p-heading">11. <span>COOKIES &amp; TRACKING</span></div>
                <div className="p-text">We may use cookies and similar technologies to maintain secure sessions, improve user experience, and analyze platform performance. Cookies do not collect sensitive business data without consent.</div>

                <div className="p-heading">12. <span>THIRD-PARTY SERVICES</span></div>
                <div className="p-text">Byposs may integrate with third-party services. We are not responsible for their privacy practices. Users should review third-party policies separately.</div>

                <div className="p-heading">13. <span>CHILDREN'S PRIVACY</span></div>
                <div className="p-text">Byposs is intended for business use only. We do not knowingly collect data from individuals under 18 years of age.</div>

                <div className="p-heading">14. <span>POLICY UPDATES</span></div>
                <div className="p-text">We may update this Privacy Policy periodically. Updated versions will be published on our website. Continued use of Byposs constitutes acceptance of changes.</div>

                <div className="p-heading">15. <span>CONTACT INFORMATION</span></div>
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
                  <div className="extra-text">For privacy-related queries or requests:</div>
                  <div className="extra-text">Email: team@byposs.com<br />Phone: +91 93447 23010</div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>Byposs provides a secure and compliant privacy policy for SaaS platforms covering GDPR and Indian IT laws.</div>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      </div>
    </>
  );
};

export default LandingPrivacyPolicy;