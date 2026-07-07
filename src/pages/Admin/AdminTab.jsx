import React, { useEffect, useMemo } from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation } from "react-router-dom";
import Dashboard from "./AdminDashboard";
import Billing from "./Billing";
import Navbar from "./AdminsNavbar";
import IndustryProfile from "./IndustryProfile";

const AdminTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const tenant = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("tenant"));
    } catch {
      return null;
    }
  }, []);

  const industryId = localStorage.getItem("industryId");

  // 🔐 ROUTE GUARD (SaaS-safe)
  useEffect(() => {
    // ❌ No tenant → logout (bypassed for now — uncomment when login API is ready)
    // if (!tenant?.tenantId) {
    //   navigate("/static/login", { replace: true });
    //   return;
    // }

    // ⚠️ No industryId → force industry profile first
    if (!industryId && location.pathname === "/static/admindashboard") {
      navigate("/static/industryprofile", { replace: true });
    }
  }, [tenant, industryId, location.pathname, navigate]);

  // 👉 Tabs
  const tabRoutes = [
    {
      key: "1",
      path: "admindashboard",
      label: "Dashboard",
      element: <Dashboard />,
    },
    {
      key: "2",
      path: "billing",
      label: "My Billing",
      element: <Billing />,
    },
    {
      key: "3",
      path: "industryprofile",
      label: "Industry Profile",
      element: <IndustryProfile />,
    },
  ];

  const currentPath = location.pathname.split("/").pop();
  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || tabRoutes[0].key;

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/static/${tab.path}`);
  };

  return (
    <>
      <Navbar />
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(to right, #0b1d3a, #11498d)",
          paddingTop: "90px",
          paddingLeft: "20px",
          paddingRight: "20px",
        }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          destroyInactiveTabPane
          items={tabRoutes.map(({ key, label, element }) => ({
            key,
            label: (
              <span style={{ color: "#fff", fontWeight: 500 }}>
                {label}
              </span>
            ),
            children: element,
          }))}
          style={{ color: "#fff" }}
        />
      </div>
    </>
  );
};

export default AdminTab;