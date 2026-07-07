import React, { useEffect, useState, useRef } from "react";
import {
  Form, Input, Button, Typography, Card, Spin, Select,
  Upload,
  Row,
  Col,
  Space
} from "antd";
import {
  MailOutlined,
  LockOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  EditOutlined,
  CheckCircleFilled,
  UserOutlined,
  PhoneOutlined,
  PlusCircleOutlined,
  LoadingOutlined,
  UploadOutlined
} from "@ant-design/icons";
import { showErrorToast, showSuccessToast } from "../../utils/toastutils";
import axios from "../../Axios";
import { ASSET_URL } from "../../Axios";
import { useNavigate, useLocation } from "react-router-dom";

const { Title, Text, Link } = Typography;

/* ─── Screen → Route mapping ───────────────────────────────────── */
const SCREEN_ROUTES = {
  Dashboard: "/app/dashboard",
  Projects: "/app/projects",
  Task: "/app/tasks",
  Leads: "/app/leads",
  Contacts: "/app/contacts",
  Products: "/app/product",
  Expenses: "/app/expenses",
  Modules: "/app/modules",
  Sales: "/app/sales",
  Employee: "/app/employee",
  Asset: "/app/asset",
  Reports: "/app/reports",
  Settings: "/app/settings",
  ActivityLog: "/app/ActivityLog",
};

const SCREEN_PRIORITY = [
  "Dashboard",
  "Projects",
  "Task",
  "Leads",
  "Contacts",
  "Products",
  "Expenses",
  "Modules",
  "Sales",
  "Employee",
  "Reports",
  "Settings",
  "ActivityLog",
];

const getDefaultRoute = (screenAccesses = []) => {
  for (const name of SCREEN_PRIORITY) {
    const hasAccess = screenAccesses.some((s) => s.screenName === name);
    if (hasAccess && SCREEN_ROUTES[name]) return SCREEN_ROUTES[name];
  }
  return "/app/dashboard";
};
/* ─── All seeding constants ──────────────────────────────────────── */
const COMMON_TERMS = `1. Prices are subject to change without prior notice.\n2. Taxes will be charged as applicable.\n3. Payment should be made as per agreed terms.\n4. Goods once sold will not be taken back or exchanged.\n5. All disputes are subject to local jurisdiction.`;
const RECORD_PAYMENT_TERMS = `1. Payment once recorded cannot be modified without approval.\n2. Please verify the amount before confirming payment.\n3. Payment reference number must be provided for tracking.\n4. Partial payments will be adjusted against outstanding balance.\n5. All payment records are subject to audit and verification.`;
const PURCHASE_RAISE_TERMS = `1. Purchase Raise is subject to management approval.\n2. Prices and availability may change at the time of purchase.\n3. Quantity once approved cannot be modified without authorization.\n4. Purchase Raise does not guarantee immediate procurement.\n5. All requests must follow company procurement policy.`;

const TERMS_DEFINITIONS = [
  { typeName: "Quotation", termsTypeId: 1, content: COMMON_TERMS },
  { typeName: "SalesOrder", termsTypeId: 2, content: COMMON_TERMS },
  { typeName: "Invoice", termsTypeId: 3, content: COMMON_TERMS },
  { typeName: "Purchase", termsTypeId: 4, content: COMMON_TERMS },
  { typeName: "Record Payment", termsTypeId: 5, content: RECORD_PAYMENT_TERMS },
  { typeName: "Purchase Raise", termsTypeId: 6, content: PURCHASE_RAISE_TERMS },
];
/* ════════════════════════════════════════════════════════════════ */
const getListFromResponse = (res) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.result)) return d.result;
  if (Array.isArray(d?.items)) return d.items;
  if (Array.isArray(d?.value)) return d.value;
  return [];
};

const generateIndustryCode = (name = "") => {
  const stopWords = ["the", "and", "of", "for", "a", "an", "pvt", "ltd", "inc", "llc"];
  const words = name.trim().split(/\s+/).filter(Boolean);
  const meaningful = words.filter((w) => !stopWords.includes(w.toLowerCase()));
  if (meaningful.length === 0) return "";
  const digitWord = meaningful.find((w) => /\d/.test(w));
  if (digitWord) return digitWord.toUpperCase().slice(0, 6);
  return meaningful.slice(0, 4).map((w) => w[0].toUpperCase()).join("");
};

const runCompleteSetup = async ({
  industryId,
  adminName,
  industryName,
  password,
  email,
  phoneNumber,
  logoFile,
  industryCode,
  addressLine1,
  cityName,
  stateName,
  countryName,
  featureIds,
  featureScreenAccessList,
}) => {
  const todayISO = new Date().toISOString();

  try {
    const profileForm = new FormData();
    profileForm.append("IndustryName", industryName || "");
    profileForm.append("Email", email || "");
    if (industryCode) profileForm.append("IndustryCode", industryCode);
    if (phoneNumber) profileForm.append("PhoneNumber", phoneNumber);
    if (addressLine1) profileForm.append("AddressLine1", addressLine1);
    if (cityName) profileForm.append("City", cityName);
    if (stateName) profileForm.append("StateOrProvince", stateName);
    if (countryName) profileForm.append("CountryName", countryName);
    if (logoFile) profileForm.append("LogoFile", logoFile);
    await axios.put(`/Industry/${industryId}`, profileForm, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const checkIndustry = await axios.get(`/Industry/${industryId}`);
    console.log("UPDATED INDUSTRY", checkIndustry.data);
    if (!checkIndustry.data?.industryCode) {
      throw new Error("IndustryCode not saved");
    }
  } catch (e) {
    console.warn("Industry profile update failed:", e?.response?.data || e?.message);
  }

  const roleRes = await axios.post("/Role", {
    roleId: 0, industryId, roleName: "Admin",
    description: "Administrator role", isActive: true, createdDate: todayISO,
  });
  const newRoleId =
    roleRes.data?.roleId || roleRes.data?.data?.roleId || roleRes.data?.result?.roleId || 0;

  const deptRes = await axios.post("/Department", {
    departmentId: 0, industryId, departmentName: "Administration",
    departmentCode: "ADMIN", isActive: true, createdDate: todayISO,
  });
  const newDepartmentId =
    deptRes.data?.departmentId || deptRes.data?.data?.departmentId || deptRes.data?.result?.departmentId || 0;

  const desigRes = await axios.post("/Designation", {
    designationId: 0, industryId, designationName: "Administrator",
    departmentId: newDepartmentId, level: "1", isActive: true,
  });
  const newDesignationId =
    desigRes.data?.designationId || desigRes.data?.data?.designationId || desigRes.data?.result?.designationId || 0;

  let screenIdList = [];
  if ((featureIds || []).length > 0 && (featureScreenAccessList || []).length > 0) {
    const screenIdSet = new Set();
    featureScreenAccessList
      .filter((f) => (featureIds || []).includes(f.featureId) && f.isActive)
      .forEach((f) => screenIdSet.add(f.screenId));
    screenIdList = Array.from(screenIdSet);
  }

  if (screenIdList.length === 0) {
    try {
      const allScreensRes = await axios.get("/Screen");
      const allScreens = getListFromResponse(allScreensRes);
      screenIdList = allScreens
        .map((s) => s.screenId ?? s.id)
        .filter((id) => id !== undefined && id !== null);
    } catch (e) {
      console.warn("Failed to fetch all screens:", e?.response?.data || e?.message);
    }
  }
  console.log("screenIdList", screenIdList);
  const screenAccessIds = screenIdList.map((sId) => ({
    roleId: newRoleId, screenId: sId, isActive: true,
    createdAt: todayISO, createdBy: 0,
  }));
  console.log("screenAccessIds sending", screenAccessIds);

  await axios.post("/EmployeeDynamic", {
    industryId, employeeName: adminName, employeeCode: "",
    password, email, phoneNumber: phoneNumber || "",
    roleId: newRoleId, designationId: newDesignationId,
    departmentId: newDepartmentId, createdBy: 0, fields: [], screenAccessIds,
  });

  await Promise.all(
    [
      { typeName: "Lead", typeCode: "LEAD" },
      { typeName: "Supplier", typeCode: "SUPPLIER" },
      { typeName: "Customer", typeCode: "CUSTOMER" },
      { typeName: "Client", typeCode: "CLIENT" },
    ].map((ct) =>
      axios.post("/ContactType", {
        industryId, typeName: ct.typeName, typeCode: ct.typeCode, isActive: true, createdBy: "0",
      }).catch((e) => console.warn("ContactType failed:", ct.typeName, e?.response?.data))
    )
  );

  await axios.post("/LeadStatus", {
    industryId, leadStatusName: "New", isActive: true, createdBy: "0",
  }).catch((e) => console.warn("LeadStatus failed:", e?.response?.data));

  await Promise.all(
    [
      { statusCode: "UNPAID", statusName: "Unpaid" },
      { statusCode: "PAID", statusName: "Paid" },
      { statusCode: "PARTIAL_PAID", statusName: "Partial Paid" },
    ].map((s) =>
      axios.post("/InvoiceStatus/Create", {
        industryId, statusCode: s.statusCode, statusName: s.statusName,
        createdDate: todayISO, createdBy: 0,
      }).catch((e) => console.warn("InvoiceStatus failed:", s.statusName, e?.response?.data))
    )
  );

  await Promise.all(
    [
      { statusCode: "UNPAID", statusName: "Unpaid" },
      { statusCode: "PAID", statusName: "Paid" },
    ].map((s) =>
      axios.post("/QuotationStatus/post", {
        quotationStatusId: 0, industryId, statusCode: s.statusCode,
        statusName: s.statusName, isActive: true, createdDate: todayISO, createdBy: 0,
        modifiedDate: todayISO, modifiedBy: 0,
      }).catch((e) => console.warn("QuotationStatus failed:", s.statusName, e?.response?.data))
    )
  );

  await Promise.all(
    ["Unpaid", "Paid"].map((name) =>
      axios.post("/SalesOrderPaymentStatus", {
        industryId, paymentName: name, createdBy: 0,
      }).catch((e) => console.warn("SalesOrderStatus failed:", name, e?.response?.data))
    )
  );

  await Promise.all(
    ["Unpaid", "Partial", "Paid", "Overdue"].map((name) =>
      axios.post("/PaymentStatus", {
        industryId, statusName: name, createdBy: 0,
      }).catch((e) => console.warn("PaymentStatus failed:", name, e?.response?.data))
    )
  );

  await Promise.all(
    TERMS_DEFINITIONS.map(({ termsTypeId, content }) =>
      axios.post("/TermsAndCondition", {
        industryId, termsTypeId, termsContent: content, isDefault: true, createdBy: "0",
      }).catch((e) => console.warn("TermsAndCondition failed:", termsTypeId, e?.response?.data))
    )
  );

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
      axios.post("/AttendanceStatus", {
        id: 0, industryId, status: s.status, description: s.description,
      }).catch((e) => console.warn("AttendanceStatus failed:", s.status, e?.response?.data))
    )
  );

  await Promise.all(
    [
      { projectStatusName: "Pending", statusCode: "pending" },
      { projectStatusName: "Not Started", statusCode: "NOT_STARTED" },
      { projectStatusName: "In Progress", statusCode: "IN_PROGRESS" },
      { projectStatusName: "On Hold", statusCode: "ON_HOLD" },
      { projectStatusName: "Completed", statusCode: "COMPLETED" },
      { projectStatusName: "Cancelled", statusCode: "CANCELLED" },
    ].map((ps) =>
      axios.post("/ProjectStatus", {
        projectStatusName: ps.projectStatusName, statusCode: ps.statusCode,
        industryId, createdBy: "0",
      }).catch((e) => console.warn("ProjectStatus failed:", ps.projectStatusName, e?.response?.data))
    )
  );

  await Promise.all(
    [
      { statusName: "Pending", statusCode: "PENDING" },
      { statusName: "Hold", statusCode: "HOLD" },
      { statusName: "In Progress", statusCode: "IN_PROGRESS" },
      { statusName: "Completed", statusCode: "COMPLETED" },
    ].map((ts) =>
      axios.post("/TasksStatus/Create", {
        industryId, statusCode: ts.statusCode, statusName: ts.statusName,
        isActive: true, createdBy: 0, createdAt: todayISO,
      }).catch((e) => console.warn("TasksStatus failed:", ts.statusName, e?.response?.data))
    )
  );

  await Promise.all(
    [
      { priorityName: "Low", priorityCode: "LOW" },
      { priorityName: "Medium", priorityCode: "MEDIUM" },
      { priorityName: "High", priorityCode: "HIGH" },
    ].map((tp) =>
      axios.post("/TasksPriority/Create", {
        industryId, priorityCode: tp.priorityCode, priorityName: tp.priorityName,
        isActive: true, createdBy: 0, createdAt: todayISO,
      }).catch((e) => console.warn("TasksPriority failed:", tp.priorityName, e?.response?.data))
    )
  );

  await axios.post("/PrintAlignment/Create", {
    industryId, alignment: "center", createdBy: "0", createdAt: todayISO,
  }).catch((e) => console.warn("PrintAlignment failed:", e?.response?.data));
};


const Login = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { Title, Text, Link } = Typography;
  const { Option } = Select;
  const location = useLocation();
  const otpRefs = useRef([]);
  const [setupForm] = Form.useForm();

  const [setupMode, setSetupMode] = useState(false);
  const [setupSubmitLoading, setSetupSubmitLoading] = useState(false);
  const [setupStatus, setSetupStatus] = useState(null);
  const [setupProgress, setSetupProgress] = useState("");

  const [setupHint, setSetupHint] = useState(null);
  const [setupHintChecking, setSetupHintChecking] = useState(false);
  const emailCheckTimeoutRef = useRef(null);
  const otpVerifyingRef = useRef(false);

  // Email locked on the plain login form when we arrived via the
  // pricing/trial redirect and setup isn't complete yet (no admin
  // password exists for this email until CompleteSetup runs).
  const [lockedLoginEmail, setLockedLoginEmail] = useState(null);

  const [loading, setLoading] = useState(false);
  const [isOtpMode, setIsOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpIndustries, setOtpIndustries] = useState([]);
  const [showOtpPicker, setShowOtpPicker] = useState(false);
  const [resolvedOtpIndustryId, setResolvedOtpIndustryId] = useState(null);
  const [otpTimer, setOtpTimer] = useState(0);
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const timerRef = useRef(null);
  const [selectedIndustry, setSelectedIndustry] = useState(null);
  const [overlayLoading, setOverlayLoading] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  // Smart login states
  const [industries, setIndustries] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const [pendingCreds, setPendingCreds] = useState(null);
  const [industryLoading, setIndustryLoading] = useState(false);

  // ── NEW: Setup card OTP states ──────────────────────────────────
  const setupOtpRefs = useRef([]);
  const setupOtpTimerRef = useRef(null);
  const [setupOtpDigits, setSetupOtpDigits] = useState(["", "", "", "", "", ""]);
  const [setupOtpSent, setSetupOtpSent] = useState(false);
  const [setupOtpVerified, setSetupOtpVerified] = useState(false);
  const [setupOtpLoading, setSetupOtpLoading] = useState(false);
  const [setupOtpTimer, setSetupOtpTimer] = useState(0);
  // ── END NEW ─────────────────────────────────────────────────────

  /* ─── Timer helpers ───────────────────────────────────────────── */
  const startOtpTimer = () => {
    setOtpTimer(300);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setOtpTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopOtpTimer = () => {
    clearInterval(timerRef.current);
    setOtpTimer(0);
  };

  useEffect(() => () => clearInterval(timerRef.current), []);

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // ── NEW: Setup card OTP timer ────────────────────────────────────
  const startSetupOtpTimer = () => {
    setSetupOtpTimer(300);
    clearInterval(setupOtpTimerRef.current);
    setupOtpTimerRef.current = setInterval(() => {
      setSetupOtpTimer((prev) => {
        if (prev <= 1) {
          clearInterval(setupOtpTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };
  // ── END NEW ─────────────────────────────────────────────────────

  /* ─── Theme helpers ───────────────────────────────────────────── */
  const applyThemeToCSS = (theme) => {
    if (!theme) return;
    const root = document.documentElement;
    root.style.setProperty("--sidebar-bg", theme.sidebarBgColor);
    root.style.setProperty("--sidebar-text", theme.sidebarTextColor);
    root.style.setProperty("--sidebar-active", theme.sidebarActiveColor);
    root.style.setProperty("--sidebar-hover", theme.sidebarHoverColor);
    root.style.setProperty("--btn-bg", theme.buttonBgColor);
    root.style.setProperty("--btn-text", theme.buttonTextColor);
    root.style.setProperty("--btn-hover", theme.buttonHoverColor);
  };

  const fetchThemeType = async (industryId) => {
    try {
      const res = await axios.get(`/IndustrySelectTheme/${industryId}`);
      return (res.data?.themeType ?? "default").toLowerCase();
    } catch {
      return "default";
    }
  };

  const fetchCustomTheme = async (industryId) => {
    try {
      const res = await axios.get(`/IndustryCustomTheme/${industryId}`);
      const list = Array.isArray(res.data)
        ? res.data
        : res.data
          ? [res.data]
          : [];
      return (
        list.find((t) => t.isActive === 1 || t.isActive === true) ??
        list[0] ??
        null
      );
    } catch {
      return null;
    }
  };

  /* ─── Reset & Open setup card ─────────────────────────────────────── */
  const resetSetupCard = () => {
    setupForm.resetFields();
    setSetupStatus(null);
    setSetupProgress("");
    // ── NEW: also reset OTP states when closing/resetting the setup card ──
    setSetupOtpSent(false);
    setSetupOtpVerified(false);
    setSetupOtpDigits(["", "", "", "", "", ""]);
    setSetupOtpTimer(0);
    clearInterval(setupOtpTimerRef.current);
    // ── END NEW ──────────────────────────────────────────────────────────
  };

  const openSetupCard = (statusData, email) => {
    setSetupStatus(statusData);
    setupForm.resetFields();
    setSetupMode(true);

    const normalizedEmail = (email || "").trim().toLowerCase();
    if (normalizedEmail) {
      setupForm.setFieldsValue({ setupEmail: normalizedEmail });
      form.setFieldsValue({ email: normalizedEmail });
      setLockedLoginEmail(normalizedEmail);
    }
  };

  /* Close (✕) — collapse back to the login form without losing the
     in-progress account; email stays locked, hint button / navbar
     button can reopen the card. */
  const closeSetupCard = () => {
    setSetupMode(false);
    resetSetupCard();
  };

  /* ─── On mount ── */
  useEffect(() => {
    // ✅ If the user was kicked here due to a session expiry (401 interceptor),
    // do NOT auto-open the setup card — it means they are an existing user
    // whose token expired, not a new user who needs to complete registration.
    const params = new URLSearchParams(window.location.search);
    if (params.get("sessionExpired") === "1" || params.get("passwordChanged") === "1") {
      // Clean up any stale setup keys so the setup card doesn't re-trigger
      sessionStorage.removeItem("setupEmail");
      localStorage.removeItem("setupEmail");

      if (params.get("passwordChanged") === "1") {
        showErrorToast(
          "Your password was changed on another device. Please log in again."
        );
      }
      return;
    }

    const emailFromState = location.state?.setupEmail;
    const emailFromSession = sessionStorage.getItem("setupEmail");
    const emailFromLocal = localStorage.getItem("setupEmail");
    const triggerEmail = emailFromState || emailFromSession || emailFromLocal;
    if (!triggerEmail) return;
    // Keep both storages in sync so a refresh/back-button still finds it.
    sessionStorage.setItem("setupEmail", triggerEmail);
    localStorage.setItem("setupEmail", triggerEmail);
    (async () => {
      try {
        const res = await axios.post("/IndustrySetup/check-setup", {
          email: triggerEmail.trim().toLowerCase(),
        });
        const data = res.data;
        if (!data?.hasIndustry) return;
        if (data.isSetupComplete) {
          sessionStorage.removeItem("setupEmail");
          localStorage.removeItem("setupEmail");
          form.setFieldsValue({ email: triggerEmail.trim().toLowerCase() });
          return;
        }
        // Setup isn't done yet — there's no admin/password for this email
        // yet, so pre-fill + lock the email on the plain login form too
        // (covers the case where they land here via back button instead
        // of the redirect that opens the setup card directly).
        form.setFieldsValue({ email: triggerEmail.trim().toLowerCase() });
        setLockedLoginEmail(triggerEmail.trim().toLowerCase());
        openSetupCard(data, triggerEmail);
      } catch (err) {
        console.warn("check-setup failed:", err?.message);
      }
    })();
  }, []);

  const checkIndustrySetupForEmail = async (rawEmail) => {
    const email = (rawEmail || "").trim().toLowerCase();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) { setSetupHint(null); return; }
    setSetupHintChecking(true);
    try {
      const res = await axios.post("/IndustrySetup/check-setup", { email });
      const data = res.data;
      if (data?.hasIndustry && !data?.isSetupComplete) setSetupHint(data);
      else setSetupHint(null);
    } catch {
      setSetupHint(null);
    } finally {
      setSetupHintChecking(false);
    }
  };

  const handleLoginEmailChange = (e) => {
    const val = e.target.value;
    setSetupHint(null);
    clearInterval(timerRef.current);
    clearTimeout(emailCheckTimeoutRef.current);
    emailCheckTimeoutRef.current = setTimeout(() => checkIndustrySetupForEmail(val), 600);
  };

  const handleLoginEmailBlur = (e) => {
    clearTimeout(emailCheckTimeoutRef.current);
    checkIndustrySetupForEmail(e.target.value);
  };

  /* ─── Complete Setup Submit ─────────────────────────────────── */
  const handleCompleteSetup = async (values) => {
    if (!setupStatus) return;
    const { industryId } = setupStatus;

    // ── NEW: adminName is no longer collected from the form (OTP flow).
    //    We derive it from the email prefix as a fallback, or you can
    //    adjust the API call below to omit it entirely if the backend
    //    allows. ──
    const adminName = values.adminName?.trim() || (values.setupEmail || "").split("@")[0];
    // ── END NEW ──

    // ── COMMENTED OUT (old password flow) ──
    // const password = values.adminPassword;
    // if (!adminName || !password) { showErrorToast("Please fill all required fields"); return; }
    // if (password !== values.adminConfirmPassword) { showErrorToast("Passwords do not match"); return; }
    // ── END COMMENTED OUT ──

    const email = (values.setupEmail || "").trim().toLowerCase();

    // ── NEW: Guard — OTP must be verified before submitting ──
    if (!setupOtpVerified) {
      showErrorToast("Please verify your email via OTP first.");
      return;
    }
    // ── END NEW ──

    if (!adminName) { showErrorToast("Please fill all required fields"); return; }

    setSetupSubmitLoading(true);
    try {
      let featureIds = [];
      const raw =
        sessionStorage.getItem("featureIds") ||
        localStorage.getItem("featureIds");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            featureIds = parsed.map(Number).filter(Boolean);
          } else {
            featureIds = raw.split(",").map(Number).filter(Boolean);
          }
        } catch {
          featureIds = raw.split(",").map(Number).filter(Boolean);
        }
      }
      console.log("featureIds", featureIds);

      let featureScreenAccessList = [];
      if (featureIds.length > 0) {
        setSetupProgress("Loading feature access...");
        const results = await Promise.all(
          featureIds.map((id) =>
            axios.get(`/FeatureScreenAccess/GetByFeatureId/${id}`)
              .then((r) => getListFromResponse(r))
              .catch(() => [])
          )
        );
        featureScreenAccessList = results.flat();
        console.log("featureScreenAccessList", featureScreenAccessList);
      }

      setSetupProgress("Saving your details...");

      const formData = new FormData();
      formData.append("IndustryId", industryId);
      formData.append("IndustryName", setupStatus?.industryName);
      formData.append("AdminName", adminName);
      formData.append("Email", email);

      // ── COMMENTED OUT (old password flow — password came from form field) ──
      // formData.append("Password", password);
      // ── END COMMENTED OUT ──

      // ── NEW: No password required — user authenticated via OTP ──
      formData.append("Password", "");
      // ── END NEW ──

      formData.append("PhoneNumber", "");
      formData.append("CountryName", "");
      formData.append("StateName", "");
      formData.append("CityName", "");

      featureIds.forEach(id => {
        formData.append("FeatureIds", id);
      });

      await axios.post(
        "/IndustrySetupFinal/CompleteSetup",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      sessionStorage.removeItem("setupEmail");
      localStorage.removeItem("setupEmail");
      sessionStorage.removeItem("industryId");
      localStorage.removeItem("industryId");
      setLockedLoginEmail(null);

      setSetupProgress("Logging you in...");
      try {
        // ── NEW: Login via OTP industry endpoint since there's no password ──
        const loginRes = await axios.post("/Email/otp-industry-login", {
          email,
          industryId,
        });
        // ── END NEW ──

        // ── COMMENTED OUT (old password-based auto-login after setup) ──
        // const loginRes = await axios.post("/Auth/login", { industryId, email, password });
        // ── END COMMENTED OUT ──

        await handlePostLogin(loginRes);
      } catch (loginErr) {
        console.error("Auto-login after setup failed:", loginErr);
        showSuccessToast("Setup complete! Please log in.");
        setSetupMode(false);
        resetSetupCard();
        form.setFieldsValue({ email });
      }
    } catch (err) {
      console.error("Setup error:", err);
      showErrorToast(err?.response?.data?.message || "Setup failed. Please try again.");
    } finally {
      setSetupSubmitLoading(false);
      setSetupProgress("");
    }
  };

  // ── NEW: Send OTP from setup card ───────────────────────────────
  // Before sending OTP, we first call GET /Industry/by-email?email=...
  // to confirm this email exists in the Industry table.
  // If the email is NOT found (404 or empty response) → show error, block OTP send.
  // If the email IS found → proceed to send OTP normally.
  const handleSetupSendOtp = async () => {
    try {
        const email = setupForm.getFieldValue("setupEmail");
        if (!email) { showErrorToast("Please enter email first"); return; }

        setSetupOtpLoading(true);

        // Use the new setup-specific endpoint — checks industry table, not employee
        await axios.post("/Email/send-setup-otp", { 
            email, 
            purpose: "setup" 
        });

       

        showSuccessToast("OTP sent successfully");
        setSetupOtpDigits(["", "", "", "", "", ""]);
        setSetupOtpSent(true);
        startSetupOtpTimer();

    } catch (err) {
        showErrorToast(err?.response?.data?.message || "Failed to send OTP");
    } finally {
        setSetupOtpLoading(false);
    }
};
  // ── END NEW ─────────────────────────────────────────────────────

  // ── NEW: Resend OTP from setup card ─────────────────────────────
  const handleSetupResendOtp = async () => {
    try {
      const email = setupForm.getFieldValue("setupEmail");
      if (!email) { showErrorToast("Email not found"); return; }
      setSetupOtpLoading(true);
       
     await axios.post("/Email/send-setup-otp", { email, purpose: "setup" });
            

      showSuccessToast("OTP resent successfully");
      setSetupOtpDigits(["", "", "", "", "", ""]);
      startSetupOtpTimer();
    } catch (err) {
      showErrorToast(err?.response?.data?.message || "Failed to resend OTP");
    } finally {
      setSetupOtpLoading(false);
    }
  };
  // ── END NEW ─────────────────────────────────────────────────────

  // ── NEW: Verify OTP from setup card ─────────────────────────────
 const handleSetupVerifyOtp = async (digits) => {
    try {
        const email = setupForm.getFieldValue("setupEmail");
        const otpCode = (digits || setupOtpDigits).join("");
        if (otpCode.length !== 6) { 
            showErrorToast("Please enter a valid 6-digit OTP"); 
            return; 
        }
        setSetupOtpLoading(true);

        // Use setup-specific verify — no employee join, just validates OTP
        await axios.post("/Email/verify-setup-otp", { email, otpCode });
        
        setSetupOtpVerified(true);
        showSuccessToast("Email verified!");
    } catch (err) {
        showErrorToast(err?.response?.data?.message || "Invalid OTP");
    } finally {
        setSetupOtpLoading(false);
    }
};
  // ── END NEW ─────────────────────────────────────────────────────

  // ── NEW: OTP digit handlers for setup card ──────────────────────
  const handleSetupOtpDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, "").slice(-1);
    const newDigits = [...setupOtpDigits];
    newDigits[index] = cleaned;
    setSetupOtpDigits(newDigits);
    if (cleaned && index < 5) setupOtpRefs.current[index + 1]?.focus();
    if (newDigits.every((d) => d !== "") && newDigits.join("").length === 6) {
      handleSetupVerifyOtp(newDigits);
    }
  };

  const handleSetupOtpKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (setupOtpDigits[index]) {
        const newDigits = [...setupOtpDigits];
        newDigits[index] = "";
        setSetupOtpDigits(newDigits);
      } else if (index > 0) {
        setupOtpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      setupOtpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      setupOtpRefs.current[index + 1]?.focus();
    }
  };

  const handleSetupOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const newDigits = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) newDigits[i] = pasted[i];
    setSetupOtpDigits(newDigits);
    const nextEmpty = newDigits.findIndex((d) => d === "");
    const focusIdx = nextEmpty === -1 ? 5 : nextEmpty;
    setupOtpRefs.current[focusIdx]?.focus();
    if (newDigits.every((d) => d !== "")) handleSetupVerifyOtp(newDigits);
  };
  // ── END NEW ─────────────────────────────────────────────────────

  const loadAndApplyTheme = async (industryId) => {
    try {
      const themeType = (await fetchThemeType(industryId)).toLowerCase();
      localStorage.setItem("industryThemeType", themeType);

      let themeToApply = null;

      if (themeType === "custom") {
        const custom = await fetchCustomTheme(industryId);
        if (custom) {
          themeToApply = {
            sidebarBgColor: custom.sidebarBgColor,
            sidebarTextColor: custom.sidebarTextColor,
            sidebarActiveColor: custom.sidebarActiveColor,
            sidebarHoverColor: custom.sidebarHoverColor,
            buttonBgColor: custom.buttonBgColor,
            buttonTextColor: custom.buttonTextColor,
            buttonHoverColor: custom.buttonHoverColor,
          };
        }
      } else {
        const res = await axios.get("/IndustryDefaultTheme/GetAll");
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : [];
        const d =
          list.find((item) => item.industryId === industryId) ?? list[0];
        themeToApply = d
          ? {
            sidebarBgColor: d.sidebarBgColor,
            sidebarTextColor: d.sidebarTextColor,
            sidebarActiveColor: d.sidebarActiveColor,
            sidebarHoverColor: d.sidebarHoverColor,
            buttonBgColor: d.buttonBgColor,
            buttonTextColor: d.buttonTextColor,
            buttonHoverColor: d.buttonHoverColor,
          }
          : null;
      }

      if (!themeToApply) return;
      localStorage.setItem("industryTheme", JSON.stringify(themeToApply));
      applyThemeToCSS(themeToApply);
      window.dispatchEvent(new Event("theme-change"));
    } catch (err) {
      console.warn("Theme load skipped:", err?.message);
    }
  };

  /* ─── Post-login setup ────────────────────────────────────────── */
  const handlePostLogin = async (res) => {
    const { user, token } = res.data;

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("industryId", user?.industryId);
    localStorage.setItem("industryName", user?.industryName);
    localStorage.setItem("industryCode", user?.industryCode);
    localStorage.setItem("industrySlug", user?.industrySlug ?? "");

    if (user?.industryType) {
      localStorage.setItem("industryType", user.industryType.toLowerCase());
    }

    localStorage.setItem("employeeId", user?.employeeId);
    localStorage.setItem("employeeName", user?.employeeName);
    localStorage.setItem("roleId", user?.roleId);
    localStorage.setItem("roleName", user?.roleName);

    localStorage.setItem(
      "screenAccesses",
      JSON.stringify(user?.screenAccesses || [])
    );

    const allFeatures =
      user?.subscriptions?.flatMap((sub) => sub?.features || []) || [];

    if (allFeatures.length > 0) {
      localStorage.setItem(
        "featureIds",
        allFeatures.map((f) => f.featureId).join(",")
      );
      localStorage.setItem(
        "featureNames",
        allFeatures.map((f) => f.featureName).join(",")
      );

      const activeSub =
        user.subscriptions.find((s) => s.isActiveSubscription) ??
        user.subscriptions[0];

      if (activeSub) {
        localStorage.setItem(
          "subscriptionStartDate",
          activeSub.startDate ? new Date(activeSub.startDate).toISOString() : ""
        );
        localStorage.setItem(
          "subscriptionEndDate",
          activeSub.endDate ? new Date(activeSub.endDate).toISOString() : ""
        );
      }
    }

    console.log("featureIds saved", localStorage.getItem("featureIds"));

    if (user?.logoUrl) {
      localStorage.setItem("industryLogo", user.logoUrl);
    }

    try {
      const alignRes = await axios.get(
        `/PrintAlignment/GetByIndustryId/${user?.industryId}`
      );
      const alignData = Array.isArray(alignRes.data) ? alignRes.data[0] : alignRes.data;
      localStorage.setItem("addressAlignment", alignData?.alignment || "left");
    } catch {
      localStorage.setItem("addressAlignment", "left");
    }

    showSuccessToast("Login successful!");
    await loadAndApplyTheme(user?.industryId);
    window.location.replace(getDefaultRoute(user?.screenAccesses || []));
  };

  /* ─── STEP 1: Smart login ─────────────────────────────────────── */
  const onFinish = async (values) => {
    try {
      setLoading(true);

      const smartRes = await axios.post("/Auth/smart-login", {
        email: values.email,
        password: values.password,
      });

      const industryList = Array.isArray(smartRes.data)
        ? smartRes.data
        : smartRes.data?.industries || [];

      if (!industryList || industryList.length === 0) {
        showErrorToast("No industry found for this account.");
        return;
      }

      if (industryList.length === 1) {
        await doLogin(values.email, values.password, industryList[0], false);
      } else {
        setPendingCreds({ email: values.email, password: values.password });
        setIndustries(industryList);
        setShowPicker(true);
      }
    } catch (err) {
      showErrorToast(err?.response?.data?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  /* ─── STEP 2: Actual login ────────────────────────────────────── */
  const doLogin = async (email, password, industry, showOverlay = false) => {
    try {
      if (showOverlay) setOverlayLoading(true);
      else setLoading(true);

      localStorage.setItem("industryId", industry.industryId);
      localStorage.setItem("industryName", industry.industryName);
      localStorage.setItem("industrySlug", industry.industrySlug);
      localStorage.setItem("industryType", industry.industryType?.toLowerCase() ?? "");
      if (industry.logoUrl) localStorage.setItem("industryLogo", industry.logoUrl);
      if (industry.features?.length > 0) {
        localStorage.setItem("industryFeatures", JSON.stringify(industry.features));
        localStorage.setItem("featureIds", industry.features.map((f) => f.featureId).join(","));
        localStorage.setItem("featureNames", industry.features.map((f) => f.featureName).join(","));
      }

      const res = await axios.post("/Auth/login", {
        industryId: industry.industryId,
        email,
        password,
      });
      await handlePostLogin(res);
    } catch (err) {
      showErrorToast(err?.response?.data?.message || "Login failed");
    } finally {
      if (!showOverlay) setLoading(false);
    }
  };

  const handleIndustrySelect = async (industry) => {
    if (!pendingCreds) return;
    await doLogin(pendingCreds.email, pendingCreds.password, industry, true);
  };

  /* ─── Core OTP send logic (shared) ───────────────────────────── */
  const sendOtpToIndustry = async (email, industry) => {
    localStorage.setItem("industryId", industry.industryId);
    localStorage.setItem("industryName", industry.industryName);
    localStorage.setItem("industrySlug", industry.industrySlug);
    localStorage.setItem("industryType", industry.industryType?.toLowerCase() ?? "");
    if (industry.logoUrl) localStorage.setItem("industryLogo", industry.logoUrl);

     
    await axios.post("/Email/send-otp", {
      email,
      industryId: industry.industryId,
      purpose: "login",
    });

           


    setResolvedOtpIndustryId(industry.industryId);
    showSuccessToast("OTP sent successfully");
    setOtpSent(true);
    setOtpDigits(["", "", "", "", "", ""]);
    form.setFieldsValue({ otp: "" });
    stopOtpTimer();
    startOtpTimer();
  };

  /* ─── Send OTP (initial) ──────────────────────────────────────── */
  const handleSendOtp = async () => {
  try {
    const email = form.getFieldValue("email");
    if (!email) {
      showErrorToast("Please enter email first");
      return;
    }

    setOtpLoading(true);
    setOtpVerified(false);

    // ✅ Use new email-only endpoint — no industryId needed
    await axios.post("/Email/send-otp-email", { 
      email, 
      purpose: "login" 
    });

    showSuccessToast("OTP sent successfully");
    setOtpSent(true);
    setOtpDigits(["", "", "", "", "", ""]);
    form.setFieldsValue({ otp: "" });
    stopOtpTimer();
    startOtpTimer();
  } catch (err) {
    showErrorToast(err?.response?.data?.message || "Failed to send OTP");
  } finally {
    setOtpLoading(false);
  }
};

  /* ─── Resend OTP ──────────────────────────────────────────────── */
  const handleResendOtp = async () => {
  try {
    const email = form.getFieldValue("email");
    if (!email) {
      showErrorToast("Email not found");
      return;
    }

    setOtpLoading(true);

    // ✅ Same email-only endpoint for resend too
    await axios.post("/Email/send-otp-email", { 
      email, 
      purpose: "login" 
    });

    showSuccessToast("OTP resent successfully");
    setOtpDigits(["", "", "", "", "", ""]);
    form.setFieldsValue({ otp: "" });
    stopOtpTimer();
    startOtpTimer();
  } catch (err) {
    showErrorToast(err?.response?.data?.message || "Failed to resend OTP");
  } finally {
    setOtpLoading(false);
  }
};

  /* ─── OTP Industry picker select ─────────────────────────────── */
  const handleOtpIndustrySelect = async (industry, showOverlay = true) => {
  if (!otpVerified) {
    showErrorToast("Please verify OTP first");
    return;
  }

  try {
    if (showOverlay) setOverlayLoading(true);
    const email = form.getFieldValue("email");

    // Mirror doLogin's pre-login localStorage writes so OTP login
    // stores the same details as password login
    localStorage.setItem("industryId", industry.industryId);
    localStorage.setItem("industryName", industry.industryName);
    localStorage.setItem("industrySlug", industry.industrySlug);
    localStorage.setItem("industryType", industry.industryType?.toLowerCase() ?? "");
    if (industry.logoUrl) localStorage.setItem("industryLogo", industry.logoUrl);
    if (industry.features?.length > 0) {
      localStorage.setItem("industryFeatures", JSON.stringify(industry.features));
      localStorage.setItem("featureIds", industry.features.map((f) => f.featureId).join(","));
      localStorage.setItem("featureNames", industry.features.map((f) => f.featureName).join(","));
    }

    const res = await axios.post("/Email/otp-industry-login", {
      email,
      industryId: industry.industryId,
    });

    await handlePostLogin(res);
  } catch (err) {
    showErrorToast(err?.response?.data?.message || "Industry login failed");
  } finally {
    setOverlayLoading(false);
  }
};

  /* ─── Verify OTP ──────────────────────────────────────────────── */
  const handleVerifyOtp = async (digits) => {
     if (otpVerifyingRef.current) return;  // ← block concurrent calls
  otpVerifyingRef.current = true;  
    try {
      const email = form.getFieldValue("email");
      const otpCode = (digits || otpDigits).join("");

      if (otpCode.length !== 6) {
        showErrorToast("Please enter a valid 6-digit OTP");
        return;
      }

      setLoading(true);

      const verifyRes = await axios.post("/Email/verify-otp", { email, otpCode });
      console.log("Verify OTP Response:", verifyRes.data);
      setOtpVerified(true);

        if (verifyRes.data?.token && verifyRes.data?.user) {
  const allFeatures = verifyRes.data.user?.subscriptions?.flatMap(s => s?.features || []) || [];
  if (allFeatures.length > 0) {
    localStorage.setItem("industryFeatures", JSON.stringify(allFeatures));
  }
  await handlePostLogin(verifyRes);
  return;
}

      const industriesRes = await axios.get(
        `/Auth/industries-by-email?email=${encodeURIComponent(email)}`
      );
      const industryList = Array.isArray(industriesRes.data) ? industriesRes.data : [];

      if (industryList.length === 0) {
        showErrorToast("No industries found for this account");
        return;
      }

      if (industryList.length === 1) {
        await handleOtpIndustrySelect(industryList[0], false);
      } else {
        setOtpIndustries(industryList);
        setShowOtpPicker(true);
        setOtpSent(false);
      }
    } catch (err) {
      console.error("OTP Verify Error:", err);
      showErrorToast(err?.response?.data?.message || err?.response?.data || "Invalid OTP");
    } finally {
      setLoading(false);
      otpVerifyingRef.current = false;
    }
  };

  /* ─── Individual OTP box key handler ─────────────────────────── */
  const handleOtpDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, "").slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = cleaned;
    setOtpDigits(newDigits);
    form.setFieldsValue({ otp: newDigits.join("") });

    if (cleaned && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

    if (newDigits.every((d) => d !== "") && newDigits.join("").length === 6) {
      handleVerifyOtp(newDigits);
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (otpDigits[index]) {
        const newDigits = [...otpDigits];
        newDigits[index] = "";
        setOtpDigits(newDigits);
        form.setFieldsValue({ otp: newDigits.join("") });
      } else if (index > 0) {
        otpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const newDigits = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) newDigits[i] = pasted[i];
    setOtpDigits(newDigits);
    form.setFieldsValue({ otp: newDigits.join("") });
    const nextEmpty = newDigits.findIndex((d) => d === "");
    const focusIdx = nextEmpty === -1 ? 5 : nextEmpty;
    otpRefs.current[focusIdx]?.focus();
    if (newDigits.every((d) => d !== "")) handleVerifyOtp(newDigits);
  };

  /* ─── Switch to OTP mode ──────────────────────────────────────── */
  const switchToOtpMode = () => {
    const currentEmail = form.getFieldValue("email");
    setIsOtpMode(true);
    form.setFieldsValue({ password: undefined, otp: undefined });
    if (currentEmail) form.setFieldsValue({ email: currentEmail });
  };

  /* ─── Switch back to password mode ───────────────────────────── */
  const switchToPasswordMode = () => {
    const currentEmail = form.getFieldValue("email");
    setIsOtpMode(false);
    setOtpSent(false);
    setOtpVerified(false);
    setShowOtpPicker(false);
    setResolvedOtpIndustryId(null);
    setOtpDigits(["", "", "", "", "", ""]);
    stopOtpTimer();
    form.resetFields();
    if (currentEmail) form.setFieldsValue({ email: currentEmail });
  };

  /* ─── UI ──────────────────────────────────────────────────────── */
  return (
    <div className="login-container" style={{ position: "relative" }}>
      {/* ══ HOMEPAGE-MATCHING BACKGROUND ══ */}
      <style>{`
        .login-container::before {
          content: '';
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          background-image:
            linear-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.14) 1px, transparent 1px);
          background-size: 44px 44px;
        }

        .login-container::after {
          content: '';
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          background:
            radial-gradient(ellipse 75% 60% at 8% 0%,   rgba(120, 60, 255, 0.30) 0%, transparent 65%),
            radial-gradient(ellipse 70% 55% at 52% 38%,  rgba(74, 88, 255, 0.20) 0%, rgba(93, 63, 230, 0.16) 44%, transparent 70%),
            radial-gradient(ellipse 65% 55% at 100% 8%,  rgba(0, 126, 255, 0.34) 0%, rgba(20, 80, 255, 0.22) 42%, transparent 68%),
            radial-gradient(ellipse 55% 45% at 50% 98%,  rgba(80, 40, 200, 0.18) 0%, transparent 60%),
            radial-gradient(ellipse 40% 35% at 20% 60%,  rgba(100, 50, 220, 0.14) 0%, transparent 55%);
        }

        .login-container {
          background: linear-gradient(90deg, #06040f 0%, #14103a 38%, #0b2f73 70%, #03163f 100%) !important;
          background-color: unset !important;
        }

        @keyframes login-orbFloat {
          0%   { transform: translate(0px, 0px) scale(1.00); }
          20%  { transform: translate(28px, -38px) scale(1.05); }
          40%  { transform: translate(-18px, 32px) scale(0.96); }
          60%  { transform: translate(36px, 18px) scale(1.04); }
          80%  { transform: translate(-24px, -22px) scale(0.98); }
          100% { transform: translate(0px, 0px) scale(1.00); }
        }

        .login-bg-orb {
          position: fixed;
          border-radius: 50%;
          filter: blur(90px);
          animation: login-orbFloat linear infinite;
          pointer-events: none;
          z-index: 0;
        }
        .login-bg-orb1 {
          width: 700px; height: 700px;
          background: radial-gradient(circle at 40% 40%, rgba(139, 60, 255, 0.55), rgba(80, 20, 180, 0.20) 60%, transparent);
          top: -18%; left: -12%; opacity: 0.55; animation-duration: 26s;
        }
        .login-bg-orb2 {
          width: 560px; height: 560px;
          background: radial-gradient(circle at 50% 50%, rgba(0, 145, 255, 0.58), rgba(24, 86, 255, 0.24) 58%, transparent);
          top: 10%; right: -10%; opacity: 0.52; animation-duration: 20s; animation-delay: -7s;
        }
        .login-bg-orb3 {
          width: 480px; height: 480px;
          background: radial-gradient(circle at 50% 50%, rgba(110, 40, 240, 0.45), rgba(70, 20, 180, 0.16) 60%, transparent);
          bottom: 0%; left: 25%; opacity: 0.40; animation-duration: 30s; animation-delay: -14s;
        }
        .login-bg-orb4 {
          width: 380px; height: 380px;
          background: radial-gradient(circle at 50% 50%, rgba(80, 60, 255, 0.38), rgba(50, 30, 190, 0.14) 60%, transparent);
          top: 50%; left: 5%; opacity: 0.35; animation-duration: 22s; animation-delay: -3s;
        }
        .login-bg-orb5 {
          width: 300px; height: 300px;
          background: radial-gradient(circle at 50% 50%, rgba(160, 80, 255, 0.38), rgba(100, 40, 200, 0.12) 60%, transparent);
          top: 35%; right: 15%; opacity: 0.30; animation-duration: 18s; animation-delay: -10s;
        }

        .login-branding,
        .login-card-side {
          position: relative;
          z-index: 1;
        }
        .ant-input::placeholder {
          color: rgba(122, 122, 122, 0.8) !important;
          opacity: 1 !important;
        }

        .ant-input-password input::placeholder {
          color: rgba(122, 122, 122, 0.8) !important;
          opacity: 1 !important;
        }

        /* ─── Layout: make the two-column flex work ─────────────────── */
        .login-container {
          display: flex !important;
          min-height: 100vh;
        }
        .login-branding {
          flex: 1;
        }

        /* ─── Mobile (≤768px): hide branding, full-width form ───────── */
        @media (max-width: 768px) {
          .login-container {
            flex-direction: column !important;
            align-items: center;
            gap: 32px;
          }
          .login-branding {
            flex: unset !important;
            width: 100% !important;
            min-height: unset !important;
            padding: 48px 16px 0px !important;
            justify-content: center !important;
            align-items: center !important;
            margin-bottom: 30px !important;
          }
          .login-branding p {
            font-size: 18px !important;
            text-align: center;
          }
          .logo-img {
            transform: none !important;
            width: 160px !important;
          }
          .login-card-side {
            width: 100% !important;
            min-height: unset !important;
            display: flex;
            align-items: flex-start;
            justify-content: center;
            padding: 0px 16px 48px !important;
            box-sizing: border-box;
          }
          .form-wrapper {
            width: 100% !important;
            max-width: 420px !important;
            padding: 28px 20px !important;
            box-sizing: border-box;
          }
        }
        /* ─── Tablet (769px–1024px): narrower branding ───────────────── */
        @media (min-width: 769px) and (max-width: 1024px) {
          .login-branding {
            padding: 0 12px;
            min-width: 0;
          }
          .login-card-side {
            width: 420px !important;
            flex-shrink: 0;
          }
          .form-wrapper {
            padding: 32px 24px !important;
          }
          .login-branding p {
            font-size: 22px !important;
          }
          .logo-img {
            width: 200px !important;
            transform: translateX(30px) !important;
          }
        }

        /* ─── Very small phones (≤400px): shrink OTP boxes ──────────── */
        @media (max-width: 400px) {
          .otp-box {
            width: 36px !important;
            height: 42px !important;
            font-size: 16px !important;
            border-radius: 8px !important;
          }
          .form-wrapper {
            padding: 20px 12px !important;
          }
        }
      `}</style>

      {/* Animated orb elements */}
      <div className="login-bg-orb login-bg-orb1" />
      <div className="login-bg-orb login-bg-orb2" />
      <div className="login-bg-orb login-bg-orb3" />
      <div className="login-bg-orb login-bg-orb4" />
      <div className="login-bg-orb login-bg-orb5" />

      {/* ══ FULL-PAGE OVERLAY LOADING ══ */}
      {overlayLoading && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(255,255,255,1)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 24,
          }}
        >
          <div style={{ position: "relative", width: 88, height: 88 }}>
            <svg
              width="88"
              height="88"
              viewBox="0 0 88 88"
              style={{
                position: "absolute",
                inset: 0,
                animation: "spin-ring 1.1s linear infinite",
              }}
            >
              <circle cx="44" cy="44" r="40" fill="none" stroke="#e8eef5" strokeWidth="4" />
              <circle
                cx="44" cy="44" r="40" fill="none" stroke="#183552" strokeWidth="4"
                strokeLinecap="round" strokeDasharray="60 192" strokeDashoffset="0"
              />
            </svg>
            <img
              src={`${ASSET_URL}/logo-home.webp`}
              alt="Logo"
              style={{
                position: "absolute",
                inset: 0,
                margin: "auto",
                width: 56,
                height: 56,
                objectFit: "contain",
                borderRadius: 12,
                background: "#fff",
                padding: 6,
                boxShadow: "0 2px 12px rgba(24, 53, 82, 0.12)",
              }}
            />
          </div>

          <style>{`
            @keyframes spin-ring {
              from { transform: rotate(0deg); }
              to   { transform: rotate(360deg); }
            }
          `}</style>

          <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#183552", letterSpacing: 0.4 }}>
            Logging you in…
          </p>
        </div>
      )}

      <style>{`
        .btn-color {
          background-color: #1E4D6B !important;
          border-color: #12374f !important;
          transition: all 0.25s ease !important;
        }
        .btn-color:not([disabled]):not(.ant-btn-loading):hover {
          transform: translateY(-2px) !important;
          box-shadow: 0 6px 20px rgba(26, 60, 94, 0.35) !important;
          background-color: #112439 !important;
          border-color: #16324f !important;
        }
        .back-link {
          color: #1a3c5e !important;
          font-size: 13px !important;
        }
        .back-link:hover {
          color: #2e5f8a !important;
        }
        .industry-card-hover:hover {
          border-color: #183552 !important;
          box-shadow: 0 4px 16px rgba(24, 53, 82, 0.12) !important;
        }

        /* ── Setup card: solid white, matches login card crispness ── */
        .setup-card {
          position: relative;
          z-index: 1;
          background: #ffffff;
          border-radius: 24px;
          padding: 32px;
          box-shadow: 0 20px 60px rgba(0,0,0,.20), 0 2px 8px rgba(0,0,0,.08);
        }

        .setup-card .ant-form-item-label > label {
          color: #374151 !important;
          font-weight: 600 !important;
          font-size: 14px !important;
        }

        .setup-card .ant-input-affix-wrapper,
        .setup-card .ant-select-selector {
          border-radius: 10px !important;
          border: 1px solid #d1d5db !important;
          background: #ffffff !important;
          color: #111827 !important;
        }

        .setup-card .ant-input,
        .setup-card .ant-select-selection-item {
          color: #111827 !important;
        }

        .setup-card .ant-input::placeholder,
        .setup-card .ant-select-selection-placeholder {
          color: #9ca3af !important;
        }

        .setup-card .ant-select-arrow {
          color: #6b7280 !important;
        }

        .setup-card .ant-input:focus,
        .setup-card .ant-input-affix-wrapper-focused,
        .setup-card .ant-select-focused .ant-select-selector {
          border-color: #1E4D6B !important;
          box-shadow: 0 0 0 3px rgba(30,77,107,.12) !important;
        }

        .setup-card .ant-upload.ant-upload-select-picture-card {
          width: 104px !important;
          height: 104px !important;
          border: 2px dashed #cbd5e1 !important;
          border-radius: 12px !important;
          background: #f8fafc !important;
        }

        .setup-card input:-webkit-autofill,
        .setup-card input:-webkit-autofill:hover,
        .setup-card input:-webkit-autofill:focus {
          -webkit-text-fill-color: #111827 !important;
          -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
          box-shadow: 0 0 0 1000px #ffffff inset !important;
          transition: background-color 5000s ease-in-out 0s;
        }

        .setup-card .ant-input-password,
        .setup-card .ant-input-affix-wrapper {
          width: 100% !important;
        }

        .setup-card .ant-form-item {
          width: 100%;
        }
      `}</style>

      {setupMode ? (
        <>
          {/* LEFT — Branding */}
          <div
            className="login-branding"
            style={{ display: "flex", flexDirection: "column", justifyContent: "center", minHeight: "100vh", marginBottom: "10px" }}
          >
            <img
              src={`${ASSET_URL}/logo-home.webp`}
              alt="Logo"
              className="logo-img"
              style={{ transform: "translateX(-90px)", width: "280px" }}
            />
            <p className="branding-tagline" style={{ fontSize: "28px", fontWeight: 700, color: "#fff", textAlign: "center" }}>
              Empowering Care with Technology
            </p>
          </div>

          {/* RIGHT — Setup Card */}
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, position: "relative", zIndex: 1 }}>
            <div style={{ maxWidth: 600, width: "100%" }}>
              <div style={{ textAlign: "center", marginBottom: 16 }}>
                <h2 style={{ color: "#fff", fontSize: 26, fontWeight: 700 }}>Complete Your Setup</h2>
                <p style={{ color: "#fff" }}>
                  {setupStatus?.industryName
                    ? `Please verify your email to finish setting up ${setupStatus.industryName}`
                    : "Please verify your email to finish your setup"}
                </p>
              </div>

              <div className="setup-card" style={{ position: "relative" }}>
                {/* ✕ Close button */}
                <Button
                  type="text"
                  shape="circle"
                  aria-label="Close setup"
                  onClick={closeSetupCard}
                  style={{ position: "absolute", top: 8, right: 8, zIndex: 2, color: "#6b7280", fontSize: 16 }}
                >
                  ✕
                </Button>

                <Form form={setupForm} layout="vertical" onFinish={handleCompleteSetup}>

                  {/* ── COMMENTED OUT: Admin Name field (old flow — was required for password-based setup) ──
                  <Row gutter={[24, 0]}>
                    <Col span={12}>
                      <Form.Item name="adminName" label="Admin Name" rules={[{ required: true }]}>
                        <Input placeholder="Enter admin name" size="large" autoComplete="off" />
                      </Form.Item>
                    </Col>
                  </Row>
                  ── END COMMENTED OUT ── */}

                  {/* ── COMMENTED OUT: Admin Email + Password fields (old password-based setup flow) ──
                  <Row gutter={[24, 0]}>
                    <Col span={12}>
                      <Form.Item
                        name="setupEmail"
                        label="Admin Email"
                        rules={[{ required: true, message: "Please enter email" }, { type: "email", message: "Invalid email" }]}
                      >
                        <Input placeholder="Enter admin email" size="large" autoComplete="off" disabled />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={[24, 0]}>
                    <Col span={12}>
                      <Form.Item name="adminPassword" label="Admin Password" rules={[{ required: true, min: 6 }]}>
                        <Input.Password placeholder="Enter password" size="large" autoComplete="new-password" />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name="adminConfirmPassword"
                        label="Confirm Password"
                        dependencies={["adminPassword"]}
                        rules={[
                          { required: true },
                          ({ getFieldValue }) => ({
                            validator(_, value) {
                              if (!value || getFieldValue("adminPassword") === value) return Promise.resolve();
                              return Promise.reject(new Error("Passwords do not match"));
                            },
                          }),
                        ]}
                      >
                        <Input.Password placeholder="Confirm password" size="large" autoComplete="new-password" />
                      </Form.Item>
                    </Col>
                  </Row>
                  ── END COMMENTED OUT ── */}

                  {/* ── NEW: Email field — pre-filled & locked, used to send OTP ── */}
                  <Row gutter={[24, 0]}>
                    <Col span={24}>
                      <Form.Item
                        name="setupEmail"
                        label="Admin Email"
                        rules={[
                          { required: true, message: "Please enter email" },
                          { type: "email", message: "Invalid email" },
                        ]}
                      >
                        <Input
                          prefix={<MailOutlined />}
                          placeholder="Enter admin email"
                          size="large"
                          autoComplete="off"
                          // Disable once OTP has been sent so the email can't be changed mid-flow
                          disabled
                        />
                      </Form.Item>
                    </Col>
                  </Row>
                  {/* ── END NEW ── */}

                  {/* ── NEW: OTP boxes — shown after OTP is sent and not yet verified ── */}
                  {setupOtpSent && !setupOtpVerified && (
                    <Row gutter={[24, 0]}>
                      <Col span={24}>
                        <Form.Item label="Enter OTP" required>

                          {/* Six individual digit boxes */}
                          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 8 }}>
                            {setupOtpDigits.map((digit, idx) => (
                              <input
                                key={idx}
                                ref={(el) => (setupOtpRefs.current[idx] = el)}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={(e) => handleSetupOtpDigitChange(idx, e.target.value)}
                                onKeyDown={(e) => handleSetupOtpKeyDown(idx, e)}
                                onPaste={idx === 0 ? handleSetupOtpPaste : undefined}
                                disabled={setupOtpLoading || setupOtpTimer === 0}
                                style={{
                                  width: 48,
                                  height: 52,
                                  textAlign: "center",
                                  fontSize: 20,
                                  fontWeight: 700,
                                  color: "#111",
                                  border: `1.5px solid ${digit ? "#1677ff" : "#d1d5db"}`,
                                  borderRadius: 10,
                                  outline: "none",
                                  background: setupOtpTimer === 0 ? "#fff5f5" : "#fff",
                                  boxShadow: digit ? "0 0 0 3px rgba(22,119,255,0.08)" : "none",
                                  transition: "border-color 0.15s, box-shadow 0.15s",
                                  cursor: setupOtpLoading || setupOtpTimer === 0 ? "not-allowed" : "text",
                                }}
                                onFocus={(e) => {
                                  e.target.style.borderColor = "#1677ff";
                                  e.target.style.boxShadow = "0 0 0 3px rgba(22,119,255,0.12)";
                                }}
                                onBlur={(e) => {
                                  e.target.style.borderColor = digit ? "#1677ff" : "#d1d5db";
                                  e.target.style.boxShadow = digit ? "0 0 0 3px rgba(22,119,255,0.08)" : "none";
                                }}
                              />
                            ))}
                          </div>

                          {/* Countdown timer */}
                          <div
                            style={{
                              textAlign: "center",
                              fontSize: 13,
                              color: setupOtpTimer > 60 ? "#555" : setupOtpTimer > 0 ? "#fa8c16" : "#ff4d4f",
                              marginBottom: 8,
                            }}
                          >
                            {setupOtpTimer > 0 ? `Expires in ${formatTimer(setupOtpTimer)}` : "OTP expired"}
                          </div>

                          {/* Resend link */}
                          <div style={{ textAlign: "center", fontSize: 14, color: "#555" }}>
                            Didn't receive OTP?{" "}
                            <span
                              onClick={!setupOtpLoading ? handleSetupResendOtp : undefined}
                              style={{
                                color: setupOtpLoading ? "#ccc" : "#e53e3e",
                                fontWeight: 700,
                                cursor: setupOtpLoading ? "not-allowed" : "pointer",
                                letterSpacing: 0.3,
                              }}
                            >
                              {setupOtpLoading ? "SENDING..." : "RESEND"}
                            </span>
                          </div>

                        </Form.Item>
                      </Col>
                    </Row>
                  )}
                  {/* ── END NEW OTP boxes ── */}

                  {/* ── NEW: Verified success badge ── */}
                  {setupOtpVerified && (
                    <div
                      style={{
                        textAlign: "center",
                        marginBottom: 16,
                        color: "#16a34a",
                        fontWeight: 600,
                        fontSize: 15,
                      }}
                    >
                      <CheckCircleFilled style={{ marginRight: 8, fontSize: 18 }} />
                      Email verified successfully!
                    </div>
                  )}
                  {/* ── END NEW ── */}

                  {/* Action buttons row */}
                  <Row justify="end" align="bottom" style={{ marginTop: 8 }}>
                    <Col>
                      <Space size={12}>
                        <Button size="large" onClick={closeSetupCard}>
                          Cancel
                        </Button>

                        {/* ── COMMENTED OUT: old "Create Industry" button that fired immediately
                            without OTP verification (password-based flow) ──
                        <Button
                          type="primary"
                          size="large"
                          loading={setupSubmitLoading}
                          onClick={() => setupForm.submit()}
                          className="btn-color"
                        >
                          Create Industry
                        </Button>
                        ── END COMMENTED OUT ── */}

                        {/* ── NEW: Step 1 — Send OTP (shown before OTP is sent) ── */}
                        {!setupOtpSent && (
                          <Button
                            type="primary"
                            size="large"
                            loading={setupOtpLoading}
                            onClick={handleSetupSendOtp}
                            className="btn-color"
                          >
                            Send OTP
                          </Button>
                        )}
                        {/* ── END NEW ── */}

                        {/* ── NEW: Step 2 — Verify & Continue (shown while OTP is active) ── */}
                        {setupOtpSent && !setupOtpVerified && (
                          <Button
                            type="primary"
                            size="large"
                            loading={setupOtpLoading || setupSubmitLoading}
                            disabled={setupOtpDigits.join("").length < 6 || setupOtpTimer === 0}
                            onClick={() => handleSetupVerifyOtp(setupOtpDigits)}
                            className="btn-color"
                          >
                            Verify & Continue
                          </Button>
                        )}
                        {/* ── END NEW ── */}

                        {/* ── NEW: Step 3 — Create Industry (shown only after email is verified) ── */}
                        {setupOtpVerified && (
                          <Button
                            type="primary"
                            size="large"
                            loading={setupSubmitLoading}
                            onClick={() => setupForm.submit()}
                            className="btn-color"
                          >
                            Create Industry
                          </Button>
                        )}
                        {/* ── END NEW ── */}

                      </Space>
                    </Col>
                  </Row>

                </Form>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* LEFT — Branding */}
          <div
            className="login-branding"
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              minHeight: "100vh",
              gap: "0px",
            }}
          >
            <div className="logo-placeholder">
              <img
                src={`${ASSET_URL}/logo-home.webp`}
                alt="Logo"
                className="logo-img"
                style={{ transform: "translateX(70px)", width: "280px", height: "auto" }}
              />
            </div>
            <p
              className="branding-tagline"
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "#ffffff",
                letterSpacing: "0.5px",
                textShadow: "0 2px 10px rgba(0,0,0,0.4)",
                margin: 0,
                textAlign: "center",
              }}
            >
              Empowering Care with Technology
            </p>
          </div>

          {/* RIGHT — Form or Industry Picker */}
          <div className="login-card-side">
            <div className="form-wrapper">
              {/* ── INDUSTRY PICKER (password mode) ── */}
              {showPicker ? (
                <>
                  <div className="signin-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M13.8 12H3" />
                    </svg>
                  </div>
                  <Title level={3} className="title">Select Industry</Title>
                  <Text className="subtitle">
                    Your account is linked to multiple industries.
                    <br />
                    Please select one to continue.
                  </Text>
                  <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 12 }}>
                    {industries.map((industry) => (
                      <Card
                        key={industry.industryId}
                        hoverable
                        className="industry-card-hover"
                        onClick={() => {
                          setSelectedIndustry(industry);
                          handleIndustrySelect(industry);
                        }}
                        style={{
                          cursor: "pointer",
                          borderRadius: 10,
                          border: "1px solid #e0e0e0",
                          transition: "all 0.2s",
                          opacity: overlayLoading ? 0.5 : 1,
                          pointerEvents: overlayLoading ? "none" : "auto",
                        }}
                        bodyStyle={{ padding: "14px 18px" }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                          {industry.logoUrl && (
                            <img
                              src={`${new URL(axios.defaults.baseURL).origin}${industry.logoUrl}`}
                              alt={industry.industryName}
                              style={{ width: 40, height: 40, objectFit: "contain", borderRadius: 6 }}
                              onError={(e) => { e.target.style.display = "none"; }}
                            />
                          )}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 15 }}>{industry.industryName}</div>
                            <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                              {industry.industryCode} &nbsp;·&nbsp; {industry.industryType}
                            </div>
                            {industry.features?.length > 0 && (
                              <div style={{ fontSize: 11, color: "#aaa", marginTop: 3 }}>
                                {industry.features.map((f) => f.featureName).join(" · ")}
                              </div>
                            )}
                          </div>
                          <span style={{ fontSize: 18, color: "#ccc" }}>›</span>
                        </div>
                      </Card>
                    ))}
                  </div>
                  <div style={{ marginTop: 16, textAlign: "center" }}>
                    <Link
                      onClick={() => { setShowPicker(false); setPendingCreds(null); setIndustries([]); }}
                      className="back-link"
                    >
                      ← Back to Login
                    </Link>
                  </div>
                </>
              ) : (
                /* ── LOGIN FORM ── */
                /* ── LOGIN FORM ── */
<>
  {/* ══ OTP INDUSTRY PICKER (after OTP verified, multi-industry) ══ */}
  {isOtpMode && showOtpPicker ? (
    <>
      <div className="signin-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M13.8 12H3" />
        </svg>
      </div>
      <Title level={3} className="title">Select Industry</Title>
      <Text className="subtitle">
        Your account is linked to multiple industries.
        <br />
        Please select one to continue.
      </Text>
      <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 12 }}>
        {otpIndustries.map((industry) => (
          <Card
            key={industry.industryId}
            hoverable
            className="industry-card-hover"
            onClick={() => {
              setSelectedIndustry(industry);
              handleOtpIndustrySelect(industry);
            }}
            style={{
              cursor: "pointer",
              borderRadius: 10,
              border: "1px solid #e0e0e0",
              transition: "all 0.2s",
              opacity: overlayLoading ? 0.5 : 1,
              pointerEvents: overlayLoading ? "none" : "auto",
            }}
            bodyStyle={{ padding: "14px 18px" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              {industry.logoUrl ? (
                <img
                  src={`${new URL(axios.defaults.baseURL).origin}${industry.logoUrl}`}
                  alt={industry.industryName}
                  style={{ width: 40, height: 40, objectFit: "contain", borderRadius: 6 }}
                  onError={(e) => { e.target.style.display = "none"; }}
                />
              ) : (
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    background: "#f0f0f0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                    fontSize: 16,
                    color: "#888",
                  }}
                >
                  {industry.industryName?.charAt(0).toUpperCase()}
                </div>
              )}
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{industry.industryName}</div>
                <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                  {industry.industryCode}&nbsp;·&nbsp;{industry.industryType}
                </div>
                {industry.features?.length > 0 && (
                  <div style={{ fontSize: 11, color: "#aaa", marginTop: 3 }}>
                    {industry.features.map((f) => f.featureName).join(" · ")}
                  </div>
                )}
              </div>
              <span style={{ fontSize: 18, color: "#ccc" }}>›</span>
            </div>
          </Card>
        ))}
      </div>
      <div style={{ marginTop: 16, textAlign: "center" }}>
        <Link
          onClick={() => setShowOtpPicker(false)}
          className="back-link"
        >
          ← Back to Login
        </Link>
      </div>
    </>
  ) : (
    <>
      {/* ══ OTP VERIFICATION CARD ══ */}
      {isOtpMode && otpSent ? (
        <div
          style={{
            background: "#fff",
            borderRadius: 20,
            padding: "40px 36px",
            boxShadow: "0 4px 32px rgba(0,0,0,0.08)",
            maxWidth: 420,
            width: "100%",
            margin: "0 auto",
            textAlign: "center",
          }}
        >
          <h2 style={{ fontSize: 22, fontWeight: 700, color: "#111", marginBottom: 8, marginTop: 0 }}>
            OTP Verification
          </h2>
          <p style={{ fontSize: 14, color: "#666", marginBottom: 6 }}>
            Enter the OTP sent to
          </p>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 28 }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#111" }}>
              {form.getFieldValue("email")}
            </span>
            <EditOutlined
              onClick={switchToPasswordMode}
              style={{ fontSize: 13, color: "#888", cursor: "pointer", padding: "2px" }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 20 }}>
            {otpDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (otpRefs.current[idx] = el)}
                className="otp-box"
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                onPaste={idx === 0 ? handleOtpPaste : undefined}
                disabled={loading || otpTimer === 0}
                style={{
                  width: 48,
                  height: 52,
                  textAlign: "center",
                  fontSize: 20,
                  fontWeight: 700,
                  color: "#111",
                  border: `1.5px solid ${digit ? "#1677ff" : "#ddd"}`,
                  borderRadius: 10,
                  outline: "none",
                  background: otpTimer === 0 ? "#fff5f5" : "#fff",
                  boxShadow: digit ? "0 0 0 3px rgba(22,119,255,0.08)" : "none",
                  transition: "border-color 0.15s, box-shadow 0.15s",
                  cursor: loading || otpTimer === 0 ? "not-allowed" : "text",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#1677ff";
                  e.target.style.boxShadow = "0 0 0 3px rgba(22,119,255,0.12)";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = digit ? "#1677ff" : "#ddd";
                  e.target.style.boxShadow = digit ? "0 0 0 3px rgba(22,119,255,0.08)" : "none";
                }}
              />
            ))}
          </div>
          <p
            style={{
              fontSize: 13,
              color: otpTimer > 60 ? "#555" : otpTimer > 0 ? "#fa8c16" : "#ff4d4f",
              marginBottom: 16,
            }}
          >
            {otpTimer > 0 ? `Expires in ${formatTimer(otpTimer)}` : "OTP expired"}
          </p>
          <p style={{ fontSize: 14, color: "#555", marginBottom: 24 }}>
            Didn't receive OTP?{" "}
            <span
              onClick={!otpLoading ? handleResendOtp : undefined}
              style={{
                color: otpLoading ? "#ccc" : "#e53e3e",
                fontWeight: 700,
                cursor: otpLoading ? "not-allowed" : "pointer",
                letterSpacing: 0.3,
              }}
            >
              {otpLoading ? "SENDING..." : "RESEND"}
            </span>
          </p>
          <button
            onClick={() => handleVerifyOtp()}
            disabled={loading || otpTimer === 0 || otpDigits.join("").length < 6}
            className="btn-color"
            style={{
              width: "100%",
              height: 50,
              border: "none",
              borderRadius: 10,
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: 1.2,
              cursor: loading || otpTimer === 0 || otpDigits.join("").length < 6 ? "not-allowed" : "pointer",
              transition: "background 0.2s",
            }}
          >
            {loading ? "VERIFYING..." : "VERIFY & CONTINUE"}
          </button>
          <div style={{ marginTop: 16 }}>
            <Link onClick={switchToPasswordMode} style={{ color: "#485FB4", fontSize: "15px" }}>
              ← Back to password login
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="signin-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M13.8 12H3" />
            </svg>
          </div>
          <Title level={3} className="title">Sign in with email</Title>
          <Text className="subtitle">
            Simplify daily operations, enhance collaboration,
            <br />
            and make smarter business decisions.
          </Text>

          <Form
            form={form}
            name="login"
            onFinish={isOtpMode ? null : onFinish}
            autoComplete="off"
            layout="vertical"
            requiredMark={false}
            className="login-form"
          >
            {/* EMAIL */}
            <Form.Item
              name="email"
              rules={[
                { required: true, message: "Please input your email!" },
                { type: "email", message: "Please enter a valid email!" },
              ]}
            >
              <Input
                className="bright-placeholder"
                prefix={<MailOutlined />}
                placeholder="Email"
                size="large"
                disabled={(isOtpMode && otpSent) || !!lockedLoginEmail}
                onChange={handleLoginEmailChange}
                onBlur={handleLoginEmailBlur}
              />
            </Form.Item>

            {/* ── PASSWORD MODE ── */}
            {!isOtpMode && (
              <>
                <Form.Item
                  name="password"
                  rules={[{ required: true, message: "Please input your password!" }]}
                >
                  <Input.Password
                    className="bright-placeholder"
                    prefix={<LockOutlined />}
                    placeholder="Password"
                    autoComplete="off"
                    size="large"
                    iconRender={(v) => v ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                  />
                </Form.Item>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 8,
                    marginBottom: 16,
                  }}
                >
                  {!setupHintChecking && setupHint ? (
                    <Button
                      type="default"
                      size="small"
                      onClick={() => openSetupCard(setupHint, form.getFieldValue("email"))}
                      style={{
                        background: "#FFF7E6",
                        border: "1px solid #FFD591",
                        color: "#AD6800",
                        borderRadius: "8px",
                        fontWeight: 700,
                        height: "32px",
                        padding: "0 14px",
                      }}
                    >
                      Complete Setup →
                    </Button>
                  ) : (
                    <span />
                  )}
                  <Link
                    onClick={switchToOtpMode}
                    style={{ color: "#15394f", fontSize: "15px", fontWeight: 600 }}
                  >
                    Login with OTP
                  </Link>
                </div>
              </>
            )}

            {/* ── OTP MODE — Send OTP button only ── */}
            {isOtpMode && !otpSent && (
              <>
                <Button
                  type="primary"
                  size="large"
                  block
                  loading={otpLoading}
                  onClick={handleSendOtp}
                  className="btn-color"
                >
                  Send OTP
                </Button>
                <div style={{ marginTop: 12, textAlign: "center" }}>
                  <Link onClick={switchToPasswordMode} style={{ color: "#1d3848", fontSize: "15px" }}>
                    ← Back to password login
                  </Link>
                </div>
              </>
            )}

            {/* PASSWORD LOGIN BUTTON */}
            {!isOtpMode && (
              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  block
                  loading={loading}
                  className="btn-color"
                >
                  {loading ? "Loading..." : "Login"}
                </Button>
              </Form.Item>
            )}
          </Form>
        </>
      )}
    </>
  )}
</>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Login;