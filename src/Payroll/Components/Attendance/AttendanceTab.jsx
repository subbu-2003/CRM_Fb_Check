import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const AttendanceTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";

  // ✅ Tabs
  const tabRoutes = isAdmin
    ? [
        {
          key: "attendance",
          path: "attendance",
          label: "Attendance",
        },
        {
          key: "attendance-status",
          path: "attendance-status",
          label: "Attendance Status",
        },
        {
          key: "calendar",
          path: "calendar",
          label: "Calendar",
        },
      ]
    : [
        {
          key: "attendance",
          path: "attendance",
          label: "Attendance",
        },
        {
          key: "attendance-status",
          path: "attendance-status",
          label: "Attendance Status",
        },
        {
          key: "calendar",
          path: "calendar",
          label: "Calendar",
        },
      ];

  // ✅ Current active tab
  const currentPath = location.pathname.split("/").pop();

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || tabRoutes[0].key;

  // ✅ Tab change
  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);

    if (tab) {
      navigate(`/app/attendance/${tab.path}`);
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

export default AttendanceTab;
