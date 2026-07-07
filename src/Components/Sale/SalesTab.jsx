import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const SaleManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem("user"));
  // const industryType = user?.industryType;
  const industryType = localStorage.getItem("industryType");

  const proposalLabel =
    industryType?.toLowerCase() === "goods" ? "Quotation" : "Proposal";

  const tabRoutes = [
    { key: "proposal", path: "proposal", label: proposalLabel },
    { key: "proposal-history", path: "proposal-history", label: `${proposalLabel} History` },
    { key: "invoices", path: "sales-invoices", label: "Invoice" },
    { key: "sales-invoices-history", path: "sales-invoices-history", label: "Invoice History" },
    { key: "Invoice Payment", path: "invoicepayment", label: "Record Payment" },
    { key: "credit", path: "credit", label: "Customer Credit" },
    { key: "sales-purchase-order", path: "sales-purchase-order", label: "Purchase Order" },
    { key: "sales-purchase-order-history", path: "sales-purchase-order-history", label: "Purchase Order History" },
    { key: "sales-orders", path: "sales-orders", label: "Sales Order" },
    { key: "sales-orders-history", path: "sales-orders-history", label: "Sales Order History" },
  ];

  const currentPath = location.pathname.replace("/app/sales/", "");

  const activeTab =
    tabRoutes.find((t) => t.path === currentPath)?.key || tabRoutes[0].key;

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/sales/${tab.path}`);
  };

  return (
    <div>
      <Tabs
        activeKey={activeTab}
        onChange={handleTabChange}
        destroyInactiveTabPane
        className="custom-tabs"
        items={tabRoutes.map(({ key, label }) => ({
          key,
          // ✅ Remove inline white color — handle via CSS so dropdown inherits correctly
          label: <span>{label}</span>,
        }))}
      />
      <div>
        <Outlet />
      </div>
    </div>
  );
};

export default SaleManagement;