import React from "react";
import { Modal, Button } from "antd";
import { useNavigate } from "react-router-dom";

const routeMap = {
  Leads: "/leads",
  Contacts: "/contacts",
  Products: "/product",
  Expenses: "/expenses",
  Projects: "/projects",
  Sales: "/sales",
  Employee: "/employee",
  Asset: "/asset",
  Reports: "/reports",
  Settings: "/settings",
  "Activity Log": "/activitylog",
  Task: "/tasks",
  Shift: "/shift",
  Leave: "/leave",
  Payroll: "/payroll",
  "Approval Request": "/approve-request",
  "Punch Control": "/punch-control",
  Dashboard: "/dashboard",
};

const NoAccessModal = ({ open, onBack }) => {
  const navigate = useNavigate();

  const handleBack = () => {
    const screenAccess = JSON.parse(localStorage.getItem("screenAccesses") || "[]");
    let path = "/dashboard"; // fallback

    if (screenAccess.length > 0) {
      const sorted = [...screenAccess].sort((a, b) => a.screenId - b.screenId);
      const firstScreen = sorted[0];
      path = routeMap[firstScreen.screenName] || "/dashboard";
    }

    navigate(path);
    onBack?.();
  };

  return (
    <Modal
      open={open}
      footer={null}
      closable={false}
      onCancel={onBack}
      maskClosable={false}
      centered
      title="Access Restricted"
    >
      <p style={{ marginBottom: 24 }}>
        You don't have access to this feature. Upgrade your plan to unlock it.
      </p>
      <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
        <Button onClick={handleBack}>Back</Button>
        <Button
          style={{ backgroundColor: "#0F0138", color: "#fff" }}
          onClick={() => navigate("/pricing")}
        >
          Go to Pricing
        </Button>
      </div>
    </Modal>
  );
};

export default NoAccessModal;