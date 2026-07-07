import React, { useState, useEffect } from "react";
import { Form, Input, Button, message, Divider, Tag, Typography } from "antd";
import {
  CheckCircleFilled,
  UserOutlined,
  DatabaseOutlined,
  CalendarOutlined,
  ArrowRightOutlined,
  ThunderboltFilled,
} from "@ant-design/icons";
import instance from "../Axios";
import { useNavigate } from "react-router-dom";

const { Text, Title } = Typography;

const createSubscription = async (
  industryId,
  selectedFeatureIds,
  billingType,
  isTrial = false,
) => {
  const now = new Date();
  const endDate = new Date(now);
  if (billingType === "MONTH") endDate.setMonth(endDate.getMonth() + 1);
  else endDate.setFullYear(endDate.getFullYear() + 1);
  const trialEnd = new Date(now);
  trialEnd.setDate(trialEnd.getDate() + 30);

  const subRes = await instance.post("/IndustrySubscription", {
    industryId: Number(industryId),
    featureIds: selectedFeatureIds,
    subscriptionType: billingType === "MONTH" ? "MONTH" : "YEAR",
    amountPaid: 0,
    isTrial,
    trialStartDate: isTrial ? now.toISOString() : null,
    trialEndDate: isTrial ? trialEnd.toISOString() : null,
    startDate: now.toISOString(),
    endDate: isTrial ? trialEnd.toISOString() : endDate.toISOString(),
    paymentStatus: isTrial ? "SUCCESS" : "PENDING",
    isActiveSubscription: isTrial,
    createdBy: 1,
  });

  await Promise.all(
    selectedFeatureIds.map((featureId) =>
      instance
        .post("/IndustryFeature", {
          industryId: Number(industryId),
          featureId,
          isEnabled: true,
          createdAt: now.toISOString(),
          createdBy: 1,
        })
        .catch((e) => {
          const msg = (e?.response?.data?.message || "").toLowerCase();
          if (msg.includes("already mapped")) {
            // Already exists — safe to skip
            return;
          }
          console.warn("IndustryFeature insert failed:", featureId, e?.response?.data);
        }),
    ),
  );

  return subRes;
};

// ── Existing industry: add new feature(s) and/or renew the plan ──
// Creates one IndustrySubscription record covering the *full* newly
// selected set (existing + new features, so renewal date/amount stays in
// sync), then ensures an IndustryFeature row exists for any brand-new
// feature only — existing ones are left untouched.
const addFeaturesOrRenew = async (
  industryId,
  selectedFeatureIds,
  newFeatureIds,
  billingType,
) => {
  const now = new Date();
  const endDate = new Date(now);
  if (billingType === "MONTH") endDate.setMonth(endDate.getMonth() + 1);
  else endDate.setFullYear(endDate.getFullYear() + 1);

  const subRes = await instance.post("/IndustrySubscription", {
    industryId: Number(industryId),
    featureIds: selectedFeatureIds,
    subscriptionType: billingType === "MONTH" ? "MONTH" : "YEAR",
    amountPaid: 0,
    isTrial: false,
    trialStartDate: null,
    trialEndDate: null,
    startDate: now.toISOString(),
    endDate: endDate.toISOString(),
    paymentStatus: "PENDING",
    isActiveSubscription: false,
    createdBy: 1,
  });

  // Only brand-new features need an IndustryFeature row created;
  // features the industry already owns are left exactly as they are.
  await Promise.all(
    newFeatureIds.map((featureId) =>
      instance
        .post("/IndustryFeature", {
          industryId: Number(industryId),
          featureId,
          isEnabled: true,
          createdAt: now.toISOString(),
          createdBy: 1,
        })
        .catch((e) =>
          console.warn(
            "IndustryFeature insert failed:",
            featureId,
            e?.response?.data,
          ),
        ),
    ),
  );

  return subRes;
};

const activateSubscription = (
  subId,
  industryId,
  selectedFeatureIds,
  billingType,
  totalAmount,
) => {
  const now = new Date();
  const endDate = new Date(now);
  if (billingType === "MONTH") endDate.setMonth(endDate.getMonth() + 1);
  else endDate.setFullYear(endDate.getFullYear() + 1);
  return instance.put(`/IndustrySubscription/${subId}`, {
    industrySubscriptionId: Number(subId),
    industryId: Number(industryId),
    featureIds: selectedFeatureIds,
    subscriptionType: billingType === "MONTH" ? "MONTH" : "YEAR",
    amountPaid: Number(totalAmount),
    isTrial: false,
    trialStartDate: null,
    trialEndDate: null,
    startDate: now.toISOString(),
    endDate: endDate.toISOString(),
    paymentStatus: "SUCCESS",
    isActiveSubscription: true,
    modifiedAt: now.toISOString(),
    modifiedBy: 1,
  });
};

const createPaymentOrder = (industryId, featureIds, amount) => {
  const payload = {
    industryId: Number(industryId),
    featureIds,
    amount: Number(amount),
  };
  return instance.post("/Razorpay/create-order", payload);
};

const verifyPayment = (response, industryId, subId, amount) => {
  const payload = {
    razorpayOrderId: response.razorpay_order_id,
    razorpayPaymentId: response.razorpay_payment_id,
    razorpaySignature: response.razorpay_signature,
    industryId: Number(industryId),
    industrySubscriptionId: Number(subId),
    amountPaid: Number(amount),
    currency: "INR",
    createdAt: new Date().toISOString(),
  };

  console.log("VerifyAndCapture payload:", payload);

  return instance.post("/Razorpay/VerifyAndCapture", payload);
};

// Normalizes the handful of response shapes our API returns
// ({ data: [...] }, { result: [...] }, or a bare array).
const getListFromResponse = (res) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.result)) return d.result;
  if (Array.isArray(d?.items)) return d.items;
  if (Array.isArray(d?.value)) return d.value;
  return [];
};

// ── Mid-session feature purchase: grant the buying admin's own role
// access to whatever screens the newly-purchased feature(s) unlock.
// Mirrors exactly what Employee.jsx does when an admin edits their own
// permissions — fetch the full employee record, merge in the new
// screenIds, PUT it back, then refresh localStorage("screenAccesses")
// and fire "screenAccessUpdated" so the Sidebar re-renders immediately
// without requiring a logout/login.
const syncScreenAccessForNewFeatures = async (newFeatureIds = []) => {
  const cleanFeatureIds = (newFeatureIds || []).map(Number).filter(Boolean);
  if (cleanFeatureIds.length === 0) return;

  const employeeId = localStorage.getItem("employeeId");
  const roleId = localStorage.getItem("roleId");
  const industryId = localStorage.getItem("industryId");
  if (!employeeId || !roleId || !industryId) return;

  // 1) Which screens does each newly purchased feature unlock?
  const screenResults = await Promise.all(
    cleanFeatureIds.map((fid) =>
      instance
        .get(`/FeatureScreenAccess/GetByFeatureId/${fid}`)
        .then(getListFromResponse)
        .catch(() => []),
    ),
  );
  const newScreenIds = Array.from(
    new Set(
      screenResults
        .flat()
        .filter((s) => s.isActive !== false)
        .map((s) => Number(s.screenId)),
    ),
  );
  if (newScreenIds.length === 0) return;

  // 2) Fetch the buying admin's current full employee record so the
  // PUT below doesn't blank out anything they haven't touched.
  const empRes = await instance.get(`/EmployeeDynamic/${employeeId}`);
  const emp = empRes.data;
  const employeeRead = emp.employeeRead || emp;
  const existingFields = (emp.fields || []).map((f) => ({
    employeeFieldId: f.employeeFieldId,
    fieldValue: f.fieldValue,
  }));
  const existingScreenIds = (emp.screenAccess || []).map((sa) =>
    Number(sa.screenId),
  );

  const mergedScreenIds = Array.from(
    new Set([...existingScreenIds, ...newScreenIds]),
  );
  // Nothing new to add for this role (e.g. another admin already has it).
  if (mergedScreenIds.length === existingScreenIds.length) return;

  const now = new Date().toISOString();
  const screenAccessIds = mergedScreenIds.map((screenId) => ({
    roleId: Number(roleId),
    screenId,
    isActive: true,
    createdAt: now,
    createdBy: Number(employeeId),
  }));

  // 3) Persist — same endpoint/shape Employee.jsx uses for permission edits.
  await instance.put(`/EmployeeDynamic/${employeeId}`, {
    industryId: Number(industryId),
    employeeName: employeeRead.employeeName || "",
    email: employeeRead.email || "",
    phoneNumber: employeeRead.phoneNumber || "",
    password: "",
    roleId: Number(roleId),
    departmentId: Number(employeeRead.departmentId) || 0,
    designationId: Number(employeeRead.designationId) || 0,
    dateOfJoining: employeeRead.dateOfJoining || null,
    dateOfBirth: employeeRead.dateOfBirth || null,
    employeeCode: employeeRead.employeeCode || "",
    createdBy: Number(employeeId),
    fields: existingFields,
    screenAccessIds,
  });

  // 4) Resolve screenName for the newly added ids so localStorage stays
  // in the exact { screenId, screenName } shape the rest of the app reads.
  let screenNameMap = {};
  try {
    const namesRes = await instance.get(
      `/EmployeeScreenAccess/GetByIndustryId/${industryId}`,
    );
    getListFromResponse(namesRes).forEach((item) => {
      if (item.screenId && item.screenName) {
        screenNameMap[Number(item.screenId)] = item.screenName;
      }
    });
  } catch {
    /* best effort — fall back to whatever names we already have */
  }

  const existingScreenAccesses =
    JSON.parse(localStorage.getItem("screenAccesses") || "[]") || [];
  existingScreenAccesses.forEach((sa) => {
    if (sa.screenId && sa.screenName) {
      screenNameMap[Number(sa.screenId)] = sa.screenName;
    }
  });

  const updatedScreenAccesses = mergedScreenIds.map((screenId) => ({
    screenId,
    screenName: screenNameMap[screenId] || "",
  }));

  localStorage.setItem("screenAccesses", JSON.stringify(updatedScreenAccesses));
  window.dispatchEvent(new Event("screenAccessUpdated"));
  window.dispatchEvent(
    new StorageEvent("storage", {
      key: "screenAccesses",
      newValue: JSON.stringify(updatedScreenAccesses),
      url: window.location.href,
      storageArea: localStorage,
    }),
  );
};

const IndustryCreate = ({
  onClose = () => {},
  isTrial = false,
  isUpgrade = false,
}) => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [pricingState, setPricingState] = useState(null);

  useEffect(() => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
    return () => {
      if (document.body.contains(s)) document.body.removeChild(s);
    };
  }, []);

  useEffect(() => {
    const raw =
      sessionStorage.getItem("pricingState") ||
      localStorage.getItem("pricingState");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setPricingState(parsed);

        // Existing, logged-in industry adding a feature / renewing —
        // pre-fill their known details so they don't re-enter them.
        if (isUpgrade || parsed.isUpgrade) {
          const existingName =
            parsed.industryName || localStorage.getItem("industryName") || "";
          const existingEmail =
            localStorage.getItem("setupEmail") ||
            localStorage.getItem("email") ||
            "";
          form.setFieldsValue({
            industryName: existingName,
            email: existingEmail,
          });
        }
      } catch (err) {
        console.error("Failed to parse pricingState:", err);
      }
    }
    // ── Clear stale email from previous attempt ──
    sessionStorage.removeItem("verifiedEmail");
  }, [isUpgrade, form]);

  const openRazorpay = ({
    orderId,
    industryId,
    subId,
    featureNames,
    billingType,
    backendTotal,
    email,
    isUpgrade: isUpgradePayment = false,
    newFeatureIds = [],
  }) => {
    if (!window.Razorpay) {
      message.error("Payment gateway not loaded. Please refresh.");
      setPaymentLoading(false);
      return;
    }
    const amountPaise = Math.round(Number(backendTotal) * 100);
    const rzp = new window.Razorpay({
      key: "rzp_live_T4fUG1MycxrOCp",
      amount: amountPaise,
      currency: "INR",
      name: "Industry Subscription",
      description: `${featureNames.join(", ")} — ${pricingState?.billing === "yearly" ? "Yearly" : "Monthly"}`,
      order_id: orderId,
      theme: { color: "#8c52ff" },
      handler: async (response) => {
        try {
           console.log("====== RAZORPAY RESPONSE ======");
            console.log("Order ID:", response.razorpay_order_id);
            console.log("Payment ID:", response.razorpay_payment_id);
            console.log("Signature:", response.razorpay_signature);
            console.log("Industry ID:", industryId);
            console.log("Subscription ID:", subId);
            console.log("Amount:", backendTotal);
          message.loading({
            content: "Verifying payment...",
            key: "paymentProcess",
          });
          await verifyPayment(response, industryId, subId, backendTotal);
          // ✅ activateSubscription removed — backend's VerifyAndCapture already updates the subscription

          try {
            const todayISO = new Date().toISOString();
            const featureLabel = isUpgradePayment && pricingState?.newFeatureNames?.length > 0
  ? pricingState.newFeatureNames.join(", ")
  : featureNames.join(", ");

            // The bill's coverage period should match the subscription's
            // actual duration (1 month / 1 year from today), not today's
            // date itself — otherwise this row reads as "expired" the
            // instant it's created.
            const billEndDate = new Date();
            if (billingType === "MONTH") {
              billEndDate.setMonth(billEndDate.getMonth() + 1);
            } else {
              billEndDate.setFullYear(billEndDate.getFullYear() + 1);
            }

            await instance.post("/IndustryBilling/Create", {
              industryBillingId: 0,
              industryId: Number(industryId),
              industrySubscriptionId: Number(subId),
              invoiceNumber: "",
              billDate: todayISO,
              startDate: todayISO,
              endDate: billEndDate.toISOString(),
              totalItems: 1,
              totalQty: 1,
              totalAmount: Number(backendTotal),
              gst: 0,
              discount: 0,
              discountType: "AMOUNT",
              billingType: isUpgradePayment ? "UPGRADE" : "NEW",
              roundOff: 0,
              createdBy: "0",
              details: [
                {
                  industryBillDetailId: 0,
                  item: featureLabel || "Subscription",
                  qty: 1,
                  amount: Number(backendTotal),
                },
              ],
            });
          } catch (billingErr) {
            console.warn(
              "Billing record creation failed:",
              billingErr?.response?.data,
            );
          }

          if (isUpgradePayment) {
            // Existing, already-logged-in industry — no provisioning,
            // no re-login. Refresh the feature list this session knows
            // about, grant the buying admin's role access to whatever
            // screens the new feature(s) unlock, then close the modal.
            const existingIds = (localStorage.getItem("featureIds") || "")
              .split(",")
              .map(Number)
              .filter(Boolean);
            const mergedIds = Array.from(
              new Set([...existingIds, ...newFeatureIds.map(Number)]),
            );
            localStorage.setItem("featureIds", mergedIds.join(","));
            localStorage.setItem("subscriptionId", String(subId));

            try {
              await syncScreenAccessForNewFeatures(newFeatureIds);
            } catch (syncErr) {
              // Non-fatal — the payment already succeeded. Worst case,
              // the new screens only appear after the next login.
              console.warn("Screen access sync failed:", syncErr);
            }

            message.success({
              content:
                newFeatureIds.length > 0
                  ? "Payment successful! Your new feature is now active."
                  : "Payment successful! Your plan has been renewed.",
              key: "paymentProcess",
            });

            // Wipe pricingState now that it's been used — a stale copy
            // left in localStorage is exactly what caused the
            // "selected Inventory but billed for CRM" bug.
            localStorage.removeItem("pricingState");
            sessionStorage.removeItem("pricingState");

            // Let the rest of the app (sidebar/navbar) know features changed.
            window.dispatchEvent(new Event("authChange"));
            setPaymentLoading(false);
            onClose();
            const now = new Date();
const newEndDate = new Date(now);
if (billingType === "MONTH") newEndDate.setMonth(newEndDate.getMonth() + 1);
else newEndDate.setFullYear(newEndDate.getFullYear() + 1);

const existingSubInfo = JSON.parse(localStorage.getItem("subscriptionInfo") || "{}");
localStorage.setItem("subscriptionInfo", JSON.stringify({
  ...existingSubInfo,
  isTrial: false,
  isActiveSubscription: true,
  startDate: now.toISOString(),
  endDate: newEndDate.toISOString(),
  paymentStatus: "SUCCESS",
  subscriptionId: subId,
}));
            navigate("/app/dashboard"); // take the user back into the app
            return;
          }

          sessionStorage.setItem("industryId", String(industryId));
          sessionStorage.setItem("subscriptionId", String(subId));
          sessionStorage.setItem("setupEmail", email);
          localStorage.removeItem("pricingState");
          sessionStorage.removeItem("pricingState");

          message.success({
            content: "Payment successful! Complete your setup now.",
            key: "paymentProcess",
          });
          navigate("/login", { state: { setupEmail: email } });
        } catch (err) {
          console.error("Post-payment setup failed:", err);
          message.error("Payment verification failed. Contact support.");
        } finally {
          setPaymentLoading(false);
        }
      },
      modal: {
        ondismiss: () => {
          message.warning("Payment cancelled");
          setPaymentLoading(false);
        },
      },
    });
    rzp.open();
  };



 const handleSubmit = async (values) => {
  if (!pricingState) {
    message.error("Pricing data not found. Please go back and select modules.");
    return;
  }
  if (!pricingState.selectedModules?.length) {
    message.warning("Please select at least one module from the pricing page.");
    return;
  }

  const effectiveIsUpgrade = isUpgrade || pricingState.isUpgrade;

  // ════════════════════════════════════════════════════════════════
  // PATH A — Existing, logged-in industry adding a feature / renewing.
  // Skips industry lookup/creation and skips brand-new-tenant setup;
  // only adds a subscription + any new IndustryFeature rows, then pays.
  // ════════════════════════════════════════════════════════════════
  if (effectiveIsUpgrade) {
    const industryId =
      pricingState.industryId || Number(localStorage.getItem("industryId") || 0);
    const email =
      (values.email || "").trim().toLowerCase() ||
      localStorage.getItem("setupEmail") ||
      "";

    if (!industryId) {
      message.error("Could not find your account. Please log in again.");
      return;
    }

    setPaymentLoading(true);
    try {
      const billingType = pricingState.billing === "yearly" ? "YEAR" : "MONTH";
      const newFeatureIds =
        pricingState.newFeatureIds ?? pricingState.selectedModules;

      const subRes = await addFeaturesOrRenew(
        industryId,
        pricingState.selectedModules,
        newFeatureIds,
        billingType,
      );
      const subId = subRes.data.id ?? subRes.data.industrySubscriptionId;

      if (!subId) {
        message.error("Could not start the upgrade. Please try again.");
        setPaymentLoading(false);
        return;
      }

      const orderRes = await createPaymentOrder(
        industryId,
        pricingState.selectedModules,
        pricingState.total,
      );
      const orderId = orderRes.data?.orderId || orderRes.data?.id;
      const backendTotal = orderRes.data?.amount ?? pricingState.total;

      if (!orderId) {
        message.error("Failed to create payment order. Please try again.");
        setPaymentLoading(false);
        return;
      }

      openRazorpay({
  orderId,
  industryId,
  subId,
  billingType,
  backendTotal,
  email,
  featureNames: pricingState.selectedModuleNames || pricingState.selectedModules.map(String),
  newFeatureNames: pricingState.newFeatureIds?.length > 0
    ? (pricingState.selectedModuleNames || []).filter((_, i) =>
        pricingState.newFeatureIds.includes(pricingState.selectedModules[i])
      )
    : pricingState.selectedModuleNames || pricingState.selectedModules.map(String),
  isUpgrade: true,
  newFeatureIds,
});
    } catch (err) {
      console.error("Upgrade checkout error:", err);
      message.error(
        err?.response?.data?.message || "Something went wrong during checkout",
      );
      setPaymentLoading(false);
    }
    return;
  }

  // ════════════════════════════════════════════════════════════════
  // PATH B — New signup (unchanged original flow).
  // ════════════════════════════════════════════════════════════════
  const industryName = (values.industryName || "").trim();
  const email = (values.email || "").trim().toLowerCase();
  if (!industryName) { message.warning("Enter industry name"); return; }
  if (!email) { message.warning("Enter email"); return; }

  setPaymentLoading(true);
  try {
    
    // ── Step 1: Check if industry exists by email ──
let industryId = null;
let emailCheckData = null;   // ← keep the response for the duplicate guard

try {
  const checkRes = await instance.get(
    `/Industry/by-email?email=${encodeURIComponent(email)}`
  );
  if (checkRes.data?.success === true) {
    industryId = checkRes.data.industryId ?? null;
    emailCheckData = checkRes.data;           // ← save it
    console.log("Existing industry found:", industryId);
  } else {
    console.log("Industry not found, will create new.");
  }
} catch (checkErr) {
  console.warn("Email check request failed:", checkErr);
}

// ── Duplicate purchase guard ──  ← ADD IT HERE
// ── Duplicate purchase guard ──
if (industryId && emailCheckData?.hasActiveSubscription && emailCheckData?.activeFeatureIds?.length > 0) {
  const activeIds = emailCheckData.activeFeatureIds.map(Number);
  const selectedIds = pricingState.selectedModules.map(Number);

  // ✅ Changed: was `allAlreadyOwned` (every), now catches ANY overlap
  const alreadyOwnedIds = selectedIds.filter(id => activeIds.includes(id));

  if (alreadyOwnedIds.length > 0) {
    // Find the names of the already-owned features for a helpful message
    const alreadyOwnedNames = (pricingState.selectedModuleNames || []).filter(
      (_, i) => alreadyOwnedIds.includes(selectedIds[i])
    );
    const label = alreadyOwnedNames.length > 0
      ? alreadyOwnedNames.join(", ")
      : "the selected feature(s)";

    message.warning({
    content: `An active ${label} subscription already exists for this email. Please log in.`,      duration: 6,
    });
    setPaymentLoading(false);
    return;
  }
}
    

    // ── Step 2: Create industry only if not found ──
    if (!industryId) {
      const slug = industryName
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
      const fd = new FormData();
      fd.append("IndustryName", industryName);
      fd.append("IndustrySlug", slug);
      fd.append("Email", email);

      const industryRes = await instance.post("/Industry", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      industryId = industryRes.data.industryId;
      console.log("New industry created:", industryId);
    }

    sessionStorage.setItem("verifiedEmail", email);
    sessionStorage.setItem("setupEmail", email);
    sessionStorage.setItem("industryId", String(industryId));
    sessionStorage.setItem("industryName", industryName);
    sessionStorage.setItem("featureIds", JSON.stringify(pricingState.selectedModules));

    const billingType = pricingState.billing === "yearly" ? "YEAR" : "MONTH";

    // ── Step 3: Check for existing PENDING subscription, reuse if found ──
    let subId = null;

    try {
      const subCheckRes = await instance.get(
        `/IndustrySubscription/by-industry/${industryId}`
      );
      if (subCheckRes.data?.success === true) {
        const existing = subCheckRes.data?.data;
        // Reuse only if payment is still pending (not yet successful)
        if (existing?.paymentStatus === "PENDING") {
          subId = existing?.industrySubscriptionId ?? existing?.id ?? null;
          console.log("Reusing existing PENDING subscription:", subId);
        }
      }
    } catch (subCheckErr) {
      console.warn("Subscription check failed:", subCheckErr);
    }

    // Create new subscription only if no pending one found
    if (!subId) {
      const subRes = await createSubscription(
        industryId,
        pricingState.selectedModules,
        billingType,
        isTrial,
      );
      subId = subRes.data.id;
      console.log("New subscription created:", subId);
    }

    sessionStorage.setItem("subscriptionId", String(subId));

  if (isTrial) {
  // ── Record a ₹0 billing entry so the trial shows up in IndustryBilling ──
  try {
    const todayISO = new Date().toISOString();
    const trialEndDate = new Date();
    trialEndDate.setDate(trialEndDate.getDate() + 30);

    const trialFeatureLabel =
      pricingState.selectedModuleNames?.join(", ") || "Free Trial";

    await instance.post("/IndustryBilling/Create", {
      industryBillingId: 0,
      industryId: Number(industryId),
      industrySubscriptionId: Number(subId),
      invoiceNumber: "",
      billDate: todayISO,
      startDate: todayISO,
      endDate: trialEndDate.toISOString(),
      totalItems: 1,
      totalQty: 1,
      totalAmount: 0,
      gst: 0,
      discount: 0,
      discountType: "AMOUNT",
      billingType: "TRIAL",
      roundOff: 0,
      createdBy: "0",
      details: [
        {
          industryBillDetailId: 0,
          item: trialFeatureLabel,
          qty: 1,
          amount: 0,
        },
      ],
    });
  } catch (billingErr) {
    console.warn(
      "Trial billing record creation failed:",
      billingErr?.response?.data,
    );
  }

  localStorage.removeItem("pricingState");
  sessionStorage.removeItem("pricingState");
  message.success({
    content: "Trial activated! Complete your setup now.",
    key: "paymentProcess",
  });
  setPaymentLoading(false);
  navigate("/login", { state: { setupEmail: email } });
  return;
}
    // ── Step 4: Create Razorpay order (always fresh) ──
    const orderRes = await createPaymentOrder(
      industryId,
      pricingState.selectedModules,
      pricingState.total,
    );
    const orderId = orderRes.data?.orderId || orderRes.data?.id;
    const backendTotal = orderRes.data?.amount ?? pricingState.total;

    if (!orderId) {
      message.error("Failed to create payment order. Please try again.");
      setPaymentLoading(false);
      return;
    }

    openRazorpay({
      orderId,
      industryId,
      subId,
      billingType,
      backendTotal,
      email,
      featureNames:
        pricingState.selectedModuleNames ||
        pricingState.selectedModules.map(String),
    });
  } catch (err) {
    console.error("Checkout error:", err);
    message.error(
      err?.response?.data?.message || "Something went wrong during checkout",
    );
    setPaymentLoading(false);
  }
};

  const S = {
    wrapper: {
      display: "flex",
      flexDirection: "column",
      minHeight: 480,
      fontFamily: "'Poppins', sans-serif",
      borderRadius: 16,
      overflow: "hidden",
      margin: 0,
      background:
        "linear-gradient(160deg, #f8f7ff 0%, #f0eeff 50%, #f5f3ff 100%)",
    },
    topSection: {
      padding: "20px 20px 0",
    },
    eyebrow: {
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: "0.14em",
      textTransform: "uppercase",
      background: "linear-gradient(90deg, #8c52ff, #38b6ff, #5ce1e6)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
      backgroundClip: "text",
      marginBottom: 6,
    },
    headerRow: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      marginBottom: 4,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 800,
      color: "#1e0f5c",
      letterSpacing: "-0.02em",
      lineHeight: 1.2,
      margin: 0,
    },
    moduleTagsWrap: {
      display: "flex",
      gap: 4,
      flexWrap: "wrap",
      justifyContent: "flex-end",
    },
    moduleTag: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      whiteSpace: "nowrap",
      background: "rgba(140,82,255,0.10)",
      border: "1px solid rgba(140,82,255,0.30)",
      color: "#5a32c8",
      borderRadius: 6,
      fontSize: 11,
      fontWeight: 700,
      padding: "3px 10px",
    },
    headerSubtitle: {
      fontSize: 12,
      color: "rgba(80,50,160,0.55)",
      marginBottom: 14,
      marginTop: 4,
    },
    emptyRow: {
      background: "rgba(255,193,7,0.10)",
      border: "1px solid rgba(255,193,7,0.30)",
      borderRadius: 14,
      padding: "14px 18px",
      textAlign: "center",
      color: "rgba(160,110,10,0.85)",
      fontSize: 12,
    },
    sectionDivider: {
      borderColor: "rgba(120,80,230,0.18)",
      margin: "14px 0",
    },
    formSection: {
      padding: "0 20px 20px",
    },
    formTitle: {
      fontSize: 18,
      fontWeight: 800,
      color: "#1e0f5c",
      letterSpacing: "-0.02em",
      marginBottom: 4,
      margin: 0,
    },
    formSubtitle: {
      fontSize: 12,
      color: "rgba(80,50,160,0.55)",
      marginBottom: 18,
    },
    label: {
      fontSize: 12,
      fontWeight: 700,
      color: "#3b1fa8",
      letterSpacing: "0.04em",
    },
    inputStyle: {
      borderRadius: 10,
      border: "1.5px solid rgba(120,80,230,0.28)",
      background: "rgba(255,255,255,0.80)",
      color: "#1e0f5c",
      fontFamily: "'Poppins', sans-serif",
      fontSize: 13,
      height: 42,
    },
    actionRow: {
      display: "flex",
      justifyContent: "flex-end",
      gap: 10,
      marginTop: 8,
      width: "100%",
    },
    cancelBtn: {
      borderRadius: 10,
      border: "1.5px solid rgba(120,80,230,0.30)",
      color: "rgba(59,31,168,0.70)",
      fontWeight: 700,
      fontFamily: "'Poppins', sans-serif",
      fontSize: 13,
      background: "transparent",
      height: 40,
      padding: "0 20px",
    },
    submitBtn: {
      borderRadius: 10,
      background: "linear-gradient(90deg, #8c52ff, #38b6ff, #5ce1e6)",
      border: "none",
      fontWeight: 800,
      fontFamily: "'Poppins', sans-serif",
      fontSize: 13,
      boxShadow: "0 4px 20px rgba(140,82,255,0.38)",
      color: "#fff",
      height: 40,
      padding: "0 24px",
    },
  };

  const effectiveIsUpgrade = isUpgrade || pricingState?.isUpgrade;
  const newFeatureCount = (
    pricingState?.newFeatureIds ?? pricingState?.selectedModules ?? []
  ).length;
  const isRenewalOnly = effectiveIsUpgrade && newFeatureCount === 0;

  return (
    <div style={S.wrapper}>
      <div style={S.topSection}>
        <div style={S.eyebrow}>
          {effectiveIsUpgrade ? "✦ Plan Update" : "✦ Registration"}
        </div>
        <div style={S.headerRow}>
          <h2 style={S.headerTitle}>
            {effectiveIsUpgrade
              ? isRenewalOnly
                ? "Renew Your Plan"
                : "Add Feature to Your Plan"
              : "Complete Setup"}
          </h2>
          {pricingState && pricingState.selectedModules?.length > 0 && (
  <div style={S.moduleTagsWrap}>
    {(
      effectiveIsUpgrade && (pricingState.newFeatureNames ?? []).length > 0
        ? pricingState.newFeatureNames
        : pricingState.selectedModuleNames || pricingState.selectedModules
    ).map((mod, idx) => (
      <span key={idx} style={S.moduleTag}>
        <CheckCircleFilled
          style={{ fontSize: 9, color: "#8c52ff" }}
        />
        {mod}
      </span>
    ))}
  </div>
)}
        </div>
       <p style={S.headerSubtitle}>
  {effectiveIsUpgrade
    ? isRenewalOnly
      ? "Confirm your plan and pay to extend it"
      : `Adding ${(pricingState?.newFeatureNames ?? []).length === 1
          ? pricingState.newFeatureNames[0]
          : `${(pricingState?.newFeatureNames ?? []).length} new feature(s)`
        } to your plan`
    : "Review your selected plan"}
</p>

        {!(pricingState && pricingState.selectedModules?.length > 0) && (
          <div style={S.emptyRow}>No modules selected</div>
        )}
      </div>

      <Divider style={S.sectionDivider} />

      <div style={S.formSection}>
        {effectiveIsUpgrade ? (
          <>
            <h3 style={S.formTitle}>Confirm & Pay</h3>
            <p style={S.formSubtitle}>
              Billed to your existing account — no need to re-enter your
              details
            </p>
          </>
        ) : (
          <>
            <h3 style={S.formTitle}>Your Details</h3>
            <p style={S.formSubtitle}>Fill in your information to continue</p>
          </>
        )}
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label={<span style={S.label}>Industry Name</span>}
            name="industryName"
            rules={
              effectiveIsUpgrade
                ? []
                : [{ required: true, message: "Enter industry name" }]
            }
            style={{ marginBottom: 16 }}
            hidden={effectiveIsUpgrade}
          >
            <Input
              size="large"
              style={S.inputStyle}
              placeholder="e.g. Acme Manufacturing"
            />
          </Form.Item>
          <Form.Item
            label={<span style={S.label}>Email Address</span>}
            name="email"
            rules={
              effectiveIsUpgrade
                ? []
                : [
                    { required: true, message: "Enter email" },
                    { type: "email", message: "Enter a valid email" },
                  ]
            }
            style={{ marginBottom: 24 }}
            hidden={effectiveIsUpgrade}
          >
            <Input
              size="large"
              style={S.inputStyle}
              placeholder="admin@company.com"
            />
          </Form.Item>
          <div style={S.actionRow}>
            <Button
              style={S.cancelBtn}
              onClick={onClose}
              disabled={paymentLoading}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={paymentLoading}
              disabled={paymentLoading}
              style={S.submitBtn}
            >
              {paymentLoading
                ? isTrial
                  ? "Activating…"
                  : "Processing…"
                : isTrial
                  ? "Start Free Trial — Free · 30 days"
                  : `Pay ₹${Math.round(Number(pricingState?.total ?? 0))}`  // Pay ₹2359
}
            </Button>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default IndustryCreate;