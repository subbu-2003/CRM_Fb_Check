// Camera.jsx
// ✅ npm install face-api.js

import { useEffect, useRef, useState } from "react";
import { Button, Dropdown, Space, Avatar, Tag, Modal, message } from "antd";
import { MoreOutlined, CameraOutlined, ScanOutlined } from "@ant-design/icons";
import * as faceapi from "face-api.js";
import instance from "../Axios"; // ✅ using shared axios instance
import DataTable from "../../Utils/DataTable";
import AddButton from "../../Utils/AddButton";

export default function Camera() {
  const [data, setData] = useState([]);
  const [openCamera, setOpenCamera] = useState(false);
  const [checkMode, setCheckMode] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // ── Load face models on mount ──────────────────────────────
  useEffect(() => {
    loadModels();
    fetchData();
  }, []);

  const loadModels = async () => {
    try {
      const MODEL_URL = "/models";
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
      setModelsLoaded(true);
      console.log("✅ Face Models Loaded");
    } catch (err) {
      console.error("Model load error:", err);
      message.error("Failed to load face models");
    }
  };

  // ── Fetch camera records ───────────────────────────────────
  const fetchData = async () => {
    try {
      const res = await instance.get("/Camera/GetAll");
      setData(res.data || []);
    } catch (err) {
      console.error(err);
      message.error("Failed to load camera records");
    }
  };

 const openCameraFunction = async (isCheckMode = false) => {
  try {
    setCheckMode(isCheckMode);
    setOpenCamera(true);

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: "user",
      },
    });

    streamRef.current = stream;

    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    }, 300);
  } catch (err) {
    console.error(err);
    message.error("Camera access denied");
  }
};

// ── Stop camera ─────────────────────────────────────────────
const stopCamera = () => {
  if (streamRef.current) {
    streamRef.current.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  if (videoRef.current) {
    videoRef.current.srcObject = null;
  }
};

// ── Capture & validate face quality ─────────────────────────
const handleCapture = async () => {
  try {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    const context = canvas.getContext("2d", {
      willReadFrequently: true,
    });

    if (!context) return;

    // High quality canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    context.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    // ── Detect face ─────────────────────────────────────────
    const detection = await faceapi
      .detectSingleFace(
        canvas,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: 416,
          scoreThreshold: 0.6,
        })
      )
      .withFaceLandmarks();

    // ❌ No face
    if (!detection) {
      message.error(
        "No face detected. Please position your face properly."
      );
      return;
    }

    // ── FACE QUALITY CHECKS ────────────────────────────────

    const box = detection.detection.box;

    // ❌ Face too small
    if (box.width < 150 || box.height < 150) {
      message.error(
        "Face is too far. Please move closer to the camera."
      );
      return;
    }

    // ❌ Low confidence
    if (detection.detection.score < 0.7) {
      message.error(
        "Image quality is low. Please improve lighting."
      );
      return;
    }

    // ❌ Blurry image check
    const imageData = context.getImageData(
      box.x,
      box.y,
      box.width,
      box.height
    );

    let totalVariance = 0;

    for (let i = 0; i < imageData.data.length; i += 4) {
      totalVariance += imageData.data[i];
    }

    const sharpness =
      totalVariance /
      (imageData.width * imageData.height);

    if (sharpness < 50) {
      message.error(
        "Captured image is blurry. Please stay steady."
      );
      return;
    }

    // ── Convert to blob ────────────────────────────────────
    const blob = await new Promise((resolve) =>
      canvas.toBlob(
        (b) => resolve(b),
        "image/jpeg",
        1 // max quality
      )
    );

    // ❌ Blob check
    if (!blob) {
      message.error("Image capture failed.");
      return;
    }

    // ── Upload ─────────────────────────────────────────────
    const formData = new FormData();

    formData.append(
      "Photo",
      blob,
      `capture_${Date.now()}.jpg`
    );

    await instance.post(
      "/Camera/Create",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    stopCamera();
    setOpenCamera(false);

    await fetchData();

    message.success(
      "High-quality face photo saved successfully"
    );
  } catch (err) {
    console.error(err);
    message.error("Capture failed");
  }
};

  // ── Check face match against DB ────────────────────────────
  const handleCheckPhoto = async () => {
    try {
      if (!videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");
      if (!context) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);

      const currentDetection = await faceapi
        .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!currentDetection) {
        message.error("No face detected");
        return;
      }

      let matchedId = null;

      for (const item of data) {
        const img = await faceapi.fetchImage(item.photo);
        const dbDetection = await faceapi
          .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks()
          .withFaceDescriptor();

        if (!dbDetection) continue;

        const distance = faceapi.euclideanDistance(
          currentDetection.descriptor,
          dbDetection.descriptor
        );

        if (distance < 0.5) {
          matchedId = item.id;
          break;
        }
      }

      stopCamera();
      setOpenCamera(false);

      if (matchedId) {
        Modal.success({
          title: "Face Matched",
          content: `Matched ID: ${matchedId}`,
        });
      } else {
        Modal.error({
          title: "No Match Found",
          content: "This face was not found in the database.",
        });
      }
    } catch (err) {
      console.error(err);
      message.error("Face check failed");
    }
  };

  // ── Row actions ────────────────────────────────────────────
  const getRowMenuItems = (record) => [
    {
      key: "delete",
      label: "Delete",
      danger: true,
      onClick: async () => {
        try {
          await instance.delete(`/Camera/${record.id}`);
          message.success("Record deleted");
          fetchData();
        } catch {
          message.error("Delete failed");
        }
      },
    },
  ];

  // ── Table columns ──────────────────────────────────────────
  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      render: (id) => <Tag color="green">{id}</Tag>,
    },
    {
      title: "Photo",
      dataIndex: "photo",
      render: (photo) => <Avatar src={photo} size={60} shape="square" />,
    },
    {
      title: "Time",
      dataIndex: "time",
      render: (time) => new Date(time).toLocaleString(),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status) => <Tag color="green">{status}</Tag>,
    },
    {
      title: "Action",
      key: "action",
      render: (_, record) => (
        <Dropdown
          menu={{ items: getRowMenuItems(record) }}
          trigger={["click"]}
        >
          <Button type="text" icon={<MoreOutlined />} />
        </Dropdown>
      ),
    },
  ];

  return (
    <div style={{ padding: 16 }}>
      <DataTable
        title="Camera Records"
        count={data.length}
        columns={columns}
        data={data}
        rowKey="id"
        headerActions={
          <Space>
            <Button
              type="default"
              icon={<ScanOutlined />}
              onClick={() => openCameraFunction(true)}
            >
              Check Photo
            </Button>
            <AddButton
              label="Open Camera"
              icon={<CameraOutlined />}
              onClick={() => openCameraFunction(false)}
            />
          </Space>
        }
      />

      {/* ── Camera Modal ── */}
      <Modal
        open={openCamera}
        footer={null}
        onCancel={() => {
          stopCamera();
          setOpenCamera(false);
        }}
        width={700}
        centered
        title={checkMode ? "Check Face" : "Capture Photo"}
        destroyOnClose
      >
        <div style={{ textAlign: "center" }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: "100%", borderRadius: 10 }}
          />
          <canvas ref={canvasRef} style={{ display: "none" }} />

          {checkMode ? (
            <Button
              type="primary"
              size="large"
              style={{ marginTop: 20 }}
              onClick={handleCheckPhoto}
              disabled={!modelsLoaded}
            >
              Check Face
            </Button>
          ) : (
            <Button
              type="primary"
              size="large"
              style={{ marginTop: 20 }}
              onClick={handleCapture}
              disabled={!modelsLoaded}
            >
              Capture Photo
            </Button>
          )}
        </div>
      </Modal>
    </div>
  );
}