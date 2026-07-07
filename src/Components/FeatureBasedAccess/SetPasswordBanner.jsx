/**
 * SetPasswordBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Shown at the top of the app layout when the logged-in employee was created
 * by the system/admin (createdBy === 0) and has never set their own password.
 *
 * Detection:  GET /Employee/{employeeId}  → data.createdBy === 0
 * Resolution: delegates to <SetPasswordModal> (shared util)
 *
 * Place once inside <Layout> (alongside <StorageWarningBanner>).
 * ─────────────────────────────────────────────────────────────────────────────
 */
import React, { useEffect, useState } from "react";
import { Button } from "antd";
import { KeyOutlined, CloseOutlined, LockOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import SetPasswordModal from "../../utils/Setpasswordmodal";

export default function SetPasswordBanner() {
  const employeeId = Number(localStorage.getItem("employeeId") || 0);

  const [needsPassword, setNeedsPassword] = useState(false);
  const [dismissed,     setDismissed]     = useState(false);
  const [modalOpen,     setModalOpen]     = useState(false);

  /* ── detect: was this employee created without a real password? ─────── */
  useEffect(() => {
    if (!employeeId) return;

    // Already set this session or a previous one
    if (
      sessionStorage.getItem("passwordSetThisSession") ||
      localStorage.getItem(`passwordSet_${employeeId}`)
    ) return;

    (async () => {
      try {
        const res     = await instance.get(`/Employee/${employeeId}`);
        const data    = res.data?.data ?? res.data;
        const createdBy = Number(data?.createdBy ?? -1);
        // createdBy === 0  →  system/import-created, no real password chosen
        if (createdBy === 0) setNeedsPassword(true);
      } catch {
        // fail silently — never block the user
      }
    })();
  }, [employeeId]);

  /* ── guard ── */
  if (!needsPassword || dismissed) return null;

  return (
    <>
      {/* ── Announcement Banner ─────────────────────────────────────────── */}
      <div
        style={{
          background: "#e6f4ff",
          border: "1px solid #91caff",
          borderRadius: 8,
          padding: "8px 16px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          position: "sticky",
          top: 0,
          zIndex: 1000,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <KeyOutlined style={{ color: "#1677ff", fontSize: 16, flexShrink: 0 }} />

        <span
          style={{
            color: "#003eb3",
            fontSize: 13,
            fontWeight: 500,
            flex: 1,
            minWidth: 200,
          }}
        >
          Your account setup is incomplete — please set a password to secure
          your account.
        </span>

        <Button
          size="small"
          type="primary"
          icon={<LockOutlined />}
          onClick={() => setModalOpen(true)}
          style={{
            borderRadius: 6,
            fontWeight: 600,
            background: "#1677ff",
            borderColor: "#1677ff",
            flexShrink: 0,
          }}
        >
          Set Password
        </Button>

        <Button
          type="text"
          icon={<CloseOutlined />}
          size="small"
          onClick={() => setDismissed(true)}
          style={{ color: "#003eb3", flexShrink: 0 }}
          title="Dismiss — you can set your password later from your profile"
        />
      </div>

      {/* ── Shared modal ─────────────────────────────────────────────────── */}
      <SetPasswordModal
        open={modalOpen}
        employeeId={employeeId}
        onClose={() => setModalOpen(false)}
        onSuccess={() => setNeedsPassword(false)}
      />
    </>
  );
}