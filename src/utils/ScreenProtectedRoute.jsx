// src/utils/ScreenProtectedRoute.jsx
import React, { useEffect, useState, useRef } from "react";
import { Modal, Button } from "antd";
import { useNavigate, useLocation } from "react-router-dom";
import { FaLock, FaRocket, FaArrowLeft } from "react-icons/fa";

/**
 * Returns the first route this employee CAN access, based on their
 * screenAccesses / accessibleScreenNames stored in localStorage.
 * Falls back to null if truly nothing is accessible.
 */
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
    // Dashboard is intentionally last — it's the one most likely to be restricted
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

  return null; // nothing accessible at all
};

const ScreenProtectedRoute = ({ screenName, children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const redirected = useRef(false);

  const screenAccess = JSON.parse(localStorage.getItem("screenAccesses")) || [];
  const accessibleScreenNames =
    JSON.parse(localStorage.getItem("accessibleScreenNames")) || [];

  const hasAccess =
    accessibleScreenNames.length > 0
      ? accessibleScreenNames.includes(screenName)
      : screenAccess.some((s) => s.screenName === screenName);

  useEffect(() => {
    if (!hasAccess && !redirected.current) {
      redirected.current = true;
      const fallback = getFirstAccessibleRoute();

      if (fallback && fallback !== location.pathname) {
        // Silently redirect to the first thing they CAN access —
        // no blurred dashboard background, no confusing modal on the wrong page.
        navigate(fallback, { replace: true });
      } else {
        // They can't access anything useful — show the upgrade modal.
        setOpen(true);
      }
    }
  }, [hasAccess, location.pathname, navigate]);

  // While they can access this screen, render normally
  if (hasAccess) return children;

  // Show nothing (blank) while the redirect fires, or the upgrade modal
  // if there's genuinely nowhere to redirect them.
  if (!open) return null;

  const handleBack = () => {
    setOpen(false);
    const fallback = getFirstAccessibleRoute();
    navigate(fallback || "/login", { replace: true });
  };

  const handleUpgrade = () => {
    setOpen(false);
    navigate("/pricing");
  };

  return (
    <Modal
      open={open}
      footer={null}
      closable={false}
      centered
      width={420}
      onCancel={handleBack}
      styles={{
        content: { borderRadius: 16, padding: "40px 36px" },
      }}
    >
      <div style={{ textAlign: "center" }}>
        {/* Lock icon circle */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: "#fff7e6",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px",
          }}
        >
          <FaLock size={26} color="#faad14" />
        </div>

        <h3
          style={{
            fontSize: 18,
            fontWeight: 600,
            color: "#1a1a2e",
            margin: "0 0 8px",
          }}
        >
          Access Restricted
        </h3>

        <p style={{ fontSize: 14, color: "#555", margin: "0 0 6px", lineHeight: 1.6 }}>
          You don't have access to{" "}
          <strong style={{ color: "#1a1a2e" }}>{screenName}</strong> on your
          current plan.
        </p>

        <p style={{ fontSize: 13, color: "#999", margin: "0 0 28px" }}>
          Upgrade to unlock this and other features.
        </p>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10 }}>
          <Button
            size="large"
            icon={<FaArrowLeft size={13} />}
            onClick={handleBack}
            style={{
              flex: 1,
              height: 42,
              borderRadius: 10,
              fontWeight: 500,
              fontSize: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            Go Back
          </Button>

          <Button
            size="large"
            icon={<FaRocket size={13} />}
            onClick={handleUpgrade}
            style={{
              flex: 1,
              height: 42,
              borderRadius: 10,
              fontWeight: 600,
              fontSize: 14,
              background: "var(--btn-bg, #1677ff)",
              color: "var(--btn-text, #fff)",
              border: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            Upgrade Plan
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ScreenProtectedRoute;