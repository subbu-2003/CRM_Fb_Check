// src/Components/FeatureBasedAccess/ScreenProtectedRoute.jsx
import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import NoAccessModal from "./NoAccessModal";

const checkSubscriptionAccess = () => {
  try {
    const subRaw = localStorage.getItem("subscriptionInfo");
    if (!subRaw) return { valid: true };
    const sub = JSON.parse(subRaw);
    const now = new Date();
    if (sub.isTrial === 1 || sub.isTrial === true) {
      const trialEnd = sub.trialEndDate ? new Date(sub.trialEndDate) : null;
      if (trialEnd && now > trialEnd) return { valid: false };
    }
    if (sub.isActiveSubscription === 1 || sub.isActiveSubscription === true) {
      const endDate = sub.endDate ? new Date(sub.endDate) : null;
      if (endDate && now > endDate) return { valid: false };
    }
    return { valid: true };
  } catch {
    return { valid: true };
  }
};

const getFirstAccessibleRoute = () => {
  const accessibleScreenNames =
    JSON.parse(localStorage.getItem("accessibleScreenNames")) || [];
  const screenAccess =
    accessibleScreenNames.length > 0
      ? accessibleScreenNames.map((name) => ({ screenName: name }))
      : JSON.parse(localStorage.getItem("screenAccesses")) || [];

  const routeMap = {
    Leads: "/app/leads",
    Contacts: "/app/contacts",
    Products: "/app/product",
    Expenses: "/app/expenses",
    Projects: "/app/projects",
    Sales: "/app/sales",
    Employee: "/app/employee",
    Asset: "/app/asset",
    Reports: "/app/reports",
    Settings: "/app/settings",
    "Activity Log": "/app/activitylog",
    Task: "/app/tasks",
    Shift: "/app/shift",
    Leave: "/app/leave",
    Payroll: "/app/payroll",
    "Approval Request": "/app/approve-request",
    "Punch Control": "/app/punch-control",
    Dashboard: "/app/dashboard",
  };

  const priority = [
    "Leads", "Contacts", "Products", "Sales", "Expenses",
    "Projects", "Task", "Employee", "Asset", "Reports",
    "Settings", "Activity Log", "Shift", "Leave", "Payroll",
    "Approval Request", "Punch Control", "Dashboard",
  ];

  for (const name of priority) {
    const has = screenAccess.some((s) => s.screenName === name);
    if (has && routeMap[name]) return routeMap[name];
  }
  return null;
};

const ScreenProtectedRoute = ({ screenName, children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showModal, setShowModal] = useState(false);
  const redirected = useRef(false);

  const { valid } = checkSubscriptionAccess();
  const accessibleScreenNames =
    JSON.parse(localStorage.getItem("accessibleScreenNames")) || [];
  const screenAccess =
    JSON.parse(localStorage.getItem("screenAccesses")) || [];

  const hasAccess =
    !valid
      ? false
      : accessibleScreenNames.length > 0
      ? accessibleScreenNames.includes(screenName)
      : screenAccess.some((s) => s.screenName === screenName);

  useEffect(() => {
    if (!hasAccess && !redirected.current) {
      redirected.current = true;
      const fallback = getFirstAccessibleRoute();
      if (fallback && fallback !== location.pathname) {
        navigate(fallback, { replace: true });
      } else {
        setShowModal(true);
      }
    }
  }, [hasAccess, location.pathname, navigate]);

  if (hasAccess) return children;
  if (!showModal) return null;

  return (
    <NoAccessModal
      open={true}
      onBack={() => {
        setShowModal(false);
        const fallback = getFirstAccessibleRoute();
        navigate(fallback || "/login", { replace: true });
      }}
    />
  );
};

export default ScreenProtectedRoute;