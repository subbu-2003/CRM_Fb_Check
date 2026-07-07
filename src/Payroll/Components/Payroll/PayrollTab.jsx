import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const PayrollTab = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";
  const allTabs = [
    {
      key: "attendance-adjustment",
      path: "attendance-adjustment",
      label: "Attendance Adjustment",
    },
    { key: "payroll-group", path: "payroll-group", label: "Payroll Group" },
    {
      key: "assign-payroll-group",
      path: "assign-payroll-group",
      label: "Assign Payroll Group",
    },
    {
      key: "process-payroll",
      path: "process-payroll",
      label: "Process Payroll",
    },
    {
      key: "finalized-payroll-details",
      path: "finalized-payroll-details",
      label: "Finalized Payroll Details",
    },
  ];
  const tabRoutes = isAdmin
    ? allTabs
    : allTabs.filter((tab) => ["process-payroll"].includes(tab.key));

  // const tabRoutes = [
  //   { key: "process-payroll", path: "process-payroll", label: "Process Payroll" },
  //   { key: "payroll-group", path: "payroll-group", label: "Payroll Group" },
  //   { key: "assign-payroll-group", path: "assign-payroll-group", label: "Assign Payroll Group" },
  //   { key: "finalized-payroll-details", path: "finalized-payroll-details", label: "Finalized Payroll Details" },
  //   { key: "attendance-adjustment", path: "attendance-adjustment", label: "Attendance Adjustment" },
  // ];

  // ✅ get current path
  const currentPath = location.pathname.split("/").pop();
  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || tabRoutes[0]?.key;

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/payroll/${tab.path}`);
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

export default PayrollTab;
