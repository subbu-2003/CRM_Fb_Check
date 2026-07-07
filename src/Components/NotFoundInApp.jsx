// src/Components/NotFoundInApp.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";

const NotFoundInApp = () => {
  const navigate = useNavigate();

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "80vh",
        padding: "24px",
      }}
    >
      <div
        style={{
          background: "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderRadius: 20,
          boxShadow: "0 8px 40px rgba(0,0,0,0.18)",
          padding: "56px 64px",
          textAlign: "center",
          maxWidth: 480,
          width: "100%",
          border: "1px solid rgba(255,255,255,0.6)",
        }}
      >
        {/* Big 404 */}
        <div
          style={{
            fontSize: 96,
            fontWeight: 800,
            lineHeight: 1,
            background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            marginBottom: 8,
            letterSpacing: "-4px",
          }}
        >
          404
        </div>

        {/* Divider line */}
        <div
          style={{
            width: 48,
            height: 3,
            borderRadius: 2,
            background: "linear-gradient(90deg, #1677ff, #69b1ff)",
            margin: "0 auto 20px",
          }}
        />

        <h2
          style={{
            fontSize: 22,
            fontWeight: 700,
            color: "#1a1a2e",
            margin: "0 0 10px",
          }}
        >
          Page Not Found
        </h2>

        <p
          style={{
            color: "#666",
            fontSize: 15,
            margin: "0 0 32px",
            lineHeight: 1.6,
          }}
        >
          The page you're looking for doesn't exist or may have been moved.
        </p>

     <div
  style={{
    display: "flex",
    justifyContent: "center",
    gap: "12px", // space between buttons
    flexWrap: "wrap",
  }}
>
  <Button
    type="primary"
    size="large"
    onClick={() => navigate(-1)}
    className="btn-color"
  >
    ← Go Back
  </Button>

  <Button
    size="large"
    onClick={() => navigate("/app/dashboard")}
    className="btn-color"
  >
    Back to Dashboard
  </Button>
</div>
      </div>
    </div>
  );
};

export default NotFoundInApp;