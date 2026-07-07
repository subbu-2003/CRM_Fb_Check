import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  Tabs,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Radio,
  Row,
  Col,
  Switch,
  Upload,
  Image,
  Tag,
  Progress,
} from "antd";
import {
  EditOutlined,
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
  UploadOutlined,
  CloudUploadOutlined,
  TeamOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import axios from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import IndustryTheme from "./IndustryTheme";
import TermsAndCondition from "./TermsAndCondition";
import EmployeeIncentive from "../Employee/EmployeeIncentive";
import EmployeeIncentiveConfig from "./EmployeeIncentiveConfig";
import { printIndustryBillingInvoice } from "../../utils/printIndustryBillingInvoice";
import SalarySlip from "./SalarySlip";
import PayrollManagement from "./PayrollManagement";

const { TabPane } = Tabs;

const IndustryManagement = () => {
  const navigate = useNavigate();
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [industryModal, setIndustryModal] = useState(false);
  const [editingIndustry, setEditingIndustry] = useState(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [industryForm] = Form.useForm();
  const [alignment, setAlignment] = useState("left");
  const [isInventoryEnabled, setIsInventoryEnabled] = useState(false);

  // ================= RESOURCE USAGE =================
  const [resourceUsage, setResourceUsage] = useState(null);
  const [resourceLoading, setResourceLoading] = useState(false);

  const industryId = Number(localStorage.getItem("industryId"));
  const employeeId = localStorage.getItem("employeeId");

  const featureIdsRaw = localStorage.getItem("featureIds") || "";
  const purchasedFeatureIds = featureIdsRaw
    ? featureIdsRaw.split(",").map(Number).filter(Boolean)
    : [];
  const isHrmsEnabled = purchasedFeatureIds.includes(4);
  const hasFeature3 = purchasedFeatureIds.includes(3);
  const hasFeature2 = purchasedFeatureIds.includes(2);

  const [billingData, setBillingData] = useState([]);
  const [selectedBill, setSelectedBill] = useState(null);

  // ================= FETCH INDUSTRY =================
  const fetchIndustry = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/Industry/${industryId}`);
      const data = res.data;
      setIndustries([data]);

      if (data.logoUrl) {
        setLogoUrl(
          data.logoUrl.startsWith("http")
            ? data.logoUrl
            : `${axios.defaults.baseURL.replace("/api", "")}${data.logoUrl}`,
        );
        localStorage.setItem("industryLogo", data.logoUrl);
      } else {
        setLogoUrl("");
        localStorage.removeItem("industryLogo");
      }

      // ✅ FIX: also update branchDetails so generatePrintableHeader stays fresh
      localStorage.setItem("branchDetails", JSON.stringify(data));
    } catch (err) {
      // handle error
    } finally {
      setLoading(false);
    }
  };

  // 2. Add fetch function
  const fetchBilling = async () => {
    try {
      const res = await axios.get(
        `/IndustryBilling/GetByIndustryId/${industryId}`,
      );
      setBillingData(res.data || []);
    } catch (err) {
      console.error("Failed to fetch billing", err);
    }
  };

  // ================= FETCH RESOURCE USAGE =================
  const fetchResourceUsage = async () => {
    try {
      setResourceLoading(true);
      const res = await axios.get(`/Resource/usage/${industryId}`);
      setResourceUsage(res.data || null);
    } catch (err) {
      console.error("Failed to fetch resource usage", err);
      setResourceUsage(null);
    } finally {
      setResourceLoading(false);
    }
  };

  // ================= FETCH ALIGNMENT =================
  const fetchAlignment = async () => {
    try {
      const res = await axios.get(
        `/PrintAlignment/GetByIndustryId/${industryId}`,
      );
      const data = Array.isArray(res.data) ? res.data[0] : res.data;
      if (data?.alignment) {
        setAlignment(data.alignment.toLowerCase());
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ================= FETCH INVENTORY STATUS =================
  const fetchInventoryStatus = async () => {
    try {
      const res = await axios.get(`/InventoryBatchFeature/${industryId}`);
      setIsInventoryEnabled(res.data?.isInventoryEnabled ?? false);
    } catch (err) {
      console.error("Failed to fetch inventory status", err);
    }
  };

  useEffect(() => {
    if (industryId) {
      fetchIndustry();
      fetchAlignment();
      fetchInventoryStatus();
      fetchBilling();
      fetchResourceUsage();
    }
    const handleIndustryUpdated = () => {
      fetchIndustry();
      fetchResourceUsage();
    };

    window.addEventListener("industryUpdated", handleIndustryUpdated);
    return () => {
      window.removeEventListener("industryUpdated", handleIndustryUpdated);
    };
  }, [industryId]);

  // ================= TOGGLE INVENTORY =================
  const handleInventoryToggle = async (checked) => {
    setIsInventoryEnabled(checked); // ✅ update UI immediately
    try {
      await axios.put(`/InventoryBatchFeature`, {
        industryId,
        isInventoryEnabled: checked,
      });
      showSuccessToast(
        `Inventory ${checked ? "enabled" : "disabled"} successfully`,
      );
    } catch (err) {
      setIsInventoryEnabled(!checked); // ✅ revert on failure
      showErrorToast("Failed to update inventory setting");
    }
  };

  // ================= INDUSTRY CODE AUTO-GENERATE =================
  const generateIndustryCode = (name = "") => {
    const stopWords = [
      "the",
      "and",
      "of",
      "for",
      "a",
      "an",
      "pvt",
      "ltd",
      "inc",
      "llc",
    ];
    const words = name.trim().split(/\s+/).filter(Boolean);
    const meaningful = words.filter(
      (w) => !stopWords.includes(w.toLowerCase()),
    );

    if (meaningful.length === 0) return "";

    const digitWord = meaningful.find((w) => /\d/.test(w));
    if (digitWord) return digitWord.toUpperCase().slice(0, 6);

    return meaningful
      .slice(0, 4)
      .map((w) => w[0].toUpperCase())
      .join("");
  };

  const onIndustryFormValuesChange = (changedValues) => {
    if (changedValues.industryName !== undefined) {
      const code = generateIndustryCode(changedValues.industryName);
      industryForm.setFieldsValue({ industryCode: code });
      if (code) {
        industryForm.setFields([{ name: "industryCode", errors: [] }]);
      }
    }
  };

  // ================= LOGO UPLOAD =================
  const handleLogoUpload = (file) => {
    setLogoFile(file);
    setLogoUrl(URL.createObjectURL(file));
    return false;
  };

  // ================= NORMALIZE KEYS TO CAMELCASE =================
  const toCamelCase = (obj) => {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [
        k.charAt(0).toLowerCase() + k.slice(1),
        v === null || v === undefined ? "" : v,
      ]),
    );
  };

  // ================= OPEN EDIT MODAL =================
  const handleOpenEdit = (record) => {
    setEditingIndustry(record);
    const sanitized = toCamelCase(record);
    sanitized.isActive = !!sanitized.isActive;
    industryForm.setFieldsValue(sanitized);

    if (record.logoUrl) {
      setLogoUrl(
        record.logoUrl.startsWith("http")
          ? record.logoUrl
          : `${axios.defaults.baseURL.replace("/api", "")}${record.logoUrl}`,
      );
    } else {
      setLogoUrl("");
    }

    setLogoFile(null);
    setIndustryModal(true);
  };

  // ================= SAVE INDUSTRY =================
  const handleIndustrySubmit = async (values) => {
    try {
      setLoading(true);

      const currentIndustryId =
        editingIndustry?.industryId ?? editingIndustry?.IndustryId;

      if (!currentIndustryId) {
        showErrorToast("Industry ID is missing. Cannot update.");
        return;
      }

      const formData = new FormData();

      formData.append("IndustryId", String(currentIndustryId));
      formData.append("IndustryName", values.industryName || "");
      formData.append("IndustryCode", values.industryCode || "");
      formData.append("IndustryType", values.industryType || "");
      formData.append("LegalName", values.legalName || "");
      formData.append("TaxIdentificationNo", values.taxIdentificationNo || "");
      formData.append("TaxType", values.taxType || "");
      formData.append("RegistrationNo", values.registrationNo || "");
      formData.append("AddressLine1", values.addressLine1 || "");
      formData.append("AddressLine2", values.addressLine2 || "");
      formData.append("City", values.city || "");
      formData.append("StateOrProvince", values.stateOrProvince || "");
      formData.append("PostalCode", values.postalCode || "");
      formData.append("CountryCode", values.countryCode || "");
      formData.append("CountryName", values.countryName || "");
      formData.append("Email", values.email || "");
      formData.append("PhoneNumber", values.phoneNumber || "");
      formData.append("AlternatePhone", values.alternatePhone || "");
      formData.append("IsActive", values.isActive ? "true" : "false");
      formData.append("ModifiedBy", String(employeeId));

      if (logoFile) {
        formData.append("LogoFile", logoFile);
      }

      await axios.put(`/Industry/${currentIndustryId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      showSuccessToast("Industry updated successfully");
      setIndustryModal(false);
      setEditingIndustry(null);
      setLogoFile(null);
      industryForm.resetFields();
      fetchIndustry();
    } catch (err) {
      console.error("UPDATE ERROR:", err.response?.data || err);
      showErrorToast(
        err.response?.data?.title ||
          err.response?.data?.message ||
          "Failed to save industry",
      );
    } finally {
      setLoading(false);
    }
  };

  // ================= CLOSE MODAL =================
  const handleCloseModal = () => {
    setIndustryModal(false);
    setEditingIndustry(null);
    setLogoFile(null);
    industryForm.resetFields();
  };

  // ================= UPDATE ALIGNMENT =================
  // const handleAlignmentChange = async (e) => {
  //   const value = e.target.value;
  //   try {
  //     await axios.put(`/PrintAlignment/UpdateByIndustry/${industryId}`, {
  //       alignment: value,
  //       modifiedBy: employeeId,
  //     });
  //     setAlignment(value);
  //     localStorage.setItem("addressAlignment", value);
  //     showSuccessToast("Alignment updated successfully");
  //   } catch (err) {
  //     showErrorToast("Failed to update alignment");
  //   }
  // };

  const handleAlignmentChange = async (e) => {
    const value = e.target.value;
    const payload = {
      industryId: Number(industryId),
      alignment: value,
      modifiedBy: String(employeeId),
      modifiedAt: new Date().toISOString(),
    };

    try {
      try {
        await axios.put(
          `/PrintAlignment/UpdateByIndustry/${industryId}`,
          payload,
        );
      } catch (err) {
        if (err.response?.status === 400 || err.response?.status === 404) {
          await axios.post(`/PrintAlignment`, {
            industryId: Number(industryId),
            alignment: value,
            createdBy: String(employeeId),
          });
        } else {
          throw err;
        }
      }
      setAlignment(value);
      localStorage.setItem("addressAlignment", value);
      showSuccessToast("Alignment updated successfully");
    } catch (err) {
      showErrorToast("Failed to update alignment");
    }
  };

  // ================= RESOURCE USAGE HELPERS =================
  const storagePercent = resourceUsage?.storageLimitMB
    ? Math.min(
        100,
        Math.round(
          (resourceUsage.storageUsedMB / resourceUsage.storageLimitMB) * 100,
        ),
      )
    : 0;

  const staffPercent = resourceUsage?.employeeLimit
    ? Math.min(
        100,
        Math.round(
          (resourceUsage.employeeUsed / resourceUsage.employeeLimit) * 100,
        ),
      )
    : 0;

  const isStaffOverLimit = (resourceUsage?.employeeAvailable ?? 1) <= 0;

  return (
    <Card>
      <Tabs defaultActiveKey="1">
        {/* INDUSTRY TAB */}
        <TabPane tab="Industry Details" key="1">
          {/* Inventory Toggle */}
          <Row justify="end" style={{ marginBottom: 12 }}>
            {/* <Col>
              <span style={{ marginRight: 8, fontWeight: 500, color: '#0b1d3a' }}>
                Inventory
              </span>
              <Switch
                checked={isInventoryEnabled}
                onChange={handleInventoryToggle}
                checkedChildren="On"
                unCheckedChildren="Off"
              />
            </Col> */}
          </Row>

          <Table
            rowKey="industryId"
            loading={loading}
            dataSource={industries}
            className="custom-table"
            pagination={false}
            columns={[
              { title: "Industry Name", dataIndex: "industryName" },
              { title: "City", dataIndex: "city" },
              {
                title: "Actions",
                render: (_, record) => (
                  <Button
                    icon={<EditOutlined />}
                    className="btn-edit"
                    onClick={() => handleOpenEdit(record)}
                  />
                ),
              },
            ]}
          />

          {/* ── RESOURCE USAGE SECTION (Storage / Staff Limit) ── */}
          {resourceUsage && (
            <Row gutter={16} style={{ marginTop: 17 }}>
              {/* Storage Card */}
              <Col xs={24} md={12}>
                <Card
                  loading={resourceLoading}
                  bodyStyle={{ padding: 18 }}
                  style={{
                    background: "#eef3fb",
                    borderRadius: 10,
                    border: "none",
                    height: "100%",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: "#dce8fb",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <CloudUploadOutlined
                        style={{ color: "#1c64f2", fontSize: 18 }}
                      />
                    </div>
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: 15,
                        color: "#0b1d3a",
                      }}
                    >
                      Storage
                    </span>
                  </div>

                  <Row>
                    <Col span={12}>
                      <div style={{ fontSize: 12, color: "#666" }}>
                        Used Storage
                      </div>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 20,
                          color: "#0b1d3a",
                          marginTop: 2,
                        }}
                      >
                        {resourceUsage.storageUsedMB} MB
                      </div>
                    </Col>
                    <Col span={12}>
                      <div style={{ fontSize: 12, color: "#666" }}>
                        Available Storage
                      </div>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 20,
                          color: "#1c64f2",
                          marginTop: 2,
                        }}
                      >
                        {resourceUsage.storageAvailableMB} MB
                      </div>
                    </Col>
                  </Row>

                  <Progress
                    percent={storagePercent}
                    showInfo={false}
                    strokeColor="#1c64f2"
                    trailColor="#d7e2f4"
                    style={{ marginTop: 14, marginBottom: 4 }}
                  />
                  <div
                    style={{ textAlign: "center", fontSize: 12, color: "#888" }}
                  >
                    of {resourceUsage.storageLimitMB} MB total
                  </div>
                </Card>
              </Col>

              {/* Staff Limit Card */}
              <Col xs={24} md={12}>
                <Card
                  loading={resourceLoading}
                  bodyStyle={{ padding: 18 }}
                  onClick={() => isStaffOverLimit && navigate("/pricing")}
                  style={{
                    background: "#edf7ee",
                    borderRadius: 10,
                    border: "none",
                    height: "100%",
                    cursor: isStaffOverLimit ? "pointer" : "default",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: "#d9f0db",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <TeamOutlined
                        style={{ color: "#2e9e44", fontSize: 18 }}
                      />
                    </div>
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: 15,
                        color: "#0b1d3a",
                      }}
                    >
                      Staff Limit
                    </span>
                  </div>

                  <Row>
                    <Col span={8}>
                      <div style={{ fontSize: 12, color: "#666" }}>
                        Total Limit
                      </div>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 20,
                          color: "#0b1d3a",
                          marginTop: 2,
                        }}
                      >
                        {resourceUsage.employeeLimit}
                      </div>
                    </Col>
                    <Col span={8}>
                      <div style={{ fontSize: 12, color: "#666" }}>In Use</div>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 20,
                          color: "#0b1d3a",
                          marginTop: 2,
                        }}
                      >
                        {resourceUsage.employeeUsed}
                      </div>
                    </Col>
                    <Col span={8}>
                      <div style={{ fontSize: 12, color: "#666" }}>
                        Available
                      </div>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 20,
                          marginTop: 2,
                          color: isStaffOverLimit ? "#d4380d" : "#2e9e44",
                        }}
                      >
                        {resourceUsage.employeeAvailable}
                      </div>
                    </Col>
                  </Row>

                  <Progress
                    percent={staffPercent}
                    showInfo={false}
                    strokeColor={isStaffOverLimit ? "#ff4d4f" : "#2e9e44"}
                    trailColor="#d7ead9"
                    style={{ marginTop: 14, marginBottom: 4 }}
                  />
                  <div
                    style={{
                      textAlign: "center",
                      fontSize: 12,
                      fontWeight: 500,
                      color: isStaffOverLimit ? "#d4380d" : "#2e9e44",
                    }}
                  >
                    {isStaffOverLimit
                      ? `Over by ${Math.abs(resourceUsage.employeeAvailable)} staff (${resourceUsage.employeeAvailable} available)`
                      : `${resourceUsage.employeeAvailable} staff slots available`}
                  </div>
                </Card>
              </Col>
            </Row>
          )}

          {/* ── BILLING SECTION ── */}
          {billingData.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                }}
              >
                <span style={{ fontSize: 15, fontWeight: 500 }}>
                  Subscription & Billing
                </span>
                <Button
                  type="primary"
                  icon={<PlusCircleOutlined />}
                  onClick={() => navigate("/pricing")}
                  className="inadd-features-btn"
                  style={{
                    background: "#140079",
                    border: "none",
                    fontWeight: 600,
                  }}
                >
                  Features
                </Button>
              </div>

              <Table
                rowKey="industryBillingId"
                dataSource={billingData}
                pagination={false}
                className="custom-table"
                columns={[
                  {
                    title: "Plan Type",
                    dataIndex: "details",
                    render: (details, bill) => (
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13 }}>
                          {details?.[0]?.item ||
                            bill.features
                              ?.map((f) => f.featureName)
                              .join(", ") ||
                            "—"}
                        </div>
                        <div
                          style={{ fontSize: 11, color: "#888", marginTop: 2 }}
                        >
                          Subscription
                        </div>
                      </div>
                    ),
                  },
                  {
                    title: "Amount",
                    render: (_, bill) => {
                      const total = bill.totalAmount ?? 0;

                      if (total === 0) {
                        return (
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: 14,
                              color: "#0d9e82",
                            }}
                          >
                            Free
                          </span>
                        );
                      }

                      return (
                        <span style={{ fontWeight: 600, fontSize: 14 }}>
                          ₹
                          {total.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      );
                    },
                  },
                  {
                    title: "Transaction Date",
                    dataIndex: "billDate",
                    render: (v) =>
                      new Date(v).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }),
                  },
                  {
                    title: "Payment Status",
                    render: () => (
                      <span
                        style={{
                          background: "#e6f7f4",
                          color: "#0d9e82",
                          padding: "3px 12px",
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                      >
                        Successful
                      </span>
                    ),
                  },
                  {
                    title: "End Date",
                    dataIndex: "endDate",
                    render: (v) => {
                      // Force-parse as IST by appending +05:30 if no timezone info present
                      const normalized =
                        v && !v.endsWith("Z") && !v.includes("+")
                          ? v + "+05:30"
                          : v;
                      const end = new Date(normalized);
                      const today = new Date();
                      const diffDays = Math.ceil(
                        (end - today) / (1000 * 60 * 60 * 24),
                      );
                      const isExpiringSoon = diffDays <= 30 && diffDays > 0;
                      const isExpired = diffDays <= 0;
                      return (
                        <div
                          style={{
                            display: "inline-flex",
                            flexDirection: "column",
                            alignItems: "center",
                            background: isExpired
                              ? "#fff1f0"
                              : isExpiringSoon
                                ? "#fffbe6"
                                : "#e6f7f4",
                            border: `1px solid ${isExpired ? "#ffa39e" : isExpiringSoon ? "#ffe58f" : "#87e8d0"}`,
                            borderRadius: 8,
                            padding: "5px 14px",
                            minWidth: 110,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: isExpired
                                ? "#cf1322"
                                : isExpiringSoon
                                  ? "#d46b08"
                                  : "#0d9e82",
                            }}
                          >
                            {end.toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                          <span
                            style={{
                              fontSize: 10,
                              marginTop: 2,
                              color: isExpired
                                ? "#cf1322"
                                : isExpiringSoon
                                  ? "#d46b08"
                                  : "#52c41a",
                              fontWeight: 500,
                            }}
                          >
                            {isExpired
                              ? "Expired"
                              : isExpiringSoon
                                ? `${diffDays} days left`
                                : "Active"}
                          </span>
                        </div>
                      );
                    },
                  },
                  {
                    title: "Action",
                    render: (_, bill) => (
                      <Button
                        style={{
                          borderRadius: 6,
                          borderColor: "#d9d9d9",
                          fontSize: 13,
                        }}
                        onClick={() =>
                          printIndustryBillingInvoice({
                            billing: bill, // ← pass the whole object
                            industryId,
                            mode: "pdf",
                          })
                        }
                      >
                        Download
                      </Button>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {/* ── INVOICE MODAL ── */}
          {selectedBill && (
            // REPLACE WITH:
            <Modal
              open={!!selectedBill}
              onCancel={() => setSelectedBill(null)}
              footer={[
                <Button key="close" onClick={() => setSelectedBill(null)}>
                  Close
                </Button>,
                <Button
                  key="print"
                  type="primary"
                  className="custom-btn"
                  onClick={() => window.print()}
                >
                  Print / Download
                </Button>,
              ]}
              width={680}
              title="Invoice"
              styles={{
                body: {
                  maxHeight: "75vh",
                  overflowY: "auto",
                  overflowX: "hidden",
                  paddingRight: 8,
                },
              }}
            >
              <div id="invoice-print" style={{ padding: "8px 0" }}>
                {/* Invoice Header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 20,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color: "#0b1d3a",
                      }}
                    >
                      {industries[0]?.industryName}
                    </div>
                    <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>
                      {industries[0]?.addressLine1}
                      {industries[0]?.addressLine2
                        ? `, ${industries[0].addressLine2}`
                        : ""}
                    </div>
                    <div style={{ fontSize: 12, color: "#888" }}>
                      {industries[0]?.city}
                      {industries[0]?.stateOrProvince
                        ? `, ${industries[0].stateOrProvince}`
                        : ""}
                    </div>
                    {industries[0]?.taxIdentificationNo && (
                      <div style={{ fontSize: 12, color: "#888" }}>
                        GSTIN: {industries[0].taxIdentificationNo}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, color: "#888" }}>
                      Invoice No.
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 15,
                        color: "#0b1d3a",
                      }}
                    >
                      {selectedBill.invoiceNumber}
                    </div>
                    <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>
                      Date:{" "}
                      {new Date(selectedBill.billDate).toLocaleDateString(
                        "en-IN",
                        { day: "2-digit", month: "short", year: "numeric" },
                      )}
                    </div>
                  </div>
                </div>

                <div
                  style={{ borderTop: "2px solid #0b1d3a", marginBottom: 16 }}
                />

                {/* Plan & validity */}
                <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                  <div
                    style={{
                      flex: 1,
                      background: "#f5f7fa",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        color: "#888",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Plan
                    </div>
                    <div
                      style={{ fontWeight: 600, fontSize: 14, marginTop: 3 }}
                    >
                      {selectedBill.features
                        ?.map((f) => f.featureName)
                        .join(", ")}
                    </div>
                  </div>
                  <div
                    style={{
                      flex: 1,
                      background: "#f5f7fa",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        color: "#888",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Billing Type
                    </div>
                    <div
                      style={{ fontWeight: 600, fontSize: 14, marginTop: 3 }}
                    >
                      {selectedBill.billingType}
                    </div>
                  </div>
                  <div
                    style={{
                      flex: 1,
                      background: "#f5f7fa",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        color: "#888",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      Validity
                    </div>
                    <div
                      style={{ fontWeight: 600, fontSize: 14, marginTop: 3 }}
                    >
                      {new Date(selectedBill.startDate).toLocaleDateString(
                        "en-IN",
                        { day: "2-digit", month: "short", year: "numeric" },
                      )}
                      {" → "}
                      {new Date(selectedBill.endDate).toLocaleDateString(
                        "en-IN",
                        { day: "2-digit", month: "short", year: "numeric" },
                      )}
                    </div>
                  </div>
                </div>

                {/* Line items table */}
                <Table
                  size="small"
                  pagination={false}
                  dataSource={selectedBill.details}
                  rowKey="industryBillDetailId"
                  style={{ marginBottom: 0 }}
                  columns={[
                    { title: "#", render: (_, __, i) => i + 1, width: 40 },
                    { title: "Item", dataIndex: "item" },
                    {
                      title: "Qty",
                      dataIndex: "qty",
                      width: 60,
                      align: "center",
                    },
                    {
                      title: "Amount",
                      dataIndex: "amount",
                      align: "right",
                      render: (v) =>
                        `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
                    },
                  ]}
                />

                {/* Totals */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: 12,
                  }}
                >
                  <div style={{ width: 260 }}>
                    {[
                      ["Subtotal", `₹${selectedBill.totalAmount.toFixed(2)}`],
                      ["Discount", `₹${selectedBill.discount.toFixed(2)}`],
                      ["GST", `₹${selectedBill.gst.toFixed(2)}`],
                      ["Round Off", `₹${selectedBill.roundOff.toFixed(2)}`],
                    ].map(([label, val]) => (
                      <div
                        key={label}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          padding: "4px 0",
                          fontSize: 13,
                          color: "#555",
                        }}
                      >
                        <span>{label}</span>
                        <span>{val}</span>
                      </div>
                    ))}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        borderTop: "2px solid #0b1d3a",
                        marginTop: 6,
                        paddingTop: 8,
                        fontWeight: 700,
                        fontSize: 15,
                      }}
                    >
                      <span>Total</span>
                      <span style={{ color: "#0d9e82" }}>
                        ₹
                        {selectedBill.totalAmount.toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Modal>
          )}
        </TabPane>

        {/* LETTER HEAD TAB */}
        {(hasFeature2 || hasFeature3) && (
          <TabPane tab="Letter Head Format" key="2">
            <Row gutter={16} style={{ marginTop: 20 }}>
              <Col xs={24} md={14}>
                <Card
                  title="Address Letter Head Format"
                  bodyStyle={{ padding: 16 }}
                >
                  <Form layout="vertical">
                    <Form.Item
                      label="Address Alignment"
                      style={{ marginBottom: 12 }}
                    >
                      <Radio.Group
                        value={alignment}
                        onChange={handleAlignmentChange}
                      >
                        <Radio value="left">
                          <AlignLeftOutlined /> Left
                        </Radio>
                        <Radio value="center">
                          <AlignCenterOutlined /> Center
                        </Radio>
                        <Radio value="right">
                          <AlignRightOutlined /> Right
                        </Radio>
                      </Radio.Group>
                    </Form.Item>

                    {/* Preview */}
                    <div
                      style={{
                        border: "1px dashed #ccc",
                        padding: 12,
                        display: "flex",
                        justifyContent:
                          alignment === "center"
                            ? "center"
                            : alignment === "right"
                              ? "flex-end"
                              : "flex-start",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          flexDirection:
                            alignment === "right" ? "row-reverse" : "row",
                          textAlign: alignment,
                          maxWidth: "100%",
                        }}
                      >
                        {logoUrl ? (
                          <img
                            src={logoUrl}
                            alt="Industry Logo"
                            style={{
                              width: 70,
                              height: 70,
                              objectFit: "contain",
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <span style={{ fontSize: 12, color: "#999" }}>
                            No logo
                          </span>
                        )}

                        {industries[0] && (
                          <div style={{ fontSize: 12, lineHeight: 1.6 }}>
                            <strong style={{ fontSize: 15, display: "block" }}>
                              {industries[0].industryName || "Industry Name"}
                            </strong>
                            {industries[0].addressLine1 && (
                              <div>{industries[0].addressLine1}</div>
                            )}
                            {industries[0].addressLine2 && (
                              <div>{industries[0].addressLine2}</div>
                            )}
                            <div>
                              {industries[0].city}
                              {industries[0].postalCode &&
                                ` - ${industries[0].postalCode}`}
                              {industries[0].stateOrProvince &&
                                `, ${industries[0].stateOrProvince}`}
                              {industries[0].countryName &&
                                `, ${industries[0].countryName}`}
                            </div>
                            {(industries[0].phoneNumber ||
                              industries[0].email) && (
                              <div>
                                {industries[0].phoneNumber &&
                                  `Ph - ${industries[0].phoneNumber}`}
                                {industries[0].phoneNumber &&
                                  industries[0].email &&
                                  " , "}
                                {industries[0].email &&
                                  `Email - ${industries[0].email}`}
                              </div>
                            )}
                            {industries[0].taxIdentificationNo && (
                              <div>
                                GSTIN - {industries[0].taxIdentificationNo}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </Form>
                </Card>
              </Col>
            </Row>
          </TabPane>
        )}

        {/* THEME TAB */}
        {(hasFeature2 || hasFeature3) && (
          <TabPane tab="Theme" key="3">
            <IndustryTheme />
          </TabPane>
        )}

        {hasFeature3 && (
          <TabPane tab="Terms And Condition" key="4">
            <TermsAndCondition />
          </TabPane>
        )}

        {hasFeature3 && (
          <TabPane tab="Employee Incentive" key="5">
            <EmployeeIncentiveConfig />
          </TabPane>
        )}
        {isHrmsEnabled && (
          <TabPane tab="Salary Slip" key="6">
            <SalarySlip />
          </TabPane>
        )}
        {isHrmsEnabled && (
          <TabPane tab="Payroll Management" key="7">
            <PayrollManagement />
          </TabPane>
        )}
      </Tabs>

      {/* INDUSTRY MODAL */}
      <Modal
        title="Edit Industry"
        open={industryModal}
        onCancel={handleCloseModal}
        onOk={() => industryForm.submit()}
        width={800}
        okText="Update"
        okButtonProps={{ className: "custom-btn" }}
        confirmLoading={loading}
        styles={{
          body: {
            maxHeight: "75vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 8,
          },
        }}
      >
        <Form
          form={industryForm}
          layout="vertical"
          onFinish={handleIndustrySubmit}
          onValuesChange={onIndustryFormValuesChange}
        >
          <Row gutter={16}>
            <Col xs={24} md={8}>
              {/* Hidden field — still submitted to backend */}
              <Form.Item name="industryCode" hidden>
                <Input />
              </Form.Item>

              <Form.Item
                name="industryName"
                label="Industry Name"
                rules={[
                  { required: true, message: "Industry Name is required" },
                ]}
              >
                <Input />
              </Form.Item>

              {/* Green code hint below Industry Name */}
              <Form.Item noStyle dependencies={["industryCode"]}>
                {({ getFieldValue }) => {
                  const code = getFieldValue("industryCode");
                  return code ? (
                    <p
                      style={{
                        fontSize: 12,
                        color: "#52c41a",
                        marginTop: -12,
                        marginBottom: 8,
                        fontWeight: 500,
                      }}
                    >
                      Industry Code: {code}
                    </p>
                  ) : null;
                }}
              </Form.Item>
            </Col>

            {/* <Col xs={24} md={8}>
              <Form.Item
                name="industryCode"
                label="Industry Code"
                rules={[
                  { required: true, message: "Industry Code is required" },
                ]}
              >
                <Input />
              </Form.Item>
            </Col> */}

            <Col xs={24} md={8}>
              <Form.Item name="industryType" label="Industry Type">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="legalName" label="Legal Name">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="registrationNo" label="Registration No">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="taxIdentificationNo" label="GSTIN">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="taxType" label="Tax Type">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                name="phoneNumber"
                label="Phone Number"
                rules={[
                  {
                    pattern: /^[0-9]{10}$/,
                    message: "Enter a valid 10-digit phone number",
                  },
                ]}
              >
                <Input
                  maxLength={10}
                  placeholder="1234567890"
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "");
                    industryForm.setFieldValue("phoneNumber", digitsOnly);
                  }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                name="alternatePhone"
                label="Alternate Phone"
                rules={[
                  {
                    pattern: /^[0-9]{10}$/,
                    message: "Enter a valid 10-digit phone number",
                  },
                ]}
              >
                <Input
                  maxLength={10}
                  placeholder="1234567890"
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "");
                    industryForm.setFieldValue("alternatePhone", digitsOnly);
                  }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="email" label="Email">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="countryCode" label="Country Code">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="countryName" label="Country Name">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="addressLine1" label="Address Line 1">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="addressLine2" label="Address Line 2">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="city" label="City">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="stateOrProvince" label="State / Province">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="postalCode" label="Postal Code">
                <Input />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                name="isActive"
                label="Is Active"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item label="Industry Logo">
                <Upload
                  beforeUpload={handleLogoUpload}
                  showUploadList={false}
                  accept="image/*"
                >
                  <Button icon={<UploadOutlined />}>
                    Click to Upload Logo
                  </Button>
                </Upload>
              </Form.Item>

              {logoUrl && (
                <div style={{ textAlign: "center", marginTop: 15 }}>
                  <Image
                    src={logoUrl}
                    width={120}
                    style={{ borderRadius: 8 }}
                  />
                </div>
              )}
            </Col>
          </Row>
        </Form>
      </Modal>
    </Card>
  );
};

export default IndustryManagement;
