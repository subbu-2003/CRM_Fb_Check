import React, { useLayoutEffect } from "react";
import {
  ThunderboltOutlined,
  InboxOutlined,
  ApartmentOutlined,
  BarChartOutlined,
  TeamOutlined,
  AppstoreOutlined,
  RiseOutlined,
  CustomerServiceOutlined,
  AimOutlined,
  SyncOutlined,
  SafetyCertificateOutlined,
  GlobalOutlined,
  CheckCircleOutlined,
  PlayCircleOutlined,
  ApiOutlined,
  DollarOutlined,
} from "@ant-design/icons";

/* ── Reusable gradient icon (matches HomePage) ── */
const GradIcon = ({ icon }) => (
  <span
    style={{
      background: "var(--accent-gradient)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
      backgroundClip: "text",
      fontSize: 20,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    {icon}
  </span>
);

const IconBox = ({ icon, size = 46 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 12,
      background:
        "linear-gradient(135deg,rgba(140,82,255,0.22),rgba(56,182,255,0.22))",
      border: "1px solid rgba(140,82,255,0.28)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    <GradIcon icon={icon} />
  </div>
);

/* ── Bullet point ── */
const Bullet = ({ children }) => (
  <li
    style={{
      fontSize: 14,
      color: "rgba(210,200,255,0.80)",
      display: "flex",
      alignItems: "flex-start",
      gap: 12,
      lineHeight: 1.7,
      listStyle: "none",
    }}
  >
    <span
      style={{
        color: "var(--accent)",
        flexShrink: 0,
        marginTop: 3,
        fontSize: 13,
      }}
    >
      ✦
    </span>
    {children}
  </li>
);

/* ── DATA ── */
const featureCards = [
  {
    icon: <ThunderboltOutlined />,
    label: "FREE ACCESS",
    title: "Lifetime Free CRM Access",
    desc: "Access professional CRM capabilities without subscription costs so your team can organize customer data and grow with confidence.",
  },
  {
    icon: <InboxOutlined />,
    label: "LEAD CAPTURE",
    title: "Free Lead Capture & Management",
    desc: "Capture, organize, and manage unlimited leads from one centralized system built for daily sales activity.",
    points: [
      "Free lead capture and management tools",
      "Centralized lead tracking dashboard",
      "Unlimited lead organization",
    ],
  },
  {
    icon: <ApartmentOutlined />,
    label: "AUTOMATION",
    title: "Automated Follow-Ups",
    desc: "Keep opportunities moving with smart reminders and streamlined workflows that reduce manual effort.",
    points: [
      "Automated lead organization and follow-ups",
      "Task visibility for every stage",
      "Smoother handoffs across teams",
    ],
  },
  {
    icon: <BarChartOutlined />,
    label: "INSIGHTS",
    title: "Activity & Opportunity Insights",
    desc: "Monitor engagement, track lead activity, and spot opportunities most likely to convert.",
    points: [
      "Lead activity monitoring and engagement insights",
      "Opportunity tracking to convert prospects into customers",
      "Better visibility into sales momentum",
    ],
  },
  {
    icon: <TeamOutlined />,
    label: "TEAMS",
    title: "Designed for Growing Teams",
    desc: "Built for startups, entrepreneurs, and scaling businesses that need flexibility without financial barriers.",
    points: [
      "Manage customer relationships efficiently",
      "Track leads, sales, and customer interactions",
      "Support expanding sales operations with clarity",
    ],
  },
  {
    icon: <AppstoreOutlined />,
    label: "SCALE",
    title: "Start Free. Scale Anytime.",
    desc: "Upgrade when ready for deeper automation, integrations, and enterprise capabilities while keeping the free core foundation.",
  },
];

const steps = [
  {
    num: "01",
    title: "Sign Up for Free",
    desc: "Create your account instantly — no credit card required. Access the full core CRM platform from day one.",
  },
  {
    num: "02",
    title: "Capture & Organize Leads",
    desc: "Start importing or capturing leads immediately. Organize them into stages, assign owners, and build your pipeline.",
  },
  {
    num: "03",
    title: "Automate Follow-Ups",
    desc: "Set reminders, create workflows, and ensure every lead receives timely attention without manual intervention.",
  },
  {
    num: "04",
    title: "Monitor & Convert",
    desc: "Track activity, measure engagement, and identify which opportunities are closest to conversion.",
  },
  {
    num: "05",
    title: "Scale When Ready",
    desc: "Upgrade to advanced tiers for automation, integrations, and enterprise features — your data and workflows carry over.",
  },
];

const benefits = [
  {
    icon: <RiseOutlined />,
    title: "Build Stronger Customer Relationships",
    desc: "Centralized customer history and interaction logs give your team full context at every touchpoint.",
  },
  {
    icon: <ThunderboltOutlined />,
    title: "Improve Sales Efficiency",
    desc: "Automated reminders and structured pipelines remove friction from your daily sales workflow.",
  },
  {
    icon: <AimOutlined />,
    title: "Increase Business Opportunities",
    desc: "Capture every inbound lead and ensure no opportunity slips through the cracks.",
  },
  {
    icon: <SyncOutlined />,
    title: "Accelerate Sustainable Growth",
    desc: "Build scalable processes early that continue to serve your business at every stage of growth.",
  },
];

const coreBenefits = [
  "Access CRM features with no lifetime platform fee (core plan)",
  "Manage unlimited customer relationships efficiently",
  "Track leads, sales, and customer interactions",
  "Scale your business with a cloud-based CRM platform",
];

const audiencePills = [
  "Startups",
  "Entrepreneurs",
  "Sales teams",
  "Growing businesses",
  "Cloud-based operations",
];

const includeItems = [
  {
    icon: <CustomerServiceOutlined />,
    title: "Core CRM Platform",
    text: "Full access to customer management, contact records, and activity tracking — free forever.",
  },
  {
    icon: <InboxOutlined />,
    title: "Lead Management Suite",
    text: "Capture, organize, assign, and follow up on leads with a structured, automated pipeline.",
  },
  {
    icon: <BarChartOutlined />,
    title: "Sales Insights Dashboard",
    text: "Monitor performance, track conversions, and identify high-value opportunities in real time.",
  },
  {
    icon: <ApartmentOutlined />,
    title: "Automated Workflows",
    text: "Set up reminders, trigger follow-ups, and create repeatable processes across your team.",
  },
  {
    icon: <ApiOutlined />,
    title: "Scalable Architecture",
    text: "Built to grow with you — upgrade to advanced tiers when your business is ready.",
  },
  {
    icon: <GlobalOutlined />,
    title: "Cloud-Based Access",
    text: "Access your CRM from anywhere, on any device, with enterprise-grade data security.",
  },
];

const ctaTags = [
  "Grow Your Business with Free CRM & Lead Management",
  "Start Free. Capture Leads. Scale Without Limits.",
  "Free Growth Advantage",
  "The CRM That Gives You a Free Growth Advantage",
];

/* ── PAGE ── */
export default function LandingFreeCRM() {
  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  return (
    <>
      {/* ── BACKGROUND ORBS ── */}
      <div className="bg-orbs">
        <div className="orb orb1" />
        <div className="orb orb2" />
        <div className="orb orb3" />
        <div className="orb orb4" />
        <div className="orb orb5" />
      </div>

      <div className="page-wrap">
        {/* ── HERO ── */}
        <section
          className="hero"
          style={{ minHeight: "52vh", paddingBottom: 0, paddingTop: 140 }}
        >
          <div className="s-eyebrow" style={{ justifyContent: "center" }}>
            Lifetime Free CRM
          </div>
          <h1
            className="hero-title"
            style={{ marginTop: 12, maxWidth: 860, margin: "12px auto 0" }}
          >
            Lifetime Free CRM with Built-In{" "}
            <span className="grad">Lead Opportunities</span>
          </h1>
          <p className="hero-sub" style={{ marginBottom: 60 }}>
            Empower your business with free CRM tools to manage customers,
            capture leads, and scale without subscription costs.
          </p>
        </section>

        {/* ── HERO STATS PANEL ── */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px" }}>
          <div className="stats-row" style={{borderRadius: 24, overflow: "hidden", fontSize:16}}>
            {[
              { n: "Free ", e: " for Life", l: "Core CRM Access" },
              { n: "∞", e: "", l: "Leads Captured" },
              { n: "0", e: "₹", l: "Subscription Cost" },
              { n: "100", e: "%", l: "Cloud-Based Access" },
            ].map((s, i) => (
              <div key={i} className="stat">
                <div className="stat-n">
                  {s.n}
                  <em>{s.e}</em>
                </div>
                <div className="stat-l">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── FREE ACCESS SECTION ── */}
        <section className="section">
          <div
            className="container"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 72,
              alignItems: "stretch",
            }}
          >
            <div>
              <div className="s-eyebrow">Free Access</div>
              <h2 className="s-title">
                Empower Your Business
                <br />
                <span>Free CRM — For Life</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                E2o CRM removes the subscription barrier so businesses can adopt
                professional CRM technology without upfront risk.
              </p>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                We offer lifetime free access to our core CRM platform, allowing
                businesses to manage customers, track opportunities, and scale
                operations with a strong digital foundation.
              </p>
              <p className="s-sub" style={{ maxWidth: "100%" }}>
                This approach helps teams create sustainable processes early
                while keeping the flexibility to expand into advanced
                automation, integrations, and enterprise workflows later.
              </p>

              {/* Mini feature pills */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  marginTop: 32,
                }}
              >
                {[
                  "No subscription barrier",
                  "Lead-focused workflow",
                  "Business-ready foundation",
                ].map((t, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: "rgba(180,240,245,0.92)",
                      background: "rgba(92,225,230,0.08)",
                      border: "1px solid rgba(92,225,230,0.22)",
                      padding: "8px 16px",
                      borderRadius: 100,
                      letterSpacing: "0.02em",
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Quote / Statement panel */}
            <div
              className="why-card"
              style={{
                padding: 0,
                position: "relative",
                overflow: "hidden",
                alignSelf: "stretch",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                // style={{
                //   minHeight: 220,
                //   background:
                //     "linear-gradient(135deg,rgba(92,225,230,0.12),rgba(140,82,255,0.18))",
                //   borderBottom: "1px solid rgba(140,82,255,0.20)",
                //   display: "flex",
                //   alignItems: "center",
                //   justifyContent: "center",
                //   color: "rgba(180,160,255,0.40)",
                //   fontSize: 13,
                //   letterSpacing: "0.08em",
                //   textTransform: "uppercase",
                // }}
              >
                <img src="/images/free-crm.png" alt="Free CRM" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ padding: "30px 32px 34px" }}>
                <div
                  style={{
                    fontSize: 64,
                    lineHeight: 0.8,
                    color: "rgba(140,82,255,0.18)",
                    fontWeight: 800,
                    marginBottom: 10,
                  }}
                >
                  "
                </div>
                <p
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#fff",
                    lineHeight: 1.55,
                    marginBottom: 18,
                  }}
                >
                  The goal is simple: make professional, cloud-based CRM
                  technology accessible to every business.
                </p>
                <p
                  style={{
                    fontSize: 14,
                    color: "rgba(180,160,255,0.65)",
                    lineHeight: 1.8,
                  }}
                >
                  E2o CRM combines free core access with real lead management
                  capabilities so teams can unlock growth opportunities without
                  financial friction. Our platform gives your business the
                  foundation to build stronger customer relationships and
                  accelerate sustainable growth.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── FEATURE CARDS ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Platform Features
            </div>
            <h2 className="s-title">
              Free Lead Access to
              <br />
              <span>Grow Your Business Faster</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              E2o CRM goes beyond traditional CRM functionality by helping
              businesses discover and manage new opportunities — at no
              additional cost.
            </p>
          </div>

          {/* Reuse modules-grid + mc card pattern from HomePage */}
          <div className="modules-grid">
            {featureCards.map((item, i) => (
              <div key={i} className="mc static-points-mc">
                <div className="mc-chip">{item.label}</div>
                <div className="mc-icon">
                  <GradIcon icon={item.icon} />
                </div>
                <div className="mc-title">{item.title}</div>
                <div className="mc-desc">{item.desc}</div>
                {item.points && (
                  <ul className="mc-pts">
                    {item.points.map((p, j) => (
                      <li key={j}>{p}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── HOW IT WORKS ── */}
        {/* ── HOW IT WORKS ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              How It Works
            </div>

            <h2 className="s-title">
              Start Free. <span>Scale Without Limits.</span>
            </h2>

            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              E2o CRM is built with a scalable architecture that grows alongside
              your business — from day one to enterprise.
            </p>
          </div>

          {/* Vertical Steps */}
          <div
            style={{
              maxWidth: 900,
              margin: "0 auto",
              display: "flex",
              flexDirection: "column",
              gap: 24,
              padding: "0 24px",
            }}
          >
            {steps.map((s, i) => (
              <React.Fragment key={i}>
                <div
                  style={{
                    display: "flex",
                    gap: 22,
                    alignItems: "flex-start",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(140,82,255,0.18)",
                    borderRadius: 24,
                    padding: "26px 24px",
                    backdropFilter: "blur(12px)",
                  }}
                >
                  {/* Step Number */}
                  <div
                    style={{
                      minWidth: 72,
                      height: 72,
                      borderRadius: "50%",
                      background:
                        "linear-gradient(135deg, rgba(140,82,255,0.22), rgba(56,182,255,0.22))",
                      border: "1px solid rgba(140,82,255,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 24,
                      fontWeight: 800,
                      color: "var(--accent)",
                      flexShrink: 0,
                    }}
                  >
                    {s.num}
                  </div>

                  {/* Content */}
                  <div style={{ textAlign: "left" }}>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color: "#fff",
                        marginBottom: 10,
                      }}
                    >
                      {s.title}
                    </div>

                    <div
                      style={{
                        fontSize: 14,
                        lineHeight: 1.8,
                        color: "rgba(210,200,255,0.78)",
                      }}
                    >
                      {s.desc}
                    </div>
                  </div>
                </div>

                {/* Down Arrow */}
                {i !== steps.length - 1 && (
                  <div
                    style={{
                      textAlign: "center",
                      fontSize: 34,
                      color: "rgba(92,225,230,0.7)",
                      marginTop: -6,
                      marginBottom: -6,
                      fontWeight: 700,
                    }}
                  >
                    ↓
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* ── WHO IS IT FOR ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              Built to Support Growth
            </div>
            <h2 className="s-title">
              Designed for Startups,
              <br />
              Entrepreneurs &amp; <span>Growing Teams</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 50px" }}>
              Whether you are launching a new business, expanding sales
              operations, or optimizing customer management, E2o CRM provides
              essential tools without subscription barriers.
            </p>
          </div>

          <div className="scale-grid">
            {/* What you can do */}
            <div className="scale-card">
              <div className="scale-kicker">What you can do right away</div>
              <div className="scale-title">Start building immediately</div>
              <div className="scale-desc" style={{ marginBottom: 20 }}>
                Use the free core plan to organize customer relationships, track
                leads and sales activity, and create a stronger operational
                rhythm across your business.
              </div>
              <ul
                style={{
                  padding: 0,
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {coreBenefits.map((item, i) => (
                  <Bullet key={i}>{item}</Bullet>
                ))}
              </ul>
            </div>

            {/* Who it's for */}
            <div className="scale-card">
              <div className="scale-kicker">Who this is built for</div>
              <div className="scale-title">Lean, fast-moving teams</div>
              <div className="scale-desc" style={{ marginBottom: 24 }}>
                The platform is especially useful for lean teams that need a
                clean, professional CRM workflow before they are ready for a
                larger software investment.
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {audiencePills.map((pill, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "rgba(200,185,255,0.70)",
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(140,82,255,0.18)",
                      padding: "6px 14px",
                      borderRadius: 100,
                    }}
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── OUR COMMITMENT ── */}
        <section className="section">
          <div
            className="container"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 72,
              alignItems: "flex-start",
            }}
          >
            <div>
              <div className="s-eyebrow">Our Commitment</div>
              <h2 className="s-title">
                Accessible CRM for
                <br />
                <span>Every Business</span>
              </h2>
              <p
                className="s-sub"
                style={{ maxWidth: "100%", marginBottom: 18 }}
              >
                We believe technology should empower businesses, not restrict
                them. By offering lifetime free access and lead management
                capabilities, E2o CRM helps organizations build stronger systems
                without financial risk.
              </p>
              <p className="s-sub" style={{ maxWidth: "100%" }}>
                This makes it easier for teams of all sizes to adopt
                professional CRM technology, improve execution, and stay ready
                for the next stage of growth.
              </p>
            </div>

            {/* Benefits — reuse why-card grid */}
            <div
              className="why-grid"
              style={{ gridTemplateColumns: "1fr 1fr", marginTop: 0 }}
            >
              {benefits.map((b, i) => (
                <div key={i} className="why-card">
                  <div className="why-icon">{b.icon}</div>
                  <div className="why-title">{b.title}</div>
                  <div className="why-desc">{b.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── WHAT'S INCLUDED ── */}
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="s-eyebrow" style={{ justifyContent: "center" }}>
              What's Included
            </div>
            <h2 className="s-title">
              Everything You Need to <span>Get Started Today</span>
            </h2>
            <p className="s-sub" style={{ margin: "0 auto 60px" }}>
              The free plan gives you a complete professional CRM foundation
              with room to grow.
            </p>
          </div>

          {/* Reuse ind-grid (2-col) for the include items */}
          <div className="ind-grid">
            {includeItems.map((item, i) => (
              <div key={i} className="ind-card">
                <div className="ind-icon">
                  <GradIcon icon={item.icon} />
                </div>
                <div>
                  <div className="ind-title">{item.title}</div>
                  <div className="ind-desc" style={{ marginTop: 6 }}>
                    {item.text}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        {/* <section className="cta-section">
          <div className="cta-box">
            <h2 className="cta-t">
              Lifetime Free CRM.
              <br />
              Unlimited Possibilities.
            </h2>
            <p className="cta-s">
              Start free, capture leads, manage customers, and expand into
              advanced automation and integrations when the time is right. Every
              business deserves a professional CRM foundation — and with E2o,
              that foundation costs nothing.
            </p>
            <div className="cta-acts">
              <button className="btn-primarys">
                Start Free
              </button>
              <button className="btn-ghost"
          onClick={() => navigate("/contact")}>
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  background: "rgba(92,225,230,0.12)",
                  border: "1px solid rgba(92,225,230,0.28)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 9,
                  color: "var(--accent)",
                }}
              >
                ▶
              </span>
              Book a Live Demo
            </button>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                justifyContent: "center",
                marginTop: 28,
              }}
            >
              {ctaTags.map((tag, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: "rgba(180,240,245,0.92)",
                    background: "rgba(92,225,230,0.08)",
                    border: "1px solid rgba(92,225,230,0.22)",
                    padding: "8px 16px",
                    borderRadius: 100,
                    letterSpacing: "0.02em",
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            <p className="cta-note">
              No credit card required · Setup in minutes · Cancel anytime
            </p>
          </div>
        </section> */}
      </div>
    </>
  );
}
