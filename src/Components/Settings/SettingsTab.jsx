import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const SettingsTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const purchasedFeatureIds = (localStorage.getItem("featureIds") || "")
    .split(",")
    .map(Number)
    .filter(Boolean);

  const hasFeature1 = purchasedFeatureIds.includes(1);
  const hasFeature2 = purchasedFeatureIds.includes(2);
  const hasFeature3 = purchasedFeatureIds.includes(3);
  // const hasFeature4 = purchasedFeatureIds.includes(4);

  const allTabs = [
    { key: "modules", label: "Modules", features: [1, 2, 3] }, // all features
    { key: "invoicestatus", label: "Invoice Status", features: [3] },
    { key: "quotationstatus", label: "Quotation Status", features: [3] },
    { key: "leadstatus", label: "Lead Status", features: [1, 2] },
    { key: "projectstatus", label: "Project Status", features: [2] },
    { key: "taskstatus", label: "Task Status", features: [2] },
    { key: "taskpriority", label: "Task Priority", features: [2] },
    { key: "paymentmode", label: "Payment Mode", features: [2] },
    // { key: "attendance-status", label: "Attendance Status", features: [4] },
    // { key: "late", label: "Late Management", features: [4] },
  ];

  const tabs = allTabs.filter((tab) => {
    if (tab.features.includes(1) && hasFeature1) return true;
    if (tab.features.includes(2) && hasFeature2) return true;
    if (tab.features.includes(3) && hasFeature3) return true;
    // if (tab.features.includes(4) && hasFeature4) return true;
    return false;
  });

  const pathSegments = location.pathname.split("/");
  const lastSegment = pathSegments[pathSegments.length - 1];

  const activeKey =
    tabs.find((t) => t.key === lastSegment)?.key || tabs[0]?.key || "modules";

  const onChange = (key) => {
    navigate(`/app/settings/${key}`);
  };

  return (
    <>
      <Tabs
        activeKey={activeKey}
        onChange={onChange}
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

export default SettingsTab;