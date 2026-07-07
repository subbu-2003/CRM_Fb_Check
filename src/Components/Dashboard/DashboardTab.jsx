import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const DashboardManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const purchasedFeatureIds = (localStorage.getItem("featureIds") || "")
    .split(",")
    .map(Number)
    .filter(Boolean);

  const hasFeature4 = purchasedFeatureIds.includes(4);

  const allTabs = [
    { key: "dashboard", path: "", label: "Dashboard" },

    {
      key: "hrmsdashboard",
      path: "hrmsdashboard",
      label: "HRMS Dashboard",
      features: [4],
    },
  ];

  const tabs = allTabs.filter((tab) => {
    if (!tab.features) return true; // Dashboard visible for all

    if (tab.features.includes(4) && hasFeature4) return true;

    return false;
  });

  const currentPath = location.pathname.split("/")[3] || "";

  const activeTab =
    tabs.find((t) => t.path === currentPath)?.key ||
    tabs[0]?.key ||
    "dashboard";

  const handleTabChange = (key) => {
    const tab = tabs.find((t) => t.key === key);
    if (tab) {
      navigate(`/app/dashboard/${tab.path}`);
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

export default DashboardManagement;