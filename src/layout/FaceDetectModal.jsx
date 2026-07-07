import { useEffect, useRef, useState } from "react";
import { Modal, Button, message } from "antd";
import { CheckCircleOutlined } from "@ant-design/icons";
import * as faceapi from "face-api.js";
import instance, { BASE_URL } from "../Axios";

/**
 * FaceDetectModal
 *
 * Opens webcam, detects live face, compares against the stored
 * faceImage for this employee from PunchControl records.
 * On match → calls onMatchSuccess() so parent can punch in.
 *
 * Props:
 *  - open            (bool)
 *  - onClose         (fn)
 *  - onMatchSuccess  (fn)   called when face matches
 *  - employeeId      (number)
 *  - industryId      (number)
 */
export default function FaceDetectModal({
  open,
  onClose,
  onMatchSuccess,
  employeeId,
  industryId,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // ── Stop camera stream ──────────────────────────────────────
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  // ── Init on open ────────────────────────────────────────────
  useEffect(() => {
    if (!open) {
      stopCamera();
      setScanning(false);
      setStatusMsg("");
      return;
    }

    const init = async () => {
      try {
        // Load models only once
        if (!faceapi.nets.tinyFaceDetector.isLoaded) {
          setStatusMsg("Loading face models...");
          const MODEL_URL = "/models";
          await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
          await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
          await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
        }
        setModelsLoaded(true);
        setStatusMsg("Starting camera...");

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setStatusMsg("Position your face and press Verify");
      } catch (err) {
        console.error("FaceDetectModal init error:", err);
        setStatusMsg("❌ Camera or model error. Please try again.");
      }
    };

    init();
    return () => stopCamera();
  }, [open]);

  const handleVerify = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setScanning(true);
    setStatusMsg("Detecting face...");

    try {
      // ================================
      // GET SESSION VALUES
      // ================================

      const industryId = localStorage.getItem("IndustryId");
      const employeeId = localStorage.getItem("EmployeeId");

      if (!industryId || !employeeId) {
        setStatusMsg("Session expired.");
        setScanning(false);
        return;
      }

      // ================================
      // CAPTURE LIVE IMAGE
      // ================================

      const canvas = canvasRef.current;

      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;

      const context = canvas.getContext("2d", {
        willReadFrequently: true,
      });

      if (!context) {
        setStatusMsg("Camera error");
        setScanning(false);
        return;
      }

      context.drawImage(videoRef.current, 0, 0);

      // ================================
      // LIVE FACE DETECTION
      // ================================

      const liveDetection = await faceapi
        .detectSingleFace(
          canvas,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 224,
            scoreThreshold: 0.5,
          }),
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!liveDetection) {
        setStatusMsg("❌ No face detected");
        setScanning(false);
        return;
      }

      // ================================
      // GET STORED FACE
      // ================================

      setStatusMsg("Fetching employee face...");

      const response = await instance.get(
        `/hrms/v1/PunchControl/GetByIndustryAndEmployee`,
        { params: { industryId, employeeId } },
      );
      const employee = response.data;

      if (!employee.faceImage) {
        setStatusMsg("❌ No stored face image");
        setScanning(false);
        return;
      }

      // ================================
      // LOAD STORED IMAGE
      // ================================

      let faceImageUrl = employee.faceImage;
      if (faceImageUrl.startsWith("/"))
        faceImageUrl = `${BASE_URL}${faceImageUrl}`;
      const storedImage = await faceapi.fetchImage(faceImageUrl);

      const storedDetection = await faceapi
        .detectSingleFace(
          storedImage,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 224,
            scoreThreshold: 0.5,
          }),
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!storedDetection) {
        setStatusMsg("❌ Stored face unreadable");
        setScanning(false);
        return;
      }

      // ================================
      // FACE COMPARISON
      // ================================

      const distance = faceapi.euclideanDistance(
        liveDetection.descriptor,
        storedDetection.descriptor,
      );

      console.log("Face Distance:", distance);

      // LOWER = BETTER MATCH
      // 0.4 = strict
      // 0.5 = normal
      // 0.6 = loose

      if (distance < 0.5) {
        setStatusMsg("✅ Face matched");

        stopCamera();

        // ================================
        // ALLOW ATTENDANCE
        // ================================

        setTimeout(() => {
          onMatchSuccess();
        }, 500);
      } else {
        setStatusMsg("❌ Face not correct");
        setScanning(false);
      }
    } catch (error) {
      console.error(error);

      setStatusMsg("Verification failed");

      setScanning(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        stopCamera();
        onClose();
      }}
      footer={null}
      centered
      width={480}
      title="Face Punch In"
      destroyOnClose
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Camera feed */}
        <div
          style={{
            width: "100%",
            height: 300,
            background: "#0f172a",
            borderRadius: 12,
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>

        {/* Hidden canvas for frame capture */}
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {/* Status message */}
        <p
          style={{
            textAlign: "center",
            fontWeight: 600,
            color: "#475569",
            margin: 0,
            minHeight: 22,
          }}
        >
          {statusMsg}
        </p>

        {/* Verify button */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Button
            type="primary"
            icon={<CheckCircleOutlined />}
            onClick={handleVerify}
            loading={scanning}
            disabled={!modelsLoaded || scanning}
          >
            Verify &amp; Punch In
          </Button>
        </div>
      </div>
    </Modal>
  );
}
