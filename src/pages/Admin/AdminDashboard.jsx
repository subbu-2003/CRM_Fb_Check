import React, { useEffect, useState } from "react";
import { Typography, Row, Col, Spin, Divider, Button } from "antd";
import {
  CheckCircleFilled,
  CalendarOutlined,
  ExclamationCircleFilled,
  ReloadOutlined,
  ThunderboltOutlined,
  LoginOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import axios from "../../Axios";

const { Title, Text } = Typography;

const AdminDashboard = () => {
  const navigate = useNavigate();

  const [loading, setLoading]                   = useState(true);
  const [planName, setPlanName]                 = useState("");
  const [subscriptionType, setSubscriptionType] = useState("");
  const [endDate, setEndDate]                   = useState("");
  const [status, setStatus]                     = useState("ACTIVE");
  const [slugName, setSlugName]                 = useState("");
  const [industryName, setIndustryName]         = useState("");

  const today    = dayjs();
  const expiry   = dayjs(endDate);
  const daysLeft = expiry.diff(today, "day");

  /* 🔹 LOGIN TO PANEL */
  const handleLoginToPlusO = () => {
    if (!slugName) return;
    window.open(`https://byposs.com/login/${slugName}`, "_blank");
    // window.open(`http://localhost:5173/login/${slugName}`, "_blank");
  };

  /* 🔹 RENEW / UPGRADE */
  const handleRenewal = () => {
    const industryId             = localStorage.getItem("industryId");
    const industrySubscriptionId = localStorage.getItem("industrySubscriptionId");
    const planId                 = localStorage.getItem("planId");

    if (!industryId || !industrySubscriptionId || !planId) {
      console.warn("Subscription details not ready");
      return;
    }

    const query = new URLSearchParams({
      industryId,
      industrySubscriptionId,
      planId,
    }).toString();

    window.open(`https://pluso.in/upgradeplan?${query}`, "_blank");
    window.open(`https://pluso.in/upgradeplan?${query}`, "_blank");
  };

  /* 🔹 FETCH SUBSCRIPTION */
  useEffect(() => {
    const industrySubscriptionId = localStorage.getItem("industrySubscriptionId");
    const industryId             = localStorage.getItem("industryId");

    // No industry set up yet → redirect
    if (!industryId || !industrySubscriptionId) {
      navigate("/static/createindustry", { replace: true });
      return;
    }

    // Populate static fields from session immediately (avoids blank flicker)
    setSlugName(localStorage.getItem("industrySlug")    || "");
    setIndustryName(localStorage.getItem("industryName") || "Your Industry");
    setPlanName(localStorage.getItem("featureNames")         || "");

    const fetchSubscription = async () => {
      try {
        const res  = await axios.get(`/IndustrySubscription/${industrySubscriptionId}`);
        const data = res.data;

        // Plan name: API response is most accurate, then session fallback
        setPlanName(
          data.planName ||
          localStorage.getItem("featureNames") ||
          `Plan #${data.planId}`
        );

        setSubscriptionType(data.subscriptionType || "");
        setEndDate(dayjs(data.endDate).format("DD MMMM YYYY"));

        const diffDays = dayjs(data.endDate).diff(dayjs(), "day");

        if (diffDays <= 0) {
          setStatus("EXPIRED");
        } else if (diffDays <= 30) {
          setStatus("EXPIRING");
        } else {
          setStatus("ACTIVE");
        }
      } catch (err) {
        const httpStatus = err?.response?.status;
        if (httpStatus === 404 || httpStatus === 400) {
          navigate("/static/createindustry", { replace: true });
          return;
        }
        console.error("Failed to load subscription:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSubscription();
  }, [navigate]);

  /* ── Loading ── */
  if (loading) {
    return (
      <div style={{ padding: 20, textAlign: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  const statusColor = {
    ACTIVE:   { bg: "#DCFCE7", color: "#166534" },
    EXPIRING: { bg: "#FEF3C7", color: "#92400E" },
    EXPIRED:  { bg: "#FEE2E2", color: "#991B1B" },
  };

  // Hide upgrade button only when on top plan AND not expired
  const isTopPlan =
    planName.toLowerCase() === "premium" ||
    planName.toLowerCase() === "enterprise";

  return (
    <div
      style={{
        maxWidth: 900,
        margin: "40px auto",
        padding: "32px",
        background: "#fff",
        borderRadius: 12,
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
      }}
    >
      {/* 🔹 TOP CENTER WELCOME */}
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <Title level={2} style={{ marginBottom: 6 }}>
          Welcome, {industryName}
        </Title>
        <Text type="secondary">
          Manage your industry operations and subscription from one place.
        </Text>
      </div>

      <Divider className="custom-divider" />

      {/* 🔹 PLAN HEADER */}
      <Row align="middle" justify="space-between">
        <Col>
          <Text style={{ fontSize: 20, fontWeight: 600 }}>
            {planName} Plan
          </Text>

          <div style={{ marginTop: 6 }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              https://byposs.com/login/{slugName}
            </Text>

            <span
              style={{
                marginLeft: 10,
                padding: "3px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                background: statusColor[status].bg,
                color: statusColor[status].color,
              }}
            >
              {status}
            </span>
          </div>
        </Col>

        {/* 🔹 LOGIN BUTTON */}
        <Col>
          <Button
            type="primary"
            className="generate-btn"
            icon={<LoginOutlined />}
            onClick={handleLoginToPlusO}
            style={{ borderRadius: 8, fontWeight: 600, padding: "6px 18px" }}
          >
            Login oPanel
          </Button>
        </Col>
      </Row>

      <Divider className="custom-divider" />

      {/* 🔹 PLAN DETAILS */}
      <Row align="middle" justify="space-between" gutter={12}>

        {/* LEFT SIDE */}
        <Col flex="auto">

          {/* Icon + Plan name */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {status === "ACTIVE" ? (
              <CheckCircleFilled style={{ color: "#0D6C58", fontSize: 18 }} />
            ) : (
              <ExclamationCircleFilled
                style={{
                  color: status === "EXPIRING" ? "#f59e0b" : "#dc2626",
                  fontSize: 18,
                }}
              />
            )}
            <Text strong style={{ fontSize: 16 }}>
              Current Plan: {planName}
            </Text>
          </div>

          {/* Subscription type */}
          <Text
            type="secondary"
            style={{ marginLeft: 26, display: "block", marginTop: 4 }}
          >
            {subscriptionType} subscription
          </Text>

          {/* End Date + Days Left */}
          <div style={{ marginTop: 6, marginLeft: 26 }}>
            <Text type="secondary">
              <CalendarOutlined /> End Date: {endDate}
            </Text>

            <span
              style={{
                marginLeft: 8,
                fontWeight: 500,
                color:
                  daysLeft > 15
                    ? "#0D6C58"
                    : daysLeft > 7
                    ? "#f59e0b"
                    : "#dc2626",
              }}
            >
              {daysLeft > 0 ? `(${daysLeft} days left)` : "(Expired)"}
            </span>
          </div>
        </Col>

        {/* RIGHT SIDE — Upgrade / Renew button */}
        {(!isTopPlan || status === "EXPIRED") && (
          <Col>
            <Button
              type="primary"
              icon={
                status === "EXPIRED" ? <ReloadOutlined /> : <ThunderboltOutlined />
              }
              onClick={handleRenewal}
              style={{
                borderRadius: 6,
                background:
                  status === "EXPIRED"
                    ? "#dc2626"
                    : "linear-gradient(135deg, #00BFA5, #1E88E5)",
                border: "none",
                boxShadow:
                  status === "EXPIRED"
                    ? "0 6px 16px rgba(220,38,38,0.35)"
                    : "0 6px 16px rgba(0,191,165,0.35)",
                fontWeight: 600,
              }}
            >
              {status === "EXPIRED" ? "Renew Plan" : "Upgrade"}
            </Button>
          </Col>
        )}
      </Row>

      {/* 🔹 EXPIRED NOTICE */}
      {status === "EXPIRED" && (
        <div
          style={{
            width: "55%",
            margin: "20px auto 0",
            padding: 12,
            borderRadius: 8,
            background: "#FEE2E2",
            color: "#991B1B",
            textAlign: "center",
            fontWeight: 500,
          }}
        >
          ⚠️ Your plan has expired. Please renew to restore access.
        </div>
      )}

      {/* 🔹 EXPIRING NOTICE */}
      {status === "EXPIRING" && (
        <div
          style={{
            width: "55%",
            margin: "20px auto 0",
            padding: 12,
            borderRadius: 8,
            background: "#FEF3C7",
            color: "#92400E",
            textAlign: "center",
            fontWeight: 500,
          }}
        >
          ⏳ Your plan is expiring soon. Renew now to avoid interruption.
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;