import React, { useRef, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import instance, { BASE_URL } from "../Axios";

function MobileCamera() {
  const [params] = useSearchParams();
  const sessionId = params.get("sessionId");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [capturing, setCapturing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [status, setStatus] = useState(null);

  const [captureComplete, setCaptureComplete] = useState(false);

  useEffect(() => {
    startCamera();
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      });
      videoRef.current.srcObject = stream;
      setCameraReady(true);
    } catch (err) {
      setStatus({ type: "error", message: "Camera access denied." });
    }
  };

  const capturePhoto = async () => {
    if (capturing) return;

    setCapturing(true);
    setStatus(null);

    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);

    const imageBase64 = canvas.toDataURL("image/jpeg");

    const payload = {
      sessionId,
      imageBase64,
    };

    try {
      const response = await instance.post(`${BASE_URL}/capture`, payload);

      console.log("API Response:", response.data);

      setStatus({
        type: "success",
        message: "Photo submitted successfully!",
      });

      // ✅ Stop camera now that we're done — no point holding the
      // permission/hardware open after a successful upload.
      const stream = videoRef.current?.srcObject;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }

      // ✅ Show a dedicated "done" screen — window.close() can't be
      // relied on since this tab was opened by scanning a QR code,
      // not by window.open(). Same reasoning as MobileCamDetection.jsx.
      setCaptureComplete(true);

      // ✅ Best-effort close — silently no-ops if the browser blocks it,
      // works in some in-app/WebView QR scanners.
      setTimeout(() => {
        window.close();
      }, 1500);
    } catch (err) {
      console.error(err);

      setStatus({
        type: "error",
        message: "Failed to send photo. Please retry.",
      });
    } finally {
      setCapturing(false);
    }
  };

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap');

        .mc-root {
          font-family: 'DM Sans', sans-serif;
          height: 100vh;
          background: #0a0a0f;
          color: #e8e8ee;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        /* ── Header ── */
        .mc-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 28px;
          height: 58px;
          flex-shrink: 0;
          border-bottom: 1px solid rgba(255,255,255,0.07);
          background: rgba(10,10,15,0.97);
          z-index: 10;
          backdrop-filter: blur(12px);
        }
        .mc-logo {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .mc-logo-dot {
          width: 9px; height: 9px;
          border-radius: 50%;
          background: #3b82f6;
          box-shadow: 0 0 8px rgba(59,130,246,0.7);
          animation: pulse 2s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        .mc-logo-text {
          font-size: 15px;
          font-weight: 600;
          letter-spacing: -0.02em;
          color: #f0f0f5;
        }
        .mc-session-badge {
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          color: #6b7280;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          padding: 4px 10px;
          letter-spacing: 0.02em;
        }

        /* ── Main: true 50/50 landscape split ── */
        .mc-layout {
          flex: 1;
          display: grid;
          grid-template-columns: 1fr 1fr;
          overflow: hidden;
          min-height: 0;
        }

        /* ── LEFT: Camera panel ── */
        .mc-camera-panel {
          border-right: none;
          border-bottom: 1px solid rgba(255,255,255,0.07);
          aspect-ratio: 9 / 16;
          width: 100%;
          height: auto;
          max-height: 80vh;
          flex-shrink: 0;
        }
        .mc-video {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transform: scaleX(-1);
        }

        /* corner brackets */
        .mc-corner {
          position: absolute;
          width: 26px; height: 26px;
          z-index: 4;
          pointer-events: none;
        }
        .mc-corner-tl { top: 16px; left: 16px; border-top: 2px solid rgba(59,130,246,0.75); border-left: 2px solid rgba(59,130,246,0.75); border-radius: 4px 0 0 0; }
        .mc-corner-tr { top: 16px; right: 16px; border-top: 2px solid rgba(59,130,246,0.75); border-right: 2px solid rgba(59,130,246,0.75); border-radius: 0 4px 0 0; }
        .mc-corner-bl { bottom: 16px; left: 16px; border-bottom: 2px solid rgba(59,130,246,0.75); border-left: 2px solid rgba(59,130,246,0.75); border-radius: 0 0 0 4px; }
        .mc-corner-br { bottom: 16px; right: 16px; border-bottom: 2px solid rgba(59,130,246,0.75); border-right: 2px solid rgba(59,130,246,0.75); border-radius: 0 0 4px 0; }

        /* scan line effect */
        .mc-scanline {
          position: absolute;
          left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(59,130,246,0.5), transparent);
          animation: scan 3s ease-in-out infinite;
          z-index: 3;
          pointer-events: none;
        }
        @keyframes scan {
          0% { top: 10%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }

        .mc-camera-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 14px;
          pointer-events: none;
          z-index: 5;
        }
        .mc-cam-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .mc-live-badge {
          display: flex;
          align-items: center;
          gap: 5px;
          background: rgba(0,0,0,0.55);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 20px;
          padding: 4px 10px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #f0f0f5;
        }
        .mc-live-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          background: #22c55e;
          animation: pulse 1.5s ease-in-out infinite;
        }
        .mc-emp-tag {
          font-family: 'DM Mono', monospace;
          font-size: 10px;
          color: rgba(255,255,255,0.45);
          background: rgba(0,0,0,0.5);
          backdrop-filter: blur(6px);
          padding: 4px 9px;
          border-radius: 5px;
          border: 1px solid rgba(255,255,255,0.08);
        }
        .mc-cam-bottom {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .mc-cam-label {
          font-family: 'DM Mono', monospace;
          font-size: 10px;
          color: rgba(255,255,255,0.35);
          background: rgba(0,0,0,0.4);
          padding: 3px 8px;
          border-radius: 4px;
        }

        /* flash effect */
        .mc-flash {
          position: absolute;
          inset: 0;
          background: #fff;
          opacity: 0;
          pointer-events: none;
          z-index: 6;
        }
        .mc-flash.active {
          animation: flash 0.3s ease-out forwards;
        }
        @keyframes flash {
          0% { opacity: 0.75; }
          100% { opacity: 0; }
        }

        /* bottom chips inside camera panel */
        .mc-camera-chips {
          display: flex;
          gap: 0;
          flex-shrink: 0;
          border-top: 1px solid rgba(255,255,255,0.06);
        }
        .mc-chip {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 8px;
          font-size: 11px;
          color: #4b5563;
          border-right: 1px solid rgba(255,255,255,0.05);
          background: rgba(255,255,255,0.02);
        }
        .mc-chip:last-child { border-right: none; }
        .mc-chip svg { flex-shrink: 0; color: #374151; }

        /* ── RIGHT: Info + controls panel ── */
        .mc-info-panel {
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 48px 52px;
          gap: 32px;
          overflow-y: auto;
          background: #0a0a0f;
        }

        .mc-eyebrow {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #3b82f6;
          margin-bottom: 10px;
        }
        .mc-title {
          font-size: clamp(26px, 2.4vw, 38px);
          font-weight: 600;
          letter-spacing: -0.03em;
          line-height: 1.15;
          color: #f8f8fc;
        }
        .mc-title span { color: #3b82f6; }
        .mc-subtitle {
          margin-top: 10px;
          font-size: 14px;
          color: #6b7280;
          line-height: 1.65;
        }

        /* steps */
        .mc-steps {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .mc-step {
          display: flex;
          align-items: flex-start;
          gap: 13px;
        }
        .mc-step-num {
          width: 26px; height: 26px;
          border-radius: 50%;
          border: 1px solid rgba(59,130,246,0.3);
          background: rgba(59,130,246,0.07);
          color: #3b82f6;
          font-size: 11px;
          font-weight: 600;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .mc-step-text {
          font-size: 13.5px;
          color: #9ca3af;
          line-height: 1.5;
        }
        .mc-step-text strong {
          color: #d1d5db;
          font-weight: 500;
        }

        /* button area */
        .mc-btn-wrap {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .mc-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 15px 28px;
          background: #3b82f6;
          color: #fff;
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          font-weight: 600;
          border: none;
          border-radius: 12px;
          cursor: pointer;
          transition: background 0.15s, transform 0.12s, box-shadow 0.15s;
          letter-spacing: -0.01em;
          width: 100%;
        }
        .mc-btn:hover:not(:disabled) {
          background: #2563eb;
          box-shadow: 0 4px 22px rgba(59,130,246,0.35);
        }
        .mc-btn:active:not(:disabled) { transform: scale(0.98); }
        .mc-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .mc-btn svg { width: 17px; height: 17px; }

        .mc-spinner {
          width: 17px; height: 17px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .mc-status {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          animation: fadeIn 0.2s ease;
        }
        @keyframes fadeIn { from { opacity:0; transform:translateY(4px); } to { opacity:1; } }
        .mc-status.success { background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.2); color: #4ade80; }
        .mc-status.error   { background: rgba(239,68,68,0.1);  border: 1px solid rgba(239,68,68,0.2);  color: #f87171; }
        .mc-status svg { flex-shrink: 0; }

        /* ── Footer ── */
        .mc-footer {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 13px 24px;
          flex-shrink: 0;
          border-top: 1px solid rgba(255,255,255,0.06);
          background: rgba(10,10,15,0.9);
          font-size: 12px;
          color: #374151;
          letter-spacing: 0.01em;
        }
        .mc-footer-heart {
          color: #ef4444;
          font-size: 13px;
          animation: heartbeat 1.4s ease-in-out infinite;
          display: inline-block;
        }
        @keyframes heartbeat {
          0%, 100% { transform: scale(1); }
          14% { transform: scale(1.3); }
          28% { transform: scale(1); }
          42% { transform: scale(1.15); }
          56% { transform: scale(1); }
        }
        .mc-footer-brand {
          font-weight: 600;
          color: #6b7280;
          letter-spacing: 0.04em;
        }

        /* ── Mobile: stack vertically, camera on top ── */
        @media (max-width: 768px) {
          .mc-root { height: auto; min-height: 100vh; overflow: auto; }
          .mc-header { padding: 0 16px; height: 52px; }
          .mc-session-badge { display: none; }

          .mc-layout {
            grid-template-columns: 1fr;
            overflow: visible;
          }

          .mc-camera-panel {
            border-right: none;
            border-bottom: 1px solid rgba(255,255,255,0.07);
            height: 56vw;
            min-height: 240px;
            max-height: 380px;
            flex-shrink: 0;
          }

          .mc-info-panel {
            padding: 28px 20px 24px;
            gap: 22px;
            justify-content: flex-start;
          }

          .mc-title { font-size: 24px; }
          .mc-steps { gap: 12px; }
          .mc-btn { padding: 15px 20px; font-size: 15px; }
        }

        @media (max-width: 420px) {
          .mc-camera-panel { height: 70vw; }
        }
      `}</style>

      <div className="mc-root">
        {/* Header */}
        <header className="mc-header">
          <div className="mc-logo">
            <div className="mc-logo-dot" />
            <span className="mc-logo-text">e2o HRMS Payroll</span>
          </div>
          {sessionId && (
            <div className="mc-session-badge">
              EMP &nbsp;{sessionId.slice(0, 12)}
              {sessionId.length > 12 ? "…" : ""}
            </div>
          )}
        </header>

        {captureComplete ? (
          <main
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
              padding: 40,
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background: "rgba(34,197,94,0.12)",
                border: "1px solid rgba(34,197,94,0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#4ade80"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h1 className="mc-title" style={{ fontSize: 24 }}>
              Photo submitted!
            </h1>
            <p className="mc-subtitle" style={{ maxWidth: 360 }}>
              Your photo has been saved to your HRMS profile. You can close this
              tab now and return to your computer.
            </p>
          </main>
        ) : (
          <main className="mc-layout">
            {/* LEFT — Camera */}
            <div className="mc-camera-panel">
              <div className="mc-camera-frame">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="mc-video"
                  onPlay={() => setCameraReady(true)}
                />

                {/* corner brackets */}
                <div className="mc-corner mc-corner-tl" />
                <div className="mc-corner mc-corner-tr" />
                <div className="mc-corner mc-corner-bl" />
                <div className="mc-corner mc-corner-br" />

                {/* flash */}
                <div className={`mc-flash ${capturing ? "active" : ""}`} />

                {/* overlay badges */}
                <div className="mc-camera-overlay">
                  <div className="mc-cam-top">
                    <div className="mc-live-badge">
                      <div className="mc-live-dot" />
                      Live
                    </div>
                    {sessionId && (
                      <div className="mc-emp-tag">
                        EMP · {sessionId.slice(0, 8)}
                      </div>
                    )}
                  </div>
                  <div className="mc-cam-bottom">
                    <span className="mc-cam-label">FRONT CAM</span>
                    <span className="mc-cam-label">HRMS · FACE ID</span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT — Info & controls */}
            <div className="mc-info-panel">
              <div>
                <h1 className="mc-title">
                  Complete your
                  <br />
                  <span>employee</span> profile
                </h1>
                <p className="mc-subtitle">
                  Your photo is required for your HRMS employee record and
                  payroll ID card. Position your face clearly in the frame and
                  submit to update your profile.
                </p>
              </div>

              <div className="mc-steps">
                <div className="mc-step">
                  <div className="mc-step-num">1</div>
                  <div className="mc-step-text">
                    <strong>Allow camera access</strong> when your browser
                    requests permission.
                  </div>
                </div>
                <div className="mc-step">
                  <div className="mc-step-num">2</div>
                  <div className="mc-step-text">
                    <strong>Centre your face</strong> within the viewfinder
                    brackets for a clear profile photo.
                  </div>
                </div>
                <div className="mc-step">
                  <div className="mc-step-num">3</div>
                  <div className="mc-step-text">
                    <strong>Click Submit Photo</strong> to save your image to
                    your payroll employee record.
                  </div>
                </div>
              </div>

              <div className="mc-btn-wrap">
                <button
                  className="mc-btn"
                  onClick={capturePhoto}
                  disabled={!cameraReady || capturing}
                >
                  {capturing ? (
                    <>
                      <div className="mc-spinner" /> Uploading to HRMS…
                    </>
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <circle cx="12" cy="13" r="4" />
                      </svg>
                      Submit Employee Photo
                    </>
                  )}
                </button>

                {status && (
                  <div className={`mc-status ${status.type}`}>
                    {status.type === "success" ? (
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                    )}
                    {status.message}
                  </div>
                )}
              </div>
            </div>
          </main>
        )}

        {/* Footer */}
        <footer className="mc-footer">
          Made with <span className="mc-footer-heart">♥</span> by{" "}
          <span className="mc-footer-brand">e2o</span>
        </footer>
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }} />
    </>
  );
}

export default MobileCamera;
