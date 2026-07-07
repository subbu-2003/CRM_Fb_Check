// ============================================================
// Industry.jsx  — FEATURE-BASED (Plan removed, Feature multi-select added)
// ============================================================

import React, { useEffect, useState, useRef } from "react";
import {
  Modal, Form, Input, Button, Space, Row, Col,
  Select, Tooltip, Tag, Badge, Upload, Switch,
  DatePicker, Spin, Empty, Divider, message, Alert, Tabs, Checkbox,
} from "antd";
import {
  EyeOutlined, PlusOutlined, FileTextOutlined,
  CalendarOutlined, CheckCircleFilled, ReloadOutlined,
  DeleteOutlined, BankOutlined, UserOutlined, LockOutlined,
  TeamOutlined,
  PlusCircleOutlined,
  AppstoreOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import Main from "../AdminLayout/AdminMain";
import instance from "../../../Axios";

const { Option } = Select;

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const BRAND_COLOR = "#1a237e";

const SUBSCRIPTION_DURATION = {
  // TRIAL: 7,
  MONTH: 30,
  YEAR: 365,
};

const COL_3 = { xs: 24, sm: 12, md: 8 };
const COL_4 = { xs: 24, sm: 12, md: 6 };

const MODAL_STYLES = {
  header: { padding: "20px 24px 12px", borderBottom: "none" },
  body: { padding: "4px 24px 24px" },
  content: { borderRadius: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.12)" },
};

// ─────────────────────────────────────────────
// resolveScreenIds
// ─────────────────────────────────────────────
const resolveScreenIds = (selectedFeatureIds = [], featureScreenAccessList = []) => {
  const screenIds = new Set();
  featureScreenAccessList
    .filter((f) => selectedFeatureIds.includes(f.featureId) && f.isActive)
    .forEach((f) => screenIds.add(f.screenId));
  return Array.from(screenIds);
};

// ─────────────────────────────────────────────
// UTILITY FUNCTIONS
// ─────────────────────────────────────────────
const getListFromResponse = (res) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.result)) return d.result;
  if (Array.isArray(d?.items)) return d.items;
  if (Array.isArray(d?.value)) return d.value;
  return [];
};

const convertNameToSlug = (name = "") =>
  name.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const getSubscriptionTagColor = (type = "") => {
  const t = type.toUpperCase();
  // if (t === "TRIAL") return "blue";
  if (t === "MONTHLY") return "purple";
  if (t === "YEARLY") return "cyan";
  if (t === "MONTH") return "purple";
  if (t === "YEAR") return "cyan";
  return "default";
};

const billingTypeColor = (type) => {
  switch ((type ?? "").toUpperCase()) {
    case "NEW": return "blue";
    case "RENEWAL": return "green";
    case "UPGRADE": return "purple";
    default: return "default";
  }
};

const createEmptyDetailRow = () => ({
  key: Date.now() + Math.random(),
  item: "",
  qty: 1,
  amount: 0,
});

// ─────────────────────────────────────────────
// PRICE HELPER — picks correct price field + applies offer discount
// ─────────────────────────────────────────────
/**
 * Returns { base, originalPrice, offerPct, gstPct, gstAmt, total }
 * subType: "TRIAL" | "MONTH" | "YEAR" | null
 */
const getFeaturePricing = (f, subType) => {
  if (!f) return { base: 0, originalPrice: 0, offerPct: 0, gstPct: 0, gstAmt: 0, total: 0 };

  const type = (subType || "MONTH").toUpperCase();

  let originalPrice = 0;
  let offerPct = 0;

  if (type === "TRIAL") {
    originalPrice = 0;
    offerPct = 0;
  } else if (type === "YEAR") {
    originalPrice = Number(f.yearlyPrice) || 0;
    offerPct = Number(f.yearlyOffer) || 0;
  } else {
    // MONTH (default)
    originalPrice = Number(f.monthlyPrice) || 0;
    offerPct = Number(f.monthlyOffer) || 0;
  }

  const base = offerPct > 0
    ? parseFloat((originalPrice - (originalPrice * offerPct) / 100).toFixed(2))
    : originalPrice;

  const gstPct = Number(f.gst) || 0;
  const gstAmt = parseFloat(((base * gstPct) / 100).toFixed(2));
  const total = parseFloat((base + gstAmt).toFixed(2));

  return { base, originalPrice, offerPct, gstPct, gstAmt, total };
};

// ─────────────────────────────────────────────
// SMALL COMPONENTS
// ─────────────────────────────────────────────
const GreenTick = ({ show }) =>
  show ? <CheckCircleFilled style={{ color: "#16a34a" }} /> : null;

const SubscriptionCard = ({ subscription }) => {
  const expiryDate = subscription.endDate || subscription.trialEndDate;
  return (
    <div style={{
      border: `1px solid ${subscription.isActiveSubscription ? "#c7d2fe" : "#e5e7eb"}`,
      borderRadius: 8, padding: "12px 14px", marginBottom: 10,
      background: subscription.isActiveSubscription ? "#fafafe" : "#fafafa",
    }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8, alignItems: "center" }}>
        <Tag color={getSubscriptionTagColor(subscription.subscriptionType)} style={{ fontWeight: 600, margin: 0 }}>
          {(subscription.subscriptionType || "").toUpperCase()}
        </Tag>
        <Tag color={subscription.isTrial ? "blue" : "default"} style={{ margin: 0 }}>
          {subscription.isTrial ? "Trial" : "Paid"}
        </Tag>
        <Tag
          color={
            subscription.paymentStatus === "PAID" ? "green" :
              subscription.paymentStatus === "PENDING" ? "orange" : "red"
          }
          style={{ margin: 0 }}
        >
          {subscription.paymentStatus || "-"}
        </Tag>
        <Tag color={subscription.isActiveSubscription ? "green" : "red"} style={{ margin: "0 0 0 auto" }}>
          {subscription.isActiveSubscription ? "Active" : "Inactive"}
        </Tag>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "4px 12px", fontSize: 12, color: "#374151" }}>
        <div><div style={{ fontSize: 11, color: "#9ca3af" }}>Amount</div>Rs.{Number(subscription.amountPaid ?? 0).toFixed(2)}</div>
        <div><div style={{ fontSize: 11, color: "#9ca3af" }}>Features</div>{subscription.featureNames || "-"}</div>
        <div><div style={{ fontSize: 11, color: "#9ca3af" }}>Expires</div>{expiryDate ? dayjs(expiryDate).format("DD MMM YYYY") : "-"}</div>
      </div>
    </div>
  );
};

const BillingCard = ({ billing }) => {
  // Backend doesn't persist featureNames/planName — derive display text from
  // details[0].item instead, which DOES reflect what was actually purchased.
  const firstItemText = billing.details?.[0]?.item || "";
  const isSeatAddon = /extra (seat|employee|user)/i.test(firstItemText);

  const displayFeatures =
    firstItemText ||
    (Array.isArray(billing.features) && billing.features.length > 0
      ? billing.features.map((f) => f.featureName).join(", ")
      : null) ||
    "-";

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: "12px 14px", marginBottom: 10, background: "#fafafa" }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8, alignItems: "center" }}>
        <span style={{ background: "#e8eaf6", color: BRAND_COLOR, borderRadius: 6, padding: "2px 8px", fontWeight: 700, fontSize: 12 }}>
          {billing.invoiceNumber ?? "—"}
        </span>
        <Tag color={billingTypeColor(billing.billingType)} style={{ margin: 0, fontWeight: 600 }}>
          {(billing.billingType ?? "").toUpperCase()}
        </Tag>
        {isSeatAddon && (
          <Tag color="orange" style={{ margin: 0, fontWeight: 600, fontSize: 11 }}>
            SEAT ADD-ON
          </Tag>
        )}
        <span style={{ marginLeft: "auto", fontWeight: 700, color: BRAND_COLOR, fontSize: 13 }}>
          ₹ {Number(billing.totalAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "4px 12px", fontSize: 12, color: "#374151" }}>
        <div><div style={{ fontSize: 11, color: "#9ca3af" }}>Features</div>{displayFeatures}</div>
        <div><div style={{ fontSize: 11, color: "#9ca3af" }}>Bill Date</div>{billing.billDate ? dayjs(billing.billDate).format("DD MMM YYYY") : "-"}</div>
        <div><div style={{ fontSize: 11, color: "#9ca3af" }}>Expires</div>{billing.endDate ? dayjs(billing.endDate).format("DD MMM YYYY") : "-"}</div>
      </div>
    </div>
  );
};
// ─────────────────────────────────────────────
// FEATURE MULTI-SELECT CARD COMPONENT
// Now accepts `subType` to show correct price
// ─────────────────────────────────────────────
const FeatureSelectCards = ({ features, value = [], onChange, loading, subType, disabledIds = [] }) => {
  const toggle = (featureId) => {
    if (disabledIds.includes(String(featureId))) return;
    const next = value.includes(featureId)
      ? value.filter((id) => id !== featureId)
      : [...value, featureId];
    onChange?.(next);
  };

  if (loading) return <div style={{ padding: "12px 0" }}><Spin size="small" /> Loading features…</div>;
  if (!features || features.length === 0)
    return <div style={{ color: "#9ca3af", fontSize: 13 }}>No features available</div>;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {features.map((f) => {
        const selected = value.includes(f.featureId);
        const { base, originalPrice, offerPct } = getFeaturePricing(f, subType);
        const type = (subType || "MONTH").toUpperCase();

        // Price label
        let priceLabel;
        if (type === "TRIAL") {
          priceLabel = <span style={{ color: "#16a34a", fontWeight: 700 }}>Free (Trial)</span>;
        } else {
          const suffix = type === "YEAR" ? "/yr" : "/mo";
          if (offerPct > 0) {
            priceLabel = (
              <span>
                <span style={{ textDecoration: "line-through", color: "#9ca3af", marginRight: 4 }}>
                  ₹{originalPrice.toFixed(2)}
                </span>
                <span style={{ color: selected ? BRAND_COLOR : "#374151", fontWeight: 700 }}>
                  ₹{base.toFixed(2)}{suffix}
                </span>
                <span style={{
                  background: "#dcfce7", color: "#16a34a",
                  borderRadius: 4, padding: "1px 4px", fontSize: 10, fontWeight: 700, marginLeft: 4,
                }}>
                  -{offerPct}%
                </span>
              </span>
            );
          } else {
            priceLabel = (
              <span style={{ color: selected ? BRAND_COLOR : "#6b7280", fontWeight: 700 }}>
                {base === 0 ? "Free" : `₹${base.toFixed(2)}${suffix}`}
              </span>
            );
          }
        }
        const isDisabled = disabledIds.includes(String(f.featureId));
        return (
          <div
            key={f.featureId}
            onClick={() => toggle(f.featureId)}
            style={{
              cursor: isDisabled ? "not-allowed" : "pointer",
              border: `2px solid ${isDisabled ? "#d1fae5" : selected ? BRAND_COLOR : "#e5e7eb"}`,
              background: isDisabled ? "#f0fdf4" : selected ? "#eef2ff" : "#fafafa",
              opacity: isDisabled ? 0.65 : 1,
              borderRadius: 8,
              padding: "10px 16px",
              minWidth: 140,
              transition: "all 0.15s",
              userSelect: "none",
              position: "relative",
            }}
          >
            {isDisabled && (
              <CheckCircleFilled style={{ position: "absolute", top: 6, right: 8, color: "#16a34a", fontSize: 14 }} />
            )}
            {selected && !isDisabled && (
              <CheckCircleFilled style={{ position: "absolute", top: 6, right: 8, color: BRAND_COLOR, fontSize: 14 }} />
            )}

            <div style={{ fontWeight: 700, fontSize: 13, color: isDisabled ? "#16a34a" : selected ? BRAND_COLOR : "#374151" }}>
              {f.featureName}
            </div>
            <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{f.featureCode}</div>
            <div style={{ fontSize: 12, marginTop: 6 }}>{priceLabel}</div>
          </div>
        );
      })}
    </div>
  );
};

// ─────────────────────────────────────────────
// PRICE BREAKDOWN PANEL
// ─────────────────────────────────────────────
const PriceBreakdown = ({ selectedFeatureIds, featureMap, subType }) => {
  if (!selectedFeatureIds || selectedFeatureIds.length === 0) return null;

  const type = (subType || "").toUpperCase();

  const lines = selectedFeatureIds.map((fId) => {
    const f = featureMap[fId];
    if (!f) return null;
    const { base, originalPrice, offerPct, gstPct, gstAmt } = getFeaturePricing(f, subType);
    return { name: f.featureName, base, originalPrice, offerPct, gstPct, gstAmt };
  }).filter(Boolean);

  const subtotal = parseFloat(lines.reduce((s, l) => s + l.base, 0).toFixed(2));
  const totalGst = parseFloat(lines.reduce((s, l) => s + l.gstAmt, 0).toFixed(2));
  const grandTotal = parseFloat((subtotal + totalGst).toFixed(2));
  const cgst = parseFloat((totalGst / 2).toFixed(2));
  const sgst = parseFloat((totalGst / 2).toFixed(2));

  const gstPcts = [...new Set(lines.filter(l => l.gstPct > 0).map(l => l.gstPct))];
  const halfPct = gstPcts.length === 1 ? gstPcts[0] / 2 : null;

  const periodLabel =
    type === "YEAR" ? "/ yr" :
      type === "TRIAL" ? "(trial — free)" : "/ mo";

  return (
    <div style={{ marginTop: 10, padding: "10px 14px", background: "#eef2ff", borderRadius: 6, fontSize: 12 }}>

      {/* Hint when no sub type selected */}
      {!subType && (
        <div style={{ color: "#f97316", marginBottom: 8, fontStyle: "italic", fontSize: 11 }}>
          ⚠ Select a subscription type to see correct pricing
        </div>
      )}

      {/* Per-feature rows */}
      {lines.map((l, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, alignItems: "center" }}>
          <span style={{ color: "#374151" }}>{l.name}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {l.offerPct > 0 && (
              <span style={{ textDecoration: "line-through", color: "#9ca3af", fontSize: 11 }}>
                ₹{l.originalPrice.toFixed(2)}
              </span>
            )}
            {l.offerPct > 0 && (
              <span style={{
                background: "#dcfce7", color: "#16a34a",
                borderRadius: 4, padding: "1px 5px", fontSize: 10, fontWeight: 700,
              }}>
                -{l.offerPct}%
              </span>
            )}
            <span style={{ color: BRAND_COLOR, fontWeight: 600 }}>
              {type === "TRIAL" ? "Free" : `₹${l.base.toFixed(2)}`}
            </span>
          </span>
        </div>
      ))}

      {/* Subtotal */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, paddingTop: 6, borderTop: "1px dashed #c7d2fe" }}>
        <span style={{ color: "#6b7280" }}>Subtotal</span>
        <span style={{ color: "#374151" }}>
          {type === "TRIAL" ? "₹0.00" : `₹${subtotal.toFixed(2)}`}
        </span>
      </div>

      {/* CGST + SGST */}
      {totalGst > 0 && type !== "TRIAL" && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
            <span style={{ color: "#f97316" }}>CGST {halfPct ? `(${halfPct}%)` : ""}</span>
            <span style={{ color: "#f97316" }}>+₹{cgst.toFixed(2)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
            <span style={{ color: "#f97316" }}>SGST {halfPct ? `(${halfPct}%)` : ""}</span>
            <span style={{ color: "#f97316" }}>+₹{sgst.toFixed(2)}</span>
          </div>
        </>
      )}

      {/* Grand Total */}
      <div style={{
        display: "flex", justifyContent: "space-between",
        marginTop: 6, paddingTop: 6, borderTop: "1px solid #c7d2fe",
        fontWeight: 700,
      }}>
        <span style={{ color: BRAND_COLOR }}>
          Total (incl. GST) {periodLabel}
        </span>
        <span style={{ color: BRAND_COLOR, fontSize: 14 }}>
          {type === "TRIAL" ? "₹0.00" : `₹${grandTotal.toFixed(2)}`}
        </span>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// MAIN PAGE COMPONENT
// ─────────────────────────────────────────────
const Industry = () => {
  const TODAY = dayjs();
  const BASE_URL = instance.defaults.baseURL || "";

  const subsIndustryRef = useRef(null);

  const [industries, setIndustries] = useState([]);
  const [allSubs, setAllSubs] = useState([]);
  const [allBillings, setAllBillings] = useState([]);
  const [features, setFeatures] = useState([]);
  const [featureScreenAccessList, setFeatureScreenAccessList] = useState([]);
  const [countries, setCountries] = useState([]);
  const [allStates, setAllStates] = useState([]);
  const [stateList, setStateList] = useState([]);
  const [cityList, setCityList] = useState([]);

  const [featuresLoading, setFeaturesLoading] = useState(false);
  const [featuresError, setFeaturesError] = useState("");

  // ── Subscription type selected in Add Industry form ──────────
  const [selectedSubType, setSelectedSubType] = useState(null);

  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState("");
  const [pincodeOptions, setPincodeOptions] = useState([]);

  // selected features in Add Industry form
  const [selectedFeatureIds, setSelectedFeatureIds] = useState([]);
  const [resolvedScreenIds, setResolvedScreenIds] = useState([]);
  const [featureTotalPrice, setFeatureTotalPrice] = useState(0);

  // selected features in Add Subscription form
  const [subSelectedFeatureIds, setSubSelectedFeatureIds] = useState([]);

  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [citiesLoad, setCitiesLoad] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedState, setSelectedState] = useState(null);

  const [viewRecord, setViewRecord] = useState(null);
  const [subsIndustry, setSubsIndustry] = useState(null);
  const [subsLoading, setSubsLoading] = useState(false);
  const [subsError, setSubsError] = useState("");
  const [industrySubsList, setIndustrySubsList] = useState([]);
  const [industryBillings, setIndustryBillings] = useState([]);
  const [billingLoading, setBillingLoading] = useState(false);
  const [billingError, setBillingError] = useState("");
  const [activeTab, setActiveTab] = useState("subscriptions");

  const [addSubOpen, setAddSubOpen] = useState(false);
  const [addBillingOpen, setAddBillingOpen] = useState(false);
  const [addIndOpen, setAddIndOpen] = useState(false);

  const [detailRows, setDetailRows] = useState([createEmptyDetailRow()]);
  const [billingLoaderBtn, setBillingLoaderBtn] = useState(false);

  const [industryForm] = Form.useForm();
  const [subscriptionForm] = Form.useForm();
  const [billingForm] = Form.useForm();

  const [fileList, setFileList] = useState([]);
  const [isActive, setIsActive] = useState(true);
  const [slugStatus, setSlugStatus] = useState(null);
  const [emailOk, setEmailOk] = useState(false);
  const [phoneOk, setPhoneOk] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [indLoading, setIndLoading] = useState(false);
  const [subLoading, setSubLoading] = useState(false);


  const [addUsersOpen, setAddUsersOpen] = useState(false);
  const [addUsersQty, setAddUsersQty] = useState(1);
  const [addUsersLoading, setAddUsersLoading] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // DERIVED DATA — featureMap built from features array
  // ─────────────────────────────────────────────────────────────
  const featureMap = {};
  features.forEach((f) => {
    featureMap[f.featureId] = f;
    featureMap[String(f.featureId)] = f;
  });

  // Load Razorpay checkout script (Industry.jsx has no other loader for it)
  useEffect(() => {
    if (document.querySelector('script[src*="checkout.razorpay.com"]')) return;
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
    return () => { if (document.body.contains(s)) document.body.removeChild(s); };
  }, []);

  // ── Active feature with the highest perEmployeeAmount, used to price seat add-ons ──
  const activeSubsList = industrySubsList.filter((s) => s.isActiveSubscription);

  const activeFeatureIdsForUsers = [
    ...new Set(
      activeSubsList.flatMap((s) => {
        if (Array.isArray(s.featureIds) && s.featureIds.length > 0)
          return s.featureIds.map(Number);
        if (s.featureNames) {
          const names = s.featureNames.split(",").map((n) => n.trim().toLowerCase());
          return features
            .filter((f) => names.includes(f.featureName?.toLowerCase()))
            .map((f) => f.featureId);
        }
        return [];
      })
    ),
  ];

  const bestUserFeature = features
    .filter((f) => activeFeatureIdsForUsers.includes(f.featureId))
    .sort((a, b) => (b.perEmployeeAmount ?? 0) - (a.perEmployeeAmount ?? 0))[0];

  const perEmployeeRate = bestUserFeature?.perEmployeeAmount ?? 0;
  const addUsersPreviewTotal = addUsersQty * perEmployeeRate;

  // ─────────────────────────────────────────────────────────────
  // SUBMIT — Add Users (seat add-on, admin-triggered Razorpay)
  // ─────────────────────────────────────────────────────────────
  // ─────────────────────────────────────────────────────────────
  // SUBMIT — Add Users (seat add-on, NO payment — direct billing)
  // ─────────────────────────────────────────────────────────────
  const handleAddUsersForIndustry = async () => {
    const industry = subsIndustryRef.current;
    if (!industry) return;

    if (!bestUserFeature) {
      message.warning("This industry has no active subscription to base seat pricing on.");
      return;
    }
    if (addUsersQty <= 0) {
      message.warning("Enter a valid number of users to add.");
      return;
    }

    const activeSub = industrySubsList.find((s) => s.isActiveSubscription);
    const subscriptionId = activeSub?.industrySubscriptionId ?? activeSub?.id ?? 0;
    const todayISO = new Date().toISOString();

    setAddUsersLoading(true);
    try {
      await instance.post("/IndustryBilling/Create", {
        industryBillingId: 0,
        industryId: industry.industryId,
        industrySubscriptionId: subscriptionId,
        planId: 0,
        planName: `${addUsersQty} Extra User${addUsersQty > 1 ? "s" : ""}`,
        featureNames: `${addUsersQty} Extra User${addUsersQty > 1 ? "s" : ""} (vs ${bestUserFeature.featureName} rate)`,
        invoiceNumber: "",
        billDate: todayISO,
        startDate: todayISO,
        endDate: activeSub?.endDate ?? todayISO,
        totalItems: 1,
        totalQty: addUsersQty,
        totalAmount: addUsersPreviewTotal,
        gst: 0,
        discount: 0,
        discountType: "AMOUNT",
        billingType: "UPGRADE",
        roundOff: 0,
        createdBy: "0",
        details: [{
          industryBillDetailId: 0,
          item: `${addUsersQty} extra seat${addUsersQty > 1 ? "s" : ""} (${bestUserFeature.featureName})`,
          qty: addUsersQty,
          amount: addUsersPreviewTotal,
        }],
      });


      await instance.post("/Resource/upgrade-employee", {
        industryId: industry.industryId,
        additionalEmployees: addUsersQty,
        amountPaid: addUsersPreviewTotal,
        createdBy: 0,
      }).catch(e => console.warn("Resource update failed:", e?.response?.data));

      window.dispatchEvent(new CustomEvent("resourceLimitUpdated"));

      message.success(`${addUsersQty} user${addUsersQty > 1 ? "s" : ""} added & billed!`);

      setAddUsersOpen(false);
      setAddUsersQty(1);
      await refreshSubsList();
      await refreshBillingList();
    } catch (err) {
      console.error("Add users error:", err.response?.data || err);
      message.error(
        err.response?.data?.title ||
        err.response?.data?.message ||
        "Failed to add users."
      );
    } finally {
      setAddUsersLoading(false);
    }
  };

  const alreadyActiveFeatureIds = subsIndustry
    ? industrySubsList
      .filter((s) => s.isActiveSubscription)
      .flatMap((s) => {
        // Try featureIds array first
        if (Array.isArray(s.featureIds) && s.featureIds.length > 0)
          return s.featureIds.map(String);
        // Fallback: match featureNames string against features list
        if (s.featureNames) {
          const names = s.featureNames.split(",").map((n) => n.trim().toLowerCase());
          return features
            .filter((f) => names.includes(f.featureName?.toLowerCase()))
            .map((f) => String(f.featureId));
        }
        return [];
      })
    : [];

  // ─────────────────────────────────────────────────────────────
  // PRICE RECALC — uses correct price field per sub type
  // ─────────────────────────────────────────────────────────────
  const recalcFeaturePrice = (featureIds, subType) => {
    const total = featureIds.reduce((sum, fId) => {
      const f = featureMap[fId];
      if (!f) return sum;
      const { total: lineTotal } = getFeaturePricing(f, subType);
      return sum + lineTotal;
    }, 0);
    setFeatureTotalPrice(parseFloat(total.toFixed(2)));
  };

  // ─────────────────────────────────────────────────────────────
  // API CALLS
  // ─────────────────────────────────────────────────────────────
  const fetchIndustries = async (pageNumber = 1, pageSize = 10) => {
    setLoading(true);
    try {
      let list = [], total = 0;
      try {
        const res = await instance.get("/Industry/paged", {
          params: { PageNumber: pageNumber, PageSize: pageSize },
        });
        const raw = res.data;
        list = Array.isArray(raw?.data) ? raw.data :
          Array.isArray(raw?.result) ? raw.result :
            Array.isArray(raw) ? raw : [];
        total = raw?.totalCount ?? raw?.data?.totalCount ?? raw?.total ?? list.length;
      } catch {
        const res = await instance.get("/Industry");
        list = getListFromResponse(res);
        total = list.length;
        const start = (pageNumber - 1) * pageSize;
        list = list.slice(start, start + pageSize);
      }
      setIndustries(list);
      setPagination((prev) => ({ ...prev, current: pageNumber, pageSize, total: Number(total) || 0 }));
    } catch {
      message.error("Failed to fetch industries");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllSubscriptions = async () => {
    try {
      const res = await instance.get("/IndustrySubscription");
      const list = getListFromResponse(res);
      setAllSubs(list);
      return list;
    } catch (err) {
      console.warn("fetchAllSubscriptions failed:", err?.response?.status, err?.message);
      return [];
    }
  };

  const fetchAllBillings = async (industryId) => {
    const id = industryId ?? subsIndustryRef.current?.industryId;
    if (!id) return [];
    try {
      const res = await instance.get(`/IndustryBilling/GetByIndustryId/${id}`);
      const list = Array.isArray(res.data) ? res.data : getListFromResponse(res);
      setAllBillings(list);
      return list;
    } catch (err) {
      console.warn("fetchAllBillings failed:", err?.response?.status, err?.message);
      return [];
    }
  };

  const fetchFeatures = async () => {
    setFeaturesLoading(true);
    setFeaturesError("");
    try {
      const res = await instance.get("/Feature/GetAll");
      const list = getListFromResponse(res);
      setFeatures(list);
      return list;
    } catch (err) {
      console.warn("fetchFeatures failed:", err?.response?.status, err?.message);
      setFeaturesError("Could not load features from server.");
      return [];
    } finally {
      setFeaturesLoading(false);
    }
  };

  const fetchFeatureScreenAccess = async (featureIds = []) => {
    try {
      const ids = featureIds.length > 0 ? featureIds : features.map((f) => f.featureId);
      if (ids.length === 0) return [];
      const results = await Promise.all(
        ids.map((id) =>
          instance
            .get(`/FeatureScreenAccess/GetByFeatureId/${id}`)
            .then((res) => getListFromResponse(res))
            .catch(() => [])
        )
      );
      const merged = results.flat();
      setFeatureScreenAccessList(merged);
      return merged;
    } catch (err) {
      console.warn("fetchFeatureScreenAccess failed:", err?.message);
      setFeatureScreenAccessList([]);
      return [];
    }
  };

  const fetchCountries = async () => {
    try { const res = await instance.get("/Country"); setCountries(getListFromResponse(res)); }
    catch { /* silent fail */ }
  };

  const fetchAllStates = async () => {
    try { const res = await instance.get("/State"); setAllStates(getListFromResponse(res)); }
    catch { setAllStates([]); }
  };

  const fetchCities = async (stateId) => {
    setCitiesLoad(true);
    setCityList([]);
    try {
      const res = await instance.get("/StateCity/by-state/" + stateId);
      setCityList(getListFromResponse(res).filter((c) => c.isActive !== false));
    } catch {
      setCityList([]);
    } finally {
      setCitiesLoad(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      fetchIndustries(1, pagination.pageSize);
      fetchAllSubscriptions();
      fetchAllBillings();
      const loadedFeatures = await fetchFeatures();
      if (loadedFeatures.length > 0) {
        await Promise.all(
          loadedFeatures.map((f) =>
            instance
              .get(`/FeatureScreenAccess/GetByFeatureId/${f.featureId}`)
              .then((res) => getListFromResponse(res))
              .catch(() => [])
          )
        ).then((results) => setFeatureScreenAccessList(results.flat()));
      }
      fetchCountries();
      fetchAllStates();
    };
    init();
  }, []);

  const handleTableChange = (pag) => fetchIndustries(pag.current, pag.pageSize);

  // ─────────────────────────────────────────────────────────────
  // DERIVED MAPS
  // ─────────────────────────────────────────────────────────────
  const subCountMap = {};
  const activeSubMap = {};
  const latestSubMap = {};

  allSubs.forEach((s) => {
    const id = String(s.industryId);
    subCountMap[id] = (subCountMap[id] || 0) + 1;
    if (s.isActiveSubscription) activeSubMap[id] = true;
    const existing = latestSubMap[id];
    if (!existing || new Date(s.createdAt) > new Date(existing.createdAt))
      latestSubMap[id] = s;
  });

  const billingCountMap = {};
  allBillings.forEach((b) => {
    const id = String(b.industryId);
    billingCountMap[id] = (billingCountMap[id] || 0) + 1;
  });

  const filteredIndustries = industries.filter((item) =>
    (item.industryName || "").toLowerCase().includes(searchText.toLowerCase()) ||
    (item.email || "").toLowerCase().includes(searchText.toLowerCase())
  );

  // ─────────────────────────────────────────────────────────────
  // FEATURE SELECTION HANDLERS
  // ─────────────────────────────────────────────────────────────
  const onIndustryFeatureChange = (featureIds) => {
    setSelectedFeatureIds(featureIds);
    const screenIds = resolveScreenIds(featureIds, featureScreenAccessList);
    setResolvedScreenIds(screenIds);
    recalcFeaturePrice(featureIds, selectedSubType);
  };

  const onSubFeatureChange = (featureIds) => {
    setSubSelectedFeatureIds(featureIds);
  };

  // ─────────────────────────────────────────────────────────────
  // SUBSCRIPTION TYPE HANDLERS
  // ─────────────────────────────────────────────────────────────
  const onIndustryFormSubTypeChange = (type) => {
    setSelectedSubType(type || null);
    recalcFeaturePrice(selectedFeatureIds, type);
    if (!type) { industryForm.setFieldsValue({ sub_endDate: null }); return; }
    const days = SUBSCRIPTION_DURATION[type.toUpperCase()] ?? 0;
    industryForm.setFieldsValue({ sub_endDate: TODAY.add(days, "day") });
  };

  const onSubFormTypeChange = (type) => {
    if (!type) { subscriptionForm.setFieldsValue({ endDate: null }); return; }
    const days = SUBSCRIPTION_DURATION[type.toUpperCase()] ?? 0;
    subscriptionForm.setFieldsValue({ endDate: TODAY.add(days, "day") });
  };

  // ─────────────────────────────────────────────────────────────
  // VALIDATION
  // ─────────────────────────────────────────────────────────────
  const validateEmail = async (email) => {
    if (!email) return;

    try {
      const res = await instance.get("/Industry"); // or use the full URL
      const allIndustries = Array.isArray(res.data)
        ? res.data
        : res.data.data || [];

      const exists = allIndustries.some(
        (d) => d.email?.toLowerCase().trim() === email.toLowerCase().trim()
      );

      setEmailOk(!exists);
      setEmailError(exists ? "Email already exists" : "");

      industryForm.setFields([
        {
          name: "email",
          errors: exists ? ["Email already exists"] : [],
        },
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  const validatePhone = async (phone) => {
    if (!phone) return;

    try {
      const res = await instance.get("/Industry");
      const allIndustries = Array.isArray(res.data)
        ? res.data
        : res.data.data || [];

      const exists = allIndustries.some(
        (d) => d.phoneNumber?.trim() === phone.trim()
      );

      setPhoneOk(!exists);
      setPhoneError(exists ? "Phone already exists" : "");

      industryForm.setFields([
        {
          name: "phoneNumber",
          errors: exists ? ["Phone already exists"] : [],
        },
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // GEO CASCADE
  // ─────────────────────────────────────────────────────────────
  const onCountryChange = (countryId) => {
    setSelectedCountry(countries.find((c) => c.countryId === countryId) || null);
    setSelectedState(null);
    setCityList([]);
    industryForm.setFieldsValue({ city: undefined });
    setStateList(countryId ? allStates.filter((s) => s.countryId === countryId) : []);
  };

  const onStateChange = (stateId) => {
    setSelectedState(stateList.find((s) => s.stateId === stateId) || null);
    setCityList([]);
    industryForm.setFieldsValue({ city: undefined });
    if (stateId) fetchCities(stateId);

  };

  const generateIndustryCode = (name = "") => {
    const stopWords = ["the", "and", "of", "for", "a", "an", "pvt", "ltd", "inc", "llc"];

    const words = name.trim().split(/\s+/).filter(Boolean);
    const meaningful = words.filter(w => !stopWords.includes(w.toLowerCase()));

    if (meaningful.length === 0) return "";

    const digitWord = meaningful.find(w => /\d/.test(w));
    if (digitWord) return digitWord.toUpperCase().slice(0, 6);

    return meaningful
      .slice(0, 4)
      .map(w => w[0].toUpperCase())
      .join("");
  };

  // ─────────────────────────────────────────────────────────────
  // SLUG AUTO-GENERATE
  // ─────────────────────────────────────────────────────────────
  const onIndustryFormValuesChange = (changedValues) => {
    if (changedValues.industryName !== undefined) {
      const name = changedValues.industryName;

      // const slug = convertNameToSlug(name);
      // const taken = industries.some((d) => d.industrySlug?.toLowerCase() === slug.toLowerCase());
      // setSlugStatus(slug ? (taken ? "taken" : "available") : null);

      const code = generateIndustryCode(name);

      industryForm.setFieldsValue({
        // industrySlug: slug,
        industryCode: code,
      });

      // ← ADD THIS: clear the Required error on industryCode
      if (code) {
        industryForm.setFields([{ name: "industryCode", errors: [] }]);
      }
    }
  };
  // ─────────────────────────────────────────────────────────────
  // PINCODE LOOKUP
  // ─────────────────────────────────────────────────────────────
  const fetchAdminPincode = async (pincode) => {
    setPincodeLoading(true);
    setPincodeError("");
    setPincodeOptions([]);

    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      const data = await res.json();

      if (data?.[0]?.Status !== "Success" || !data[0].PostOffice?.length) {
        setPincodeError("Invalid pincode — no data found.");
        return;
      }

      const postOffices = data[0].PostOffice;
      const preferred = postOffices.find(p => p.DeliveryStatus === "Delivery") || postOffices[0];
      const stateName = preferred.State;
      const countryName = preferred.Country;
      const districtName = preferred.District;

      const matchedCountry = countries.find(c =>
        c.countryName?.toLowerCase().includes(countryName.toLowerCase())
      );

      if (!matchedCountry) {
        setPincodeError(`Country "${countryName}" not found in system.`);
        return;
      }

      setSelectedCountry(matchedCountry);
      const filteredStates = allStates.filter(s => s.countryId === matchedCountry.countryId);
      setStateList(filteredStates);

      const matchedState = filteredStates.find(s =>
        s.stateName?.toLowerCase().includes(stateName.toLowerCase())
      );

      if (matchedState) {
        setSelectedState(matchedState);
        setCitiesLoad(true);
        setCityList([]);
        try {
          const cityRes = await instance.get("/StateCity/by-state/" + matchedState.stateId);
          const cities = getListFromResponse(cityRes).filter(c => c.isActive !== false);
          setCityList(cities);

          const district = districtName?.toLowerCase() || "";
          const matchedCity =
            cities.find(c => c.cityName?.toLowerCase() === district) ||
            cities.find(c => c.cityName?.toLowerCase().includes(district)) ||
            cities.find(c => district.includes(c.cityName?.toLowerCase()));

          if (matchedCity) {
            industryForm.setFieldsValue({ city: matchedCity.cityName });
          }
        } finally {
          setCitiesLoad(false);
        }
      }

      const areas = [...new Set(postOffices.map(p => p.Name))];
      setPincodeOptions(areas);
      industryForm.setFieldsValue({ area: undefined });

    } catch (err) {
      console.error("Pincode error:", err);
      setPincodeError("Failed to fetch pincode details.");
    } finally {
      setPincodeLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // FORM RESET
  // ─────────────────────────────────────────────────────────────
  const resetIndustryForm = () => {
    industryForm.resetFields();
    setFileList([]);
    setIsActive(true);
    setSlugStatus(null);
    setEmailOk(false);
    setPhoneOk(false);
    setEmailError("");
    setPhoneError("");
    setSelectedCountry(null);
    setSelectedState(null);
    setStateList([]);
    setCityList([]);
    setSelectedFeatureIds([]);
    setResolvedScreenIds([]);
    setFeatureTotalPrice(0);
    setSelectedSubType(null);
    setPincodeLoading(false);
    setPincodeError("");
    setPincodeOptions([]);
  };

  // ─────────────────────────────────────────────────────────────
  // OPEN SUBSCRIPTIONS/BILLING MODAL
  // ─────────────────────────────────────────────────────────────
  const openIndustryModal = async (industry) => {
    setSubsIndustry(industry);
    subsIndustryRef.current = industry;
    setIndustrySubsList([]);
    setIndustryBillings([]);
    setSubsError("");
    setBillingError("");
    setActiveTab("subscriptions");
    setSubsLoading(true);
    setBillingLoading(true);

    try {
      let list = [];
      try {
        const res = await instance.get(`/IndustrySubscription/by-industry/${industry.industryId}`);
        list = getListFromResponse(res);
      } catch { /* Fallback below */ }
      if (list.length === 0) {
        try {
          const res = await instance.get("/IndustrySubscription");
          const all = getListFromResponse(res);
          setAllSubs(all);
          list = all.filter((s) => String(s.industryId) === String(industry.industryId));
        } catch (err2) {
          setSubsError(err2?.response?.data?.message || `Failed to load subscriptions`);
        }
      }
      setIndustrySubsList(list);
    } finally {
      setSubsLoading(false);
    }

    try {
      const res = await instance.get(`/IndustryBilling/GetByIndustryId/${industry.industryId}`);
      const all = Array.isArray(res.data) ? res.data : getListFromResponse(res);
      setAllBillings(all);
      setIndustryBillings(all);
    } catch (err) {
      setBillingError(err?.response?.data?.message || "Failed to load billing records");
    } finally {
      setBillingLoading(false);
    }
  };

  const refreshSubsList = async () => {
    const industry = subsIndustryRef.current;
    if (!industry) return;
    setSubsLoading(true);
    setSubsError("");
    try {
      const res = await instance.get("/IndustrySubscription");
      const all = getListFromResponse(res);
      setAllSubs(all);
      setIndustrySubsList(all.filter((s) => String(s.industryId) === String(industry.industryId)));
    } catch (err) {
      setSubsError(err?.response?.data?.message || "Failed to refresh subscriptions");
    } finally {
      setSubsLoading(false);
    }
  };

  const refreshBillingList = async () => {
    const industry = subsIndustryRef.current;
    if (!industry) return;
    setBillingLoading(true);
    setBillingError("");
    try {
      const res = await instance.get(`/IndustryBilling/GetByIndustryId/${industry.industryId}`);
      const all = Array.isArray(res.data) ? res.data : getListFromResponse(res);
      setAllBillings(all);
      setIndustryBillings(all);
    } catch (err) {
      setBillingError(err?.response?.data?.message || "Failed to refresh billing records");
    } finally {
      setBillingLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // BILLING DETAIL ROW HANDLERS
  // ─────────────────────────────────────────────────────────────
  const addDetailRow = () => setDetailRows((prev) => [...prev, createEmptyDetailRow()]);
  const removeDetailRow = (key) => setDetailRows((prev) => prev.filter((r) => r.key !== key));
  const updateDetailRow = (key, field, value) =>
    setDetailRows((prev) => prev.map((r) => r.key === key ? { ...r, [field]: value } : r));

  const totalItems = detailRows.length;
  const totalQty = detailRows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
  const totalAmount = detailRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  // ─────────────────────────────────────────────────────────────
  // SUBMIT — Add Subscription
  // ─────────────────────────────────────────────────────────────
  const handleAddSubscription = async (values) => {
    const industry = subsIndustryRef.current;
    if (!industry) return;

    if (subSelectedFeatureIds.length === 0) {
      message.warning("Please select at least one feature.");
      return;
    }

    // ── NEW: block features already in an active subscription ──


    const activeFeatureIds = new Set(
      industrySubsList
        .filter((s) => s.isActiveSubscription)
        .flatMap((s) => {
          if (Array.isArray(s.featureIds) && s.featureIds.length > 0)
            return s.featureIds.map(String);
          if (s.featureNames) {
            const names = s.featureNames.split(",").map((n) => n.trim().toLowerCase());
            return features
              .filter((f) => names.includes(f.featureName?.toLowerCase()))
              .map((f) => String(f.featureId));
          }
          return [];
        })
    );

    const alreadyActive = subSelectedFeatureIds.filter((id) => activeFeatureIds.has(String(id)));
    if (alreadyActive.length > 0) {
      const names = alreadyActive.map((id) => featureMap[id]?.featureName || id).join(", ");
      message.error(`Already subscribed: ${names}. Remove them before adding.`);
      return;
    }

    const computedBillingType = industrySubsList.length > 0 ? "UPGRADE" : "NEW";


    setSubLoading(true);
    try {
      const upperType = values.subscriptionType?.toUpperCase();
      const isTrial = upperType === "TRIAL";
      const todayISO = new Date().toISOString();
      const endISO = values.endDate?.toISOString();

      const payload = {
        industryId: industry.industryId,
        featureIds: subSelectedFeatureIds,
        subscriptionType: upperType,
        amountPaid: Number(values.amountPaid) || 0,
        isTrial,
        trialStartDate: isTrial ? todayISO : null,
        trialEndDate: isTrial ? endISO : null,
        startDate: !isTrial ? todayISO : null,
        endDate: endISO,
        paymentStatus: values.paymentStatus,
        createdBy: Number(values.createdBy) || 0,
      };

      if (!upperType) { message.error("Subscription type is missing!"); return; }

      const subRes = await instance.post("/IndustrySubscription", payload);
      const newSubscriptionId =
        subRes.data?.industrySubscriptionId ||
        subRes.data?.data?.industrySubscriptionId ||
        subRes.data?.id ||
        subRes.data?.data?.id ||
        0;

      // Auto-generate billing for new subscription
      const selectedFeatureNames = subSelectedFeatureIds
        .map((fId) => featureMap[fId]?.featureName || `Feature#${fId}`)
        .filter(Boolean)
        .join(", ");

      await instance.post("/IndustryBilling/Create", {
        industryBillingId: 0,
        industryId: industry.industryId,
        industrySubscriptionId: newSubscriptionId,
        planId: 0,
        planName: selectedFeatureNames,
        featureNames: selectedFeatureNames,
        invoiceNumber: "",
        billDate: todayISO,
        startDate: todayISO,
        endDate: endISO ?? todayISO,
        totalItems: 1,
        totalQty: 1,
        totalAmount: Number(values.amountPaid) || 0,
        gst: 0,
        discount: 0,
        discountType: "AMOUNT",
        billingType: computedBillingType,
        roundOff: 0,
        createdBy: "0",
        details: [{
          industryBillDetailId: 0,
          item: selectedFeatureNames || "Subscription",
          qty: 1,
          amount: Number(values.amountPaid) || 0,
        }],
      }).catch((e) => console.warn("Auto-billing failed:", e?.response?.data));

      // ── STEP 3: Update Screen Access for all employees ──
      try {
        const newScreenIds = resolveScreenIds(subSelectedFeatureIds, featureScreenAccessList);

        if (newScreenIds.length > 0) {
          const empRes = await instance.get(`/EmployeeDynamic/all/${industry.industryId}`);
          const employees = getListFromResponse(empRes);

          const existingRes = await instance.get(`/EmployeeScreenAccess/GetByIndustryId/${industry.industryId}`);
          const existingAccess = getListFromResponse(existingRes);
          const existingSet = new Set(
            existingAccess.map((a) => `${a.employeeId}_${a.screenId}`)
          );

          const createPromises = [];
          for (const emp of employees) {
            const empData = emp.employeeRead || emp;
            const empId = empData.employeeId || empData.empId || empData.id;
            const empRoleId = empData.roleId || 0;
            for (const screenId of newScreenIds) {
              const key = `${empId}_${screenId}`;
              if (!existingSet.has(key)) {
                createPromises.push(
                  instance.post("/EmployeeScreenAccess/Create", {
                    employeeId: empId,
                    roleId: empRoleId,
                    screenId: screenId,
                    industryId: industry.industryId,
                    isActive: true,
                    createdAt: new Date().toISOString(),
                    createdBy: 0,
                  }).catch((e) =>
                    console.warn(`ScreenAccess create failed empId=${empId} screenId=${screenId}`, e?.response?.data)
                  )
                );
              }
            }
          }

          await Promise.all(createPromises);
          message.success("Subscription added & screen access updated!");
        } else {
          message.success("Subscription added!");
        }
      } catch (err) {
        console.warn("Screen access update failed:", err?.message);
        message.success("Subscription added! (Screen access update failed — check console)");
      }

      setAddSubOpen(false);
      subscriptionForm.resetFields();
      setSubSelectedFeatureIds([]);
      await refreshSubsList();
      await refreshBillingList();
    } catch (err) {
      console.error("API ERROR:", err.response?.data || err);
      message.error(
        err.response?.data?.title ||
        err.response?.data?.message ||
        "Failed to add subscription"
      );
    } finally {
      setSubLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // SUBMIT — Add Billing
  // ─────────────────────────────────────────────────────────────
  const handleAddBilling = async (values) => {
    const industry = subsIndustryRef.current;
    if (!industry) return;
    const validRows = detailRows.filter((r) => r.item.trim() !== "");
    if (validRows.length === 0) { message.warning("Please add at least one billing detail item."); return; }

    const activeSub = industrySubsList.find((s) => s.isActiveSubscription);
    const subscriptionId = activeSub?.industrySubscriptionId ?? activeSub?.id ?? 0;

    setBillingLoaderBtn(true);
    try {
      await instance.post("/IndustryBilling/Create", {
        industryBillingId: 0,
        industryId: industry.industryId,
        industrySubscriptionId: subscriptionId,
        invoiceNumber: values.invoiceNumber ?? "",
        billDate: values.billDate?.toISOString() ?? new Date().toISOString(),
        startDate: values.startDate?.toISOString() ?? new Date().toISOString(),
        endDate: values.endDate?.toISOString() ?? new Date().toISOString(),
        totalItems: validRows.length,
        totalQty: validRows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
        totalAmount: validRows.reduce((s, r) => s + (Number(r.amount) || 0), 0),
        gst: parseFloat(values.gst) || 0,
        discount: parseFloat(values.discount) || 0,
        discountType: values.discountType ?? "AMOUNT",
        billingType: values.billingType ?? "NEW",
        roundOff: parseFloat(values.roundOff) || 0,
        createdBy: values.createdBy ?? "",
        details: validRows.map(({ item, qty, amount }) => ({
          industryBillDetailId: 0,
          item,
          qty: Number(qty) || 0,
          amount: Number(amount) || 0,
        })),
      });

      message.success("Billing record created!");
      setAddBillingOpen(false);
      billingForm.resetFields();
      setDetailRows([createEmptyDetailRow()]);
      await refreshBillingList();
      await fetchAllBillings();
    } catch (err) {
      message.error(err.response?.data?.title || err.response?.data?.message || "Failed to create billing record");
      console.error(err);
    } finally {
      setBillingLoaderBtn(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // SUBMIT — Add Industry
  // ─────────────────────────────────────────────────────────────
  const handleAddIndustry = async (values) => {
    if (!fileList[0]?.originFileObj) { message.error("Please upload a logo."); return; }
    // if (slugStatus === "taken") { message.error("Slug already taken."); return; }
    if (emailError || phoneError) { message.error("Fix validation errors first."); return; }
    if (selectedFeatureIds.length === 0) { message.error("Please select at least one feature."); return; }
    if (values.emp_password !== values.emp_confirmPassword) {
      message.error("Password and Confirm Password do not match.");
      industryForm.setFields([{ name: "emp_confirmPassword", errors: ["Passwords do not match"] }]);
      return;
    }

    setIndLoading(true);
    let newIndustryId = null;

    try {
      // ── STEP 1: Create Industry ────────────────────────────
      const formData = new FormData();
      formData.append("IndustryName", values.industryName?.trim());
      formData.append("IndustryType", values.industryType);
      formData.append("IndustrySlug", values.industrySlug?.trim() || "");
      formData.append("IndustryCode", values.industryCode?.trim());
      formData.append("Email", values.email?.trim());
      formData.append("PhoneNumber", values.phoneNumber?.trim());
      formData.append("CreatedBy", "0");
      formData.append("CreatedDate", new Date().toISOString());
      formData.append("LogoFile", fileList[0].originFileObj);
      const optional = {
        LegalName: values.legalName,
        RegistrationNo: values.registrationNo,
        AddressLine1: values.addressLine1,
        City: values.city,
        PostalCode: values.postalCode || values.pincode,
        CountryName: selectedCountry?.countryName,
        StateOrProvince: selectedState?.stateName,
        WebsiteUrl: values.websiteUrl,
        ThemeColor: values.themeColor || "#1a237e",
        CurrencyCode: values.currencyCode || "INR",
        TimeZone: values.timeZone || "Asia/Kolkata",
      };
      Object.entries(optional).forEach(([k, v]) => { if (v != null) formData.append(k, v.toString()); });

      const indRes = await instance.post("/Industry", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      newIndustryId = indRes.data?.industryId || indRes.data?.data?.industryId;
      if (!newIndustryId) throw new Error("Industry created but ID not returned");

      // ── STEP 2: Create Subscription ───────────────────────
      message.loading({ content: "Creating subscription…", key: "ind_progress" });
      const upperType = values.sub_subscriptionType?.toUpperCase();
      const isTrial = upperType === "TRIAL";
      const todayISO = new Date().toISOString();
      const endISO = values.sub_endDate?.toISOString();

      const computedBillingType = "NEW";
      const selectedFeatureNames = selectedFeatureIds
        .map((fId) => featureMap[fId]?.featureName || `Feature#${fId}`)
        .join(", ");

      const subRes = await instance.post("/IndustrySubscription", {
        industryId: newIndustryId,
        featureIds: selectedFeatureIds,
        subscriptionType: upperType,
        amountPaid: Number(values.sub_amountPaid) || featureTotalPrice,
        isTrial,
        trialStartDate: isTrial ? todayISO : null,
        trialEndDate: isTrial ? endISO : null,
        startDate: !isTrial ? todayISO : null,
        endDate: endISO,
        paymentStatus: values.sub_paymentStatus,
        createdBy: 0,
      });

      const newSubscriptionId =
        subRes.data?.industrySubscriptionId ||
        subRes.data?.data?.industrySubscriptionId ||
        subRes.data?.id ||
        subRes.data?.data?.id ||
        0;

      // ── STEP 3: Create Admin Role ──────────────────────────
      message.loading({ content: "Creating admin role…", key: "ind_progress" });
      const roleRes = await instance.post("/Role", {
        roleId: 0,
        industryId: newIndustryId,
        roleName: "Admin",
        description: "Administrator role for " + values.industryName?.trim(),
        isActive: true,
        createdDate: new Date().toISOString(),
      });
      const newRoleId =
        roleRes.data?.roleId ||
        roleRes.data?.data?.roleId ||
        roleRes.data?.result?.roleId ||
        0;

      // ── STEP 3.5: Create Department ───────────────────────
      message.loading({ content: "Creating department…", key: "ind_progress" });
      const deptRes = await instance.post("/Department", {
        departmentId: 0,
        industryId: newIndustryId,
        departmentName: "Administration",
        departmentCode: "ADMIN",
        isActive: true,
        createdDate: new Date().toISOString(),
      });
      const newDepartmentId =
        deptRes.data?.departmentId ||
        deptRes.data?.data?.departmentId ||
        deptRes.data?.result?.departmentId ||
        0;

      // ── STEP 3.6: Create Designation ──────────────────────
      message.loading({ content: "Creating designation…", key: "ind_progress" });
      const desigRes = await instance.post("/Designation", {
        designationId: 0,
        industryId: newIndustryId,
        designationName: "Administrator",
        departmentId: newDepartmentId,
        level: "1",
        isActive: true,
      });
      const newDesignationId =
        desigRes.data?.designationId ||
        desigRes.data?.data?.designationId ||
        desigRes.data?.result?.designationId ||
        0;

      // ── STEP 4: Create Admin Employee ─────────────────────
      message.loading({ content: "Creating employee account…", key: "ind_progress" });
      const screenIdList = resolveScreenIds(selectedFeatureIds, featureScreenAccessList);
      const screenAccessIds = screenIdList.map((sId) => ({
        roleId: newRoleId,
        screenId: sId,
        isActive: true,
        createdAt: new Date().toISOString(),
        createdBy: 0,
      }));

      await instance.post("/EmployeeDynamic", {
        industryId: newIndustryId,
        employeeName: values.emp_employeeName?.trim(),
        employeeCode: "",
        password: values.emp_password,
        email: values.email?.trim(),
        phoneNumber: values.phoneNumber?.trim(),
        roleId: newRoleId,
        designationId: newDesignationId,
        departmentId: newDepartmentId,
        createdBy: 0,
        fields: [],
        screenAccessIds,
      });


      // ── Also seed EmployeeScreenAccess for the new admin employee ──
      try {
        // Get the newly created employee
        const empRes = await instance.get(`/EmployeeDynamic/all/${newIndustryId}`);
        const employees = getListFromResponse(empRes);
        const newEmp = employees[0];
        const newEmpData = newEmp?.employeeRead || newEmp;
        const newEmpId = newEmpData?.employeeId || newEmpData?.id;
        const newEmpRoleId = newEmpData?.roleId || newRoleId || 0;

        if (newEmpId && screenIdList.length > 0) {
          await Promise.all(
            screenIdList.map((screenId) =>
              instance.post("/EmployeeScreenAccess/Create", {
                employeeId: newEmpId,
                roleId: newEmpRoleId,
                screenId: screenId,
                industryId: newIndustryId,  // ← ADD THIS
                isActive: true,
                createdAt: new Date().toISOString(),
                createdBy: 0,
              }).catch((e) =>
                console.warn(`EmployeeScreenAccess failed screenId=${screenId}`, e?.response?.data)
              )
            )
          );
        }
      } catch (err) {
        console.warn("EmployeeScreenAccess seeding failed:", err?.message);
      }

      // ── STEP 5: Auto-generate Billing ─────────────────────
      message.loading({ content: "Creating billing record…", key: "ind_progress" });
      const billingAmount = Number(values.sub_amountPaid) || featureTotalPrice;

      await instance.post("/IndustryBilling/Create", {
        industryBillingId: 0,
        industryId: newIndustryId,
        industrySubscriptionId: newSubscriptionId,
        planId: 0,
        planName: selectedFeatureNames,
        invoiceNumber: "",
        billDate: todayISO,
        startDate: todayISO,
        endDate: endISO ?? todayISO,
        totalItems: 1,
        totalQty: 1,
        totalAmount: billingAmount,
        gst: 0,
        discount: 0,
        discountType: "AMOUNT",
        billingType: computedBillingType,
        roundOff: 0,
        createdBy: "0",
        details: [{
          industryBillDetailId: 0,
          item: selectedFeatureNames || "Subscription",
          qty: 1,
          amount: billingAmount,
        }],
      });

      // ── STEP 6: Seed Contact Types ────────────────────────
      message.loading({ content: "Seeding contact types…", key: "ind_progress" });
      await Promise.all(
        [
          { typeName: "Lead", typeCode: "LEAD" },
          { typeName: "Supplier", typeCode: "SUPPLIER" },
          { typeName: "Customer", typeCode: "CUSTOMER" },
          { typeName: "Client", typeCode: "CLIENT" },
        ].map((ct) =>
          instance.post("/ContactType", {
            industryId: newIndustryId, typeName: ct.typeName,
            typeCode: ct.typeCode, isActive: true, createdBy: "0",
          }).catch((e) => console.warn("ContactType insert failed:", ct.typeName, e?.response?.data))
        )
      );

      // ── STEP 7: Seed Units ────────────────────────────────
      // message.loading({ content: "Seeding units…", key: "ind_progress" });
      // await Promise.all(
      //   [
      //     { unitName: "Piece", unitCode: "PCS", description: "Individual piece" },
      //     { unitName: "Box", unitCode: "BOX", description: "Box" },
      //     { unitName: "Kilogram", unitCode: "KG", description: "Kilogram" },
      //     { unitName: "Gram", unitCode: "GM", description: "Gram" },
      //   ].map((u) =>
      //     instance.post("/Unit", {
      //       industryId: newIndustryId, unitName: u.unitName,
      //       unitCode: u.unitCode, description: u.description, createdBy: "0",
      //     }).catch((e) => console.warn("Unit insert failed:", u.unitName, e?.response?.data))
      //   )
      // );

      // ── STEP 8: Seed Lead Status ──────────────────────────
      message.loading({ content: "Seeding lead statuses…", key: "ind_progress" });
      await instance.post("/LeadStatus", {
        industryId: newIndustryId, leadStatusName: "New", isActive: true, createdBy: "0",
      }).catch((e) => console.warn("LeadStatus insert failed:", e?.response?.data));

      // ── STEP 9: Seed Invoice Statuses ─────────────────────
      message.loading({ content: "Seeding invoice statuses…", key: "ind_progress" });
      await Promise.all(
        [
          { statusCode: "UNPAID", statusName: "Unpaid" },
          { statusCode: "PAID", statusName: "Paid" },
          { statusCode: "PARTIAL_PAID", statusName: "Partial Paid" },
        ].map((s) =>
          instance.post("/InvoiceStatus/Create", {
            industryId: newIndustryId, statusCode: s.statusCode,
            statusName: s.statusName, createdDate: todayISO, createdBy: 0,
          }).catch((e) => console.warn("InvoiceStatus insert failed:", s.statusName, e?.response?.data))
        )
      );

      // ── STEP 10: Seed Quotation Statuses ──────────────────
      message.loading({ content: "Seeding quotation statuses…", key: "ind_progress" });
      await Promise.all(
        [
          { statusCode: "UNPAID", statusName: "Unpaid" },
          { statusCode: "PAID", statusName: "Paid" },
        ].map((s) =>
          instance.post("/QuotationStatus/post", {
            quotationStatusId: 0, industryId: newIndustryId,
            statusCode: s.statusCode, statusName: s.statusName,
            isActive: true, createdDate: todayISO, createdBy: 0,
            modifiedDate: todayISO, modifiedBy: 0,
          }).catch((e) => console.warn("QuotationStatus insert failed:", s.statusName, e?.response?.data))
        )
      );

      // ── STEP 11: Seed SalesOrder Payment Statuses ─────────
      message.loading({ content: "Seeding sales order statuses…", key: "ind_progress" });
      await Promise.all(
        ["Unpaid", "Paid"].map((name) =>
          instance.post("/SalesOrderPaymentStatus", {
            industryId: newIndustryId, paymentName: name, createdBy: 0,
          }).catch((e) => console.warn("SalesOrderStatus insert failed:", name, e?.response?.data))
        )
      );

      // ── STEP 11b: Seed Invoice Payment Statuses ───────────
      message.loading({ content: "Seeding invoice payment statuses…", key: "ind_progress" });
      await Promise.all(
        ["Unpaid", "Partial", "Paid", "Overdue"].map((name) =>
          instance.post("/PaymentStatus", {
            industryId: newIndustryId, statusName: name, createdBy: 0,
          }).catch((e) => console.warn("PaymentStatus insert failed:", name, e?.response?.data))
        )
      );

      // ── STEP 12: Seed Terms Types + Terms & Conditions ────
      message.loading({ content: "Seeding terms types…", key: "ind_progress" });

      // const COMMON_TERMS = `1. Prices are subject to change without prior notice.\n2. Taxes will be charged as applicable.\n3. Payment should be made as per agreed terms.\n4. Goods once sold will not be taken back or exchanged.\n5. All disputes are subject to local jurisdiction.`;
      // const RECORD_PAYMENT_TERMS = `1. Payment once recorded cannot be modified without approval.\n2. Please verify the amount before confirming payment.\n3. Payment reference number must be provided for tracking.\n4. Partial payments will be adjusted against outstanding balance.\n5. All payment records are subject to audit and verification.`;
      // const PURCHASE_RAISE_TERMS = `1. Purchase Raise is subject to management approval.\n2. Prices and availability may change at the time of purchase.\n3. Quantity once approved cannot be modified without authorization.\n4. Purchase Raise does not guarantee immediate procurement.\n5. All requests must follow company procurement policy.`;

      const COMMON_TERMS = `1. Prices are subject to change without prior notice.\n2. Taxes will be charged as applicable.\n3. Payment should be made as per agreed terms.\n4. Goods once sold will not be taken back or exchanged.\n5. All disputes are subject to local jurisdiction.`;
      const RECORD_PAYMENT_TERMS = `1. Payment once recorded cannot be modified without approval.\n2. Please verify the amount before confirming payment.\n3. Payment reference number must be provided for tracking.\n4. Partial payments will be adjusted against outstanding balance.\n5. All payment records are subject to audit and verification.`;
      const PURCHASE_RAISE_TERMS = `1. Purchase Raise is subject to management approval.\n2. Prices and availability may change at the time of purchase.\n3. Quantity once approved cannot be modified without authorization.\n4. Purchase Raise does not guarantee immediate procurement.\n5. All requests must follow company procurement policy.`;

      const TERMS_TYPE_IDS = {
        Quotation: 1,
        SalesOrder: 2,
        Invoice: 3,
        Purchase: 4,
        "Record Payment": 5,
        "Purchase Raise": 6,
      };

      const termsTypeDefinitions = [
        { typeName: "Quotation", content: COMMON_TERMS },
        { typeName: "SalesOrder", content: COMMON_TERMS },
        { typeName: "Invoice", content: COMMON_TERMS },
        { typeName: "Purchase", content: COMMON_TERMS },
        { typeName: "Record Payment", content: RECORD_PAYMENT_TERMS },
        { typeName: "Purchase Raise", content: PURCHASE_RAISE_TERMS },
      ];

      await Promise.all(
        termsTypeDefinitions.map(({ typeName, content }) => {
          const termsTypeId = TERMS_TYPE_IDS[typeName];
          return instance.post("/TermsAndCondition", {
            industryId: newIndustryId,
            termsTypeId,
            termsContent: content,
            isDefault: true,
            createdBy: "0",
          }).catch((e) =>
            console.warn(`[TermsAndCondition] INSERT FAILED for "${typeName}":`, e?.response?.data)
          );
        })
      );


      // ── STEP 13: Seed Attendance Statuses ─────────────────
      message.loading({ content: "Seeding attendance statuses…", key: "ind_progress" });
      await Promise.all(
        [
          { status: "FD", description: "Full Day" },
          { status: "HD", description: "Half Day" },
          { status: "P", description: "Present" },
          { status: "A", description: "Absent" },
          { status: "WO", description: "Week Off" },
          { status: "H", description: "Holiday" },
          { status: "L", description: "Leave" },
          { status: "LOP", description: "Loss Of Pay" },
        ].map((s) =>
          instance.post("/AttendanceStatus", {
            id: 0, industryId: newIndustryId,
            status: s.status, description: s.description,
          }).catch((e) => console.warn("AttendanceStatus insert failed:", s.status, e?.response?.data))
        )
      );

      // ── STEP 14: Seed Industry Features ───────────────────
      message.loading({ content: "Seeding industry features…", key: "ind_progress" });
      await Promise.all(
        selectedFeatureIds.map((featureId) =>
          instance.post("/IndustryFeature", {
            industryId: newIndustryId,
            featureId,
            isEnabled: true,
            createdAt: todayISO,
            createdBy: 0,
          }).catch((e) => console.warn("IndustryFeature insert failed:", featureId, e?.response?.data))
        )
      );


      // ── STEP 13: Seed Project Statuses ────────────────────
      message.loading({ content: "Seeding project statuses…", key: "ind_progress" });
      await Promise.all(
        [
          { projectStatusName: "Pending", statusCode: "pending" },
          { projectStatusName: "Upcoming", statusCode: "Upcoming" },
          { projectStatusName: "In Progress", statusCode: "IN_PROGRESS" },
          { projectStatusName: "On Hold", statusCode: "ON_HOLD" },
          { projectStatusName: "Completed", statusCode: "COMPLETED" },
          { projectStatusName: "Cancelled", statusCode: "CANCELLED" },
        ].map((ps) =>
          instance.post("/ProjectStatus", {
            projectStatusName: ps.projectStatusName, statusCode: ps.statusCode,
            industryId: newIndustryId, createdBy: "0",
          }).catch((e) => console.warn("ProjectStatus insert failed:", ps.projectStatusName, e?.response?.data))
        )
      );

      // ── STEP 14: Seed Task Statuses ───────────────────────
      message.loading({ content: "Seeding task statuses…", key: "ind_progress" });
      await Promise.all(
        [
          { statusName: "Pending", statusCode: "PENDING" },
          { statusName: "Hold", statusCode: "HOLD" },
          { statusName: "In Progress", statusCode: "IN_PROGRESS" },
          { statusName: "Completed", statusCode: "COMPLETED" },
        ].map((ts) =>
          instance.post("/TasksStatus/Create", {
            industryId: newIndustryId, statusCode: ts.statusCode,
            statusName: ts.statusName, isActive: true, createdBy: 0, createdAt: todayISO,
          }).catch((e) => console.warn("TasksStatus insert failed:", ts.statusName, e?.response?.data))
        )
      );

      // ── STEP 15: Seed Task Priorities ─────────────────────
      message.loading({ content: "Seeding task priorities…", key: "ind_progress" });
      await Promise.all(
        [
          { priorityName: "Low", priorityCode: "LOW" },
          { priorityName: "Medium", priorityCode: "MEDIUM" },
          { priorityName: "High", priorityCode: "HIGH" },
        ].map((tp) =>
          instance.post("/TasksPriority/Create", {
            industryId: newIndustryId, priorityCode: tp.priorityCode,
            priorityName: tp.priorityName, isActive: true, createdBy: 0, createdAt: todayISO,
          }).catch((e) => console.warn("TasksPriority insert failed:", tp.priorityName, e?.response?.data))
        )
      );

      // ── STEP 16: Seed Print Alignment ─────────────────────
      message.loading({ content: "Seeding print alignment…", key: "ind_progress" });
      await instance.post("/PrintAlignment/Create", {
        industryId: newIndustryId, alignment: "center", createdBy: "0", createdAt: todayISO,
      }).catch((e) => console.warn("PrintAlignment insert failed:", e?.response?.data));


      message.loading({ content: "Seeding PaymentMode", key: "ind_progress" });
      await instance.post("/PaymentMode", {
        industryId: newIndustryId, paymentName: "Cash"
      }).catch((e) => console.warn("PaymentMode insert failed:", e?.response?.data));



      message.success({
        content: "Industry setup complete — all defaults seeded successfully!",
        key: "ind_progress",
        duration: 3,
      });

      setAddIndOpen(false);
      resetIndustryForm();
      await fetchIndustries(1, pagination.pageSize);
      await fetchAllSubscriptions();
      await fetchAllBillings(newIndustryId);

    } catch (err) {
      message.error({
        content: err.response?.data?.title || err.response?.data?.message || "Failed to complete setup",
        key: "ind_progress",
        duration: 4,
      });
      console.error("handleAddIndustry error:", err);
    } finally {
      setIndLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // UI HELPERS
  // ─────────────────────────────────────────────────────────────
  const currentSlug = industryForm.getFieldValue?.("industrySlug") || "";
  const slugBadge = slugStatus && currentSlug ? (
    <span style={{ fontSize: 12, fontWeight: 600, color: slugStatus === "available" ? "#16a34a" : "#dc2626" }}>
      {slugStatus === "available" ? `✓ Available — /${currentSlug}` : `✗ Taken — /${currentSlug}`}
    </span>
  ) : null;

  const subscriptionTypeOptions = (
    <>
      <Option value="TRIAL">Trial (7 days)</Option>
      <Option value="MONTH">Monthly (30 days)</Option>
      <Option value="YEAR">Yearly (365 days)</Option>
    </>
  );

  const paymentStatusOptions = (
    <>
      <Option value="PENDING">Pending</Option>
      <Option value="SUCCESS">Paid</Option>
      <Option value="FAILED">Failed</Option>
    </>
  );

  const INPUT_STYLE = { height: 38, borderRadius: 6, border: "1px solid #e5e7eb", boxShadow: "none", fontSize: 13 };

  // ─────────────────────────────────────────────────────────────
  // TABLE COLUMNS
  // ─────────────────────────────────────────────────────────────
  const tableColumns = [
    {
      title: "S.No",
      width: 60,
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    {
      title: "Industry",
      dataIndex: "industryName",
      render: (name, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {record.logoUrl && (
            <img src={BASE_URL + record.logoUrl} alt=""
              style={{ width: 28, height: 28, objectFit: "contain", borderRadius: 4, border: "1px solid #e5e7eb" }}
              onError={(e) => { e.target.style.display = "none"; }} />
          )}
          <div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{name}</div>
            <div style={{ fontSize: 11, color: "#9ca3af" }}>{record.industryCode}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Contact",
      render: (_, record) => (
        <div>
          <div style={{ fontSize: 12 }}>{record.email || "-"}</div>
          <div style={{ fontSize: 11, color: "#9ca3af" }}>{record.phoneNumber || "-"}</div>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      width: 80,
      render: (v) => <Tag color={v ? "green" : "red"}>{v ? "Active" : "Inactive"}</Tag>,
    },
    {
      title: "Subscriptions / Billing",
      width: 200,
      render: (_, record) => {
        const subCount = subCountMap[String(record.industryId)] || 0;
        const billCount = billingCountMap[String(record.industryId)] || 0;
        const hasActive = !!activeSubMap[String(record.industryId)];
        return (
          <Tooltip title="View / Add Subscriptions & Billing">

            <button
              onClick={(e) => { e.stopPropagation(); openIndustryModal(record); }}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "4px 10px", borderRadius: 6, cursor: "pointer",
                border: `1px solid ${hasActive ? "#c7d2fe" : "#e5e7eb"}`,
                background: hasActive ? "#eef2ff" : "#f9fafb",
                color: hasActive ? BRAND_COLOR : "#6b7280",
                fontSize: 12, fontWeight: 600,
              }}
            >
              <FileTextOutlined />
              {subCount > 0
                ? <Badge count={subCount} size="small" style={{ background: hasActive ? BRAND_COLOR : "#9ca3af" }}>
                  <span style={{ paddingRight: 6 }}>Subs</span>
                </Badge>
                : <span>No Subs</span>
              }
              <span style={{ color: "#d1d5db" }}>|</span>
              <BankOutlined />
              {billCount > 0
                ? <Badge count={billCount} size="small" style={{ background: "#059669" }}>
                  <span style={{ paddingRight: 6 }}>Bills</span>
                </Badge>
                : <span>No Bills</span>
              }
            </button>
          </Tooltip>
        );
      },
    },
    {
      title: "Actions",
      width: 80,
      align: "center",
      render: (_, record) => (
        <Space>
          <Button type="primary" icon={<EyeOutlined />} title="View Details"
            onClick={(e) => { e.stopPropagation(); setViewRecord(record); }} />
        </Space>
      ),
    },
  ];

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────
  return (
    <>
      <Main
        title="Industry"
        addButtonTitle="Industry"
        columns={tableColumns}
        dataSource={filteredIndustries}
        rowKey="industryId"
        loading={loading}
        onAddClick={() => { resetIndustryForm(); setAddIndOpen(true); }}
        searchValue={searchText}
        onSearchChange={setSearchText}
        onRowClick={(record) => openIndustryModal(record)}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50"],
          showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} industries`,
        }}
        onChange={handleTableChange}
      />

      {/* ── MODAL 1: VIEW DETAILS ── */}
      <Modal
        title="Industry Details"
        open={!!viewRecord}
        onCancel={() => setViewRecord(null)}
        width={500}
        destroyOnClose
        footer={<Button onClick={() => setViewRecord(null)}>Close</Button>}
        styles={MODAL_STYLES}
        style={{ top: 60 }}
      >
        {viewRecord && (() => {
          const latestSub = latestSubMap[String(viewRecord.industryId)];
          const location = [viewRecord.city, viewRecord.stateOrProvince, viewRecord.countryName].filter(Boolean).join(", ");
          const InfoRow = ({ label, value }) => (
            <div style={{ marginBottom: 12 }}>
              <span style={{ fontWeight: 600 }}>{label}: </span>
              <span style={{ color: "#374151" }}>{value ?? "-"}</span>
            </div>
          );
          return (
            <div style={{ padding: "8px 4px" }}>
              <InfoRow label="ID" value={viewRecord.industryId} />
              <InfoRow label="Name" value={viewRecord.industryName} />
              <InfoRow label="Type" value={viewRecord.industryType} />
              <InfoRow label="Email" value={viewRecord.email} />
              <InfoRow label="Phone" value={viewRecord.phoneNumber} />
              {location && <InfoRow label="Location" value={location} />}
              <div style={{ marginBottom: 12 }}>
                <span style={{ fontWeight: 600 }}>Status: </span>
                <Tag color={viewRecord.isActive ? "green" : "red"}>{viewRecord.isActive ? "Active" : "Inactive"}</Tag>
              </div>
              {latestSub && (
                <>
                  <Divider style={{ margin: "12px 0" }} />
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", marginBottom: 10 }}>Latest Subscription</div>
                  <InfoRow label="Amount" value={"Rs." + Number(latestSub.amountPaid ?? 0).toFixed(2)} />
                  <div style={{ marginBottom: 12 }}>
                    <span style={{ fontWeight: 600 }}>Type: </span>
                    <Tag color={getSubscriptionTagColor(latestSub.subscriptionType)}>{(latestSub.subscriptionType || "").toUpperCase()}</Tag>
                  </div>
                  {latestSub.endDate && <InfoRow label="Expiry" value={dayjs(latestSub.endDate).format("DD MMM YYYY")} />}
                </>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* ── MODAL 2: SUBSCRIPTIONS & BILLING ── */}
      <Modal
        open={!!subsIndustry}
        onCancel={() => {
          setSubsIndustry(null);
          subsIndustryRef.current = null;
          setIndustrySubsList([]);
          setIndustryBillings([]);
          setSubsError("");
          setBillingError("");
        }}
        width={680}
        destroyOnClose
        footer={null}
        styles={MODAL_STYLES}
        style={{ top: 40 }}
        title={subsIndustry && (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {subsIndustry.logoUrl && (
              <img src={BASE_URL + subsIndustry.logoUrl} alt=""
                style={{ width: 28, height: 28, objectFit: "contain", borderRadius: 4, border: "1px solid #e5e7eb" }}
                onError={(e) => { e.target.style.display = "none"; }} />
            )}
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{subsIndustry.industryName}</div>
              <div style={{ fontSize: 12, color: "#9ca3af" }}>ID: {subsIndustry.industryId}</div>
            </div>
          </div>
        )}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarExtraContent={
            activeTab === "subscriptions" ? (
              <Space>
                <Button icon={<ReloadOutlined />} size="small" onClick={refreshSubsList} loading={subsLoading}>Refresh</Button>
                <Button
                  icon={<UserOutlined />}
                  size="small"
                  disabled={!bestUserFeature}
                  title={!bestUserFeature ? "No active subscription to price seats against" : undefined}
                  onClick={() => { setAddUsersQty(1); setAddUsersOpen(true); }}
                  style={{ borderRadius: 6 }}
                >
                  Add Users
                </Button>
                <Button type="primary" icon={<PlusCircleOutlined />} size="small"
                  onClick={() => { setSubSelectedFeatureIds([]); setAddSubOpen(true); }}
                  style={{ background: BRAND_COLOR, borderColor: BRAND_COLOR, borderRadius: 6 }}>
                  Subscription
                </Button>
              </Space>
            ) : (
              <Space>
                <Button icon={<ReloadOutlined />} size="small" onClick={refreshBillingList} loading={billingLoading}>Refresh</Button>
                <Button type="primary" icon={<PlusCircleOutlined />} size="small"
                  onClick={() => { billingForm.resetFields(); setDetailRows([createEmptyDetailRow()]); setAddBillingOpen(true); }}
                  style={{ background: "#059669", borderColor: "#059669", borderRadius: 6 }}>
                  Add Billing
                </Button>
              </Space>
            )
          }
          items={[
            {
              key: "subscriptions",
              label: (
                <span>
                  <FileTextOutlined style={{ marginRight: 4 }} />
                  Subscriptions
                  {industrySubsList.length > 0 && (
                    <Badge count={industrySubsList.length} size="small" style={{ background: BRAND_COLOR, marginLeft: 6 }} />
                  )}
                </span>
              ),
              children: subsLoading ? (
                <div style={{ textAlign: "center", padding: 40 }}><Spin size="large" /></div>
              ) : subsError ? (
                <Alert type="error" message={subsError} action={<Button size="small" onClick={refreshSubsList}>Retry</Button>} />
              ) : industrySubsList.length === 0 ? (
                <div style={{ textAlign: "center", padding: 40 }}>
                  <Empty description="No subscriptions found for this industry." />
                  <div style={{ marginTop: 16, fontSize: 12, color: "#9ca3af" }}>Click "Add Subscription" to create one.</div>
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 10 }}>
                    {industrySubsList.length} subscription{industrySubsList.length !== 1 ? "s" : ""}
                  </div>
                  {industrySubsList.map((sub) => (
                    <SubscriptionCard key={sub.industrySubscriptionId ?? sub.id ?? Math.random()} subscription={sub} />
                  ))}
                </>
              ),
            },
            {
              key: "billing",
              label: (
                <span>
                  <BankOutlined style={{ marginRight: 4 }} />
                  Billing
                  {industryBillings.length > 0 && (
                    <Badge count={industryBillings.length} size="small" style={{ background: "#059669", marginLeft: 6 }} />
                  )}
                </span>
              ),
              children: billingLoading ? (
                <div style={{ textAlign: "center", padding: 40 }}><Spin size="large" /></div>
              ) : billingError ? (
                <Alert type="error" message={billingError} action={<Button size="small" onClick={refreshBillingList}>Retry</Button>} />
              ) : industryBillings.length === 0 ? (
                <div style={{ textAlign: "center", padding: 40 }}>
                  <Empty description="No billing records found for this industry." />
                  <div style={{ marginTop: 16, fontSize: 12, color: "#9ca3af" }}>Click "Add Billing" to create one.</div>
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 10 }}>
                    {industryBillings.length} billing record{industryBillings.length !== 1 ? "s" : ""}
                  </div>
                  {industryBillings.map((billing) => (
                    <BillingCard key={billing.industryBillingId ?? billing.id ?? Math.random()} billing={billing} />
                  ))}
                </>
              ),
            },
          ]}
        />
      </Modal>

      {/* ── MODAL 3: ADD SUBSCRIPTION ── */}
      <Modal
        title={`Subscription${subsIndustry ? " — " + subsIndustry.industryName : ""}`}
        open={addSubOpen}
        onCancel={() => { setAddSubOpen(false); subscriptionForm.resetFields(); setSubSelectedFeatureIds([]); }}
        footer={null}
        width={660}
        destroyOnClose
        maskClosable={false}
        styles={MODAL_STYLES}
        style={{ top: 60 }}
      >
        <Form form={subscriptionForm} layout="vertical" onFinish={handleAddSubscription}
          initialValues={{ amountPaid: 0, paymentStatus: "PENDING" }}>

          <Form.Item label={
            <span style={{ fontWeight: 600, color: BRAND_COLOR }}>
              <AppstoreOutlined style={{ marginRight: 6 }} />
              Select Features <span style={{ color: "#e53935", marginLeft: 2 }}>*</span>
            </span>
          }>
            {/* No subType prop here — Add Subscription modal doesn't need the price switch */}
            <FeatureSelectCards
              features={features}
              loading={featuresLoading}
              value={subSelectedFeatureIds}
              onChange={onSubFeatureChange}
              subType={null}
              disabledIds={alreadyActiveFeatureIds}
            />
            {subSelectedFeatureIds.length === 0 && (
              <div style={{ color: "#e53935", fontSize: 12, marginTop: 4 }}>Please select at least one feature</div>
            )}
            {subSelectedFeatureIds.length > 0 && (
              <div style={{ marginTop: 8, fontSize: 12, color: "#6b7280" }}>
                Selected: {subSelectedFeatureIds.map((id) => featureMap[id]?.featureName).filter(Boolean).join(", ")}
                {" "}— Screens: {resolveScreenIds(subSelectedFeatureIds, featureScreenAccessList).join(", ") || "none"}
              </div>
            )}
          </Form.Item>

          <Row gutter={[16, 16]}>
            <Col {...COL_4}>
              <Form.Item name="subscriptionType" label="Type" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select type" allowClear onChange={onSubFormTypeChange}>{subscriptionTypeOptions}</Select>
              </Form.Item>
            </Col>
            <Col {...COL_4}>
              <Form.Item label="Start Date">
                <Input value={TODAY.format("DD-MM-YYYY")} readOnly suffix={<CalendarOutlined style={{ color: "#9ca3af" }} />} />
              </Form.Item>
            </Col>
            <Col {...COL_4}>
              <Form.Item name="endDate" label="Expiry Date" rules={[{ required: true, message: "Required" }]}>
                <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" disabledDate={(d) => d && d.isBefore(TODAY, "day")} />
              </Form.Item>
            </Col>
            <Col {...COL_4}>
              <Form.Item name="paymentStatus" label="Payment Status" rules={[{ required: true, message: "Required" }]}>
                <Select>{paymentStatusOptions}</Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={[16, 16]}>
            <Col {...COL_3}>
              <Form.Item name="amountPaid" label="Amount Paid (Rs.)">
                <Input type="number" min={0} step="0.01" placeholder="Enter amount" />
              </Form.Item>
            </Col>
            {/* <Col {...COL_3}>
              <Form.Item name="createdBy" label="Created By (User ID)">
                <Input type="number" min={0} placeholder="0" />
              </Form.Item>
            </Col> */}
          </Row>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 14, borderTop: "1px solid #f0f0f0" }}>
            <Button onClick={() => { setAddSubOpen(false); subscriptionForm.resetFields(); setSubSelectedFeatureIds([]); }}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={subLoading}
              style={{ background: BRAND_COLOR, borderColor: BRAND_COLOR }}>
              Submit
            </Button>
          </div>
        </Form>
      </Modal>


      {/* ── MODAL: ADD USERS (seat add-on) ── */}
      <Modal
        title={`Add Users${subsIndustry ? " — " + subsIndustry.industryName : ""}`}
        open={addUsersOpen}
        onCancel={() => { setAddUsersOpen(false); setAddUsersQty(1); }}
        footer={null}
        width={420}
        destroyOnClose
        maskClosable={!addUsersLoading}
        closable={!addUsersLoading}
        styles={MODAL_STYLES}
        style={{ top: 100 }}
      >
        {!bestUserFeature ? (
          <Empty description="No active subscription found for this industry — cannot price seats." />
        ) : (
          <>
            <div style={{ marginBottom: 16, fontSize: 13, color: "#6b7280" }}>
              Priced against <b style={{ color: BRAND_COLOR }}>{bestUserFeature.featureName}</b> at
              <b style={{ color: BRAND_COLOR }}> ₹{perEmployeeRate}</b> / user / month.
            </div>

            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center",
              gap: 16, padding: "20px 0",
            }}>
              <Button
                shape="circle"
                onClick={() => setAddUsersQty((q) => Math.max(1, q - 1))}
                disabled={addUsersLoading}
              >
                −
              </Button>
              <span style={{ fontSize: 28, fontWeight: 800, color: BRAND_COLOR, minWidth: 50, textAlign: "center" }}>
                {addUsersQty}
              </span>
              <Button
                shape="circle"
                onClick={() => setAddUsersQty((q) => Math.min(500, q + 1))}
                disabled={addUsersLoading}
              >
                +
              </Button>
            </div>

            <div style={{
              textAlign: "center", padding: "12px 16px", background: "#eef2ff",
              borderRadius: 8, marginBottom: 20,
            }}>
              <div style={{ fontSize: 12, color: "#6b7280" }}>Total to charge</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: BRAND_COLOR }}>
                ₹{addUsersPreviewTotal.toLocaleString("en-IN")}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <Button onClick={() => { setAddUsersOpen(false); setAddUsersQty(1); }} disabled={addUsersLoading}>
                Cancel
              </Button>
              <Button
                type="primary"
                loading={addUsersLoading}
                onClick={handleAddUsersForIndustry}
                style={{ background: BRAND_COLOR, borderColor: BRAND_COLOR }}
              >
                {addUsersLoading ? "Saving…" : "Add Users & Generate Bill"}
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* ── MODAL 4: ADD BILLING ── */}
      <Modal
        title={`Add Billing${subsIndustry ? " — " + subsIndustry.industryName : ""}`}
        open={addBillingOpen}
        onCancel={() => { setAddBillingOpen(false); billingForm.resetFields(); setDetailRows([createEmptyDetailRow()]); }}
        footer={null}
        width={820}
        destroyOnClose
        maskClosable={false}
        styles={{
          header: { padding: "20px 24px 12px", borderBottom: "none" },
          body: { padding: "4px 24px 24px", overflowY: "auto", maxHeight: "78vh" },
          content: { borderRadius: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.12)" },
        }}
        style={{ top: 0, margin: "5vh auto", paddingBottom: 0 }}
      >
        <Form form={billingForm} layout="vertical" onFinish={handleAddBilling} requiredMark={false}
          initialValues={{ gst: 0, discount: 0, discountType: "AMOUNT", billingType: "NEW", roundOff: 0 }}>
          <Row gutter={[16, 0]}>
            <Col {...COL_3}><Form.Item name="planName" label="Description / Features" rules={[{ required: true, message: "Required" }]}><Input placeholder="e.g. Lead + CRM" style={INPUT_STYLE} /></Form.Item></Col>
            <Col {...COL_3}><Form.Item name="invoiceNumber" label="Invoice Number"><Input placeholder="Auto-generated if blank" style={INPUT_STYLE} /></Form.Item></Col>
            <Col {...COL_3}><Form.Item name="billingType" label="Billing Type" rules={[{ required: true, message: "Required" }]}>
              <Select placeholder="Select type">
                <Option value="NEW">New</Option>
                <Option value="RENEWAL">Renewal</Option>
                <Option value="UPGRADE">Upgrade</Option>
              </Select>
            </Form.Item></Col>
          </Row>
          <Row gutter={[16, 0]}>
            <Col {...COL_3}><Form.Item name="billDate" label="Bill Date" rules={[{ required: true, message: "Required" }]}><DatePicker style={{ ...INPUT_STYLE, width: "100%" }} format="DD-MM-YYYY" /></Form.Item></Col>
            <Col {...COL_3}><Form.Item name="startDate" label="Start Date" rules={[{ required: true, message: "Required" }]}><DatePicker style={{ ...INPUT_STYLE, width: "100%" }} format="DD-MM-YYYY" /></Form.Item></Col>
            <Col {...COL_3}><Form.Item name="endDate" label="End Date" rules={[{ required: true, message: "Required" }]}><DatePicker style={{ ...INPUT_STYLE, width: "100%" }} format="DD-MM-YYYY" /></Form.Item></Col>
          </Row>
          <Row gutter={[16, 0]}>
            <Col {...COL_4}><Form.Item name="gst" label="GST (%)">      <Input placeholder="0" style={INPUT_STYLE} type="number" min={0} max={100} step="0.01" /></Form.Item></Col>
            <Col {...COL_4}><Form.Item name="discount" label="Discount">     <Input placeholder="0" style={INPUT_STYLE} type="number" min={0} step="0.01" /></Form.Item></Col>
            <Col {...COL_4}><Form.Item name="discountType" label="Discount Type"><Select><Option value="AMOUNT">Amount (₹)</Option><Option value="PERCENTAGE">Percentage (%)</Option></Select></Form.Item></Col>
            <Col {...COL_4}><Form.Item name="roundOff" label="Round Off">    <Input placeholder="0" style={INPUT_STYLE} type="number" step="0.01" /></Form.Item></Col>
          </Row>
          <Row gutter={[16, 0]}>
            <Col {...COL_3}><Form.Item name="createdBy" label="Created By"><Input placeholder="Username or ID" style={INPUT_STYLE} /></Form.Item></Col>
          </Row>
          <Divider style={{ margin: "4px 0 16px" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>Bill Detail Items</span>
            <Button type="dashed" icon={<PlusCircleOutlined />} size="small" onClick={addDetailRow}
              style={{ borderColor: "#059669", color: "#059669", fontSize: 13 }}>Add Item</Button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 100px 120px 36px", gap: 8, marginBottom: 6, padding: "0 4px" }}>
            {["Item Name", "Qty", "Amount (₹)", ""].map((h) => (
              <span key={h} style={{ fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase" }}>{h}</span>
            ))}
          </div>
          {detailRows.map((row, index) => (
            <div key={row.key} style={{ display: "grid", gridTemplateColumns: "1fr 100px 120px 36px", gap: 8, marginBottom: 8, alignItems: "center" }}>
              <Input placeholder={`Item ${index + 1}`} value={row.item} onChange={(e) => updateDetailRow(row.key, "item", e.target.value)} style={INPUT_STYLE} />
              <Input type="number" min={1} placeholder="1" value={row.qty} onChange={(e) => updateDetailRow(row.key, "qty", e.target.value)} style={INPUT_STYLE} />
              <Input type="number" min={0} step="0.01" placeholder="0.00" value={row.amount} onChange={(e) => updateDetailRow(row.key, "amount", e.target.value)} style={INPUT_STYLE} />
              <Button danger type="text" icon={<DeleteOutlined />} size="small"
                disabled={detailRows.length === 1} onClick={() => removeDetailRow(row.key)}
                style={{ height: 38, width: 36, padding: 0 }} />
            </div>
          ))}
          <div style={{ display: "flex", gap: 20, marginTop: 10, marginBottom: 20, padding: "10px 14px", background: "#f3f4f6", borderRadius: 6, fontSize: 13 }}>
            <span><b>Items:</b> {totalItems}</span>
            <span><b>Total Qty:</b> {totalQty}</span>
            <span><b>Total Amount:</b> ₹ {totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 16, borderTop: "1px solid #f0f0f0" }}>
            <Button onClick={() => { setAddBillingOpen(false); billingForm.resetFields(); setDetailRows([createEmptyDetailRow()]); }}
              style={{ minWidth: 90, height: 36, borderRadius: 6 }}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={billingLoaderBtn}
              style={{ minWidth: 160, height: 36, borderRadius: 6, fontWeight: 600, background: "#059669", borderColor: "#059669" }}>
              Create Billing Record
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ── MODAL 5: ADD INDUSTRY ── */}
      <Modal
        title="Add Industry"
        open={addIndOpen}
        onCancel={() => { setAddIndOpen(false); resetIndustryForm(); }}
        footer={null}
        width={920}
        destroyOnClose
        maskClosable={false}
        styles={{
          header: { padding: "20px 24px 12px", borderBottom: "none" },
          body: { padding: "4px 24px 24px", overflowY: "auto", maxHeight: "82vh" },
          content: { borderRadius: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.12)" },
        }}
        style={{ top: 30 }}
      >
        <Form form={industryForm} layout="vertical" onFinish={handleAddIndustry}
          onValuesChange={onIndustryFormValuesChange}
          initialValues={{ sub_amountPaid: 0, sub_paymentStatus: "PENDING" }}>

          {/* ── SECTION 1: Industry Information ── */}
          <div style={{ fontWeight: 700, fontSize: 13, color: BRAND_COLOR, marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Industry Information
          </div>
          <Row gutter={[16, 16]}>

            {/* <Col {...COL_3}>
              <Form.Item name="industryCode" label="Industry Code"
                rules={[
                  { required: true, message: "Required" },
                  { max: 20, message: "Max 20 characters" },
                  { pattern: /^[A-Z0-9_-]+$/i, message: "Letters, numbers, - and _ only" },
                ]}>
                <Input placeholder="e.g. GOOGLE2" style={{ textTransform: "uppercase" }}
                  onChange={(e) => industryForm.setFieldsValue({ industryCode: e.target.value.toUpperCase() })} />
              </Form.Item>
            </Col> */}


            {/* REMOVE the industryCode Col entirely */}
            {/* <Col {...COL_3}>
  <Form.Item name="industryCode" ...>
    ...
  </Form.Item>
</Col> */}

            {/* UPDATE industryName Col — add hidden field + green hint below */}
            <Col {...COL_3}>
              {/* Hidden field — still sends to backend */}
              <Form.Item name="industryCode" hidden>
                <Input />
              </Form.Item>

              <Form.Item name="industryName" label="Industry Name" rules={[{ required: true, message: "Required" }]}>
                <Input placeholder="e.g. Acme Corp" />
              </Form.Item>

              {/* Green code hint below Industry Name */}
              <Form.Item noStyle dependencies={["industryCode"]}>
                {({ getFieldValue }) => {
                  const code = getFieldValue("industryCode");
                  return code ? (
                    <p style={{ fontSize: 12, color: "#52c41a", marginTop: -12, marginBottom: 8, fontWeight: 500 }}>
                      Industry Code: {code}
                    </p>
                  ) : null;
                }}
              </Form.Item>
            </Col>


            <Col {...COL_3}>
              <Form.Item name="industryType" label="Industry Type" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select type" allowClear>
                  <Option value="Goods">Goods</Option>
                  <Option value="Service">Service</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col {...COL_3}>
              <Form.Item name="email" label="Email"
                rules={[{ required: true, message: "Required" }, { type: "email", message: "Invalid email" }]}>
                <Input placeholder="example@gmail.com"
                  style={{ borderColor: emailError ? "#dc2626" : emailOk ? "#16a34a" : undefined }}
                  suffix={<GreenTick show={emailOk} />}
                  onBlur={(e) => validateEmail(e.target.value)} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={[16, 16]}>

            <Col {...COL_3}>
              <Form.Item name="phoneNumber" label="Phone"
                rules={[
                  { required: true, message: "Required" },
                  { validator: (_, val) => { const d = (val || "").replace(/\D/g, ""); return d.length === 10 ? Promise.resolve() : Promise.reject("Enter 10 digits"); } },
                ]}>
                <Input placeholder="1234567890" maxLength={10}
                  onChange={(e) => { e.target.value = e.target.value.replace(/\D/g, ""); }}
                  style={{ borderColor: phoneError ? "#dc2626" : phoneOk ? "#16a34a" : undefined }}
                  suffix={<GreenTick show={phoneOk} />}
                  onBlur={(e) => validatePhone(e.target.value)} />
              </Form.Item>
            </Col>
            <Col {...COL_3}>
              <Form.Item label={<span><span style={{ color: "#e53935", marginRight: 2 }}>*</span>Logo</span>}>
                <Upload
                  beforeUpload={(file) => { if (!file.type.startsWith("image/")) { message.error("Images only!"); return false; } return false; }}
                  fileList={fileList}
                  onChange={({ fileList: fl }) => setFileList(fl)}
                  maxCount={1}
                  listType="picture-card"
                >
                  {fileList.length === 0 && (
                    <div style={{ textAlign: "center" }}>
                      <PlusCircleOutlined style={{ color: "#bbb" }} />
                      <div style={{ fontSize: 11, color: "#bbb", marginTop: 4 }}>Upload</div>
                    </div>
                  )}
                </Upload>
              </Form.Item>
            </Col>
          </Row>

          {/* ── SECTION 2: Features ── */}
          <Divider style={{ margin: "8px 0 16px" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <AppstoreOutlined style={{ color: BRAND_COLOR, fontSize: 15 }} />
            <span style={{ fontWeight: 700, fontSize: 13, color: BRAND_COLOR, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Features <span style={{ color: "#e53935" }}>*</span>
            </span>
            {selectedSubType && (
              <Tag color={selectedSubType === "YEAR" ? "cyan" : selectedSubType === "TRIAL" ? "blue" : "purple"} style={{ marginLeft: 4 }}>
                Showing {selectedSubType === "YEAR" ? "Yearly" : selectedSubType === "TRIAL" ? "Trial" : "Monthly"} Prices
              </Tag>
            )}
          </div>
          {featuresError && (
            <Alert type="warning" message={featuresError} style={{ marginBottom: 12 }}
              action={<Button size="small" onClick={fetchFeatures}>Retry</Button>} />
          )}

          {/* FeatureSelectCards now receives subType to show correct price */}
          <FeatureSelectCards
            features={features}
            loading={featuresLoading}
            value={selectedFeatureIds}
            onChange={onIndustryFeatureChange}
            subType={selectedSubType}
          />

          {selectedFeatureIds.length === 0 && (
            <div style={{ color: "#e53935", fontSize: 12, marginTop: 6 }}>Please select at least one feature</div>
          )}

          {selectedFeatureIds.length > 0 && (
            <div style={{ marginTop: 10, padding: "8px 12px", background: "#eef2ff", borderRadius: 6, fontSize: 12 }}>
              <span style={{ fontWeight: 600, color: BRAND_COLOR }}>Selected Features: </span>
              {selectedFeatureIds.map((id) => (
                <Tag key={id} color="blue" style={{ margin: "2px 4px 2px 0" }}>{featureMap[id]?.featureName}</Tag>
              ))}
              {/* Price breakdown — updates live when subType or features change */}
              <PriceBreakdown
                selectedFeatureIds={selectedFeatureIds}
                featureMap={featureMap}
                subType={selectedSubType}
              />
            </div>
          )}

          {/* ── SECTION 3: Subscription ── */}
          <Divider style={{ margin: "16px 0" }} />
          <div style={{ fontWeight: 700, fontSize: 13, color: BRAND_COLOR, marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Subscription
          </div>
          <Row gutter={[16, 16]}>
            <Col {...COL_4}>
              <Form.Item name="sub_subscriptionType" label="Sub Type" rules={[{ required: true, message: "Required" }]}>
                {/* onChange triggers price recalc + card price update */}
                <Select placeholder="Select type" allowClear onChange={onIndustryFormSubTypeChange}>
                  {subscriptionTypeOptions}
                </Select>
              </Form.Item>
            </Col>
            <Col {...COL_4}>
              <Form.Item label="Start Date">
                <Input value={TODAY.format("DD-MM-YYYY")} readOnly suffix={<CalendarOutlined style={{ color: "#9ca3af" }} />} />
              </Form.Item>
            </Col>
            <Col {...COL_4}>
              <Form.Item name="sub_endDate" label="Expiry Date" rules={[{ required: true, message: "Required" }]}>
                <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY"
                  disabledDate={(d) => d && d.isBefore(TODAY, "day")} />
              </Form.Item>
            </Col>
            <Col {...COL_4}>
              <Form.Item name="sub_paymentStatus" label="Payment Status" rules={[{ required: true, message: "Required" }]}>
                <Select allowClear>{paymentStatusOptions}</Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={[16, 16]}>
            <Col {...COL_3}>
              <Form.Item
                name="sub_amountPaid"
                label={
                  <span>
                    Amount (Rs.)
                    {featureTotalPrice > 0 && (
                      <span style={{ color: BRAND_COLOR, fontSize: 11, marginLeft: 6 }}>
                        Calculated: ₹{featureTotalPrice.toFixed(2)}
                        {selectedSubType === "YEAR" ? " /yr" :
                          selectedSubType === "TRIAL" ? " (trial)" : " /mo"}
                      </span>
                    )}
                  </span>
                }>
                <Input type="number" min={0} step="0.01"
                  placeholder={featureTotalPrice > 0 ? featureTotalPrice.toFixed(2) : "Enter amount"}
                  style={{ borderColor: featureTotalPrice > 0 ? "#c7d2fe" : undefined }} />
              </Form.Item>
            </Col>
          </Row>

          {/* ── SECTION 4: Location ── */}
          <Divider style={{ margin: "8px 0 16px" }} />
          <div style={{ fontWeight: 700, fontSize: 13, color: BRAND_COLOR, marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Location
          </div>

          <Row gutter={[16, 16]}>
            {/* Pincode */}
            <Col {...COL_3}>
              <Form.Item name="pincode" label="Pincode">
                <Input
                  placeholder="Enter 6-digit pincode"
                  maxLength={6}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    industryForm.setFieldsValue({ pincode: val });
                    if (val.length === 6) {
                      fetchAdminPincode(val);
                    } else {
                      setPincodeLoading(false);
                      setPincodeError("");
                      setPincodeOptions([]);
                      setStateList([]);
                      setCityList([]);
                      setSelectedCountry(null);
                      setSelectedState(null);
                      industryForm.setFieldsValue({ city: undefined, area: undefined, addressLine1: "" });
                    }
                  }}
                />
              </Form.Item>
              {pincodeLoading && (
                <p style={{ fontSize: 12, color: "#1677ff", marginTop: -12, marginBottom: 8 }}>⏳ Fetching location...</p>
              )}
              {!pincodeLoading && pincodeError && (
                <p style={{ fontSize: 12, color: "#ff4d4f", marginTop: -12, marginBottom: 8 }}>❌ {pincodeError}</p>
              )}
              {!pincodeLoading && pincodeOptions.length > 0 && (
                <p style={{ fontSize: 12, color: "#52c41a", marginTop: -12, marginBottom: 8 }}>
                  ✓ Location auto-filled — please select your area
                </p>
              )}
            </Col>

            {/* Country */}
            <Col {...COL_3}>
              <Form.Item label="Country">
                <Select
                  placeholder="Select country"
                  allowClear showSearch
                  value={selectedCountry?.countryId}
                  onChange={onCountryChange}
                  filterOption={(input, opt) => opt?.children?.toLowerCase().includes(input.toLowerCase())}
                >
                  {countries.map((c) => (
                    <Option key={c.countryId} value={c.countryId}>{c.countryName}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* State */}
            <Col {...COL_3}>
              <Form.Item label="State">
                <Select
                  placeholder={selectedCountry ? "Select state" : "Select country first"}
                  allowClear showSearch
                  disabled={!selectedCountry}
                  value={selectedState?.stateId}
                  onChange={onStateChange}
                  filterOption={(input, opt) => opt?.children?.toLowerCase().includes(input.toLowerCase())}
                >
                  {stateList.map((s) => (
                    <Option key={s.stateId} value={s.stateId}>{s.stateName}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* City */}
            <Col {...COL_3}>
              <Form.Item name="city" label="City">
                <Select
                  placeholder={selectedState ? "Select city" : "Select state first"}
                  allowClear showSearch
                  disabled={!selectedState}
                  loading={citiesLoad}
                  filterOption={(input, opt) => opt?.children?.toLowerCase().includes(input.toLowerCase())}
                >
                  {cityList.map((c) => (
                    <Option key={c.cityId} value={c.cityName}>{c.cityName}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* Area — selecting fills Address field */}
            <Col {...COL_3}>
              <Form.Item
                name="area"
                label={
                  <span>
                    Area
                    {pincodeOptions.length > 0 && (
                      <span style={{ fontSize: 11, color: "#f97316", marginLeft: 6, fontWeight: 400 }}>* Please select</span>
                    )}
                  </span>
                }
              >
                <Select
                  placeholder={pincodeOptions.length > 0 ? "Select your area" : "Enter pincode first"}
                  allowClear showSearch
                  disabled={pincodeOptions.length === 0}
                  filterOption={(input, opt) => opt?.children?.toLowerCase().includes(input.toLowerCase())}
                  onChange={(val) => {
                    if (val) {
                      const pincode = industryForm.getFieldValue("pincode") || "";
                      // Auto-fill address with selected area + pincode
                      industryForm.setFieldsValue({
                        addressLine1: `${val}, ${pincode}`,
                      });
                    }
                  }}
                >
                  {pincodeOptions.map((name, idx) => (
                    <Option key={idx} value={name}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          {/* Address + Website */}
          <Row gutter={[16, 16]}>
            <Col xs={24} md={16}>
              <Form.Item name="addressLine1" label="Address">
                <Input.TextArea rows={2} placeholder="Door no, Street, Landmark..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="websiteUrl" label="Website URL">
                <Input placeholder="https://example.com" />
              </Form.Item>
            </Col>
          </Row>

          {/* ── SECTION 5: Admin Employee ── */}
          <Divider style={{ margin: "8px 0 16px" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <TeamOutlined style={{ color: BRAND_COLOR, fontSize: 15 }} />
            <span style={{ fontWeight: 700, fontSize: 13, color: BRAND_COLOR, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Admin Employee Account
            </span>
            <Tag color="blue" style={{ marginLeft: 4, fontSize: 11 }}>Role: Admin (auto-assigned)</Tag>
          </div>
          <Row gutter={[16, 16]}>
            <Col {...COL_3}>
              <Form.Item name="emp_employeeName" label="Name"
                rules={[{ required: true, message: "Required" }, { min: 2, message: "Min 2 characters" }]}>
                <Input placeholder="Full name" prefix={<UserOutlined style={{ color: "#9ca3af" }} />} />
              </Form.Item>
            </Col>
            <Col {...COL_3}>
              <Form.Item name="emp_password" label="Password"
                rules={[{ required: true, message: "Required" }, { min: 6, message: "Minimum 6 characters" }]}>
                <Input.Password placeholder="Set password" prefix={<LockOutlined style={{ color: "#9ca3af" }} />} />
              </Form.Item>
            </Col>
            <Col {...COL_3}>
              <Form.Item name="emp_confirmPassword" label="Confirm Password" dependencies={["emp_password"]}
                rules={[
                  { required: true, message: "Required" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("emp_password") === value) return Promise.resolve();
                      return Promise.reject(new Error("Passwords do not match"));
                    },
                  }),
                ]}>
                <Input.Password placeholder="Confirm password" prefix={<LockOutlined style={{ color: "#9ca3af" }} />} />
              </Form.Item>
              {/* ── ADD THIS ── */}
              <Form.Item noStyle dependencies={["emp_password", "emp_confirmPassword"]}>
                {({ getFieldValue }) => {
                  const pass = getFieldValue("emp_password");
                  const confirm = getFieldValue("emp_confirmPassword");
                  if (pass && confirm && pass === confirm) {
                    return (
                      <p style={{ fontSize: 12, color: "#52c41a", marginTop: -12, marginBottom: 8 }}>
                        ✓ Passwords match
                      </p>
                    );
                  }
                  return null;
                }}
              </Form.Item>
            </Col>
          </Row>

          {/* Active toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <Switch checked={isActive} onChange={setIsActive} />
            <span style={{ fontSize: 13, color: isActive ? BRAND_COLOR : "#6b7280" }}>
              {isActive ? "Active" : "Inactive"}
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 14, borderTop: "1px solid #f0f0f0" }}>
            <Button onClick={() => { setAddIndOpen(false); resetIndustryForm(); }}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={indLoading}
              style={{ background: BRAND_COLOR, borderColor: BRAND_COLOR, minWidth: 130 }}>
              {indLoading ? "Creating…" : "Add Industry"}
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  );
};

export default Industry;