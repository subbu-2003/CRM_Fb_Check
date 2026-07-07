import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const AssetTab = () => {
  const navigate = useNavigate();
  const location = useLocation();


  const tabRoutes = [
     {
    key: "asset",
    path: "",
    label: "Assets",
  },
    // { key: "dashboard", path: "dashboard", label: "Dashboard" },
  ];

  const currentPath = location.pathname.split("/")[3] || "";

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || "asset";

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) {
      navigate(`/app/asset/${tab.path}`);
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

export default AssetTab;