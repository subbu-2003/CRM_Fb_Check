import React, { useState, useMemo, useEffect } from "react";
import {
  Tag, message, Modal, Form, Input, Button, Row, Col,
  Select, DatePicker, Switch, Divider, Space, Spin,
} from "antd";
import { FileTextOutlined, EyeOutlined } from "@ant-design/icons";
import { CalendarOutlined } from "@ant-design/icons";
import AdminMain from "../AdminLayout/AdminMain";
import instance from "../../../Axios";
import { ConfigProvider } from "antd";
import dayjs from "dayjs";

const { Option } = Select;

/* ─── Plan definitions ────────────────────────────────────────────────── */
const PLANS = [
  { id: 1, name: "7 Days Trial",    label: "7 Days Trial — ₹499.99 / 7 days", price: 499.99, durationDays: 7,   subscriptionTypes: ["TRIAL"]  },
  { id: 2, name: "BASIC",           label: "BASIC — ₹499.99 / 7 days",         price: 499.99, durationDays: 7,   subscriptionTypes: ["TRIAL"]  },
  { id: 3, name: "STANDARD",        label: "STANDARD — ₹899.99 / year",        price: 899.99, durationDays: 365, subscriptionTypes: ["YEARLY"] },
  { id: 4, name: "STANDARD (Free)", label: "STANDARD (Free) — ₹0 / year",      price: 0,      durationDays: 365, subscriptionTypes: ["YEARLY"] },
];

const SUBSCRIPTION_DURATION = { TRIAL: 7, MONTHLY: 30, YEARLY: 365 };
const normType = (t) => (t ?? "").toUpperCase();

/* ─── Design tokens ───────────────────────────────────────────────────── */
const BRAND       = "#1a237e";
const FONT_FAMILY = '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const ITEM_MB     = { marginBottom: 18 };

const INPUT_STYLE = {
  height: 38, borderRadius: 6, border: "1px solid #e5e7eb",
  boxShadow: "none", fontSize: 13, fontFamily: FONT_FAMILY,
  background: "#fff", color: "#111827",
};

const INPUT_READONLY = {
  ...INPUT_STYLE,
  background: "#f3f4f6", color: "#6b7280", cursor: "not-allowed",
};

const SELECT_STYLE = { width: "100%" };
const COL3 = { xs: 24, sm: 12, md: 8 };
const COL4 = { xs: 24, sm: 12, md: 6 };

const MODAL_STYLES = {
  header:  { padding: "20px 24px 12px", borderBottom: "none" },
  body:    { padding: "4px 24px 24px" },
  content: { borderRadius: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.12)" },
};

/* ─── Sub-components ─────────────────────────────────────────────────── */
const Lbl = ({ text, req }) => (
  <span style={{ fontSize: 14, color: "#111827", fontFamily: FONT_FAMILY, fontWeight: 400 }}>
    {req && <span style={{ color: "#e53935", marginRight: 2 }}>*</span>}
    {text}
  </span>
);

const F = ({ label, name, req, rules = [], children }) => (
  <Form.Item name={name} rules={rules} colon={false} style={ITEM_MB} label={<Lbl text={label} req={req} />}>
    {children}
  </Form.Item>
);

const InfoRow = ({ label, value }) => (
  <div style={{ marginBottom: 12 }}>
    <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>{label}: </span>
    <span style={{ color: "#374151", fontFamily: FONT_FAMILY }}>{value ?? "—"}</span>
  </div>
);

const subTypeColor = (type) => {
  switch (normType(type)) {
    case "TRIAL":   return "blue";
    case "MONTHLY": return "purple";
    case "YEARLY":  return "cyan";
    default:        return "default";
  }
};

/* ─── ConfigProvider tokens ───────────────────────────────────────────── */
const antdToken = {
  token: {
    fontFamily: FONT_FAMILY, borderRadius: 6, colorBorder: "#e5e7eb",
    controlHeight: 38, fontSize: 13,
    colorPrimaryHover: BRAND, colorPrimary: BRAND,
    boxShadow: "none", boxShadowSecondary: "none",
  },
  components: {
    Input:      { activeShadow: "none", hoverBorderColor: "#9ca3af", activeBorderColor: BRAND, paddingBlock: 0 },
    Select:     { optionSelectedBg: "#e8eaf6", activeShadow: "none" },
    DatePicker: { activeShadow: "none", hoverBorderColor: "#9ca3af", activeBorderColor: BRAND },
    Switch:     { colorPrimary: "#283593", colorPrimaryHover: "#283593" },
    Modal: {
      contentBg: "#fff", headerBg: "#fff", footerBg: "#fff",
      boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
      borderRadiusLG: 10, paddingMD: 0, paddingContentHorizontalLG: 0,
    },
  },
};

/* ─── Component ───────────────────────────────────────────────────────── */
const IndustrySubscription = () => {
  const [searchText,       setSearchText]       = useState("");
  const [data,             setData]             = useState([]);
  const [loading,          setLoading]          = useState(false);
  const [industryMap,      setIndustryMap]      = useState({});
  const [isModalVisible,   setIsModalVisible]   = useState(false);
  const [isViewModalOpen,  setIsViewModalOpen]  = useState(false);
  const [selectedRecord,   setSelectedRecord]   = useState(null);
  const [form]                                  = Form.useForm();
  const [isActive,         setIsActive]         = useState(true);
  const [showMoreDetails,  setShowMoreDetails]  = useState(false);

  // ── Server-side pagination state ──
  // Tracks current page, page size, and total record count from the API
  const [pagination, setPagination] = useState({
    current:  1,
    pageSize: 10,
    total:    0,
  });

  const TODAY    = useMemo(() => dayjs(), []);
  const todayStr = TODAY.format("DD-MM-YYYY");

  // ── Fetch subscriptions with server-side pagination ──
  // Called on mount and whenever the user changes page or page size
  const fetchSubscriptions = async (pageNumber = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await instance.get("/IndustrySubscription/paged", {
        params: { PageNumber: pageNumber, PageSize: pageSize },
      });

      const raw = res.data;

      // The API returns: { totalCount, pageNumber, pageSize, data: [...] }
      const list =
        Array.isArray(raw?.data)   ? raw.data   :
        Array.isArray(raw?.result) ? raw.result :
        Array.isArray(raw)         ? raw         : [];

      const total = raw?.totalCount ?? raw?.total ?? list.length;

      setData(list);
      setPagination((prev) => ({
        ...prev,
        current:  pageNumber,
        pageSize,
        total:    Number(total) || 0,
      }));
    } catch {
      message.error("Failed to fetch subscriptions");
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch industries and build a lookup map ──
  // industryMap[industryId] = industry object, used to show name/logo in the table
  const fetchIndustries = async () => {
    try {
      const res  = await instance.get("/Industry");
      const list = Array.isArray(res.data) ? res.data
        : Array.isArray(res.data?.data)    ? res.data.data
        : Array.isArray(res.data?.result)  ? res.data.result : [];
      const map = {};
      list.forEach((ind) => { map[ind.industryId] = ind; });
      setIndustryMap(map);
    } catch { /* silent */ }
  };

  // Load data on first render
  useEffect(() => {
    fetchSubscriptions(1, pagination.pageSize);
    fetchIndustries();
  }, []);

  // ── Called when user clicks a different page or changes page size ──
  const handleTableChange = (pag) => {
    fetchSubscriptions(pag.current, pag.pageSize);
  };

  /* ── Date auto-calc ── */
  const handleSubscriptionTypeChange = (type) => {
    if (!type) { form.setFieldsValue({ endDate: null }); return; }
    const upperType = normType(type);
    const days      = SUBSCRIPTION_DURATION[upperType] ?? 0;
    const endDay    = TODAY.add(days, "day");

    if (upperType === "TRIAL") {
      form.setFieldsValue({ trialStartDate: TODAY, trialEndDate: endDay, startDate: TODAY, endDate: endDay });
    } else {
      form.setFieldsValue({ trialStartDate: null, trialEndDate: null, startDate: TODAY, endDate: endDay });
    }
  };

  /* ── Plan change ── */
  const handlePlanChange = (planId) => {
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) return;
    form.setFieldsValue({ amountPaid: plan.price });
    if (plan.subscriptionTypes.length === 1) {
      const type = plan.subscriptionTypes[0];
      form.setFieldsValue({ subscriptionType: type });
      handleSubscriptionTypeChange(type);
    }
  };

  /* ── View handler ── */
  const handleView = (record) => {
    setSelectedRecord(record);
    setShowMoreDetails(false);
    setIsViewModalOpen(true);
  };

  /* ── Columns ── */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 70,
      // Show correct row number across pages (e.g. page 2 starts at 11, not 1)
      render: (_, __, index) =>
        (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    {
      title: "Industry Name",
      key: "industryName",
      width: 180,
      render: (_, record) => {
        // Try industryMap first (from /Industry API), fall back to inline name from subscription data
        const ind = industryMap[record.industryId];
        const displayName = ind?.industryName ?? record.industryName ?? `Industry #${record.industryId}`;
        const displayCode = ind?.industryCode;
        const logoUrl     = ind?.logoUrl;

        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {logoUrl && (
              <img
                src={(instance.defaults.baseURL || "") + logoUrl}
                alt=""
                style={{ width: 24, height: 24, objectFit: "contain", borderRadius: 4, border: "1px solid #e5e7eb", flexShrink: 0 }}
                onError={(e) => { e.target.style.display = "none"; }}
              />
            )}
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, color: "#111827" }}>
                {displayName}
              </div>
              {displayCode && (
                <div style={{ fontSize: 11, color: "#9ca3af" }}>{displayCode}</div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: "Amount Paid",
      dataIndex: "amountPaid",
      key: "amountPaid",
      width: 120,
      render: (v) => `₹ ${Number(v ?? 0).toFixed(2)}`,
    },
    {
      title: "Payment Status",
      dataIndex: "paymentStatus",
      key: "paymentStatus",
      width: 130,
      render: (v) => (
        <Tag color={v === "PAID" ? "green" : v === "PENDING" ? "orange" : "red"}>
          {v ?? "—"}
        </Tag>
      ),
    },
    {
      title: "Type",
      dataIndex: "subscriptionType",
      key: "subscriptionType",
      width: 110,
      render: (v) => (
        <Tag color={subTypeColor(v)} style={{ textTransform: "uppercase", fontWeight: 600 }}>
          {(v ?? "—").toUpperCase()}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActiveSubscription",
      key: "isActiveSubscription",
      width: 100,
      render: (v) => <Tag color={v ? "green" : "red"}>{v ? "Active" : "Inactive"}</Tag>,
    },
    {
      title: "Actions",
      key: "action",
      width: 80,
      align: "center",
      render: (_, record) => (
        <Space>
          <Button
            type="primary"
            icon={<EyeOutlined />}
            title="View"
            className="btn-view"
            onClick={(e) => { e.stopPropagation(); handleView(record); }}
          />
        </Space>
      ),
    },
  ];

  // ── Client-side search filter on the current page's data ──
  // Note: this only searches within the current page since pagination is server-side
  const filteredData = useMemo(() => {
    const q = searchText.toLowerCase();
    return data.filter((item) => {
      const indName = (industryMap[item.industryId]?.industryName ?? item.industryName ?? "").toLowerCase();
      return (
        normType(item.subscriptionType).includes(searchText.toUpperCase()) ||
        (item.paymentStatus ?? "").toLowerCase().includes(q) ||
        item.industryId?.toString().includes(searchText) ||
        item.industrySubscriptionId?.toString().includes(searchText) ||
        indName.includes(q)
      );
    });
  }, [searchText, data, industryMap]);

  /* ── Reset ── */
  const resetModal   = () => { form.resetFields(); setIsActive(true); };
  const handleCancel = () => { setIsModalVisible(false); resetModal(); };

  /* ── Submit ── */
  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const upperType = normType(values.subscriptionType);
      const isTrial   = upperType === "TRIAL";

      const payload = {
        industrySubscriptionId: 0,
        industryId:             Number(values.industryId),
        planId:                 Number(values.planId),
        subscriptionType:       values.subscriptionType,
        amountPaid:             parseFloat(values.amountPaid) || 0,
        isTrial,
        trialStartDate: isTrial ? TODAY.toISOString() : null,
        trialEndDate:   isTrial && values.endDate ? values.endDate.toISOString() : null,
        startDate:      values.endDate ? TODAY.toISOString() : null,
        endDate:        values.endDate ? values.endDate.toISOString() : null,
        paymentStatus:        values.paymentStatus,
        isActiveSubscription: isActive,
        createdBy:            Number(values.createdBy) || 0,
      };

      await instance.post("/IndustrySubscription", payload);
      message.success("Subscription added successfully");
      setIsModalVisible(false);
      resetModal();
      // Refresh page 1 after adding so the new record is visible
      fetchSubscriptions(1, pagination.pageSize);
    } catch (e) {
      message.error("Failed to add subscription");
      console.error(e);
    } finally { setLoading(false); }
  };

  /* ── Convenience: industry for selected record ── */
  const viewIndustry   = selectedRecord ? (industryMap[selectedRecord.industryId] ?? null) : null;
  const handleViewClose = () => { setIsViewModalOpen(false); setShowMoreDetails(false); };

  return (
    <ConfigProvider theme={antdToken}>
      <AdminMain
        title="Industry Subscription"
        icon={<FileTextOutlined />}
        columns={columns}
        dataSource={filteredData}
        loading={loading}
        searchValue={searchText}
        onSearchChange={setSearchText}
        // ── Server-side pagination config ──
        pagination={{
          current:         pagination.current,
          pageSize:        pagination.pageSize,
          total:           pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50"],
          showTotal: (total, range) =>
            `${range[0]}–${range[1]} of ${total} subscriptions`,
        }}
        onChange={handleTableChange}
        scroll={{ x: "max-content" }}
      />

      {/* ══════════════════════════════════════════
          VIEW DETAILS MODAL
      ══════════════════════════════════════════ */}
      <Modal
        title="Subscription Details"
        open={isViewModalOpen}
        onCancel={handleViewClose}
        width={500}
        destroyOnClose
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button onClick={handleViewClose}>Close</Button>
          </div>
        }
        styles={{
          ...MODAL_STYLES,
          body: { ...MODAL_STYLES.body, maxHeight: "60vh", overflowY: "auto" },
          footer: { padding: "8px 20px 10px", margin: 0, borderTop: "1px solid #f0f0f0" },
        }}
        style={{ top: 40 }}
      >
        {selectedRecord && (
          <div style={{ padding: "8px 4px" }}>

            {/* ── Industry info block ── */}
            {viewIndustry && (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                  {viewIndustry.logoUrl && (
                    <img
                      src={(instance.defaults.baseURL || "") + viewIndustry.logoUrl}
                      alt=""
                      style={{ width: 36, height: 36, objectFit: "contain", borderRadius: 6, border: "1px solid #e5e7eb" }}
                      onError={(e) => { e.target.style.display = "none"; }}
                    />
                  )}
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: "#111827", fontFamily: FONT_FAMILY }}>
                      {viewIndustry.industryName}
                    </div>
                    {viewIndustry.industryCode && (
                      <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: FONT_FAMILY }}>
                        {viewIndustry.industryCode}
                      </div>
                    )}
                  </div>
                </div>
                <Divider style={{ margin: "0 0 14px" }} />
              </>
            )}

            {/* ── Core subscription info ── */}
            <InfoRow label="Subscription ID" value={selectedRecord.industrySubscriptionId} />
            <InfoRow label="Industry ID"     value={selectedRecord.industryId} />
            {/* Show industry name from inline data if industryMap doesn't have it */}
            <InfoRow label="Industry Name"   value={viewIndustry?.industryName ?? selectedRecord.industryName} />
            <InfoRow label="Plan"            value={selectedRecord.planName ?? `Plan #${selectedRecord.planId}`} />

            <div style={{ marginBottom: 12 }}>
              <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>Subscription Type: </span>
              <Tag color={subTypeColor(selectedRecord.subscriptionType)} style={{ fontWeight: 600 }}>
                {(selectedRecord.subscriptionType ?? "—").toUpperCase()}
              </Tag>
            </div>

            <InfoRow label="Amount Paid" value={`₹ ${Number(selectedRecord.amountPaid ?? 0).toFixed(2)}`} />

            <div style={{ marginBottom: 12 }}>
              <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>Payment Status: </span>
              <Tag color={
                selectedRecord.paymentStatus === "PAID"    ? "green" :
                selectedRecord.paymentStatus === "PENDING" ? "orange" : "red"
              }>
                {selectedRecord.paymentStatus ?? "—"}
              </Tag>
            </div>

            <div style={{ marginBottom: 12 }}>
              <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>Is Trial: </span>
              <Tag color={selectedRecord.isTrial ? "blue" : "default"}>
                {selectedRecord.isTrial ? "Trial" : "Paid"}
              </Tag>
            </div>

            <div style={{ marginBottom: 16 }}>
              <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>Active Status: </span>
              <Tag color={selectedRecord.isActiveSubscription ? "green" : "red"}>
                {selectedRecord.isActiveSubscription ? "Active" : "Inactive"}
              </Tag>
            </div>

            {/* ══ Show More / Show Less toggle ══ */}
            <div
              onClick={() => setShowMoreDetails((prev) => !prev)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 7,
                cursor: "pointer", userSelect: "none",
                marginBottom: showMoreDetails ? 14 : 4,
                padding: "4px 10px 4px 6px", borderRadius: 20,
                border: `1px solid ${showMoreDetails ? BRAND : "#d1d5db"}`,
                background: showMoreDetails ? "#e8eaf6" : "#f9fafb",
                transition: "all 0.2s",
              }}
            >
              <div style={{
                width: 15, height: 15, borderRadius: 3,
                border: `1.5px solid ${showMoreDetails ? BRAND : "#9ca3af"}`,
                background: showMoreDetails ? BRAND : "#fff",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, transition: "all 0.2s",
              }}>
                {showMoreDetails && (
                  <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                    <path d="M1.5 4.5L3.5 6.5L7.5 2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <span style={{ fontSize: 12, fontFamily: FONT_FAMILY, fontWeight: 600, color: showMoreDetails ? BRAND : "#6b7280", letterSpacing: 0.2, transition: "color 0.2s" }}>
                {showMoreDetails ? "Show Less" : "Show More"}
              </span>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"
                style={{ transform: showMoreDetails ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.25s", marginLeft: 1 }}>
                <path d="M2 3.5L5 6.5L8 3.5" stroke={showMoreDetails ? BRAND : "#9ca3af"} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            {/* ── Dates & Audit — shown only when expanded ── */}
            {showMoreDetails && (
              <>
                <Divider style={{ margin: "4px 0 14px" }} />
                <div style={{ fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", marginBottom: 10, letterSpacing: 0.5 }}>
                  Dates
                </div>
                <InfoRow label="Trial Start" value={selectedRecord.trialStartDate ? dayjs(selectedRecord.trialStartDate).format("DD MMM YYYY") : null} />
                <InfoRow label="Trial End"   value={selectedRecord.trialEndDate   ? dayjs(selectedRecord.trialEndDate).format("DD MMM YYYY")   : null} />
                <InfoRow label="Start Date"  value={selectedRecord.startDate      ? dayjs(selectedRecord.startDate).format("DD MMM YYYY")      : null} />
                <InfoRow label="End Date"    value={selectedRecord.endDate        ? dayjs(selectedRecord.endDate).format("DD MMM YYYY")        : null} />

                <Divider style={{ margin: "12px 0" }} />
                <div style={{ fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", marginBottom: 10, letterSpacing: 0.5 }}>
                  Audit
                </div>
                <InfoRow label="Created By"  value={selectedRecord.createdBy} />
                <InfoRow label="Created At"  value={selectedRecord.createdAt  ? dayjs(selectedRecord.createdAt).format("DD MMM YYYY HH:mm")  : null} />
                <InfoRow label="Modified By" value={selectedRecord.modifiedBy} />
                <InfoRow label="Modified At" value={selectedRecord.modifiedAt ? dayjs(selectedRecord.modifiedAt).format("DD MMM YYYY HH:mm") : null} />
              </>
            )}
          </div>
        )}
      </Modal>

      {/* ── Add Subscription Modal ── */}
      <Modal
        open={isModalVisible}
        onCancel={handleCancel}
        footer={null}
        width={700}
        destroyOnClose
        centered={false}
        maskClosable={false}
        style={{ top: 0, margin: "17vh auto", paddingBottom: 0 }}
        title={
          <span style={{ fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: 600, color: "#111827" }}>
            Add New Subscription
          </span>
        }
        styles={{
          header:  { padding: "20px 24px 12px", borderBottom: "none", margin: 0, background: "#fff" },
          body:    { padding: "4px 24px 24px", overflowY: "visible", overflowX: "hidden", background: "#fff" },
          content: { padding: 0, borderRadius: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.12)", border: "none", background: "#fff" },
          mask:    { backgroundColor: "rgba(0,0,0,0.45)" },
          wrapper: { padding: 0, overflowY: "auto" },
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
          initialValues={{ amountPaid: 0, paymentStatus: "PENDING" }}
        >
          <Row gutter={[16, 0]}>
            <Col {...COL4}>
              <F label="Plan" name="planId" req rules={[{ required: true, message: "Required" }]}>
                <Select style={SELECT_STYLE} placeholder="Select plan" allowClear onChange={handlePlanChange}>
                  {PLANS.map((p) => <Option key={p.id} value={p.id}>{p.label}</Option>)}
                </Select>
              </F>
            </Col>
            <Col {...COL4}>
              <F label="Subscription Type" name="subscriptionType" req rules={[{ required: true, message: "Required" }]}>
                <Select style={SELECT_STYLE} placeholder="Select type" allowClear onChange={handleSubscriptionTypeChange}>
                  <Option value="TRIAL">Trial (7 days)</Option>
                  <Option value="MONTHLY">Monthly (30 days)</Option>
                  <Option value="YEARLY">Yearly (365 days)</Option>
                </Select>
              </F>
            </Col>
            <Col {...COL4}>
              <Form.Item colon={false} style={ITEM_MB} label={<Lbl text="Start Date" />}>
                <Input value={todayStr} readOnly style={INPUT_READONLY} suffix={<CalendarOutlined style={{ color: "#9ca3af" }} />} />
              </Form.Item>
            </Col>
            <Col {...COL4}>
              <F label="Expiry Date" name="endDate" req rules={[{ required: true, message: "Select subscription type first" }]}>
                <DatePicker
                  style={{ ...INPUT_STYLE, width: "100%" }}
                  format="DD-MM-YYYY"
                  placeholder="Auto-calculated"
                  disabledDate={(d) => d && d.isBefore(TODAY, "day")}
                />
              </F>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col {...COL3}>
              <F label="Industry ID" name="industryId" req rules={[{ required: true, message: "Required" }]}>
                <Input placeholder="Enter industry ID" style={INPUT_STYLE} type="number" min={1} />
              </F>
            </Col>
            <Col {...COL3}>
              <F label="Payment Status" name="paymentStatus" req rules={[{ required: true, message: "Required" }]}>
                <Select style={SELECT_STYLE} placeholder="Select status">
                  <Option value="PENDING">Pending</Option>
                  <Option value="PAID">Paid</Option>
                  <Option value="FAILED">Failed</Option>
                </Select>
              </F>
            </Col>
            <Col {...COL3}>
              <F label="Amount Paid (₹)" name="amountPaid">
                <Input placeholder="0.00" style={INPUT_STYLE} type="number" min={0} step="0.01" />
              </F>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col {...COL3}>
              <F label="Created By (User ID)" name="createdBy">
                <Input placeholder="User ID (0 if unknown)" style={INPUT_STYLE} type="number" min={0} />
              </F>
            </Col>
          </Row>

          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <Switch checked={isActive} onChange={setIsActive} />
            <span style={{ fontSize: 13, fontFamily: FONT_FAMILY, fontWeight: 500, color: isActive ? "#283593" : "#6b7280" }}>
              {isActive ? "Subscription is Active" : "Subscription is Inactive"}
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 16, marginTop: 8, borderTop: "1px solid #f0f0f0" }}>
            <Button onClick={handleCancel} size="middle" style={{
              minWidth: 90, height: 36, borderRadius: 6, fontWeight: 500, fontSize: 13,
              border: "1px solid #d1d5db", color: "#374151",
              background: "#fff", boxShadow: "none", fontFamily: FONT_FAMILY,
            }}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" loading={loading} size="middle" style={{
              minWidth: 140, height: 36, borderRadius: 6, fontWeight: 600, fontSize: 13,
              background: BRAND, borderColor: BRAND,
              boxShadow: "0 2px 6px rgba(26,35,126,0.3)", fontFamily: FONT_FAMILY,
            }}>
              Add Subscription
            </Button>
          </div>
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default IndustrySubscription;