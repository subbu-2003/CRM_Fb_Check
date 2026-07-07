// import React, { useState, useEffect } from "react";
// import { Menu, Tooltip } from "antd";
// import { Link, useLocation, useNavigate } from "react-router-dom";
// import {
//   HiOutlineViewGrid,
//   HiOutlineDocumentReport,
//   HiOutlineUsers,
// } from "react-icons/hi";
// import {
//   FaFileInvoice,
//   FaCalendarAlt,
//   FaBoxOpen,
//   FaProjectDiagram,
//   FaCreditCard,
//   FaWallet,
//   FaBullhorn,
//   FaUser,
//   FaHistory,
//   FaBox,
//   FaLock,
//   FaFingerprint,
//   FaCalendarCheck,
//   FaClipboardList,
//   FaCog,
//   FaExchangeAlt,
// } from "react-icons/fa";
// import { IoSettings } from "react-icons/io5";

// const Sidebar = ({ collapsed }) => {
//   const location = useLocation();
//   const navigate = useNavigate();
//   const [openKeys, setOpenKeys] = useState([]);
//   const [screenAccess, setScreenAccess] = useState([]);
//   const [accessibleScreenNames, setAccessibleScreenNames] = useState([]);
//   const [crmFullScreens, setCrmFullScreens] = useState([]);

//   const industryType = localStorage.getItem("industryType");

//   const isGoods = industryType?.toLowerCase() === "goods";
//   const proposalLabel = isGoods ? "Quotation" : "Proposal";
//   const proposalHistoryLabel = isGoods
//     ? "Quotation History"
//     : "Proposal History";
//   const roleName = localStorage.getItem("roleName") || "";
//   const isAdmin = roleName.toLowerCase() === "admin";

//   const isStaff = roleName.trim().toLowerCase() === "staff";

//   // Feature IDs the industry has purchased
//   const featureIdsRaw = localStorage.getItem("featureIds") || "";
//   const purchasedFeatureIds = featureIdsRaw
//     ? featureIdsRaw.split(",").map(Number).filter(Boolean)
//     : [];
//   // Lead-only mode: only featureId === 1
//   const isLeadOnly =
//     purchasedFeatureIds.length === 1 && purchasedFeatureIds[0] === 1;

//   const industryId = Number(localStorage.getItem("industryId") || 0);

//   const isHrmsEnabled = purchasedFeatureIds.includes(4);

//   const hrmsAllowedForNonAdmin = [
//     "/app/dashboard/hrmsdashboard",
//     "/app/payroll/process-payroll",
//     "/app/shift",
//     "/app/shift/assign-shift",

//     "/app/attendance/attendance",
//     "/app/attendance/calendar",

//     "/app/request/leave-request",
//     "/app/request/attendance-request",

//     "/app/punch-control",
//   ];

//   const filterHrmsForNonAdmin = (menu) => {
//     if (isAdmin) return menu;
//     return menu
//       .map((item) => {
//         if (!item) return null;
//         if (item.children) {
//           const filteredChildren = item.children.filter((child) =>
//             hrmsAllowedForNonAdmin.includes(child.key),
//           );
//           return filteredChildren.length > 0
//             ? { ...item, children: filteredChildren }
//             : null;
//         }
//         return hrmsAllowedForNonAdmin.includes(item.key) ? item : null;
//       })
//       .filter(Boolean);
//   };

//   useEffect(() => {
//     const access = JSON.parse(localStorage.getItem("screenAccesses")) || [];
//     setScreenAccess(access);
//     const names =
//       JSON.parse(localStorage.getItem("accessibleScreenNames")) || [];
//     setAccessibleScreenNames(names);
//     const crmFull = JSON.parse(localStorage.getItem("crmFullScreens")) || [];
//     setCrmFullScreens(crmFull);
//   }, []);

//   useEffect(() => {
//     const handleScreenUpdate = () => {
//       const updated = JSON.parse(
//         localStorage.getItem("screenAccesses") || "[]",
//       );
//       setScreenAccess(updated);
//       const names = JSON.parse(
//         localStorage.getItem("accessibleScreenNames") || "[]",
//       );
//       setAccessibleScreenNames(names);
//       const crmFull = JSON.parse(
//         localStorage.getItem("crmFullScreens") || "[]",
//       );
//       setCrmFullScreens(crmFull);
//     };
//     window.addEventListener("screenAccessUpdated", handleScreenUpdate);
//     return () =>
//       window.removeEventListener("screenAccessUpdated", handleScreenUpdate);
//   }, []);

//   const selectedKey = location.pathname;

//   useEffect(() => {
//     const segments = location.pathname.split("/");

//     if (segments[2]) {
//       const initialOpenKeys = [`/app/${segments[2]}`];

//       if (
//         [
//           "attendance",
//           "payroll",
//           "shift",
//           "leave",
//           "request",
//           "approval",
//         ].includes(segments[2])
//       ) {
//         initialOpenKeys.unshift("/app/hrms");
//       }

//       setOpenKeys(initialOpenKeys);
//     }
//   }, []);

//   const onOpenChange = (keys) => {
//     setOpenKeys(keys);
//   };

//   // Check if screen is in the user's screenAccesses from login API
//   const canAccess = (screenName) => {
//     return screenAccess.some((screen) => screen.screenName === screenName);
//   };

//   // Check if screen is accessible via purchased feature
//   const isFeatureAccessible = (screenName) => {
//     if (accessibleScreenNames.length === 0) return true;
//     return accessibleScreenNames.includes(screenName);
//   };

//   // Determine if a screen should appear in sidebar
//   // Lead-only: show all CRM screens (locked or unlocked)
//   // CRM+ purchased: show screens that are in screenAccesses
//   const shouldShowScreen = (screenName) => {
//     if (isLeadOnly) {
//       return (
//         screenAccess.some((s) => s.screenName === screenName) ||
//         crmFullScreens.some((s) => s.screenName === screenName)
//       );
//     }
//     return canAccess(screenName);
//   };

//   // Build a link that is locked if feature not accessible
//   const lockedLink = (label, to, screenName) => {
//     const accessible = !isLeadOnly || isFeatureAccessible(screenName);
//     if (!accessible) {
//       return (
//         <Tooltip
//           title="Upgrade your plan to access this feature"
//           placement="right"
//         >
//           <span
//             style={{
//               opacity: 0.45,
//               cursor: "not-allowed",
//               display: "flex",
//               alignItems: "center",
//               gap: 6,
//             }}
//             onClick={(e) => {
//               e.stopPropagation();
//               navigate("/upgrade");
//             }}
//           >
//             <FaLock size={11} />
//             {label}
//           </span>
//         </Tooltip>
//       );
//     }
//     return <Link to={to}>{label}</Link>;
//   };

//   const items = [
//     shouldShowScreen("Dashboard") && {
//       key: "/app/dashboard",
//       icon: <HiOutlineViewGrid size={20} />,
//       label: "Dashboard",
//       children: [
//         {
//           key: "/app/dashboard",
//           label: lockedLink("Dashboard", "/app/dashboard", "Dashboard"),
//         },

//         ...(isHrmsEnabled
//           ? [
//               {
//                 key: "/app/dashboard/hrmsdashboard",
//                 label: lockedLink(
//                   "HRMS Dashboard",
//                   "/app/dashboard/hrmsdashboard",
//                   "Dashboard",
//                 ),
//               },
//             ]
//           : []),
//       ],
//     },

//     shouldShowScreen("Leads") && {
//       key: "/app/leads",
//       icon: <FaBullhorn size={20} />,
//       label: "Leads",
//       children: [
//         {
//           key: "/app/leads",
//           label: lockedLink("Lead Dasboard", "/app/leads", "Leads"),
//         },
//         {
//           key: "/app/leads/list",
//           label: lockedLink("Leads", "/app/leads/list", "Leads"),
//         },
//         {
//           key: "/app/leads/reminder",
//           label: lockedLink("Lead Reminder", "/app/leads/reminder", "Leads"),
//         },
//       ],
//     },

//     shouldShowScreen("Contacts") && {
//       key: "/app/contacts",
//       icon: <FaUser size={20} />,
//       label: lockedLink(
//         isGoods ? "Customer" : "Client",
//         "/app/contacts",
//         "Contacts",
//       ),
//     },

//     shouldShowScreen("Products") && {
//       key: "/app/product",
//       icon: <FaBoxOpen size={20} />,
//       label: "Items",
//       children: [
//         {
//           key: "/app/product",
//           label: lockedLink("Items", "/app/product", "Products"),
//         },
//         {
//           key: "/app/product/availablestocks",
//           label: lockedLink(
//             "Available Stocks",
//             "/app/product/availablestocks",
//             "Products",
//           ),
//         },
//         {
//           key: "/app/product/brand",
//           label: lockedLink("Brand", "/app/product/brand", "Products"),
//         },
//         {
//           key: "/app/product/category",
//           label: lockedLink("Category", "/app/product/category", "Products"),
//         },
//         {
//           key: "/app/product/damagereturnstock",
//           label: lockedLink(
//             "Damage/Return",
//             "/app/product/damagereturnstock",
//             "Products",
//           ),
//         },
//         {
//           key: "/app/product/poraiseform",
//           label: lockedLink(
//             "Po Raise Form",
//             "/app/product/poraiseform",
//             "Products",
//           ),
//         },
//         {
//           key: "/app/product/polist",
//           label: lockedLink("Po List", "/app/product/polist", "Products"),
//         },
//         {
//           key: "/app/product/supplier",
//           label: lockedLink(
//             "Supplier List",
//             "/app/product/supplier",
//             "Products",
//           ),
//         },
//       ],
//     },

//     shouldShowScreen("Sales") && {
//       key: "/app/sales",
//       icon: <FaFileInvoice size={20} />,
//       label: "Sales",
//       children: [
//         {
//           key: "/app/sales/proposal",
//           label: lockedLink(proposalLabel, "/app/sales/proposal", "Sales"),
//         },
//         {
//           key: "/app/sales/proposal-history",
//           label: lockedLink(
//             proposalHistoryLabel,
//             "/app/sales/proposal-history",
//             "Sales",
//           ),
//         },
//         {
//           key: "/app/sales/sales-invoices",
//           label: lockedLink("Invoice", "/app/sales/sales-invoices", "Sales"),
//         },
//         {
//           key: "/app/sales/sales-invoices-history",
//           label: lockedLink(
//             "Invoice History",
//             "/app/sales/sales-invoices-history",
//             "Sales",
//           ),
//         },
//         {
//           key: "/app/sales/invoicepayment",
//           label: lockedLink(
//             "Record Payment",
//             "/app/sales/invoicepayment",
//             "Sales",
//           ),
//         },
//         {
//           key: "/app/sales/credit",
//           label: lockedLink("Customer Credit", "/app/sales/credit", "Sales"),
//         },
//         {
//           key: "/app/sales/sales-purchase-order",
//           label: lockedLink(
//             "Purchase Order",
//             "/app/sales/sales-purchase-order",
//             "Sales",
//           ),
//         },
//         {
//           key: "/app/sales/sales-purchase-order-history",
//           label: lockedLink(
//             "Purchase Order History",
//             "/app/sales/sales-purchase-order-history",
//             "Sales",
//           ),
//         },
//         {
//           key: "/app/sales/sales-orders",
//           label: lockedLink("Sales Order", "/app/sales/sales-orders", "Sales"),
//         },
//         {
//           key: "/app/sales/sales-orders-history",
//           label: lockedLink(
//             "Sales Order History",
//             "/app/sales/sales-orders-history",
//             "Sales",
//           ),
//         },
//       ],
//     },

//     shouldShowScreen("Employee") && {
//       key: "/app/employee",
//       icon: <HiOutlineUsers size={20} />,
//       label: "Employee",
//       children: [
//         {
//           key: "/app/employee",
//           label: lockedLink("Employee Dashboard", "/app/employee", "Employee"),
//         },
//         ...(isAdmin
//           ? [
//               {
//                 key: "/app/employee/list",
//                 label: lockedLink("Employee", "/app/employee/list", "Employee"),
//               },
//             ]
//           : []),
//         ...(isHrmsEnabled && isAdmin
//           ? [
//               {
//                 key: "/app/employee/department",
//                 label: lockedLink(
//                   "Departments",
//                   "/app/employee/department",
//                   "Employee",
//                 ),
//               },
//               {
//                 key: "/app/employee/designation",
//                 label: lockedLink(
//                   "Designations",
//                   "/app/employee/designation",
//                   "Employee",
//                 ),
//               },
//               {
//                 key: "/app/employee/attendance-permission",
//                 label: lockedLink(
//                   "Attendance Permission",
//                   "/app/employee/attendance-permission",
//                   "Employee",
//                 ),
//               },
//               {
//                 key: "/app/employee/employee-salary",
//                 label: lockedLink(
//                   "Employee Salary",
//                   "/app/employee/employee-salary",
//                   "Employee",
//                 ),
//               },
//             ]
//           : []),
//         {
//           key: "/app/employee/incentive",
//           label: lockedLink(
//             "Employee Incentive",
//             "/app/employee/incentive",
//             "Employee",
//           ),
//         },
//         ...(isAdmin
//           ? [
//               {
//                 key: "/app/employee/allincentive",
//                 label: lockedLink(
//                   "All Employee Incentive",
//                   "/app/employee/allincentive",
//                   "Employee",
//                 ),
//               },
//             ]
//           : []),
//       ],
//     },

//     isHrmsEnabled &&
//       canAccess("Shift") && {
//         key: "/app/manage-shift",
//         icon: <FaExchangeAlt size={20} />,
//         label: "Manage Shift",
//         children: [
//           {
//             key: "/app/shift",
//             label: lockedLink("Shifts", "/app/shift", "Shift"),
//           },
//           {
//             key: "/app/shift/assign-shift",
//             label: lockedLink(
//               "Assign Shift",
//               "/app/shift/assign-shift",
//               "Shift",
//             ),
//           },
//           {
//             key: "/app/shift/shift-assignment",
//             label: lockedLink(
//               "Shift Assignment",
//               "/app/shift/shift-assignment",
//               "Shift",
//             ),
//           },
//         ],
//       },

//     isHrmsEnabled &&
//     canAccess("Leave") && {
//       key: "/app/leave",
//       icon: <FaCalendarAlt size={20} />,
//       label: "Leaves & Holidays",
//       children: isStaff
//         ? [
//           {
//             key: "/app/leave/balance",
//             label: lockedLink("Leave Balance", "/app/leave/balance", "Leave"),
//           },
//         ]
//         : [
//           {
//             key: "/app/leave/create",
//             label: lockedLink("Leave Create", "/app/leave/create", "Leave"),
//           },
//           {
//             key: "/app/leave/assign",
//             label: lockedLink("Leave Assign", "/app/leave/assign", "Leave"),
//           },
//           {
//             key: "/app/leave/balance",
//             label: lockedLink("Leave Balance", "/app/leave/balance", "Leave"),
//           },
//           {
//             key: "/app/leave/holiday-create",
//             label: lockedLink("Holiday Create", "/app/leave/holiday-create", "Leave"),
//           },
//           {
//             key: "/app/leave/holiday-assign",
//             label: lockedLink("Holiday Assign", "/app/leave/holiday-assign", "Leave"),
//           },
//         ],
//     },

//     isHrmsEnabled &&
//       canAccess("Approval Request") && {
//         key: "/app/approve-request",
//         icon: <HiOutlineDocumentReport size={20} />,
//         label: "Approval Requests",
//         children: [
//           {
//             key: "/app/approve-request",
//             label: lockedLink(
//               "Approval Requests",
//               "/app/approve-request",
//               "Approval Request",
//             ),
//           },
//         ],
//       },

//     isHrmsEnabled &&
//       canAccess("Payroll") && {
//         key: "/app/payroll",
//         icon: <FaWallet size={20} />,
//         label: "Payroll",
//         children: [
//           {
//             key: "/app/payroll/attendance-adjustment",
//             label: lockedLink(
//               "Bulk Attendance Adjustments",
//               "/app/payroll/attendance-adjustment",
//               "Attendance",
//             ),
//           },
//           {
//             key: "/app/payroll/payroll-group",
//             label: lockedLink(
//               "Payroll Group",
//               "/app/payroll/payroll-group",
//               "Payroll",
//             ),
//           },
//           {
//             key: "/app/payroll/assign-payroll-group",
//             label: lockedLink(
//               "Assign Payroll Group",
//               "/app/payroll/assign-payroll-group",
//               "Payroll",
//             ),
//           },
//           {
//             key: "/app/payroll/process-payroll",
//             label: lockedLink(
//               "Process Payroll",
//               "/app/payroll/process-payroll",
//               "Payroll",
//             ),
//           },
//           {
//             key: "/app/payroll/payroll-details",
//             label: lockedLink(
//               "Finalized Payroll Details",
//               "/app/payroll/finalized-payroll-details",
//               "Payroll",
//             ),
//           },
//         ],
//       },

//     isHrmsEnabled &&
//       canAccess("Attendance") && {
//         key: "/app/attendance",
//         icon: <FaCalendarCheck size={20} />,
//         label: "Attendance",
//         children: [
//           {
//             key: "/app/attendance/attendance",
//             label: lockedLink(
//               "Attendance",
//               "/app/attendance/attendance",
//               "Attendance",
//             ),
//           },
//           {
//             key: "/app/attendance/calendar",
//             label: lockedLink(
//               "Calendar",
//               "/app/attendance/calendar",
//               "Attendance",
//             ),
//           },
//         ],
//       },

//     isHrmsEnabled &&
//       canAccess("Request") && {
//         key: "/app/request",
//         icon: <FaClipboardList size={20} />,
//         label: "Request",
//         children: [
//           {
//             key: "/app/request/leave-request",
//             label: lockedLink(
//               "Leave Request",
//               "/app/request/leave-request",
//               "Request",
//             ),
//           },
//           {
//             key: "/app/request/attendance-request",
//             label: lockedLink(
//               "Attendance Request",
//               "/app/request/attendance-request",
//               "Request",
//             ),
//           },
//         ],
//       },

//     (industryId === 30 || !isGoods) &&
//       shouldShowScreen("Projects") && {
//         key: "/app/projects",
//         icon: <FaProjectDiagram size={20} />,
//         label: "Project",
//         children: [
//           {
//             key: "/app/projects",
//             label: lockedLink("Project Dashboard", "/app/projects", "Projects"),
//           },
//           {
//             key: "/app/projects/projects",
//             label: lockedLink("Projects", "/app/projects/projects", "Projects"),
//           },
//           {
//             key: "/app/projects/projecttasks",
//             label: lockedLink(
//               "Tasks",
//               "/app/projects/projecttasks",
//               "Projects",
//             ),
//           },
//           ...(isAdmin
//             ? [
//                 {
//                   key: "/app/projects/mytasks",
//                   label: lockedLink(
//                     "My Tasks",
//                     "/app/projects/mytasks",
//                     "Projects",
//                   ),
//                 },
//               ]
//             : []),
//         ],
//       },

//     shouldShowScreen("Expenses") && {
//       key: "/app/expenses",
//       icon: <FaCreditCard size={20} />,
//       label: lockedLink("Expense", "/app/expenses", "Expenses"),
//     },

//     shouldShowScreen("Asset") && {
//       key: "/app/asset",
//       icon: <FaBox size={20} />,
//       label: lockedLink("Assets", "/app/asset", "Asset"),
//     },

//     shouldShowScreen("Activity Log") && {
//       key: "/app/activitylog",
//       icon: <FaHistory size={20} />,
//       label: lockedLink("Activity Log", "/app/activitylog", "Activity Log"),
//     },

//     shouldShowScreen("Settings") && {
//       key: "/app/settings",
//       icon: <IoSettings size={20} />,
//       label: "Settings",
//       children: [
//         {
//           key: "/app/settings/modules",
//           label: lockedLink("Modules", "/app/settings/modules", "Settings"),
//         },

//         {
//           key: "/app/settings/paystatus",
//           label: lockedLink(
//             "Payment Status",
//             "/app/settings/paystatus",
//             "Settings",
//           ),
//         },
//         {
//           key: "/app/settings/invoicestatus",
//           label: lockedLink(
//             "Invoice Status",
//             "/app/settings/invoicestatus",
//             "Settings",
//           ),
//         },
//         {
//           key: "/app/settings/quotationstatus",
//           label: lockedLink(
//             "Quotation Status",
//             "/app/settings/quotationstatus",
//             "Settings",
//           ),
//         },
//         {
//           key: "/app/settings/leadstatus",
//           label: lockedLink(
//             "Lead Status",
//             "/app/settings/leadstatus",
//             "Settings",
//           ),
//         },
//         {
//           key: "/app/settings/projectstatus",
//           label: lockedLink(
//             "Project Status",
//             "/app/settings/projectstatus",
//             "Settings",
//           ),
//         },
//         {
//           key: "/app/settings/taskstatus",
//           label: lockedLink(
//             "Task Status",
//             "/app/settings/taskstatus",
//             "Settings",
//           ),
//         },
//         {
//           key: "/app/settings/taskpriority",
//           label: lockedLink(
//             "Task Priority",
//             "/app/settings/taskpriority",
//             "Settings",
//           ),
//         },
//         {
//           key: "/app/settings/paymentmode",
//           label: lockedLink(
//             "Payment Mode",
//             "/app/settings/paymentmode",
//             "Settings",
//           ),
//         },
//         ...(isHrmsEnabled && isAdmin
//           ? [
//               {
//                 key: "/app/settings/attendance-status",
//                 label: lockedLink(
//                   "Attendance Status",
//                   "/app/settings/attendance-status",
//                   "Settings",
//                 ),
//               },
//               {
//                 key: "/app/settings/late",
//                 label: lockedLink(
//                   "Late Management",
//                   "/app/settings/late",
//                   "Settings",
//                 ),
//               },
//             ]
//           : []),
//         {
//           key: "/app/industry-management",
//           label: lockedLink(
//             "Industry Management",
//             "/app/industry-management",
//             "Settings",
//           ),
//         },
//       ],
//     },

//     shouldShowScreen("Reports") &&
//       (isAdmin || canAccess("HRMS Reports")) && {
//         key: "/app/reports",
//         icon: <HiOutlineDocumentReport size={20} />,
//         label: lockedLink("Reports", "/app/reports", "Reports"),
//       },
//   ].filter(Boolean);

//   return (
//     <aside
//       style={{
//         width: collapsed ? 90 : 230,
//         transition: "width 0.3s ease",
//         background: "var(--sidebar-bg)",
//         overflowY: "auto",
//       }}
//     >
//       <Menu
//         mode="inline"
//         inlineCollapsed={collapsed}
//         selectedKeys={[selectedKey]}
//         openKeys={openKeys}
//         onOpenChange={onOpenChange}
//         items={items}
//         className="custom-sidebar-menu"
//         style={{ background: "transparent" }}
//       />
//     </aside>
//   );
// };

// export default Sidebar;

import React, { useState, useEffect } from "react";
import { Menu, Tooltip } from "antd";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  HiOutlineViewGrid,
  HiOutlineDocumentReport,
  HiOutlineUsers,
} from "react-icons/hi";
import {
  FaFileInvoice,
  FaCalendarAlt,
  FaBoxOpen,
  FaProjectDiagram,
  FaCreditCard,
  FaWallet,
  FaBullhorn,
  FaUser,
  FaHistory,
  FaBox,
  FaLock,
  FaCalendarCheck,
  FaClipboardList,
  FaExchangeAlt,
  FaComment,
} from "react-icons/fa";
import { IoSettings } from "react-icons/io5";
import { ClockCircleOutlined } from "@ant-design/icons";
import instance from "../Axios";

const useFeatureStatus = () => {
  const [allFeatureIds, setAllFeatureIds] = useState(new Set());
  const [expiredFeatureIds, setExpiredFeatureIds] = useState(new Set());

  useEffect(() => {
    const industryId = Number(localStorage.getItem("industryId") || 0);
    if (!industryId) return;

    const load = async () => {
      try {
        const res = await instance.get(
          `/IndustrySubscription/feature-status/${industryId}`,
        );
        const features = res.data.features ?? res.data.Features ?? [];

        setAllFeatureIds(
          new Set(features.map((f) => Number(f.featureId ?? f.FeatureId))),
        );
        setExpiredFeatureIds(
          new Set(
            features
              .filter((f) => f.isExpired ?? f.IsExpired ?? false)
              .map((f) => Number(f.featureId ?? f.FeatureId)),
          ),
        );
      } catch {
        // fail silently
      }
    };

    load();
    window.addEventListener("authChange", load);
    return () => window.removeEventListener("authChange", load);
  }, []);

  return { allFeatureIds, expiredFeatureIds };
};

const Sidebar = ({ collapsed }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [openKeys, setOpenKeys] = useState([]);
  const [screenAccess, setScreenAccess] = useState([]);
  const [accessibleScreenNames, setAccessibleScreenNames] = useState([]);
  const [crmFullScreens, setCrmFullScreens] = useState([]);

  const industryType = localStorage.getItem("industryType");
  const isGoods = industryType?.toLowerCase() === "goods";
  const proposalLabel = isGoods ? "Quotation" : "Proposal";
  const proposalHistoryLabel = isGoods
    ? "Quotation History"
    : "Proposal History";
  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";
  const isStaff = roleName.trim().toLowerCase() === "staff"; //add

  const featureIdsRaw = localStorage.getItem("featureIds") || "";
  const purchasedFeatureIds = featureIdsRaw
    ? featureIdsRaw.split(",").map(Number).filter(Boolean)
    : [];
  const isLeadOnly =
    purchasedFeatureIds.length === 1 && purchasedFeatureIds[0] === 1;

  const industryId = Number(localStorage.getItem("industryId") || 0);
  const isHrmsEnabled = purchasedFeatureIds.includes(4);

  const hasFeature1 = purchasedFeatureIds.includes(1);
  const hasFeature2 = purchasedFeatureIds.includes(2);
  const hasFeature3 = purchasedFeatureIds.includes(3);

  // ── Expired-feature block hook ────────────────────────────────────────────
  // Returns a Set of featureIds whose subscription has expired.
  const useExpiredFeatures = () => {
    const [expiredIds, setExpiredIds] = useState(new Set());

    useEffect(() => {
      const industryId = Number(localStorage.getItem("industryId") || 0);
      if (!industryId) return;

      const fetch = async () => {
        try {
          const res = await instance.get(
            `/IndustrySubscription/feature-status/${industryId}`,
          );
          const expired = new Set(
            (res.data.features ?? [])
              .filter((f) => f.isExpired)
              .map((f) => f.featureId),
          );
          setExpiredIds(expired);
        } catch {
          // fail silently — don't block the sidebar
        }
      };

      fetch();
      window.addEventListener("authChange", fetch);
      return () => window.removeEventListener("authChange", fetch);
    }, []);

    return expiredIds;
  };

  // HRMS screen names that exist in your API
  const HRMS_SCREEN_NAMES = [
    "Shift",
    "Leave",
    "Approval Request",
    "Payroll",
    "Attendance",
    "Request",
  ];

  // True if ANY hrms screen is present in screenAccess
  // This is the fallback in case featureIds doesn't include 4
  const hasAnyHrmsScreen = screenAccess.some((s) =>
    HRMS_SCREEN_NAMES.includes(s.screenName),
  );

  // Show HRMS section if either featureId=4 purchased OR any hrms screen was granted
  const showHrms = isHrmsEnabled || hasAnyHrmsScreen;

  const hrmsAllowedForNonAdmin = [
    "/app/dashboard/hrmsdashboard",
    "/app/payroll/process-payroll",
    "/app/shift",
    "/app/shift/assign-shift",
    "/app/attendance/attendance",
    "/app/attendance/calendar",
    "/app/request/leave-request",
    "/app/request/attendance-request",
    "/app/punch-control",
    "/app/leave/balance", // 👈 add this
  ];

  const { allFeatureIds, expiredFeatureIds } = useFeatureStatus();

  // Feature-to-screenName mapping (mirrors what the backend uses)
  // Adjust featureId numbers to match your Feature table.
  const FEATURE_SCREEN_MAP = {
    1: ["Leads", "Employee", "Settings", "Modules", "Reports"],
    2: [
      "Dashboard",
      "Leads",
      "Contacts",
      "Products",
      "Expenses",
      "Projects",
      "Modules",
      "Employee",
      "Settings",
      "Task",
      "Reports",
      "Activity Log",
      "Asset",
    ],
    3: ["Products", "Modules", "Sales"],
    4: [
      "Activity Log",
      "Shift",
      "Leave",
      "Approval Request",
      "Payroll",
      "Punch Control",
      "Employee",
      "Request",
      "Attendance",
      "Settings",
      "Reports",
      "Modules",
    ],
  };

  // Returns true if ALL features that gate this screenName are expired.
  const isScreenExpired = (screenName) => {
    const gatingFeatures = Object.entries(FEATURE_SCREEN_MAP)
      .filter(([, screens]) => screens.includes(screenName))
      .map(([id]) => Number(id))
      .filter((id) => allFeatureIds.has(id));

    if (gatingFeatures.length === 0) return false;
    return gatingFeatures.every((id) => expiredFeatureIds.has(id));
  };

  const filterHrmsForNonAdmin = (menu) => {
    if (isAdmin) return menu;
    return menu
      .map((item) => {
        if (!item) return null;
        if (item.children) {
          const filteredChildren = item.children.filter((child) =>
            hrmsAllowedForNonAdmin.includes(child.key),
          );
          return filteredChildren.length > 0
            ? { ...item, children: filteredChildren }
            : null;
        }
        return hrmsAllowedForNonAdmin.includes(item.key) ? item : null;
      })
      .filter(Boolean);
  };

  useEffect(() => {
    const access = JSON.parse(localStorage.getItem("screenAccesses")) || [];
    setScreenAccess(access);
    const names =
      JSON.parse(localStorage.getItem("accessibleScreenNames")) || [];
    setAccessibleScreenNames(names);
    const crmFull = JSON.parse(localStorage.getItem("crmFullScreens")) || [];
    setCrmFullScreens(crmFull);
  }, []);

  useEffect(() => {
    const handleScreenUpdate = () => {
      const updated = JSON.parse(
        localStorage.getItem("screenAccesses") || "[]",
      );
      setScreenAccess(updated);
      const names = JSON.parse(
        localStorage.getItem("accessibleScreenNames") || "[]",
      );
      setAccessibleScreenNames(names);
      const crmFull = JSON.parse(
        localStorage.getItem("crmFullScreens") || "[]",
      );
      setCrmFullScreens(crmFull);
    };
    window.addEventListener("screenAccessUpdated", handleScreenUpdate);
    return () =>
      window.removeEventListener("screenAccessUpdated", handleScreenUpdate);
  }, []);

  const selectedKey = location.pathname;

  useEffect(() => {
    const segments = location.pathname.split("/");
    if (segments[2]) {
      const initialOpenKeys = [`/app/${segments[2]}`];
      if (
        [
          "attendance",
          "payroll",
          "shift",
          "leave",
          "request",
          "approval",
        ].includes(segments[2])
      ) {
        initialOpenKeys.unshift("/app/hrms");
      }
      setOpenKeys(initialOpenKeys);
    }
  }, []);

  const onOpenChange = (keys) => setOpenKeys(keys);

  const canAccess = (screenName) =>
    screenAccess.some((screen) => screen.screenName === screenName);

  const isFeatureAccessible = (screenName) => {
    if (accessibleScreenNames.length === 0) return true;
    return accessibleScreenNames.includes(screenName);
  };

  const shouldShowScreen = (screenName) => {
    if (isLeadOnly) {
      return (
        screenAccess.some((s) => s.screenName === screenName) ||
        crmFullScreens.some((s) => s.screenName === screenName)
      );
    }
    return canAccess(screenName);
  };

  // For HRMS screens: show if screenAccess contains it
  // (works even if "Attendance"/"Request" are missing — they just won't show)
  const shouldShowHrmsScreen = (screenName) => {
    return screenAccess.some((s) => s.screenName === screenName);
  };

  const lockedLink = (label, to, screenName) => {
    const accessible = !isLeadOnly || isFeatureAccessible(screenName);
    if (!accessible) {
      return (
        <Tooltip
          title="Upgrade your plan to access this feature"
          placement="right"
        >
          <span
            style={{
              opacity: 0.45,
              cursor: "not-allowed",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
            onClick={(e) => {
              e.stopPropagation();
              navigate("/upgrade");
            }}
          >
            <FaLock size={11} />
            {label}
          </span>
        </Tooltip>
      );
    }
    return <Link to={to}>{label}</Link>;
  };

  // Renders a "renew to unlock" item for screens whose feature has expired.
  const expiredLink = (label, screenName) => (
    <Tooltip
      title={`Your ${screenName} subscription has expired. Click to renew.`}
      placement="right"
    >
      <span
        style={{
          opacity: 0.5,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 6,
          color: "#cf1322",
        }}
        onClick={(e) => {
          e.stopPropagation();
          navigate("/pricing", {
            state: { renewExpiredFeatures: true }, // ← signal for pricing page
          });
        }}
      >
        <ClockCircleOutlined style={{ fontSize: 11 }} />
        {label}
      </span>
    </Tooltip>
  );

  // Combined link: checks upgrade lock first, then expiry lock.
  const featureLink = (label, to, screenName) => {
    if (isScreenExpired(screenName)) return expiredLink(label, screenName);
    return lockedLink(label, to, screenName);
  };

  const groupLabel = (text, screenName) => {
  const accessible = !isLeadOnly || isFeatureAccessible(screenName);
  if (!accessible) {
    return (
      <span style={{ opacity: 0.45, display: "flex", alignItems: "center", gap: 6 }}>
        <FaLock size={11} />
        {text}
      </span>
    );
  }
  if (isScreenExpired(screenName)) {
    return (
      <span style={{ opacity: 0.5, color: "#cf1322", display: "flex", alignItems: "center", gap: 6 }}>
        <ClockCircleOutlined style={{ fontSize: 11 }} />
        {text}
      </span>
    );
  }
  return text;
};

  // ─── HRMS items — built separately, inserted after Employee ─────────────────
  // NOTE: "Attendance" and "Request" are NOT in your current API screen list.
  // They will be hidden until your backend adds those screenNames.
  // All other HRMS screens (Shift, Leave, Approval Request, Payroll) WILL show
  // because they exist in the API response.
  const hrmsItems = showHrms
    ? filterHrmsForNonAdmin(
        [
          shouldShowHrmsScreen("Shift") && {
            key: "manage-shift",
            icon: <FaExchangeAlt size={20} />,
            label: groupLabel("Manage Shift", "Shift"),
            children: [
              {
                key: "/app/shift",
                label: featureLink("Shifts", "/app/shift", "Shift"),
              },
              {
                key: "/app/shift/assign-shift",
                label: featureLink(
                  "Assign Shift",
                  "/app/shift/assign-shift",
                  "Shift",
                ),
              },
              {
                key: "/app/shift/shift-assignment",
                label: featureLink(
                  "Shift Assignment",
                  "/app/shift/shift-assignment",
                  "Shift",
                ),
              },
            ],
          },

          shouldShowHrmsScreen("Leave") && {
            key: "leave",
            icon: <FaCalendarAlt size={20} />,
            label: groupLabel("Leaves & Holidays", "Leave"),
            children: isStaff
              ? [
                  {
                    key: "/app/leave/balance",
                    label: featureLink(
                      "Leave Balance",
                      "/app/leave/balance",
                      "Leave",
                    ),
                  },
                ]
              : [
                  {
                    key: "/app/leave/create",
                    label: featureLink(
                      "Leave Create",
                      "/app/leave/create",
                      "Leave",
                    ),
                  },
                  {
                    key: "/app/leave/assign",
                    label: featureLink(
                      "Leave Assign",
                      "/app/leave/assign",
                      "Leave",
                    ),
                  },
                  {
                    key: "/app/leave/balance",
                    label: featureLink(
                      "Leave Balance",
                      "/app/leave/balance",
                      "Leave",
                    ),
                  },
                  {
                    key: "/app/leave/holiday-create",
                    label: featureLink(
                      "Holiday Create",
                      "/app/leave/holiday-create",
                      "Leave",
                    ),
                  },
                  {
                    key: "/app/leave/holiday-assign",
                    label: featureLink(
                      "Holiday Assign",
                      "/app/leave/holiday-assign",
                      "Leave",
                    ),
                  },
                ],
          },

          shouldShowHrmsScreen("Approval Request") && {
            key: "approve-request",
            icon: <HiOutlineDocumentReport size={20} />,
            label: groupLabel("Approval Requests", "Approval Request"),
            children: [
              {
                key: "/app/approve-request",
                label: featureLink(
                  "Approval Requests",
                  "/app/approve-request",
                  "Approval Request",
                ),
              },
            ],
          },

          shouldShowHrmsScreen("Payroll") && {
            key: "payroll",
            icon: <FaWallet size={20} />,
            label: groupLabel("Payroll", "Payroll"),

            children: [
              {
                key: "/app/payroll/attendance-adjustment",
                label: featureLink(
                  "Bulk Attendance Adjustments",
                  "/app/payroll/attendance-adjustment",
                  "Payroll",
                ),
              },
              {
                key: "/app/payroll/payroll-group",
                label: featureLink(
                  "Payroll Group",
                  "/app/payroll/payroll-group",
                  "Payroll",
                ),
              },
              {
                key: "/app/payroll/assign-payroll-group",
                label: featureLink(
                  "Assign Payroll Group",
                  "/app/payroll/assign-payroll-group",
                  "Payroll",
                ),
              },
              {
                key: "/app/payroll/process-payroll",
                label: featureLink(
                  "Process Payroll",
                  "/app/payroll/process-payroll",
                  "Payroll",
                ),
              },
              {
                key: "/app/payroll/payroll-details",
                label: featureLink(
                  "Finalized Payroll Details",
                  "/app/payroll/finalized-payroll-details",
                  "Payroll",
                ),
              },
            ],
          },

          // "Attendance" is missing from your API — add screenId for it in backend
          // It will automatically appear once the backend returns screenName: "Attendance"
          shouldShowHrmsScreen("Attendance") && {
            key: "attendance",
            icon: <FaCalendarCheck size={20} />,
            label: groupLabel("Attendance", "Attendance"),
            children: [
              {
                key: "/app/attendance/attendance",
                label: featureLink(
                  "Attendance",
                  "/app/attendance/attendance",
                  "Attendance",
                ),
              },
              {
                key: "/app/attendance/attendance-status",
                label: featureLink(
                  "Attendance Status",
                  "/app/attendance/attendance-status",
                  "Attendance",
                ),
              },
              {
                key: "/app/attendance/calendar",
                label: featureLink(
                  "Calendar",
                  "/app/attendance/calendar",
                  "Attendance",
                ),
              },
            ],
          },

          // "Request" is missing from your API — add screenId for it in backend
          // It will automatically appear once the backend returns screenName: "Request"
          shouldShowHrmsScreen("Request") && {
            key: "request",
            icon: <FaClipboardList size={20} />,
            label: groupLabel("Request", "Request"),
            children: [
              {
                key: "/app/request/leave-request",
                label: featureLink(
                  "Leave Request",
                  "/app/request/leave-request",
                  "Request",
                ),
              },
              {
                key: "/app/request/attendance-request",
                label: featureLink(
                  "Attendance Request",
                  "/app/request/attendance-request",
                  "Request",
                ),
              },
            ],
          },
        ].filter(Boolean),
      )
    : [];

  const items = [
    // 1. Dashboard
    shouldShowScreen("Dashboard") && {
      key: "/app/dashboard",
      icon: <HiOutlineViewGrid size={20} />,
      label: featureLink("Dashboard", "/app/dashboard", "Dashboard"),
      children: [
        {
          key: "/app/dashboard",
          label: featureLink("Dashboard", "/app/dashboard", "Dashboard"),
        },
        ...(showHrms && isAdmin
          ? [
              {
                key: "/app/dashboard/hrmsdashboard",
                label: featureLink(
                  "HRMS Dashboard",
                  "/app/dashboard/hrmsdashboard",
                  "Dashboard",
                ),
              },
            ]
          : []),
      ],
    },

    // 2. Leads
    shouldShowScreen("Leads") && {
      key: "leads",
      icon: <FaBullhorn size={20} />,
      label: groupLabel("Leads", "Leads"),
      children: [
        {
          key: "/app/leads",
          label: featureLink("Lead Dashboard", "/app/leads", "Leads"),
        },
        {
          key: "/app/leads/list",
          label: featureLink("Leads", "/app/leads/list", "Leads"),
        },
        {
          key: "/app/leads/reminder",
          label: featureLink("Lead Reminder", "/app/leads/reminder", "Leads"),
        },
      ],
    },

    // 3. Client / Customer
    shouldShowScreen("Contacts") && {
      key: "/app/contacts",
      icon: <FaUser size={20} />,
      label: featureLink(
        isGoods ? "Customer" : "Client",
        "/app/contacts",
        "Contacts",
      ),
    },

    // Chat
    shouldShowScreen("Projects") && {
      key: "/app/chat",
      icon: <FaComment size={20} />,
      label: featureLink("Chat", "/app/chat", "Projects"),
    },

    // 8. Project
    (industryId === 30 || !isGoods) &&
      shouldShowScreen("Projects") && {
        key: "/app/projects",
        icon: <FaProjectDiagram size={20} />,
        label: featureLink("Project", "/app/projects", "Projects"),
        children: [
          {
            key: "/app/projects",
            label: featureLink(
              "Project Dashboard",
              "/app/projects",
              "Projects",
            ),
          },
          {
            key: "/app/projects/projects",
            label: featureLink(
              "Projects",
              "/app/projects/projects",
              "Projects",
            ),
          },
          {
            key: "/app/projects/projecttasks",
            label: featureLink(
              "Tasks",
              "/app/projects/projecttasks",
              "Projects",
            ),
          },
          ...(isAdmin
            ? [
                {
                  key: "/app/projects/mytasks",
                  label: featureLink(
                    "My Tasks",
                    "/app/projects/mytasks",
                    "Projects",
                  ),
                },
              ]
            : []),
        ],
      },

    // 4. Items
    shouldShowScreen("Products") && {
      key: "product",
      icon: <FaBoxOpen size={20} />,
      label: groupLabel("Items", "Products"),
      children: [
        {
          key: "/app/product",
          label: featureLink("Items", "/app/product", "Products"),
        },
        {
          key: "/app/product/availablestocks",
          label: featureLink(
            "Available Stocks",
            "/app/product/availablestocks",
            "Products",
          ),
        },
        {
          key: "/app/product/brand",
          label: featureLink("Brand", "/app/product/brand", "Products"),
        },
        {
          key: "/app/product/category",
          label: featureLink("Category", "/app/product/category", "Products"),
        },
        {
          key: "/app/product/damagereturnstock",
          label: featureLink(
            "Damage/Return",
            "/app/product/damagereturnstock",
            "Products",
          ),
        },
        {
          key: "/app/product/poraiseform",
          label: featureLink(
            "Po Raise Form",
            "/app/product/poraiseform",
            "Products",
          ),
        },
        {
          key: "/app/product/polist",
          label: featureLink("Po List", "/app/product/polist", "Products"),
        },
        {
          key: "/app/product/supplier",
          label: featureLink(
            "Supplier List",
            "/app/product/supplier",
            "Products",
          ),
        },
      ],
    },

    // 5. Sales
    shouldShowScreen("Sales") && {
      key: "sales",
      icon: <FaFileInvoice size={20} />,
      label: groupLabel("Sales", "Sales"),
      children: [
        {
          key: "/app/sales/proposal",
          label: featureLink(proposalLabel, "/app/sales/proposal", "Sales"),
        },
        {
          key: "/app/sales/proposal-history",
          label: featureLink(
            proposalHistoryLabel,
            "/app/sales/proposal-history",
            "Sales",
          ),
        },
        {
          key: "/app/sales/sales-invoices",
          label: featureLink("Invoice", "/app/sales/sales-invoices", "Sales"),
        },
        {
          key: "/app/sales/sales-invoices-history",
          label: featureLink(
            "Invoice History",
            "/app/sales/sales-invoices-history",
            "Sales",
          ),
        },
        {
          key: "/app/sales/invoicepayment",
          label: featureLink(
            "Record Payment",
            "/app/sales/invoicepayment",
            "Sales",
          ),
        },
        {
          key: "/app/sales/credit",
          label: featureLink("Customer Credit", "/app/sales/credit", "Sales"),
        },
        {
          key: "/app/sales/sales-purchase-order",
          label: featureLink(
            "Purchase Order",
            "/app/sales/sales-purchase-order",
            "Sales",
          ),
        },
        {
          key: "/app/sales/sales-purchase-order-history",
          label: featureLink(
            "Purchase Order History",
            "/app/sales/sales-purchase-order-history",
            "Sales",
          ),
        },
        {
          key: "/app/sales/sales-orders",
          label: featureLink("Sales Order", "/app/sales/sales-orders", "Sales"),
        },
        {
          key: "/app/sales/sales-orders-history",
          label: featureLink(
            "Sales Order History",
            "/app/sales/sales-orders-history",
            "Sales",
          ),
        },
      ],
    },

    // 6. Employee
    shouldShowScreen("Employee") && {
      key: "employee",
      icon: <HiOutlineUsers size={20} />,
      label: groupLabel("Employee", "Employee"),
      children: [
        ...(hasFeature2 || hasFeature3
          ? [
              {
                key: "/app/employee",
                label: featureLink(
                  "Employee Dashboard",
                  "/app/employee",
                  "Employee",
                ),
              },
            ]
          : []),
        ...(isAdmin
          ? [
              {
                key: "/app/employee/list",
                label: featureLink(
                  "Employee",
                  "/app/employee/list",
                  "Employee",
                ),
              },
              {
                key: "/app/employee/employee-document",
                label: featureLink(
                  "Employee Document",
                  "/app/employee/employee-document",
                  "Employee",
                ),
              },
              {
                key: "/app/employee/department",
                label: featureLink(
                  "Department",
                  "/app/employee/department",
                  "Employee",
                ),
              },
              {
                key: "/app/employee/designation",
                label: featureLink(
                  "Designation",
                  "/app/employee/designation",
                  "Employee",
                ),
              },
            ]
          : []),
        ...(showHrms && isAdmin
          ? [
              {
                key: "/app/employee/employee-salary",
                label: featureLink(
                  "Employee Salary",
                  "/app/employee/employee-salary",
                  "Employee",
                ),
              },

              // { key: "/app/employee/attendance-permission", label: lockedLink("Attendance Permission", "/app/employee/attendance-permission", "Employee") },
            ]
          : []),
        ...(hasFeature3
          ? [
              {
                key: "/app/employee/incentive",
                label: featureLink(
                  "Employee Incentive",
                  "/app/employee/incentive",
                  "Employee",
                ),
              },
            ]
          : []),
        ...(isAdmin && hasFeature3
          ? [
              {
                key: "/app/employee/allincentive",
                label: featureLink(
                  "All Employee Incentive",
                  "/app/employee/allincentive",
                  "Employee",
                ),
              },
            ]
          : []),
      ],
    },

    // 7. ← HRMS items inserted here (after Employee, before Project)
    ...hrmsItems,

    // 9. Expense
    shouldShowScreen("Expenses") && {
      key: "/app/expenses",
      icon: <FaCreditCard size={20} />,
      label: featureLink("Expense", "/app/expenses", "Expenses"),
    },

    // 10. Assets
    shouldShowScreen("Asset") && {
      key: "/app/asset",
      icon: <FaBox size={20} />,
      label: featureLink("Assets", "/app/asset", "Asset"),
    },

    // 11. Activity Log
    shouldShowScreen("Activity Log") && {
      key: "/app/activitylog",
      icon: <FaHistory size={20} />,
      label: featureLink("Activity Log", "/app/activitylog", "Activity Log"),
    },

    // 12. Settings
isAdmin &&
  (shouldShowScreen("Settings") || purchasedFeatureIds.length > 0) && {
    key: "settings",
    icon: <IoSettings size={20} />,
    label: "Settings",
    children: [
      ...(hasFeature1 || hasFeature2 || hasFeature3
        ? [
            {
              key: "/app/settings/modules",
              label: featureLink(
                "Modules",
                "/app/settings/modules",
                "Settings",
              ),
            },
          ]
        : []),
      ...(hasFeature3 && isAdmin
        ? [
            {
              key: "/app/settings/invoicestatus",
              label: featureLink(
                "Invoice Status",
                "/app/settings/invoicestatus",
                "Settings",
              ),
            },
          ]
        : []),
      ...(hasFeature3 && isAdmin
        ? [
            {
              key: "/app/settings/quotationstatus",
              label: featureLink(
                "Quotation Status",
                "/app/settings/quotationstatus",
                "Settings",
              ),
            },
          ]
        : []),
      ...(hasFeature1 || (hasFeature2 && isAdmin)
        ? [
            {
              key: "/app/settings/leadstatus",
              label: featureLink(
                "Lead Status",
                "/app/settings/leadstatus",
                "Settings",
              ),
            },
          ]
        : []),
      ...(hasFeature2 && isAdmin
        ? [
            {
              key: "/app/settings/projectstatus",
              label: featureLink(
                "Project Status",
                "/app/settings/projectstatus",
                "Settings",
              ),
            },
          ]
        : []),
      ...(hasFeature2 && isAdmin
        ? [
            {
              key: "/app/settings/taskstatus",
              label: featureLink(
                "Task Status",
                "/app/settings/taskstatus",
                "Settings",
              ),
            },
          ]
        : []),
      ...(hasFeature2 && isAdmin
        ? [
            {
              key: "/app/settings/taskpriority",
              label: featureLink(
                "Task Priority",
                "/app/settings/taskpriority",
                "Settings",
              ),
            },
          ]
        : []),
      ...(hasFeature2 && isAdmin
        ? [
            {
              key: "/app/settings/paymentmode",
              label: featureLink(
                "Payment Mode",
                "/app/settings/paymentmode",
                "Settings",
              ),
            },
          ]
        : []),
      {
        key: "/app/industry-management",
        label: <Link to="/app/industry-management">Industry Management</Link>,
      },
    ],
  },
    // 13. Reports
    shouldShowScreen("Reports") &&
      (isAdmin || canAccess("HRMS Reports")) && {
        key: "/app/reports",
        icon: <HiOutlineDocumentReport size={20} />,
        label: featureLink("Reports", "/app/reports", "Reports"),
      },
  ].filter(Boolean);

  // return (
  //   <aside
  //     style={{
  //       width: collapsed ? 90 : 230,
  //       transition: "width 0.3s ease",
  //       background: "var(--sidebar-bg)",
  //       display: "flex",
  //       flexDirection: "column",
  //       height: "100vh",
  //     }}
  //   >
  //     <div style={{ flex: 1, overflowY: "auto" }}>
  //       <Menu
  //         mode="inline"
  //         inlineCollapsed={collapsed}
  //         selectedKeys={[selectedKey]}
  //         openKeys={openKeys}
  //         onOpenChange={onOpenChange}
  //         items={items}
  //         className="custom-sidebar-menu"
  //         style={{ background: "transparent" }}
  //       />
  //     </div>

  //     {!collapsed && (
  //       <div
  //         className="text-center credits mt-4 mb-3"
  //         style={{ fontSize: "15px" }}
  //       >
  //         <p className="mb-2 text-light small">
  //           Made with{" "}
  //           <svg
  //             xmlns="http://www.w3.org/2000/svg"
  //             width="12"
  //             height="12"
  //             fill="#FD0D0D"
  //             className="bi bi-suit-heart-fill"
  //             viewBox="0 0 16 16"
  //             style={{ marginBottom: "2px" }}
  //           >
  //             <path
  //               d="M4 1c2.21 0 4 1.755 4 3.92C8 2.755 9.79 1 12 1s4 1.755
  //                  4 3.92c0 3.263-3.234 4.414-7.608 9.608a.513.513
  //                  0 0 1-.784 0C3.234 9.334 0 8.183 0 4.92
  //                  0 2.755 1.79 1 4 1z"
  //             />
  //           </svg>{" "}
  //           by{" "}
  //           <a
  //             className="fw-bold text-info text-decoration-none"
  //             href="https://e2o.in/"
  //             target="_blank"
  //             rel="noreferrer"
  //           >
  //             E2o Tech
  //           </a>
  //         </p>
  //       </div>
  //     )}
  //   </aside>
  // );

  return (
    <aside
      style={{
        width: collapsed ? 90 : 230,
        transition: "width 0.3s ease",
        background: "var(--sidebar-bg)",
        overflowY: "auto",
      }}
    >
      <Menu
        mode="inline"
        inlineCollapsed={collapsed}
        selectedKeys={[selectedKey]}
        openKeys={openKeys}
        onOpenChange={onOpenChange}
        items={items}
        className="custom-sidebar-menu"
        style={{ background: "transparent" }}
      />
    </aside>
  );
};

export default Sidebar;