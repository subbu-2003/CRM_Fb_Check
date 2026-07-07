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

const LandingCancellationRefundPolicy = () => {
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
            Cancellation &amp; <span className="grad">Refund Policy</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            Clear and transparent billing practices, cancellation rights, and refund eligibility for Byposs subscribers.
          </p>
        </section>

        <div className="policy-page">
          <div className="policy-card">
            <div className="policy-layout">
              <img
                src="\images\Static Images\LandingCancellation.webp"
                alt="Cancellation & Refund Policy"
                className="policy-image"
              />

              <div className="policy-content">
                <div className="p-eyebrow">Byposs – Business Operating System</div>

                <div className="p-heading">1. <span>INTRODUCTION</span></div>
                <div className="p-text">This Cancellation &amp; Refund Policy governs subscription cancellations, billing practices, and refund eligibility for Byposs, a cloud-based Business Operating System (SaaS Platform) owned and operated by <strong>The E2o Technologies Private Limited.</strong></div>
                <div className="p-text">By subscribing to or using Byposs, you agree to the terms outlined in this Policy.</div>

                <div className="p-heading">2. <span>SUBSCRIPTION MODEL</span></div>
                <div className="p-text">Byposs operates on a subscription-based digital service model.</div>
                <ul className="p-list">
                  <li>Pricing is based on per user and per module subscription</li>
                  <li>All payments are made in advance</li>
                  <li>Services are activated upon successful payment</li>
                </ul>
                <div className="p-text">Due to the nature of digital SaaS services, usage begins immediately after activation.</div>

                <div className="p-heading">3. <span>CANCELLATION POLICY</span></div>
                <div className="p-sub">3.1 Right to Cancel</div>
                <div className="p-text">Clients may request cancellation at any time by contacting our support team.</div>
                <div className="p-sub">3.2 Effective Date</div>
                <ul className="p-list">
                  <li>Cancellation will take effect at the end of the current billing cycle</li>
                  <li>Access to the platform will remain active until subscription expiry</li>
                </ul>
                <div className="p-sub">3.3 No Partial Cancellation</div>
                <ul className="p-list">
                  <li>No partial cancellations for unused users or modules</li>
                  <li>No mid-cycle adjustments or credits</li>
                </ul>

                <div className="p-heading">4. <span>REFUND POLICY</span></div>
                <div className="p-sub">4.1 General Policy</div>
                <div className="p-text">Byposs follows a strict no-refund policy once a subscription is activated, except in limited and verified cases.</div>
                <div className="p-sub">4.2 Eligible Refund Scenarios</div>
                <div className="p-text">Refunds may be considered only under the following conditions:</div>
                <ul className="p-list">
                  <li>Duplicate or accidental payment confirmed through billing records</li>
                  <li>Unauthorized transaction verified by payment gateway</li>
                  <li>Extended service outage directly caused by platform failure</li>
                  <li>Refund required under applicable legal or regulatory obligations</li>
                </ul>
                <div className="p-sub">4.3 Non-Refundable Cases</div>
                <div className="p-text">Refunds will not be provided for:</div>
                <ul className="p-list">
                  <li>Change of mind after purchase</li>
                  <li>Partial or full usage of the service</li>
                  <li>Failure to cancel before renewal</li>
                  <li>Lack of feature understanding</li>
                  <li>Business decision changes or non-usage</li>
                  <li>Issues caused by third-party integrations</li>
                  <li>User-side misconfiguration or errors</li>
                </ul>

                <div className="p-heading">5. <span>REFUND REQUEST PROCESS</span></div>
                <div className="p-sub">5.1 Request Timeline</div>
                <div className="p-text">All refund requests must be submitted within 7 days of the transaction date.</div>
                <div className="p-sub">5.2 Review &amp; Approval</div>
                <ul className="p-list">
                  <li>Requests will be reviewed internally</li>
                  <li>Supporting documents may be required</li>
                  <li>Final approval is at the Company's discretion</li>
                </ul>
                <div className="p-sub">5.3 Refund Method</div>
                <ul className="p-list">
                  <li>Approved refunds will be processed to the original payment method only</li>
                  <li>Processing time: 7–15 business days (may vary by bank or gateway)</li>
                </ul>

                <div className="p-heading">6. <span>AUTO-RENEWAL &amp; BILLING</span></div>
                <ul className="p-list">
                  <li>Subscriptions may auto-renew unless canceled before the billing date</li>
                  <li>Users are responsible for managing renewals</li>
                  <li>Failure to cancel before renewal will not qualify for refunds</li>
                </ul>

                <div className="p-heading">7. <span>PAYMENT DISPUTES &amp; CHARGEBACKS</span></div>
                <ul className="p-list">
                  <li>Clients must contact us before initiating chargebacks</li>
                  <li>Unauthorized chargebacks may result in account suspension</li>
                  <li>Repeated disputes may lead to permanent service restriction</li>
                </ul>

                <div className="p-heading">8. <span>SERVICE DELIVERY NATURE</span></div>
                <div className="p-text">Byposs is a digital SaaS product:</div>
                <ul className="p-list">
                  <li>No physical goods are shipped</li>
                  <li>Services are delivered online via secure access</li>
                  <li>Activation typically occurs within 24 hours</li>
                </ul>

                <div className="p-heading">9. <span>POLICY MODIFICATIONS</span></div>
                <div className="p-text">We reserve the right to update or modify this Policy at any time. Changes will be effective upon publication on our website. Continued use of Byposs indicates acceptance of the updated Policy.</div>

                <div className="p-heading">10. <span>CONTACT &amp; SUPPORT</span></div>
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
                  <div className="extra-text">For cancellation, billing, or refund-related inquiries:</div>
                  <div className="extra-text">Email: team@byposs.com<br />Phone: +91 93447 23010</div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>Byposs provides a clear and transparent SaaS refund policy, designed for compliance with Razorpay, Stripe, and global payment gateway standards.</div>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      </div>
    </>
  );
};

export default LandingCancellationRefundPolicy;