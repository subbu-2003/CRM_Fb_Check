import React, { useState, useEffect, useRef } from "react";
import { Button, Dropdown, Modal, Typography, Card, Badge, Tooltip } from "antd";
import {
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  CaretDownFilled,
  BellOutlined,
  CheckOutlined,
  ProjectOutlined,
  PlusCircleOutlined,
  EditOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  CommentOutlined,
  FlagOutlined,
  RightOutlined,
  StarFilled,
} from "@ant-design/icons";
import { FaUserCircle } from "react-icons/fa";
import { FiLogOut, FiUser } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import relativeTime from "dayjs/plugin/relativeTime";
import { showErrorToast, showSuccessToast } from "../utils/toastutils";
import ToggleButton from "./ToggleButton";
import CompleteSetupModal from "./CompleteSetupModal";
import instance from "../Axios";
import AppSwitcherHms from "../utils/AppSwitcherHms";


dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);

const { Text } = Typography;
const HMS_URL = import.meta.env.VITE_HMS_URL;

// ── Notification type → icon/color mapping, keyed off title keywords ──
const NOTIF_TYPE_CONFIG = [
  { match: /assign/i, icon: TeamOutlined, bg: "#EEF2FF", color: "#4F46E5" },
  { match: /creat/i, icon: PlusCircleOutlined, bg: "#ECFDF5", color: "#059669" },
  { match: /updat|edit/i, icon: EditOutlined, bg: "#EFF6FF", color: "#1677FF" },
  { match: /complet|approv|done/i, icon: CheckCircleOutlined, bg: "#F0FDF4", color: "#16A34A" },
  { match: /delet|remov|reject/i, icon: DeleteOutlined, bg: "#FEF2F2", color: "#DC2626" },
  { match: /comment|message|chat/i, icon: CommentOutlined, bg: "#FAF5FF", color: "#9333EA" },
  { match: /priorit|due|deadline/i, icon: FlagOutlined, bg: "#FFFBEB", color: "#D97706" },
];
const DEFAULT_NOTIF_TYPE = { icon: ProjectOutlined, bg: "#F5F5F5", color: "#595959" };

const getNotifTypeConfig = (title = "") => {
  const found = NOTIF_TYPE_CONFIG.find((c) => c.match.test(title));
  return found || DEFAULT_NOTIF_TYPE;
};

const Navbar = ({ collapsed, setCollapsed }) => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user")) || {};
  const industryId = Number(localStorage.getItem("industryId") || 0);
  const employeeId = Number(localStorage.getItem("employeeId") || 0);

  const employeeName = user.employeeName || "User";
  const industryName = user.industryName || "Byposs";

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // --- Notification state ---
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const pollingRef = useRef(null);

  const fetchNotifications = async () => {
    if (!employeeId) return;
    try {
      const res = await instance.get(`/CollaborationNotification/${employeeId}`);
      const result = res.data;
      const list = Array.isArray(result)
        ? result
        : result.data ?? result.notifications ?? [];
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.isRead).length);
    } catch (err) {
      console.error("Notification fetch error:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    pollingRef.current = setInterval(fetchNotifications, 30000); // poll every 30s
    return () => clearInterval(pollingRef.current);
  }, [employeeId]);

  const handleNotifOpenChange = (open) => {
    setNotifOpen(open);
  };

  // Standalone mark-as-read (used by the explicit button and by row click)
  const markNotificationAsRead = async (notif, { silent = false } = {}) => {
    if (notif.isRead) return;

    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((n) =>
        n.notificationId === notif.notificationId ? { ...n, isRead: true } : n
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await instance.put(
        `/CollaborationNotification/mark-as-read`,
        null,
        {
          params: {
            notificationId: notif.notificationId,
            employeeId,
          },
        }
      );
    } catch (err) {
      console.error("Mark as read error:", err);
      if (!silent) showErrorToast("Failed to mark notification as read");
      // Revert optimistic update on failure
      fetchNotifications();
    }
  };

  // Click a notification row -> mark read + look up the task's projectId
  // (referenceId on a notification is actually the taskId, not the projectId)
  // then navigate to that project's detail page.
  const handleNotificationClick = async (notif) => {
    setNotifOpen(false);
    markNotificationAsRead(notif, { silent: true });

    const taskId = notif.referenceId;
    if (!taskId) return;

    try {
      const res = await instance.get(`/Task/GetByTaskId/${taskId}`);
      const projectId = res.data?.projectId;
      if (projectId) {
        navigate(`/app/projects/projectdetail/${projectId}`, {
          state: { projectId, projectName: notif.projectName },
        });
      }
    } catch (err) {
      console.error("Failed to fetch task for notification:", err);
      showErrorToast("Couldn't open this notification's project");
    }
  };

  // Explicit "mark as read" button on a single notification (doesn't navigate)
  const handleMarkAsReadClick = (e, notif) => {
    e.stopPropagation();
    markNotificationAsRead(notif);
  };

  const handleMarkAllAsRead = async (e) => {
    e.stopPropagation();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await instance.put(`/CollaborationNotification/mark-all-as-read/${employeeId}`);
    } catch (err) {
      console.error("Mark all as read error:", err);
      fetchNotifications();
    }
  };

  // --- End notification state ---

const switchToHms = async () => {
  if (!HMS_URL) {
    showErrorToast("HMS URL is not configured.");
    return;
  }
  try {
    const { data } = await instance.post("/SsoBridge/create-switch-code");
    window.location.href = `${HMS_URL}/sso-login?code=${data.exchangeCode}`;
  } catch (err) {
    showErrorToast(
      err?.response?.data?.message || "Unable to switch to HMS right now."
    );
  }
};
  const handleLogout = () => {
    try {
      setLoading(true);
      showSuccessToast("Logged out successfully!");
      sessionStorage.clear();
      localStorage.clear();
      setTimeout(() => {
        window.location.replace("/login");
      }, 800);
    } catch (error) {
      console.error("Logout error:", error);
      setLoading(false);
      window.location.replace("/login");
    }
  };

  const featureIdsRaw = localStorage.getItem("featureIds") || "";
  const purchasedFeatureIds = featureIdsRaw
    ? featureIdsRaw.split(",").map(Number).filter(Boolean)
    : [];
  const isHrmsEnabled = purchasedFeatureIds.includes(4);

  // ── "Complete Setup" button: shown until the admin fills in the
  // business profile (phone, location, logo) via the Complete Setup
  // modal. Checked against the actual industry record so it reflects
  // reality regardless of how/when the account was created.
  const [profileSetupNeeded, setProfileSetupNeeded] = useState(false);
  const [completeSetupOpen, setCompleteSetupOpen] = useState(false);

  const checkProfileSetupNeeded = async () => {
    if (!industryId) {
      setProfileSetupNeeded(false);
      return;
    }
    try {
      const res = await instance.get(`/Industry/${industryId}`);
      const data = res.data || {};
      const incomplete =
        !data.phoneNumber || !data.countryName || !data.stateOrProvince || !data.city;
      setProfileSetupNeeded(incomplete);
    } catch {
      setProfileSetupNeeded(false);
    }
  };

  useEffect(() => {
    checkProfileSetupNeeded();
  }, [industryId]);

  const handleCompleteSetupClick = () => {
    setCompleteSetupOpen(true);
  };

  const handleSetupCompleted = () => {
    setCompleteSetupOpen(false);
    setProfileSetupNeeded(false);
  };

  const notificationDropdown = (
    <Card
      style={{
        width: 340,
        borderRadius: 12,
        boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        padding: 0,
      }}
      bodyStyle={{ padding: 0 }}
    >
      {/* Header */}
      <div
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid #f0f0f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text strong style={{ fontSize: 15 }}>
          Notifications
        </Text>
        {notifications.length > 0 && (
          <Text
            type="secondary"
            style={{ fontSize: 12, cursor: "pointer", color: "#1677ff" }}
            onClick={handleMarkAllAsRead}
          >
            Mark all as read
          </Text>
        )}
      </div>

      {/* List */}
      <div style={{ maxHeight: 360, overflowY: "auto" }}>
        {notifications.length === 0 ? (
          <div
            style={{
              padding: "32px 16px",
              textAlign: "center",
              color: "#aaa",
            }}
          >
            <BellOutlined style={{ fontSize: 28, marginBottom: 8, display: "block" }} />
            <Text type="secondary">No notifications</Text>
          </div>
        ) : (
          notifications.slice(0, 8).map((notif, idx) => {
            const { icon: TypeIcon, bg, color } = getNotifTypeConfig(notif.title);
            return (
              <div
                key={notif.notificationId ?? idx}
                onClick={() => handleNotificationClick(notif)}
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid #f9f9f9",
                  background: notif.isRead ? "#fff" : "#f0f5ff",
                  cursor: "pointer",
                  transition: "background 0.15s",
                  display: "flex",
                  gap: 10,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#f5f5f5")}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = notif.isRead ? "#fff" : "#f0f5ff")
                }
              >
                {/* Type icon */}
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 9,
                    background: bg,
                    color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    flexShrink: 0,
                  }}
                >
                  <TypeIcon />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: notif.isRead ? 400 : 600,
                        color: "#222",
                      }}
                    >
                      {notif.title ?? "Notification"}
                    </Text>
                    {!notif.isRead && (
                      <Tooltip title="Mark as read">
                        <span
                          onClick={(e) => handleMarkAsReadClick(e, notif)}
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: "#1677ff",
                            flexShrink: 0,
                            marginTop: 5,
                            cursor: "pointer",
                          }}
                        />
                      </Tooltip>
                    )}
                  </div>
                  <Text
                    style={{
                      display: "block",
                      fontSize: 12,
                      color: "#555",
                      marginTop: 2,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {notif.message}
                  </Text>
                  {notif.createdAt && (
                    <Text type="secondary" style={{ fontSize: 11, marginTop: 4, display: "block" }}>
                      {dayjs.utc(notif.createdAt).tz("Asia/Kolkata").fromNow()}
                    </Text>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <Button
        type="text"
        block
        onClick={() => {
          setNotifOpen(false);
          navigate("/app/notifications");
        }}
        style={{
          height: 42,
          borderTop: "1px solid #f0f0f0",
          borderRadius: 0,
          color: "#1677ff",
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        View all notifications <RightOutlined style={{ fontSize: 10 }} />
      </Button>
    </Card>
  );

  return (
    <>
      {/* NAVBAR */}
      <nav className="navbar crm-navbar shadow-sm fixed-top px-3">
        {/* LEFT */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Button
            type="text"
            onClick={() => setCollapsed(!collapsed)}
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          />
          <span className="crm-brand custom-sidebar">Byposs</span>
        </div>

        {/* RIGHT */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            marginLeft: "auto",
          }}
        >
          {isHrmsEnabled && <ToggleButton />}

          {profileSetupNeeded && (
            <Button
              type="default"
              size="small"
              onClick={handleCompleteSetupClick}
                style={{
                background: "var(--crm-gradient)",
                border: "none",
                borderRadius: 8,
                fontWeight: 500,
                animation: "pulse 1.5s infinite",
                color:'#fff'
              }}
            >
              Complete Setup
            </Button>
          )}

          
          {/* User Info */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              lineHeight: 1.2,
            }}
          >
            <span className="crm-brand" style={{ fontWeight: 600 }}>
              {employeeName}
            </span>
            <span style={{ fontSize: 12, color: "#666" }}>{industryName}</span>
          </div>

<AppSwitcherHms />

 

          {/* 🔔 Notification Bell */}
          <Dropdown
            trigger={["click"]}
            placement="bottomRight"
            open={notifOpen}
            onOpenChange={handleNotifOpenChange}
            dropdownRender={() => notificationDropdown}
          >
            <Badge count={unreadCount} size="small" offset={[-2, 2]}>
              <BellOutlined
                style={{ fontSize: 20, cursor: "pointer", color: "#043272" }}
              />
            </Badge>
          </Dropdown>


          {/* PROFILE DROPDOWN */}
          <Dropdown
            trigger={["click"]}
            placement="bottomRight"
            dropdownRender={() => (
              <Card
                style={{
                  width: 150,
                  borderRadius: 12,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                }}
                bodyStyle={{ padding: 16 }}
              >
                <Link
                  to="/app/profile"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 12,
                    textDecoration: "none",
                  }}
                >
                  <FiUser /> <Text>Profile</Text>
                </Link>
                <div
                  style={{
                    height: 1,
                    background: "#f0f0f0",
                    margin: "8px 0 12px",
                  }}
                />
                <div
                  onClick={() => setLogoutOpen(true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    cursor: "pointer",
                    color: "#ff4d4f",
                  }}
                >
                  <FiLogOut /> <Text>Logout</Text>
                </div>
              </Card>
            )}
          >
            <span>
              <FaUserCircle
                size={26}
                style={{ cursor: "pointer", color: "#043272" }}
              />
              <CaretDownFilled
                style={{ fontSize: 12, color: "#043272", marginLeft: 4 }}
              />
            </span>
          </Dropdown>
        </div>
      </nav>

      {/* LOGOUT CONFIRMATION MODAL */}
      <Modal
        open={logoutOpen}
        footer={null}
        centered
        onCancel={() => setLogoutOpen(false)}
        width={340}
      >
        <div style={{ textAlign: "center", padding: "12px 0" }}>
          <FiLogOut size={30} style={{ marginBottom: 10, color: "#ff4d4f" }} />
          <Text strong style={{ display: "block", fontSize: 17 }}>
            Confirm Logout
          </Text>
          <Text type="secondary">Are you sure you want to logout?</Text>
          <div
            style={{
              marginTop: 22,
              display: "flex",
              gap: 12,
              justifyContent: "center",
            }}
          >
            <Button onClick={() => setLogoutOpen(false)}>Cancel</Button>
            <Button
              danger
              type="primary"
              onClick={handleLogout}
              loading={loading}
            >
              Logout
            </Button>
          </div>
        </div>
      </Modal>

      {/* COMPLETE SETUP MODAL */}
      <CompleteSetupModal
        open={completeSetupOpen}
        industryId={industryId}
        onClose={() => setCompleteSetupOpen(false)}
        onCompleted={handleSetupCompleted}
      />
    </>
  );
};

export default Navbar;