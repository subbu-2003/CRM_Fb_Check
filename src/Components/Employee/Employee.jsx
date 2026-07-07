import React, { useEffect, useState, useRef } from "react";
import {
  Modal,
  Form,
  Input,
  Button as AntdButton,
  Space,
  Row,
  Col,
  Select,
  Tag,
  Menu,
  DatePicker,
  Dropdown,
  Checkbox,
  Spin,
  Switch,
  Avatar,
  message,
} from "antd";
import {
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  SettingOutlined,
  MailOutlined,
  PhoneOutlined,
  SafetyOutlined,
  HolderOutlined,
  EllipsisOutlined,
  PoweroffOutlined,
  MoreOutlined,
  SearchOutlined,
  CameraOutlined,
  RetweetOutlined,
  UserOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import * as faceapi from "face-api.js";
import Main from "../../layout/Main";
import instance, { BASE_URL } from "../../Axios";
import RoleSelect from "../../utils/RoleSelect";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import {
  getPhoneInputHandlers,
  getEmailInputHandlers,
} from "../../utils/fieldValidators";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import DepartmentSelect from "../../utils/DepartmentSelect";
import DesignationSelect from "../../utils/DesignationSelect";
import { resetLayout } from "../../utils/resetLayout";
import { max30Chars } from "../../utils/validationRules";
import { QRCodeCanvas } from "qrcode.react";
import * as signalR from "@microsoft/signalr";
import { QrcodeOutlined } from "@ant-design/icons";
import RefreshButton from "../button/RefreshButton";
import NoAccessModal from "../FeatureBasedAccess/NoAccessModal";
import UpgradeModal from "../FeatureBasedAccess/UpgradeModal";
import { useResourceLimits } from "../../utils/Useresourcelimits";
import { useNavigate } from "react-router-dom";

const { Option } = Select;
const { TextArea } = Input;

const DYNAMIC_FIELDS_VISIBLE_LIMIT = 6;

const EMPLOYEE_FIELD_NAME_TO_COLUMN_KEY = {
  EmployeeName: "employeeName",
  Email: "email",
  PhoneNumber: "phoneNumber",
  IndustryId: "industryId",
  RoleId: "roleId",
  EmployeeCode: "employeeCode",
  DepartmentId: "departmentName",
  DesignationId: "designationName",
  Password: "__hidden__",
  IsDeleted: "__hidden__",
  CreatedDate: "__hidden__",
  ModifiedDate: "__hidden__",
  ShiftId: "__hidden__",
  HolidayTemplateId: "__hidden__",
  LeadValue: "__hidden__",
  FaceImage: "__hidden__",
};

const EMPLOYEE_STATIC_MIDDLE_KEYS = [
  "faceImage",
  "activeToggle",
  "attendanceToggle",
  "employeeName",
  "email",
  "phoneNumber",
  "employeeCode",
  "industryId",
  "roleId",
  "departmentName",
  "designationName",
];

// ─────────────────────────────────────────────────────────────────────────────
// Helper: fetch punch control record by employeeId
// ─────────────────────────────────────────────────────────────────────────────
const fetchPunchByEmployeeId = async (employeeId) => {
  try {
    const res = await instance.get(
      `/hrms/v1/PunchControl/employee/${employeeId}`,
    );
    if (res.data?.success && res.data?.data) {
      return res.data.data;
    }
    return null;
  } catch (error) {
    // 404 is expected when no punch record exists — not a real error
    console.warn("No punch record found for employee", employeeId);
    return null;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// FIX #1 — buildPunchFormData: EmployeeIds must be sent as an array
// The API expects EmployeeIds as array. Using "EmployeeIds[0]" notation
// ensures the backend correctly receives and binds the array value.
// ─────────────────────────────────────────────────────────────────────────────
const buildPunchFormData = ({
  punchControlId = 0,
  industryId,
  employeeId,
  fingerprint = false,
  face = false,
  allowPunch = false,
  createdDate,
  faceImageBase64 = null,
  faceFileBlob = null,
}) => {
  const fd = new FormData();
  fd.append("PunchControl_ID", String(punchControlId));
  fd.append("IndustryId", String(industryId));
  // ✅ FIX #1: Was String(employeeId) — API needs array notation
  fd.append("EmployeeIds[0]", String(employeeId));
  fd.append("Fingerprint", fingerprint ? "true" : "false");
  fd.append("Face", face ? "true" : "false");
  fd.append("AllowPunch", allowPunch ? "true" : "false");
  fd.append("Toggle_Status", "true");
  fd.append("Updated_Date", new Date().toISOString());
  fd.append("Created_Date", createdDate ?? new Date().toISOString());

  // ✅ FIX: always send FaceImage (empty string if cleared) instead of
  // omitting the field entirely — otherwise a removed photo never reaches
  // the backend and the old image stays untouched.
  if (faceFileBlob) {
    fd.append("FaceFile", faceFileBlob, "face.jpg");
  } else {
    fd.append("FaceImage", faceImageBase64 ?? "");
  }

  return fd;
};

// ─────────────────────────────────────────────────────────────────────────────
// AttendanceToggleCell — per-employee attendance punch toggle (Admin only)
// ─────────────────────────────────────────────────────────────────────────────
const AttendanceToggleCell = ({ employeeId, industryId }) => {
  const [punchedIn, setPunchedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  const timerRef = useRef(null);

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

  const fetchTimer = async () => {
    try {
      const res = await instance.get(
        `/AttendancePunch/timer?employeeId=${employeeId}&industryId=${industryId}`,
      );
      const data = res.data;
      setElapsed(data.totalSeconds || 0);
      setPunchedIn(data.isRunning);
      if (data.isRunning) startTimer();
      else stopTimer();
    } catch (err) {
      console.error(`Timer API error for employee ${employeeId}:`, err);
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchTimer();
      setInitializing(false);
    };
    init();
    return () => stopTimer();
  }, [employeeId]);

  const handlePunch = async () => {
    if (loading) return;
    const now = new Date().toISOString();
    const nextState = !punchedIn;

    setLoading(true);
    setPunchedIn(nextState);
    if (nextState) startTimer();
    else stopTimer();

    try {
      await instance.post("/AttendancePunch", {
        id: 0,
        industryId,
        employeeId,
        punchDate: now,
        punchDateTime: now,
        punchType: nextState ? "IN" : "OUT",
        source: "website",
        deviceId: "",
        branchId: 0,
        isLate: false,
        latitude: 0,
        longitude: 0,
        createdDate: now,
      });

      await fetchTimer();
      message.success(
        nextState ? "Punched In successfully" : "Punched Out successfully",
      );
    } catch (err) {
      console.error("Punch error:", err);
      setPunchedIn(!nextState);
      if (!nextState) startTimer();
      else stopTimer();
      message.error("Punch failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (initializing) {
    return <Spin size="small" />;
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Switch
        checked={punchedIn}
        loading={loading}
        onChange={handlePunch}
        size="small"
      />
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// CameraModal — capture a face photo (with Phone Camera / QR support)
// ─────────────────────────────────────────────────────────────────────────────
function CameraModal({ open, onClose, onCapture, currentPhoto }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [capturedImage, setCapturedImage] = useState(null);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [openQRModal, setOpenQRModal] = useState(false);

  const empId = localStorage.getItem("employeeId");
  const sessionId = React.useMemo(() => crypto.randomUUID(), []);
  const mobileCameraUrl = `${window.location.origin}/mobile-camera?sessionId=${sessionId}&empId=${empId}`;

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStarted(true);
    } catch (err) {
      console.error("Camera Error:", err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraStarted(false);
  };

  useEffect(() => {
    if (open) {
      setCapturedImage(currentPhoto || null);
      startCamera();
    }
    return () => stopCamera();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${BASE_URL}/cameraHub`)
      .withAutomaticReconnect()
      .build();
    connection
      .start()
      .catch((err) => console.error("SignalR connect error:", err));
    connection.on("PhotoCaptured", (incomingSessionId, imageBase64) => {
      if (incomingSessionId === sessionId) {
        setCapturedImage(imageBase64);
        setOpenQRModal(false);
        stopCamera();
      }
    });
    return () => {
      connection.stop();
    };
  }, [open, sessionId]);

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = "/models";
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    };
    loadModels();
  }, []);

  const [capturing, setCapturing] = useState(false);

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setCapturing(true);
    try {
      const canvas = canvasRef.current;
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL("image/jpeg");

      // ── 1. Size check ──────────────────────────────────────
      const img = new Image();
      img.src = dataUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
      });

      if (img.width < 400 || img.height < 400) {
        message.error("Please move a bit closer so your face fills the frame.");
        return; // camera stays open — let them retry
      }

      // ── 2. Face detection check ────────────────────────────
      const detection = await faceapi
        .detectSingleFace(
          img,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 320,
            scoreThreshold: 0.6,
          }),
        )
        .withFaceLandmarks();

      if (!detection) {
        message.error(
          "We couldn't see your face. Please look straight at the camera and make sure your face is well lit.",
        );
        return;
      }

      // ── 3. Confidence check ────────────────────────────────
      if (detection.detection.score < 0.8) {
        message.error(
          "The photo came out unclear. Hold still and make sure the area is bright enough.",
        );
        return;
      }

      // ── All checks passed ──────────────────────────────────
      setCapturedImage(dataUrl);
      stopCamera();
    } finally {
      setCapturing(false);
    }
  };

  const retakePhoto = async () => {
    setCapturedImage(null);
    await startCamera();
  };

  return (
    <>
      <Modal
        open={open}
        onCancel={() => {
          stopCamera();
          onClose();
        }}
        footer={null}
        centered
        width={500}
        title="Capture Face Photo"
        destroyOnClose
        zIndex={1000} // 👈 explicit, lower than QR modal
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              width: "100%",
              height: 320,
              background: "#000",
              borderRadius: 12,
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {capturedImage ? (
              <img
                src={capturedImage}
                alt="Captured"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain", // 👈 changed from "cover" — show full image, no crop
                  background: "#000", // 👈 fills letterbox bars so it doesn't look broken
                }}
              />
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover", // unchanged — fine for live preview
                  transform: "scaleX(-1)",
                }}
              />
            )}
          </div>
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            {!capturedImage ? (
              <>
                <AntdButton
                  type="primary"
                  icon={<CameraOutlined />}
                  onClick={capturePhoto}
                  disabled={!cameraStarted || capturing}
                  loading={capturing}
                >
                  {capturing ? "Checking face…" : "Capture Photo"}
                </AntdButton>
                <AntdButton
                  type="default"
                  icon={<QrcodeOutlined />}
                  onClick={() => setOpenQRModal(true)}
                >
                  Phone Camera
                </AntdButton>
              </>
            ) : (
              <>
                <AntdButton icon={<RetweetOutlined />} onClick={retakePhoto}>
                  Retake
                </AntdButton>
                <AntdButton
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => {
                    onCapture(capturedImage);
                    onClose();
                  }}
                >
                  Use Photo
                </AntdButton>
              </>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={openQRModal}
        footer={null}
        width={850}
        centered
        title="Mobile Camera Access"
        onCancel={() => setOpenQRModal(false)}
        zIndex={1100} // 👈 add this — must be higher than CameraModal's 1000
      >
        <div style={{ display: "flex", gap: 25, alignItems: "center" }}>
          <div
            style={{
              flex: 1,
              textAlign: "center",
              borderRight: "1px solid #f0f0f0",
              paddingRight: 20,
            }}
          >
            <QRCodeCanvas value={mobileCameraUrl} size={250} />
            <div style={{ marginTop: 15, color: "#666" }}>
              Scan QR using mobile
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <h3>Capture Face Using Mobile</h3>
            <div style={{ lineHeight: "35px", fontSize: 15 }}>
              ✅ Scan QR Code
              <br />✅ Open Camera Page
              <br />✅ Allow Camera Permission
              <br />
              ✅ Position Face Properly
              <br />✅ Capture Face
              <br />✅ Upload Photo
              <br />✅ Save To API
            </div>
            <div
              style={{
                marginTop: 20,
                padding: 15,
                background: "#f6ffed",
                border: "1px solid #b7eb8f",
                borderRadius: 8,
              }}
            >
              <strong>Status:</strong>
              <br />
              Waiting for mobile connection...
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FacePunchModal — action column "Activate Face Punch"
// FIX #5: punchControl_ID > 0 check for PUT vs POST
// FIX #1: buildPunchFormData now sends EmployeeIds[0] correctly
// ─────────────────────────────────────────────────────────────────────────────
function FacePunchModal({ open, onClose, record, industryId, onSaved }) {
  const [punchData, setPunchData] = useState(null);
  const [form, setForm] = useState({
    fingerprint: false,
    face: false,
    allowPunch: false,
  });
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  useEffect(() => {
    if (!open || !record?.employeeId) return;

    const fetchPunchData = async () => {
      try {
        setLoading(true);
        const punch = await fetchPunchByEmployeeId(record.employeeId);

        if (punch && punch.punchControl_ID > 0) {
          setPunchData(punch);
          setForm({
            fingerprint: Boolean(punch.fingerprint),
            face: Boolean(punch.face),
            allowPunch: Boolean(punch.allowPunch),
          });
          setCapturedPhoto(punch.faceImage || null);
        } else {
          setPunchData(null);
          setForm({ fingerprint: false, face: false, allowPunch: false });
          setCapturedPhoto(null);
        }
      } catch {
        setPunchData(null);
        setForm({ fingerprint: false, face: false, allowPunch: false });
        setCapturedPhoto(null);
      } finally {
        setLoading(false);
      }
    };

    fetchPunchData();
  }, [open, record?.employeeId]);

  const validateFaceImage = async (dataUrl) => {
    const img = new Image();
    img.src = dataUrl;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    if (img.width < 400 || img.height < 400) {
      showErrorToast(
        "Image quality is too low. Please capture a clearer face image.",
      );
      return false;
    }

    const detection = await faceapi
      .detectSingleFace(
        img,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: 320,
          scoreThreshold: 0.6,
        }),
      )
      .withFaceLandmarks();

    if (!detection) {
      showErrorToast(
        "Face not detected clearly. Please look straight at the camera.",
      );
      return false;
    }
    if (detection.detection.score < 0.8) {
      showErrorToast("Face image is blurry or unclear. Please capture again.");
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    // ✅ FIX: photo is only mandatory while Face Recognition is enabled —
    // otherwise unchecking it and removing the photo could never be saved.
    if (form.face && !capturedPhoto) {
      showErrorToast("Please capture a face photo before saving.");
      return;
    }

    try {
      setSaveLoading(true);

      // if (capturedPhoto?.startsWith("data:")) {
      //   const valid = await validateFaceImage(capturedPhoto);
      //   if (!valid) {
      //     setSaveLoading(false);
      //     return;
      //   }
      // }

      let faceFileBlob = null;
      if (capturedPhoto?.startsWith("data:")) {
        faceFileBlob = await (await fetch(capturedPhoto)).blob();
      }

      const existingFaceImage =
        !capturedPhoto?.startsWith("data:") && capturedPhoto
          ? capturedPhoto
          : null;

      const fd = buildPunchFormData({
        punchControlId: punchData?.punchControl_ID ?? 0,
        industryId,
        employeeId: record.employeeId,
        fingerprint: form.fingerprint,
        face: form.face,
        allowPunch: form.allowPunch,
        createdDate: punchData?.created_Date ?? new Date().toISOString(),
        faceImageBase64: existingFaceImage,
        faceFileBlob,
      });

      const config = { headers: { "Content-Type": "multipart/form-data" } };

      // ✅ FIX #5: Use > 0 to correctly decide PUT vs POST
      if (punchData?.punchControl_ID > 0) {
        await instance.put("/hrms/v1/PunchControl", fd, config);
      } else {
        await instance.post("/hrms/v1/PunchControl", fd, config);
      }

      showSuccessToast("Face punch settings saved successfully");
      window.dispatchEvent(new Event("punch-control-updated"));
      onSaved?.();
      onClose();
    } catch (err) {
      console.error("FacePunch save error:", err?.response?.data ?? err);
      showErrorToast(
        err?.response?.data?.message ?? "Failed to save face punch settings",
      );
    } finally {
      setSaveLoading(false);
    }
  };

  const checkboxFields = [
    { key: "face", label: "Face Recognition" },
    // { key: "fingerprint", label: "Fingerprint" },
    // { key: "allowPunch", label: "Allow Punch" },
  ];

  return (
    <>
      <Modal
        open={open}
        onCancel={onClose}
        onOk={handleSave}
        confirmLoading={saveLoading}
        title={
          <span style={{ fontWeight: 700, fontSize: 16 }}>
            {punchData
              ? "Edit Attendance Permission"
              : "Add Attendance Permission"}
          </span>
        }
        okText={punchData ? "Update" : "Submit"}
        okButtonProps={{
          className: "custom-btn",
          style: {
            width: 80,
            height: 36,
          },
        }}
      >
        <Spin spinning={loading}>
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#475569",
                marginBottom: 6,
              }}
            >
              Employee
            </div>
            <div
              style={{
                padding: "8px 12px",
                background: "#f8faff",
                borderRadius: 8,
                border: "1px solid #e6edf8",
                fontSize: 14,
                fontWeight: 500,
                color: "#334155",
              }}
            >
              {record?.employeeName || "-"}
            </div>
          </div>

          {/* ✅ FIX: Face photo marked as required */}
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#475569",
                marginBottom: 8,
              }}
            >
              Face Photo
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {capturedPhoto ? (
                <div style={{ position: "relative", display: "inline-flex" }}>
                  <img
                    src={capturedPhoto}
                    alt="face"
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 10,
                      objectFit: "cover",
                      border: "2px solid #1677ff",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setCapturedPhoto(null)}
                    style={{
                      position: "absolute",
                      top: -6,
                      right: -6,
                      background: "#ef4444",
                      color: "#fff",
                      border: "none",
                      borderRadius: "50%",
                      width: 18,
                      height: 18,
                      cursor: "pointer",
                      fontSize: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 10,
                    background: "#f1f5f9",
                    border: "2px dashed #ff4d4f",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#94a3b8",
                    fontSize: 22,
                  }}
                >
                  <UserOutlined />
                </div>
              )}
              <AntdButton
                icon={<CameraOutlined />}
                onClick={() => setCameraOpen(true)}
                style={{ borderRadius: 8, fontWeight: 500 }}
              >
                {capturedPhoto ? "Retake Photo" : "Open Camera"}
              </AntdButton>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "14px 24px",
            }}
          >
            {checkboxFields.map(({ key, label }) => (
              <div
                key={key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 14px",
                  background: "#f8faff",
                  borderRadius: 8,
                  border: "1px solid #e6edf8",
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                <Checkbox
                  checked={form[key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: e.target.checked }))
                  }
                />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </Spin>
      </Modal>

      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(photo) => setCapturedPhoto(photo)}
        currentPhoto={capturedPhoto}
      />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main EmployeePage
// ─────────────────────────────────────────────────────────────────────────────
const EmployeePage = () => {
  const [allEmployeesCache, setAllEmployeesCache] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [roles, setRoles] = useState([]);
  const [formFields, setFormFields] = useState({
    basicFields: [],
    dynamicFields: [],
  });
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewEmployee, setViewEmployee] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [saveLoading, setSaveLoading] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [showAdditionalInfo, setShowAdditionalInfo] = useState(false);
  const [form] = Form.useForm();
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const roleName = localStorage.getItem("roleName");
  const employeeId = Number(localStorage.getItem("employeeId"));
  const featureIdsRaw = localStorage.getItem("featureIds") || "";
  const purchasedFeatureIds = featureIdsRaw
    ? featureIdsRaw.split(",").map(Number).filter(Boolean)
    : [];
  const isHrmsEnabled = purchasedFeatureIds.includes(4);
  const [columnFilters, setColumnFilters] = useState({});
  const searchInputRef = useRef(null);
  const watchedDepartmentId = Form.useWatch("departmentId", form);
  const attendanceFileRef = useRef(null);
  const hasEmployeeAccess = purchasedFeatureIds.some((id) =>
    [2, 3, 4].includes(id),
  );
  // whatever featureId = Employee/HRMS module
  const [noAccessOpen, setNoAccessOpen] = useState(false);
  const { isStaffFull, employeeUsed, employeeLimit, refresh } = useResourceLimits();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const navigate = useNavigate();

  // ── Validation states ──
  const [validating, setValidating] = useState({ email: false, phone: false });
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [emailChecked, setEmailChecked] = useState(false);
  const [phoneChecked, setPhoneChecked] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState(null);

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    pageSizeOptions: ["10", "20", "50", "100"],
  });

  // ── Bank Details state ──
  const [bankDetails, setBankDetails] = useState(null);
  const [bankLoading, setBankLoading] = useState(false);

  // ── Employee Photo & Face Punch (inside add/edit form) ──
  const [attendancePhoto, setAttendancePhoto] = useState(null);
  const [attendanceCameraOpen, setAttendanceCameraOpen] = useState(false);
  const [facePunchForm, setFacePunchForm] = useState({
    fingerprint: false,
    face: false,
    allowPunch: false,
  });
  const [existingPunchRecord, setExistingPunchRecord] = useState(null);

  // ── Face Punch Modal state (action column) ──
  const [facePunchModalRecord, setFacePunchModalRecord] = useState(null);
  const [facePunchModalOpen, setFacePunchModalOpen] = useState(false);

  const DATA_TYPE_MAP = {
    1: "text",
    2: "text",
    3: "text",
    4: "number",
    5: "email",
    6: "tel",
    7: "url",
    8: "textarea",
    9: "text",
    10: "number",
    11: "dropdown",
    12: "date",
    13: "number",
  };

  const STATIC_COLUMNS = [
    { key: "sno", label: "S.No", alwaysVisible: true },
    { key: "employeeName", label: "Name", alwaysVisible: false },
    { key: "email", label: "Email", alwaysVisible: false },
    { key: "phoneNumber", label: "Phone", alwaysVisible: false },
    { key: "employeeCode", label: "Emp. Code", alwaysVisible: false },
    { key: "industryId", label: "Industry", alwaysVisible: false },
    { key: "roleId", label: "Role", alwaysVisible: false },
    { key: "departmentName", label: "Department", alwaysVisible: false },
    { key: "designationName", label: "Designation", alwaysVisible: false },
    { key: "faceImage", label: "Photo", alwaysVisible: false },
    { key: "activeToggle", label: "Status", alwaysVisible: false },
    { key: "attendanceToggle", label: "Attendance", alwaysVisible: false },
    { key: "actions", label: "Actions", alwaysVisible: true },
  ];

  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "employee",
      onSuccess: async () => {
        setVisibleColumns(
          STATIC_COLUMNS.reduce(
            (acc, col) => ({ ...acc, [col.key]: true }),
            {},
          ),
        );
        setDynamicVisibleColumns(
          (formFields.dynamicFields || []).reduce(
            (acc, f) => ({ ...acc, [`field_${f.employeeFieldId}`]: true }),
            {},
          ),
        );
        await fetchColumnOrder();
        showSuccessToast("Layout reset to default");
      },
      onError: () => showErrorToast("Failed to reset layout"),
    });
  };

  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}),
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const applyColumnFilters = (data, filters) => {
    let result = [...data];
    if (filters.employeeName)
      result = result.filter((r) =>
        r.employeeName
          ?.toLowerCase()
          .includes(filters.employeeName.toLowerCase()),
      );
    if (filters.email)
      result = result.filter((r) =>
        r.email?.toLowerCase().includes(filters.email.toLowerCase()),
      );
    if (filters.phoneNumber)
      result = result.filter((r) =>
        r.phoneNumber
          ?.toLowerCase()
          .includes(filters.phoneNumber.toLowerCase()),
      );
    if (filters.industryIds?.length)
      result = result.filter((r) => filters.industryIds.includes(r.industryId));
    if (filters.roleIds?.length)
      result = result.filter((r) => filters.roleIds.includes(r.roleId));
    if (filters.employeeCode)
      result = result.filter((r) =>
        r.employeeCode
          ?.toLowerCase()
          .includes(filters.employeeCode.toLowerCase()),
      );
    if (filters.departmentName)
      result = result.filter((r) =>
        r.departmentName
          ?.toLowerCase()
          .includes(filters.departmentName.toLowerCase()),
      );
    if (filters.designationName)
      result = result.filter((r) =>
        r.designationName
          ?.toLowerCase()
          .includes(filters.designationName.toLowerCase()),
      );
    return result;
  };

  const handlePageChange = (page, pageSize) => {
    setPagination((prev) => ({ ...prev, current: page, pageSize }));
    fetchEmployees(page, pageSize, searchText);
  };

  const getColumnSearchProps = (dataIndex) => ({
    filterDropdown: ({
      setSelectedKeys,
      selectedKeys,
      confirm,
      clearFilters,
      close,
    }) => (
      <div
        style={{ padding: 8, minWidth: 200 }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Input
          ref={searchInputRef}
          placeholder={`Search ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) =>
            setSelectedKeys(e.target.value ? [e.target.value] : [])
          }
          onPressEnter={() => {
            confirm();
            const newFilters = {
              ...columnFilters,
              [dataIndex]: selectedKeys[0] || undefined,
            };
            if (!selectedKeys[0]) delete newFilters[dataIndex];
            setColumnFilters(newFilters);
            const filtered = applyColumnFilters(allEmployeesCache, newFilters);
            setFilteredEmployees(filtered);
            setPagination((prev) => ({
              ...prev,
              current: 1,
              total: filtered.length,
            }));
          }}
          style={{ marginBottom: 8, display: "block" }}
        />
        <Space>
          <AntdButton
            type="primary"
            icon={<SearchOutlined />}
            size="small"
            onClick={() => {
              confirm();
              const newFilters = {
                ...columnFilters,
                [dataIndex]: selectedKeys[0] || undefined,
              };
              if (!selectedKeys[0]) delete newFilters[dataIndex];
              setColumnFilters(newFilters);
              const filtered = applyColumnFilters(
                allEmployeesCache,
                newFilters,
              );
              setFilteredEmployees(filtered);
              setPagination((prev) => ({
                ...prev,
                current: 1,
                total: filtered.length,
              }));
            }}
            style={{ width: 90 }}
          >
            Search
          </AntdButton>
          <AntdButton
            size="small"
            onClick={() => {
              clearFilters?.();
              confirm();
              const newFilters = { ...columnFilters };
              delete newFilters[dataIndex];
              setColumnFilters(newFilters);
              const filtered = applyColumnFilters(
                allEmployeesCache,
                newFilters,
              );
              setFilteredEmployees(filtered);
              setPagination((prev) => ({
                ...prev,
                current: 1,
                total: filtered.length,
              }));
            }}
            style={{ width: 90 }}
          >
            Reset
          </AntdButton>
          <AntdButton type="primary" size="small" onClick={close}>
            Close
          </AntdButton>
        </Space>
      </div>
    ),
    filterIcon: (filtered) => (
      <SearchOutlined style={{ color: filtered ? "#ffffff" : undefined }} />
    ),
    onFilterDropdownOpenChange: (visible) => {
      if (visible) setTimeout(() => searchInputRef.current?.select(), 100);
    },
  });

  /* ---------------- FETCH FORM FIELDS ---------------- */
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(
        `/EmployeeFieldForm/industry/${industryId}`,
      );
      setFormFields(response.data);
      const roleField = response.data.basicFields?.find(
        (field) => field.fieldCode === "RoleId",
      );
      if (roleField?.options) {
        setRoles(
          roleField.options.map((opt) => ({
            roleId: parseInt(opt.value),
            roleName: opt.label,
          })),
        );
      }
    } catch (error) { }
  };

  /* ---------------- FETCH SCREEN ACCESS ---------------- */
  const fetchScreenAccess = async () => {
    try {
      const response = await instance.get(
        `/EmployeeScreenAccess/GetByIndustryId/${industryId}`,
      );
      const screenMap = new Map();
      response.data.forEach((item) => {
        if (!item.screenId || !item.screenName) return;
        if (!screenMap.has(item.screenId))
          screenMap.set(item.screenId, {
            label: item.screenName,
            value: Number(item.screenId),
            roleId: item.roleId,
          });
      });
      setAvailablePermissions(Array.from(screenMap.values()));
    } catch (error) { }
  };

  /* ---------------- FETCH EMPLOYEES ---------------- */
  const fetchEmployees = async (page = 1, pageSize = 10, keyword = "") => {
    try {
      setLoading(true);
      const { data } = await instance.get("/EmployeeDynamic/paged", {
        params: {
          industryId,
          PageNumber: page,
          PageSize: pageSize,
          Search: keyword.trim() || undefined,
        },
      });
      const transformedEmployees = data.data.map((emp) => ({
        employeeId: emp.employeeRead.employeeId,
        industryId: emp.employeeRead.industryId,
        employeeName: emp.employeeRead.employeeName,
        employeeCode: emp.employeeRead.employeeCode || "",
        departmentName: emp.employeeRead.departmentName || "",
        designationName: emp.employeeRead.designationName || "",
        email: emp.employeeRead.email,
        phoneNumber: emp.employeeRead.phoneNumber,
        roleId: emp.employeeRead.roleId,
        roleName: emp.employeeRead.roleName,
        departmentId: emp.employeeRead.departmentId,
        designationId: emp.employeeRead.designationId,
        isActive: emp.employeeRead.isActive,
        createdDate: emp.employeeRead.createdDate,
        createdBy: emp.employeeRead.createdBy,
        modifiedDate: emp.employeeRead.modifiedDate,
        modifiedBy: emp.employeeRead.modifiedBy,
        fields: emp.fields,
        screenAccess: emp.screenAccess || [],
        faceImage: emp.employeeRead.faceImage || null,
        punchId: emp.employeeRead.punchId || null,
      }));
      setAllEmployeesCache(transformedEmployees);
      const filtered = applyColumnFilters(transformedEmployees, columnFilters);
      setFilteredEmployees(filtered);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: data.totalCount,
      }));
    } catch (error) {
      setAllEmployeesCache([]);
      setFilteredEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  /* ── Fetch bank details for employee ── */
  const fetchBankDetails = async (empId) => {
    try {
      setBankLoading(true);
      const res = await instance.get(`/BankDetails/employee/${empId}`);
      const bank = res.data;
      const bankRecord = Array.isArray(bank) ? bank[0] : bank;
      if (bankRecord) {
        setBankDetails(bankRecord);
        form.setFieldsValue({
          bankName: bankRecord.bankName || "",
          branchName: bankRecord.branchName || "",
          accountNumber: bankRecord.accountNo || "",
          ifscCode: bankRecord.ifscCode || "",
        });
      } else {
        setBankDetails(null);
      }
    } catch {
      setBankDetails(null);
    } finally {
      setBankLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // FIX #4 — fetchAttendancePhotoByEmployee
  // Previously: any error or null response left state empty on edit re-open.
  // Now: gracefully handles 404/null; uses punchControl_ID > 0 guard.
  // ─────────────────────────────────────────────────────────────────────────
  const fetchAttendancePhotoByEmployee = async (empId) => {
    try {
      const res = await instance.get(`/hrms/v1/PunchControl/employee/${empId}`);
      const punch = res.data?.data;
      // ✅ FIX #4: Guard with punchControl_ID > 0 to avoid stale/empty records
      if (punch && punch.punchControl_ID > 0) {
        setExistingPunchRecord(punch);
        setAttendancePhoto(punch.faceImage || null);
        setFacePunchForm({
          fingerprint: Boolean(punch.fingerprint),
          face: Boolean(punch.face),
          allowPunch: Boolean(punch.allowPunch),
        });
      } else {
        setExistingPunchRecord(null);
        setAttendancePhoto(null);
        setFacePunchForm({
          fingerprint: false,
          face: false,
          allowPunch: false,
        });
      }
    } catch (error) {
      // ✅ FIX #4: 404 = no record yet; not a crash — reset to empty state
      console.warn("No punch record found for employee", empId);
      setExistingPunchRecord(null);
      setAttendancePhoto(null);
      setFacePunchForm({ fingerprint: false, face: false, allowPunch: false });
    }
  };

  /* ---------------- EMAIL UNIQUE VALIDATION ---------------- */
  const validateEmailUnique = async (email) => {
    if (!email) return;
    setValidating((prev) => ({ ...prev, email: true }));
    setEmailChecked(false);
    try {
      const exists = allEmployeesCache.some((emp) => {
        if (editingEmployee && emp.employeeId === editingEmployee.employeeId)
          return false;
        return emp.email?.toLowerCase().trim() === email.toLowerCase().trim();
      });
      if (exists) {
        setEmailError("Email already exists");
        form.setFields([{ name: "email", errors: ["Email already exists"] }]);
        setEmailChecked(false);
        return;
      }
      setEmailError("");
      setEmailChecked(true);
      form.setFields([{ name: "email", errors: [] }]);
    } catch (err) {
      console.error("Email validation failed", err);
    } finally {
      setValidating((prev) => ({ ...prev, email: false }));
    }
  };

  /* ---------------- PHONE UNIQUE VALIDATION ---------------- */
  const validatePhoneUnique = async (phone) => {
    if (!phone) return;
    setValidating((prev) => ({ ...prev, phone: true }));
    setPhoneChecked(false);
    try {
      const exists = allEmployeesCache.some((emp) => {
        if (editingEmployee && emp.employeeId === editingEmployee.employeeId)
          return false;
        return emp.phoneNumber?.trim() === phone.trim();
      });
      if (exists) {
        setPhoneError("Phone number already exists");
        form.setFields([
          { name: "phoneNumber", errors: ["Phone number already exists"] },
        ]);
        setPhoneChecked(false);
        return;
      }
      setPhoneError("");
      setPhoneChecked(true);
      form.setFields([{ name: "phoneNumber", errors: [] }]);
    } catch (err) {
      console.error("Phone validation failed", err);
    } finally {
      setValidating((prev) => ({ ...prev, phone: false }));
    }
  };

  /* ---------------- FETCH INDUSTRIES ---------------- */
  const fetchIndustries = async () => {
    try {
      const response = await instance.get("/Industry");
      setIndustries(response.data);
    } catch (error) { }
  };

  /* ---------------- INITIAL LOAD ---------------- */
  useEffect(() => {
    fetchFormFields();
    fetchEmployees(1, pagination.pageSize);
    fetchIndustries();
    fetchScreenAccess();
    fetchColumnOrder();
  }, []);

  useEffect(() => {
    if (formFields.dynamicFields?.length > 0) {
      setDynamicVisibleColumns((prev) => {
        const next = { ...prev };
        formFields.dynamicFields.forEach((f) => {
          const key = `field_${f.employeeFieldId}`;
          if (next[key] === undefined) next[key] = true;
        });
        return next;
      });
    }
  }, [formFields.dynamicFields?.length]);

  /* ---------------- SEARCH DEBOUNCE ---------------- */
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEmployees(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const handleResourceUpdate = () => refresh();
    window.addEventListener("resourceLimitUpdated", handleResourceUpdate);
    return () => window.removeEventListener("resourceLimitUpdated", handleResourceUpdate);
  }, [refresh]);

  /* ---------------- HELPERS ---------------- */
  const getIndustryName = (id) => {
    const industry = industries.find((i) => i.industryId === id);
    return industry ? industry.industryName : "N/A";
  };

  const getRoleName = (roleId, rName) => {
    if (rName) return rName;
    const role = roles.find((r) => r.roleId === roleId);
    return role ? role.roleName : "N/A";
  };

  const allDynamicFields = formFields.dynamicFields || [];
  const mandatoryFields = allDynamicFields.filter((f) => f.isRequired);
  const optionalFields = allDynamicFields.filter((f) => !f.isRequired);
  const dynamicVisibleInCollapsed = Math.max(
    0,
    DYNAMIC_FIELDS_VISIBLE_LIMIT - mandatoryFields.length,
  );
  const optionalFieldsDefault = optionalFields.slice(
    0,
    dynamicVisibleInCollapsed,
  );
  const optionalFieldsExtra = optionalFields.slice(dynamicVisibleInCollapsed);
  const hasMoreFields = optionalFieldsExtra.length > 0;

  /* ---------------- RENDER DYNAMIC FIELD ---------------- */
  const renderDynamicField = (field) => {
    const inputType = DATA_TYPE_MAP[field.dataTypeId] || "text";
    if (["text", "email", "tel", "url"].includes(inputType))
      return (
        <Input
          type={inputType}
          placeholder={`Enter ${field.fieldName}`}
          className="rounded-lg"
        />
      );
    if (inputType === "number")
      return (
        <Input
          type="number"
          placeholder={`Enter ${field.fieldName}`}
          className="rounded-lg"
        />
      );
    if (inputType === "textarea")
      return (
        <TextArea
          rows={3}
          placeholder={`Enter ${field.fieldName}`}
          className="rounded-lg"
        />
      );
    if (inputType === "date")
      return (
        <DatePicker
          format="YYYY-MM-DD"
          style={{ width: "100%" }}
          className="rounded-lg"
          placeholder={`Select ${field.fieldName}`}
        />
      );
    if (inputType === "dropdown" && field.options?.length > 0)
      return (
        <Select
          placeholder={`Select ${field.fieldName}`}
          className="rounded-lg"
        >
          {field.options.map((opt, idx) => (
            <Option key={idx} value={opt.value}>
              {opt.label}
            </Option>
          ))}
        </Select>
      );
    return (
      <Input placeholder={`Enter ${field.fieldName}`} className="rounded-lg" />
    );
  };

  /* ---------------- PERMISSION HANDLER ---------------- */
  const handlePermissionChange = (checkedValues) => {
    const numericValues = checkedValues.map(Number);
    setSelectedPermissions(numericValues);
    form.setFieldsValue({ screenAccess: numericValues });
  };

  /* ---------------- FETCH EMPLOYEE BY ID (for edit modal) ---------------- */
  const getByIdEmployee = async (id) => {
    try {
      setModalLoading(true);
      const response = await instance.get(`/EmployeeDynamic/${id}`);
      const emp = response.data;
      const employeeRead = emp.employeeRead || emp;
      const fields = emp.fields || [];
      const screenAccess = emp.screenAccess || [];

      const formValues = {
        employeeName: employeeRead.employeeName || "",
        email: employeeRead.email || "",
        phoneNumber: employeeRead.phoneNumber || "",
        roleId: employeeRead.roleId || undefined,
        roleName: employeeRead.roleName || "",
        departmentId: employeeRead.departmentId || undefined,
        designationId: employeeRead.designationId || undefined,
        dateOfJoining: employeeRead.dateOfJoining
          ? dayjs(employeeRead.dateOfJoining.split("T")[0])
          : null,
        dateOfBirth: employeeRead.dateOfBirth
          ? dayjs(employeeRead.dateOfBirth.split("T")[0])
          : null,
        screenAccess: screenAccess.map((sa) => Number(sa.screenId)),
      };

      fields.forEach((field) => {
        formValues[`field_${field.employeeFieldId}`] = field.fieldValue;
      });

      form.resetFields();
      form.setFieldsValue(formValues);
      setSelectedPermissions(screenAccess.map((sa) => Number(sa.screenId)));

      await fetchBankDetails(id);
      await fetchAttendancePhotoByEmployee(id);
    } catch (err) {
      console.error("Failed to fetch employee details:", err);
    } finally {
      setModalLoading(false);
    }
  };

  /* ── Reset punch-related state ── */
  const resetPunchState = () => {
    setAttendancePhoto(null);
    setFacePunchForm({ fingerprint: false, face: false, allowPunch: false });
    setExistingPunchRecord(null);
  };

  const subscriptionInfoRaw = localStorage.getItem("subscriptionInfo") || "{}";
let isTrialPlan = false;
try {
  const subscriptionInfo = JSON.parse(subscriptionInfoRaw);
  isTrialPlan = subscriptionInfo?.isTrial === true;
} catch {
  isTrialPlan = false;
}

  /* ---------------- ACTIONS ---------------- */
  const handleAdd = () => {
    // if (!hasEmployeeAccess) {
    //   setNoAccessOpen(true);
    //   return;
    // }

      if (isTrialPlan) {
    setUpgradeOpen(true);
    return;
  }

    if (isStaffFull) {
      setUpgradeOpen(true);
      return;
    }
    form.resetFields();
    setEditingEmployee(null);
    setShowMoreFields(false);
    setSelectedPermissions([]);
    form.setFieldsValue({ screenAccess: [] });
    setBankDetails(null);
    resetPunchState();
    // ✅ ADD THESE
    setEmailError("");
    setPhoneError("");
    setEmailChecked(false);
    setPhoneChecked(false);
    setIsModalOpen(true);
  };

  const handleEdit = async (record) => {
    setShowMoreFields(false);
    setEditingEmployee(record);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (isModalOpen && editingEmployee) {
      getByIdEmployee(editingEmployee.employeeId);
    }
  }, [isModalOpen, editingEmployee]);

  const handleView = async (record) => {
    setIsViewModalOpen(true);
    setViewEmployee(null);
    try {
      setViewLoading(true);
      const response = await instance.get(
        `/EmployeeDynamic/${record.employeeId}`,
      );
      const emp = response.data;
      const employeeRead = emp.employeeRead || emp;
      setViewEmployee({
        ...employeeRead,
        // ✅ explicit fallback: check employeeRead first, then top-level emp, then the record we already have in the table
        faceImage:
          employeeRead.faceImage ?? emp.faceImage ?? record.faceImage ?? null,
        fields: emp.fields || [],
        screenAccess: emp.screenAccess || [],
      });
    } catch (err) {
    } finally {
      setViewLoading(false);
    }
  };

  const handleToggle = async (record, checked) => {
    if (!checked) {
      Modal.confirm({
        title: "Deactivate Employee",
        content: "Are you sure you want to deactivate this employee?",
        okText: "Yes",
        okType: "danger",
        cancelText: "Cancel",
        onOk: async () => {
          try {
            await instance.delete(
              `/EmployeeDynamic/${record.employeeId}/Inactive`,
            );
            showSuccessToast("Employee deactivated successfully");
            fetchEmployees();
          } catch (error) {
            console.error(error);
            showErrorToast("Deactivation failed");
          }
        },
      });
    } else {
      try {
        await instance.delete(`/EmployeeDynamic/${record.employeeId}/Active`);
        showSuccessToast("Employee activated successfully");
        fetchEmployees();
      } catch (error) {
        console.error(error);
        showErrorToast("Activation failed");
      }
    }
  };

  /* ── Save bank details ── */
  const saveBankDetails = async (empId, values) => {
    const hasBankData =
      values.bankName ||
      values.branchName ||
      values.accountNumber ||
      values.ifscCode;
    if (!hasBankData) return;

    const bankPayload = {
      bankDetailsId: bankDetails?.bankDetailsId || 0,
      industryId,
      employeeId: empId,
      bankName: values.bankName || "",
      branchName: values.branchName || "",
      accountNo: values.accountNumber || "",
      ifscCode: values.ifscCode || "",
      isActive: true,
      createdDate: bankDetails?.createdDate || new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    };

    if (bankDetails?.bankDetailsId) {
      await instance.put(
        `/BankDetails/${bankDetails.bankDetailsId}`,
        bankPayload,
      );
    } else {
      await instance.post(`/BankDetails`, bankPayload);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // FIX #2 + #3 — saveEmployeePhoto
  //
  // FIX #2: Was: errors bubble up into onFinish catch → blocked modal close
  //         even after employee saved successfully.
  //         Now: throws a named error "FACE_PHOTO_REQUIRED" for photo
  //         validation, so onFinish can distinguish it from API errors.
  //
  // FIX #3: Face photo is now mandatory when any punch option is enabled.
  //         Throws FACE_PHOTO_REQUIRED so onFinish shows a clear message
  //         and keeps modal open — without hiding the save-success.
  //
  // FIX #5: Uses punchControl_ID > 0 (not just truthy) to decide PUT vs POST.
  // ─────────────────────────────────────────────────────────────────────────
  const saveEmployeePhoto = async (empId, employeePayload) => {
    const anyPunchOptionEnabled =
      facePunchForm.face ||
      facePunchForm.fingerprint ||
      facePunchForm.allowPunch;

    if (anyPunchOptionEnabled && !attendancePhoto) {
      throw new Error("FACE_PHOTO_REQUIRED");
    }

    const hasChanges =
      attendancePhoto ||
      facePunchForm.face ||
      facePunchForm.fingerprint ||
      facePunchForm.allowPunch;

    if (!hasChanges) return;

    let faceFileBlob = null;
    let existingFaceImage = null;

    // if (attendancePhoto?.startsWith("data:")) {
    //   faceFileBlob = await (await fetch(attendancePhoto)).blob();
    // } else if (attendancePhoto) {
    //   existingFaceImage = attendancePhoto;
    // }

    const fd = buildPunchFormData({
      punchControlId: existingPunchRecord?.punchControl_ID ?? 0,
      industryId,
      employeeId: empId,
      fingerprint: facePunchForm.fingerprint,
      face: facePunchForm.face,
      allowPunch: facePunchForm.allowPunch,
      createdDate:
        existingPunchRecord?.created_Date ?? new Date().toISOString(),
      faceImageBase64: existingFaceImage,
      faceFileBlob,
    });

    const config = { headers: { "Content-Type": "multipart/form-data" } };

    if (existingPunchRecord?.punchControl_ID > 0) {
      // Already linked — just update
      await instance.put("/hrms/v1/PunchControl", fd, config);
    } else {
      // POST first, then write punchControlId back to Employee
      const res = await instance.post("/hrms/v1/PunchControl", fd, config);

      console.log("PunchControl POST response:", res.data); // 👈 check this once

      let resolvedPunchControlId =
        res.data?.data?.punchControl_ID ||
        res.data?.punchControl_ID ||
        res.data?.data?.id ||
        res.data?.id ||
        null;

      // Fallback: re-fetch if response shape doesn't have the ID
      if (!resolvedPunchControlId) {
        const punch = await fetchPunchByEmployeeId(empId);
        resolvedPunchControlId = punch?.punchControl_ID ?? null;
      }

      // ✅ Write PunchId back to Employee via PUT
      if (resolvedPunchControlId) {
        await instance.put(`/EmployeeDynamic/${empId}`, {
          ...employeePayload,
          punchId: resolvedPunchControlId,
        });
      }
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // FIX #2 — onFinish: punch errors are now isolated in their own try-catch
  //
  // Before: saveEmployeePhoto errors propagated to the outer catch which
  //         showed a generic error toast and kept the modal open, even though
  //         the employee record was already saved successfully.
  //
  // After:  Employee save, bank save → then punch save in its own try-catch.
  //         FACE_PHOTO_REQUIRED → show error, return early (stay in modal).
  //         Other punch API errors → warn user but still close modal since
  //         the employee was saved. They can retry via "Activate Face Punch".
  // ─────────────────────────────────────────────────────────────────────────

  // const onFinish = async (values) => {
  //   try {
  //     setSaveLoading(true);
  //     const selectedRoleId = values.roleId;

  //     const payload = {
  //       industryId,
  //       employeeName: values.employeeName,
  //       email: values.email,
  //       phoneNumber: values.phoneNumber,
  //       password: values.password,
  //       roleId: Number(selectedRoleId),
  //       departmentId: Number(values.departmentId),
  //       designationId: Number(values.designationId),
  //       employeeCode: "",
  //       createdBy: 1,
  //       fields: [],
  //       screenAccessIds: [],
  //     };

  //     const fields = formFields.dynamicFields
  //       .filter((field) => {
  //         const value = values[`field_${field.employeeFieldId}`];
  //         return value !== null && value !== undefined && value !== "";
  //       })
  //       .map((field) => {
  //         let value = values[`field_${field.employeeFieldId}`];
  //         if (field.dataTypeId === 12 && value)
  //           value = dayjs(value).format("YYYY-MM-DD");
  //         return {
  //           employeeFieldId: field.employeeFieldId,
  //           fieldValue: String(value),
  //         };
  //       });

  //     payload.fields = fields;
  //     payload.screenAccessIds = selectedPermissions.map((screenId) => ({
  //       roleId: Number(selectedRoleId),
  //       screenId: Number(screenId),
  //       isActive: true,
  //       createdAt: new Date().toISOString(),
  //       createdBy: employeeId,
  //     }));

  //     // ── WITH THIS ──

  //     let savedEmployeeId = editingEmployee?.employeeId;

  //     if (editingEmployee) {
  //       await instance.put(
  //         `/EmployeeDynamic/${editingEmployee.employeeId}`,
  //         payload,
  //       );

  //       const currentEmployeeId = Number(localStorage.getItem("employeeId"));
  //       if (editingEmployee.employeeId === currentEmployeeId) {
  //         const updatedScreenAccesses = selectedPermissions.map((screenId) => ({
  //           screenId: Number(screenId),
  //           screenName:
  //             availablePermissions.find((p) => p.value === Number(screenId))
  //               ?.label || "",
  //         }));
  //         localStorage.setItem(
  //           "screenAccesses",
  //           JSON.stringify(updatedScreenAccesses),
  //         );
  //         window.dispatchEvent(new Event("screenAccessUpdated"));
  //         window.dispatchEvent(
  //           new StorageEvent("storage", {
  //             key: "screenAccesses",
  //             newValue: JSON.stringify(updatedScreenAccesses),
  //             url: window.location.href,
  //             storageArea: localStorage,
  //           }),
  //         );
  //       }
  //     } else {
  //       const res = await instance.post("/EmployeeDynamic", payload);
  //       savedEmployeeId = res.data?.employeeId || res.data?.data?.employeeId;
  //     }

  //     // ✅ Close modal & show toast immediately after employee save
  //     showSuccessToast(editingEmployee ? "Employee updated successfully" : "Employee added successfully");
  //     setIsModalOpen(false);
  //     setEditingEmployee(null);
  //     setShowMoreFields(false);
  //     setSelectedPermissions([]);
  //     setBankDetails(null);
  //     resetPunchState();
  //     form.resetFields();
  //     setSaveLoading(false); // ← stop spinner right away

  //     // ✅ Run bank + punch saves in background after modal closes
  //     fetchEmployees(pagination.current, pagination.pageSize, searchText);

  //     if (savedEmployeeId && isHrmsEnabled) {
  //       saveBankDetails(savedEmployeeId, values).catch(() => { }); // fire and forget

  //       try {
  //         await saveEmployeePhoto(savedEmployeeId, payload);
  //         window.dispatchEvent(new Event("punch-control-updated"));
  //       } catch (punchErr) {
  //         if (punchErr?.message === "FACE_PHOTO_REQUIRED") {
  //           showErrorToast(
  //             "Please capture a face photo when any punch option is enabled.",
  //           );
  //           return;
  //         }
  //         showErrorToast(
  //           "Employee saved but face punch settings failed. You can retry via 'Activate Face Punch'.",
  //         );
  //       }
  //     }
  //   }

  //   catch (error) {
  //     const backendData = error.response?.data;
  //     if (backendData?.errors && typeof backendData.errors === "object") {
  //       const fieldsToSet = Object.entries(backendData.errors)
  //         .filter(
  //           ([, message]) =>
  //             message !== null && message !== undefined && message !== "",
  //         )
  //         .map(([fieldName, message]) => ({
  //           name: fieldName,
  //           errors: [
  //             typeof message === "string" ? message : message.join(", "),
  //           ],
  //         }));
  //       if (fieldsToSet.length > 0) form.setFields(fieldsToSet);
  //       return;
  //     }
  //     if (typeof backendData === "string") {
  //       const msg = backendData.toLowerCase();
  //       if (msg.includes("phone"))
  //         form.setFields([{ name: "phoneNumber", errors: [backendData] }]);
  //       else if (msg.includes("email"))
  //         form.setFields([{ name: "email", errors: [backendData] }]);
  //       return;
  //     }
  //     showErrorToast("Failed to save employee. Please try again.");
  //   } finally {
  //     setSaveLoading(false);
  //   }
  // };

  const onFinish = async (values) => {
    try {
      setSaveLoading(true);
      const selectedRoleId = values.roleId;

      const payload = {
        industryId,
        employeeName: values.employeeName,
        email: values.email,
        phoneNumber: values.phoneNumber,
        password: values.password,
        roleId: Number(selectedRoleId),
        departmentId: Number(values.departmentId),
        designationId: Number(values.designationId),
        dateOfJoining: values.dateOfJoining
          ? values.dateOfJoining.format("YYYY-MM-DD")
          : null,
        dateOfBirth: values.dateOfBirth
          ? values.dateOfBirth.format("YYYY-MM-DD")
          : null,
        employeeCode: "",
        createdBy: 1,
        fields: [],
        screenAccessIds: [],
      };

      const fields = formFields.dynamicFields
        .filter((field) => {
          const value = values[`field_${field.employeeFieldId}`];
          return value !== null && value !== undefined && value !== "";
        })
        .map((field) => {
          let value = values[`field_${field.employeeFieldId}`];
          if (field.dataTypeId === 12 && value)
            value = dayjs(value).format("YYYY-MM-DD");
          return {
            employeeFieldId: field.employeeFieldId,
            fieldValue: String(value),
          };
        });

      payload.fields = fields;
      payload.screenAccessIds = selectedPermissions.map((screenId) => ({
        roleId: Number(selectedRoleId),
        screenId: Number(screenId),
        isActive: true,
        createdAt: new Date().toISOString(),
        createdBy: employeeId,
      }));

      let savedEmployeeId = editingEmployee?.employeeId;

      if (editingEmployee) {
        await instance.put(
          `/EmployeeDynamic/${editingEmployee.employeeId}`,
          payload,
        );
        const currentEmployeeId = Number(localStorage.getItem("employeeId"));
        if (editingEmployee.employeeId === currentEmployeeId) {
          const updatedScreenAccesses = selectedPermissions.map((screenId) => ({
            screenId: Number(screenId),
            screenName:
              availablePermissions.find((p) => p.value === Number(screenId))
                ?.label || "",
          }));
          localStorage.setItem(
            "screenAccesses",
            JSON.stringify(updatedScreenAccesses),
          );
          window.dispatchEvent(new Event("screenAccessUpdated"));
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: "screenAccesses",
              newValue: JSON.stringify(updatedScreenAccesses),
              url: window.location.href,
              storageArea: localStorage,
            }),
          );
        }
      } else {
        const res = await instance.post("/EmployeeDynamic", payload);
        savedEmployeeId = res.data?.employeeId || res.data?.data?.employeeId;
      }

      // ── Snapshot punch state BEFORE resetting ──────────────────────────────
      const snapshotPhoto = attendancePhoto;
      const snapshotFacePunchForm = { ...facePunchForm };
      const snapshotPunchRecord = existingPunchRecord;

      const anyPunchEnabled =
        snapshotFacePunchForm.face ||
        snapshotFacePunchForm.fingerprint ||
        snapshotFacePunchForm.allowPunch;

      // ── Face photo check BEFORE closing modal ──────────────────────────────
      if (anyPunchEnabled && !snapshotPhoto) {
        showErrorToast(
          "Please capture a face photo when any punch option is enabled.",
        );
        return; // finally → setSaveLoading(false), modal stays open
      }

      // ── Close modal immediately ────────────────────────────────────────────
      showSuccessToast(
        editingEmployee
          ? "Employee updated successfully"
          : "Employee added successfully",
      );
      setIsModalOpen(false);
      setEditingEmployee(null);
      setShowMoreFields(false);
      setSelectedPermissions([]);
      setBankDetails(null);
      resetPunchState();
      form.resetFields();

      // ── Background tasks using snapshots (state already reset above) ───────
      fetchEmployees(pagination.current, pagination.pageSize, searchText);

      if (savedEmployeeId && isHrmsEnabled) {
        saveBankDetails(savedEmployeeId, values).catch(() => { });

        // Build punch FormData here using snapshots — not stale state
        const runPunchSave = async () => {
          // ✅ FIX: an existing record must still be updated even when every
          // field is now cleared — otherwise removing the photo/access never
          // gets persisted because hasChanges was false.
          const hasChanges =
            snapshotPunchRecord?.punchControl_ID > 0 ||
            snapshotPhoto ||
            snapshotFacePunchForm.face ||
            snapshotFacePunchForm.fingerprint ||
            snapshotFacePunchForm.allowPunch;

          if (!hasChanges) return;

          let faceFileBlob = null;
          let existingFaceImage = null;

          if (snapshotPhoto?.startsWith("data:")) {
            faceFileBlob = await (await fetch(snapshotPhoto)).blob();
          } else if (snapshotPhoto) {
            existingFaceImage = snapshotPhoto;
          }

          const fd = buildPunchFormData({
            punchControlId: snapshotPunchRecord?.punchControl_ID ?? 0,
            industryId,
            employeeId: savedEmployeeId,
            fingerprint: snapshotFacePunchForm.fingerprint,
            face: snapshotFacePunchForm.face,
            allowPunch: snapshotFacePunchForm.allowPunch,
            createdDate:
              snapshotPunchRecord?.created_Date ?? new Date().toISOString(),
            faceImageBase64: existingFaceImage,
            faceFileBlob,
          });

          const config = { headers: { "Content-Type": "multipart/form-data" } };

          if (snapshotPunchRecord?.punchControl_ID > 0) {
            await instance.put("/hrms/v1/PunchControl", fd, config);
          } else {
            const res = await instance.post(
              "/hrms/v1/PunchControl",
              fd,
              config,
            );

            let resolvedPunchControlId =
              res.data?.data?.punchControl_ID ||
              res.data?.punchControl_ID ||
              res.data?.data?.id ||
              res.data?.id ||
              null;

            if (!resolvedPunchControlId) {
              const punch = await fetchPunchByEmployeeId(savedEmployeeId);
              resolvedPunchControlId = punch?.punchControl_ID ?? null;
            }

            if (resolvedPunchControlId) {
              await instance.put(`/EmployeeDynamic/${savedEmployeeId}`, {
                ...payload,
                punchId: resolvedPunchControlId,
              });
            }
          }

          window.dispatchEvent(new Event("punch-control-updated"));
        };

        runPunchSave().catch((err) => {
          console.error("Punch save error:", err);
          showErrorToast(
            "Employee saved but face punch settings failed. You can retry via 'Activate Face Punch'.",
          );
        });
      }
    } catch (error) {
      const backendData = error.response?.data;
      if (backendData?.errors && typeof backendData.errors === "object") {
        const fieldsToSet = Object.entries(backendData.errors)
          .filter(
            ([, message]) =>
              message !== null && message !== undefined && message !== "",
          )
          .map(([fieldName, message]) => ({
            name: fieldName,
            errors: [
              typeof message === "string" ? message : message.join(", "),
            ],
          }));
        if (fieldsToSet.length > 0) form.setFields(fieldsToSet);
        return;
      }
      if (typeof backendData === "string") {
        const msg = backendData.toLowerCase();
        if (msg.includes("phone"))
          form.setFields([{ name: "phoneNumber", errors: [backendData] }]);
        else if (msg.includes("email"))
          form.setFields([{ name: "email", errors: [backendData] }]);
        return;
      }
      if (backendData?.message) {
        showErrorToast(backendData.message);
        return;
      }
      showErrorToast("Failed to save employee. Please try again.");
    } finally {
      setSaveLoading(false); // ← only here
    }
  };

  /* ── ALL COLUMNS MAP ── */
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      fixed: "left",
      render: (_, __, index) =>
        pagination.total -
        ((pagination.current - 1) * pagination.pageSize + index),
      width: 80,
    },
    employeeName: {
      key: "employeeName",
      title: "Name",
      dataIndex: "employeeName",
      ...getColumnSearchProps("employeeName"),
      render: (text, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: "#f0f0f0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: 500,
                color: "#666",
                border: "1px solid #e0e0e0",
              }}
            >
              {text?.charAt(0)?.toUpperCase() || "?"}
            </div>
            <span
              style={{
                position: "absolute",
                bottom: 1,
                right: 1,
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: record.isActive ? "#52c41a" : "#ff4d4f",
                border: "2px solid #fff",
              }}
            />
          </div>
          <span className="font-medium">{text}</span>
        </div>
      ),
    },
    email: {
      key: "email",
      title: "Email",
      dataIndex: "email",
      ...getColumnSearchProps("email"),
    },
    phoneNumber: {
      key: "phoneNumber",
      title: "Phone",
      dataIndex: "phoneNumber",
      ...getColumnSearchProps("phoneNumber"),
    },
    industryId: {
      key: "industryId",
      title: "Industry",
      dataIndex: "industryId",
      render: (id) => <Tag color="blue">{getIndustryName(id)}</Tag>,
    },
    roleId: {
      key: "roleId",
      title: "Role",
      dataIndex: "roleName",
      render: (rName) => <Tag color="purple">{rName}</Tag>,
    },
    employeeCode: {
      key: "employeeCode",
      title: "Emp. Code",
      dataIndex: "employeeCode",
      render: (text) => <span>{text || "-"}</span>,
    },
    departmentName: {
      key: "departmentName",
      title: "Department",
      dataIndex: "departmentName",
      render: (text) => <span>{text || "-"}</span>,
    },
    designationName: {
      key: "designationName",
      title: "Designation",
      dataIndex: "designationName",
      render: (text) => <span>{text || "-"}</span>,
    },
    faceImage: {
      key: "faceImage",
      title: "Photo",
      dataIndex: "faceImage",
      width: 70,
      render: (img, record) => {
        if (!isHrmsEnabled) return null;
        const handleClick = () => {
          if (img) setPreviewPhoto({ src: img, name: record.employeeName });
        };

        if (img) {
          return (
            <img
              src={img}
              alt={record.employeeName}
              onClick={handleClick}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                objectFit: "cover",
                border: "2px solid #e0e0e0",
                cursor: "pointer",
              }}
            />
          );
        }
        return (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: "#f0f0f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 15,
              fontWeight: 500,
              color: "#888",
              border: "1px solid #e0e0e0",
            }}
          >
            {record.employeeName?.charAt(0)?.toUpperCase() || "?"}
          </div>
        );
      },
    },
    activeToggle: {
      key: "activeToggle",
      title: "Status",
      dataIndex: "isActive",
      width: 50,
      render: (isActive, record) => {
        if (roleName !== "Admin") return null;
        return (
          <Switch
            checked={!!isActive}
            size="small"
            onChange={(checked) => handleToggle(record, checked)}
          />
        );
      },
    },
    attendanceToggle: {
      key: "attendanceToggle",
      title: "Attendance",
      width: 50,
      render: (_, record) => {
        if (roleName !== "Admin") return null;
        if (!isHrmsEnabled) return null; // ✅ ADD THIS
        return (
          <AttendanceToggleCell
            employeeId={record.employeeId}
            industryId={record.industryId || industryId}
          />
        );
      },
    },
    actions: {
      key: "actions",
      title: (
        <span>
          <EllipsisOutlined style={{ marginRight: 6 }} />
        </span>
      ),
      width: 50,
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key: "view",
            label: "View",
            icon: <EyeOutlined />,
            onClick: () => handleView(record),
          },
          {
            key: "edit",
            label: "Edit",
            icon: <EditOutlined />,
            onClick: () => handleEdit(record),
          },
          ...(isHrmsEnabled
            ? [
              {
                key: "facePunch",
                icon: <CameraOutlined />,
                label: "Activate Face Punch",
                onClick: () => {
                  setFacePunchModalRecord(record);
                  setFacePunchModalOpen(true);
                },
              },
            ]
            : []),
        ];
        if (roleName === "Admin") {
          items.push({
            key: "toggle",
            icon: <PoweroffOutlined />,
            label: record.isActive ? "Deactivate" : "Activate",
            onClick: () => handleToggle(record, !record.isActive),
          });
          items.push({
            key: "permanentDelete",
            icon: <DeleteOutlined style={{ color: "#ff4d4f" }} />,
            label: <span style={{ color: "#ff4d4f" }}>Delete Permanently</span>,
            onClick: () => {
              Modal.confirm({
                title: "Permanently Delete Employee",
                content: (
                  <span>
                    Are you sure you want to <strong>permanently delete</strong>{" "}
                    <strong>{record.employeeName}</strong>? This action{" "}
                    <strong>cannot be undone</strong>.
                  </span>
                ),
                okText: "Yes, Delete",
                okType: "danger",
                cancelText: "Cancel",
                onOk: async () => {
                  try {
                    await instance.delete(
                      `/EmployeeDynamic/permanent/${record.employeeId}`,
                    );
                    showSuccessToast("Employee permanently deleted");
                    fetchEmployees(
                      pagination.current,
                      pagination.pageSize,
                      searchText,
                    );
                  } catch (error) {
                    showErrorToast("Failed to permanently delete employee");
                  }
                },
              });
            },
          });
        }
        return (
          <Dropdown menu={{ items }} trigger={["click"]}>
            <AntdButton type="text" icon={<MoreOutlined />} />
          </Dropdown>
        );
      },
    },
  };

  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce(
    (acc, field) => {
      acc[`field_${field.employeeFieldId}`] = {
        key: `field_${field.employeeFieldId}`,
        title: field.fieldName || field.fieldCode,
        render: (_, record) => {
          const fieldData = Array.isArray(record.fields)
            ? record.fields.find(
              (f) => f.employeeFieldId === field.employeeFieldId,
            )
            : null;
          return <span>{fieldData?.fieldValue || "-"}</span>;
        },
      };
      return acc;
    },
    {},
  );

  const {
    columnOrder,
    fetchColumnOrder,
    moveColumn,
    updateVisibility,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
  } = useColumnOrder({
    industryId,
    moduleName: "employee",
    fieldNameToColumnKey: EMPLOYEE_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: EMPLOYEE_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/Employeefieldlayout/visibility",
    moveEndpoint: "/Employeefieldlayout/move",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns = buildOrderedColumns();

  /* ---------------- JSX ---------------- */
  return (
    <>
      <Main
        title="Employee"
        addButtonTitle="Employee"
        columns={columns}
        dataSource={filteredEmployees}
        loading={loading}
        rowKey="employeeId"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) => {
            setPagination((prev) => ({ ...prev, current: 1, pageSize: size }));
            fetchEmployees(1, size, searchText);
          },
          showTotal: (total, range) =>
            `${range[0]}–${range[1]} of ${total} employees`,
        }}
        onAddClick={handleAdd}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => {
          setSearchText(value); // just update state; the useEffect handles the fetch
        }}
        extraActions={
          <>
            <ColumnSettingsPopover
              draggableItems={draggableItems}
              staticColumns={STATIC_COLUMNS}
              visibleColumns={visibleColumns}
              dynamicVisibleColumns={dynamicVisibleColumns}
              onVisibilityApiCall={updateVisibility}
              onVisibilityChange={(key, checked, isDynamic) => {
                if (isDynamic)
                  setDynamicVisibleColumns((prev) => ({
                    ...prev,
                    [key]: checked,
                  }));
                else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
              }}
              dragItem={dragItem}
              dragOver={dragOver}
              onMoveColumn={moveColumn}
              onResetLayout={handleResetLayout}
            />
            <RefreshButton
              onRefresh={() =>
                fetchEmployees(
                  pagination.current,
                  pagination.pageSize,
                  searchText,
                )
              }
            />
          </>
        }
      />

      {/* ── EMPLOYEE ADD / EDIT MODAL ── */}
      <Modal
        title={editingEmployee ? "Edit Employee" : "Add Employee"}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          setEditingEmployee(null);
          setShowMoreFields(false);
          setSelectedPermissions([]);
          setBankDetails(null);
          resetPunchState();
          form.resetFields();
        }}
        footer={null}
        width={900}
  styles={{ body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" } }}
  destroyOnClose
      >
        <Spin spinning={modalLoading}>
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Row gutter={[16, 16]}>
              {/* Name */}
              <Col xs={24} md={8}>
                <Form.Item
                  name="employeeName"
                  label="Name"
                  rules={[
                    { required: true, message: "Please enter employee name" },
                    { min: 2, message: "Name must be at least 2 characters" },
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();
                        const trimmed = value.trim();
                        if (!/^[A-Za-z\s]+$/.test(trimmed))
                          return Promise.reject(
                            new Error("Only letters are allowed"),
                          );
                        return Promise.resolve();
                      },
                    },
                    max30Chars,
                  ]}
                >
                  <Input placeholder="Enter name" />
                </Form.Item>
              </Col>

              {/* Email */}
              <Col xs={24} md={8}>
                <Form.Item
                  name="email"
                  label="Email"
                  rules={[
                    { required: true, message: "Please enter email" },
                    { type: "email", message: "Please enter valid email" },
                  ]}
                  validateStatus={
                    validating.email
                      ? "validating"
                      : emailError
                        ? "error"
                        : emailChecked
                          ? "success"
                          : ""
                  }
                  hasFeedback={validating.email || emailChecked}
                >
                  <Input
                    placeholder="example@gmail.com"
                    {...getEmailInputHandlers({
                      form,
                      setEmailError,
                      setEmailChecked,
                      validateFn: validateEmailUnique,
                    })}
                  />
                </Form.Item>
              </Col>

              {/* Phone */}
              <Col xs={24} md={8}>
                <Form.Item
                  name="phoneNumber"
                  label="Phone Number"
                  rules={[
                    { required: true, message: "Please enter phone number" },
                    {
                      pattern: /^[0-9]{10}$/,
                      message: "Please enter valid 10-digit phone number",
                    },
                  ]}
                  validateStatus={
                    validating.phone
                      ? "validating"
                      : phoneError
                        ? "error"
                        : phoneChecked
                          ? "success"
                          : ""
                  }
                  hasFeedback={validating.phone || phoneChecked}
                >
                  <Input
                    placeholder="1234567890"
                    maxLength={10}
                    {...getPhoneInputHandlers({
                      form,
                      setPhoneError,
                      setPhoneChecked,
                      setValidating,
                      validateFn: validatePhoneUnique,
                    })}
                  />
                </Form.Item>
              </Col>

              {isHrmsEnabled && (
                <Col xs={24} md={8}>
                  <Form.Item name="dateOfBirth" label="Date of Birth">
                    <DatePicker
                      style={{ width: "100%" }}
                      format="DD MMM YYYY"
                    />
                  </Form.Item>
                </Col>
              )}

              {/* Password fields — add mode only */}
              {!editingEmployee && (
                <>
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="password"
                      label="Password"
                      rules={[
                        { required: true, message: "Please enter password" },
                        {
                          min: 6,
                          message: "Password must be at least 6 characters",
                        },
                      ]}
                    >
                      <Input.Password placeholder="Enter password" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="confirmPassword"
                      label="Confirm Password"
                      dependencies={["password"]}
                      rules={[
                        {
                          required: true,
                          message: "Please confirm your password",
                        },
                        ({ getFieldValue }) => ({
                          validator(_, value) {
                            if (!value || getFieldValue("password") === value)
                              return Promise.resolve();
                            return Promise.reject(
                              new Error("Passwords do not match"),
                            );
                          },
                        }),
                      ]}
                      hasFeedback
                    >
                      <Input.Password placeholder="Confirm password" />
                    </Form.Item>
                  </Col>
                </>
              )}

              {/* Role */}
              <Col xs={24} md={8}>
                <Form.Item
                  name="roleId"
                  label="Role"
                  rules={[{ required: true, message: "Please select role" }]}
                >
                  <RoleSelect
                    industryId={industryId}
                    defaultLabel={editingEmployee?.roleName}
                    onChange={(value) => {
                      form.setFieldsValue({ roleId: value });
                      const selectedRole = roles.find(
                        (r) => r.roleId === Number(value),
                      );
                      if (selectedRole?.roleName === "Admin") {
                        const allPermissionIds = availablePermissions.map((p) =>
                          Number(p.value),
                        );
                        setSelectedPermissions(allPermissionIds);
                        form.setFieldsValue({ screenAccess: allPermissionIds });
                      } else {
                        setSelectedPermissions([]);
                        form.setFieldsValue({ screenAccess: [] });
                      }
                    }}
                  />
                </Form.Item>
              </Col>

              {/* Department */}
              <Col xs={24} md={8}>
                <Form.Item
                  name="departmentId"
                  label="Department"
                  rules={[
                    { required: true, message: "Please select Department" },
                  ]}
                >
                  <DepartmentSelect
                    industryId={industryId}
                    defaultLabel={editingEmployee?.departmentName}
                    onChange={(val) => {
                      form.setFieldsValue({
                        departmentId: val,
                        designationId: undefined,
                      });
                    }}
                  />
                </Form.Item>
              </Col>

              {/* Designation */}
              <Col xs={24} md={8}>
                <Form.Item
                  name="designationId"
                  label="Designation"
                  rules={[
                    { required: true, message: "Please select Designation" },
                  ]}
                >
                  <DesignationSelect
                    industryId={industryId}
                    departmentId={watchedDepartmentId}
                    defaultLabel={editingEmployee?.designationName}
                    onChange={(val) => {
                      form.setFieldsValue({ designationId: val });
                    }}
                  />
                </Form.Item>
              </Col>

              {/* Date of Joining */}
              {isHrmsEnabled && (
                <Col xs={24} md={8}>
                  <Form.Item
                    name="dateOfJoining"
                    label="Date of Joining"
                    rules={[
                      {
                        required: true,
                        message: "Please select date of joining",
                      },
                    ]}
                  >
                    <DatePicker
                      style={{ width: "100%" }}
                      format="DD MMM YYYY"
                    />
                  </Form.Item>
                </Col>
              )}
            </Row>

            {/* ── Screen Access ── */}
            {availablePermissions.length > 0 && (
              <Row gutter={[16, 16]}>
                <Col xs={24}>
                  <Form.Item
                    label={
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 16,
                        }}
                      >
                        <span>Screen Access</span>
                        <Checkbox
                          checked={
                            selectedPermissions.length ===
                            availablePermissions.length
                          }
                          indeterminate={
                            selectedPermissions.length > 0 &&
                            selectedPermissions.length <
                            availablePermissions.length
                          }
                          onChange={(e) => {
                            if (e.target.checked)
                              handlePermissionChange(
                                availablePermissions.map((p) =>
                                  Number(p.value),
                                ),
                              );
                            else handlePermissionChange([]);
                          }}
                          style={{ fontWeight: 400, fontSize: 13 }}
                        >
                          {selectedPermissions.length ===
                            availablePermissions.length
                            ? "Deselect All"
                            : "Select All"}
                        </Checkbox>
                      </div>
                    }
                    name="screenAccess"
                    required
                    rules={[
                      {
                        required: true,
                        message: "Please select at least one screen access",
                      },
                    ]}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(130px, 1fr))",
                        gap: "10px",
                        border: "1px solid #f0f0f0",
                        borderRadius: 8,
                        padding: "10px",
                      }}
                    >
                      {availablePermissions.map((permission) => {
                        const isChecked = selectedPermissions.includes(
                          Number(permission.value),
                        );
                        return (
                          <div
                            key={permission.value}
                            style={{
                              border: isChecked
                                ? "2px solid #1890ff"
                                : "1px solid #d9d9d9",
                              backgroundColor: isChecked ? "#e6f7ff" : "white",
                              borderRadius: 8,
                              padding: "8px 12px",
                              cursor: "pointer",
                              transition: "all 0.2s",
                              userSelect: "none",
                            }}
                            onClick={() => {
                              const val = Number(permission.value);
                              const newPermissions = isChecked
                                ? selectedPermissions.filter((p) => p !== val)
                                : [...selectedPermissions, val];
                              handlePermissionChange(newPermissions);
                            }}
                          >
                            <Checkbox
                              checked={isChecked}
                              style={{ pointerEvents: "none" }}
                            >
                              <span style={{ fontWeight: 500, fontSize: 13 }}>
                                {permission.label}
                              </span>
                            </Checkbox>
                          </div>
                        );
                      })}
                    </div>
                  </Form.Item>
                </Col>
              </Row>
            )}

            {/* ── Mandatory dynamic fields ── */}
            {mandatoryFields.length > 0 && (
              <Row gutter={[16, 16]}>
                {mandatoryFields.map((field) => (
                  <Col xs={24} md={8} key={field.employeeFieldId}>
                    <Form.Item
                      name={`field_${field.employeeFieldId}`}
                      label={field.fieldName}
                      rules={[
                        {
                          required: true,
                          message: `Please enter ${field.fieldName}`,
                        },
                      ]}
                    >
                      {renderDynamicField(field)}
                    </Form.Item>
                  </Col>
                ))}
              </Row>
            )}

            {/* ── Optional dynamic fields ── */}
            {optionalFields.length > 0 && (
              <>
                <Row gutter={[16, 16]}>
                  {optionalFieldsDefault.map((field) => (
                    <Col xs={24} md={8} key={field.employeeFieldId}>
                      <Form.Item
                        name={`field_${field.employeeFieldId}`}
                        label={field.fieldName}
                      >
                        {renderDynamicField(field)}
                      </Form.Item>
                    </Col>
                  ))}
                  {showMoreFields &&
                    optionalFieldsExtra.map((field) => (
                      <Col xs={24} md={8} key={field.employeeFieldId}>
                        <Form.Item
                          name={`field_${field.employeeFieldId}`}
                          label={field.fieldName}
                        >
                          {renderDynamicField(field)}
                        </Form.Item>
                      </Col>
                    ))}
                </Row>
                {hasMoreFields && (
                  <div style={{ marginTop: 10 }}>
                    <Checkbox
                      checked={showMoreFields}
                      onChange={(e) => setShowMoreFields(e.target.checked)}
                    >
                      {showMoreFields ? "Show Less" : "Show More Fields"}
                    </Checkbox>
                  </div>
                )}
              </>
            )}

            {/* ── Bank Details + Face Punch ── */}
            {isHrmsEnabled && (
              <Row gutter={[16, 16]} style={{ marginTop: 8 }}>
                <Col xs={24} md={8}>
                  <Form.Item name="bankName" label="Bank Name">
                    <Input placeholder="Enter bank name" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="branchName" label="Branch Name">
                    <Input placeholder="Enter branch name" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="accountNumber" label="Account Number">
                    <Input placeholder="Enter account number" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="ifscCode" label="IFSC Code">
                    <Input
                      placeholder="Enter IFSC code"
                      style={{ textTransform: "uppercase" }}
                    />
                  </Form.Item>
                </Col>

                {/* ── Face Photo (inline, like other fields) ── */}
                <Col xs={24} md={8}>
                  <Form.Item
                    label={<span>Face Photo</span>}
                    validateStatus={
                      (facePunchForm.face ||
                        facePunchForm.fingerprint ||
                        facePunchForm.allowPunch) &&
                        !attendancePhoto
                        ? "error"
                        : attendancePhoto
                          ? "success"
                          : ""
                    }
                    help={
                      (facePunchForm.face ||
                        facePunchForm.fingerprint ||
                        facePunchForm.allowPunch) &&
                        !attendancePhoto
                        ? "Required when punch is enabled"
                        : ""
                    }
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      {attendancePhoto ? (
                        <div
                          style={{
                            position: "relative",
                            display: "inline-flex",
                          }}
                        >
                          <img
                            src={attendancePhoto}
                            alt="face"
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 8,
                              objectFit: "cover",
                              border: "2px solid #1677ff",
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setAttendancePhoto(null)}
                            style={{
                              position: "absolute",
                              top: -6,
                              right: -6,
                              background: "#ef4444",
                              color: "#fff",
                              border: "none",
                              borderRadius: "50%",
                              width: 16,
                              height: 16,
                              cursor: "pointer",
                              fontSize: 9,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 8,
                            background: "#f1f5f9",
                            border: `2px dashed ${facePunchForm.face ||
                                facePunchForm.fingerprint ||
                                facePunchForm.allowPunch
                                ? "#ff4d4f"
                                : "#cbd5e1"
                              }`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#94a3b8",
                            fontSize: 16,
                          }}
                        >
                          <UserOutlined />
                        </div>
                      )}
                      <AntdButton
                        icon={<CameraOutlined />}
                        onClick={() => setAttendanceCameraOpen(true)}
                        size="small"
                        style={{ borderRadius: 6 }}
                      >
                        {attendancePhoto ? "Retake" : "Open Camera"}
                      </AntdButton>
                    </div>
                  </Form.Item>
                </Col>

                {/* ── Face Recognition Checkbox (inline, like other fields) ── */}
                <Col xs={24} md={8}>
                  <Form.Item label="Face Recognition">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        height: 32,
                      }}
                    >
                      <Checkbox
                        checked={facePunchForm.face}
                        onChange={(e) =>
                          setFacePunchForm((f) => ({
                            ...f,
                            face: e.target.checked,
                          }))
                        }
                      >
                        Enable Face Recognition
                      </Checkbox>
                    </div>
                  </Form.Item>
                </Col>
              </Row>
            )}

            {/* Footer buttons */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 16,
              }}
            >
              <AntdButton
                style={{ width: 80, height: 36 }}
                onClick={() => {
                  setIsModalOpen(false);
                  setShowMoreFields(false);
                  setSelectedPermissions([]);
                  setBankDetails(null);
                  resetPunchState();
                  form.resetFields();
                }}
                type="default"
              >
                Cancel
              </AntdButton>
              <AntdButton
                style={{ width: 80, height: 36 }}
                type="primary"
                htmlType="submit"
                className="custom-btn"
                loading={saveLoading}
              >
                {editingEmployee ? "Update" : "Submit"}
              </AntdButton>
            </div>
          </Form>
        </Spin>
      </Modal>

      {/* ── Camera Modal for Employee Photo (inside form) ── */}
      <CameraModal
        open={attendanceCameraOpen}
        onClose={() => setAttendanceCameraOpen(false)}
        onCapture={(photo) => {
          setAttendancePhoto(photo);
          setFacePunchForm((f) => ({ ...f, face: true }));
        }}
        currentPhoto={attendancePhoto}
      />

      {/* ── Face Punch Modal (from action column) ── */}
      <FacePunchModal
        open={facePunchModalOpen}
        onClose={() => {
          setFacePunchModalOpen(false);
          setFacePunchModalRecord(null);
        }}
        record={facePunchModalRecord}
        industryId={industryId}
        onSaved={() =>
          fetchEmployees(pagination.current, pagination.pageSize, searchText)
        }
      />

      {/* ── VIEW MODAL ── */}
      <Modal
        title="View Employee Details"
        open={isViewModalOpen}
        onCancel={() => {
          setIsViewModalOpen(false);
          setViewEmployee(null);
          setShowAdditionalInfo(false);
        }}
        footer={[
          <AntdButton
            key="close"
            onClick={() => {
              setIsViewModalOpen(false);
              setViewEmployee(null);
              setShowAdditionalInfo(false);
            }}
          >
            Close
          </AntdButton>,
        ]}
        width={800}
        bodyStyle={{ maxHeight: "65vh", overflowY: "auto" }}
      >
        {viewLoading ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Spin />
          </div>
        ) : (
          viewEmployee && (
            <>
              {/* ── Face Photo ── */}
              {viewEmployee.faceImage && (
                <div style={{ marginBottom: 16 }}>
                  <strong>Photo:</strong>
                  <div style={{ marginTop: 8 }}>
                    <img
                      src={viewEmployee.faceImage}
                      alt={viewEmployee.employeeName}
                      onClick={() =>
                        setPreviewPhoto({
                          src: viewEmployee.faceImage,
                          name: viewEmployee.employeeName,
                        })
                      }
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: 10,
                        objectFit: "cover",
                        border: "2px solid #e0e0e0",
                        cursor: "pointer",
                      }}
                    />
                  </div>
                </div>
              )}

              <p>
                <strong>Name:</strong> {viewEmployee.employeeName || "-"}
              </p>
              <p>
                <strong>Code:</strong> {viewEmployee.employeeCode || "-"}
              </p>
              <p>
                <strong>Email:</strong> {viewEmployee.email || "-"}
              </p>
              <p>
                <strong>Phone:</strong> {viewEmployee.phoneNumber || "-"}
              </p>
              {isHrmsEnabled && (
                <p>
                  <strong>Date of Birth:</strong>{" "}
                  {viewEmployee.dateOfBirth
                    ? dayjs(viewEmployee.dateOfBirth).format("DD MMM YYYY")
                    : "-"}
                </p>
              )}
              <p>
                <strong>Role:</strong> {viewEmployee.roleName}
              </p>
              <p>
                <strong>Industry:</strong>{" "}
                {getIndustryName(viewEmployee.industryId)}
              </p>
              {isHrmsEnabled && (
                <p>
                  <strong>Date of Joining:</strong>{" "}
                  {viewEmployee.dateOfJoining
                    ? dayjs(viewEmployee.dateOfJoining).format("DD MMM YYYY")
                    : "-"}
                </p>
              )}
              <p>
                <strong>Status:</strong>{" "}
                <Tag color={viewEmployee.isActive ? "green" : "red"}>
                  {viewEmployee.isActive ? "Active" : "Inactive"}
                </Tag>
              </p>
              <p>
                <strong>Screen Access:</strong>
              </p>
              <div style={{ marginBottom: 12 }}>
                {viewEmployee.screenAccess?.length > 0 ? (
                  <Space wrap>
                    {viewEmployee.screenAccess.map((access) => (
                      <Tag key={access.screenId} color="blue">
                        {access.screenName}
                      </Tag>
                    ))}
                  </Space>
                ) : (
                  <span style={{ color: "#999" }}>
                    No screen access assigned
                  </span>
                )}
              </div>
              {viewEmployee.fields?.length > 0 && (
                <>
                  <Checkbox
                    checked={showAdditionalInfo}
                    onChange={(e) => setShowAdditionalInfo(e.target.checked)}
                  >
                    Show More
                  </Checkbox>
                  {showAdditionalInfo && (
                    <div
                      className="small-scroll"
                      style={{
                        maxHeight: 180,
                        overflowY: "auto",
                        marginTop: 10,
                        paddingRight: 6,
                        paddingTop: 10,
                      }}
                    >
                      {viewEmployee.fields.map((field) => (
                        <p key={field.employeeFieldId}>
                          <strong>{field.fieldName}:</strong>{" "}
                          {field.fieldValue || "-"}
                        </p>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )
        )}
      </Modal>

      {/* ── Photo Preview Modal ── */}
      <Modal
        open={!!previewPhoto}
        onCancel={() => setPreviewPhoto(null)}
        footer={null}
        centered
        width={420}
        title={previewPhoto?.name || "Photo Preview"}
        destroyOnClose
      >
        {previewPhoto && (
          <div style={{ textAlign: "center", padding: "8px 0" }}>
            <img
              src={previewPhoto.src}
              alt={previewPhoto.name}
              style={{
                maxWidth: "100%",
                maxHeight: 380,
                borderRadius: 12,
                objectFit: "contain",
                border: "1px solid #e0e0e0",
              }}
            />
          </div>
        )}
      </Modal>

      <NoAccessModal
        open={noAccessOpen}
        onBack={() => navigate("/dashboard")}
      />

      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        type="staff"
        used={employeeUsed}
        limit={employeeLimit}
        unit="employees"
      />
    </>
  );
};

export default EmployeePage;
