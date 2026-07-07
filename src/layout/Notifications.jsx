import React, { useState, useEffect } from "react";
import { Tabs, Badge, Button, Empty, Spin, Typography, Tooltip, message } from "antd";
import {
  BellOutlined,
  CheckOutlined,
  CloseOutlined,
  ProjectOutlined,
  PlusCircleOutlined,
  EditOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  CommentOutlined,
  FlagOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import relativeTime from "dayjs/plugin/relativeTime";
import { useNavigate } from "react-router-dom";
import instance from "../Axios";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);

const { Text } = Typography;

// ── Same type → icon/color mapping used in the Navbar dropdown ──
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

const NotificationsPage = () => {
  const navigate = useNavigate();
  const employeeId = Number(localStorage.getItem("employeeId") || 0);

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  // Locally hidden ids (for "Clear shown" — purely a view-state action, doesn't delete server-side)
  const [hiddenIds, setHiddenIds] = useState(new Set());

  const fetchNotifications = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/CollaborationNotification/${employeeId}`);
      const result = res.data;
      const list = Array.isArray(result)
        ? result
        : result.data ?? result.notifications ?? [];
      setNotifications(list);
    } catch (err) {
      console.error("Notification fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [employeeId]);

  // const markNotificationAsRead = async (notif) => {
  //   if (notif.isRead) return;
  //   setNotifications((prev) =>
  //     prev.map((n) =>
  //       n.notificationId === notif.notificationId ? { ...n, isRead: true } : n
  //     )
  //   );
  //   try {
  //     await instance.put(`/CollaborationNotification/mark-as-read`, null, {
  //       params: { notificationId: notif.notificationId, employeeId },
  //     });
  //   } catch (err) {
  //     console.error("Mark as read error:", err);
  //     message.error("Failed to mark as read");
  //     fetchNotifications();
  //   }
  // };

  const markNotificationAsRead = async (notif) => {
    if (notif.isRead) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.notificationId === notif.notificationId ? { ...n, isRead: true } : n
      )
    );
    try {
      await instance.put(`/CollaborationNotification/mark-as-read`, null, {
        params: { notificationId: notif.notificationId, employeeId },
      });
      window.dispatchEvent(new CustomEvent("notif-read-updated"));
    } catch (err) {
      console.error("Mark as read error:", err);
      message.error("Failed to mark as read");
      fetchNotifications();
    }
  };

  // const handleMarkAllRead = async () => {
  //   setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  //   try {
  //     // Current code — already correct
  //     await instance.put(`/CollaborationNotification/mark-all-as-read/${employeeId}`); message.success("All notifications marked as read");
  //   } catch (err) {
  //     console.error("Mark all as read error:", err);
  //     message.error("Failed to mark all as read");
  //     fetchNotifications();
  //   }
  // };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await instance.put(`/CollaborationNotification/mark-all-as-read/${employeeId}`);
      message.success("All notifications marked as read");
      window.dispatchEvent(new CustomEvent("notif-read-updated"));
    } catch (err) {
      console.error("Mark all as read error:", err);
      message.error("Failed to mark all as read");
      fetchNotifications();
    }
  };

  const handleClearShown = () => {
    const visibleIds = new Set(filteredNotifications.map((n) => n.notificationId));
    setHiddenIds((prev) => new Set([...prev, ...visibleIds]));
  };

  const handleHideOne = (e, notif) => {
    e.stopPropagation();
    setHiddenIds((prev) => new Set([...prev, notif.notificationId]));
  };

  // referenceId on a notification is the taskId, not the projectId —
  // look up the task to get its projectId before navigating.
  const handleNotificationClick = async (notif) => {
    markNotificationAsRead(notif);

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
      message.error("Couldn't open this notification's project");
    }
  };

  const visibleNotifications = notifications.filter((n) => !hiddenIds.has(n.notificationId));
  const unreadCount = visibleNotifications.filter((n) => !n.isRead).length;
  const filteredNotifications =
    activeTab === "unread"
      ? visibleNotifications.filter((n) => !n.isRead)
      : activeTab === "read"
        ? visibleNotifications.filter((n) => n.isRead)
        : visibleNotifications;

  return (
    <div style={{ padding: "0 0 24px" }}>
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 2px 16px rgba(0,0,0,0.07)",
          border: "1px solid #f0f0f0",
          overflow: "hidden",
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #f0f0f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 20, color: "#262626" }}>
              Notifications
            </span>
            {unreadCount > 0 && (
              <span
                style={{
                  background: "#E6F4FF",
                  color: "#1677ff",
                  fontSize: 12,
                  fontWeight: 600,
                  borderRadius: 20,
                  padding: "2px 10px",
                }}
              >
                {unreadCount} unread
              </span>
            )}
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <Button
              icon={<CheckOutlined />}
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
            >
              Mark all read
            </Button>
            {/* <Button
              danger
              icon={<DeleteOutlined />}
              onClick={handleClearShown}
              disabled={filteredNotifications.length === 0}
            >
              Clear shown
            </Button> */}
          </div>
        </div>

        {/* ── Tabs ── */}
        <div style={{ padding: "0 24px" }}>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              {
                key: "all",
                label: (
                  <span>
                    All{" "}
                    <Badge
                      count={visibleNotifications.length}
                      showZero
                      style={{ backgroundColor: "#8c8c8c" }}
                    />
                  </span>
                ),
              },
              {
                key: "unread",
                label: (
                  <span>
                    Unread{" "}
                    <Badge count={unreadCount} showZero style={{ backgroundColor: "#1677ff" }} />
                  </span>
                ),
              },
              {
                key: "read",
                label: (
                  <span>
                    Read{" "}
                    <Badge
                      count={visibleNotifications.filter((n) => n.isRead).length}
                      showZero
                      style={{ backgroundColor: "#52c41a" }}
                    />
                  </span>
                ),
              },
            ]}
          />
        </div>

        {/* ── List ── */}
        <div style={{ padding: "8px 16px 20px" }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: 60 }}>
              <Spin />
            </div>
          ) : filteredNotifications.length === 0 ? (
            <Empty
              description={activeTab === "unread" ? "No unread notifications" : "No notifications"}
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              style={{ padding: "40px 0" }}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {filteredNotifications.map((notif) => {
                const { icon: TypeIcon, bg, color } = getNotifTypeConfig(notif.title);
                return (
                  <div
                    key={notif.notificationId}
                    onClick={() => handleNotificationClick(notif)}
                    style={{
                      display: "flex",
                      gap: 14,
                      padding: "14px 16px",
                      borderRadius: 12,
                      border: "1px solid #f0f0f0",
                      background: notif.isRead ? "#fff" : "#f0f7ff",
                      cursor: "pointer",
                      transition: "all 0.15s",
                      position: "relative",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = "#91d5ff";
                      e.currentTarget.style.boxShadow = "0 2px 10px rgba(24,144,255,0.08)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = "#f0f0f0";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  >
                    {/* Type icon */}
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: bg,
                        color,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 17,
                        flexShrink: 0,
                      }}
                    >
                      <TypeIcon />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: notif.isRead ? 500 : 700,
                            color: "#262626",
                          }}
                        >
                          {notif.title ?? "Notification"}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12, whiteSpace: "nowrap", flexShrink: 0 }}>
                          {notif.createdAt
                            ? dayjs.utc(notif.createdAt).tz("Asia/Kolkata").fromNow()
                            : ""}
                        </Text>
                      </div>
                      <Text style={{ display: "block", fontSize: 13, color: "#595959", marginTop: 3 }}>
                        {notif.message}
                      </Text>
                      <Text type="secondary" style={{ display: "block", fontSize: 11, marginTop: 6 }}>
                        {notif.createdAt
                          ? dayjs.utc(notif.createdAt).tz("Asia/Kolkata").format("D MMM YYYY")
                          : ""}
                      </Text>
                    </div>

                    {/* Right-side controls */}
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      {!notif.isRead && (
                        <Tooltip title="Unread">
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: "#1677ff",
                              display: "inline-block",
                            }}
                          />
                        </Tooltip>
                      )}
                      <Tooltip title="Dismiss">
                        <Button
                          type="text"
                          size="small"
                          icon={<CloseOutlined style={{ fontSize: 11 }} />}
                          onClick={(e) => handleHideOne(e, notif)}
                          style={{ color: "#bfbfbf" }}
                        />
                      </Tooltip>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;