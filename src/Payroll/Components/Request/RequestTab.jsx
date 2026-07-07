import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const RequestTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";

  // ✅ Request Tabs
  const tabRoutes = isAdmin
    ? [
        {
          key: "leave-request",
          path: "leave-request",
          label: "Leave Request",
        },
        {
          key: "attendance-request",
          path: "attendance-request",
          label: "Attendance Request",
        },
      ]
    : [
        {
          key: "leave-request",
          path: "leave-request",
          label: "Leave Request",
        },
        {
          key: "attendance-request",
          path: "attendance-request",
          label: "Attendance Request",
        },
      ];

  // ✅ Current Active Tab
  const currentPath = location.pathname.split("/").pop();

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key ||
    tabRoutes[0].key;

  // ✅ Tab Change
  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);

    if (tab) {
      navigate(`/app/request/${tab.path}`);
    }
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

export default RequestTab;