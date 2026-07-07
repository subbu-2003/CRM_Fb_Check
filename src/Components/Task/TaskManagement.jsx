import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
const TaskManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const tabRoutes = [
    { key: "tasks", path: "", label: "Tasks" },
    // { key: "dashboard", path: "dashboard", label: "Dashboard" },
  ];

  const currentPath = location.pathname.split("/")[3] || "";

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || "tasks";

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/tasks/${tab.path}`);
  };

  return (
    <>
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
    </>
  );
};
export default TaskManagement;