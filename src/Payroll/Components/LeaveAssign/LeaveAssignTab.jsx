import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const LeaveAssignTab = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.trim().toLowerCase() === "admin";
  const isStaff = roleName.trim().toLowerCase() === "staff";

  const tabRoutes = isAdmin
    ? [
      { key: "create", path: "create", label: "Leave Create" },
      { key: "assign", path: "assign", label: "Leave Assign" },
      { key: "balance", path: "balance", label: "Leave Balance" },
      { key: "holiday-create", path: "holiday-create", label: "Holiday Create" },
      { key: "holiday-assign", path: "holiday-assign", label: "Holiday Assign" },
    ]
    : isStaff
      ? [
        { key: "balance", path: "balance", label: "Leave Balance" },
      ]
      : [
        { key: "balance", path: "balance", label: "Leave Balance" },
        { key: "leave-request", path: "leave-request", label: "Leave Request" },
        { key: "attendance-request", path: "attendance-request", label: "Attendance Request" },
      ];
   
      
  // 👉 get current tab from URL
  const currentPath = location.pathname.split("/").pop();

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || tabRoutes[0].key;

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/leave/${tab.path}`);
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

export default LeaveAssignTab;
