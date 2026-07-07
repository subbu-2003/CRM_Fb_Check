import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { Menu, Drawer } from "antd";
import {
  MenuOutlined,
  CloseOutlined,
  AppstoreOutlined,
  HomeOutlined,
  TeamOutlined,
  ReadOutlined,
  TrophyOutlined,
  MailOutlined,
  LoginOutlined,
  LogoutOutlined,
  DownOutlined,
  FunnelPlotOutlined,
  ApartmentOutlined,
  InboxOutlined,
  ShopOutlined,
  AccountBookOutlined,
  RocketOutlined,
} from "@ant-design/icons";
import { ASSET_URL } from "../../../Axios";
import { Dropdown } from "antd";

const LandingNavbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openMenuKeys, setOpenMenuKeys] = useState([]);

  const location = useLocation();
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("user"));
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setUserDropdownOpen(false);
      setOpenMenuKeys([]);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const syncLoginState = () => {
      setIsLoggedIn(!!localStorage.getItem("user"));
    };

    window.addEventListener("storage", syncLoginState);
    window.addEventListener("authChange", syncLoginState);

    return () => {
      window.removeEventListener("storage", syncLoginState);
      window.removeEventListener("authChange", syncLoginState);
    };
  }, []);

  const serviceDropdownItems = [
    { label: "CRM Software", key: "crm", icon: <FunnelPlotOutlined /> },
    { label: "ERP Software", key: "erp", icon: <ApartmentOutlined /> },
    {
      label: "Inventory Management",
      key: "inventory",
      icon: <InboxOutlined />,
    },
    { label: "Industry", key: "industry", icon: <ShopOutlined /> },
    { label: "HRMS", key: "hrms", icon: <TeamOutlined /> },
    { label: "Finance", key: "finance", icon: <AccountBookOutlined /> },
    {
      label: "Growth Automation",
      key: "growthautomation",
      icon: <RocketOutlined />,
    },
  ];

  const getCurrentKey = () => {
    const path = location.pathname;

    if (path === "/") return "home";
    if (path === "/about") return "about";
    if (path === "/services") return "services";
    if (path === "/pricing") return "pricing";
    if (path === "/blogs") return "blogs";
    if (path === "/freeleadmanagement") return "freeleadmanagement";
    if (path === "/contact") return "contact";


    return "home";
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setIsLoggedIn(false);
    window.dispatchEvent(new Event("authChange"));
    navigate("/");
  };

  const goToCoreOfferings = () => {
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

  const handleMenuClick = (key) => {
    const routes = {
      home: "/",
      about: "/about",
      pricing: "/pricing",
      blogs: "/blogs",
      freeleadmanagement: "/freeleadmanagement",
      services: "/services",
      contact: "/contact",
      crm: "/crm",
      erp: "/erp",
      inventory: "/inventory",
      industry: "/industry",
      hrms: "/hrms",
      finance: "/finance",
      growthautomation: "/growthautomation",
      login: "/login", 
    };

    if (routes[key]) {
      // Full refresh ONLY for login page
      if (key === "login") {
        window.location.href = routes[key];
        return;
      }

      navigate(routes[key]);
      setMenuOpen(false);
    }
  };

  const menuItems = [
    { key: "home", label: "Home" },
    { key: "about", label: "About" },
    {
      key: "services",
      label: (
        <span className="byposs-services-label">
          <span
            className="byposs-services-text"
            onClick={(event) => {
              event.stopPropagation();
              navigate("/services");
            }}
          >
            Services
          </span>
          <DownOutlined
            className="byposs-services-arrow"
            onClick={(event) => {
              event.stopPropagation();
              setOpenMenuKeys((keys) =>
                keys.includes("services") ? [] : ["services"],
              );
            }}
          />
        </span>
      ),
      children: serviceDropdownItems,
      popupClassName: "byposs-services-dropdown",
    },
    {
      key: "pricing",
      label: "Pricing",
    },
    {
      key: "blogs",
      label: "Blogs",
    },
    {
      key: "freeleadmanagement",
      label: "Free Lead Management",
    },
    {
      key: "contact",
      label: "Contact",
    },
  ];

  return (
    <>
      <header
        style={{
          position: "fixed",
          top: "16px",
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
            background:
              "linear-gradient(135deg, rgba(7,4,26,0.88) 0%, rgba(14,9,48,0.82) 50%, rgba(7,4,26,0.88) 100%)",

            backdropFilter: "blur(22px)",
            WebkitBackdropFilter: "blur(22px)",

            border: "1px solid rgba(140,82,255,0.18)",

            boxShadow: `
  0 8px 32px rgba(0,0,0,0.30),
  0 0 0 1px rgba(140,82,255,0.14),
  0 0 25px rgba(140,82,255,0.10)
`,
            transition: "all 0.35s ease",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0px 10px",
              gap: "20px",
              transition: "all 0.35s ease",
              marginRight:"20px",
              marginLeft:"-10px",
            }}
          >
            {/* ── LOGO ── */}
            <NavLink
              to="/"
              style={{
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                textDecoration: "none",
                minWidth: "260px",
              }}
            >
              <img
                className="byposs-logo-img"
                src={`${ASSET_URL}/logo-home.webp`}
                alt="Byposs"
                style={{
                  marginRight:"-40px",
                  margintop:"60px",
                  width: "230px",
                  height: "80px",

                  /* IMPORTANT FOR CLARITY */
                  objectFit: "contain",
                  imageRendering: "auto",

                  display: "block",

                  /* CLEANER EFFECT */
                  filter: "drop-shadow(0 0 10px rgba(92,225,230,0.12))",

                  transform: "translateZ(0)",
                  backfaceVisibility: "hidden",
                }}
              />
            </NavLink>

            {/* ── DESKTOP MENU ── */}
            <div className="byposs-desktop-wrap">
              <Menu
                mode="horizontal"
                items={menuItems}
                selectedKeys={[getCurrentKey()]}
                openKeys={openMenuKeys}
                onClick={({ key }) => handleMenuClick(key)}
                onOpenChange={(keys) => setOpenMenuKeys(keys)}
                className="byposs-nav-menu"
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "15px",
                  transition: "all 0.35s ease",
                  flex: 1,
                  minWidth: 0,
                }}
              />

              <div className="byposs-nav-actions">
                {/* <button
                  className="byposs-btn-contact"
                  onClick={() => navigate("/contact")}
                >
                  <MailOutlined />
                  Contact
                </button> */}
                {!isLoggedIn ? (
                  <button
                    className="byposs-btn-contact"
                    onClick={() => handleMenuClick("login")}
                  >
                    <LoginOutlined />
                    Login
                  </button>
                ) : (
                  <Dropdown
                    trigger={["click"]}
                    open={userDropdownOpen}
                    onOpenChange={(v) => setUserDropdownOpen(v)}
                    overlayClassName="byposs-user-dropdown-popup"
                    dropdownRender={() => {
                      const user = JSON.parse(
                        localStorage.getItem("user") || "{}",
                      );
                      const name = user?.employeeName || user?.name || "User";
                      return (
                        <div className="byposs-user-dropdown">
                          <div className="byposs-user-name">{name}</div>
                          <div
                            className="byposs-user-item"
                            onClick={() => navigate("/app/dashboard")}
                          >
                            <AppstoreOutlined />
                            <span>Dashboard</span>
                          </div>
                          <div
                            className="byposs-user-item"
                            onClick={() => {
                              localStorage.clear();
                              setIsLoggedIn(false);
                              window.dispatchEvent(new Event("authChange"));
                              navigate("/");
                            }}
                          >
                            <LogoutOutlined />
                            <span>Logout</span>
                          </div>
                        </div>
                      );
                    }}
                  >
                    <button className="byposs-btn-contact">
                      {(() => {
                        const user = JSON.parse(
                          localStorage.getItem("user") || "{}",
                        );
                        const name = user?.employeeName || user?.name || "User";
                        const initial = name.charAt(0).toUpperCase();
                        return (
                          <>
                            <span className="byposs-user-avatar">
                              {initial}
                            </span>
                            <DownOutlined
                              style={{ fontSize: 10, marginLeft: 6 }}
                            />
                          </>
                        );
                      })()}
                    </button>
                  </Dropdown>
                )}{" "}
              </div>
            </div>

            {/* ── MOBILE HAMBURGER ── */}
            <button
              className="byposs-hamburger"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <MenuOutlined />
            </button>
          </div>
        </div>
      </header>

      {/* ── MOBILE DRAWER ── */}
      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        placement="right"
        width={280}
        closeIcon={<CloseOutlined style={{ color: "#c4a8ff" }} />}
        headerStyle={{
          background: "#07041a",
          borderBottom: "1px solid rgba(140,82,255,0.22)",
        }}
        styles={{ body: { background: "#07041a", padding: 0 } }}
        title={
          <img
            src={`${ASSET_URL}/logo-home.webp`}
            alt="Byposs"
            style={{
              height: "36px",
              width: "auto",
              objectFit: "contain",
              mixBlendMode: "screen",
              filter: "brightness(1.05)",
            }}
          />
        }
      >
        {menuItems.map((item) =>
          item.children ? (
            <div key={item.key}>
              <div className="byposs-drawer-section">
                {item.key === "services" ? "Services" : item.label}
              </div>
              {item.children.map((sub) => (
                <div
                  key={sub.key}
                  className="byposs-drawer-link"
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
              className="byposs-drawer-link"
              onClick={() => {
                handleMenuClick(item.key);
                setMenuOpen(false);
              }}
            >
              {item.icon} <span>{item.label}</span>
            </div>
          ),
        )}

        <div
          style={{
            borderTop: "1px solid rgba(140,82,255,0.18)",
            marginTop: 20,
            paddingTop: 20,
          }}
        >
          <div
            className="byposs-drawer-link"
            onClick={() => {
              navigate("/contact");
              setMenuOpen(false);
            }}
          >
            <MailOutlined /> <span>Contact</span>
          </div>
          {!isLoggedIn ? (
            <div
              className="byposs-drawer-link"
              onClick={() => {
                handleMenuClick("login");
                setMenuOpen(false);
              }}
            >
              <LoginOutlined /> <span>Login</span>
            </div>
          ) : (
            <>
              <div
                className="byposs-drawer-link"
                onClick={() => {
                  navigate("/app/dashboard");
                  setMenuOpen(false);
                }}
              >
                <AppstoreOutlined /> <span>Dashboard</span>
              </div>
              <div
                className="byposs-drawer-link"
                onClick={() => {
                  localStorage.clear();
                  setIsLoggedIn(false);
                  window.dispatchEvent(new Event("authChange"));
                  navigate("/");
                  setMenuOpen(false);
                }}
              >
                <LogoutOutlined /> <span>Logout</span>
              </div>
            </>
          )}
        </div>
      </Drawer>

      <style>{`
        /* ─── DESKTOP WRAPPER ─── */
        .byposs-desktop-wrap {
          display: flex;
          align-items: center;
          flex: 1;
          min-width: 0;
        }

        /* CENTER MENU */
        .byposs-nav-menu {
          flex: 1;
          display: flex !important;
          justify-content: center !important;
        }

          .byposs-nav-menu .ant-menu-overflow {
            display: flex !important;
          }
/* ─── USER DROPDOWN ─── */
.byposs-user-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
 background: linear-gradient(190deg, #8c52ff 25%, #61e3e8 100%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
    text-shadow: 0 0 8px rgba(255,255,255,0.8), 0 0 16px rgba(140,82,255,0.6);
    letter-spacing: 0.5px;
  flex-shrink: 0;
}

.byposs-user-dropdown {
  min-width: 180px;
  background: linear-gradient(135deg, rgba(7,4,26,0.98), rgba(22,13,66,0.96));
  border: 1px solid rgba(140,82,255,0.24);
  border-radius: 14px;
  padding: 8px;
  box-shadow: 0 18px 48px rgba(0,0,0,0.46), 0 0 28px rgba(92,225,230,0.10);
  overflow: hidden;
}

.byposs-user-name {
  padding: 10px 14px 8px;
  font-size: 13px;
  font-weight: 700;
  color: rgba(210,200,255,0.60);
  border-bottom: 1px solid rgba(140,82,255,0.18);
  margin-bottom: 6px;
}

.byposs-user-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  height: 44px;
  border-radius: 10px;
  color: #e7e0ff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.22s ease;
  position: relative;
  z-index: 1;
}

/* Icon pill — white icon with purple bg box */
.byposs-user-item .anticon {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: #ffffff;
  background: rgba(140,82,255,0.22);
  transition: all 0.22s ease;
  font-size: 14px;
  flex-shrink: 0;
}

.byposs-user-item:hover {
  background: linear-gradient(90deg, rgba(140,82,255,0.22), rgba(92,225,230,0.10));
  color: #5ce1e6;
  transform: translateX(2px);
}

.byposs-user-item:hover .anticon {
  color: #5ce1e6;
  background: rgba(92,225,230,0.14);
}
          .byposs-nav-menu .ant-menu-item,
          .byposs-nav-menu .ant-menu-submenu {
            display: inline-flex !important;
            align-items: center;
            position: relative;
          }

          .byposs-nav-menu .ant-menu-item,
          .byposs-nav-menu .ant-menu-submenu-title {
            color: #ece7ff !important;
            font-weight: 600;

            /* PROFESSIONAL FONT */
            font-family: "Inter", "Poppins", "Segoe UI", sans-serif;
            letter-spacing: 0.3px;
            border-radius: 0 !important;
            padding: 0 16px !important;
            height: 42px;
            line-height: 42px;
            transition: all 0.28s ease;
            margin: 0 3px;
            background: transparent !important;
          }

          /* REMOVE OLD HOVER BOX */
          .byposs-nav-menu .ant-menu-item:hover,
          .byposs-nav-menu .ant-menu-submenu-title:hover {
            color: #ece7ff !important;
            transform: translateY(-1px);
            text-shadow: 0 0 10px rgba(255,255,255,0.18);
          }

          /* NEW MODERN UNDERLINE EFFECT */
          .byposs-nav-menu .ant-menu-item::before,
          .byposs-nav-menu .ant-menu-submenu-title::before {
            content: "";
            position: absolute;
            left: 14px;
            right: 14px;
            bottom: 6px;
            height: 2px;
            border-radius: 10px;
            background: linear-gradient(90deg, #8c52ff, #5ce1e6);
            transform: scaleX(0);
            transition: transform 0.28s ease;
            transform-origin: center;
          }

          .byposs-nav-menu .ant-menu-item:hover::before,
          .byposs-nav-menu .ant-menu-submenu-title:hover::before,
          .byposs-nav-menu .ant-menu-item-selected::before,
          .byposs-nav-menu .ant-menu-submenu-selected .ant-menu-submenu-title::before,
          .byposs-nav-menu .ant-menu-submenu-open .ant-menu-submenu-title::before {
            transform: scaleX(1);
          }

          /* ACTIVE MENU */
          .byposs-nav-menu .ant-menu-item-selected {
            color: #ffffff !important;
            font-weight: 700;
            background: transparent !important;
          }

          /* REMOVE ANT DESIGN BORDER */
          .byposs-nav-menu .ant-menu-item::after,
          .byposs-nav-menu .ant-menu-submenu::after {
            display: none !important;
          }

          /* DROPDOWN */
          .byposs-services-dropdown .ant-menu {
            min-width: 272px !important;
            padding: 8px !important;
            background:
              linear-gradient(145deg, rgba(8,5,30,0.99), rgba(19,12,55,0.98) 52%, rgba(6,4,24,0.99)) !important;
            backdrop-filter: blur(22px);
            -webkit-backdrop-filter: blur(22px);
            border: 1px solid rgba(140,82,255,0.28);
            border-radius: 14px !important;
            position: relative;
            box-shadow:
              0 20px 48px rgba(0,0,0,0.48),
              0 0 0 1px rgba(140,82,255,0.12),
              0 0 22px rgba(92,225,230,0.08);
            overflow: hidden;
          }

          .byposs-services-dropdown .ant-menu::before {
            content: "";
            position: absolute;
            inset: 0;
            pointer-events: none;
            background:
              radial-gradient(circle at 12% 0%, rgba(140,82,255,0.16), transparent 42%),
              radial-gradient(circle at 92% 100%, rgba(92,225,230,0.12), transparent 45%);
          }

          .byposs-services-dropdown .ant-menu-item {
            height: 44px !important;
            line-height: 44px !important;
            margin: 2px 0 !important;
            padding: 0 12px !important;
            border-radius: 10px !important;
            color: #e7e0ff !important;
            font-size: 14px;
            font-weight: 650;
            letter-spacing: 0.01em;
            background: transparent !important;
            transition: all 0.22s ease !important;
            position: relative;
            z-index: 1;
          }

          .byposs-services-dropdown .ant-menu-item .ant-menu-item-icon {
            width: 28px;
            height: 28px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-inline-end: 10px !important;
            border-radius: 8px;
            color: #a98dff;
            background: rgba(140,82,255,0.12);
            transition: all 0.22s ease;
          }

          .byposs-services-dropdown .ant-menu-item .ant-menu-title-content {
            display: inline-flex;
            align-items: center;
          }

          .byposs-services-dropdown .ant-menu-item::after {
            display: none !important;
          }

          .byposs-services-dropdown .ant-menu-item:hover,
          .byposs-services-dropdown .ant-menu-item-active,
          .byposs-services-dropdown .ant-menu-item-selected {
            background: linear-gradient(90deg, rgba(140,82,255,0.22), rgba(92,225,230,0.10)) !important;
            color: #5ce1e6 !important;
            transform: translateX(2px);
          }

          .byposs-services-dropdown .ant-menu-item:hover .ant-menu-item-icon,
          .byposs-services-dropdown .ant-menu-item-active .ant-menu-item-icon,
          .byposs-services-dropdown .ant-menu-item-selected .ant-menu-item-icon {
            color: #5ce1e6;
            background: rgba(92,225,230,0.14);
          }

          .byposs-services-label {
            display: flex;
            align-items: center;
            gap: 6px;
          }

          .byposs-services-text,
          .byposs-services-arrow {
            cursor: pointer;
          }

          .byposs-services-arrow {
            font-size: 10px;
            color: rgba(92,225,230,0.82);
            transition: transform 0.22s ease;
          }

          .byposs-nav-menu .ant-menu-submenu-open .byposs-services-arrow {
            transform: rotate(180deg);
          }

        .byposs-nav-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        /* ─── ACTION BUTTONS ─── */
        .byposs-btn-contact,
        .byposs-btn-auth {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 118px;
          height: 40px;
          padding: 0 16px;
          border-radius: 12px;
          border: none;
          cursor: pointer;
          font-size: 14px;
          font-weight: 700;
          color: #ffffff;
          transition: all 0.25s ease;
          letter-spacing: 0.01em;
          white-space: nowrap;
        }

        .byposs-btn-contact {
        background: linear-gradient(90deg, #8c52ff 0%, #5ce1e6 100%);
          box-shadow: 0 0 18px rgba(140,82,255,0.38), 0 2px 8px rgba(92,225,230,0.22);
        }

        .byposs-btn-contact:hover {
          transform: translateY(-2px);
          box-shadow: 0 0 28px rgba(140,82,255,0.52), 0 4px 16px rgba(92,225,230,0.30);
          filter: brightness(1.08);
        }

        .byposs-btn-auth {
          background: linear-gradient(135deg, #b06cff 0%, #8c52ff 48%, #5a28d6 100%);
          box-shadow:
            0 0 18px rgba(140,82,255,0.42),
            0 2px 10px rgba(90,40,214,0.28);
        }

        .byposs-btn-auth:hover {
          transform: translateY(-2px);
          box-shadow:
            0 0 28px rgba(176,108,255,0.52),
            0 4px 16px rgba(90,40,214,0.34);
          filter: brightness(1.08);
        }

        /* ─── HAMBURGER ─── */
        .byposs-hamburger {
          display: none;
          background: rgba(140,82,255,0.12);
          border: 1px solid rgba(140,82,255,0.28);
          border-radius: 10px;
          color: #c4a8ff;
          font-size: 20px;
          width: 40px;
          height: 40px;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: all 0.2s ease;
        }
        .byposs-hamburger:hover {
          background: rgba(140,82,255,0.22);
          border-color: rgba(92,225,230,0.38);
          color: #e0d0ff;
        }

        /* ─── DRAWER ─── */
        .byposs-drawer-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 20px;
          color: rgba(210,200,255,0.80);
          font-size: 15px;
          cursor: pointer;
          transition: all 0.22s ease;
        }
        .byposs-drawer-link:hover {
          background: rgba(140,82,255,0.14);
          color: #d4b8ff;
        }
        .byposs-drawer-section {
          padding: 12px 20px;
          font-size: 11px;
          color: rgba(140,82,255,0.60);
          text-transform: uppercase;
          font-weight: 700;
          letter-spacing: 0.12em;
        }

        /* ─── RESPONSIVE ─── */
        @media (max-width: 1099px) {
          .byposs-desktop-wrap { display: none !important; }
          .byposs-hamburger { display: inline-flex !important; }
        }
        @media (min-width: 1100px) {
          .byposs-desktop-wrap { display: flex !important; }
          .byposs-hamburger { display: none !important; }
        }
        @media (min-width: 1400px) {
          .byposs-nav-menu .ant-menu-item,
          .byposs-nav-menu .ant-menu-submenu-title { padding: 0 18px !important; }
        }

        /* ─── MOBILE LOGO SIZE ─── */
       /* ─── MOBILE LOGO SIZE ─── */
        @media (max-width: 480px) {
          .byposs-logo-img {
            width: 170px !important;
            height: auto !important;
            max-width: unset !important;
          }
        }
      `}</style>
    </>
  );
};

export default LandingNavbar;
