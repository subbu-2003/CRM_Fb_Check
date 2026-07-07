import { useEffect, useState, useCallback } from "react";
import { Modal, Button, Typography, Tag } from "antd";
import {
  ClockCircleFilled,
  LogoutOutlined,
  CheckCircleFilled,
  ExclamationCircleFilled,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import instance from "../../Axios";

const { Title, Text } = Typography;

const SubscriptionExpiryGate = () => {
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);
  const [featureStatuses, setFeatureStatuses] = useState([]);
  const [allExpired, setAllExpired] = useState(false);
  const [anyExpired, setAnyExpired] = useState(false);
  const [modalOpen, setModalOpen] = useState(false); // ✅ control modal yourself

  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem("subExpDismissed") === "true"
  );

 const checkSubscription = useCallback(async () => {
  const industryId = Number(localStorage.getItem("industryId") || 0);
  if (!industryId) {
    setChecked(true);
    return;
  }

  try {
    const res = await instance.get(
      `/IndustrySubscription/feature-status/${industryId}`
    );
    const data = res.data;

    const features = (data.features ?? data.Features ?? []).map((f) => ({
      featureId:        f.featureId        ?? f.FeatureId,
      featureName:      f.featureName      ?? f.FeatureName,
      isActive:         f.isActive         ?? f.IsActive         ?? false,
      isExpired:        f.isExpired        ?? f.IsExpired        ?? false,
      endDate:          f.endDate          ?? f.EndDate          ?? null,
      subscriptionType: f.subscriptionType ?? f.SubscriptionType ?? "",
    }));

    const resolvedAllExpired = data.allExpired ?? data.AllExpired ?? false;
    const hasAnyExpired = features.some((f) => f.isExpired);

    // ✅ Detect if renewal happened by comparing expired feature IDs
    const prevExpiredIds = sessionStorage.getItem("expiredFeatureIds") ?? "";
    const currentExpiredIds = features
      .filter((f) => f.isExpired)
      .map((f) => f.featureId)
      .sort()
      .join(",");

    if (prevExpiredIds !== currentExpiredIds) {
      sessionStorage.setItem("expiredFeatureIds", currentExpiredIds);
      sessionStorage.removeItem("subExpDismissed");
      setDismissed(false);
    }

    setFeatureStatuses(features);
    setAllExpired(resolvedAllExpired);
    setAnyExpired(hasAnyExpired);

    if (!hasAnyExpired) {
      sessionStorage.removeItem("subExpDismissed");
      sessionStorage.removeItem("expiredFeatureIds"); // ✅ clean up when all renewed
      setDismissed(false);
    }

    if (hasAnyExpired) {
      const alreadyDismissed = sessionStorage.getItem("subExpDismissed") === "true";
      if (resolvedAllExpired || !alreadyDismissed) {
        setModalOpen(true);
      }
    }
  } catch (err) {
    console.warn("Feature status check failed:", err);
    setAnyExpired(false);
    setAllExpired(false);
  } finally {
    setChecked(true);
  }
}, []);

  useEffect(() => {
    checkSubscription();
    window.addEventListener("authChange", checkSubscription);
    return () => window.removeEventListener("authChange", checkSubscription);
  }, [checkSubscription]);

  const handleRenewAll = () => navigate("/pricing");
  const handleRenewFeature = () => navigate("/pricing");

  const dismissModal = () => {
    sessionStorage.setItem("subExpDismissed", "true");
    setDismissed(true);
    setModalOpen(false); // ✅ close modal properly via state
  };

  const handleLogout = () => {
    sessionStorage.clear();
    localStorage.clear();
    window.location.replace("/login");
  };

  if (!checked) return null;

  const expiredFeatures = featureStatuses.filter((f) => f.isExpired);
  const activeFeatures  = featureStatuses.filter((f) => f.isActive);

  const formatDate = (dateStr) => {
    if (!dateStr) return "Unknown";
    const normalized =
      !dateStr.endsWith("Z") && !dateStr.includes("+")
        ? dateStr + "+05:30"
        : dateStr;
    return new Date(normalized).toLocaleDateString("en-IN", {
      day: "2-digit", month: "short", year: "numeric",
    });
  };

  return (
    <Modal
      open={modalOpen}                        // ✅ controlled by state
      closable={!allExpired}                  // ✅ no X button when all expired
      onCancel={() => {
        if (!allExpired) dismissModal();      // ✅ only partial expiry can dismiss
      }}
      maskClosable={false}
      keyboard={false}
      footer={null}
      centered
      width={480}
      zIndex={2000}
    >
      <div style={{ padding: "12px 4px 4px" }}>
        {/* Icon */}
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <ClockCircleFilled style={{ fontSize: 44, color: "#cf1322" }} />
        </div>

        {/* Title */}
        <Title level={4} style={{ textAlign: "center", marginBottom: 4 }}>
          {allExpired ? "Your plan has expired" : "Some features have expired"}
        </Title>

        <Text
          type="secondary"
          style={{ display: "block", textAlign: "center", marginBottom: 20 }}
        >
          {allExpired
            ? "All your subscriptions have ended. Renew to continue using the app."
            : "Renew expired features to regain access, or continue using your active ones."}
        </Text>

        {/* Feature list */}
        <div
          style={{
            background: "#fafafa",
            border: "1px solid #f0f0f0",
            borderRadius: 10,
            overflow: "hidden",
            marginBottom: 20,
          }}
        >
          {featureStatuses.map((f, i) => (
            <div
              key={f.featureId}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "11px 16px",
                borderBottom:
                  i < featureStatuses.length - 1 ? "1px solid #f0f0f0" : "none",
                background: f.isExpired ? "#fff1f0" : "#f6ffed",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {f.isActive ? (
                  <CheckCircleFilled style={{ color: "#52c41a", fontSize: 16 }} />
                ) : (
                  <ExclamationCircleFilled style={{ color: "#cf1322", fontSize: 16 }} />
                )}
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "#1a1a2e" }}>
                    {f.featureName}
                  </div>
                  <div style={{ fontSize: 11, color: "#888", marginTop: 1 }}>
                    {f.isActive
                      ? `Active · expires ${formatDate(f.endDate)}`
                      : f.endDate
                      ? `Expired on ${formatDate(f.endDate)}`
                      : "Expired"}
                  </div>
                </div>
              </div>

              {f.isExpired ? (
                <Button
                  size="small"
                  type="primary"
                  onClick={handleRenewFeature}
                  style={{ fontSize: 12, minWidth: 68, background: "#7c3aed", borderColor: "#7c3aed" }}
                >
                  Renew
                </Button>
              ) : (
                <Tag color="success" style={{ fontSize: 11, margin: 0 }}>
                  Active
                </Tag>
              )}
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
          <Button onClick={handleLogout} icon={<LogoutOutlined />}>
            Logout
          </Button>

          {expiredFeatures.length > 1 && (
            <Button
              type="primary"
              onClick={handleRenewAll}
              style={{ background: "#7c3aed", borderColor: "#7c3aed" }}
            >
              Renew All Expired
            </Button>
          )}

          {allExpired && expiredFeatures.length === 1 && (
            <Button
              type="primary"
              onClick={handleRenewAll}
              style={{ background: "#7c3aed", borderColor: "#7c3aed" }}
            >
              Renew Plan
            </Button>
          )}
        </div>

        {/* Dismiss hint — partial expiry only */}
        {!allExpired && activeFeatures.length > 0 && (
          <>
            <Text
              type="secondary"
              style={{ display: "block", textAlign: "center", fontSize: 12, marginTop: 16 }}
            >
              You can still use:{" "}
              <strong style={{fontWeight:'bold'}}>{activeFeatures.map((f) => f.featureName).join(", ")}</strong>
            </Text>
            <div style={{ textAlign: "center", marginTop: 8 }}>
              <Button type="link" size="small" onClick={dismissModal}>
                Continue with active features →
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default SubscriptionExpiryGate;

