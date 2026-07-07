import React, { useRef, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import * as faceapi from "face-api.js";
import instance, { BASE_URL } from "../Axios";

function MobileCamDetection() {
  const [params] = useSearchParams();
  const sessionId = params.get("sessionId");
  const empIdFromUrl = params.get("empId");
  const industryIdFromUrl = params.get("industryId");
  const tokenFromUrl = params.get("token");
  const punchTypeFromUrl = params.get("punchType") || "IN"; // fallback hint only

  const employeeId =
    Number(empIdFromUrl) || Number(localStorage.getItem("employeeId")) || 0;
  const industryId =
    Number(industryIdFromUrl) ||
    Number(localStorage.getItem("industryId")) ||
    0;

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const autoDetectRef = useRef(null);
  const processingRef = useRef(false);
  const punchingRef = useRef(false);
  const stoppedRef = useRef(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [faceChecking, setFaceChecking] = useState(false);
  const [status, setStatus] = useState(null);
  const [detectionActive, setDetectionActive] = useState(false);
  const [punching, setPunching] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [finalPunchType, setFinalPunchType] = useState(punchTypeFromUrl);
  // Tracks the live resolved punch direction for heading + toast (replaces isPunchOut)
  const [resolvedPunchOut, setResolvedPunchOut] = useState(
    punchTypeFromUrl === "OUT"
  );

  const loadFaceModels = async () => {
    try {
      const MODEL_URL = `${window.location.origin}/models`;
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
      setModelsLoaded(true);
    } catch (err) {
      console.error("Face model load error:", err);
      setStatus({
        type: "error",
        message: "Failed to load face detection models.",
      });
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera Error:", err);
      setStatus({
        type: "error",
        message: "Camera access denied. Please allow camera permission.",
      });
    }
  };

  useEffect(() => {
    if (tokenFromUrl) {
      instance.defaults.headers.common["Authorization"] =
        `Bearer ${tokenFromUrl}`;
    }
    const init = async () => {
      await loadFaceModels();
      await startCamera();
    };
    init();
    return () => {
      stopDetection();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (
      cameraReady &&
      modelsLoaded &&
      !detectionActive &&
      !stoppedRef.current
    ) {
      startAutoDetection();
    }
  }, [cameraReady, modelsLoaded]);

  const startAutoDetection = () => {
    if (autoDetectRef.current) return;
    stoppedRef.current = false;
    setDetectionActive(true);
    setStatus({ type: "info", message: "Position your face in the frame..." });
    setTimeout(() => {
      autoDetectRef.current = setInterval(async () => {
        if (!processingRef.current && !stoppedRef.current) {
          await handleFaceDetect();
        }
      }, 2000);
    }, 1000);
  };

  const stopDetection = () => {
    if (autoDetectRef.current) {
      clearInterval(autoDetectRef.current);
      autoDetectRef.current = null;
    }
    stoppedRef.current = true;
    setDetectionActive(false);
  };

  const handleFaceDetect = async () => {
    if (
      !videoRef.current ||
      !canvasRef.current ||
      processingRef.current ||
      stoppedRef.current
    )
      return;
    const video = videoRef.current;
    if (
      video.readyState !== 4 ||
      !video.videoWidth ||
      !video.videoHeight ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    )
      return;

    processingRef.current = true;
    setFaceChecking(true);
    let blobUrl = null;

    try {
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setStatus({
          type: "error",
          message: "Camera canvas error. Please refresh.",
        });
        return;
      }
      ctx.drawImage(video, 0, 0);

      const currentDetection = await faceapi
        .detectSingleFace(
          canvas,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 320,
            scoreThreshold: 0.5,
          })
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!currentDetection) {
        setStatus({
          type: "info",
          message: "No face detected. Look directly at the camera.",
        });
        return;
      }
      if (currentDetection.detection.score < 0.6) {
        setStatus({
          type: "info",
          message: "Face unclear. Improve lighting or move closer.",
        });
        return;
      }

      let userData;
      try {
        const response = await instance.get(
          `/hrms/v1/PunchControl/employee/${employeeId}`
        );
        userData = response?.data?.data ?? response?.data;
      } catch {
        setStatus({
          type: "error",
          message: "Failed to fetch your registered face. Contact admin.",
        });
        return;
      }

      if (!userData || !userData.faceImage) {
        setStatus({
          type: "error",
          message:
            "No face image registered for this employee. Contact admin.",
        });
        return;
      }

      let imagePath = userData.faceImage;
      try {
        const parsed = new URL(imagePath);
        imagePath = parsed.pathname + (parsed.search || "");
      } catch {
        if (!imagePath.startsWith("/")) imagePath = `/${imagePath}`;
      }

      try {
        const imgResponse = await instance.get(
          `${imagePath}?t=${Date.now()}`,
          { responseType: "blob" }
        );
        blobUrl = URL.createObjectURL(imgResponse.data);
      } catch {
        try {
          let fallbackUrl = userData.faceImage;
          if (fallbackUrl.startsWith("/"))
            fallbackUrl = `${BASE_URL}${fallbackUrl}`;
          const storedImgFallback = await faceapi.fetchImage(
            `${fallbackUrl}?t=${Date.now()}`
          );
          const fallbackDetection = await faceapi
            .detectSingleFace(
              storedImgFallback,
              new faceapi.TinyFaceDetectorOptions({
                inputSize: 320,
                scoreThreshold: 0.5,
              })
            )
            .withFaceLandmarks()
            .withFaceDescriptor();
          if (!fallbackDetection) {
            setStatus({
              type: "error",
              message:
                "Registered face image is unclear. Please re-register via admin.",
            });
            return;
          }
          const dist = faceapi.euclideanDistance(
            currentDetection.descriptor,
            fallbackDetection.descriptor
          );
          await handleMatchResult(dist);
          return;
        } catch {
          setStatus({
            type: "error",
            message:
              "Could not load your registered face image. Contact admin.",
          });
          return;
        }
      }

      const storedImg = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = blobUrl;
      });

      const storedDetection = await faceapi
        .detectSingleFace(
          storedImg,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 320,
            scoreThreshold: 0.5,
          })
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!storedDetection) {
        setStatus({
          type: "error",
          message:
            "Registered face image is unclear. Please re-register via admin.",
        });
        return;
      }

      const distance = faceapi.euclideanDistance(
        currentDetection.descriptor,
        storedDetection.descriptor
      );
      console.log("Face distance:", distance);
      await handleMatchResult(distance);
    } catch (err) {
      console.error("Face detect error:", err);
      setStatus({
        type: "error",
        message: err?.message || "Face verification failed. Please try again.",
      });
    } finally {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      processingRef.current = false;
      setFaceChecking(false);
    }
  };

  // ── Auto-resolve punch type from today's records ──────────────────────────
  const resolvePunchType = async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const response = await instance.get(
        `/AttendancePunch/industry/${industryId}/date/${today}/all`
      );

      const records = response?.data?.data ?? response?.data ?? [];
      const arr = Array.isArray(records) ? records : [];

      // Filter to this employee, sort ascending by punchDateTime
      const myPunches = arr
        .filter((r) => Number(r.employeeId) === Number(employeeId))
        .sort((a, b) => new Date(a.punchDateTime) - new Date(b.punchDateTime));

      if (myPunches.length === 0) return "IN"; // No punches today → always IN

      const lastPunch = myPunches[myPunches.length - 1];
      return lastPunch.punchType === "IN" ? "OUT" : "IN"; // Toggle
    } catch (err) {
      console.warn(
        "Could not resolve punch type from API, falling back to URL param:",
        err
      );
      return punchTypeFromUrl; // Graceful fallback
    }
  };

  const handleMatchResult = async (distance) => {
    const THRESHOLD = 0.45;
    if (distance <= THRESHOLD) {
      stopDetection();
      if (punchingRef.current) return;
      punchingRef.current = true;
      setPunching(true);
      setStatus({
        type: "info",
        message: "Face verified! Resolving punch type...",
      });

      try {
        const resolvedPunchType = await resolvePunchType();
        console.log("Resolved punch type:", resolvedPunchType);

        // ✅ Update heading + toast state immediately after resolving
        setResolvedPunchOut(resolvedPunchType === "OUT");
        setFinalPunchType(resolvedPunchType);

        setStatus({
          type: "info",
          message: "Face verified! Recording punch...",
        });

        const now = new Date().toISOString();
        const payload = {
          industryId,
          employeeId,
          punchDate: now,
          punchDateTime: now,
          punchType: resolvedPunchType,
          source: "face",
        };

        console.log("Punch Payload:", payload);
        const response = await instance.post("/AttendancePunch", payload);
        console.log("Punch Success:", response.data);

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }

        setStatus({
          type: "success",
          message: `Face verified! Punched ${resolvedPunchType === "OUT" ? "Out" : "In"} successfully.`,
        });
        setShowSuccess(true);
      } catch (punchErr) {
        console.error("FULL PUNCH ERROR:", punchErr);
        console.log("Status Code:", punchErr?.response?.status);
        console.log("Response Data:", punchErr?.response?.data);
        console.log("Message:", punchErr?.message);
        let errorMessage = "Face matched but punch failed.";
        if (punchErr?.response?.data?.message)
          errorMessage = punchErr.response.data.message;
        else if (punchErr?.message) errorMessage = punchErr.message;
        alert(`Punch Failed\n\n${errorMessage}`);
        setStatus({ type: "error", message: errorMessage });
      } finally {
        punchingRef.current = false;
        setPunching(false);
      }
    } else {
      setStatus({
        type: "error",
        message: "Face not matched. Please try again.",
      });
    }
  };

  // ✅ Re-fetches punch state on every retry so heading toggles correctly
  const handleRetry = async () => {
    setStatus({ type: "info", message: "Position your face in the frame..." });
    processingRef.current = false;
    punchingRef.current = false;
    setPunching(false);
    setShowSuccess(false);

    // Re-resolve so heading reflects actual next punch direction
    const nextType = await resolvePunchType();
    setResolvedPunchOut(nextType === "OUT");
    setFinalPunchType(nextType);

    startAutoDetection();
  };

  const getHeaderStatus = () => {
    if (punching)
      return {
        label: "Recording...",
        color: "#fbbf24",
        bg: "rgba(251,191,36,0.1)",
        border: "rgba(251,191,36,0.2)",
        dot: "#f59e0b",
      };
    if (faceChecking)
      return {
        label: "Scanning",
        color: "#93c5fd",
        bg: "rgba(59,130,246,0.08)",
        border: "rgba(59,130,246,0.18)",
        dot: "#3b82f6",
      };
    if (status?.type === "success")
      return {
        label: finalPunchType === "OUT" ? "Punched out" : "Punched in",
        color: "#4ade80",
        bg: "rgba(34,197,94,0.08)",
        border: "rgba(34,197,94,0.2)",
        dot: "#22c55e",
      };
    if (status?.type === "error")
      return {
        label: "Face not matched",
        color: "#f87171",
        bg: "rgba(239,68,68,0.08)",
        border: "rgba(239,68,68,0.2)",
        dot: "#ef4444",
      };
    if (detectionActive)
      return {
        label: "Scanning",
        color: "#93c5fd",
        bg: "rgba(59,130,246,0.08)",
        border: "rgba(59,130,246,0.18)",
        dot: "#3b82f6",
      };
    return {
      label: "Initialising",
      color: "#6b7280",
      bg: "rgba(255,255,255,0.04)",
      border: "rgba(255,255,255,0.1)",
      dot: "#6b7280",
    };
  };

  const hStatus = getHeaderStatus();

  // ── Success screen ──────────────────────────────────────────────────────────
  if (showSuccess) {
    const successIsPunchOut = finalPunchType === "OUT";
    return (
      <div
        style={{
          fontFamily: "'DM Sans', sans-serif",
          minHeight: "100dvh",
          background: "#0a0a0f",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          padding: "32px 24px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 88,
            height: 88,
            borderRadius: "50%",
            background: successIsPunchOut
              ? "rgba(251,191,36,0.1)"
              : "rgba(34,197,94,0.12)",
            border: `2px solid ${successIsPunchOut ? "rgba(251,191,36,0.4)" : "rgba(34,197,94,0.4)"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="38"
            height="38"
            viewBox="0 0 24 24"
            fill="none"
            stroke={successIsPunchOut ? "#fbbf24" : "#22c55e"}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: "#f8f8fc",
            }}
          >
            Attendance Recorded
          </div>
          <div
            style={{
              fontSize: 14,
              color: "#6b7280",
              lineHeight: 1.6,
              maxWidth: 280,
            }}
          >
            Your face was verified and attendance has been saved successfully.
          </div>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: successIsPunchOut
              ? "rgba(251,191,36,0.1)"
              : "rgba(34,197,94,0.1)",
            border: `1px solid ${successIsPunchOut ? "rgba(251,191,36,0.25)" : "rgba(34,197,94,0.25)"}`,
            borderRadius: 20,
            padding: "10px 20px",
            fontSize: 13,
            fontWeight: 600,
            color: successIsPunchOut ? "#fbbf24" : "#4ade80",
          }}
        >
          <div
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: successIsPunchOut ? "#f59e0b" : "#22c55e",
            }}
          />
          {successIsPunchOut
            ? "Punched Out Successfully"
            : "Punched In Successfully"}
        </div>

        <div style={{ fontSize: 12, color: "#4b5563", marginTop: 4 }}>
          e2o HRMS
        </div>

        <div
          style={{
            fontSize: 12,
            color: "#374151",
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 8,
            padding: "10px 18px",
            marginTop: 8,
          }}
        >
          You can now close this tab.
        </div>
      </div>
    );
  }

  // ── Main UI ─────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap');

        html { height: 100%; }
        body { height: 100%; overflow: hidden; }

        .mcd-root {
          font-family: 'DM Sans', sans-serif;
          height: 100dvh;
          background: #0a0a0f;
          color: #e8e8ee;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        /* ── Header ── */
        .mcd-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          height: 56px;
          flex-shrink: 0;
          border-bottom: 1px solid rgba(255,255,255,0.07);
          background: rgba(10,10,15,0.98);
          z-index: 10;
        }
        .mcd-logo { display: flex; align-items: center; gap: 10px; }
        .mcd-logo-dot {
          width: 8px; height: 8px; border-radius: 50%; background: #3b82f6;
          animation: mcd-pulse 2s ease-in-out infinite;
        }
        @keyframes mcd-pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
        .mcd-logo-text { font-size: 15px; font-weight: 600; letter-spacing: -0.02em; color: #f0f0f5; }
        .mcd-header-pill {
          display: flex; align-items: center; gap: 6px;
          border-radius: 20px; padding: 5px 13px;
          font-size: 11px; font-weight: 500; letter-spacing: 0.04em;
          transition: background 0.3s, border-color 0.3s, color 0.3s;
          white-space: nowrap;
        }
        .mcd-header-dot {
          width: 6px; height: 6px; border-radius: 50%;
          animation: mcd-pulse 1.5s ease-in-out infinite;
        }

        /* ── Body ── */
        .mcd-body {
          flex: 1;
          display: flex;
          overflow: hidden;
          min-height: 0;
        }

        /* ── Camera panel ── */
        .mcd-camera-panel {
          position: relative;
          flex: 1;
          overflow: hidden;
          background: #000;
        }
        .mcd-video {
          width: 100%; height: 100%; object-fit: cover;
          display: block; transform: scaleX(-1);
        }
        .mcd-corner {
          position: absolute; width: 26px; height: 26px;
          z-index: 4; pointer-events: none; transition: border-color 0.4s ease;
        }
        .mcd-corner-tl { top: 16px; left: 16px; border-top: 2px solid rgba(59,130,246,0.75); border-left: 2px solid rgba(59,130,246,0.75); border-radius: 4px 0 0 0; }
        .mcd-corner-tr { top: 16px; right: 16px; border-top: 2px solid rgba(59,130,246,0.75); border-right: 2px solid rgba(59,130,246,0.75); border-radius: 0 4px 0 0; }
        .mcd-corner-bl { bottom: 16px; left: 16px; border-bottom: 2px solid rgba(59,130,246,0.75); border-left: 2px solid rgba(59,130,246,0.75); border-radius: 0 0 0 4px; }
        .mcd-corner-br { bottom: 16px; right: 16px; border-bottom: 2px solid rgba(59,130,246,0.75); border-right: 2px solid rgba(59,130,246,0.75); border-radius: 0 0 4px 0; }
        .mcd-corner.success { border-color: rgba(34,197,94,0.85) !important; }
        .mcd-corner.error   { border-color: rgba(239,68,68,0.85) !important; }
        .mcd-scanline {
          position: absolute; left: 0; right: 0; height: 2px;
          background: linear-gradient(90deg, transparent, rgba(59,130,246,0.5), transparent);
          animation: mcd-scan 3s ease-in-out infinite; z-index: 3; pointer-events: none;
        }
        .mcd-scanline.hidden { display: none; }
        @keyframes mcd-scan { 0%{top:10%;opacity:0} 10%{opacity:1} 90%{opacity:1} 100%{top:90%;opacity:0} }
        .mcd-camera-overlay {
          position: absolute; inset: 0; display: flex; flex-direction: column;
          justify-content: space-between; padding: 14px; pointer-events: none; z-index: 5;
        }
        .mcd-live-badge {
          display: inline-flex; align-items: center; gap: 5px;
          background: rgba(0,0,0,0.6);
          border: 1px solid rgba(255,255,255,0.1); border-radius: 20px;
          padding: 4px 10px; font-size: 11px; font-weight: 600;
          letter-spacing: 0.06em; text-transform: uppercase; color: #f0f0f5;
        }
        .mcd-live-dot { width: 6px; height: 6px; border-radius: 50%; background: #22c55e; animation: mcd-pulse 1.5s ease-in-out infinite; }
        .mcd-live-dot.checking { background: #f59e0b; }
        .mcd-cam-bottom { display: flex; justify-content: space-between; align-items: flex-end; }
        .mcd-cam-label {
          font-family: 'DM Mono', monospace; font-size: 10px;
          color: rgba(255,255,255,0.35); background: rgba(0,0,0,0.4);
          padding: 3px 8px; border-radius: 4px;
        }
        .mcd-flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 6; }
        .mcd-flash.active { animation: mcd-flash 0.3s ease-out forwards; }
        @keyframes mcd-flash { 0%{opacity:0.7} 100%{opacity:0} }

        /* ── Info panel ── */
        .mcd-info-panel {
          width: 400px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          background: #0d0d14;
          border-left: 1px solid rgba(255,255,255,0.07);
          overflow-y: auto;
          overscroll-behavior: contain;
        }
        .mcd-info-inner {
          padding: 40px 36px;
          display: flex;
          flex-direction: column;
          gap: 28px;
          min-height: 100%;
          justify-content: center;
        }
        .mcd-title { font-size: 32px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.15; color: #f8f8fc; }
        .mcd-title span { color: #3b82f6; }
        .mcd-subtitle { margin-top: 10px; font-size: 14px; color: #6b7280; line-height: 1.65; }
        .mcd-steps { display: flex; flex-direction: column; gap: 14px; }
        .mcd-step { display: flex; align-items: flex-start; gap: 12px; }
        .mcd-step-num {
          width: 26px; height: 26px; border-radius: 50%; flex-shrink: 0;
          border: 1px solid rgba(59,130,246,0.3); background: rgba(59,130,246,0.07);
          color: #3b82f6; font-size: 11px; font-weight: 600;
          display: flex; align-items: center; justify-content: center; margin-top: 1px;
        }
        .mcd-step-text { font-size: 13.5px; color: #9ca3af; line-height: 1.5; }
        .mcd-step-text strong { color: #d1d5db; font-weight: 500; }

        /* ── Detection status card ── */
        .mcd-detect-card {
          border-radius: 12px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          overflow: hidden;
        }
        .mcd-detect-top {
          display: flex; align-items: center; gap: 12px;
          padding: 14px 16px;
        }
        .mcd-detect-ring {
          width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0;
          border: 2px solid rgba(59,130,246,0.4);
          display: flex; align-items: center; justify-content: center;
        }
        .mcd-detect-ring.scanning { animation: mcd-ring-pulse 1.5s ease-in-out infinite; }
        .mcd-detect-ring.success { border-color: #22c55e; }
        .mcd-detect-ring.error   { border-color: #ef4444; }
        @keyframes mcd-ring-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(59,130,246,0.4)} 50%{box-shadow:0 0 0 6px rgba(59,130,246,0)} }
        .mcd-detect-ring-dot { width: 10px; height: 10px; border-radius: 50%; background: #3b82f6; animation: mcd-pulse 1.2s ease-in-out infinite; }
        .mcd-detect-ring-dot.success { background: #22c55e; animation: none; }
        .mcd-detect-ring-dot.error   { background: #ef4444; animation: none; }
        .mcd-detect-main { font-size: 14px; font-weight: 500; color: #d1d5db; }
        .mcd-detect-sub  { font-size: 12px; color: #6b7280; margin-top: 2px; }

        /* ── Status message ── */
        .mcd-status-msg {
          display: flex; align-items: center; gap: 8px;
          padding: 11px 16px;
          border-top: 1px solid rgba(255,255,255,0.06);
          font-size: 13px; font-weight: 500;
          animation: mcd-fadein 0.2s ease;
        }
        @keyframes mcd-fadein { from{opacity:0;transform:translateY(4px)} to{opacity:1} }
        .mcd-status-msg.success { color: #4ade80; }
        .mcd-status-msg.error   { color: #f87171; }
        .mcd-status-msg.info    { color: #93c5fd; }

        /* ── Retry button ── */
        .mcd-retry-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          padding: 13px 24px; background: transparent; color: #3b82f6;
          font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 600;
          border: 1px solid rgba(59,130,246,0.4); border-radius: 10px;
          cursor: pointer; transition: all 0.15s; width: 100%;
        }
        .mcd-retry-btn:hover { background: rgba(59,130,246,0.08); border-color: rgba(59,130,246,0.65); }
        .mcd-retry-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        /* ── Footer ── */
        .mcd-footer {
          display: flex; align-items: center; justify-content: center; gap: 5px;
          padding: 12px 24px; flex-shrink: 0;
          border-top: 1px solid rgba(255,255,255,0.06);
          background: rgba(10,10,15,0.9); font-size: 12px; color: #374151;
        }
        .mcd-footer-heart { color: #ef4444; font-size: 13px; display: inline-block; animation: mcd-heartbeat 1.4s ease-in-out infinite; }
        @keyframes mcd-heartbeat { 0%,100%{transform:scale(1)} 14%{transform:scale(1.3)} 28%{transform:scale(1)} 42%{transform:scale(1.15)} 56%{transform:scale(1)} }
        .mcd-footer-brand { font-weight: 600; color: #6b7280; letter-spacing: 0.04em; }

        /* ── Mobile layout (≤ 768px) ── */
        @media (max-width: 768px) {
          .mcd-header { padding: 0 16px; height: 52px; }
          .mcd-logo-text { font-size: 14px; }
          .mcd-body { flex-direction: column; overflow: hidden; }
          .mcd-camera-panel {
            flex: none;
            height: 56vw;
            min-height: 220px;
            max-height: 340px;
            width: 100%;
            border-left: none;
            border-bottom: 1px solid rgba(255,255,255,0.07);
          }
          .mcd-info-panel {
            width: 100%;
            flex: 1;
            border-left: none;
            border-top: none;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior: contain;
          }
          .mcd-info-inner {
            padding: 24px 20px 28px;
            gap: 20px;
            justify-content: flex-start;
            min-height: auto;
          }
          .mcd-title { font-size: 24px; }
          .mcd-subtitle { font-size: 13px; }
        }

        @media (max-width: 420px) {
          .mcd-camera-panel { height: 68vw; max-height: 300px; }
          .mcd-header-pill { font-size: 10px; padding: 4px 10px; }
        }

        /* ── Tablet (769–1024px) ── */
        @media (min-width: 769px) and (max-width: 1024px) {
          .mcd-info-panel { width: 320px; }
          .mcd-info-inner { padding: 32px 28px; gap: 24px; }
          .mcd-title { font-size: 26px; }
        }
      `}</style>

      <div className="mcd-root">
        {/* ── Header ── */}
        <header className="mcd-header">
          <div className="mcd-logo">
            <div className="mcd-logo-dot" />
            <span className="mcd-logo-text">e2o HRMS Payroll</span>
          </div>
        </header>

        {/* ── Body ── */}
        <div className="mcd-body">
          {/* Camera panel */}
          <div className="mcd-camera-panel">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="mcd-video"
              onPlay={() => setCameraReady(true)}
            />
            {["tl", "tr", "bl", "br"].map((pos) => (
              <div
                key={pos}
                className={`mcd-corner mcd-corner-${pos} ${
                  status?.type === "success"
                    ? "success"
                    : status?.type === "error"
                      ? "error"
                      : ""
                }`}
              />
            ))}
            <div
              className={`mcd-scanline ${status?.type === "success" ? "hidden" : ""}`}
            />
            <div className={`mcd-flash ${faceChecking ? "active" : ""}`} />
            <div className="mcd-camera-overlay">
              <div>
                <div className="mcd-live-badge">
                  <div
                    className={`mcd-live-dot ${faceChecking ? "checking" : ""}`}
                  />
                  {faceChecking ? "Scanning" : punching ? "Punching" : "Live"}
                </div>
              </div>
              <div className="mcd-cam-bottom">
                <span className="mcd-cam-label">FRONT CAM</span>
              </div>
            </div>
          </div>

          {/* Info panel */}
          <div className="mcd-info-panel">
            <div className="mcd-info-inner">
              <div>
                {/* ✅ Uses resolvedPunchOut (live state) instead of frozen isPunchOut */}
                <h1 className="mcd-title">
                  {resolvedPunchOut ? "Punch" : "Verify your "}
                  <span>{resolvedPunchOut ? "Out" : "identity"}</span>
                </h1>
                <p className="mcd-subtitle">
                  Automatic face detection is running. Position your face
                  clearly in the frame — no button needed.
                </p>

                {/* Detection status card */}
                <div className="mcd-detect-card">
                  <div className="mcd-detect-top">
                    <div
                      className={`mcd-detect-ring ${
                        faceChecking || punching
                          ? "scanning"
                          : status?.type === "success"
                            ? "success"
                            : status?.type === "error"
                              ? "error"
                              : "scanning"
                      }`}
                    >
                      <div
                        className={`mcd-detect-ring-dot ${
                          status?.type === "success"
                            ? "success"
                            : status?.type === "error"
                              ? "error"
                              : ""
                        }`}
                      />
                    </div>
                    <div>
                      <div className="mcd-detect-main">
                        {punching
                          ? "Recording punch..."
                          : faceChecking
                            ? "Detecting face..."
                            : status?.type === "success"
                              ? finalPunchType === "OUT"
                                ? "Punched Out"
                                : "Punched In"
                              : detectionActive
                                ? "Scanning for face"
                                : "Initialising..."}
                      </div>
                      <div className="mcd-detect-sub">
                        {punching
                          ? "Saving attendance record"
                          : faceChecking
                            ? "Comparing with registered photo"
                            : status?.type === "success"
                              ? "Attendance recorded successfully"
                              : "Auto-detection active"}
                      </div>
                    </div>
                  </div>

                  {status && (
                    <div className={`mcd-status-msg ${status.type}`}>
                      {status.type === "success" ? (
                        <svg
                          width="14"
                          height="14"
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
                          width="14"
                          height="14"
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

              {(status?.type === "success" || status?.type === "error") &&
                !detectionActive && (
                  <button
                    className="mcd-retry-btn"
                    onClick={handleRetry}
                    disabled={punching}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="23 4 23 10 17 10" />
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                    Try Again
                  </button>
                )}

              <div className="mcd-steps">
                {[
                  [
                    "Allow camera access",
                    "when your browser requests permission.",
                  ],
                  [
                    "Centre your face",
                    "within the viewfinder brackets in good lighting.",
                  ],
                  [
                    "Hold still",
                    "— detection runs automatically every 2 seconds.",
                  ],
                ].map(([bold, rest], i) => (
                  <div className="mcd-step" key={i}>
                    <div className="mcd-step-num">{i + 1}</div>
                    <div className="mcd-step-text">
                      <strong>{bold}</strong> {rest}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer className="mcd-footer">
          Made with <span className="mcd-footer-heart">&#9829;</span> by{" "}
          <span className="mcd-footer-brand">e2o</span>
        </footer>
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }} />
    </>
  );
}

export default MobileCamDetection;