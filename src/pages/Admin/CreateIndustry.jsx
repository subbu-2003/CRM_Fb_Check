import React, { useState, useEffect, useMemo } from "react";
import { Form, Input, Button, Spin, Select, message, Row, Col } from "antd";
import { LoadingOutlined, CalendarOutlined, CheckCircleOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import { useLocation, useNavigate } from "react-router-dom";
import dayjs from "dayjs";

/* ─────────────────────────────────────────────────────────────
   API helpers
───────────────────────────────────────────────────────────── */

/** POST /IndustrySubscription */
const createSubscription = (industryId, planId, billingType, isTrial = false) => {
  const now     = new Date();
  const endDate = new Date(now);
  if (billingType === "MONTHLY") endDate.setMonth(endDate.getMonth() + 1);
  else                            endDate.setFullYear(endDate.getFullYear() + 1);

  const trialEnd = new Date(now);
  trialEnd.setDate(trialEnd.getDate() + 30);

  return instance.post("/IndustrySubscription", {
    industryId:           Number(industryId),
    planId:               Number(planId),
    subscriptionType:     billingType === "MONTHLY" ? "Monthly" : "Yearly",
    amountPaid:           0,
    isTrial,
    trialStartDate:       isTrial ? now.toISOString() : null,
    trialEndDate:         isTrial ? trialEnd.toISOString() : null,
    startDate:            now.toISOString(),
    endDate:              isTrial ? trialEnd.toISOString() : endDate.toISOString(),
    paymentStatus:        isTrial ? "SUCCESS" : "PENDING",
    isActiveSubscription: isTrial ? true : false,
    createdBy:            1,
  });
};

/** PUT /IndustrySubscription */
const updateSubscription = (subId, industryId, planId, billingType, totalAmount) => {
  const now     = new Date();
  const endDate = new Date(now);
  if (billingType === "MONTHLY") endDate.setMonth(endDate.getMonth() + 1);
  else                            endDate.setFullYear(endDate.getFullYear() + 1);

  return instance.put("/IndustrySubscription", {
    industrySubscriptionId: Number(subId),
    industryId:             Number(industryId),
    planId:                 Number(planId),
    subscriptionType:       billingType === "MONTHLY" ? "Monthly" : "Yearly",
    amountPaid:             Number(totalAmount),
    startDate:              now.toISOString(),
    endDate:                endDate.toISOString(),
    paymentStatus:          "Paid",
    isTrial:                false,
    trialStartDate:         null,
    trialEndDate:           null,
    isActiveSubscription:   true,
    modifiedAt:             now.toISOString(),
    modifiedBy:             1,
  });
};

/**
 * POST /Payment/CreateOrder
 * ── NOW includes featureIds and totalWithGst so backend can validate ──
 */
const createPaymentOrder = (industryId, amount, featureIds = []) =>
  instance.post("/Payment/CreateOrder", {
    industryId:  Number(industryId),
    amount:      Number(amount),          // total AFTER GST (in ₹, backend × 100 for Razorpay)
    featureIds:  featureIds,              // ← NEW: array of selected feature IDs
  });

/** POST /Payment/VerifyAndCapture */
const verifyPayment = (response, industryId, amount) => {
  const now = new Date().toISOString();
  return instance.post("/Payment/VerifyAndCapture", {
    razorpayVerificationId: 0,
    razorpayOrderId:        response.razorpay_order_id,
    razorpayPaymentId:      response.razorpay_payment_id,
    razorpaySignature:      response.razorpay_signature,
    industryId:             Number(industryId),
    currency:               "INR",
    amount:                 Number(amount),
    status:                 "captured",
    verifiedAt:             now,
    capturedAt:             now,
    responseJson:           JSON.stringify(response),
    createdAt:              now,
    createdBy:              1,
    modifiedBy:             1,
    modifiedAt:             now,
  });
};

/** POST /IndustryBilling/Create */
const createBilling = (industryId, planId, baseAmount, gstAmount, totalAmount, billingType, gstPercent) => {
  const now     = new Date();
  const endDate = new Date(now);
  if (billingType === "MONTHLY") endDate.setMonth(endDate.getMonth() + 1);
  else                            endDate.setFullYear(endDate.getFullYear() + 1);

  return instance.post("/IndustryBilling/Create", {
    industryId:    Number(industryId),
    planId:        Number(planId),
    invoiceNumber: `INV-${dayjs(now).format("YYYYMMDD")}-${Math.floor(1000 + Math.random() * 9000)}`,
    billDate:      now.toISOString(),
    totalItems:    1,
    totalQty:      1,
    totalAmount:   Number(totalAmount),
    startDate:     now.toISOString(),
    endDate:       endDate.toISOString(),
    gst:           Number(gstPercent),   // ← GST % stored in billing record
    discount:      0,
    discountType:  "AMOUNT",
    billingType:   "NEW",
    roundOff:      0,
    createdBy:     "1",
    createdAt:     now.toISOString(),
    details: [{
      industryBillDetailId: 0,
      item:                 "New Subscription",
      qty:                  1,
      amount:               Number(totalAmount),
    }],
  });
};

/* ─────────────────────────────────────────────────────────────
   GST helpers
───────────────────────────────────────────────────────────── */

/**
 * Given a list of selected feature objects, pick the highest gstPercent.
 * (You can change this logic to average or sum if needed.)
 */
const resolveGstPercent = (selectedFeatures = []) =>
  selectedFeatures.reduce((max, f) => Math.max(max, Number(f.gstPercent ?? 0)), 0);

/** Returns { basePrice, gstAmount, totalAmount } all rounded to 2 dp */
const computePricing = (basePrice, gstPercent) => {
  const base   = Number(basePrice)  || 0;
  const pct    = Number(gstPercent) || 0;
  const gstAmt = parseFloat(((base * pct) / 100).toFixed(2));
  const total  = parseFloat((base + gstAmt).toFixed(2));
  return { basePrice: base, gstAmount: gstAmt, totalAmount: total };
};

/* ─────────────────────────────────────────────────────────────
   Sub-component: Price Breakdown card
───────────────────────────────────────────────────────────── */
const PriceBreakdown = ({ basePrice, gstPercent, billingType }) => {
  const { gstAmount, totalAmount } = computePricing(basePrice, gstPercent);
  const period = billingType === "MONTHLY" ? "month" : "year";
  const hasGst = gstPercent > 0;

  return (
    <div style={S.priceBox}>
      {/* Base price row */}
      <div style={S.priceRow}>
        <span style={S.priceLabel}>Base Price</span>
        <span style={S.priceValue}>₹{basePrice.toFixed(2)} / {period}</span>
      </div>

      {/* GST row — only shown when gst > 0 */}
      {hasGst && (
        <div style={S.priceRow}>
          <span style={S.priceLabel}>
            GST ({gstPercent}%)
            <span style={S.gstTag}>IGST</span>
          </span>
          <span style={{ ...S.priceValue, color: "#f97316" }}>
            + ₹{gstAmount.toFixed(2)}
          </span>
        </div>
      )}

      {/* Divider */}
      <div style={S.priceDivider} />

      {/* Total row */}
      <div style={{ ...S.priceRow, marginBottom: 0 }}>
        <span style={S.priceTotalLabel}>
          Total Amount
          {!hasGst && <span style={S.exemptTag}>GST Exempt</span>}
        </span>
        <span style={S.priceTotalValue}>₹{totalAmount.toFixed(2)} / {period}</span>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────── */
const CreateIndustry = ({ isTrial = false }) => {
  const [form]         = Form.useForm();
  const navigate       = useNavigate();
  const location       = useLocation();

  const email = location.state?.email || localStorage.getItem("verifiedEmail") || "";

  const [billingType,    setBillingType]    = useState("MONTHLY");
  const [plans,          setPlans]          = useState([]);   // raw feature list from API
  const [selectedPlan,   setSelectedPlan]   = useState(null);
  const [plansLoading,   setPlansLoading]   = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  /* clouds */
  const clouds = useMemo(() =>
    [...Array(8)].map(() => ({
      width:             `${Math.random() * 150 + 80}px`,
      height:            `${Math.random() * 60 + 40}px`,
      top:               `${Math.random() * 100}%`,
      left:              `${-20 - Math.random() * 20}%`,
      animationDuration: `${20 + Math.random() * 30}s`,
      animationDelay:    `${Math.random() * 10}s`,
    })), []
  );

  /* load Razorpay script */
  useEffect(() => {
    const s  = document.createElement("script");
    s.src    = "https://checkout.razorpay.com/v1/checkout.js";
    s.async  = true;
    document.body.appendChild(s);
    return () => document.body.removeChild(s);
  }, []);

  /* fetch features (plans) */
  useEffect(() => {
    (async () => {
      try {
        setPlansLoading(true);
        const res    = await instance.get("/Feature/GetAllData");
        const mapped = res.data.map((p) => ({
          featureId:    p.featureId,
          planId:       p.featureId,       // kept for backward compat
          name:         p.featureName,
          monthlyPrice: Number(p.monthlyPrice),
          yearlyPrice:  Number(p.yearlyPrice),
          gstPercent:   Number(p.gstPercent ?? 0),  // ← GST from Feature table
        }));
        setPlans(mapped);
        if (mapped.length > 0) {
          setSelectedPlan(mapped[0]);
          form.setFieldsValue({ planId: mapped[0].featureId });
        }
      } catch {
        message.error("Failed to load plans");
      } finally {
        setPlansLoading(false);
      }
    })();
  }, []);

  /* ── Derived pricing ── */
  const basePrice  = billingType === "MONTHLY"
    ? (selectedPlan?.monthlyPrice ?? 0)
    : (selectedPlan?.yearlyPrice  ?? 0);

  const gstPercent = resolveGstPercent(selectedPlan ? [selectedPlan] : []);
  const { gstAmount, totalAmount } = computePricing(basePrice, gstPercent);

  /* ── Shared post-setup steps ── */
  const runPostSetup = async (industryId) => {
    const todayISO = new Date().toISOString();

    await instance.post("/Role", {
      roleId: 0, industryId, roleName: "Admin",
      description: "Admin role", isActive: true, createdDate: todayISO,
    });

    const deptRes = await instance.post("/Department", {
      departmentId: 0, industryId, departmentName: "Administration",
      departmentCode: "ADMIN", isActive: true, createdDate: todayISO,
    });
    const departmentId = deptRes.data?.departmentId || 0;

    await instance.post("/Designation", {
      designationId: 0, industryId, designationName: "Administrator",
      departmentId, level: "1", isActive: true,
    });

    await Promise.all(
      [
        { typeName: "Lead",     typeCode: "LEAD" },
        { typeName: "Supplier", typeCode: "SUPPLIER" },
        { typeName: "Customer", typeCode: "CUSTOMER" },
        { typeName: "Client",   typeCode: "CLIENT" },
      ].map((ct) =>
        instance.post("/ContactType", {
          industryId, typeName: ct.typeName, typeCode: ct.typeCode,
          isActive: true, createdBy: "0",
        }).catch(() => {})
      )
    );

    await Promise.all(
      [
        { unitName: "Piece",    unitCode: "PCS", description: "Piece" },
        { unitName: "Box",      unitCode: "BOX", description: "Box" },
        { unitName: "Kilogram", unitCode: "KG",  description: "KG" },
        { unitName: "Gram",     unitCode: "GM",  description: "Gram" },
      ].map((u) =>
        instance.post("/Unit", {
          industryId, unitName: u.unitName, unitCode: u.unitCode,
          description: u.description, createdBy: "0",
        }).catch(() => {})
      )
    );

    await instance.post("/LeadStatus", {
      industryId, leadStatusName: "New", isActive: true, createdBy: "0",
    }).catch(() => {});

    await Promise.all(
      [
        { statusCode: "UNPAID",       statusName: "Unpaid" },
        { statusCode: "PAID",         statusName: "Paid" },
        { statusCode: "PARTIAL_PAID", statusName: "Partial Paid" },
      ].map((s) =>
        instance.post("/InvoiceStatus/Create", {
          industryId, statusCode: s.statusCode, statusName: s.statusName,
          createdDate: todayISO, createdBy: 0,
        }).catch(() => {})
      )
    );

    await Promise.all(
      [
        { statusCode: "UNPAID", statusName: "Unpaid" },
        { statusCode: "PAID",   statusName: "Paid" },
      ].map((s) =>
        instance.post("/QuotationStatus/post", {
          quotationStatusId: 0, industryId, statusCode: s.statusCode,
          statusName: s.statusName, isActive: true, createdDate: todayISO,
          createdBy: 0, modifiedDate: todayISO, modifiedBy: 0,
        }).catch(() => {})
      )
    );

    await Promise.all(
      ["Unpaid", "Paid"].map((name) =>
        instance.post("/SalesOrderPaymentStatus", {
          industryId, paymentName: name, createdBy: 0,
        }).catch(() => {})
      )
    );

    await Promise.all(
      ["Unpaid", "Partial", "Paid", "Overdue"].map((name) =>
        instance.post("/PaymentStatus", {
          industryId, statusName: name, createdBy: 0,
        }).catch(() => {})
      )
    );

    const COMMON_TERMS = `1. Prices are subject to change without prior notice.\n2. Taxes will be charged as applicable.\n3. Payment should be made as per agreed terms.\n4. Goods once sold will not be taken back or exchanged.\n5. All disputes are subject to local jurisdiction.`;
    const RECORD_PAYMENT_TERMS = `1. Payment once recorded cannot be modified without approval.\n2. Please verify the amount before confirming payment.\n3. Payment reference number must be provided for tracking.\n4. Partial payments will be adjusted against outstanding balance.\n5. All payment records are subject to audit and verification.`;
    const PURCHASE_RAISE_TERMS = `1. Purchase Raise is subject to management approval.\n2. Prices and availability may change at the time of purchase.\n3. Quantity once approved cannot be modified without authorization.\n4. Purchase Raise does not guarantee immediate procurement.\n5. All requests must follow company procurement policy.`;

    const termsTypeDefinitions = [
      { typeName: "Quotation",      content: COMMON_TERMS },
      { typeName: "SalesOrder",     content: COMMON_TERMS },
      { typeName: "Invoice",        content: COMMON_TERMS },
      { typeName: "Purchase",       content: COMMON_TERMS },
      { typeName: "Record Payment", content: RECORD_PAYMENT_TERMS },
      { typeName: "Purchase Raise", content: PURCHASE_RAISE_TERMS },
    ];

    for (const { typeName, content } of termsTypeDefinitions) {
      try {
        const res = await instance.post("/TermsType", {
          termstypeName: typeName, industryId, createdBy: "0",
        });
        const termsTypeId =
          res?.data?.termsTypeId || res?.data?.id ||
          res?.data?.data?.id    || res?.data?.result?.id;
        if (termsTypeId) {
          await instance.post("/TermsAndCondition", {
            industryId, termsTypeId, termsContent: content,
            isDefault: true, createdBy: "0",
          });
        }
      } catch {}
    }

    await Promise.all(
      [
         { projectStatusName: "Pending", statusCode: "pending" },
        { projectStatusName: "Not Started", statusCode: "NOT_STARTED" },
        { projectStatusName: "In Progress", statusCode: "IN_PROGRESS" },
        { projectStatusName: "On Hold",     statusCode: "ON_HOLD" },
        { projectStatusName: "Completed",   statusCode: "COMPLETED" },
        { projectStatusName: "Cancelled",   statusCode: "CANCELLED" },
      ].map((ps) =>
        instance.post("/ProjectStatus", {
          industryId, projectStatusName: ps.projectStatusName,
          statusCode: ps.statusCode, createdBy: "0",
        }).catch(() => {})
      )
    );

    await Promise.all(
      ["Pending", "Hold", "In Progress", "Completed"].map((name) =>
        instance.post("/TasksStatus/Create", {
          industryId, statusName: name, isActive: true,
          createdBy: 0, createdAt: todayISO,
        }).catch(() => {})
      )
    );

    await Promise.all(
      ["Low", "Medium", "High"].map((name) =>
        instance.post("/TasksPriority/Create", {
          industryId, priorityName: name, isActive: true,
          createdBy: 0, createdAt: todayISO,
        }).catch(() => {})
      )
    );
  };

  /* ── Razorpay popup ── */
  const openRazorpay = ({ orderId, industryId, subId, industryName, planId, featureId }) => {
    if (!window.Razorpay) {
      message.error("Payment gateway not loaded. Please refresh.");
      setPaymentLoading(false);
      return;
    }

    const rzp = new window.Razorpay({
      key:         "rzp_live_Rxp2dWS2xG0dvZ",
      amount:      Math.round(totalAmount * 100),  // Razorpay wants paise (int)
      currency:    "INR",
      name:        "Industry Subscription",
      description: `${selectedPlan.name} — ${billingType === "MONTHLY" ? "Monthly" : "Yearly"}${gstPercent > 0 ? ` (incl. ${gstPercent}% GST)` : ""}`,
      order_id:    orderId,
      theme:       { color: "#6BB6D6" },

      handler: async (response) => {
        try {
          /* 1. Verify payment */
          const verifyRes     = await verifyPayment(response, industryId, totalAmount);
          const paymentStatus = verifyRes?.data?.success === false ? "Failed" : "Paid";

          if (paymentStatus !== "Paid") {
            message.error("Payment verification failed. Please try again.");
            setPaymentLoading(false);
            return;
          }

          /* 2. Update subscription → Paid */
          await updateSubscription(subId, industryId, planId, billingType, totalAmount);

          /* 3. Create billing record — now passes GST details */
          await createBilling(
            industryId, planId,
            basePrice, gstAmount, totalAmount,
            billingType, gstPercent
          );

          /* 4. Run post-setup */
          await runPostSetup(industryId);

          /* 5. Save session */
          localStorage.setItem("industryId",             String(industryId));
          localStorage.setItem("industryName",           industryName);
          localStorage.setItem("industrySubscriptionId", String(subId));
          localStorage.setItem("planId",                 String(planId));
          localStorage.setItem("planName",               selectedPlan.name);

          message.success("Payment successful! Please complete your industry profile.");
          setPaymentLoading(false);

          navigate("/static/industryprofile", {
            state: { email, industryId, industrySubscriptionId: subId, planId },
          });
        } catch (err) {
          console.error("Post-payment error:", err);
          message.error(err?.response?.data?.message || "Payment processing failed.");
          setPaymentLoading(false);
        }
      },

      modal: {
        ondismiss: () => {
          message.warning("Payment cancelled.");
          setPaymentLoading(false);
        },
      },
    });

    rzp.open();
  };

  /* ── Form submit ── */
  const handleSubmit = async (values) => {
    if (!selectedPlan) { message.warning("Please select a plan"); return; }

    const allFields    = form.getFieldsValue(true);
    const industryName = (values.industryName || allFields.industryName || "").trim();

    if (!industryName) {
      message.warning("Please enter industry name");
      return;
    }

    setPaymentLoading(true);

    try {
      /* 1. Create Industry */
      const slug             = industryName.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
      const industryFormData = new FormData();
      industryFormData.append("IndustryName", industryName);
      industryFormData.append("IndustrySlug", slug);
      industryFormData.append("Email",        email.trim().toLowerCase());

      const industryRes = await instance.post("/Industry", industryFormData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const industryId = industryRes.data.industryId;

      /* 2. Create Subscription */
      const subRes = await createSubscription(industryId, selectedPlan.planId, billingType, isTrial);
      const subId  = subRes.data.id;

      if (!subId) {
        message.error("Failed to create subscription. Please try again.");
        setPaymentLoading(false);
        return;
      }

      /* ── TRIAL FLOW ── */
      if (isTrial) {
        message.loading({ content: "Activating trial...", key: "paymentProcess" });
        await runPostSetup(industryId);
        localStorage.setItem("industryId",             String(industryId));
        localStorage.setItem("industryName",           industryName);
        localStorage.setItem("industrySubscriptionId", String(subId));
        message.success({ content: "Trial activated!", key: "paymentProcess" });
        navigate("/static/industryprofile", {
          state: { email, industryId, industrySubscriptionId: subId },
        });
        return;
      }

      /* ── PAID FLOW ── */

      /* 3. Store session early */
      localStorage.setItem("industry", JSON.stringify({
        industryId, industryName, industrySlug: slug,
        planId: selectedPlan.planId, planName: selectedPlan.name,
        industrySubscriptionId: subId,
      }));

      /* 4. Create Razorpay order — send featureId + totalAmount (with GST) */
      const orderRes = await createPaymentOrder(
        industryId,
        totalAmount,                       // ← total WITH gst
        [selectedPlan.featureId],          // ← featureIds array
      );
      const orderId = orderRes.data?.orderId;

      if (!orderId) {
        message.error("Failed to create payment order.");
        setPaymentLoading(false);
        return;
      }

      /* 5. Open Razorpay */
      openRazorpay({
        orderId,
        industryId,
        subId,
        industryName,
        planId:    selectedPlan.planId,
        featureId: selectedPlan.featureId,
      });

    } catch (err) {
      console.error("Create industry error:", err);
      message.error(err?.response?.data?.message || "Failed to create industry");
      setPaymentLoading(false);
    }
  };

  /* ── Render ── */
  return (
    <div style={S.container}>

      {/* Clouds */}
      <div style={S.cloudsContainer}>
        {clouds.map((c, i) => <div key={i} style={{ ...S.cloud, ...c }} />)}
      </div>

      {/* Card */}
      <div style={S.cardWrapper}>
        <div style={S.card}>

          <h1 style={S.title}>Complete Registration</h1>
          <p style={S.subtitle}>
            {isTrial ? "Start your 30-day free trial" : "Choose a plan and name your industry"}
          </p>

          {plansLoading ? (
            <div style={{ textAlign: "center", padding: "60px 0" }}>
              <Spin indicator={<LoadingOutlined style={{ fontSize: 32, color: "#6BB6D6" }} spin />} />
            </div>
          ) : (
            <Form form={form} layout="vertical" onFinish={handleSubmit}>

              {/* Billing toggle */}
              {!isTrial && (
                <div style={{ display: "flex", justifyContent: "center", margin: "20px 0 24px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: billingType === "MONTHLY" ? 600 : 400, color: billingType === "MONTHLY" ? "#2C4A5E" : "#9CA3AF" }}>
                      Monthly
                    </span>
                    <button
                      type="button"
                      disabled={paymentLoading}
                      onClick={() => setBillingType(b => b === "MONTHLY" ? "YEARLY" : "MONTHLY")}
                      style={{ width: 46, height: 22, borderRadius: 13, background: billingType === "YEARLY" ? "#6BB6D6" : "#D1D5DB", border: "none", cursor: paymentLoading ? "not-allowed" : "pointer", position: "relative", transition: "background 0.3s", opacity: paymentLoading ? 0.6 : 1 }}
                    >
                      <div style={{ position: "absolute", top: 2, left: billingType === "YEARLY" ? 28 : 2, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.3s cubic-bezier(0.4,0,0.2,1)", boxShadow: "0 2px 4px rgba(0,0,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {billingType === "MONTHLY"
                          ? <CalendarOutlined style={{ fontSize: 10, color: "#9CA3AF" }} />
                          : <CheckCircleOutlined style={{ fontSize: 10, color: "#6BB6D6" }} />}
                      </div>
                    </button>
                    <div style={{ position: "relative" }}>
                      <span style={{ fontSize: 13, fontWeight: billingType === "YEARLY" ? 600 : 400, color: billingType === "YEARLY" ? "#2C4A5E" : "#9CA3AF" }}>
                        Yearly
                      </span>
                      {billingType === "YEARLY" && (
                        <span style={{ position: "absolute", top: -18, right: -42, background: "#52c41a", color: "#fff", fontSize: 9, padding: "2px 5px", borderRadius: 3, fontWeight: 700, whiteSpace: "nowrap" }}>
                          SAVE 17%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Plan + Industry Name */}
              <Row gutter={16}>
                {!isTrial && (
                  <Col xs={24} md={12}>
                    <Form.Item label={<span style={S.label}>Plan</span>} name="planId" rules={[{ required: true, message: "Select a plan" }]}>
                      <Select
                        size="large"
                        disabled={paymentLoading}
                        onChange={(v) => setSelectedPlan(plans.find(p => p.featureId === v))}
                      >
                        {plans.map((p) => (
                          <Select.Option key={p.featureId} value={p.featureId}>
                            {p.name} — ₹{billingType === "MONTHLY" ? p.monthlyPrice : p.yearlyPrice}/{billingType === "MONTHLY" ? "mo" : "yr"}
                            {p.gstPercent > 0 ? ` (+${p.gstPercent}% GST)` : ""}
                          </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                )}
                <Col xs={24} md={isTrial ? 24 : 12}>
                  <Form.Item label={<span style={S.label}>Industry Name</span>} name="industryName" rules={[{ required: true, message: "Enter industry name" }]}>
                    <Input size="large" placeholder="Your industry name" disabled={paymentLoading} style={S.antInput} />
                  </Form.Item>
                </Col>
              </Row>

              {/* ── GST Price Breakdown ─────────────────────────────── */}
              {!isTrial && selectedPlan && (
                <PriceBreakdown
                  basePrice={basePrice}
                  gstPercent={gstPercent}
                  billingType={billingType}
                />
              )}

              {/* Trial total */}
              {isTrial && (
                <div style={S.priceBox}>
                  <div style={{ ...S.priceRow, marginBottom: 0 }}>
                    <span style={S.priceTotalLabel}>Total Amount</span>
                    <span style={{ ...S.priceTotalValue, color: "#16a34a" }}>Free Trial (30 days)</span>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <Button disabled={paymentLoading} onClick={() => navigate("/login")} style={S.backBtn}>
                  Back
                </Button>
                <Button type="primary" htmlType="submit" loading={paymentLoading} style={S.payBtn}>
                  {paymentLoading
                    ? (isTrial ? "Activating..." : "Processing...")
                    : (isTrial ? "Start Free Trial →" : "Continue to Payment")}
                </Button>
              </div>

            </Form>
          )}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
        @keyframes floatCloud { 0% { transform: translateX(0); } 100% { transform: translateX(calc(100vw + 200px)); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   Styles
───────────────────────────────────────────────────────────── */
const S = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(180deg, #E3F4FF 0%, #C5E7F5 100%)",
    display: "flex", alignItems: "center", justifyContent: "center",
    position: "relative", overflow: "hidden", padding: "60px 20px",
    fontFamily: "'Poppins', sans-serif",
  },
  cloudsContainer: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    overflow: "hidden", zIndex: 0, pointerEvents: "none",
  },
  cloud: {
    position: "absolute",
    background: "rgba(255, 255, 255, 0.5)",
    borderRadius: "100px", opacity: 0.6,
    animation: "floatCloud linear infinite",
  },
  cardWrapper: {
    position: "relative", zIndex: 1, width: "100%", maxWidth: "680px",
    animation: "slideUp 0.8s ease-out",
  },
  card: {
    background: "rgba(255, 255, 255, 0.95)",
    borderRadius: "20px", padding: "32px 36px",
    boxShadow: "0 20px 60px rgba(107, 182, 214, 0.2)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(168, 216, 240, 0.3)",
    fontFamily: "'Poppins', sans-serif",
  },
  title: {
    fontSize: "26px", fontWeight: 700, textAlign: "center",
    color: "#2C4A5E", marginBottom: 6, fontFamily: "'Poppins', sans-serif",
  },
  subtitle: {
    textAlign: "center", color: "#5A8BA5", fontSize: 14,
    marginBottom: 4, fontFamily: "'Poppins', sans-serif",
  },
  label: { color: "#2C4A5E", fontWeight: 500, fontSize: 14, fontFamily: "'Poppins', sans-serif" },
  antInput: { border: "2px solid #A8D8F0", borderRadius: 10, fontFamily: "'Poppins', sans-serif", color: "#2C4A5E" },

  /* Price breakdown box */
  priceBox: {
    background: "rgba(168, 216, 240, 0.10)",
    border: "1px solid rgba(168, 216, 240, 0.45)",
    borderRadius: 12, padding: "14px 18px", marginBottom: 20,
    fontFamily: "'Poppins', sans-serif",
  },
  priceRow: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    marginBottom: 8,
  },
  priceLabel: { color: "#5A8BA5", fontSize: 13, display: "flex", alignItems: "center", gap: 6 },
  priceValue: { fontWeight: 500, fontSize: 13, color: "#2C4A5E" },
  priceDivider: { borderTop: "1px dashed rgba(168, 216, 240, 0.7)", margin: "8px 0" },
  priceTotalLabel: { color: "#2C4A5E", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", gap: 6 },
  priceTotalValue: { fontWeight: 700, fontSize: 15, color: "#2C4A5E" },
  gstTag: {
    background: "#fff7ed", border: "1px solid #fed7aa",
    color: "#c2410c", fontSize: 9, fontWeight: 700, padding: "1px 5px",
    borderRadius: 3, letterSpacing: "0.03em",
  },
  exemptTag: {
    background: "#f0fdf4", border: "1px solid #bbf7d0",
    color: "#15803d", fontSize: 9, fontWeight: 700, padding: "1px 5px",
    borderRadius: 3, letterSpacing: "0.03em",
  },

  backBtn: {
    borderRadius: 10, border: "2px solid #A8D8F0",
    color: "#5A8BA5", fontWeight: 600, fontFamily: "'Poppins', sans-serif", background: "transparent",
  },
  payBtn: {
    borderRadius: 10,
    background: "linear-gradient(135deg, #A8D8F0 0%, #6BB6D6 100%)",
    border: "none", fontWeight: 600, fontFamily: "'Poppins', sans-serif",
    boxShadow: "0 4px 12px rgba(168, 216, 240, 0.4)", color: "#fff",
  },
};

export default CreateIndustry;