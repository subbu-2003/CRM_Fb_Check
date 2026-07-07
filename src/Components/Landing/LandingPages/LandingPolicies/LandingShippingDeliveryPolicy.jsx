import React, { useEffect } from "react";
import { Row, Col } from "antd";

const shippingCss = `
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
}
`;

const LandingShippingDeliveryPolicy = () => {
  useEffect(() => {
    import("../landing.css");
  }, []);

  return (
    <>
      <style>{shippingCss}</style>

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
            Shipping &amp; Service <span className="grad">Delivery Policy</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            How Byposs provisions and delivers its fully digital, cloud-based
            services to subscribers worldwide.
          </p>
        </section>

        <div className="terms-page">
          <div className="terms-card">
            <div className="terms-layout">
              <img
                src="\images\Static Images\LandingShipping.webp"
                alt="Shipping & Delivery Policy"
                className="terms-image"
              />

              <div className="terms-content">
                <div className="t-sub">Byposs – Business Operating System</div>

                <div className="t-heading">
                  <span>DIGITAL SERVICE — NO PHYSICAL SHIPPING</span>
                </div>
                <div className="t-text">
                  Byposs is a cloud-based Business Operating System (SaaS
                  Platform) owned and operated by{" "}
                  <strong>The E2o Technologies Private Limited.</strong> As a
                  fully digital service, Byposs does not involve the shipment of
                  any physical goods, hardware, or printed materials.
                </div>
                <div className="t-text">
                  All services are delivered electronically through secure
                  online access, and therefore traditional shipping methods,
                  logistics, and courier services are not applicable.
                </div>

                <div className="t-heading">
                  <span>SERVICE ACTIVATION &amp; ACCESS</span>
                </div>
                <div className="t-text">
                  Upon successful completion of payment, user accounts are
                  created and access to the platform is provisioned. Login
                  credentials, onboarding instructions, and relevant access
                  details are shared with the registered email address provided
                  at the time of subscription.
                </div>
                <div className="t-text">
                  In most cases, activation is completed immediately; however,
                  it may take up to{" "}
                  <strong>24 business hours</strong> depending on system
                  verification processes or operational requirements.
                </div>

                <div className="t-heading">
                  <span>PLATFORM ACCESS &amp; DELIVERY</span>
                </div>
                <div className="t-text">
                  Byposs is delivered entirely through a web-based interface,
                  allowing users to access the platform via secure login from
                  any supported device with internet connectivity. No physical
                  installation or offline deployment is required. All modules,
                  features, and services are made available through the cloud
                  infrastructure.
                </div>

                <div className="t-heading">
                  <span>ENTERPRISE &amp; CUSTOM IMPLEMENTATIONS</span>
                </div>
                <div className="t-text">
                  For enterprise clients or organizations requiring customized
                  implementations, additional services such as configuration,
                  data migration, integration, onboarding, and training may be
                  provided.
                </div>
                <ul className="t-list">
                  <li>
                    These services are typically delivered remotely through
                    digital channels, including virtual meetings, documentation,
                    and support systems
                  </li>
                  <li>
                    In specific cases where explicitly agreed, onsite services
                    may be arranged
                  </li>
                  <li>
                    Timelines for such services are defined separately based on
                    scope of work and mutual agreement
                  </li>
                </ul>

                <div className="t-heading">
                  <span>DELIVERY COMPLETION</span>
                </div>
                <div className="t-text">
                  Service delivery is considered complete once access
                  credentials have been successfully issued and the subscribed
                  services are made available to the user. For enterprise or
                  project-based engagements, delivery completion is determined
                  based on predefined milestones or acceptance criteria agreed
                  upon by both parties.
                </div>

                <div className="t-heading">
                  <span>POTENTIAL DELIVERY DELAYS</span>
                </div>
                <div className="t-text">
                  While every effort is made to ensure timely service activation
                  and delivery, delays may occur due to:
                </div>
                <ul className="t-list">
                  <li>Technical maintenance or system upgrades</li>
                  <li>Payment verification processes</li>
                  <li>Client-side dependencies</li>
                  <li>Third-party service availability</li>
                  <li>Events beyond reasonable control</li>
                </ul>
                <div className="t-text">
                  Such delays shall not be considered a breach of service
                  obligations.
                </div>

                <div className="t-heading">
                  <span>CLIENT RESPONSIBILITIES</span>
                </div>
                <div className="t-text">Clients are responsible for:</div>
                <ul className="t-list">
                  <li>Providing accurate registration details</li>
                  <li>
                    Maintaining access to their registered communication
                    channels
                  </li>
                  <li>
                    Completing any onboarding or setup requirements necessary
                    for activation
                  </li>
                </ul>
                <div className="t-text">
                  Failure to meet these responsibilities may result in delays in
                  service provisioning.
                </div>

                <div className="t-heading">
                  <span>GLOBAL ACCESSIBILITY</span>
                </div>
                <div className="t-text">
                  Byposs is accessible globally and is designed to support
                  businesses across multiple regions, including India and
                  international markets. The platform operates on secure cloud
                  infrastructure, ensuring consistent availability and
                  accessibility across different time zones.
                </div>

                <div className="t-heading">
                  <span>NO SHIPPING OR DELIVERY FEES</span>
                </div>
                <div className="t-text">
                  As a digital SaaS platform, Byposs does not charge any
                  shipping or delivery fees. All services are included within
                  the subscription pricing structure.
                </div>

                <div className="t-heading">
                  <span>POLICY UPDATES</span>
                </div>
                <div className="t-text">
                  This Shipping / Service Delivery Policy may be updated from
                  time to time to reflect changes in operations, technology, or
                  regulatory requirements. Updated versions will be published on
                  the official website, and continued use of the platform
                  constitutes acceptance of such changes.
                </div>

                <div className="t-heading">
                  <span>CONTACT INFORMATION</span>
                </div>
                <div className="t-text">
                  For any queries related to service delivery, onboarding, or
                  activation:
                  <br />
                  <br />
                  <strong>Company:</strong> The E2o Technologies Private Limited
                  <br />
                  <strong>Product:</strong> Byposs – Business Operating System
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

          {/* EXTRA SECTIONS */}
          <div className="extra-sections bottom-space">
            <Row gutter={[30, 30]}>
              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">
                    OWNERSHIP &amp; <span>INTELLECTUAL PROPERTY</span>
                  </div>
                  <div className="extra-text">
                    Byposs is a proprietary cloud-based Business Operating
                    System owned, developed, and operated by{" "}
                    <strong>The E2o Technologies Private Limited.</strong> All
                    intellectual property rights — including software code,
                    architecture, UI/UX, workflows, and trademarks — are the
                    exclusive property of the Company.
                  </div>
                </div>
              </Col>

              <Col xs={24} md={12}>
                <div className="extra-card">
                  <div className="extra-heading">
                    CONTACT &amp; <span>SUPPORT</span>
                  </div>
                  <div className="extra-text">
                    For service delivery or onboarding queries:
                  </div>
                  <div className="extra-text">
                    Email: team@byposs.com
                    <br />
                    Phone: +91 93447 23010
                  </div>
                  <div className="extra-text" style={{ marginTop: "12px" }}>
                    Byposs delivers services digitally — no shipping, no
                    physical goods. Fast, secure, cloud-based activation for
                    businesses worldwide.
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

export default LandingShippingDeliveryPolicy;