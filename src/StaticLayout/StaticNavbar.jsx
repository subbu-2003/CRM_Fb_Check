import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { Menu, Button, Drawer } from "antd";
import {
  MenuOutlined,
  CloseOutlined,
  AppstoreOutlined,
  InfoCircleOutlined,
  HomeOutlined,
  TeamOutlined,
  DollarOutlined,
  ReadOutlined,
  TrophyOutlined,
  MailOutlined,
  LoginOutlined,
  LogoutOutlined,
} from "@ant-design/icons";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem("user");

  // Determine current menu key based on route
  const getCurrentKey = () => {
    const path = location.pathname;
    if (path === "/" || path === "/home") return "home";
    if (path === "/about") return "about";
    if (path === "/features" || path === "/productinformation") return "services";
    if (path === "/pricing") return "pricing";
    if (path === "/blogs") return "blogs";
    if (path === "/whychooseus") return "why";
    return "home";
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
     localStorage.removeItem("user");

    navigate("/");
  };

  const handleMenuClick = (key) => {
    const routes = {
      home: "/",
      about: "/about",
      pricing: "/pricing",
      blogs: "/blogs",
      why: "/whychooseus",
      features: "/features",
      product: "/productinformation"
    };
    
    if (routes[key]) {
      navigate(routes[key]);
    }
  };

  const servicesItems = [
    { 
      key: "features", 
      icon: <AppstoreOutlined />, 
      label: "Features"
    },
    { 
      key: "product", 
      icon: <InfoCircleOutlined />, 
      label: "Product Information"
    },
  ];

  const menuItems = [
    { 
      key: "home", 
      icon: <HomeOutlined />, 
      label: "Home"
    },
    { 
      key: "about", 
      icon: <TeamOutlined />, 
      label: "About"
    },
    { 
      key: "services", 
      icon: <AppstoreOutlined />, 
      label: "Services", 
      children: servicesItems 
    },
    {
  key: "pricing",
  icon: <i className="bi bi-currency-rupee" style={{ fontSize: 15, opacity:'0.9', marginTop:'4px' }} />,
  label: "Pricing",
},

    { 
      key: "blogs", 
      icon: <ReadOutlined />, 
      label: "Blogs"
    },
    { 
      key: "why", 
      icon: <TrophyOutlined />, 
      label: "Why CRM"
    },
  ];

  return (
    <>
      {/* ================= HEADER ================= */}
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
            background: scrolled
                 ? "#0b1d3a"
                 : "#11498d",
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
              gap: "20px",
              transition: "all 0.35s ease",
            }}
          >
            {/* LOGO */}
            <NavLink
              to="/"
              style={{
                color: "#fff",
                fontSize: scrolled ? "18px" : "22px",
                fontWeight: 700,
                textDecoration: "none",
                whiteSpace: "nowrap",
                transition: "all 0.35s ease",
                flexShrink: 0,
              }}
            >
              Byposs
            </NavLink>

            {/* DESKTOP MENU - Will show on screens >= 1100px */}
            <div className="desktop-menu-container">
              <Menu
                mode="horizontal"
                items={menuItems}
                selectedKeys={[getCurrentKey()]}
                onClick={({ key }) => handleMenuClick(key)}
                className="custom-navbar-menu"
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: scrolled ? "14px" : "15px",
                  transition: "all 0.35s ease",
                  flex: 1,
                  minWidth: 0,
                }}
              />

              <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                <Button
                  type="primary"
                  icon={<MailOutlined />}
                  onClick={() => navigate("/contact")}
                  className="contact-btn"
                >
                  Contact
                </Button>

                {!isLoggedIn ? (
                  <Button 
                    icon={<LoginOutlined />} 
                    onClick={() => navigate("/login")} 
                    className="auth-btn"
                  >
                    Login
                  </Button>
                ) : (
                  <Button 
                    icon={<LogoutOutlined />} 
                    onClick={handleLogout} 
                    className="auth-btn"
                  >
                    Logout
                  </Button>
                )}
              </div>
            </div>

            {/* MOBILE MENU BUTTON - Will show on screens < 1100px */}
            <Button
              type="text"
              icon={<MenuOutlined />}
              onClick={() => setMenuOpen(true)}
              className="mobile-menu-toggle"
              style={{ 
                color: "#fff", 
                fontSize: 22,
                flexShrink: 0,
              }}
            />
          </div>
        </div>
      </header>

      {/* ================= MOBILE DRAWER ================= */}
      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        placement="right"
        width={280}
        closeIcon={<CloseOutlined style={{ color: "#fff" }} />}
        headerStyle={{ 
          background: "#0b1d3a", 
          color: "#fff",
          borderBottom: "1px solid rgba(255,255,255,0.1)"
        }}
        bodyStyle={{ background: "#0b1d3a", padding: 0 }}
      >
        {menuItems.map((item) =>
          item.children ? (
            <div key={item.key}>
              <div className="drawer-section">{item.label}</div>
              {item.children.map((sub) => (
                <div 
                  key={sub.key} 
                  className="drawer-link" 
                  onClick={() => {
                    handleMenuClick(sub.key);
                    setMenuOpen(false);
                  }}
                >
                  {sub.icon} <span>{sub.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div
              key={item.key}
              className="drawer-link"
              onClick={() => {
                handleMenuClick(item.key);
                setMenuOpen(false);
              }}
            >
              {item.icon} <span>{item.label}</span>
            </div>
          )
        )}

        <div style={{ 
          borderTop: "1px solid rgba(255,255,255,0.1)", 
          marginTop: "20px",
          paddingTop: "20px" 
        }}>
          <div 
            className="drawer-link" 
            onClick={() => {
              navigate("/contact");
              setMenuOpen(false);
            }}
          >
            <MailOutlined /> <span>Contact</span>
          </div>

          {!isLoggedIn ? (
            <div 
              className="drawer-link" 
              onClick={() => {
                navigate("/login");
                setMenuOpen(false);
              }}
            >
              <LoginOutlined /> <span>Login</span>
            </div>
          ) : (
            <div 
              className="drawer-link" 
              onClick={() => {
                handleLogout();
                setMenuOpen(false);
              }}
            >
              <LogoutOutlined /> <span>Logout</span>
            </div>
          )}
        </div>
      </Drawer>

      {/* ================= STYLES ================= */}
      <style>
        {`
        /* ==================== DESKTOP MENU ==================== */
        .desktop-menu-container {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
          min-width: 0;
        }

        /* Menu Base Styles */
        .custom-navbar-menu {
          display: flex !important;
          align-items: center;
        }

        .custom-navbar-menu .ant-menu-overflow {
          display: flex !important;
        }

        .custom-navbar-menu .ant-menu-item,
        .custom-navbar-menu .ant-menu-submenu {
          display: inline-flex !important;
          align-items: center;
        }

        .custom-navbar-menu .ant-menu-item,
        .custom-navbar-menu .ant-menu-submenu-title {
          color: rgba(255,255,255,0.85) !important;
          border-radius: 8px !important;
          padding: 0 16px !important;
          height: 36px;
          line-height: 36px;
          transition: all 0.3s ease;
          margin: 0 4px;
        }

        .custom-navbar-menu .ant-menu-item:hover,
        .custom-navbar-menu .ant-menu-submenu-title:hover {
          background: rgba(255,255,255,0.08) !important;
          color: #fff !important;
          border-radius: 8px !important;
        }

        .custom-navbar-menu .ant-menu-item-selected {
          background: rgba(54,174,154,0.2) !important;
          color: #fff !important;
          border-radius: 8px!important;
        }

        .custom-navbar-menu .ant-menu-item::after {
          display: none !important;
        }

        /* Submenu Dropdown Styles */
        .ant-menu-submenu-popup.custom-navbar-menu {
          background: rgba(11, 29, 58, 0.95) !important;
        }

        .custom-navbar-menu .ant-menu-sub {
          background: rgba(11, 29, 58, 0.95) !important;
          backdrop-filter: blur(16px);
          border-radius: 12px !important;
          overflow: hidden;
          box-shadow: 0 8px 30px rgba(0,0,0,0.3) !important;
          padding: 8px 0;
        }

        .custom-navbar-menu .ant-menu-sub .ant-menu-item {
          color: rgba(255,255,255,0.85) !important;
          margin: 4px 8px !important;
        }

        .custom-navbar-menu .ant-menu-sub .ant-menu-item:hover {
          background: rgba(54,174,154,0.15) !important;
          color: #fff !important;
        }

        /* Button Styles */
        .contact-btn {
          background: linear-gradient(135deg, #36ae9a, #0D5C63) !important;
          border: none !important;
          border-radius: 10px;
          height: 36px;
          font-weight: 500;
          color: #fff !important;
          transition: all 0.3s ease;
        }

        .contact-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(54,174,154,0.4) !important;
        }

        .auth-btn {
          background: rgba(255,255,255,0.1) !important;
          border: 1px solid rgba(255,255,255,0.2) !important;
          color: #fff !important;
          border-radius: 10px;
          height: 36px;
          font-weight: 500;
          transition: all 0.3s ease;
        }

        .auth-btn:hover {
          background: rgba(255,255,255,0.15) !important;
          border-color: rgba(255,255,255,0.3) !important;
          transform: translateY(-2px);
        }

        /* ==================== MOBILE DRAWER ==================== */
        .drawer-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 20px;
          color: rgba(255,255,255,0.85);
          font-size: 16px;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .drawer-link:hover {
          background: rgba(54,174,154,0.15);
          color: #fff;
        }

        .drawer-link:active {
          background: rgba(54,174,154,0.25);
        }

        .drawer-section {
          padding: 12px 20px;
          font-size: 13px;
          color: rgba(255,255,255,0.5);
          text-transform: uppercase;
          font-weight: 600;
          letter-spacing: 0.5px;
        }

        /* ==================== RESPONSIVE BREAKPOINTS ==================== */
        
        /* Mobile: Hide desktop menu, show hamburger */
        @media (max-width: 1099px) {
          .desktop-menu-container { 
            display: none !important; 
          }
          
          .mobile-menu-toggle { 
            display: inline-flex !important; 
          }
        }

        /* Desktop: Show desktop menu, hide hamburger */
        @media (min-width: 1100px) {
          .desktop-menu-container {
            display: flex !important;
          }
          
          .mobile-menu-toggle { 
            display: none !important; 
          }
        }

        /* Extra large screens: More spacing */
        @media (min-width: 1400px) {
          .custom-navbar-menu .ant-menu-item,
          .custom-navbar-menu .ant-menu-submenu-title {
            padding: 0 20px !important;
          }
        }
        `}
      </style>
    </>
  );
};

export default Navbar;
