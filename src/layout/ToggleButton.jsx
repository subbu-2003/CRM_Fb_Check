import React, { useState, useEffect, useRef } from "react";
import { Switch, message, Modal, Button } from "antd";
import { CameraOutlined } from "@ant-design/icons";
import * as faceapi from "face-api.js";
import instance, { BASE_URL } from "../Axios";
import { QRCodeCanvas } from "qrcode.react";

const ToggleButton = () => {
  const [punchedIn, setPunchedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  // ── PunchControl settings for this employee ──
  const [faceEnabled, setFaceEnabled] = useState(false);
  const [allowPunch, setAllowPunch] = useState(false);

  // ── Face modal state ──
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [faceChecking, setFaceChecking] = useState(false);
  const [knownFaces, setKnownFaces] = useState([]);

  // ── Choice + QR modal state ──
  const [choiceModalOpen, setChoiceModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const autoDetectRef = useRef(null);
  const processingRef = useRef(false);
  const sessionId = useRef(crypto.randomUUID());
  const pollRef = useRef(null);

  // ── Fix: track real punchedIn value in a ref to avoid stale closures ──
  const punchedInRef = useRef(false);

  const industryId = Number(localStorage.getItem("industryId")) || 0;
  const employeeId = Number(localStorage.getItem("employeeId")) || 0;
  const token = localStorage.getItem("token") || "";

  // ── Safe setPunchedIn: keeps ref in sync ──────────────────
  const setPunchedInSynced = (val) => {
    punchedInRef.current = val;
    setPunchedIn(val);
  };

  // ── Polling helpers ────────────────────────────────────────
  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const startPolling = () => {
    stopPolling();

    // Capture punch state at the moment polling starts (QR modal just opened)
    // This avoids the stale closure bug — if already punched in, don't fire success
    const wasAlreadyPunchedIn = punchedInRef.current;

    pollRef.current = setInterval(async () => {
      try {
        const res = await instance.get(
          `/AttendancePunch/timer?employeeId=${employeeId}&industryId=${industryId}`,
        );
        const data = res.data;

        // Only treat as a NEW punch if it wasn't already running when QR opened
        // In startPolling(), replace the success block:

        if (data.isRunning !== wasAlreadyPunchedIn) {
          stopPolling();
          setQrModalOpen(false);
          fetchTimer();
          // ✅ Use the new state from the response, not a hardcoded direction
          message.success(
            data.isRunning
              ? "Face verified on mobile — Punched In!"
              : "Face verified on mobile — Punched Out!",
          );
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 2000);
  };

  // start/stop polling when QR modal opens/closes
  useEffect(() => {
    if (qrModalOpen) {
      startPolling();
    } else {
      stopPolling();
    }
    return () => stopPolling();
  }, [qrModalOpen]);

  // ── Timer helpers ──────────────────────────────────────────
  const startTimer = () => {
    stopTimer();
    timerRef.current = setInterval(() => setElapsed((p) => p + 1), 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const pad = (v) => String(v).padStart(2, "0");
  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;

  // ── Fetch timer from backend ───────────────────────────────
  const fetchTimer = async () => {
    try {
      const res = await instance.get(
        `/AttendancePunch/timer?employeeId=${employeeId}&industryId=${industryId}`,
      );
      const data = res.data;
      setElapsed(data.totalSeconds || 0);
      setPunchedInSynced(data.isRunning);
      if (data.isRunning) startTimer();
      else stopTimer();
    } catch (err) {
      console.error("Timer API error:", err);
    }
  };

  // ── Fetch PunchControl settings for this employee ──────────
  const fetchPunchControl = async () => {
    try {
      const res = await instance.get(
        `/hrms/v1/PunchControl/employee/${employeeId}`,
      );
      const control = res.data?.data ?? res.data;
      if (control && control.punchControl_ID > 0) {
        setFaceEnabled(Boolean(control.face));
        setAllowPunch(Boolean(control.allowPunch));
      } else {
        setFaceEnabled(false);
        setAllowPunch(false);
      }
    } catch (err) {
      console.warn("PunchControl not found for employee", employeeId);
      setFaceEnabled(false);
      setAllowPunch(false);
    }
  };

  // ── Load face-api models ───────────────────────────────────
  const loadFaceModels = async () => {
    try {
      if (modelsLoaded) return;
      const MODEL_URL = "/models";
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
      setModelsLoaded(true);
    } catch (err) {
      console.error("Face model load error:", err);
    }
  };

  const preloadKnownFaces = async () => {
    try {
      const res = await instance.get("/Camera/GetAll");
      const registeredFaces = res.data || [];
      const loadedFaces = [];
      for (const item of registeredFaces) {
        try {
          const img = await faceapi.fetchImage(item.photo);
          const detection = await faceapi
            .detectSingleFace(
              img,
              new faceapi.TinyFaceDetectorOptions({
                inputSize: 128,
                scoreThreshold: 0.4,
              }),
            )
            .withFaceLandmarks()
            .withFaceDescriptor();
          if (detection) {
            loadedFaces.push({ id: item.id, descriptor: detection.descriptor });
          }
        } catch (err) {
          console.log("Face preload skipped:", item.id);
        }
      }
      setKnownFaces(loadedFaces);
      console.log("✅ Known faces loaded:", loadedFaces.length);
    } catch (err) {
      console.error("Preload faces error:", err);
    }
  };

  // ── Init ───────────────────────────────────────────────────
  const backgroundPollRef = useRef(null);

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchTimer(), fetchPunchControl()]);
      setInitializing(false);
    };
    init();

    // ── Background sync: re-fetch timer every 10s so any punch method reflects ──
    backgroundPollRef.current = setInterval(() => {
      fetchTimer();
    }, 10000);

    return () => {
      stopTimer();
      if (backgroundPollRef.current) {
        clearInterval(backgroundPollRef.current);
        backgroundPollRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const refreshPunchControl = () => fetchPunchControl();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") fetchTimer();
    };
    window.addEventListener("punch-control-updated", refreshPunchControl);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("punch-control-updated", refreshPunchControl);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // ── Load face models when faceEnabled becomes true ─────────
  useEffect(() => {
    const initFace = async () => {
      if (faceEnabled) {
        await loadFaceModels();
        await preloadKnownFaces();
      }
    };
    initFace();
  }, [faceEnabled]);

  // ── Normal toggle punch (no face) ─────────────────────────
  const handlePunch = async () => {
    if (loading) return;
    const now = new Date().toISOString();
    const nextState = !punchedIn;
    setLoading(true);
    setPunchedInSynced(nextState);
    try {
      await instance.post("/AttendancePunch", {
        industryId,
        employeeId,
        punchDate: now,
        punchDateTime: now,
        punchType: nextState ? "IN" : "OUT",
        source: "website",
      });
      await fetchTimer();
      message.success(
        nextState ? "Punched In successfully" : "Punched Out successfully",
      );
    } catch (err) {
      console.error("Punch error:", err);
      setPunchedInSynced(!nextState);
      message.error("Punch failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Open desktop camera for face punch ─────────────────────
  const openFaceCamera = async () => {
    try {
      setFaceModalOpen(true);
      setFaceChecking(false);

      if (autoDetectRef.current) {
        clearInterval(autoDetectRef.current);
        autoDetectRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = stream;
        video.playsInline = true;
        video.muted = true;
        await video.play();

        setTimeout(() => {
          autoDetectRef.current = setInterval(async () => {
            if (!processingRef.current) {
              await handleFacePunch();
            }
          }, 2000);
        }, 1000);
      }
    } catch (error) {
      console.error("Camera Error:", error);
      message.error("Unable to access camera");
    }
  };

  const closeFaceCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (autoDetectRef.current) {
      clearInterval(autoDetectRef.current);
      autoDetectRef.current = null;
    }
    setFaceModalOpen(false);
  };

  // ── Face detect & punch (desktop) ─────────────────────────
  const handleFacePunch = async () => {
    if (!videoRef.current || !canvasRef.current || processingRef.current)
      return;

    processingRef.current = true;
    setFaceChecking(true);

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video.readyState !== 4 || !video.videoWidth || !video.videoHeight) {
        message.warning("Camera is still loading. Please wait…");
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        message.error(
          "Something went wrong with the camera. Please close and reopen.",
        );
        return;
      }
      ctx.drawImage(video, 0, 0);

      const currentDetection = await faceapi
        .detectSingleFace(
          canvas,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 320,
            scoreThreshold: 0.5,
          }),
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!currentDetection) {
        message.error("No face detected. Please look directly at the camera.");
        return;
      }

      if (currentDetection.detection.score < 0.6) {
        message.error("Face unclear. Improve lighting or move closer.");
        return;
      }

      let userData;
      try {
        const response = await instance.get(
          `/hrms/v1/PunchControl/employee/${employeeId}`,
        );
        userData = response?.data?.data ?? response?.data;
      } catch {
        message.error("Failed to fetch your registered face. Contact admin.");
        return;
      }

      if (!userData) {
        message.error("No face registration found. Contact admin.");
        return;
      }
      if (!userData.faceImage) {
        message.error("No face image registered. Please register first.");
        return;
      }

      let imageUrl = userData.faceImage;
      if (imageUrl.startsWith("/")) imageUrl = `${BASE_URL}${imageUrl}`;
      imageUrl = `${imageUrl}?t=${Date.now()}`;

      let storedDetection;
      try {
        const storedImg = await faceapi.fetchImage(imageUrl);
        storedDetection = await faceapi
          .detectSingleFace(
            storedImg,
            new faceapi.TinyFaceDetectorOptions({
              inputSize: 320,
              scoreThreshold: 0.5,
            }),
          )
          .withFaceLandmarks()
          .withFaceDescriptor();
      } catch {
        message.error(
          "Could not load your registered face image. Contact admin.",
        );
        return;
      }

      if (!storedDetection) {
        message.error(
          "Registered face image is unclear. Please re-register via admin.",
        );
        return;
      }

      const distance = faceapi.euclideanDistance(
        currentDetection.descriptor,
        storedDetection.descriptor,
      );
      console.log("Face distance:", distance);

      const FACE_MATCH_THRESHOLD = 0.45;

      if (distance <= FACE_MATCH_THRESHOLD) {
        const now = new Date().toISOString();
        await instance.post("/AttendancePunch", {
          industryId,
          employeeId,
          punchDate: now,
          punchDateTime: now,
          punchType: "IN",
          source: "face",
        });
        closeFaceCamera();
        await fetchTimer();
        message.success("Face verified — Punched In successfully!");
      } else {
        if (distance > 0.7) {
          message.error(
            "Face not recognized at all. Are you the right person?",
          );
        } else if (distance > 0.55) {
          message.error(
            "Face partially matched but not close enough. Try better lighting.",
          );
        } else {
          message.error("Face not matched closely enough. Please try again.");
        }
      }
    } catch (err) {
      console.error("Face punch error:", err);
      message.error(
        err?.response?.data?.message ||
          err?.message ||
          "Face verification failed. Please try again.",
      );
    } finally {
      processingRef.current = false;
      setFaceChecking(false);
    }
  };

  // ── Nothing to show while loading ─────────────────────────
  if (initializing) {
    return <span style={{ fontSize: 13, color: "#888" }}>Loading...</span>;
  }

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* ── Timer ── */}
        <span
          style={{
            fontSize: 22,
            fontWeight: 700,
            fontFamily: "monospace",
            letterSpacing: 1,
          }}
        >
          {pad(h)}
          <span style={{ fontSize: 14, marginRight: 2 }}>h</span>:{pad(m)}
          <span style={{ fontSize: 14, marginRight: 2 }}>m</span>:{pad(s)}
          <span style={{ fontSize: 14 }}>s</span>
        </span>

        {/* ── Toggle switch ── */}
        <Switch
          checked={punchedIn}
          loading={loading}
          onChange={handlePunch}
          style={{ backgroundColor: punchedIn ? "#52c41a" : "#ff4d4f" }}
        />

        {/* ── Camera icon (only if face = ON) ── */}
        {faceEnabled && (
          <Button
            onClick={() => setChoiceModalOpen(true)}
            title="Face Punch"
            shape="circle"
            style={{
              width: 38,
              height: 38,
              minWidth: 38,
              borderRadius: "50%",
              border: "none",
              background: punchedIn
                ? "linear-gradient(135deg, #52c41a 0%, #389e0d 100%)"
                : "linear-gradient(135deg, #1677ff 0%, #0958d9 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.25s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.08)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            <CameraOutlined style={{ fontSize: 21, color: "#fff" }} />
          </Button>
        )}
      </div>

      {/* ── Choice Modal ── */}
      <Modal
        open={choiceModalOpen}
        onCancel={() => setChoiceModalOpen(false)}
        footer={null}
        centered
        width={360}
        title="Choose Camera Mode"
      >
        <div
          style={{
            display: "flex",
            gap: 16,
            justifyContent: "center",
            padding: "16px 0",
          }}
        >
          <Button
            type="primary"
            onClick={() => {
              setChoiceModalOpen(false);
              openFaceCamera();
            }}
          >
            Desktop Camera
          </Button>
          <Button
            onClick={() => {
              setChoiceModalOpen(false);
              // Snapshot current punch state just before opening QR modal
              // startPolling() will read punchedInRef.current at that exact moment
              setQrModalOpen(true);
            }}
          >
            Mobile Camera
          </Button>
        </div>
      </Modal>

      {/* ── Desktop Face Detection Modal ── */}
      <Modal
        open={faceModalOpen}
        onCancel={closeFaceCamera}
        footer={null}
        centered
        width={600}
        title="Face Punch In"
        destroyOnClose
      >
        <div style={{ textAlign: "center" }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: "100%", borderRadius: 10, transform: "scaleX(-1)" }}
          />
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div
            style={{
              marginTop: 18,
              textAlign: "center",
              color: "#1677ff",
              fontWeight: 600,
              fontSize: 15,
            }}
          >
            {faceChecking
              ? "Detecting Face..."
              : "Position your face inside camera"}
          </div>
        </div>
      </Modal>

      {/* ── QR Modal for Mobile Camera ── */}
      <Modal
        open={qrModalOpen}
        onCancel={() => {
          setQrModalOpen(false);
          stopPolling();
        }}
        footer={null}
        title="Mobile Face Punch"
        centered
        width={400}
        destroyOnClose
      >
        <div style={{ textAlign: "center", padding: 16 }}>
          <QRCodeCanvas
            value={`${window.location.origin}/mobilecam-detection?sessionId=${sessionId.current}&empId=${employeeId}&industryId=${industryId}&token=${encodeURIComponent(token)}`}
            size={220}
          />
          <p style={{ marginTop: 12, color: "#666", fontSize: 13 }}>
            Scan with your mobile to verify face
          </p>
          <p style={{ marginTop: 4, color: "#aaa", fontSize: 12 }}>
            This screen will update automatically once punch is recorded
          </p>
        </div>
      </Modal>
    </>
  );
};

export default ToggleButton;
