import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const ReportManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const purchasedFeatureIds = (localStorage.getItem("featureIds") || "")
    .split(",")
    .map(Number)
    .filter(Boolean);

  const hasFeature4 = purchasedFeatureIds.includes(4);

  const allTabs = [
    { key: "reports", path: "", label: "Reports" },
    { key: "customreports", path: "customreports", label: "Custom Reports" },

    {
      key: "hrmsreports",
      path: "hrmsreports",
      label: "HRMS Reports",
      features: [4],
    },
  ];

  const tabs = allTabs.filter((tab) => {
    if (!tab.features) return true; // Reports & Custom Reports

    if (tab.features.includes(4) && hasFeature4) return true;

    return false;
  });

  const currentPath = location.pathname.split("/").filter(Boolean).pop();

  const activeTab =
    tabs.find((t) => t.path === currentPath)?.key ||
    tabs[0]?.key ||
    "reports";

  const handleTabChange = (key) => {
    const tab = tabs.find((t) => t.key === key);

    if (tab) {
      const base = "/app/reports";
      navigate(tab.path ? `${base}/${tab.path}` : base);
    }
  };

  return (
    <div>
      <Tabs
        activeKey={activeTab}
        onChange={handleTabChange}
        className="custom-tabs"
        items={tabs.map(({ key, label }) => ({
          key,
          label: <span style={{ color: "#fff" }}>{label}</span>,
        }))}
      />
      <Outlet />
    </div>
  );
};

export default ReportManagement;