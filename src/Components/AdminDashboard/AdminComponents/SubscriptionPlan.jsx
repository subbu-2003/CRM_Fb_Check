import React, { useState, useMemo, useEffect } from "react";
import {
  Tag, message, Modal, Form, Input, Button, Row, Col,
  Select, Switch, InputNumber, Checkbox, Divider, Space,
} from "antd";
import { StarOutlined, EyeOutlined, EditOutlined } from "@ant-design/icons";
import AdminMain from "../AdminLayout/AdminMain";
import instance from "../../../Axios";
import { ConfigProvider } from "antd";

const { Option } = Select;

/* ─── Design tokens ─────────────────────────────────────────────────── */
const BRAND       = "#1a237e";
const FONT_FAMILY = '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const ITEM_MB     = { marginBottom: 18 };

const INPUT_STYLE = {
  height: 38, borderRadius: 6, border: "1px solid #e5e7eb",
  boxShadow: "none", fontSize: 13, fontFamily: FONT_FAMILY,
  background: "#fff", color: "#111827",
};

const COL3 = { xs: 24, sm: 12, md: 8 };
const COL4 = { xs: 24, sm: 12, md: 6 };

const MODAL_STYLES = {
  header:  { padding: "20px 24px 12px", borderBottom: "none", margin: 0, background: "#fff" },
  body:    { padding: "4px 24px 24px", overflowY: "visible", overflowX: "hidden", background: "#fff" },
  content: { padding: 0, borderRadius: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.12)", border: "none", background: "#fff" },
  mask:    { backgroundColor: "rgba(0,0,0,0.45)" },
  wrapper: { padding: 0, overflowY: "auto" },
};

/* ─── Sub-components ─────────────────────────────────────────────────── */
const SectionLabel = ({ text }) => (
  <div style={{
    fontSize: 11, fontWeight: 600, color: "#9ca3af",
    textTransform: "uppercase", letterSpacing: "0.06em",
    marginBottom: 10, marginTop: 4, fontFamily: FONT_FAMILY,
  }}>{text}</div>
);

const InfoRow = ({ label, value }) => (
  <div style={{ marginBottom: 12 }}>
    <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>{label}: </span>
    <span style={{ color: "#374151", fontFamily: FONT_FAMILY }}>{value ?? "—"}</span>
  </div>
);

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

/* ─── Show More Toggle ─────────────────────────────────────────────── */
const ShowMoreToggle = ({ expanded, onToggle }) => (
  <div
    onClick={onToggle}
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 7,
      cursor: "pointer",
      userSelect: "none",
      marginBottom: expanded ? 14 : 4,
      padding: "4px 10px 4px 6px",
      borderRadius: 20,
      border: `1px solid ${expanded ? BRAND : "#d1d5db"}`,
      background: expanded ? "#e8eaf6" : "#f9fafb",
      transition: "all 0.2s",
    }}
  >
    <div style={{
      width: 15, height: 15, borderRadius: 3,
      border: `1.5px solid ${expanded ? BRAND : "#9ca3af"}`,
      background: expanded ? BRAND : "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexShrink: 0, transition: "all 0.2s",
    }}>
      {expanded && (
        <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
          <path d="M1.5 4.5L3.5 6.5L7.5 2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
    <span style={{
      fontSize: 12, fontFamily: FONT_FAMILY, fontWeight: 600,
      color: expanded ? BRAND : "#6b7280", letterSpacing: 0.2, transition: "color 0.2s",
    }}>
      {expanded ? "Show Less" : "Show More"}
    </span>
    <svg
      width="10" height="10" viewBox="0 0 10 10" fill="none"
      style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.25s", marginLeft: 1 }}
    >
      <path d="M2 3.5L5 6.5L8 3.5" stroke={expanded ? BRAND : "#9ca3af"} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

/* ─── ConfigProvider tokens ───────────────────────────────────────────── */
const antdToken = {
  token: {
    fontFamily: FONT_FAMILY, borderRadius: 6, colorBorder: "#e5e7eb",
    controlHeight: 38, fontSize: 13,
    colorPrimaryHover: BRAND, colorPrimary: BRAND,
    boxShadow: "none", boxShadowSecondary: "none",
  },
  components: {
    Input:       { activeShadow: "none", hoverBorderColor: "#9ca3af", activeBorderColor: BRAND, paddingBlock: 0 },
    Select:      { optionSelectedBg: "#e8eaf6", activeShadow: "none" },
    InputNumber: { activeShadow: "none", hoverBorderColor: "#9ca3af", activeBorderColor: BRAND },
    Switch:      { colorPrimary: "#283593", colorPrimaryHover: "#283593" },
    Modal: {
      contentBg: "#fff", headerBg: "#fff", footerBg: "#fff",
      boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
      borderRadiusLG: 10, paddingMD: 0, paddingContentHorizontalLG: 0,
    },
  },
};

/* ─── Component ───────────────────────────────────────────────────────── */
const SubscriptionPlan = () => {
  const [searchText,      setSearchText]      = useState("");
  const [data,            setData]            = useState([]);
  const [loading,         setLoading]         = useState(false);

  // Add Plan modal
  const [isModalVisible,  setIsModalVisible]  = useState(false);
  const [form]                                = Form.useForm();
  const [isActive,        setIsActive]        = useState(true);
  const [showLimits,      setShowLimits]      = useState(false);

  // Edit Plan modal
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editRecord,         setEditRecord]         = useState(null);
  const [editForm]                                  = Form.useForm();
  const [editIsActive,       setEditIsActive]       = useState(true);
  const [editShowLimits,     setEditShowLimits]     = useState(false);

  // View Details modal
  const [viewRecord,      setViewRecord]      = useState(null);
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  /* ── Fetch ── */
  const fetchPlans = async () => {
    setLoading(true);
    try {
      const response = await instance.get("/SubscriptionPlan");
      const raw = response.data;
      setData(Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.result) ? raw.result : []);
    } catch (error) {
      console.error("Fetch Plans Error:", error);
      message.error("Failed to fetch subscription plans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPlans(); }, []);

  /* ── Table Columns ── */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 70,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Plan Name",
      dataIndex: "planName",
      key: "planName",
      render: (val) => (
        <span style={{ fontWeight: 600, color: BRAND, fontFamily: FONT_FAMILY }}>{val}</span>
      ),
    },
    {
      title: "Monthly Price",
      dataIndex: "monthlyPrice",
      key: "monthlyPrice",
      render: (val) => `₹ ${val?.toFixed(2) ?? "0.00"}`,
    },
    {
      title: "Yearly Price",
      dataIndex: "yearlyPrice",
      key: "yearlyPrice",
      render: (val) => `₹ ${val?.toFixed(2) ?? "0.00"}`,
    },
    {
      title: "Max Employees",
      dataIndex: "maxEmployee",
      key: "maxEmployee",
    },
    {
      title: "Status",
      dataIndex: "isActive",
      key: "isActive",
      render: (v) => <Tag color={v ? "green" : "red"}>{v ? "Active" : "Inactive"}</Tag>,
    },
    {
      title: "Actions",
      key: "action",
      align: "center",
      width: 110,
      render: (_, record) => (
        <Space size={6}>
          <Button
            type="primary"
            icon={<EyeOutlined />}
            className="btn-view"
            title="View"
            onClick={(e) => {
              e.stopPropagation();
              setShowMoreDetails(false);
              setViewRecord(record);
            }}
          />
          <Button
            type="primary"
            icon={<EditOutlined />}
            title="Edit"
            className="btn-edit"
            onClick={(e) => {
              e.stopPropagation();
              handleEditClick(record);
            }}
          />
        </Space>
      ),
    },
  ];

  /* ── Search Filter ── */
  const filteredData = useMemo(() =>
    data.filter((item) =>
      item.planName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchText.toLowerCase())
    ), [searchText, data]);

  /* ── Add Plan Modal helpers ── */
  const resetModal   = () => { form.resetFields(); setIsActive(true); setShowLimits(false); };
  const handleAddClick = () => { setIsModalVisible(true); resetModal(); };
  const handleCancel   = () => { setIsModalVisible(false); resetModal(); };

  const handleViewClose = () => { setViewRecord(null); setShowMoreDetails(false); };

  /* ── Edit Modal helpers ── */
  const handleEditClick = (record) => {
    setEditRecord(record);
    setEditIsActive(record.isActive ?? true);
    setEditShowLimits(
      (record.perEmployeeAmount > 0) ||
      (record.perProjectAmount > 0) ||
      (record.perStorageGBAmount > 0)
    );
    editForm.setFieldsValue({
      planName:           record.planName,
      description:        record.description,
      monthlyPrice:       record.monthlyPrice,
      monthlyOffer:       record.monthlyOffer,
      yearlyPrice:        record.yearlyPrice,
      yearlyOffer:        record.yearlyOffer,
      maxEmployee:        record.maxEmployee,
      maxProjects:        record.maxProjects,
      maxStorageGB:       record.maxStorageGB,
      perEmployeeAmount:  record.perEmployeeAmount,
      perProjectAmount:   record.perProjectAmount,
      perStorageGBAmount: record.perStorageGBAmount,
    });
    setIsEditModalVisible(true);
  };

  const handleEditCancel = () => {
    setIsEditModalVisible(false);
    setEditRecord(null);
    editForm.resetFields();
    setEditIsActive(true);
    setEditShowLimits(false);
  };

  /* ── Add Submit ── */
  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const payload = {
        planId:             0,
        planName:           values.planName,
        description:        values.description        ?? "",
        monthlyPrice:       values.monthlyPrice        ?? 0,
        monthlyOffer:       values.monthlyOffer        ?? 0,
        yearlyPrice:        values.yearlyPrice         ?? 0,
        yearlyOffer:        values.yearlyOffer         ?? 0,
        maxEmployee:        values.maxEmployee         ?? 0,
        perEmployeeAmount:  values.perEmployeeAmount   ?? 0,
        maxProjects:        values.maxProjects         ?? 0,
        perProjectAmount:   values.perProjectAmount    ?? 0,
        maxStorageGB:       values.maxStorageGB        ?? 0,
        perStorageGBAmount: values.perStorageGBAmount  ?? 0,
        isActive,
        createdBy:          values.createdBy           ?? 0,
      };
      await instance.post("/SubscriptionPlan", payload);
      message.success("Subscription plan added successfully");
      setIsModalVisible(false);
      resetModal();
      fetchPlans();
    } catch (error) {
      console.error("Add Plan Error:", error);
      message.error("Failed to add subscription plan");
    } finally {
      setLoading(false);
    }
  };

  /* ── Edit Submit ── */
  const handleEditSubmit = async (values) => {
    setLoading(true);
    try {
      const payload = {
        planId:             editRecord.planId,
        planName:           values.planName,
        description:        values.description        ?? "",
        monthlyPrice:       values.monthlyPrice        ?? 0,
        monthlyOffer:       values.monthlyOffer        ?? 0,
        yearlyPrice:        values.yearlyPrice         ?? 0,
        yearlyOffer:        values.yearlyOffer         ?? 0,
        maxEmployee:        values.maxEmployee         ?? 0,
        perEmployeeAmount:  values.perEmployeeAmount   ?? 0,
        maxProjects:        values.maxProjects         ?? 0,
        perProjectAmount:   values.perProjectAmount    ?? 0,
        maxStorageGB:       values.maxStorageGB        ?? 0,
        perStorageGBAmount: values.perStorageGBAmount  ?? 0,
        isActive:           editIsActive,
        modifiedBy:         editRecord.modifiedBy      ?? 0,
      };
      await instance.put(`/SubscriptionPlan/${editRecord.planId}`, payload);
      message.success("Subscription plan updated successfully");
      handleEditCancel();
      fetchPlans();
    } catch (error) {
      console.error("Edit Plan Error:", error);
      message.error("Failed to update subscription plan");
    } finally {
      setLoading(false);
    }
  };

  const numStyle = { ...INPUT_STYLE, width: "100%", padding: "0 11px" };

  /* ── Shared form fields renderer (used by both Add & Edit) ── */
  const renderPlanFormFields = ({ activeState, setActiveState, showPerUnit, setShowPerUnit, submitLabel, onCancelClick }) => (
    <>
      <Row gutter={[16, 0]}>
        <Col {...COL3}>
          <F label="Plan Name" name="planName" req rules={[{ required: true, message: "Required" }]}>
            <Input placeholder="e.g., Basic, Standard, Pro" style={INPUT_STYLE} />
          </F>
        </Col>
      </Row>

      <Row gutter={[16, 0]}>
        <Col {...COL4}>
          <F label="Monthly Price (₹)" name="monthlyPrice" req rules={[{ required: true, message: "Required" }]}>
            <InputNumber min={0} style={numStyle} placeholder="0.00" />
          </F>
        </Col>
        <Col {...COL4}>
          <F label="Monthly Offer (₹)" name="monthlyOffer">
            <InputNumber min={0} style={numStyle} placeholder="0.00" />
          </F>
        </Col>
        <Col {...COL4}>
          <F label="Yearly Price (₹)" name="yearlyPrice" req rules={[{ required: true, message: "Required" }]}>
            <InputNumber min={0} style={numStyle} placeholder="0.00" />
          </F>
        </Col>
        <Col {...COL4}>
          <F label="Yearly Offer (₹)" name="yearlyOffer">
            <InputNumber min={0} style={numStyle} placeholder="0.00" />
          </F>
        </Col>
      </Row>

      <Row gutter={[16, 0]}>
        <Col {...COL3}>
          <F label="Max Employees" name="maxEmployee" req rules={[{ required: true, message: "Required" }]}>
            <InputNumber min={0} style={numStyle} placeholder="0" />
          </F>
        </Col>
        <Col {...COL3}>
          <F label="Max Projects" name="maxProjects" req rules={[{ required: true, message: "Required" }]}>
            <InputNumber min={0} style={numStyle} placeholder="0" />
          </F>
        </Col>
        <Col {...COL3}>
          <F label="Max Storage (GB)" name="maxStorageGB" req rules={[{ required: true, message: "Required" }]}>
            <InputNumber min={0} style={numStyle} placeholder="0" />
          </F>
        </Col>
        <Col xs={24}>
          <F label="Description" name="description">
            <Input.TextArea
              placeholder="Enter plan description"
              rows={2}
              style={{ ...INPUT_STYLE, height: "auto", padding: "8px 11px" }}
            />
          </F>
        </Col>
      </Row>

      <Row style={{ marginBottom: 14 }}>
        <Col span={24}>
          <Checkbox
            checked={showPerUnit}
            onChange={(e) => setShowPerUnit(e.target.checked)}
            style={{ fontSize: 13, color: "#374151", fontFamily: FONT_FAMILY }}
          >
            Add Per-Unit Pricing
          </Checkbox>
        </Col>
      </Row>

      {showPerUnit && (
        <>
          <SectionLabel text="Per-Unit Pricing" />
          <Row gutter={[16, 0]}>
            <Col {...COL3}>
              <F label="Per Employee Amount (₹)" name="perEmployeeAmount">
                <InputNumber min={0} style={numStyle} placeholder="0.00" />
              </F>
            </Col>
            <Col {...COL3}>
              <F label="Per Project Amount (₹)" name="perProjectAmount">
                <InputNumber min={0} style={numStyle} placeholder="0.00" />
              </F>
            </Col>
            <Col {...COL3}>
              <F label="Per Storage GB Amount (₹)" name="perStorageGBAmount">
                <InputNumber min={0} style={numStyle} placeholder="0.00" />
              </F>
            </Col>
          </Row>
        </>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <Switch checked={activeState} onChange={setActiveState} />
        <span style={{
          fontSize: 13, fontFamily: FONT_FAMILY, fontWeight: 500,
          color: activeState ? "#283593" : "#6b7280",
        }}>
          {activeState ? "Plan is Active" : "Plan is Inactive"}
        </span>
      </div>

      <div style={{
        display: "flex", justifyContent: "flex-end", gap: 10,
        paddingTop: 16, marginTop: 8, borderTop: "1px solid #f0f0f0",
      }}>
        <Button onClick={onCancelClick} size="middle" style={{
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
          {submitLabel}
        </Button>
      </div>
    </>
  );

  /* ── Shared Modal style for Add & Edit ── */
  return (
    <ConfigProvider theme={antdToken}>
      <AdminMain
        title="Subscription Plan"
        icon={<StarOutlined />}
        addButtonTitle="Plan"
        columns={columns}
        dataSource={filteredData}
        loading={loading}
        onAddClick={handleAddClick}
        searchValue={searchText}
        onSearchChange={setSearchText}
        pagination={{ pageSize: 10 }}
      />

      {/* ══ VIEW DETAILS MODAL ══════════════════════════════════════════ */}
      <Modal
        title="Plan Details"
        open={!!viewRecord}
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
          body: {
            ...MODAL_STYLES.body,
            maxHeight: "60vh",
            overflowY: "auto",
          },
          footer: {
            padding: "8px 20px 10px",
            margin: 0,
            borderTop: "1px solid #f0f0f0",
          },
        }}
        style={{ top: 40 }}
      >
        {viewRecord && (
          <div style={{ padding: "8px 4px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 8,
                background: "#e8eaf6", display: "flex", alignItems: "center", justifyContent: "center",
                border: "1px solid #c5cae9", flexShrink: 0,
              }}>
                <StarOutlined style={{ fontSize: 18, color: BRAND }} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: "#111827", fontFamily: FONT_FAMILY }}>
                  {viewRecord.planName}
                </div>
                <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: FONT_FAMILY }}>
                  Plan ID: {viewRecord.planId}
                </div>
              </div>
            </div>
            <Divider style={{ margin: "0 0 14px" }} />

            <InfoRow label="Description" value={viewRecord.description || "No description provided"} />
            <div style={{ marginBottom: 16 }}>
              <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>Status: </span>
              <Tag color={viewRecord.isActive ? "green" : "red"}>
                {viewRecord.isActive ? "Active" : "Inactive"}
              </Tag>
            </div>

            <Divider style={{ margin: "12px 0" }} />
            <SectionLabel text="Pricing" />
            <InfoRow label="Monthly Price" value={`₹ ${viewRecord.monthlyPrice?.toFixed(2) ?? "0.00"}`} />
            <InfoRow label="Monthly Offer" value={`₹ ${viewRecord.monthlyOffer?.toFixed(2) ?? "0.00"}`} />
            <InfoRow label="Yearly Price"  value={`₹ ${viewRecord.yearlyPrice?.toFixed(2) ?? "0.00"}`} />
            <InfoRow label="Yearly Offer"  value={`₹ ${viewRecord.yearlyOffer?.toFixed(2) ?? "0.00"}`} />

            <ShowMoreToggle
              expanded={showMoreDetails}
              onToggle={() => setShowMoreDetails((prev) => !prev)}
            />

            {showMoreDetails && (
              <>
                <Divider style={{ margin: "12px 0" }} />
                <SectionLabel text="Limits" />
                <InfoRow label="Max Employees"    value={viewRecord.maxEmployee} />
                <InfoRow label="Max Projects"     value={viewRecord.maxProjects} />
                <InfoRow label="Max Storage (GB)" value={viewRecord.maxStorageGB} />

                <Divider style={{ margin: "4px 0 14px" }} />
                <SectionLabel text="Per-Unit Pricing" />
                <InfoRow
                  label="Per Employee"
                  value={viewRecord.perEmployeeAmount > 0 ? `₹ ${viewRecord.perEmployeeAmount?.toFixed(2)}` : "Not set"}
                />
                <InfoRow
                  label="Per Project"
                  value={viewRecord.perProjectAmount > 0 ? `₹ ${viewRecord.perProjectAmount?.toFixed(2)}` : "Not set"}
                />
                <InfoRow
                  label="Per Storage GB"
                  value={viewRecord.perStorageGBAmount > 0 ? `₹ ${viewRecord.perStorageGBAmount?.toFixed(2)}` : "Not set"}
                />
              </>
            )}
          </div>
        )}
      </Modal>

      {/* ══ ADD PLAN MODAL ══════════════════════════════════════════════ */}
      <Modal
        open={isModalVisible}
        onCancel={handleCancel}
        footer={null}
        width={900}
        destroyOnClose
        centered
        maskClosable={false}
        title={
          <span style={{ fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: 600, color: "#111827" }}>
            Add New Subscription Plan
          </span>
        }
        styles={{
          ...MODAL_STYLES,
          body: {
            ...MODAL_STYLES.body,
            maxHeight: "75vh",
            overflowY: "auto",
          },
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
          initialValues={{ monthlyOffer: 0, yearlyOffer: 0 }}
        >
          {renderPlanFormFields({
            activeState: isActive,
            setActiveState: setIsActive,
            showPerUnit: showLimits,
            setShowPerUnit: setShowLimits,
            submitLabel: "Add Plan",
            onCancelClick: handleCancel,
          })}
        </Form>
      </Modal>

      {/* ══ EDIT PLAN MODAL ══════════════════════════════════════════════ */}
      <Modal
        open={isEditModalVisible}
        onCancel={handleEditCancel}
        footer={null}
        width={900}
        destroyOnClose
        centered
        maskClosable={false}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <EditOutlined style={{ color: BRAND, fontSize: 16 }} />
            <span style={{ fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: 600, color: "#111827" }}>
              Edit Subscription Plan
              {editRecord && (
                <span style={{ fontWeight: 400, color: "#6b7280", fontSize: 13, marginLeft: 8 }}>
                  — {editRecord.planName}
                </span>
              )}
            </span>
          </div>
        }
        styles={{
          ...MODAL_STYLES,
          body: {
            ...MODAL_STYLES.body,
            maxHeight: "75vh",
            overflowY: "auto",
          },
        }}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEditSubmit}
          requiredMark={false}
        >
          {renderPlanFormFields({
            activeState: editIsActive,
            setActiveState: setEditIsActive,
            showPerUnit: editShowLimits,
            setShowPerUnit: setEditShowLimits,
            submitLabel: "Update Plan",
            onCancelClick: handleEditCancel,
          })}
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default SubscriptionPlan;