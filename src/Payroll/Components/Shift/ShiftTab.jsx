import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const ShiftTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // ✅ Get role
  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";

  // ✅ Show Shift Assignment only for admin
  const tabRoutes = [
    { key: "shift", path: "", label: "Shifts" },
    { key: "assign-shift", path: "assign-shift", label: "Assign Shift" },

    ...(isAdmin
      ? [
          {
            key: "shiftassignment",
            path: "shift-assignment",
            label: "Shift Assignment",
          },
        ]
      : []),
  ];

  // ✅ Get current path
  const currentPath = location.pathname.split("/").pop();

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key ||
    tabRoutes[0].key;

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/shift/${tab.path}`);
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

export default ShiftTab;