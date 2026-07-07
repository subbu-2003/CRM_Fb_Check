import React from "react";
import { Divider } from "antd";
import {
  InstagramOutlined,
  FacebookOutlined,
  LinkedinOutlined,
  TwitterOutlined,
  MailOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  HeartFilled,
} from "@ant-design/icons";

const Footer = () => {
  const baseFont = {
    fontFamily: "'Inter', 'Poppins', sans-serif",
    color: "#ffffff",
  };

  const sectionTitle = {
    ...baseFont,
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 16,
    fontWeight: 600,
    marginBottom: 16,
  };

  const linkStyle = {
    ...baseFont,
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    textDecoration: "none",
    display: "block",
    marginBottom: 10,
    transition: "all 0.3s ease",
  };

  const socialIcons = [
    { icon: InstagramOutlined, color: "#E4405F", link: "https://instagram.com" },
    { icon: FacebookOutlined, color: "#1877F2", link: "https://facebook.com" },
    { icon: TwitterOutlined, color: "#1DA1F2", link: "https://twitter.com" },
    { icon: LinkedinOutlined, color: "#0A66C2", link: "https://linkedin.com" },
  ];

  const handleLinkEnter = (e) => {
  e.currentTarget.style.color = "#ffffff";
  e.currentTarget.style.transform = "translateX(8px)";
  e.currentTarget.style.textShadow = "0 0 8px rgba(255,255,255,0.35)";
};

const handleLinkLeave = (e) => {
  e.currentTarget.style.color = "rgba(255,255,255,0.85)";
  e.currentTarget.style.transform = "translateX(0)";
  e.currentTarget.style.textShadow = "none";
};


  return (
    <footer
      style={{
        ...baseFont,
         background:
          "linear-gradient(90deg, #0b1d3a 0%, #11498d 100%)",
        
        overflow: "hidden",
      }}
    >
      {/* PLUSO STYLE WAVE */}
      {/* WAVE */}


      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "40px 20px",
        }}
      >
        {/* GRID */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 40,
          }}
        >
          {/* BRAND */}
          <div>
            <h2 style={{ fontSize: 30, fontWeight: 700 }}>CRM</h2>
            <p style={{ fontSize: 14, opacity: 0.85, maxWidth: 260 }}>
              Powerful CRM platform to manage leads, customers, sales, and
              long-term relationships — all in one place.
            </p>

            {/* SOCIAL ICONS */}
            <div style={{ display: "flex", gap: 14, marginTop: 20 }}>
              {socialIcons.map((item, i) => {
                const Icon = item.icon;
                return (
                  <a
                    key={i}
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 10,
                      background: "rgba(255,255,255,0.15)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                      color: "#fff",
                      transition: "all 0.3s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = item.color;
                      e.currentTarget.style.transform = "scale(1.15)";
                      e.currentTarget.style.boxShadow = `0 0 12px ${item.color}55`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "#fff";
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  >
                    <Icon />
                  </a>
                );
              })}
            </div>
          </div>

          {/* EXPLORE */}
          <div>
            <div style={sectionTitle}>Explore</div>
            {["Dashboard", "Leads", "Customers", "Reports", "Integrations"].map(
              (item) => (
                <a key={item} href="#" style={linkStyle}   onMouseEnter={handleLinkEnter}
        onMouseLeave={handleLinkLeave}>
                  → {item}
                </a>
              )
            )}
          </div>

          {/* POLICIES */}
          <div>
            <div style={sectionTitle}>Policies</div>
            {[
              "Terms & Conditions",
              "Privacy Policy",
              "Cancellation & Refund",
              "Payment Policy",
              "Data Security",
            ].map((item) => (
              <a key={item} href="#" style={linkStyle}   onMouseEnter={handleLinkEnter}onMouseLeave={handleLinkLeave}>
                → {item}
              </a>
            ))}
          </div>

          {/* CONTACT + STAY UPDATED */}
          <div>
            <div style={sectionTitle}>Contact Us</div>

            <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
              <EnvironmentOutlined />
              <span>Madurai, Tamil Nadu, India</span>
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
              <MailOutlined />
              <span>team@pluso.in</span>
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
              <PhoneOutlined />
              <span>
                9344723010
                <br />
                8973494369
              </span>
            </div>

            {/* STAY UPDATED */}
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>
                Stay Updated
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <input
                  placeholder="Your email"
                  style={{
                    flex: 1,
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.15)",
                    border: "1px solid rgba(255,255,255,0.25)",
                    color: "#fff",
                    fontSize: 13,
                    outline: "none",
                  }}
                />

                <button
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    border: "none",
                    background: "#ffffff",
                    color: "#0D5C63",
                    cursor: "pointer",
                  }}
                >
                  <MailOutlined />
                </button>
              </div>
            </div>
          </div>
        </div>

        <Divider style={{ borderColor: "rgba(255,255,255,0.25)" }} />

        {/* BOTTOM */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
            fontSize: 13,
            opacity: 0.85,
          }}
        >
          <span>
            Copyright © {new Date().getFullYear()} E2o – All rights reserved
          </span>

          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            Made with <HeartFilled style={{ color: "#ff5a5a" }} /> by
            <a
              href="https://e2o.in"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#38bdf8",
                fontWeight: 700,
                textDecoration: "none",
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

export default Footer;
