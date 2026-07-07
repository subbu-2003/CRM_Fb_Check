/**
 * SetPasswordModal  —  shared utility
 * ─────────────────────────────────────────────────────────────────────────────
 * A reusable modal for setting / resetting an employee password.
 * Used by:
 *   • SetPasswordBanner  (first-time setup flow — no current password needed)
 *   • profile.jsx        (OTP-verified reset flow — replaces the inline step-2)
 *
 * Props
 * ─────
 *   open         {boolean}   controlled visibility
 *   onClose      {function}  called when modal should close (cancel / success)
 *   onSuccess    {function}  called after password is saved successfully
 *   employeeId   {number}    target employee
 *   title        {string}    optional modal title (default: "Set New Password")
 *   subtitle     {string}    optional helper text shown above the form
 * ─────────────────────────────────────────────────────────────────────────────
 */
import React, { useState } from "react";
import { Modal, Form, Input, Button, Progress, message } from "antd";
import { LockOutlined, CheckCircleFilled } from "@ant-design/icons";
import instance from "../Axios";

/* ── password-strength helper ─────────────────────────────────────────────── */
function getStrength(pwd = "") {
  if (!pwd) return { percent: 0, status: "exception", label: "" };
  let score = 0;
  if (pwd.length >= 8)           score += 25;
  if (/[A-Z]/.test(pwd))         score += 25;
  if (/[0-9]/.test(pwd))         score += 25;
  if (/[^A-Za-z0-9]/.test(pwd))  score += 25;
  const status = "normal";
  const label =
    score <= 25 ? "Weak" : score <= 50 ? "Fair" : score <= 75 ? "Good" : "Strong";
  return { percent: score, status, label };
}

const STRENGTH_COLOR = (pct) =>
  pct <= 25 ? "#ff4d4f" : pct <= 50 ? "#faad14" : pct <= 75 ? "#52c41a" : "#1677ff";

export default function SetPasswordModal({
  open,
  onClose,
  onSuccess,
  employeeId,
  title    = "Set New Password",
  subtitle = "Your account was created by an administrator. Set a personal password so you can log in securely next time.",
}) {
  const [form]    = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [newPwd,  setNewPwd]  = useState("");
  const strength = getStrength(newPwd);

  /* ── helpers ── */
  const reset = () => {
    form.resetFields();
    setNewPwd("");
    setDone(false);
  };

  const handleClose = () => {
    if (loading) return;
    reset();
    onClose?.();
  };

  /* ── submit ── */
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      await instance.put("/Employee/reset-password", {
        employeeId,
        newPassword: values.newPassword,
      });

      // Persist so the banner won't re-appear after page refresh
      localStorage.setItem(`passwordSet_${employeeId}`, "1");
      sessionStorage.setItem("passwordSetThisSession", "1");

      setDone(true);
      message.success("Password set successfully!");

      setTimeout(() => {
        reset();
        onSuccess?.();
        onClose?.();
      }, 1400);
    } catch (err) {
      if (err?.errorFields) return; // antd validation — stay open
      message.error(err?.response?.data?.message || "Failed to set password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      width={440}
      centered
      maskClosable={!loading}
      destroyOnClose
      title={
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <LockOutlined style={{ color: "#1677ff" }} />
          {title}
        </span>
      }
    >
      {/* ── Success state ── */}
      {done ? (
        <div style={{ textAlign: "center", padding: "32px 0 24px" }}>
          <CheckCircleFilled
            style={{ fontSize: 56, color: "#52c41a", marginBottom: 16 }}
          />
          <div style={{ fontSize: 16, fontWeight: 600, color: "#135200" }}>
            Password set successfully!
          </div>
          <div style={{ color: "#595959", marginTop: 8 }}>
            Your account is now fully secured.
          </div>
        </div>
      ) : (
        /* ── Form ── */
        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: 8 }}
          onFinish={handleSubmit}
        >
          {/* subtitle hint */}
          {subtitle && (
            <div
              style={{
                background: "#f0f5ff",
                border: "1px solid #adc6ff",
                borderRadius: 6,
                padding: "10px 14px",
                marginBottom: 20,
                fontSize: 13,
                color: "#2f54eb",
              }}
            >
              {subtitle}
            </div>
          )}

          {/* new password */}
          <Form.Item
            name="newPassword"
            label="New Password"
            rules={[
              { required: true, message: "Please enter a new password." },
              { min: 6,         message: "Password must be at least 6 characters." },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="Enter new password"
              onChange={(e) => setNewPwd(e.target.value)}
              autoComplete="new-password"
              size="large"
            />
          </Form.Item>

          {/* strength meter */}
          {newPwd && (
            <div style={{ marginTop: -12, marginBottom: 12 }}>
              <Progress
                percent={strength.percent}
                status={strength.status}
                showInfo={false}
                size="small"
                strokeColor={STRENGTH_COLOR(strength.percent)}
              />
              <span style={{ fontSize: 11, color: STRENGTH_COLOR(strength.percent) }}>
                Strength: {strength.label}
              </span>
            </div>
          )}

          {/* confirm password */}
          <Form.Item
            name="confirmPassword"
            label="Confirm Password"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Please confirm your password." },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value)
                    return Promise.resolve();
                  return Promise.reject(new Error("Passwords do not match."));
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="Confirm new password"
              autoComplete="new-password"
              size="large"
            />
          </Form.Item>

          {/* actions */}
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
            <Button onClick={handleClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              style={{ fontWeight: 600, borderRadius: 6 }}
              className="btn-color"
            >
              Save Password
            </Button>
          </div>

          <div
            style={{ textAlign: "center", marginTop: 10, fontSize: 12, color: "#8c8c8c" }}
          >
            You can also change your password anytime from your profile.
          </div>
        </Form>
      )}
    </Modal>
  );
}