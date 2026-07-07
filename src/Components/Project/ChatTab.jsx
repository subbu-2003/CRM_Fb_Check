import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const ChatTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const tabRoutes = [{ key: "chat", path: "chat", label: "Chat" }];

  const currentPath = location.pathname.split("/").filter(Boolean).pop();

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || "chat";

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) {
      const base = "/app/chat";
      navigate(tab.path ? `${base}/${tab.path}` : base);
    }
  };

  return (
    <div>
      <Tabs
        activeKey={activeTab}
        onChange={handleTabChange}
        className="custom-tabs"
        items={tabRoutes.map(({ key, label }) => ({
          key,
          label: <span style={{ color: "#fff" }}>{label}</span>,
        }))}
      />
      <Outlet />
    </div>
  );
};

export default ChatTab;