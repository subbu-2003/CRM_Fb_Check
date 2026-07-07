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

const LandingPaymentPolicy = () => {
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
            Payment <span className="grad">Policy</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            Transparent billing practices, accepted payment methods, and financial standards governing Byposs subscriptions.
          </p>
        </section>

        <div className="policy-page">
          <div className="policy-card">
            <div className="policy-layout">
              <img
                src="\images\Static Images\LandingPayment.webp"
                alt="Payment Policy"
                className="policy-image"
              />

              <div className="policy-content">
                <div className="p-eyebrow">Byposs – Business Operating System</div>

                <div className="p-heading">1. <span>INTRODUCTION</span></div>
                <div className="p-text">This Payment Policy governs all subscription payments, billing practices, renewals, and financial transactions for Byposs, a cloud-based Business Operating System (SaaS Platform) owned and operated by <strong>The E2o Technologies Private Limited.</strong></div>
                <div className="p-text">This Policy is designed to comply with Indian financial regulations and global SaaS billing standards. By subscribing to or making a payment, you agree to this Payment Policy.</div>

                <div className="p-heading">2. <span>SUBSCRIPTION MODEL</span></div>
                <div className="p-sub">2.1 SaaS Subscription Structure</div>
                <div className="p-text">Byposs operates on a subscription-based pricing model:</div>
                <ul className="p-list">
                  <li>₹199 per user per month | $2.49 per user per month</li>
                  <li>₹199 per module per month | $2.49 per module per month</li>
                  <li>All subscriptions are non-transferable, non-exclusive, and valid only during the active billing cycle</li>
                </ul>
                <div className="p-sub">2.2 Advance Billing Requirement</div>
                <ul className="p-list">
                  <li>All payments must be made in advance</li>
                  <li>Services are activated only after successful payment confirmation</li>
                  <li>No service is provided without valid payment</li>
                </ul>

                <div className="p-heading">3. <span>ACCEPTED PAYMENT METHODS</span></div>
                <div className="p-sub">India</div>
                <ul className="p-list">
                  <li>UPI</li>
                  <li>Debit Cards</li>
                  <li>Credit Cards</li>
                  <li>Net Banking</li>
                </ul>
                <div className="p-sub">International</div>
                <ul className="p-list">
                  <li>Credit Cards (Visa, MasterCard, AMEX)</li>
                  <li>Debit Cards (where supported)</li>
                  <li>Stripe-supported global payment methods</li>
                </ul>
                <div className="p-text">All payments are processed through trusted gateways such as Razorpay, Stripe, or equivalent providers. We do not store full card or banking details.</div>

                <div className="p-heading">4. <span>PRICING, TAXATION &amp; COMPLIANCE</span></div>
                <div className="p-sub">4.1 Pricing Transparency</div>
                <ul className="p-list">
                  <li>All prices are clearly displayed before payment</li>
                  <li>Pricing may vary based on selected users, modules, or plans</li>
                </ul>
                <div className="p-sub">4.2 Taxes (India &amp; Global)</div>
                <ul className="p-list">
                  <li>For Indian customers: GST will be applied as per applicable Indian law</li>
                  <li>For international customers: applicable taxes (VAT, sales tax, or local taxes) may be charged based on jurisdiction</li>
                  <li>Users are responsible for compliance with their local tax regulations</li>
                </ul>
                <div className="p-sub">4.3 Invoicing Standards</div>
                <ul className="p-list">
                  <li>Electronic invoices are generated after successful payment</li>
                  <li>Invoices are issued under The E2o Technologies Private Limited</li>
                  <li>Delivered via registered email with tax breakdown where applicable</li>
                </ul>

                <div className="p-heading">5. <span>AUTO-RENEWAL &amp; BILLING CONTINUITY</span></div>
                <div className="p-sub">5.1 Auto-Renewal</div>
                <ul className="p-list">
                  <li>Subscriptions may automatically renew at the end of each billing cycle</li>
                  <li>Renewal charges will be processed using the saved payment method</li>
                </ul>
                <div className="p-sub">5.2 User Responsibility</div>
                <div className="p-text">Users must maintain valid payment details, ensure sufficient funds for renewal, and cancel subscriptions before renewal if not required. Failure to do so may result in automatic billing.</div>

                <div className="p-heading">6. <span>PAYMENT FAILURE &amp; SERVICE INTERRUPTION</span></div>
                <div className="p-text">In case of payment failure:</div>
                <ul className="p-list">
                  <li>Access may be temporarily restricted</li>
                  <li>Continued failure may result in suspension or termination</li>
                  <li>The system may retry payments as per gateway rules</li>
                </ul>
                <div className="p-text">The Company is not responsible for disruptions caused by insufficient funds, expired cards, or bank/gateway failures.</div>

                <div className="p-heading">7. <span>BILLING DISPUTES &amp; FRAUD PREVENTION</span></div>
                <div className="p-sub">7.1 Dispute Timeline</div>
                <div className="p-text">All billing disputes must be reported within 7 days.</div>
                <div className="p-sub">7.2 Resolution Process</div>
                <ul className="p-list">
                  <li>Internal verification will be conducted</li>
                  <li>Supporting documents may be required</li>
                </ul>
                <div className="p-sub">7.3 Chargebacks</div>
                <ul className="p-list">
                  <li>Users must contact support before initiating chargebacks</li>
                  <li>Unauthorized chargebacks may result in account suspension</li>
                  <li>Repeated disputes may lead to permanent restrictions</li>
                </ul>

                <div className="p-heading">8. <span>REFUNDS &amp; CANCELLATIONS</span></div>
                <div className="p-text">Refunds are governed by the Cancellation &amp; Refund Policy. Approved refunds will be processed to the original payment method. Processing timelines depend on banks and payment gateways.</div>

                <div className="p-heading">9. <span>DIGITAL SERVICE DELIVERY</span></div>
                <div className="p-text">Byposs is a fully digital SaaS platform:</div>
                <ul className="p-list">
                  <li>No physical goods are shipped</li>
                  <li>Services are delivered via online access</li>
                  <li>Activation typically occurs within 24 hours</li>
                </ul>

                <div className="p-heading">10. <span>GLOBAL COMPLIANCE STANDARDS</span></div>
                <div className="p-text">This Payment Policy aligns with:</div>
                <ul className="p-list">
                  <li>Indian IT Act and GST regulations</li>
                  <li>RBI-compliant payment practices</li>
                  <li>International SaaS billing standards</li>
                  <li>Payment gateway compliance (Razorpay, Stripe)</li>
                </ul>

                <div className="p-heading">11. <span>POLICY UPDATES</span></div>
                <div className="p-text">We may update this Payment Policy periodically. Changes will be published on our website. Continued use of Byposs indicates acceptance of updates.</div>

                <div className="p-heading">12. <span>CONTACT &amp; BILLING SUPPORT</span></div>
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
                  <div className="extra-heading">CONTACT &amp; <span>BILLING SUPPORT</span></div>
                  <div className="extra-text">For payment or billing-related queries:</div>
                  <div className="extra-text">Email: team@byposs.com<br />Phone: +91 93447 23010</div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>Byposs provides a compliant SaaS payment policy aligned with Indian GST regulations and global payment standards.</div>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      </div>
    </>
  );
};

export default LandingPaymentPolicy;