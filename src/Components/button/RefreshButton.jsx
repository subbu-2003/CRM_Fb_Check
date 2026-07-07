import React, { useState } from "react";
import { Tooltip } from "antd";
import { ReloadOutlined } from "@ant-design/icons";

const RefreshButton = ({ onRefresh, tooltip = "Refresh", style = {} }) => {
  const [spinning, setSpinning] = useState(false);

  const handleClick = async () => {
    if (spinning) return;
    setSpinning(true);
    try {
      await onRefresh?.();
    } finally {
      setSpinning(false);
    }
  };

  return (
    <Tooltip title={tooltip}>
      <button
        onClick={handleClick}
        disabled={spinning}
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          width: 32, height: 32, borderRadius: 8, border: "1px solid #d9d9d9",
          background: "transparent", cursor: spinning ? "not-allowed" : "pointer",
          color: "#1e17ac", fontSize: 16, transition: "background 0.2s",
          ...style,
        }}
        onMouseEnter={(e) => { if (!spinning) e.currentTarget.style.background = "#f0f0ff"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <ReloadOutlined spin={spinning} />
      </button>
    </Tooltip>
  );
};

export default RefreshButton;