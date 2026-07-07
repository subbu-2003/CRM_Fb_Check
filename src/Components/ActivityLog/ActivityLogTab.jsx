import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const ActivityLogTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const purchasedFeatureIds = (localStorage.getItem("featureIds") || "")
    .split(",")
    .map(Number)
    .filter(Boolean);

  const hasFeature1 = purchasedFeatureIds.includes(1);
  const hasFeature2 = purchasedFeatureIds.includes(2);
  const hasFeature3 = purchasedFeatureIds.includes(3);
  const hasFeature4 = purchasedFeatureIds.includes(4);

  const allTabs = [
    {
      key: "activitylog",
      path: "",
      label: "Activity Log",
      features: [1,2,3,4],
    },
    {
      key: "hrmsactivitylog",
      path: "hrms",
      label: "HRMS Activity Log",
      features: [4],
    },
  ];

  const tabs = allTabs.filter((tab) => {
    if (tab.features.includes(1) && hasFeature1) return true;
    if (tab.features.includes(2) && hasFeature2) return true;
    if (tab.features.includes(3) && hasFeature3) return true;
    if (tab.features.includes(4) && hasFeature4) return true;
    return false;
  });

  const currentPath = location.pathname.split("/")[3] || "";

  const activeTab =
    tabs.find((t) => t.path === currentPath)?.key || tabs[0]?.key;

  const handleTabChange = (key) => {
    const tab = tabs.find((t) => t.key === key);

    if (tab) {
      navigate(
        tab.path ? `/app/activitylog/${tab.path}` : "/app/activitylog"
      );
    }
  };

  return (
    <>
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
    </>
  );
};

export default ActivityLogTab;