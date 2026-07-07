import React, { useState } from "react";
import { Popover, Modal, Spin, message } from "antd";
import { CloseOutlined, CrownOutlined, LinkOutlined } from "@ant-design/icons";
import instance from "../Axios";

const HMS_URL = import.meta.env.VITE_HMS_URL;
const PRICING_URL = import.meta.env.VITE_BYPOSS_PRICING_URL || "https://byposs.com/pricing";

const GoogleGridIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    {[0, 1, 2].map((row) =>
      [0, 1, 2].map((col) => (
        <circle key={`${row}-${col}`} cx={4 + col * 8} cy={4 + row * 8} r="1.8" fill="#5f6368" />
      ))
    )}
  </svg>
);

export default function AppSwitcherHms() {
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [noAccessOpen, setNoAccessOpen] = useState(false);
  const [noAccessReason, setNoAccessReason] = useState("no_subscription");

  const handleSwitchToHms = async () => {
    if (!HMS_URL) {
      message.error("HMS URL is not configured.");
      return;
    }
    setSwitching(true);
    try {
      const { data } = await instance.get("/SsoBridge/check-hms-access");

      if (!data?.hasAccess) {
        setOpen(false);
        setNoAccessReason(data?.reason || "no_subscription");
        setNoAccessOpen(true);
        return;
      }

      const { data: codeData } = await instance.post("/SsoBridge/create-switch-code");
      window.location.href = `${HMS_URL}/sso-login?code=${codeData.exchangeCode}`;
    } catch (err) {
      console.error(err);
      setOpen(false);
      message.error(err?.response?.data?.message || "Unable to switch to HMS right now.");
    } finally {
      setSwitching(false);
    }
  };

  const panel = (
    <div className="app-switcher-panel">
      <div className="app-switcher-header"><span>Switch Application</span></div>
      <div className="app-switcher-grid">
        <div className="app-tile app-tile-active">
          <div className="app-tile-icon app-tile-icon-crm">B</div>
          <span>Byposs</span>
        </div>
        <div className="app-tile" onClick={switching ? undefined : handleSwitchToHms}>
          <div className="app-tile-icon app-tile-icon-hms">
            {switching ? <Spin size="small" /> : "H"}
          </div>
          <span>HMS</span>
        </div>
      </div>
    </div>
  );

  const noAccessCopy = {
    not_linked: {
      title: "Link your HMS account",
      text: "Your account hasn't been linked to HMS yet. Contact your admin to link it, or set it up from your profile.",
      primaryLabel: "Link Account",
      primaryIcon: <LinkOutlined />,
      onPrimary: () => setNoAccessOpen(false),
    },
    no_subscription: {
      title: "HMS isn't part of your plan",
      text: "You don't currently have access to HMS. Upgrade your Byposs plan to unlock patient records, billing, and more.",
      primaryLabel: "View Pricing",
      primaryIcon: <CrownOutlined />,
      onPrimary: () => window.open(PRICING_URL, "_blank"),
    },
    hms_unreachable: {
      title: "HMS is temporarily unavailable",
      text: "We couldn't verify your HMS access right now. Please try again in a moment.",
      primaryLabel: "View Pricing",
      primaryIcon: <CrownOutlined />,
      onPrimary: () => window.open(PRICING_URL, "_blank"),
    },
  };
  const copy = noAccessCopy[noAccessReason] || noAccessCopy.no_subscription;

  return (
    <>
      <style>{`
        .google-grid-trigger { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.15s ease; }
        .google-grid-trigger:hover { background: rgba(60, 64, 67, 0.08); }
        .app-switcher-panel { width: 260px; background: #1f2124; border-radius: 16px; padding: 14px; color: #fff; }
        .app-switcher-header { font-size: 14px; font-weight: 600; padding: 4px 6px 12px; color: #e8eaed; }
        .app-switcher-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
        .app-tile { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 4px; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
        .app-tile:hover { background: rgba(255,255,255,0.08); }
        .app-tile-active { cursor: default; opacity: 0.55; }
        .app-tile-active:hover { background: transparent; }
        .app-tile-icon { width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px; color: #fff; }
        .app-tile-icon-crm { background: #043272; }
        .app-tile-icon-hms { background: #0D5C63; }
        .app-tile span { font-size: 12px; color: #cfd2d6; }
        .no-access-modal .ant-modal-content { border-radius: 16px; overflow: hidden; padding: 0; }
        .no-access-body { text-align: center; padding: 32px 28px 24px; }
        .no-access-icon { width: 64px; height: 64px; border-radius: 50%; background: linear-gradient(135deg, #043272, #0a4a8a); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; color: #fff; font-size: 28px; }
        .no-access-title { font-size: 17px; font-weight: 700; color: #1f2124; margin-bottom: 8px; }
        .no-access-text { font-size: 13.5px; color: #6b7780; line-height: 1.6; margin-bottom: 24px; }
        .no-access-actions { display: flex; flex-direction: column; gap: 10px; }
        .no-access-buy-btn { background: #043272; color: #fff; border: none; border-radius: 10px; padding: 11px; font-size: 14px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; }
        .no-access-buy-btn:hover { background: #032858; }
        .no-access-back-btn { background: #fff; color: #6b7780; border: 1px solid #e0e4e6; border-radius: 10px; padding: 11px; font-size: 14px; font-weight: 600; cursor: pointer; }
        .no-access-back-btn:hover { background: #f4f6f7; }
      `}</style>

      <Popover content={panel} trigger="click" open={open} onOpenChange={setOpen} placement="bottomRight" overlayInnerStyle={{ padding: 0, borderRadius: 16 }}>
        <div className="google-grid-trigger" title="Switch application"><GoogleGridIcon /></div>
      </Popover>

      <Modal open={noAccessOpen} onCancel={() => setNoAccessOpen(false)} footer={null} closeIcon={<CloseOutlined />} width={360} className="no-access-modal" centered>
        <div className="no-access-body">
          <div className="no-access-icon"><CrownOutlined /></div>
          <div className="no-access-title">{copy.title}</div>
          <div className="no-access-text">{copy.text}</div>
          <div className="no-access-actions">
            <button className="no-access-buy-btn" onClick={copy.onPrimary}>{copy.primaryIcon} {copy.primaryLabel}</button>
            <button className="no-access-back-btn" onClick={() => setNoAccessOpen(false)}>Back</button>
          </div>
        </div>
      </Modal>
    </>
  );
}