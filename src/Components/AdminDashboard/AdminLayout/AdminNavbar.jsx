import React, { useState, useRef, useEffect } from "react";
import {
  Popover,
  Badge,
  List,
  Typography,
  Button,
  Modal,
  Tooltip,
} from "antd";
import {
  BellOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  UserOutlined,
  LogoutOutlined,
  ExclamationCircleFilled
} from "@ant-design/icons";
import { DownOutlined } from "@ant-design/icons";
import { FaUserCircle } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";

const { Text } = Typography;

// ── Brand/theme color tokens ──
const COLORS = {
  primary: "#1677ff",       // Ant Design blue
  primaryHover: "#0958d9",  // Darker blue on hover
  danger: "#ff4d4f",        // Red for logout
  dangerHover: "#d9363e",   // Darker red on hover
  bell: "#595959",
  bellHover: "#1677ff",
};

// ── Inline styles for interactive buttons ──
const hoverStyle = {
  toggle: {
    base: {
      border: "none",
      borderRadius: 8,
      color: "#595959",
      background: "transparent",
      transition: "all 0.2s",
    },
    hover: {
      background: "#e6f4ff",
      color: COLORS.primary,
    },
  },
  profile: {
    base: {
      border: "none",
      background: "transparent",
      cursor: "pointer",
      borderRadius: "50%",
      padding: 4,
      color: "#595959",
      transition: "all 0.2s",
      lineHeight: 1,
      display: "flex",
      alignItems: "center",
    },
    hover: {
      background: "#e6f4ff",
      color: COLORS.primary,
    },
  },
  profileItem: {
    base: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      width: "100%",
      padding: "8px 16px",
      background: "transparent",
      border: "none",
      cursor: "pointer",
      borderRadius: 6,
      fontSize: 14,
      color: "#262626",
      transition: "all 0.2s",
      textDecoration: "none",
    },
    hover: {
      background: "#e6f4ff",
      color: COLORS.primary,
    },
  },
  logoutItem: {
    base: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      width: "100%",
      padding: "8px 16px",
      background: "transparent",
      border: "none",
      cursor: "pointer",
      borderRadius: 6,
      fontSize: 14,
      color: COLORS.danger,
      transition: "all 0.2s",
    },
    hover: {
      background: "#fff1f0",
      color: COLORS.dangerHover,
    },
  },
};

// ── Hook: merge base + hover styles on mouse enter/leave ──
function useHoverStyle(baseStyle, hoverStyleObj) {
  const [style, setStyle] = useState(baseStyle);
  return {
    style,
    onMouseEnter: () => setStyle({ ...baseStyle, ...hoverStyleObj }),
    onMouseLeave: () => setStyle(baseStyle),
  };
}


// ── Reusable hover item for the dropdown ──
const DropdownItem = ({ children, style: baseStyle, hoverStyle: hStyle, ...props }) => {
  const hover = useHoverStyle(baseStyle, hStyle);
  return (
    <div {...hover} {...props}>
      {children}
    </div>
  );
};

const AdminNavbar = ({ collapsed, setCollapsed }) => {
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false); // ← NEW
  const profileRef = useRef(null);

  // Toggle hover styles
  const toggleHover = useHoverStyle(hoverStyle.toggle.base, hoverStyle.toggle.hover);
  const profileBtnHover = useHoverStyle(hoverStyle.profile.base, hoverStyle.profile.hover);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

 const handleLogoutConfirm = () => {
  setLogoutLoading(true);

  setTimeout(() => {
    // ✅ clear ALL storage
    sessionStorage.clear();
    localStorage.clear();

    setLogoutLoading(false);
    setLogoutModalOpen(false);
    setProfileOpen(false);

    navigate("/admin/login", { replace: true });
  }, 1000);
};

  return (
    <>
      {/* ── Navbar ── */}
      <nav
        className="crm-navbar"
        style={{
          display: "flex",
          alignItems: "center",
          padding: "0 20px",
          height: 56,
          background: "#fff",
          boxShadow: "0 1px 4px rgba(0,21,41,.08)",
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
        }}
      >
        {/* LEFT */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Tooltip title={collapsed ? "Expand sidebar" : "Collapse sidebar"} placement="bottom">
            <button
              {...toggleHover}
              onClick={() => setCollapsed(!collapsed)}
              style={{ ...toggleHover.style, padding: "6px 10px", fontSize: 18 }}
            >
              {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            </button>
          </Tooltip>

          <span
            style={{
              fontWeight: 700,
              fontSize: 18,
              color: COLORS.primary,
              letterSpacing: "-0.3px",
            }}
          >
            Admin Byposs
          </span>
        </div>

        {/* RIGHT */}
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginLeft: "auto" }}>


          {/* Profile Dropdown */}
          <div ref={profileRef} style={{ position: "relative" }}>
              <button
                {...profileBtnHover}
                onClick={() => setProfileOpen((prev) => !prev)}
                style={{
                  ...profileBtnHover.style,
                  display: "flex",
                  alignItms: "center",
                  gap: 6,
                }}
              >
                <FaUserCircle size={26} />
                <DownOutlined 
                  style={{
                    fontSize: 12,
                    transition: "transform 0.2s",
                    transform: profileOpen ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                  />
              </button>

            {/* Dropdown Menu */}
            {profileOpen && (
              <div
                style={{
                  position: "fixed",
                  top: 60,
                  right: 16,
                  zIndex: 9999,
                  background: "#fff",
                  borderRadius: 10,
                  boxShadow: "0 6px 24px rgba(0,0,0,0.12)",
                  minWidth: 180,
                  padding: "6px",
                  border: "1px solid #f0f0f0",
                }}
              >
                {/* Profile Link */}
                <DropdownItem
                  style={hoverStyle.profileItem.base}
                  hoverStyle={hoverStyle.profileItem.hover}
                  onClick={() => setProfileOpen(false)}
                >
                  <Link
                    to="/admin/adminProfile"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: "inherit",
                      textDecoration: "none",
                      width: "100%",
                    }}
                    onClick={() => setProfileOpen(false)}
                  >
                    <UserOutlined style={{ fontSize: 15 }} />
                    Profile
                  </Link>
                </DropdownItem>

                <div style={{ height: 1, background: "#f0f0f0", margin: "4px 8px" }} />

                {/* Logout Button */}
                <DropdownItem
                  style={hoverStyle.logoutItem.base}
                  hoverStyle={hoverStyle.logoutItem.hover}
                  onClick={() => {
                    setProfileOpen(false);
                    setLogoutModalOpen(true);
                  }}
                >
                  <LogoutOutlined style={{ fontSize: 15 }} />
                  Logout
                </DropdownItem>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Logout Confirmation Modal ── */}
      <Modal
        open={logoutModalOpen}
        onCancel={() => !logoutLoading && setLogoutModalOpen(false)} // ← Prevent close while loading
        footer={null}
        centered
        width={380}
        closable={!logoutLoading} // ← Hide X button while loading
        styles={{ body: { padding: "28px 28px 20px" } }}
      >
        <div style={{ textAlign: "center" }}>
          <ExclamationCircleFilled
            style={{ fontSize: 44, color: "#faad14", marginBottom: 16 }}
          />
          <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 8, color: "#262626" }}>
            Confirm Logout
          </div>
          <div style={{ fontSize: 14, color: "#8c8c8c", marginBottom: 24 }}>
            Are you sure you want to logout? You will be redirected to the login page.
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <Button
              size="large"
              style={{ minWidth: 110 }}
              disabled={logoutLoading} // ← Disable Cancel while loading
              onClick={() => setLogoutModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              danger
              size="large"
              icon={<LogoutOutlined />}
              style={{ minWidth: 110 }}
              loading={logoutLoading} // ← Ant Design built-in spinner
              onClick={handleLogoutConfirm}
            >
              {logoutLoading ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default AdminNavbar;