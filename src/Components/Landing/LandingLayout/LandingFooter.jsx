import React from "react";
import { Divider } from "antd";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  InstagramFilled,
  FacebookFilled,
  LinkedinFilled,
  TwitterCircleFilled,
  MailOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  HeartFilled,
} from "@ant-design/icons";
import { ASSET_URL } from "../../../Axios";

const LandingFooter = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const baseFont = {
    fontFamily: "'Inter', 'Poppins', 'Segoe UI', sans-serif",
    color: "#ece7ff",
  };

  const sectionTitle = {
    ...baseFont,
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 17,
    fontWeight: 800,
    marginBottom: 18,
    letterSpacing: "0.4px",

    background: "linear-gradient(90deg, #c4a8ff, #5ce1e6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",

    textShadow: "0 0 12px rgba(140,82,255,0.18)",
  };

  const policyRoutes = {
    "Terms & Conditions": "/termsandconditions",
    "Privacy Policy": "/privacypolicy",
    "Cancellation & Refund Policy": "/cancellationrefundpolicy",
    "Cookie Policy": "/cookiepolicy",
    "Payment Policy": "/paymentpolicy",
    "Disclaimer": "/disclaimer",
    "Trust & Security": "/trustandsecurity",
    "Shipping & Delivery Policy": "/shippingdeliverypolicy",
  };

  const exploreRoutes = {
    "About": "/about",
    "Services": "/services",
    "Pricing": "/pricing",
    "Blog": "/blogs",
    "Free Lead Management": "/freeleadmanagement",
    "Contact": "/contact",
  };

  const serviceRoutes = {
    "CRM Software": "/crm",
    "ERP Software": "/erp",
    "Inventory Management": "/inventory",
    "Industry": "/industry",
    "HRMS": "/hrms",
    "Finance": "/finance",
    "Growth Automation": "/growthautomation",
  };

  const linkStyle = {
    ...baseFont,
    fontSize: 14,
    fontWeight: 500,
    color: "#ece7ff",
    textDecoration: "none",
    display: "block",
    marginBottom: 12,
    transition: "all 0.28s ease",
    letterSpacing: "0.2px",
  };

  const socialIcons = [
    {
      icon: InstagramFilled,
      color: "#ea5aba",
      glow: "#ea5aba",
      link: "https://instagram.com",
    },
    {
      icon: FacebookFilled,
      color: "#1877F2",
      glow: "#1877F2",
      link: "https://facebook.com",
    },
    {
      icon: TwitterCircleFilled,
      color: "#00c2ff",
      glow: "#00c2ff",
      link: "https://twitter.com",
    },
    {
      icon: LinkedinFilled,
      color: "#1877F2",
      glow: "#1877F2",
      link: "https://linkedin.com",
    },
  ];

  const handleLinkEnter = (e) => {
    e.currentTarget.style.color = "#ffffff";
    e.currentTarget.style.transform = "translateX(6px)";
    e.currentTarget.style.textShadow = "0 0 10px rgba(92,225,230,0.20)";
  };

  const handleLinkLeave = (e) => {
    e.currentTarget.style.color = "#ece7ff";
    e.currentTarget.style.transform = "translateX(0)";
    e.currentTarget.style.textShadow = "none";
  };

  const goToCoreOfferings = (e) => {
    e.preventDefault();

    const targetPath = "/services";
    if (location.pathname === targetPath) {
      window.history.replaceState(null, "", `${targetPath}#core-offerings`);
      document
        .getElementById("core-offerings")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    navigate(`${targetPath}#core-offerings`);
  };

  return (
    <footer
      style={{
        ...baseFont,
        /* Keep original dark navy — no background change */
        background:
          "linear-gradient(135deg, #07041a 0%, #0e0930 50%, #07041a 100%)",
        borderTop: "1px solid rgba(140,82,255,0.22)",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <style>{`
      .footer-heart {
        animation: footerHeartGlow 1.2s infinite ease-in-out;
      }

      @keyframes footerHeartGlow {
        0% {
          opacity: 0.55;
          transform: scale(1);
          filter: drop-shadow(0 0 0px rgba(255, 59, 59, 0));
        }

        50% {
          opacity: 1;
          transform: scale(1.18);
          filter: drop-shadow(0 0 10px rgba(255, 59, 59, 0.9));
        }

        100% {
          opacity: 0.55;
          transform: scale(1);
          filter: drop-shadow(0 0 0px rgba(255, 59, 59, 0));
        }
      }
    `}</style>
      {/* Subtle top glow line */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "10%",
          right: "10%",
          height: "1px",
          background:
            "linear-gradient(90deg, transparent, rgba(140,82,255,0.55) 30%, rgba(92,225,230,0.55) 70%, transparent)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "40px 20px",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* GRID */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, 2fr)",
            gap: 40,
          }}
        >
          {/* ── BRAND ── */}
          <div>
            {/* Logo image — same path as navbar */}
            <img
              src={`${ASSET_URL}/logo-home.webp`}
              alt="Byposs"
              style={{
                width: "210px",
                height: "auto",
                objectFit: "contain",
                objectPosition: "left center",

                display: "block",
                marginBottom: 14,

                imageRendering: "-webkit-optimize-contrast",

                filter: "drop-shadow(0 0 10px rgba(92,225,230,0.12))",

                transform: "translateZ(0)",
                backfaceVisibility: "hidden",
              }}
              onError={(e) => {
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "block";
              }}
            />
            {/* Fallback text */}
            <h2
              style={{
                display: "none",
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                background: "linear-gradient(90deg, #8c52ff, #5ce1e6)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                marginBottom: 12,
              }}
            >
              BYPOSS
            </h2>
            <p
              style={{
                fontSize: 13.5,
                fontWeight: 500,
                color: "rgba(210,200,255,0.60)",
                maxWidth: 260,
                lineHeight: 1.8,
                letterSpacing: "0.2px",
              }}
            >
              Byposs – Business Operating System (SaaS Platform) Developed and
              managed by The E2o Technologies Private Limited
            </p>
            {/* SOCIAL ICONS */}
            <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
              {socialIcons.map((item, i) => {
                const Icon = item.icon;

                return (
                  <a
                    key={i}
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      width: 48,
                      height: 48,
                      fontSize: 22,
                      borderRadius: 12,

                      background: "rgba(140,82,255,0.10)",

                      border: "1px solid rgba(140,82,255,0.20)",

                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",

                      color: "#ece7ff",

                      backdropFilter: "blur(10px)",

                      transition: "all 0.28s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = item.color;
                      e.currentTarget.style.transform =
                        "translateY(-3px) scale(1.1)";
                      e.currentTarget.style.boxShadow = `0 0 18px ${item.glow}66`;
                      e.currentTarget.style.borderColor = `${item.glow}66`;
                      e.currentTarget.style.background =
                        "rgba(255,255,255,0.06)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "#ece7ff";
                      e.currentTarget.style.transform = "none";
                      e.currentTarget.style.boxShadow = "none";
                      e.currentTarget.style.borderColor =
                        "rgba(140,82,255,0.20)";
                      e.currentTarget.style.background =
                        "rgba(140,82,255,0.10)";
                    }}
                  >
                    <Icon />
                  </a>
                );
              })}
            </div>
          </div>

          {/* ── EXPLORE ── */}
          <div>
            <div style={sectionTitle}>Explore</div>
            {[
              "About",
              "Services",
              "Pricing",
              "Blog",
              "Free Lead Management",
              "Contact",
            ].map((item) => {
              const route = exploreRoutes[item];

              return route ? (
                <Link
                  key={item}
                  to={route}
                  style={linkStyle}
                  onMouseEnter={handleLinkEnter}
                  onMouseLeave={handleLinkLeave}
                >
                  {item}
                </Link>
              ) : (
                <span key={item} style={{ ...linkStyle, opacity: 0.5 }}>
                  {item}
                </span>
              );
            })}
          </div>

          {/* ── SERVICES ── */}
          <div>
            <div style={sectionTitle}>Services</div>

            {[
              "CRM Software",
              "ERP Software",
              "Inventory Management",
              "Industry",
              "HRMS",
              "Finance",
              "Growth Automation",
            ].map((item) => {
              const route = serviceRoutes[item];

              return route ? (
                <Link
                  key={item}
                  to={route}
                  style={linkStyle}
                  onMouseEnter={handleLinkEnter}
                  onMouseLeave={handleLinkLeave}
                >
                  {item}
                </Link>
              ) : (
                <span key={item} style={{ ...linkStyle, opacity: 0.5 }}>
                  {item}
                </span>
              );
            })}
          </div>

          {/* ── PRODUCT ── */}
          {/* <div>
            <div style={sectionTitle}>Product</div>
            {[
              "CRM Software",
              "ERP Software",
              "Inventory Management",
              "Accounting & Billing",
              "HRMS Software",
            ].map((item) => (
              <a
                key={item}
                href="/services#core-offerings"
                onClick={goToCoreOfferings}
                style={linkStyle}
                onMouseEnter={handleLinkEnter}
                onMouseLeave={handleLinkLeave}
              >
                {item}
              </a>
            ))}
          </div> */}

          {/* ── POLICIES ── */}
          <div>
            <div style={sectionTitle}>Policies</div>

            {[
              "Terms & Conditions",
              "Privacy Policy",
              "Cancellation & Refund Policy",
              "Cookie Policy",
              "Payment Policy",
              "Disclaimer",
              "Trust & Security",
              "Shipping & Delivery Policy",
            ].map((item) => {
              const route = policyRoutes[item];

              return route ? (
                <Link
                  key={item}
                  to={route}
                  style={linkStyle}
                  onMouseEnter={handleLinkEnter}
                  onMouseLeave={handleLinkLeave}
                >
                  {item}
                </Link>
              ) : (
                <span key={item} style={{ ...linkStyle, opacity: 0.5 }}>
                  {item}
                </span>
              );
            })}
          </div>

          {/* ── CONTACT + STAY UPDATED ── */}
          <div>
            <div style={sectionTitle}>Contact Us</div>

            <div
              style={{
                display: "flex",
                gap: 10,
                marginBottom: 12,
                color: "#ece7ff",
                fontSize: 14,
              }}
            >
              <EnvironmentOutlined
                style={{
                  color: "#8c52ff",
                  fontSize: 18,
                  position: "relative",
                  top: -2,
                  flexShrink: 0,
                }}
              />
              <span>Madurai – 625018, Tamil Nadu, India</span>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                marginBottom: 12,
                color: "#ece7ff",
                fontSize: 14,
              }}
            >
              <MailOutlined
                style={{
                  color: "#38b6ff",
                  fontSize: 18,
                  marginTop: 2,
                  flexShrink: 0,
                }}
              />
              <span>team@byposs.com</span>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                marginBottom: 20,
                color: "#ece7ff",
                fontSize: 14,
              }}
            >
              <PhoneOutlined
                style={{
                  color: "#5ce1e6",
                  fontSize: 18,
                  position: "relative",
                  top: -2,
                  flexShrink: 0,
                }}
              />
              <span>
                93447 23010
                <br />
                8973494369
              </span>
            </div>

            {/* STAY UPDATED */}
            {/* <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 10,
                  background: "linear-gradient(90deg, #c4a8ff, #5ce1e6)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Stay Updated
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <input
                  placeholder="Your email"
                  style={{
                    flex: 1,
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "rgba(140,82,255,0.10)",
                    border: "1px solid rgba(140,82,255,0.28)",
                    color: "#e8d8ff",
                    fontSize: 13,
                    outline: "none",
                    transition: "border-color 0.2s",
                  }}
                  onFocus={(e) =>
                    (e.target.style.borderColor = "rgba(92,225,230,0.50)")
                  }
                  onBlur={(e) =>
                    (e.target.style.borderColor = "rgba(140,82,255,0.28)")
                  }
                />
                <button
                  style={{
                    width: 42,
                    height: 42,
                    border: "none",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: 16,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    borderRadius: 12,

                    background:
                      "linear-gradient(90deg, #8c52ff 0%, #38b6ff 55%, #5ce1e6 100%)",

                    boxShadow:
                      "0 0 18px rgba(140,82,255,0.34), 0 2px 8px rgba(92,225,230,0.20)",

                    transition: "all 0.25s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform =
                      "translateY(-2px) scale(1.05)";

                    e.currentTarget.style.boxShadow =
                      "0 0 22px rgba(92,225,230,0.45)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "none";

                    e.currentTarget.style.boxShadow =
                      "0 0 18px rgba(140,82,255,0.34), 0 2px 8px rgba(92,225,230,0.20)";
                  }}
                >
                  <MailOutlined />
                </button>
              </div>
            </div> */}
          </div>
        </div>

        <Divider
          style={{ borderColor: "rgba(140,82,255,0.22)", marginTop: "24px" }}
        />

        {/* BOTTOM */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
            fontSize: 13,
            fontWeight: 600,
            color: "#ece7ff",
            letterSpacing: "0.2px",
            marginTop: "14px",
            marginBottom: "-20px",
          }}
        >
          <span>
            Copyright © {new Date().getFullYear()} E2o – All rights reserved
          </span>

          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            Made with
            <HeartFilled
              className="footer-heart"
              style={{
                color: "#ff3b3b",
                fontSize: 15,
              }}
            />
            by
            <a
              href="https://e2o.in"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#38b6ff",
                fontWeight: 700,
                textDecoration: "none",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.textShadow =
                  "0 0 12px rgba(56,182,255,0.55)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.textShadow = "none";
              }}
            >
              E2o Tech
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
};

export default LandingFooter;
