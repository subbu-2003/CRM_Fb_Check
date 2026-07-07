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

const LandingDisclaimer = () => {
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
            <span className="grad">Disclaimer</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            Important information about limitations, liabilities, and the scope of Byposs as a business platform.
          </p>
        </section>

        <div className="policy-page">
          <div className="policy-card">
            <div className="policy-layout">
              <img
                src="\images\Static Images\LandingDisclaimer.webp"
                alt="Disclaimer"
                className="policy-image"
              />

              <div className="policy-content">
                <div className="p-eyebrow">Byposs – Business Operating System</div>

                <div className="p-heading">1. <span>GENERAL DISCLAIMER</span></div>
                <div className="p-text">Byposs is a cloud-based Business Operating System (SaaS Platform) developed and operated by <strong>The E2o Technologies Private Limited.</strong></div>
                <div className="p-text">The platform is provided on an "as is" and "as available" basis without warranties of any kind, either express or implied. While we strive to ensure accuracy, reliability, and performance, we do not guarantee uninterrupted access, error-free operation, or absolute accuracy of data.</div>
                <div className="p-text">Use of Byposs is at your own discretion and risk.</div>

                <div className="p-heading">2. <span>NO PROFESSIONAL ADVICE</span></div>
                <div className="p-text">Byposs is a business productivity and management platform. It does not provide:</div>
                <ul className="p-list">
                  <li>Legal advice</li>
                  <li>Financial or accounting advice</li>
                  <li>Tax or compliance consultation</li>
                  <li>Medical or professional services</li>
                </ul>
                <div className="p-text">Any decisions made based on data, analytics, or outputs from the platform are solely the responsibility of the user.</div>

                <div className="p-heading">3. <span>LIMITATION OF LIABILITY</span></div>
                <div className="p-text">To the maximum extent permitted by law, <strong>The E2o Technologies Private Limited</strong> shall not be liable for:</div>
                <ul className="p-list">
                  <li>Loss of profits, revenue, or business opportunities</li>
                  <li>Operational disruptions or downtime</li>
                  <li>Data loss, corruption, or unauthorized access</li>
                  <li>Indirect, incidental, or consequential damages</li>
                  <li>Decisions made based on platform insights or reports</li>
                </ul>
                <div className="p-text">All liability is limited to the subscription fees paid by the user within the last twelve (12) months.</div>

                <div className="p-heading">4. <span>PLATFORM AVAILABILITY</span></div>
                <div className="p-text">We aim to maintain high service availability; however:</div>
                <ul className="p-list">
                  <li>Access may be interrupted due to maintenance, updates, or technical issues</li>
                  <li>Downtime may occur due to third-party infrastructure or external factors</li>
                  <li>Features may be modified, updated, or discontinued at any time</li>
                </ul>
                <div className="p-text">No guaranteed Service Level Agreement (SLA) is implied unless explicitly agreed.</div>

                <div className="p-heading">5. <span>DATA RESPONSIBILITY</span></div>
                <div className="p-text">Users are solely responsible for:</div>
                <ul className="p-list">
                  <li>Accuracy and legality of data entered into the platform</li>
                  <li>Compliance with applicable data protection laws</li>
                  <li>Proper configuration and usage of the system</li>
                </ul>
                <div className="p-text">Byposs does not verify or monitor user data.</div>

                <div className="p-heading">6. <span>SECURITY DISCLAIMER</span></div>
                <div className="p-text">We implement industry-standard security measures, including encryption and access controls. However:</div>
                <ul className="p-list">
                  <li>No system can guarantee 100% security</li>
                  <li>Users must maintain secure login credentials</li>
                  <li>The Company is not responsible for breaches caused by user negligence</li>
                </ul>

                <div className="p-heading">7. <span>THIRD-PARTY SERVICES</span></div>
                <div className="p-text">Byposs may integrate with third-party services such as:</div>
                <ul className="p-list">
                  <li>Payment gateways (Razorpay, Stripe)</li>
                  <li>Communication tools</li>
                  <li>External integrations</li>
                </ul>
                <div className="p-text">We do not control or guarantee the performance, security, or reliability of third-party services. Use of such services is subject to their respective terms and policies.</div>

                <div className="p-heading">8. <span>TECHNICAL &amp; USAGE DISCLAIMER</span></div>
                <div className="p-text">Byposs is designed to support business operations, but:</div>
                <ul className="p-list">
                  <li>Results may vary based on user input and configuration</li>
                  <li>Automation outputs depend on defined workflows</li>
                  <li>Reports and analytics are indicative, not guaranteed</li>
                </ul>
                <div className="p-text">Users must independently verify outputs before making decisions.</div>

                <div className="p-heading">9. <span>CHANGES TO DISCLAIMER</span></div>
                <div className="p-text">We reserve the right to update or modify this Disclaimer at any time. Updated versions will be published on our website. Continued use of Byposs constitutes acceptance of any changes.</div>

                <div className="p-heading">10. <span>GOVERNING LAW</span></div>
                <div className="p-text">This Disclaimer is governed by the laws of India. Jurisdiction: Tamil Nadu, India.</div>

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
                  <div className="extra-text">For any questions regarding this Disclaimer:</div>
                  <div className="extra-text">Email: team@byposs.com<br />Phone: +91 93447 23010</div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>Byposs provides a legally structured SaaS disclaimer ensuring transparency, risk limitation, and compliance with global and Indian legal standards.</div>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      </div>
    </>
  );
};

export default LandingDisclaimer;