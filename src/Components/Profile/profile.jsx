import { useEffect, useState } from "react";
import {
  Form,
  Input,
  Card,
  Spin,
  Row,
  Col,
  Button,
  Modal,
  message,
} from "antd";
import {
  ShopOutlined,
  MailOutlined,
  PhoneOutlined,
  LockOutlined,
  SafetyOutlined,
  EyeInvisibleOutlined,
  EyeTwoTone,
  CheckCircleFilled,
} from "@ant-design/icons";
import instance from "../../Axios";
import { showErrorToast } from "../../utils/toastutils";
import SetPasswordModal from "../../utils/Setpasswordmodal";

const Profile = () => {
  const [form] = Form.useForm();
  const [otpForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);

  // OTP modal state
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  // ── NEW: SetPasswordModal driven by OTP verification ────────────────────────
  const [setPasswordOpen, setSetPasswordOpen] = useState(false);

  // Change Password modal state
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [cpNewPassword, setCpNewPassword] = useState("");
  const [cpConfirmPassword, setCpConfirmPassword] = useState("");

  const industryId = Number(localStorage.getItem("industryId"));
  const employeeId = Number(localStorage.getItem("employeeId"));

  // ── Derived match flag ───────────────────────────────────────────────────────
  const cpPasswordsMatch =
    cpNewPassword.length > 0 &&
    cpConfirmPassword.length > 0 &&
    cpNewPassword === cpConfirmPassword;

  /* ── Fetch profile ── */
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await instance.get(`/Employee/${employeeId}`);
        const data = res.data?.data || res.data;
        setProfileData(data);
        form.setFieldsValue({
          employeeName: localStorage.getItem("employeeName"),
          email: data.email,
          phoneNumber: data.phoneNumber,
          industryName: localStorage.getItem("industryName"),
          roleName: localStorage.getItem("roleName"),
        });
      } catch (err) {
        showErrorToast("Failed to load employee profile");
      } finally {
        setLoading(false);
      }
    };
    if (employeeId) fetchProfile();
  }, [form, employeeId]);

  /* ── Send OTP ── */
  const handleSendOtp = async () => {
    if (!profileData?.email) {
      message.error("No email found on profile.");
      return;
    }
    setSendingOtp(true);
    try {
      await instance.post("/Email/send-otp", {
        email: profileData.email,
        industryId,
        purpose: "forgot password",
      });
      setOtpModalOpen(true);
      message.success("OTP sent to your registered email!");
    } catch (err) {
      message.error(err?.response?.data?.message || "Failed to send OTP.");
    } finally {
      setSendingOtp(false);
    }
  };

  /* ── Verify OTP → open SetPasswordModal ── */
  const handleVerifyOtp = async () => {
    const trimmedOtp = otpValue.trim();
    if (!trimmedOtp) {
      message.warning("Please enter the OTP.");
      return;
    }
    setVerifyingOtp(true);
    try {
      await instance.post("/Email/verify-otp", {
        email: profileData.email,
        otpCode: trimmedOtp,
      });
      setOtpVerified(true);
      // Close OTP modal and open the shared Set Password modal
      setOtpModalOpen(false);
      setSetPasswordOpen(true);
      message.success("OTP verified! Set your new password below.");
    } catch (err) {
      message.error(err?.response?.data?.message || "Invalid or expired OTP.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  /* ── Close OTP Modal ── */
  const handleCloseOtpModal = () => {
    setOtpModalOpen(false);
    setOtpVerified(false);
    setOtpValue("");
    otpForm.resetFields();
  };

  /* ── Save Password via Current Password flow ── */
  const handleSavePassword = async () => {
    try {
      const values = await passwordForm.validateFields();
      if (values.newPassword !== values.confirmPassword) {
        message.warning("New password and confirm password do not match.");
        return;
      }
      setSavingPassword(true);
      await instance.put("/Employee/change-password", {
        employeeId: profileData?.employeeId || 0,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success("Password changed successfully!");
      handleClosePasswordModal();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(
        err?.response?.data?.message || "Failed to update password.",
      );
    } finally {
      setSavingPassword(false);
    }
  };

  /* ── Close Password Modal ── */
  const handleClosePasswordModal = () => {
    setPasswordModalOpen(false);
    setCpNewPassword("");
    setCpConfirmPassword("");
    passwordForm.resetFields();
  };

  // ── Reusable green tick suffix ───────────────────────────────────────────────
  const MatchTick = () => (
    <CheckCircleFilled style={{ color: "#22C55E", fontSize: 16 }} />
  );

  if (loading)
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Spin tip="Loading profile..." size="large" />
      </div>
    );

  return (
    <div>
      <Card
        style={{
          borderRadius: 14,
          border: "1px solid #E5E7EB",
          boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
        }}
        bodyStyle={{ padding: "24px" }}
      >
        <Form form={form} layout="vertical">
          {/* ── Header: Title + Both Buttons (top-right) ── */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 24,
            }}
          >
            <h2
              style={{
                margin: 0,
                color: "#111827",
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              View Profile
            </h2>

            <div style={{ display: "flex", gap: 10 }}>
              <Button
                icon={<SafetyOutlined />}
                loading={sendingOtp}
                onClick={handleSendOtp}
                className="custom-btn"
                type="primary"
              >
                {sendingOtp ? "Sending OTP..." : "Send OTP"}
              </Button>

              <Button
                type="primary"
                icon={<LockOutlined />}
                onClick={() => setPasswordModalOpen(true)}
                className="custom-btn"
              >
                Change Password
              </Button>
            </div>
          </div>

          {/* ── Employee Information ── */}
          <div style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "#111827" }}>
              <ShopOutlined style={{ marginRight: 8, color: "#3B82F6" }} />
              Employee Information
            </span>
          </div>

          <Row gutter={16} style={{ marginTop: 12 }}>
            <Col xs={24} md={8}>
              <Form.Item label="Business Name" name="industryName">
                <Input disabled />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="employeeName" label="Name">
                <Input
                  disabled
                  prefix={<ShopOutlined style={{ color: "#9CA3AF" }} />}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="email" label="Email">
                <Input
                  disabled
                  prefix={<MailOutlined style={{ color: "#9CA3AF" }} />}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="phoneNumber" label="Phone Number">
                <Input
                  disabled
                  prefix={<PhoneOutlined style={{ color: "#9CA3AF" }} />}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item label="Role Name" name="roleName">
                <Input disabled />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      {/* ══════════════════════════════════════════
          OTP Modal — Step 1: Verify OTP only
          (Step 2 is now handled by SetPasswordModal)
      ══════════════════════════════════════════ */}
      <Modal
        title={
          <span style={{ fontWeight: 700, fontSize: 16 }}>
            <SafetyOutlined style={{ color: "#3B82F6", marginRight: 8 }} />
            Verify OTP
          </span>
        }
        open={otpModalOpen}
        onCancel={handleCloseOtpModal}
        footer={null}
        width={420}
        destroyOnClose
        maskClosable={false}
      >
        <Form form={otpForm} layout="vertical" style={{ marginTop: 16 }}>
          <p style={{ color: "#6B7280", marginBottom: 16, fontSize: 13 }}>
            An OTP has been sent to{" "}
            <strong style={{ color: "#111827" }}>{profileData?.email}</strong>.
            Enter it below to proceed.
          </p>

          <Form.Item label="OTP Code" required>
            <Input
              prefix={<SafetyOutlined style={{ color: "#9CA3AF" }} />}
              placeholder="Enter 6-digit OTP"
              maxLength={6}
              size="large"
              value={otpValue}
              onChange={(e) => setOtpValue(e.target.value)}
              onPressEnter={handleVerifyOtp}
            />
          </Form.Item>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Button onClick={handleCloseOtpModal}>Cancel</Button>
            <Button
              type="primary"
              loading={verifyingOtp}
              onClick={handleVerifyOtp}
              className="custom-btn"
            >
              Verify OTP
            </Button>
          </div>

          <div style={{ marginTop: 12, textAlign: "center" }}>
            <span
              onClick={!sendingOtp ? handleSendOtp : undefined}
              style={{
                color: "#6B7280",
                fontSize: 14,
                fontweight:400,
                textDecoration: "underline",
                cursor: sendingOtp ? "not-allowed" : "pointer",
                opacity: sendingOtp ? 0.6 : 1,
              }}
            >
              {sendingOtp ? "Sending..." : "Resend OTP"}
            </span>
          </div>
        </Form>
      </Modal>

      {/* ══════════════════════════════════════════
          Shared Set Password Modal
          Opened after OTP verification succeeds
      ══════════════════════════════════════════ */}
      <SetPasswordModal
        open={setPasswordOpen}
        employeeId={profileData?.employeeId || employeeId}
        title="Set New Password"
        subtitle="OTP verified successfully. Please enter your new password."
        onClose={() => setSetPasswordOpen(false)}
        onSuccess={() => setSetPasswordOpen(false)}
      />

      {/* ══════════════════════════════════════════
          Change Password Modal — Current + New + Confirm
      ══════════════════════════════════════════ */}
      <Modal
        title={
          <span style={{ fontWeight: 700, fontSize: 16 }}>
            <LockOutlined style={{ color: "#3B82F6", marginRight: 8 }} />
            Change Password
          </span>
        }
        open={passwordModalOpen}
        onCancel={handleClosePasswordModal}
        footer={null}
        width={440}
        destroyOnClose
      >
        <Form form={passwordForm} layout="vertical" style={{ marginTop: 16 }}>
          <p style={{ color: "#6B7280", marginBottom: 20, fontSize: 13 }}>
            Enter your current password and choose a strong new password.
          </p>

          <Form.Item
            label="Current Password"
            name="currentPassword"
            rules={[
              {
                required: true,
                message: "Please enter your current password.",
              },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#9CA3AF" }} />}
              placeholder="Enter current password"
              size="large"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </Form.Item>

          <Form.Item
            label="New Password"
            name="newPassword"
            rules={[
              { required: true, message: "Please enter a new password." },
              { min: 6, message: "Password must be at least 6 characters." },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#9CA3AF" }} />}
              suffix={cpPasswordsMatch ? <MatchTick /> : null}
              placeholder="Enter new password"
              size="large"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
              onChange={(e) => setCpNewPassword(e.target.value)}
            />
          </Form.Item>

          <Form.Item
            label="Confirm Password"
            name="confirmPassword"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Please confirm your new password." },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value)
                    return Promise.resolve();
                  return Promise.reject();
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#9CA3AF" }} />}
              suffix={cpPasswordsMatch ? <MatchTick /> : null}
              placeholder="Confirm new password"
              size="large"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
              onChange={(e) => setCpConfirmPassword(e.target.value)}
            />
          </Form.Item>

          {/* match status */}
          {cpConfirmPassword.length > 0 && (
            <div style={{ marginTop: -16, marginBottom: 16, fontSize: 12 }}>
              {cpPasswordsMatch ? (
                <span style={{ color: "#22C55E" }}>
                  <CheckCircleFilled style={{ marginRight: 4 }} />
                  Passwords match.
                </span>
              ) : (
                <span style={{ color: "#EF4444" }}>
                  Passwords do not match.
                </span>
              )}
            </div>
          )}

          <div
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "flex-end",
              marginTop: 8,
            }}
          >
            <Button onClick={handleClosePasswordModal}>Cancel</Button>
            <Button
              type="primary"
              loading={savingPassword}
              onClick={handleSavePassword}
              className="custom-btn"
            >
              Save Password
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default Profile;
