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
import instance from "../../Axios";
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
};
const EMPLOYEE_STATIC_MIDDLE_KEYS = [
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
// GET /hrms/v1/PunchControl/employee/{employeeId}
// Returns the punch record or null
// ─────────────────────────────────────────────────────────────────────────────
const fetchPunchByEmployeeId = async (employeeId, industryId) => {
  try {
    const res = await instance.get(
      `/hrms/v1/PunchControl/employee/${employeeId}`
    );
    return res.data || null;
  } catch {
    return null;
  }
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

  const sessionId = React.useMemo(() => crypto.randomUUID(), []);
  const mobileCameraUrl = `http://localhost:5173/mobile-camera?sessionId=${sessionId}`;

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
      .withUrl("https://localhost:7137/cameraHub")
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

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    setCapturedImage(canvas.toDataURL("image/jpeg"));
    stopCamera();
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
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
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
                  objectFit: "cover",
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
                  disabled={!cameraStarted}
                >
                  Capture Photo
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
// FacePunchModal — uses employeeId only (no punchControlId dependency)
// Fetches existing punch via GET /hrms/v1/PunchControl/employee/{employeeId}
// POST or PUT based on whether a record already exists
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

  // ── Fetch existing punch record by employeeId ──
  useEffect(() => {
    if (!open || !record?.employeeId) return;

    const fetchPunchData = async () => {
      try {
        setLoading(true);
        const punch = await fetchPunchByEmployeeId(record.employeeId, industryId);
        if (punch) {
          setPunchData(punch);
          setForm({
            fingerprint: punch.fingerprint || false,
            face: punch.face || false,
            allowPunch: punch.allowPunch || false,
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
        "Image quality is too low. Please capture a clearer face image."
      );
      return false;
    }

    const detection = await faceapi
      .detectSingleFace(
        img,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: 320,
          scoreThreshold: 0.6,
        })
      )
      .withFaceLandmarks();

    if (!detection) {
      showErrorToast(
        "Face not detected clearly. Please look straight at the camera."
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
    try {
      setSaveLoading(true);

      if (capturedPhoto?.startsWith("data:")) {
        const valid = await validateFaceImage(capturedPhoto);
        if (!valid) {
          setSaveLoading(false);
          return;
        }
      }

      const fd = new FormData();
      fd.append("PunchControl_ID", punchData?.punchControl_ID ?? 0);
      fd.append("IndustryId", String(industryId));
      fd.append("EmployeeId", String(record.employeeId)); // always send employeeId
      fd.append("Fingerprint", form.fingerprint ? "true" : "false");
      fd.append("Face", form.face ? "true" : "false");
      fd.append("AllowPunch", form.allowPunch ? "true" : "false");
      fd.append("Toggle_Status", "true");
      fd.append("Updated_Date", new Date().toISOString());
      fd.append(
        "Created_Date",
        punchData?.created_Date ?? new Date().toISOString()
      );

      if (capturedPhoto?.startsWith("data:")) {
        const blob = await (await fetch(capturedPhoto)).blob();
        fd.append("FaceFile", blob, "face.jpg");
      } else if (punchData?.faceImage) {
        fd.append("FaceImage", punchData.faceImage);
      }

      const config = { headers: { "Content-Type": "multipart/form-data" } };

      if (punchData?.punchControl_ID) {
        // PUT — update existing record
        await instance.put("/hrms/v1/PunchControl", fd, config);
      } else {
        // POST — create new record; backend links via EmployeeId
        await instance.post("/hrms/v1/PunchControl", fd, config);
      }

      showSuccessToast("Face punch settings saved successfully");
      window.dispatchEvent(new Event("punch-control-updated"));
      onSaved?.();
      onClose();
    } catch (err) {
      console.error("FacePunch save error:", err?.response?.data ?? err);
      showErrorToast(
        err?.response?.data?.message ?? "Failed to save face punch settings"
      );
    } finally {
      setSaveLoading(false);
    }
  };

  const checkboxFields = [
    { key: "face", label: "Face Recognition" },
    { key: "fingerprint", label: "Fingerprint" },
    { key: "allowPunch", label: "Allow Punch" },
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
        okText={punchData ? "Update" : "Save"}
        width={480}
        centered
        destroyOnClose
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
                    border: "2px dashed #cbd5e1",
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
  const [columnFilters, setColumnFilters] = useState({});
  const searchInputRef = useRef(null);
  const watchedDepartmentId = Form.useWatch("departmentId", form);
  const attendanceFileRef = useRef(null);

  // ── Validation states ──
  const [validating, setValidating] = useState({ email: false, phone: false });
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [emailChecked, setEmailChecked] = useState(false);
  const [phoneChecked, setPhoneChecked] = useState(false);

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
            {}
          )
        );
        setDynamicVisibleColumns(
          (formFields.dynamicFields || []).reduce(
            (acc, f) => ({ ...acc, [`field_${f.employeeFieldId}`]: true }),
            {}
          )
        );
        await fetchColumnOrder();
        showSuccessToast("Layout reset to default");
      },
      onError: () => showErrorToast("Failed to reset layout"),
    });
  };

  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const applyColumnFilters = (data, filters) => {
    let result = [...data];
    if (filters.employeeName)
      result = result.filter((r) =>
        r.employeeName
          ?.toLowerCase()
          .includes(filters.employeeName.toLowerCase())
      );
    if (filters.email)
      result = result.filter((r) =>
        r.email?.toLowerCase().includes(filters.email.toLowerCase())
      );
    if (filters.phoneNumber)
      result = result.filter((r) =>
        r.phoneNumber
          ?.toLowerCase()
          .includes(filters.phoneNumber.toLowerCase())
      );
    if (filters.industryIds?.length)
      result = result.filter((r) => filters.industryIds.includes(r.industryId));
    if (filters.roleIds?.length)
      result = result.filter((r) => filters.roleIds.includes(r.roleId));
    if (filters.employeeCode)
      result = result.filter((r) =>
        r.employeeCode
          ?.toLowerCase()
          .includes(filters.employeeCode.toLowerCase())
      );
    if (filters.departmentName)
      result = result.filter((r) =>
        r.departmentName
          ?.toLowerCase()
          .includes(filters.departmentName.toLowerCase())
      );
    if (filters.designationName)
      result = result.filter((r) =>
        r.designationName
          ?.toLowerCase()
          .includes(filters.designationName.toLowerCase())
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
                newFilters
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
                newFilters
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
        `/EmployeeFieldForm/industry/${industryId}`
      );
      setFormFields(response.data);
      const roleField = response.data.basicFields?.find(
        (field) => field.fieldCode === "RoleId"
      );
      if (roleField?.options) {
        setRoles(
          roleField.options.map((opt) => ({
            roleId: parseInt(opt.value),
            roleName: opt.label,
          }))
        );
      }
    } catch (error) {}
  };

  /* ---------------- FETCH SCREEN ACCESS ---------------- */
  const fetchScreenAccess = async () => {
    try {
      const response = await instance.get(
        `/EmployeeScreenAccess/GetByIndustryId/${industryId}`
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
    } catch (error) {}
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
        // NOTE: punchControlId intentionally NOT mapped — we use employeeId only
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

  /* ── Fetch attendance photo & punch settings via employeeId ──
     Uses: GET /hrms/v1/PunchControl/employee/{employeeId}
  */
  const fetchAttendancePhotoByEmployee = async (empId) => {
    const punch = await fetchPunchByEmployeeId(empId, industryId);
    if (punch) {
      setAttendancePhoto(punch.faceImage || null);
      setFacePunchForm({
        fingerprint: punch.fingerprint || false,
        face: punch.face || false,
        allowPunch: punch.allowPunch || false,
      });
    } else {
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
        return (
          emp.email?.toLowerCase().trim() === email.toLowerCase().trim()
        );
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
    } catch (error) {}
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
    DYNAMIC_FIELDS_VISIBLE_LIMIT - mandatoryFields.length
  );
  const optionalFieldsDefault = optionalFields.slice(
    0,
    dynamicVisibleInCollapsed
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
        screenAccess: screenAccess.map((sa) => Number(sa.screenId)),
      };

      fields.forEach((field) => {
        formValues[`field_${field.employeeFieldId}`] = field.fieldValue;
      });

      form.resetFields();
      form.setFieldsValue(formValues);
      setSelectedPermissions(screenAccess.map((sa) => Number(sa.screenId)));

      // Fetch bank details
      await fetchBankDetails(id);

      // Fetch attendance photo + punch settings using employeeId only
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
  };

  /* ---------------- ACTIONS ---------------- */
  const handleAdd = () => {
    form.resetFields();
    setEditingEmployee(null);
    setShowMoreFields(false);
    setSelectedPermissions([]);
    form.setFieldsValue({ screenAccess: [] });
    setBankDetails(null);
    resetPunchState();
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
        `/EmployeeDynamic/${record.employeeId}`
      );
      const emp = response.data;
      const employeeRead = emp.employeeRead || emp;
      setViewEmployee({
        ...employeeRead,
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
              `/EmployeeDynamic/${record.employeeId}/Inactive`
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
        bankPayload
      );
    } else {
      await instance.post(`/BankDetails`, bankPayload);
    }
  };

  /* ── Save punch control using employeeId only ──
     1. GET existing punch by employeeId
     2. If exists  → PUT (update)
     3. If missing → POST (create), backend links via EmployeeId field
  */
  const saveEmployeePhoto = async (empId) => {
    const hasChanges =
      attendancePhoto ||
      facePunchForm.face ||
      facePunchForm.fingerprint ||
      facePunchForm.allowPunch;

    if (!hasChanges) return;

    // Fetch existing punch record by employeeId
    const existingPunch = await fetchPunchByEmployeeId(empId, industryId);

    const fd = new FormData();
    fd.append("PunchControl_ID", existingPunch?.punchControl_ID ?? 0);
    fd.append("IndustryId", String(industryId));
    fd.append("EmployeeId", String(empId)); // always include employeeId
    fd.append("Fingerprint", facePunchForm.fingerprint ? "true" : "false");
    fd.append("Face", facePunchForm.face ? "true" : "false");
    fd.append("AllowPunch", facePunchForm.allowPunch ? "true" : "false");
    fd.append("Toggle_Status", "true");
    fd.append("Updated_Date", new Date().toISOString());
    fd.append(
      "Created_Date",
      existingPunch?.created_Date ?? new Date().toISOString()
    );

    if (attendancePhoto?.startsWith("data:")) {
      const blob = await (await fetch(attendancePhoto)).blob();
      fd.append("FaceFile", blob, "face.jpg");
    }

    const config = { headers: { "Content-Type": "multipart/form-data" } };

    if (existingPunch?.punchControl_ID) {
      await instance.put("/hrms/v1/PunchControl", fd, config);
    } else {
      // POST — backend should link the punch record to employee via EmployeeId
      await instance.post("/hrms/v1/PunchControl", fd, config);
    }
  };

  /* ---------------- FORM SUBMIT ---------------- */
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
          payload
        );
        showSuccessToast("Employee updated successfully");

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
            JSON.stringify(updatedScreenAccesses)
          );
          window.dispatchEvent(new Event("screenAccessUpdated"));
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: "screenAccesses",
              newValue: JSON.stringify(updatedScreenAccesses),
              url: window.location.href,
              storageArea: localStorage,
            })
          );
        }
      } else {
        const res = await instance.post("/EmployeeDynamic", payload);
        savedEmployeeId = res.data?.employeeId || res.data?.data?.employeeId;
        showSuccessToast("Employee added successfully");
      }

      // Save bank details
      if (savedEmployeeId) {
        await saveBankDetails(savedEmployeeId, values);
      }

      // Save punch control using employeeId only (no punchControlId dependency)
      if (savedEmployeeId) {
        await saveEmployeePhoto(savedEmployeeId);
        window.dispatchEvent(new Event("punch-control-updated"));
      }

      setIsModalOpen(false);
      setEditingEmployee(null);
      setShowMoreFields(false);
      setSelectedPermissions([]);
      setBankDetails(null);
      resetPunchState();
      form.resetFields();
      fetchEmployees(pagination.current, pagination.pageSize, searchText);
    } catch (error) {
      const backendData = error.response?.data;
      if (backendData?.errors && typeof backendData.errors === "object") {
        const fieldsToSet = Object.entries(backendData.errors)
          .filter(
            ([, message]) =>
              message !== null && message !== undefined && message !== ""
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
      showErrorToast("Failed to save employee. Please try again.");
    } finally {
      setSaveLoading(false);
    }
  };

  /* ── ALL COLUMNS MAP ── */
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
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
          {
            key: "facePunch",
            icon: <CameraOutlined />,
            label: "Activate Face Punch",
            onClick: () => {
              setFacePunchModalRecord(record);
              setFacePunchModalOpen(true);
            },
          },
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
                      `/EmployeeDynamic/permanent/${record.employeeId}`
                    );
                    showSuccessToast("Employee permanently deleted");
                    fetchEmployees(
                      pagination.current,
                      pagination.pageSize,
                      searchText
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
                (f) => f.employeeFieldId === field.employeeFieldId
              )
            : null;
          return <span>{fieldData?.fieldValue || "-"}</span>;
        },
      };
      return acc;
    },
    {}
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
          setSearchText(value);
          fetchEmployees(1, pagination.pageSize, value);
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
                  searchText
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
                            new Error("Only letters are allowed")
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
                              new Error("Passwords do not match")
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
                        (r) => r.roleId === Number(value)
                      );
                      if (selectedRole?.roleName === "Admin") {
                        const allPermissionIds = availablePermissions.map((p) =>
                          Number(p.value)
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
                                availablePermissions.map((p) => Number(p.value))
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
                          Number(permission.value)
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

            {/* ── Bank Details ── */}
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
            </Row>

            {/* ── Face Punch Settings ── */}
            <Row gutter={[16, 16]} style={{ marginTop: 8 }}>
              <Col xs={24}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#475569",
                    marginBottom: 8,
                  }}
                >
                  Face Punch Settings
                </div>
                <div
                  style={{
                    padding: "16px",
                    background: "#f8faff",
                    borderRadius: 8,
                    border: "1px solid #e6edf8",
                  }}
                >
                  {/* Face Photo */}
                  <div style={{ marginBottom: 16 }}>
                    <div
                      style={{
                        fontSize: 13,
                        color: "#475569",
                        marginBottom: 8,
                      }}
                    >
                      Face Photo
                    </div>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 12 }}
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
                              width: 64,
                              height: 64,
                              borderRadius: 10,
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
                            border: "2px dashed #cbd5e1",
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
                        onClick={() => setAttendanceCameraOpen(true)}
                        style={{ borderRadius: 8, fontWeight: 500 }}
                      >
                        {attendancePhoto ? "Retake Photo" : "Open Camera"}
                      </AntdButton>
                    </div>
                  </div>

                  {/* Punch Checkboxes */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr",
                      gap: "10px",
                    }}
                  >
                    {[
                      { key: "face", label: "Face Recognition" },
                      { key: "fingerprint", label: "Fingerprint" },
                      { key: "allowPunch", label: "Allow Punch" },
                    ].map(({ key, label }) => (
                      <div
                        key={key}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "10px 14px",
                          background: "#fff",
                          borderRadius: 8,
                          border: "1px solid #e6edf8",
                          fontSize: 14,
                          fontWeight: 500,
                        }}
                      >
                        <Checkbox
                          checked={facePunchForm[key]}
                          onChange={(e) =>
                            setFacePunchForm((f) => ({
                              ...f,
                              [key]: e.target.checked,
                            }))
                          }
                        />
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Col>
            </Row>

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
        onCapture={(photo) => setAttendancePhoto(photo)}
        currentPhoto={attendancePhoto}
      />

      {/* ── Face Punch Modal (from action column) — uses employeeId only ── */}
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
        bodyStyle={{ maxHeight: "65vh", overflow: "hidden" }}
      >
        {viewLoading ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Spin />
          </div>
        ) : (
          viewEmployee && (
            <>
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
              <p>
                <strong>Role:</strong> {viewEmployee.roleName}
              </p>
              <p>
                <strong>Industry:</strong>{" "}
                {getIndustryName(viewEmployee.industryId)}
              </p>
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
    </>
  );
};

export default EmployeePage;