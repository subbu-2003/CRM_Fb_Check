import React, { useState, useEffect } from "react";
import {
  Card,
  Button,
  Typography,
  Input,
  Form,
  Modal,
  Space,
  Row,
  Col,
  message,
  Steps,
} from "antd";
import {
  LockOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  MailOutlined,
  PhoneOutlined,
  EyeInvisibleOutlined,
  EyeTwoTone,
} from "@ant-design/icons";
import instance from "../../../Axios";


const { Title, Text } = Typography;


const AdminProfilePage = () => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── OTP flow state (3-step: send → verify → reset) ──
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpStep, setOtpStep] = useState(0); // 0=send, 1=verify, 2=reset
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpEmail, setOtpEmail] = useState(""); // returned from send step
  const [verifiedOtp, setVerifiedOtp] = useState(""); // carry OTP into reset step
  const [sendOtpForm] = Form.useForm();
  const [verifyOtpForm] = Form.useForm();
  const [resetPasswordForm] = Form.useForm();

  // ── Change password modal ──
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordForm] = Form.useForm();

  useEffect(() => {
    fetchAdminProfile();
  }, []);

  // AFTER
const fetchAdminProfile = async () => {
  try {
    setLoading(true);
    const adminId = localStorage.getItem("adminId") ?? 1;
    const res = await instance.get(`/AdminCreate/GetById/${adminId}`);
    if (res.data?.success && res.data.data) {
      setAdmin(res.data.data);  // data is now an object, not an array
    }
  } catch {
    message.error("Failed to load profile");
  } finally {
    setLoading(false);
  }
};

  // ── Helpers ──
  const closeOtpModal = () => {
    if (otpLoading) return;
    setOtpModalOpen(false);
    setOtpStep(0);
    setOtpEmail("");
    setVerifiedOtp("");
    sendOtpForm.resetFields();
    verifyOtpForm.resetFields();
    resetPasswordForm.resetFields();
  };


  // ── Step 0: Send OTP ──
  const handleSendOtp = async (values) => {
    setOtpLoading(true);
    try {
      const res = await instance.post(`/AdminLogin/forgot-password/send-otp`, {
        username: values.username,
      });
      if (res.data?.success) {
        // Fetch email for the entered username from loaded admin profile
        // (backend returns success; email is already in admin state or we use admin.email)
        setOtpEmail(admin?.email || "");
        message.success("OTP sent to your registered email");
        setOtpStep(1);
      } else {
        message.error(res.data?.message || "Failed to send OTP");
      }
    } catch (err) {
      message.error(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Step 1: Verify OTP ──
  const handleVerifyOtp = async (values) => {
    setOtpLoading(true);
    try {
      const res = await instance.post(
    `/AdminLogin/forgot-password/verify-otp`,
    { email: otpEmail, otp: values.otp }
)
      if (res.data?.success) {
        setVerifiedOtp(values.otp);
        message.success("OTP verified successfully");
        setOtpStep(2);
      } else {
        message.error(res.data?.message || "Invalid OTP");
      }
    } catch (err) {
      message.error(err.response?.data?.message || "OTP verification failed");
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Resend OTP (back to step 0 values, re-submit) ──
  const handleResendOtp = async () => {
    const username = sendOtpForm.getFieldValue("username");
    if (!username) {
      setOtpStep(0);
      return;
    }
    setOtpLoading(true);
    try {
      await instance.post(
    `/AdminLogin/forgot-password/send-otp`,
    { username }
)
      message.success("OTP resent");
      verifyOtpForm.resetFields();
    } catch {
      message.error("Failed to resend OTP");
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Step 2: Reset Password ──
  const handleResetPassword = async (values) => {
    setOtpLoading(true);
    try {
      const res = await instance.post(
    `/AdminLogin/forgot-password/reset-password`,
        {
          username: sendOtpForm.getFieldValue("username"),
          email: otpEmail,
          otp: verifiedOtp,
          newPassword: values.newPassword,
        },
      );
      if (res.data?.success) {
        message.success("Password reset successfully");
        closeOtpModal();
      } else {
        message.error(res.data?.message || "Reset failed");
      }
    } catch (err) {
      message.error(err.response?.data?.message || "Password reset failed");
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Change Password ──
  const handleChangePassword = async (values) => {
    setPasswordLoading(true);
    try {
      const res = await instance.post(
    `/AdminLogin/change-password`,
        {
          username: admin?.username,
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
          confirmPassword: values.confirmPassword,
        },
      );
      if (res.data?.success) {
        message.success("Password changed successfully");
        setPasswordModalOpen(false);
        passwordForm.resetFields();
      } else {
        message.error(res.data?.message || "Change failed");
      }
    } catch (err) {
      message.error(err.response?.data?.message || "Password change failed");
    } finally {
      setPasswordLoading(false);
    }
  };

  // ── OTP modal step content ──
  const otpStepContent = () => {
    if (otpStep === 0)
      return (
        <>
          <Text type="secondary">
            Enter your username to receive an OTP on your registered email.
          </Text>
          <Form
            form={sendOtpForm}
            layout="vertical"
            onFinish={handleSendOtp}
            style={{ marginTop: 20 }}
          >
            <Form.Item
              name="username"
              label="Username"
              rules={[
                { required: true, message: "Please enter your username" },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: "#bfbfbf" }} />}
                placeholder="Enter your username"
              />
            </Form.Item>
            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
            >
              <Button disabled={otpLoading} onClick={closeOtpModal}>
                Cancel
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={otpLoading}
                style={{ background: "#1d1b46" }}
              >
                Send OTP
              </Button>
            </div>
          </Form>
        </>
      );

    if (otpStep === 1)
      return (
        <>
          <Text type="secondary">
            An OTP was sent to{" "}
            <Text strong>{otpEmail || "your registered email"}</Text>. Enter it
            below.
          </Text>
          <Form
            form={verifyOtpForm}
            layout="vertical"
            onFinish={handleVerifyOtp}
            style={{ marginTop: 20 }}
          >
            <Form.Item
              name="otp"
              label="OTP Code"
              rules={[
                { required: true, message: "Please enter the OTP" },
                { len: 6, message: "OTP must be 6 digits" },
              ]}
            >
              <Input
                prefix={
                  <SafetyCertificateOutlined style={{ color: "#bfbfbf" }} />
                }
                placeholder="Enter 6-digit OTP"
                maxLength={6}
              />
            </Form.Item>
            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
            >
              <Button disabled={otpLoading} onClick={closeOtpModal}>
                Cancel
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={otpLoading}
                style={{ background: "#1d1b46" }}
              >
                Verify OTP
              </Button>
            </div>
            <div style={{ textAlign: "center", marginTop: 16 }}>
              <Button
                type="link"
                disabled={otpLoading}
                onClick={handleResendOtp}
              >
                Resend OTP
              </Button>
            </div>
          </Form>
        </>
      );

    if (otpStep === 2)
      return (
        <>
          <Text type="secondary">
            OTP verified. Choose a new strong password.
          </Text>
          <Form
            form={resetPasswordForm}
            layout="vertical"
            onFinish={handleResetPassword}
            style={{ marginTop: 20 }}
          >
            <Form.Item
              name="newPassword"
              label="New Password"
              rules={[
                { required: true, message: "Please enter a new password" },
                { min: 6, message: "Password must be at least 6 characters" },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
                placeholder="Enter new password"
                iconRender={(v) =>
                  v ? <EyeTwoTone /> : <EyeInvisibleOutlined />
                }
              />
            </Form.Item>
            <Form.Item
              name="confirmPassword"
              label="Confirm Password"
              dependencies={["newPassword"]}
              rules={[
                { required: true, message: "Please confirm your password" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("newPassword") === value)
                      return Promise.resolve();
                    return Promise.reject(new Error("Passwords do not match"));
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
                placeholder="Confirm new password"
                iconRender={(v) =>
                  v ? <EyeTwoTone /> : <EyeInvisibleOutlined />
                }
              />
            </Form.Item>
            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
            >
              <Button disabled={otpLoading} onClick={closeOtpModal}>
                Cancel
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={otpLoading}
                style={{ background: "#1d1b46" }}
              >
                Reset Password
              </Button>
            </div>
          </Form>
        </>
      );
  };

  const otpStepTitles = ["Send OTP", "Verify OTP", "Reset Password"];

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        padding: "32px 24px",
        minHeight: "calc(100vh - 56px)",
        background: "#f5f5f5",
      }}
    >
      <Card
        loading={loading}
        style={{
          width: "100%",
          maxWidth: 900,
          borderRadius: 12,
          boxShadow: "0 6px 24px rgba(0,0,0,0.06)",
        }}
        styles={{ body: { padding: "28px 32px" } }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 24,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <Title level={3} style={{ margin: 0, color: "#262626" }}>
            View Profile
          </Title>
          <Space>
            <Button
              type="primary"
              icon={<SafetyCertificateOutlined />}
              style={{ background: "#1d1b46" }}
              onClick={() => setOtpModalOpen(true)}
            >
              Forgot Password
            </Button>
            <Button
              type="primary"
              icon={<LockOutlined />}
              style={{ background: "#1d1b46" }}
              onClick={() => setPasswordModalOpen(true)}
            >
              Change Password
            </Button>
          </Space>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 20,
          }}
        >
          <UserOutlined style={{ color: "#1677ff" }} />
          <Text strong style={{ fontSize: 15, color: "#262626" }}>
            Admin Information
          </Text>
        </div>

        <Row gutter={[24, 20]}>
          <Col xs={24} md={8}>
            <Text type="secondary">Username</Text>
            <Input
              disabled
              prefix={<UserOutlined style={{ color: "#bfbfbf" }} />}
              value={admin?.username}
              placeholder="—"
              style={{ marginTop: 6 }}
            />
          </Col>
          <Col xs={24} md={8}>
            <Text type="secondary">Full Name</Text>
            <Input
              disabled
              prefix={<UserOutlined style={{ color: "#bfbfbf" }} />}
              value={admin?.fullName}
              placeholder="—"
              style={{ marginTop: 6 }}
            />
          </Col>
          <Col xs={24} md={8}>
            <Text type="secondary">Email</Text>
            <Input
              disabled
              prefix={<MailOutlined style={{ color: "#bfbfbf" }} />}
              value={admin?.email}
              placeholder="—"
              style={{ marginTop: 6 }}
            />
          </Col>
          <Col xs={24} md={8}>
            <Text type="secondary">Phone Number</Text>
            <Input
              disabled
              prefix={<PhoneOutlined style={{ color: "#bfbfbf" }} />}
              value={admin?.phoneNumber}
              placeholder="—"
              style={{ marginTop: 6 }}
            />
          </Col>
        </Row>
      </Card>

      {/* ── Forgot Password / OTP Modal (3 steps) ── */}
      <Modal
        title={
          <Space>
            <SafetyCertificateOutlined style={{ color: "#1677ff" }} />
            <span>{otpStepTitles[otpStep]}</span>
          </Space>
        }
        open={otpModalOpen}
        onCancel={closeOtpModal}
        closable={!otpLoading}
        footer={null}
        width={460}
        centered
        destroyOnClose={false}
      >
        {/* Step indicator */}
        <Steps
          size="small"
          current={otpStep}
          style={{ marginBottom: 24 }}
          items={[
            { title: "Send OTP" },
            { title: "Verify" },
            { title: "Reset" },
          ]}
        />
        {otpStepContent()}
      </Modal>

      {/* ── Change Password Modal ── */}
      <Modal
        title={
          <Space>
            <LockOutlined style={{ color: "#1677ff" }} />
            <span>Change Password</span>
          </Space>
        }
        open={passwordModalOpen}
        onCancel={() =>
          !passwordLoading &&
          (setPasswordModalOpen(false), passwordForm.resetFields())
        }
        closable={!passwordLoading}
        footer={null}
        width={420}
        centered
      >
        <Text type="secondary">
          Enter your current password and choose a strong new password.
        </Text>
        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={handleChangePassword}
          style={{ marginTop: 20 }}
        >
          <Form.Item
            name="currentPassword"
            label="Current Password"
            rules={[
              { required: true, message: "Please enter your current password" },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="Enter current password"
              iconRender={(v) =>
                v ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="New Password"
            rules={[
              { required: true, message: "Please enter a new password" },
              { min: 6, message: "Password must be at least 6 characters" },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="Enter new password"
              iconRender={(v) =>
                v ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Confirm Password"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Please confirm your new password" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value)
                    return Promise.resolve();
                  return Promise.reject(new Error("Passwords do not match"));
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="Confirm new password"
              iconRender={(v) =>
                v ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </Form.Item>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button
              disabled={passwordLoading}
              onClick={() => {
                setPasswordModalOpen(false);
                passwordForm.resetFields();
              }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={passwordLoading}
              style={{ background: "#1d1b46" }}
            >
              Save Password
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default AdminProfilePage;
