import React, { useState, useMemo, useEffect } from "react";
import {
  Tag, message, Modal, Form, Input, Button, Row, Col,
  Space, Divider, ConfigProvider,
} from "antd";
import {
  EyeOutlined,
  UserAddOutlined,
  UserOutlined,
  MailOutlined,
  PhoneOutlined,
  LockOutlined,
  EyeInvisibleOutlined,
  EyeTwoTone,
} from "@ant-design/icons";
import AdminMain from "../AdminLayout/AdminMain";
import instance from "../../../Axios";

/* ─── Design tokens (matches SubscriptionPlan) ───────────────────── */
const BRAND       = "#1a237e";
const FONT_FAMILY = '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const ITEM_MB     = { marginBottom: 18 };

const INPUT_STYLE = {
  height: 38, borderRadius: 6, border: "1px solid #e5e7eb",
  boxShadow: "none", fontSize: 13, fontFamily: FONT_FAMILY,
  background: "#fff", color: "#111827",
};

const COL2 = { xs: 24, sm: 12 };

const MODAL_STYLES = {
  header:  { padding: "20px 24px 12px", borderBottom: "none", margin: 0, background: "#fff" },
  body:    { padding: "4px 24px 24px", overflowY: "visible", overflowX: "hidden", background: "#fff" },
  content: { padding: 0, borderRadius: 10, boxShadow: "0 4px 24px rgba(0,0,0,0.12)", border: "none", background: "#fff" },
  mask:    { backgroundColor: "rgba(0,0,0,0.45)" },
  wrapper: { padding: 0, overflowY: "auto" },
};

/* ─── Sub-components ─────────────────────────────────────────────── */
const SectionLabel = ({ text }) => (
  <div style={{
    fontSize: 11, fontWeight: 600, color: "#9ca3af",
    textTransform: "uppercase", letterSpacing: "0.06em",
    marginBottom: 10, marginTop: 4, fontFamily: FONT_FAMILY,
  }}>{text}</div>
);

const InfoRow = ({ label, value, icon }) => (
  <div style={{ marginBottom: 12, display: "flex", alignItems: "flex-start", gap: 8 }}>
    {icon && <span style={{ color: "#9ca3af", marginTop: 1 }}>{icon}</span>}
    <div>
      <span style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}>{label}: </span>
      <span style={{ color: "#374151", fontFamily: FONT_FAMILY }}>{value ?? "—"}</span>
    </div>
  </div>
);

const Lbl = ({ text, req }) => (
  <span style={{ fontSize: 14, color: "#111827", fontFamily: FONT_FAMILY, fontWeight: 400 }}>
    {req && <span style={{ color: "#e53935", marginRight: 2 }}>*</span>}
    {text}
  </span>
);

const F = ({ label, name, req, rules = [], children, dependencies }) => (
  <Form.Item
    name={name}
    rules={rules}
    colon={false}
    style={ITEM_MB}
    label={<Lbl text={label} req={req} />}
    dependencies={dependencies}
  >
    {children}
  </Form.Item>
);

/* ─── ConfigProvider tokens ──────────────────────────────────────── */
const antdToken = {
  token: {
    fontFamily: FONT_FAMILY, borderRadius: 6, colorBorder: "#e5e7eb",
    controlHeight: 38, fontSize: 13,
    colorPrimaryHover: BRAND, colorPrimary: BRAND,
    boxShadow: "none", boxShadowSecondary: "none",
  },
  components: {
    Input:  { activeShadow: "none", hoverBorderColor: "#9ca3af", activeBorderColor: BRAND, paddingBlock: 0 },
    Select: { optionSelectedBg: "#e8eaf6", activeShadow: "none" },
    Modal: {
      contentBg: "#fff", headerBg: "#fff", footerBg: "#fff",
      boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
      borderRadiusLG: 10, paddingMD: 0, paddingContentHorizontalLG: 0,
    },
  },
};

/* ─── Component ──────────────────────────────────────────────────── */
const CreateAdmin = () => {
  const [searchText, setSearchText] = useState("");
  const [data,       setData]       = useState([]);
  const [loading,    setLoading]    = useState(false);

  // Add modal
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form]                              = Form.useForm();

  // View modal
  const [viewRecord, setViewRecord] = useState(null);

  /* ── Fetch ── */
  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const res = await instance.get("/AdminCreate/GetAll");
      const raw = res.data;
      setData(
        Array.isArray(raw)       ? raw :
        Array.isArray(raw?.data) ? raw.data : []
      );
    } catch (err) {
      console.error("Fetch Admins Error:", err);
      message.error("Failed to fetch admin list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAdmins(); }, []);

  /* ── Table Columns ── */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 70,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Username",
      dataIndex: "username",
      key: "username",
      render: (val) => (
        <span style={{ fontWeight: 600, color: BRAND, fontFamily: FONT_FAMILY }}>{val}</span>
      ),
    },
    {
      title: "Full Name",
      dataIndex: "fullName",
      key: "fullName",
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Phone Number",
      dataIndex: "phoneNumber",
      key: "phoneNumber",
    },
    {
      title: "Created At",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (val) =>
        val ? new Date(val).toLocaleDateString("en-IN", {
          day: "2-digit", month: "short", year: "numeric",
        }) : "—",
    },
    {
      title: "Actions",
      key: "action",
      align: "center",
      width: 80,
      render: (_, record) => (
        <Button
          type="primary"
          icon={<EyeOutlined />}
          className="btn-view"
          title="View"
          onClick={(e) => { e.stopPropagation(); setViewRecord(record); }}
        />
      ),
    },
  ];

  /* ── Search Filter ── */
  const filteredData = useMemo(() =>
    data.filter((item) =>
      item.username?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.fullName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.email?.toLowerCase().includes(searchText.toLowerCase())
    ), [searchText, data]);

  /* ── Add Modal helpers ── */
  const resetModal     = () => form.resetFields();
  const handleAddClick = () => { setIsModalVisible(true); resetModal(); };
  const handleCancel   = () => { setIsModalVisible(false); resetModal(); };

  /* ── Add Submit ── */
  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const payload = {
        username:    values.username,
        password:    values.password,
        fullName:    values.fullName,
        email:       values.email,
        phoneNumber: values.phoneNumber,
        createdAt:   new Date().toISOString(),
      };
      await instance.post("/AdminCreate/Create", payload);
      message.success("Admin created successfully");
      setIsModalVisible(false);
      resetModal();
      fetchAdmins();
    } catch (err) {
      console.error("Create Admin Error:", err);
      message.error(err.response?.data?.message || "Failed to create admin");
    } finally {
      setLoading(false);
    }
  };

  /* ── Render ── */
  return (
    <ConfigProvider theme={antdToken}>
      <AdminMain
        title="Create Admin"
        icon={<UserAddOutlined />}
        addButtonTitle="Admin"
        columns={columns}
        dataSource={filteredData}
        loading={loading}
        onAddClick={handleAddClick}
        searchValue={searchText}
        onSearchChange={setSearchText}
        pagination={{ pageSize: 10 }}
      />

      {/* ══ VIEW MODAL ══════════════════════════════════════════════ */}
      <Modal
        title={
          <Space>
            <UserOutlined style={{ color: BRAND }} />
            <span style={{ fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: 600, color: "#111827" }}>
              Admin Details
            </span>
          </Space>
        }
        open={!!viewRecord}
        onCancel={() => setViewRecord(null)}
        width={480}
        destroyOnClose
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button onClick={() => setViewRecord(null)}>Close</Button>
          </div>
        }
        styles={{
          ...MODAL_STYLES,
          body: { ...MODAL_STYLES.body, maxHeight: "60vh", overflowY: "auto" },
          footer: { padding: "8px 20px 10px", margin: 0, borderTop: "1px solid #f0f0f0" },
        }}
        style={{ top: 40 }}
      >
        {viewRecord && (
          <div style={{ padding: "8px 4px" }}>
            {/* Avatar header */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10,
                background: "#e8eaf6", display: "flex", alignItems: "center", justifyContent: "center",
                border: "1px solid #c5cae9", flexShrink: 0,
              }}>
                <UserOutlined style={{ fontSize: 20, color: BRAND }} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: "#111827", fontFamily: FONT_FAMILY }}>
                  {viewRecord.fullName}
                </div>
                <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: FONT_FAMILY }}>
                  Admin ID: {viewRecord.adminId}
                </div>
              </div>
            </div>

            <Divider style={{ margin: "0 0 14px" }} />

            <SectionLabel text="Account Info" />
            <InfoRow label="Username"     value={viewRecord.username}    icon={<UserOutlined />} />
            <InfoRow label="Full Name"    value={viewRecord.fullName}    icon={<UserOutlined />} />
            <InfoRow label="Email"        value={viewRecord.email}       icon={<MailOutlined />} />
            <InfoRow label="Phone Number" value={viewRecord.phoneNumber} icon={<PhoneOutlined />} />

            <Divider style={{ margin: "12px 0" }} />
            <SectionLabel text="Timestamps" />
            <InfoRow
              label="Created At"
              value={
                viewRecord.createdAt
                  ? new Date(viewRecord.createdAt).toLocaleString("en-IN", {
                      day: "2-digit", month: "short", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })
                  : "—"
              }
            />
          </div>
        )}
      </Modal>

      {/* ══ ADD ADMIN MODAL ═════════════════════════════════════════ */}
      <Modal
        open={isModalVisible}
        onCancel={handleCancel}
        footer={null}
        width={620}
        destroyOnClose
        centered
        maskClosable={false}
        title={
          <Space>
            {/* <UserAddOutlined style={{ color: BRAND, fontSize: 16 }} /> */}
            <span style={{ fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: 600, color: "#111827" }}>
              Add New Admin
            </span>
          </Space>
        }
        styles={{
          ...MODAL_STYLES,
          body: { ...MODAL_STYLES.body, maxHeight: "75vh", overflowY: "auto" },
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
          style={{ marginTop: 8 }}
        >
          <Row gutter={[16, 0]}>
            <Col {...COL2}>
              <F label="Username" name="username" req rules={[{ required: true, message: "Username is required" }]}>
                <Input
                  prefix={<UserOutlined style={{ color: "#bfbfbf" }} />}
                  placeholder="Enter username"
                  style={INPUT_STYLE}
                />
              </F>
            </Col>
            <Col {...COL2}>
              <F label="Full Name" name="fullName" req rules={[{ required: true, message: "Full name is required" }]}>
                <Input
                  prefix={<UserOutlined style={{ color: "#bfbfbf" }} />}
                  placeholder="Enter full name"
                  style={INPUT_STYLE}
                />
              </F>
            </Col>
            <Col {...COL2}>
              <F label="Email" name="email" req rules={[
                { required: true, message: "Email is required" },
                { type: "email", message: "Enter a valid email" },
              ]}>
                <Input
                  prefix={<MailOutlined style={{ color: "#bfbfbf" }} />}
                  placeholder="Enter email address"
                  style={INPUT_STYLE}
                />
              </F>
            </Col>
            <Col {...COL2}>
              <F label="Phone Number" name="phoneNumber" req rules={[
                { required: true, message: "Phone number is required" },
                { pattern: /^[0-9]{10}$/, message: "Enter a valid 10-digit phone number" },
              ]}>
                <Input
                  prefix={<PhoneOutlined style={{ color: "#bfbfbf" }} />}
                  placeholder="Enter phone number"
                  maxLength={10}
                  style={INPUT_STYLE}
                />
              </F>
            </Col>
            <Col {...COL2}>
              <F label="Password" name="password" req rules={[
                { required: true, message: "Password is required" },
                { min: 6, message: "Password must be at least 6 characters" },
              ]}>
                <Input.Password
                  prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
                  placeholder="Enter password"
                  style={INPUT_STYLE}
                  iconRender={(v) => v ? <EyeTwoTone /> : <EyeInvisibleOutlined />}
                />
              </F>
            </Col>
            <Col {...COL2}>
              <F
                label="Confirm Password"
                name="confirmPassword"
                req
                dependencies={["password"]}
                rules={[
                  { required: true, message: "Please confirm your password" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("password") === value)
                        return Promise.resolve();
                      return Promise.reject(new Error("Passwords do not match"));
                    },
                  }),
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
                  placeholder="Confirm password"
                  style={INPUT_STYLE}
                  iconRender={(v) => v ? <EyeTwoTone /> : <EyeInvisibleOutlined />}
                />
              </F>
            </Col>
          </Row>

          {/* Footer buttons */}
          <div style={{
            display: "flex", justifyContent: "flex-end", gap: 10,
            paddingTop: 16, marginTop: 8, borderTop: "1px solid #f0f0f0",
          }}>
            <Button
              onClick={handleCancel}
              size="middle"
              style={{
                minWidth: 90, height: 36, borderRadius: 6, fontWeight: 500,
                fontSize: 13, border: "1px solid #d1d5db", color: "#374151",
                background: "#fff", boxShadow: "none", fontFamily: FONT_FAMILY,
              }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="middle"
              style={{
                minWidth: 140, height: 36, borderRadius: 6, fontWeight: 600,
                fontSize: 13, background: BRAND, borderColor: BRAND,
                boxShadow: "0 2px 6px rgba(26,35,126,0.3)", fontFamily: FONT_FAMILY,
              }}
            >
              Create Admin
            </Button>
          </div>
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default CreateAdmin;