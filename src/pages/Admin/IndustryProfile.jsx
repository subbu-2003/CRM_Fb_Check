import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { UploadOutlined } from "@ant-design/icons";
import { message, Spin, Form, Input, Select, Upload, Button, Modal } from "antd";
import instance from "../../Axios";

const IndustryProfile = () => {
  const navigate = useNavigate();
  const location = useLocation();

  /* ===================== SESSION / STATE CONTEXT ===================== */
  const industryId =
    location.state?.industryId || localStorage.getItem("industryId");

  const email =
    location.state?.email ||
    localStorage.getItem("verifiedEmail") ||
    JSON.parse(localStorage.getItem("user") || "{}")?.email ||
    "";

  const industryName =
    location.state?.industryName ||
    localStorage.getItem("industryName") ||
    "";

  /* ===================== STATE ===================== */
  const [form]            = Form.useForm();
  const [logoPreview,     setLogoPreview]     = useState(null);
  const [logoFile,        setLogoFile]        = useState(null);
  const [fileList,        setFileList]        = useState([]);
  const [previewVisible,  setPreviewVisible]  = useState(false);
  const [completingSetup, setCompletingSetup] = useState(false);
  const [isViewMode,      setIsViewMode]      = useState(false);
  const [pageLoading,     setPageLoading]     = useState(true);

  const [countries, setCountries] = useState([]);
  const [states,    setStates]    = useState([]);
  const [cities,    setCities]    = useState([]);

  const [details, setDetails] = useState({
    adminName:     "",
    adminPassword: "",
    branchName:    "",
    industryCode:  "",
    countryId:     "",
    country:       "",
    stateId:       "",
    state:         "",
    cityId:        "",
    cityName:      "",
    phone:         "",
    pincode:       "",
  });

  /* ===================== GUARD ===================== */
  useEffect(() => {
    if (!industryId) {
      navigate("/login", { replace: true });
    }
  }, [industryId, navigate]);

  /* ===================== FETCH LOCATION ===================== */
  const fetchStates = async (countryId) => {
    try {
      const res = await instance.get(`/State/by-country/${countryId}`);
      setStates(res.data || []);
    } catch {
      message.error("Failed to load states");
    }
  };

  const fetchCities = async (stateId) => {
    try {
      const res = await instance.get(`/StateCity/by-state/${stateId}`);
      setCities((res.data || []).filter((c) => c.isActive));
    } catch {
      message.error("Failed to load cities");
    }
  };

  /* ===================== LOAD ON MOUNT ===================== */
  useEffect(() => {
    if (!industryId) return;

    const loadAll = async () => {
      try {
        setPageLoading(true);

        const countryRes = await instance.get("/Country");
        setCountries(countryRes.data || []);

        try {
          const profileRes = await instance.get(`/IndustryProfile/${industryId}`);
          const data = profileRes.data;

          setIsViewMode(!!(data.adminName && data.city && data.stateOrProvince));


      form.setFieldsValue({
  adminName:    data.adminName,
  adminEmail:   data.adminEmail || email,
  phone:        data.adminPhone,        // ← was data.contactPhone
  industryCode: data.industryCode || "",
});

setDetails((p) => ({
  ...p,
  adminName:    data.adminName,
  phone:        data.adminPhone,        // ← was data.contactPhone
  industryCode: data.industryCode || "",
}));

if (data.logoUrl) {
  const LOGO_BASE = instance.defaults.baseURL.replace("/api", "");
  const fullUrl   = `${LOGO_BASE}${data.logoUrl}`;
  setLogoPreview(fullUrl);
  setFileList([
    { uid: "-1", name: "industry-logo.png", status: "done", url: fullUrl, thumbUrl: fullUrl },
  ]);
}

// Country → State → City chain
const country = countryRes.data.find((c) => c.countryName === data.countryName); // ← was data.country
if (country) {
  form.setFieldsValue({ country: country.countryId });
  setDetails((p) => ({ ...p, countryId: country.countryId, country: country.countryName }));

  const stateRes = await instance.get(`/State/by-country/${country.countryId}`);
  setStates(stateRes.data || []);
  const state = stateRes.data.find((s) => s.stateName === data.stateOrProvince); // ← was data.state

  if (state) {
    form.setFieldsValue({ state: state.stateId });
    setDetails((p) => ({ ...p, stateId: state.stateId, state: state.stateName }));

    const cityRes = await instance.get(`/StateCity/by-state/${state.stateId}`);
    setCities(cityRes.data.filter((c) => c.isActive));
    const city = cityRes.data.find((c) => c.cityName === data.city);

    if (city) {
      form.setFieldsValue({ city: city.cityId });
      setDetails((p) => ({ ...p, cityId: city.cityId, cityName: city.cityName }));
    }
  }
}
        } catch {
          // No profile yet — pre-fill email only
          form.setFieldsValue({ adminEmail: email });
        }
      } catch (e) {
        console.error("Load failed:", e);
        message.error("Failed to load data");
        form.setFieldsValue({ adminEmail: email });
      } finally {
        setPageLoading(false);
      }
    };

    loadAll();
  }, [industryId]);

  /* ===================== LOGO HANDLER ===================== */
  const handleLogoChange = ({ file }) => {
    if (!file) return;
    setLogoFile(file);
    const reader      = new FileReader();
    reader.onloadend  = () => {
      setLogoPreview(reader.result);
      setFileList([{ uid: "-1", name: file.name, status: "done", url: reader.result }]);
    };
    reader.readAsDataURL(file);
  };

  /* ===================== LOCATION HANDLERS ===================== */
  const handleCountryChange = (countryId) => {
    const c = countries.find((x) => x.countryId === Number(countryId));
    if (!c) return;
    setDetails((p) => ({
      ...p,
      countryId: c.countryId, country: c.countryName,
      stateId: "", state: "", cityId: "", cityName: "",
    }));
    setStates([]);
    setCities([]);
    fetchStates(c.countryId);
  };

  const handleStateChange = (stateId) => {
    const s = states.find((x) => x.stateId === Number(stateId));
    if (!s) return;
    setDetails((p) => ({ ...p, stateId: s.stateId, state: s.stateName, cityId: "", cityName: "" }));
    setCities([]);
    fetchCities(s.stateId);
  };

  const handleCityChange = (cityId) => {
    const c = cities.find((x) => x.cityId === Number(cityId));
    if (c) setDetails((p) => ({ ...p, cityId: c.cityId, cityName: c.cityName }));
  };

  /* ===================== BACKGROUND SEED (fire-and-forget) ===================== */
  // Called WITHOUT await — runs silently after user is redirected.
  // Only things with NO dependency on the employee go here.
  const runPostSetupBackground = (indId) => {
    const todayISO = new Date().toISOString();

    const run = async () => {
      // CONTACT TYPES
      await Promise.all(
        [
          { typeName: "Lead",     typeCode: "LEAD"     },
          { typeName: "Supplier", typeCode: "SUPPLIER" },
          { typeName: "Customer", typeCode: "CUSTOMER" },
          { typeName: "Client",   typeCode: "CLIENT"   },
        ].map((ct) =>
          instance.post("/ContactType", {
            industryId: indId, typeName: ct.typeName,
            typeCode: ct.typeCode, isActive: true, createdBy: "0",
          }).catch(() => {})
        )
      );

      // UNITS
      await Promise.all(
        [
          { unitName: "Piece",    unitCode: "PCS", description: "Piece"    },
          { unitName: "Box",      unitCode: "BOX", description: "Box"      },
          { unitName: "Kilogram", unitCode: "KG",  description: "KG"       },
          { unitName: "Gram",     unitCode: "GM",  description: "Gram"     },
        ].map((u) =>
          instance.post("/Unit", {
            industryId: indId, unitName: u.unitName,
            unitCode: u.unitCode, description: u.description, createdBy: "0",
          }).catch(() => {})
        )
      );

      // LEAD STATUS
      await instance.post("/LeadStatus", {
        industryId: indId, leadStatusName: "New", isActive: true, createdBy: "0",
      }).catch(() => {});

      // INVOICE STATUS
      await Promise.all(
        [
          { statusCode: "UNPAID",        statusName: "Unpaid"       },
          { statusCode: "PAID",          statusName: "Paid"         },
          { statusCode: "PARTIAL_PAID",  statusName: "Partial Paid" },
        ].map((s) =>
          instance.post("/InvoiceStatus/Create", {
            industryId: indId, statusCode: s.statusCode,
            statusName: s.statusName, createdDate: todayISO, createdBy: 0,
          }).catch(() => {})
        )
      );

      // QUOTATION STATUS
      await Promise.all(
        [
          { statusCode: "UNPAID", statusName: "Unpaid" },
          { statusCode: "PAID",   statusName: "Paid"   },
        ].map((s) =>
          instance.post("/QuotationStatus/post", {
            quotationStatusId: 0, industryId: indId,
            statusCode: s.statusCode, statusName: s.statusName,
            isActive: true, createdDate: todayISO, createdBy: 0,
            modifiedDate: todayISO, modifiedBy: 0,
          }).catch(() => {})
        )
      );

      // SALES ORDER PAYMENT STATUS
      await Promise.all(
        ["Unpaid", "Paid"].map((name) =>
          instance.post("/SalesOrderPaymentStatus", {
            industryId: indId, paymentName: name, createdBy: 0,
          }).catch(() => {})
        )
      );

      // PAYMENT STATUS
      await Promise.all(
        ["Unpaid", "Partial", "Paid", "Overdue"].map((name) =>
          instance.post("/PaymentStatus", {
            industryId: indId, statusName: name, createdBy: 0,
          }).catch(() => {})
        )
      );

      // TERMS TYPES + TERMS AND CONDITIONS
      const COMMON_TERMS = `1. Prices are subject to change without prior notice.
2. Taxes will be charged as applicable.
3. Payment should be made as per agreed terms.
4. Goods once sold will not be taken back or exchanged.
5. All disputes are subject to local jurisdiction.`;

      const RECORD_PAYMENT_TERMS = `1. Payment once recorded cannot be modified without approval.
2. Please verify the amount before confirming payment.
3. Payment reference number must be provided for tracking.
4. Partial payments will be adjusted against outstanding balance.
5. All payment records are subject to audit and verification.`;

      const PURCHASE_RAISE_TERMS = `1. Purchase Raise is subject to management approval.
2. Prices and availability may change at the time of purchase.
3. Quantity once approved cannot be modified without authorization.
4. Purchase Raise does not guarantee immediate procurement.
5. All requests must follow company procurement policy.`;

      const termsTypeDefinitions = [
        { typeName: "Quotation",       content: COMMON_TERMS         },
        { typeName: "SalesOrder",      content: COMMON_TERMS         },
        { typeName: "Invoice",         content: COMMON_TERMS         },
        { typeName: "Purchase",        content: COMMON_TERMS         },
        { typeName: "Record Payment",  content: RECORD_PAYMENT_TERMS },
        { typeName: "Purchase Raise",  content: PURCHASE_RAISE_TERMS },
      ];

      for (const { typeName, content } of termsTypeDefinitions) {
        try {
          const res = await instance.post("/TermsType", {
            termstypeName: typeName, industryId: indId, createdBy: "0",
          });
          const termsTypeId =
            res?.data?.termsTypeId || res?.data?.id ||
            res?.data?.data?.id    || res?.data?.result?.id;

          if (termsTypeId) {
            await instance.post("/TermsAndCondition", {
              industryId: indId, termsTypeId,
              termsContent: content, isDefault: true, createdBy: "0",
            });
          }
        } catch {}
      }


      // message.loading({ content: "Seeding attendance statuses…", key: "ind_progress" });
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

      // PROJECT STATUS
      await Promise.all(
        [
           { projectStatusName: "Pending", statusCode: "pending" },
          { projectStatusName: "Not Started", statusCode: "NOT_STARTED" },
          { projectStatusName: "In Progress", statusCode: "IN_PROGRESS" },
          { projectStatusName: "On Hold",     statusCode: "ON_HOLD"     },
          { projectStatusName: "Completed",   statusCode: "COMPLETED"   },
          { projectStatusName: "Cancelled",   statusCode: "CANCELLED"   },
        ].map((ps) =>
          instance.post("/ProjectStatus", {
            industryId: indId, projectStatusName: ps.projectStatusName,
            statusCode: ps.statusCode, createdBy: "0",
          }).catch(() => {})
        )
      );

      // TASK STATUS
      await Promise.all(
        ["Pending", "Hold", "In Progress", "Completed"].map((name) =>
          instance.post("/TasksStatus/Create", {
            industryId: indId, statusName: name,
            isActive: true, createdBy: 0, createdAt: todayISO,
          }).catch(() => {})
        )
      );

      // TASK PRIORITY
      await Promise.all(
        ["Low", "Medium", "High"].map((name) =>
          instance.post("/TasksPriority/Create", {
            industryId: indId, priorityName: name,
            isActive: true, createdBy: 0, createdAt: todayISO,
          }).catch(() => {})
        )
      );
    };

    // Fire and forget — intentionally no await
    run().catch((err) =>
      console.warn("Background setup partially failed (non-blocking):", err)
    );
  };

  /* ===================== SUBMIT ===================== */
  const handleSubmit = async (values) => {
    if (!logoFile && !isViewMode) { message.warning("Please upload industry logo"); return; }
    if (!details.countryId)       { message.warning("Please select country");        return; }
    if (!details.stateId)         { message.warning("Please select state");          return; }
    if (!details.cityId)          { message.warning("Please select city");           return; }
    if (!/^[6-9]\d{9}$/.test(details.phone)) {
      message.warning("Please enter a valid 10-digit phone number");
      return;
    }

    try {
      setCompletingSetup(true);

      const formData = new FormData();
      formData.append("industryId",   industryId);
      formData.append("industryName", industryName);
      formData.append("adminName",    details.adminName);
      formData.append("adminEmail",   email.trim().toLowerCase());
      formData.append("industryCode", details.industryCode || "");
      formData.append("city",         details.cityName);
      formData.append("state",        details.state);
      formData.append("country",      details.country);
      formData.append("pincode",      details.pincode || "");
      formData.append("contactPhone", details.phone);
      formData.append("isActive",     "true");
      formData.append("createdBy",    "1");
      if (logoFile) formData.append("logoFile", logoFile);

      // ── STEP 1: Save Industry Profile ──
      await instance.put(`/Industry/${industryId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

//       const pricingState = JSON.parse(localStorage.getItem('pricingState') || '{}');

// if (pricingState.isTrial && pricingState.trialEndDate) {
//   try {
//     await instance.post('/IndustrySubscription', {
//       industryId: Number(industryId),
//       isTrial: true,
//       trialStartDate: new Date().toISOString(),
//       trialEndDate: pricingState.trialEndDate,
//       createdBy: 0,
//     });
//   } catch (e) {
//     console.warn('Could not save trial dates:', e);
//   }
// }

      if (!isViewMode) {
        const todayISO = new Date().toISOString();

        // ── STEP 2: Create Role (needed for employee) ──
        let newRoleId = 0;
        try {
          const roleRes = await instance.post("/Role", {
            roleId: 0, industryId, roleName: "Admin",
            description: "Admin role", isActive: true, createdDate: todayISO,
          });
          newRoleId =
            roleRes.data?.roleId     ||
            roleRes.data?.data?.roleId ||
            roleRes.data?.id         ||
            0;
          localStorage.setItem("roleId", String(newRoleId));
          console.log("✅ Role created, roleId:", newRoleId);
        } catch (e) {
          console.error("❌ Role failed:", e?.response?.status, e?.response?.data || e?.message);
        }

        // ── STEP 3: Create Department (needed for designation + employee) ──
        const deptRes = await instance.post("/Department", {
          departmentId: 0, industryId,
          departmentName: "Administration", departmentCode: "ADMIN",
          isActive: true, createdDate: todayISO,
        });
        const departmentId = deptRes.data?.departmentId || 0;

        // ── STEP 4: Create Designation (needed for employee) ──
        await instance.post("/Designation", {
          designationId: 0, industryId,
          designationName: "Administrator", departmentId,
          level: "1", isActive: true,
        });

        // ── STEP 5: Fetch IDs needed for employee payload ──
        const [deptListRes, desigListRes] = await Promise.all([
          instance.get(`/Department/by-industry/${industryId}`),
          instance.get(`/Designation/by-industry/${industryId}`),
        ]);
        const fetchedDeptId  = deptListRes.data?.[0]?.departmentId   || departmentId;
        const fetchedDesigId = desigListRes.data?.[0]?.designationId  || 0;

        const featureIds = JSON.parse(localStorage.getItem("featureIds") || "[]");
        const featureScreenRes = await Promise.all(
          featureIds.map((fId) =>
            instance
              .get(`/FeatureScreenAccess/GetByFeatureId/${fId}`)
              .then((r) => r.data || [])
              .catch(() => [])
          )
        );
        const screenIds = [
          ...new Set(featureScreenRes.flat().map((x) => x.screenId)),
        ];

        const roleId = Number(localStorage.getItem("roleId") || "0");

        if (!roleId)                         { message.error("Invalid roleId");                  return; }
        if (!fetchedDeptId || !fetchedDesigId) { message.error("Missing department/designation"); return; }
        if (!screenIds.length)               { message.error("No screen access assigned");       return; }

        // ── STEP 6: Create Admin Employee ──
        const employeePayload = {
          industryId:     Number(industryId),
          employeeName:   values.adminName,
          employeeCode:   "",
          password:       details.adminPassword,
          email:          values.adminEmail?.trim().toLowerCase() || email.trim().toLowerCase(),
          phoneNumber:    details.phone,
          roleId,
          designationId:  fetchedDesigId,
          departmentId:   fetchedDeptId,
          createdBy:      0,
          fields:         [],
          screenAccessIds: screenIds.map((screenId) => ({
            roleId,
            screenId,
            isActive:  true,
            createdAt: new Date().toISOString(),
            createdBy: 1,
          })),
        };

        if (!employeePayload.employeeName) { message.error("Employee name missing"); return; }
        if (!employeePayload.password)     { message.error("Password missing");      return; }
        if (!employeePayload.phoneNumber)  { message.error("Phone number missing");  return; }

        console.log("🔥 EmployeeDynamic payload:", JSON.stringify(employeePayload, null, 2));
        await instance.post("/EmployeeDynamic", employeePayload);

        // ── STEP 7: Fire background seed — does NOT block the user ──
        runPostSetupBackground(Number(industryId));
      }

      // ── STEP 8: Fetch subscription and store in session ──
try {
  const subRes = await instance.get(`/IndustrySubscription/${industryId}`);
  const sub = Array.isArray(subRes.data) ? subRes.data[0] : subRes.data;
  if (sub) {
    localStorage.setItem("industrySubscriptionId", String(sub.industrySubscriptionId || ""));
    localStorage.setItem("featureId",       String(sub.featureIds    || ""));
    localStorage.setItem("featureNames",     sub.featureNames         || "");
    localStorage.setItem("industrySlug", sub.slugName || sub.slug || "");
  }
} catch (e) {
  console.warn("Could not fetch subscription:", e);
}

      localStorage.setItem(
        "industryName",
        details.branchName || details.adminName || "My Industry"
      );

      // User sees success immediately and is redirected
      message.success("Industry created successfully!");
      navigate("/static/admindashboard", { replace: true });

    } catch (error) {
      console.error("Setup Error:", error?.response);

      const errorMessage =
        typeof error?.response?.data === "string"
          ? error.response.data
          : JSON.stringify(error?.response?.data || "");

      if (
        errorMessage.includes("Duplicate entry") &&
        errorMessage.includes("IndustryCode")
      ) {
        form.setFields([
          { name: "industryCode", errors: ["Industry code already exists"] },
        ]);
      } else {
        message.error(errorMessage || "Failed to save profile");
      }
    } finally {
      setCompletingSetup(false);
    }
  };

  /* ===================== RENDER ===================== */
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "24px 16px" }}>
      <Spin spinning={pageLoading}>
        <div
          style={{
            background: "#fff", borderRadius: 24, padding: 32,
            boxShadow: "0 8px 40px rgba(0,0,0,0.10)", width: "100%", maxWidth: 900,
          }}
        >
          {/* HEADER */}
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <h2 style={{ fontWeight: 700, fontSize: 22, margin: 0 }}>
              {isViewMode ? "Industry Profile" : "Create Industry Setup"}
            </h2>
            {!isViewMode && (
              <p style={{ color: "#6b7280", fontSize: 13, marginTop: 4 }}>
                Please provide details to finish your setup
              </p>
            )}
          </div>

          <Form form={form} layout="vertical" onFinish={handleSubmit}>

            {/* ROW 1 — Admin + Password + Code */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
              <Form.Item
                label="Admin Name"
                name="adminName"
                rules={[{ required: true, message: "Admin name required" }]}
              >
                <Input
                  placeholder="Enter admin name"
                  disabled={isViewMode}
                  onChange={(e) => setDetails((p) => ({ ...p, adminName: e.target.value }))}
                />
              </Form.Item>

              <Form.Item label="Admin Email" name="adminEmail">
                <Input disabled />
              </Form.Item>

              <Form.Item
                label="Admin Password"
                name="adminPassword"
                rules={isViewMode ? [] : [{ required: true, message: "Password required" }]}
              >
                {isViewMode ? (
                  <Input disabled placeholder="••••••••" />
                ) : (
                  <Input.Password
                    placeholder="Enter password"
                    onChange={(e) => setDetails((p) => ({ ...p, adminPassword: e.target.value }))}
                  />
                )}
              </Form.Item>

              <Form.Item
                label="Industry Code"
                name="industryCode"
                rules={[{ required: true, message: "Industry code required" }]}
              >
                <Input
                  placeholder="Enter industry code"
                  disabled={isViewMode}
                  onChange={(e) => setDetails((p) => ({ ...p, industryCode: e.target.value }))}
                />
              </Form.Item>
            </div>

            {/* ROW 2 — Location */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
              <Form.Item
                label="Country"
                name="country"
                rules={[{ required: true, message: "Select country" }]}
              >
                <Select
                  showSearch placeholder="Search country"
                  optionFilterProp="children"
                  onChange={handleCountryChange}
                  disabled={isViewMode}
                >
                  {countries.map((c) => (
                    <Select.Option key={c.countryId} value={c.countryId}>
                      {c.countryName}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                label="State"
                name="state"
                rules={[{ required: true, message: "Select state" }]}
              >
                <Select
                  showSearch placeholder="Search state"
                  optionFilterProp="children"
                  onChange={handleStateChange}
                  disabled={!details.countryId || isViewMode}
                >
                  {states.map((s) => (
                    <Select.Option key={s.stateId} value={s.stateId}>
                      {s.stateName}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                label="City"
                name="city"
                rules={[{ required: true, message: "Select city" }]}
              >
                <Select
                  showSearch placeholder="Search city"
                  optionFilterProp="children"
                  onChange={handleCityChange}
                  disabled={!details.stateId || isViewMode}
                >
                  {cities.map((c) => (
                    <Select.Option key={c.cityId} value={c.cityId}>
                      {c.cityName}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                label="Phone Number"
                name="phone"
                rules={[
                  { required: true, message: "Phone required" },
                  { pattern: /^[6-9]\d{9}$/, message: "Invalid phone number" },
                ]}
              >
                <Input
                  placeholder="Enter phone number"
                  disabled={isViewMode}
                  onChange={(e) => setDetails((p) => ({ ...p, phone: e.target.value }))}
                />
              </Form.Item>
            </div>

            {/* ROW 3 — Logo */}
            <Form.Item
              label="Upload Logo"
              name="logo"
              rules={isViewMode ? [] : [{ required: true, message: "Please upload logo" }]}
            >
              <Upload
                listType="picture-card"
                maxCount={1}
                fileList={fileList}
                beforeUpload={(file) => { handleLogoChange({ file }); return false; }}
                onPreview={() => { if (logoPreview) setPreviewVisible(true); }}
                onRemove={() => { setLogoPreview(null); setFileList([]); setLogoFile(null); }}
                disabled={isViewMode}
                showUploadList={{ showPreviewIcon: true, showRemoveIcon: !isViewMode }}
              >
                {fileList.length === 0 && !isViewMode && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: 8 }}>
                    <UploadOutlined style={{ fontSize: 22, color: "#36ae9a", marginBottom: 6 }} />
                    <div style={{ fontSize: 13, color: "#4b5563" }}>Upload Logo</div>
                    <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>PNG, JPG (Max 5MB)</div>
                  </div>
                )}
              </Upload>
            </Form.Item>

            {/* BUTTONS */}
            {!isViewMode && (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 8 }}>
                <Button onClick={() => navigate("/login", { replace: true })}>
                  Cancel
                </Button>
                <Button type="primary" htmlType="submit" loading={completingSetup}>
                  Create Industry
                </Button>
              </div>
            )}
          </Form>
        </div>
      </Spin>

      {/* Logo Preview Modal */}
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
        centered
      >
        <img src={logoPreview} alt="Industry Logo" style={{ width: "100%" }} />
      </Modal>
    </div>
  );
};

export default IndustryProfile;