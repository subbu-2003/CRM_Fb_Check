import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const EmployeeManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // get roleName (example from localStorage)
  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";

  const featureIdsRaw = localStorage.getItem("featureIds") || "";
  const purchasedFeatureIds = featureIdsRaw
    ? featureIdsRaw.split(",").map(Number).filter(Boolean)
    : [];
  const isHrmsEnabled = purchasedFeatureIds.includes(4);

  const isDashboardEnabled = purchasedFeatureIds.includes(2);
  const isIncentiveEnabled =
    purchasedFeatureIds.includes(2) || purchasedFeatureIds.includes(3);

  const tabRoutes = [
    ...(isDashboardEnabled
      ? [{ key: "dashboard", path: "", label: "Employee Dashboard" }]
      : []),

    ...(isAdmin ? [{ key: "employee", path: "list", label: "Employee" }] : []),
    ...(isAdmin
      ? [
          {
            key: "employee-document",
            path: "employee-document",
            label: "Employee Document",
          },
          { key: "department", path: "department", label: "Department" },
          { key: "designation", path: "designation", label: "Designation" },
          ...(isHrmsEnabled
            ? [
                {
                  key: "employee-salary",
                  path: "employee-salary",
                  label: "Employee Salary",
                },
              ]
            : []),
        ]
      : []),

    ...(isIncentiveEnabled
      ? [{ key: "incentive", path: "incentive", label: "Employee Incentive" }]
      : []),

    ...(isAdmin && isIncentiveEnabled
      ? [
          {
            key: "allincentive",
            path: "allincentive",
            label: "All Employee Incentive",
          },
        ]
      : []),
  ];

  const currentPath = location.pathname.split("/")[3] || "";

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key ||
    tabRoutes[0]?.key ||
    "";

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/employee/${tab.path}`);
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

export default EmployeeManagement;
