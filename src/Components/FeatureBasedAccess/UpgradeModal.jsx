import React from "react";
import { Modal, Button } from "antd";
import { useNavigate } from "react-router-dom";

/**
 * UpgradeModal — shown when the user hits a storage or staff limit.
 *
 * Props:
 *   open        {boolean}  — controls visibility
 *   onClose     {fn}       — called when modal is dismissed
 *   type        {'storage'|'staff'}  — which limit was hit
 *   used        {number}   — current usage
 *   limit       {number}   — plan limit
 *   unit        {string}   — e.g. "MB" / "employees"
 *   usagePercent {number}  — optional, 0-100
 */
const UpgradeModal = ({
  open,
  onClose,
  type = "storage",
  used,
  limit,
  unit = "",
  usagePercent,
}) => {
  const navigate = useNavigate();

  const isStorage = type === "storage";
  const isStaff = type === "staff";

  const icon = isStorage ? "🗄️" : "👥";
  const title = isStorage ? "Storage Limit Reached" : "Staff Limit Reached";

  const bodyText = isStorage
    ? `You've used ${used} ${unit} out of your ${limit} ${unit} storage limit. Upload a new file is blocked until you free space or upgrade your plan.`
    : `You've used all ${limit} staff slot${limit !== 1 ? "s" : ""} in your current plan. Add a new employee is blocked until you upgrade.`;

  const pct =
    usagePercent != null
      ? usagePercent
      : limit > 0
      ? Math.round((used / limit) * 100)
      : 0;

  const barColor =
    pct >= 100 ? "#ef4444" : pct >= 90 ? "#f97316" : "#3b82f6";

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={420}
      closable
      maskClosable
      destroyOnClose
      styles={{ body: { padding: "24px 28px 20px" } }}
    >
      {/* Icon + heading */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: "50%",
            background: isStorage ? "#fef2f2" : "#fff7ed",
            border: `2px solid ${isStorage ? "#fca5a5" : "#fdba74"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            margin: "0 auto 14px",
          }}
        >
          {icon}
        </div>
        <h3
          style={{
            margin: 0,
            fontSize: 17,
            fontWeight: 700,
            color: "#0f172a",
          }}
        >
          {title}
        </h3>
      </div>

      {/* Usage bar */}
      {limit != null && (
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              color: "#64748b",
              marginBottom: 6,
            }}
          >
            <span>
              {used} {unit} used
            </span>
            <span>
              {limit} {unit} total
            </span>
          </div>
          <div
            style={{
              height: 8,
              borderRadius: 6,
              background: "#e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.min(pct, 100)}%`,
                height: "100%",
                background: barColor,
                borderRadius: 6,
                transition: "width 0.4s",
              }}
            />
          </div>
          <div
            style={{
              textAlign: "right",
              fontSize: 11,
              color: barColor,
              fontWeight: 600,
              marginTop: 4,
            }}
          >
            {pct}% used
          </div>
        </div>
      )}

      {/* Description */}
      <p
        style={{
          fontSize: 13,
          color: "#475569",
          lineHeight: 1.6,
          marginBottom: 22,
          textAlign: "center",
        }}
      >
        {bodyText}
      </p>

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
        <Button
          onClick={onClose}
          style={{
            borderRadius: 8,
            height: 36,
            fontWeight: 500,
          }}
        >
          Cancel
        </Button>
        <Button
          type="primary"
          onClick={() => {
            onClose?.();
            navigate("/pricing");
          }}
          style={{
            borderRadius: 8,
            height: 36,
            fontWeight: 700,
            background: "linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)",
            border: "none",
            paddingLeft: 20,
            paddingRight: 20,
          }}
        >
          Upgrade Plan →
        </Button>
      </div>

      <p
        style={{
          textAlign: "center",
          fontSize: 11,
          color: "#94a3b8",
          marginTop: 12,
          marginBottom: 0,
        }}
      >
        Free support · Cancel anytime · Secure billing
      </p>
    </Modal>
  );
};

export default UpgradeModal;
