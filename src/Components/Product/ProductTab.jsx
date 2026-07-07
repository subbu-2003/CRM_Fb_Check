import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
const ProductManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();
   const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";

  const tabRoutes = [
    { key: "product", path: "", label: "Items" },
    { key: "stocks", path: "availablestocks", label: "Available Stocks" },
    { key: "brand", path: "brand", label: "Brand" },
    { key: "category", path: "category", label: "Category" },
    { key: "damagereturnstock", path: "damagereturnstock", label: "Damage Return Stock" },
    { key: "poraise",path:"poraiseform",label: "Po Raise Form" },
    { key: "polist",path:"polist",label: "Po List" },
    //  ...(isAdmin
    //   ? [{ key: "purchaseapproval", path: "purchaseapproval", label: "Purchase Approval" }]
    //   : []),
    { key: "supplier", path: "supplier", label: "Supplier List" },

  ];
  
  const currentPath = location.pathname.split("/")[3] || "";

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || "product";

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/product/${tab.path}`);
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
export default ProductManagement;