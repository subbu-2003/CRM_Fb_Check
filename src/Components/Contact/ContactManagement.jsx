import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const ContactManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const industryType = localStorage.getItem("industryType");
const isGoods = industryType?.toLowerCase() === "goods";

  const tabRoutes = [
     {
    key: "contacts",
    path: "",
    label: isGoods ? "Customer" : "Client",
  },
    // { key: "dashboard", path: "dashboard", label: "Dashboard" },
  ];

  const currentPath = location.pathname.split("/")[3] || "";

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || "contacts";

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) {
      navigate(`/app/contacts/${tab.path}`);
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

export default ContactManagement;