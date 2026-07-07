import React, { useState } from "react";
import { Menu } from "antd";
import { Link, useLocation } from "react-router-dom";
import {
  HiOutlineViewGrid,
  HiOutlineDocumentReport,
  HiOutlineUsers 
} from "react-icons/hi";
import {
  FaFileInvoice,
  FaUserCheck,
  FaIndustry,
  FaBoxOpen,
  FaHeadset,
  FaBuilding,
  FaClipboardList,
  FaProjectDiagram,
  FaClipboardCheck,
  FaCreditCard,
  FaBullhorn,
  FaFileInvoiceDollar,
  FaUser
} from "react-icons/fa";

import { IoSettings } from "react-icons/io5";

const AdminSidebar = ({ collapsed }) => {
  const location = useLocation();
  const [openKeys, setOpenKeys] = useState([]); // Control which menus are open

  // 🔹 Map routes → menu keys (UI only)
  const routeKeyMap = {
    "/dashboard": "dashboard",
    
    "/contacts": "sales-contacts",
    "/activities": "sales-activities",
    "/sales-order": "sales-order",
    "/invoices": "sales-invoices",
    "/products": "products",
    "/expenses": "expenses",
    "/support": "support-customer",
    "/projects": "projects-list",
    "/tasks": "projects-tasks",
    "/reports": "reports-view",
    "/company": "company",
    "/employees": "employees",
    "/industry": "industry",
    "/activity-log": "activity-log",
    "/Modules":"modules",
    "/brand":"brand",
    "/employee":"employee",
  };

  const selectedKey = routeKeyMap[location.pathname];

  // Handle submenu open/close - only allow one submenu open at a time
  const onOpenChange = (keys) => {
    const latestOpenKey = keys.find((key) => openKeys.indexOf(key) === -1);
    setOpenKeys(latestOpenKey ? [latestOpenKey] : []);
  };

  const items = [
    {
      key: "dashboard",
      icon: <HiOutlineViewGrid size={20} />,
      label: <Link to="dashboard">Dashboard</Link>,
    },
    {
      key: "industry",
      icon: <FaBuilding size={20} />,
      label: <Link to="industry">Industry</Link>,
    },
    {
      key: "industrySubscription",
      icon: <FaUser size={20} />,
      label: <Link to="industrySubscription">Industry Subscription</Link>,
    },
    {
      key: "SubscriptionPlan",
      icon: <FaUserCheck size={20} />,
      label: <Link to="subscriptionPlan">Subscription Plan</Link>,
    },
    {
      key: "IndustryBilling",
      icon: <FaFileInvoiceDollar size={20} />,
      label: <Link to="industryBilling">Industry Billing</Link>,
    },
    {
        key: "create-admin",                          // ✅ new item
        icon: <HiOutlineUsers  size={20} />,
        label: <Link to="create-admin">Create Admin</Link>,
    },
//     {
//   key: "sales",
//   icon: <FaFileInvoice size={20} />,
//   label: "Sales",
//   children: [
//     { key: "quotation", label: <Link to="sales/quotations">Quotations</Link> },
//      { key: "quotation-history", label: <Link to="sales/quotation-history">Quotation History</Link> },
//     { key: "sales-order", label: <Link to="sales/sales-orders">Sales Orders</Link> },
//         { key: "sales-order-history", label: <Link to="sales/sales-orders-history">Sales Orders History</Link> },
//      { key: "sales-invoices", label: <Link to="sales/sales-invoices">Invoices</Link> },
//       { key: "sales-invoices-history", label: <Link to="sales/sales-invoices-history">Invoices History</Link> },
//   ],
// }
// ,

//     {
//       key: "leads",
//       icon: <FaBullhorn size={20} />,
//       label: "leads",
//       children: [
//         { key: "leads-list", label: <Link to="leads">Leads</Link> },
//         { key: "lead-reminder", label: <Link to="leads/reminder">Lead Reminder</Link> },
//       ],
//     },
//     {
//       key: "contacts",
//       icon: <FaUser size={20} />,
//       label: <Link to="contacts">Contacts</Link>,
//     },

//      {
//       key: "employee",
//       icon: <HiOutlineUsers  size={20} />,
//       label: <Link to="employee">Employee</Link>,
//     },
    
//      {
//       key: "products",
//       icon: <FaBoxOpen size={20} />,
//       label: "Products",
//       children: [
//         { key: "product", label: <Link to="product">Product</Link> },
//         { key: "brand", label: <Link to="brand">Brand</Link> },
//         { key: "category", label: <Link to="category">Category</Link> },
//       ],
//     },

//     {
//       key: "projects",
//       icon: <FaProjectDiagram size={20} />,
//       label: <Link to="projects">Projects</Link>,
//     },
//     {
//       key: "tasks",
//       icon: <FaClipboardCheck size={20} />,
//       label: <Link to="tasks">Tasks</Link>,
//     },
//     {
//       key: "expenses",
//       icon: <FaCreditCard size={20} />,
//       label: <Link to="expenses">Expenses</Link>,
//     },

    // {
    //   key: "setting",
    //   icon: <IoSettings size={20} />,
    //   label: "Settings",
    //   children: [
    //     { key: "Modules", label: <Link to="modules">Modules</Link> },
    //   ],
    // },
  ];

  return (
    <aside
      style={{
        width: collapsed ? 90 : 240,
        transition: "width 0.3s ease",
          background:
          "linear-gradient(90deg, #0b1d3a 0%, #11498d 100%)",
        height: "100%",
        overflowY: "auto",
        flexShrink: 0,
      }}
    >
      <Menu
  mode="inline"
  inlineCollapsed={collapsed}
  selectedKeys={selectedKey ? [selectedKey] : []}
  openKeys={openKeys}
  onOpenChange={onOpenChange}
  items={items}
  className="custom-sidebar-menu"
  style={{
    background: "transparent",
  }}
/>

    </aside>
  );
};

export default AdminSidebar;