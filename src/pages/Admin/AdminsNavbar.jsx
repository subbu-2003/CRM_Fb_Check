import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import { LogoutOutlined } from "@ant-design/icons";

const AdminsNavbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  const industryName = localStorage.getItem("industryName") || "My Industry";

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <header
        style={{
          position: "fixed",
          top: scrolled ? "8px" : "16px",
          left: 0,
          right: 0,
          zIndex: 1000,
          padding: "0 clamp(12px, 4vw, 40px)",
          transition: "all 0.35s ease",
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            borderRadius: "18px",
            background: scrolled ? "#0b1d3a" : "#11498d",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            boxShadow: scrolled
              ? "0 14px 45px rgba(0,0,0,0.35)"
              : "0 8px 30px rgba(0,0,0,0.25)",
            border: "1px solid rgba(255,255,255,0.12)",
            transition: "all 0.35s ease",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: scrolled ? "10px 20px" : "14px 24px",
              transition: "all 0.35s ease",
            }}
          >
            {/* Industry Name */}
            <div
              style={{
                color: "#fff",
                fontSize: scrolled ? "18px" : "22px",
                fontWeight: 700,
                whiteSpace: "nowrap",
                transition: "all 0.35s ease",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <div
                style={{
                  width: scrolled ? "30px" : "36px",
                  height: scrolled ? "30px" : "36px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #36ae9a, #0D5C63)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: scrolled ? "14px" : "16px",
                  fontWeight: 700,
                  color: "#fff",
                  flexShrink: 0,
                  transition: "all 0.35s ease",
                }}
              >
                {industryName.charAt(0).toUpperCase()}
              </div>
              {industryName}
            </div>

            {/* Logout Button */}
            <Button
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              className="admin-logout-btn"
            >
              Logout
            </Button>
          </div>
        </div>
      </header>

      <style>{`
        .admin-logout-btn {
          background: rgba(233, 28, 28, 0.61) !important;
          border: 1px solid rgba(233, 28, 28, 0.61) !important;
          color: #fff !important;
          border-radius: 10px;
          height: 36px;
          font-weight: 500;
          transition: all 0.3s ease;
        }
      `}</style>
    </>
  );
};

export default AdminsNavbar;