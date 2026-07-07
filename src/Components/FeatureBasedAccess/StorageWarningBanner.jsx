/**
 * StorageWarningBanner
 * A dismissible top banner shown when storage usage is ≥ 90%.
 * Include once inside AppLayout (or any root layout component).
 *
 * It auto-fetches resource limits and shows/hides itself.
 */
import React, { useState } from "react";
import { Button } from "antd";
import { WarningFilled, ArrowRightOutlined, CloseOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useResourceLimits } from "../../utils/Useresourcelimits";

export default function StorageWarningBanner() {
  const navigate = useNavigate();
  const { isStorageWarning, isStorageFull, storagePercent, storageUsedMB, storageLimitMB, loading } =
    useResourceLimits();
  const [dismissed, setDismissed] = useState(false);

  if (loading || dismissed) return null;
  if (!isStorageWarning && !isStorageFull) return null;

  const pct = Math.round(storagePercent);
  const isFull = isStorageFull;
  const bg    = isFull ? "#fff1f0" : "#fffbe6";
  const border= isFull ? "#ff4d4f" : "#faad14";
  const color = isFull ? "#cf1322" : "#874d00";
  const icon  = isFull ? "#ff4d4f" : "#faad14";
  const msg   = isFull
    ? `Storage is full (${storageUsedMB} MB / ${storageLimitMB} MB). File uploads are blocked.`
    : `Storage is ${pct}% full (${storageUsedMB} MB / ${storageLimitMB} MB used). Upgrade before it runs out.`;

  return (
    <div
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 8,
        padding: "8px 20px",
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
      <WarningFilled style={{ color: icon, fontSize: 16, flexShrink: 0 }} />
      <span style={{ color, fontSize: 13, fontWeight: 500, flex: 1, minWidth: 200 }}>
        {msg}
      </span>
      <Button
        size="small"
        type="primary"
        danger={isFull}
        icon={<ArrowRightOutlined />}
        onClick={() => navigate("/pricing")}
        style={{
          borderRadius: 6,
          fontWeight: 600,
          background: isFull ? "#ff4d4f" : "#fa8c16",
          borderColor: isFull ? "#ff4d4f" : "#fa8c16",
          flexShrink: 0,
        }}
      >
        Upgrade Storage
      </Button>
      <Button
        type="text"
        icon={<CloseOutlined />}
        size="small"
        onClick={() => setDismissed(true)}
        style={{ color, flexShrink: 0 }}
      />
    </div>
  );
}