import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import * as faceapi from "face-api.js";
import * as signalR from "@microsoft/signalr";
import React from "react";
import {
  message,
  Switch,
  Avatar,
  Modal,
  Select,
  Checkbox,
  Button,
  Spin,
} from "antd";
import {
  CameraOutlined,
  RetweetOutlined,
  UserOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import Main from "../../layout/Main";
import { getActionColumn } from "../../utils/ActionModal";
import { getColumnFilterProps } from "../../utils/tableFilters";
import instance, { BASE_URL } from "../../Axios";
import { QrcodeOutlined } from "@ant-design/icons";
import { QRCodeCanvas } from "qrcode.react";
import RefreshButton from "../button/RefreshButton";

const { Option } = Select;

// ─────────────────────────────────────────────────────────────────────────────
// CameraModal — capture a face photo inside the Add/Edit modal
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
      message.error("Unable to access camera");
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
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${BASE_URL}/cameraHub`)
      .withAutomaticReconnect()
      .build();

    connection.start();

    connection.on("PhotoCaptured", (incomingSessionId, imageBase64) => {
      if (incomingSessionId === sessionId) {
        setCapturedImage(imageBase64);

        setOpenQRModal(false);
      }
    });

    return () => {
      connection.stop();
    };
  }, []);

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

  const capturePhonePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;

    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    ctx.drawImage(videoRef.current, 0, 0);

    const imageBase64 = canvas.toDataURL("image/jpeg");

    setCapturedImage(imageBase64);
  };

  const retakePhoto = async () => {
    setCapturedImage(null);
    await startCamera();
  };

  return (
    <>
      {/* MAIN CAMERA MODAL */}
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
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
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
                  objectFit: "cover",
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
                {/* PC CAMERA */}
                <Button
                  type="primary"
                  icon={<CameraOutlined />}
                  onClick={capturePhoto}
                  disabled={!cameraStarted}
                >
                  Capture Photo
                </Button>

                {/* PHONE CAMERA */}
                <Button
                  type="default"
                  icon={<QrcodeOutlined />}
                  onClick={() => setOpenQRModal(true)}
                >
                  Phone Camera
                </Button>
              </>
            ) : (
              <>
                <Button icon={<RetweetOutlined />} onClick={retakePhoto}>
                  Retake
                </Button>

                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => {
                    onCapture(capturedImage);
                    onClose();
                  }}
                >
                  Use Photo
                </Button>
              </>
            )}
          </div>
        </div>
      </Modal>

      {/* PHONE QR MODAL */}
      <Modal
        open={openQRModal}
        footer={null}
        width={850}
        centered
        title="Mobile Camera Access"
        onCancel={() => setOpenQRModal(false)}
      >
        <div
          style={{
            display: "flex",
            gap: 25,
            alignItems: "center",
          }}
        >
          {/* LEFT SIDE */}
          <div
            style={{
              flex: 1,
              textAlign: "center",
              borderRight: "1px solid #f0f0f0",
              paddingRight: 20,
            }}
          >
            <QRCodeCanvas value={mobileCameraUrl} size={250} />

            <div
              style={{
                marginTop: 15,
                color: "#666",
              }}
            >
              Scan QR using mobile
            </div>
          </div>

          {/* RIGHT SIDE */}
          <div style={{ flex: 1 }}>
            <h3>Capture Face Using Mobile</h3>

            <div
              style={{
                lineHeight: "35px",
                fontSize: 15,
              }}
            >
              ✅ Scan QR Code
              <br />
              ✅ Open Camera Page
              <br />
              ✅ Allow Camera Permission
              <br />
              ✅ Position Face Properly
              <br />
              ✅ Capture Face
              <br />
              ✅ Upload Photo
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
// AttendancePermissionModal — Add / Edit
// ─────────────────────────────────────────────────────────────────────────────
function AttendancePermissionModal({
  open,
  type,
  record,
  onClose,
  onSubmit,
  confirmLoading,
  employeeOptions,
  data,
}) {
  const [form, setForm] = useState({
    employeeId: null,
    fingerprint: false,
    face: false,
    allowPunch: false,
  });
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const usedEmployeeIds = data.map((item) => item.employeeId);

  const filteredEmployeeOptions = employeeOptions.filter((emp) => {
    if (type === "edit" && emp.value === record?.employeeId) return true;
    return !usedEmployeeIds.includes(emp.value);
  });

  useEffect(() => {
    if (open) {
      if (type === "edit" && record) {
        setForm({
          employeeId: record.employeeId,
          fingerprint: record.fingerprint,
          face: record.face,
          allowPunch: record.allowPunch,
        });
        setCapturedPhoto(record.faceImage || null);
      } else {
        setForm({
          employeeId: null,
          fingerprint: false,
          face: false,
          allowPunch: false,
        });
        setCapturedPhoto(null);
      }
    }
  }, [open, type, record]);

  const handleOk = () => {
    if (!form.employeeId) {
      message.warning("Please select an employee");
      return;
    }
    onSubmit({ ...form, capturedPhoto });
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
        onOk={handleOk}
        confirmLoading={confirmLoading}
        title={
          <span style={{ fontWeight: 700, fontSize: 16 }}>
            {type === "edit"
              ? "Edit Attendance Permission"
              : "Add Attendance Permission"}
          </span>
        }
        okText={type === "edit" ? "Update" : "Save"}
        width={480}
        centered
        destroyOnClose
      >
        {/* Employee */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "#475569",
              marginBottom: 6,
            }}
          >
            Employee <span style={{ color: "red" }}>*</span>
          </div>
          <Select
            showSearch
            allowClear
            placeholder="Select Employee"
            style={{ width: "100%" }}
            value={form.employeeId}
            onChange={(val) => setForm((f) => ({ ...f, employeeId: val }))}
            optionFilterProp="searchtext"
            disabled={type === "edit"}
            filterOption={(input, option) =>
              option?.searchtext?.toLowerCase().includes(input.toLowerCase())
            }
          >
            {filteredEmployeeOptions.map((emp) => (
              <Option key={emp.value} value={emp.value} searchtext={emp.label}>
                {emp.label}
              </Option>
            ))}
          </Select>
        </div>

        {/* Face Photo */}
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
            <Button
              icon={<CameraOutlined />}
              onClick={() => setCameraOpen(true)}
              style={{ borderRadius: 8, fontWeight: 500 }}
            >
              {capturedPhoto ? "Retake Photo" : "Open Camera"}
            </Button>
          </div>
        </div>

        {/* Checkboxes */}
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
// Main AttendancePermission Page
// ─────────────────────────────────────────────────────────────────────────────
function AttendancePermission() {
  const [modalState, setModalState] = useState({ type: null, record: null });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toggleLoading, setToggleLoading] = useState({});
  const [searchText, setSearchText] = useState("");
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const industryId = Number(localStorage.getItem("industryId"));
  const employeeId = Number(localStorage.getItem("employeeId"));

  const closeModal = () => setModalState({ type: null, record: null });

  const fetchData = useCallback(
    async (page = 1, pageSize = 10, search = "") => {
      try {
        setLoading(true);
        const res = await instance.get(
          `/hrms/v1/AttendancePermission/GetByIndustryId/${industryId}`,
        );
        let list = Array.isArray(res.data) ? res.data : [];

        if (search.trim()) {
          const s = search.toLowerCase();
          list = list.filter(
            (item) =>
              String(item.employeeId).includes(s) ||
              item.employeeName?.toLowerCase().includes(s) ||
              item.employeeCode?.toLowerCase().includes(s),
          );
        }

        const total = list.length;
        const paged = list.slice((page - 1) * pageSize, page * pageSize);
        setData(paged.map((item) => ({ key: item.punchControl_ID, ...item })));
        setPagination((prev) => ({ ...prev, current: page, pageSize, total }));
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    },
    [industryId],
  );

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await instance.get(`/Employee/industry/${industryId}`);
      const employees = Array.isArray(res.data) ? res.data : [];
      setEmployeeOptions(
        employees.map((emp) => ({
          value: emp.employeeId,
          label: emp.employeeName || `Employee ${emp.employeeId}`,
        })),
      );
    } catch (err) {
      console.error("Employee fetch error:", err);
    }
  }, [industryId]);

  useEffect(() => {
    fetchEmployees();
    fetchData(1, pagination.pageSize, "");
  }, []);

  useEffect(() => {
    const timer = setTimeout(
      () => fetchData(1, pagination.pageSize, searchText),
      400,
    );
    return () => clearTimeout(timer);
  }, [searchText]);

  const handleToggleField = async (record, field, value) => {
    try {
      setToggleLoading((prev) => ({
        ...prev,
        [`${record.key}_${field}`]: true,
      }));

      const fd = new FormData();

      fd.append("AttendancePermission_ID", String(record.punchControl_ID));
      fd.append("EmployeeId", String(record.employeeId));
      fd.append("IndustryId", String(record.industryId));

      fd.append(
        "Fingerprint",
        String(field === "fingerprint" ? value : record.fingerprint),
      );

      fd.append("Face", String(field === "face" ? value : record.face));

      fd.append(
        "AllowPunch",
        String(field === "allowPunch" ? value : record.allowPunch),
      );

      // IMPORTANT
      fd.append("Toggle_Status", "true");

      // send old image path if no new image
      fd.append("FaceImage", record.faceImage || "");

      fd.append(
        "Created_Date",
        record.created_Date || new Date().toISOString(),
      );

      fd.append("Updated_Date", new Date().toISOString());

      await instance.put("/hrms/v1/AttendancePermission", fd, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setData((prev) =>
        prev.map((item) =>
          item.key === record.key ? { ...item, [field]: value } : item,
        ),
      );

      message.success("Updated successfully");
    } catch (err) {
      console.error("UPDATE ERROR:", err.response?.data || err);

      message.error(err.response?.data?.message || "Failed to update");
    } finally {
      setToggleLoading((prev) => ({
        ...prev,
        [`${record.key}_${field}`]: false,
      }));
    }
  };
  const handleSubmit = async (values) => {
    try {
      setSubmitLoading(true);

      // =====================================================
      // ✅ IMAGE QUALITY VALIDATION
      // =====================================================
      if (values.capturedPhoto?.startsWith("data:")) {
        const img = new Image();
        img.src = values.capturedPhoto;

        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });

        // ✅ Minimum resolution check
        if (img.width < 400 || img.height < 400) {
          message.error(
            "Image quality is too low. Please capture a clearer face image.",
          );
          setSubmitLoading(false);
          return;
        }

        // ✅ Face detection quality check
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
            "Face not detected clearly. Please look straight at the camera.",
          );
          setSubmitLoading(false);
          return;
        }

        // ✅ Blur / confidence check
        if (detection.detection.score < 0.8) {
          message.error(
            "Face image is blurry or unclear. Please capture again.",
          );
          setSubmitLoading(false);
          return;
        }
      }

      // =====================================================
      // EXISTING SAVE FUNCTION
      // =====================================================
      const isEdit = modalState.type === "edit";

      const fd = new FormData();
      fd.append(
        "AttendancePermission_ID",
        isEdit ? modalState.record.punchControl_ID : 0,
      );
      fd.append("EmployeeId", String(values.employeeId || employeeId));

      fd.append("IndustryId", String(industryId));
      fd.append("Fingerprint", String(values.fingerprint));
      fd.append("Face", String(values.face));
      fd.append("AllowPunch", String(values.allowPunch));
      fd.append("Toggle_Status", "true");
      fd.append("Updated_Date", new Date().toISOString());
      fd.append(
        "Created_Date",
        isEdit ? modalState.record.created_Date : new Date().toISOString(),
      );

      if (isEdit && modalState.record?.faceImage) {
        fd.append("FaceImage", modalState.record.faceImage);
      }

      const config = {
        headers: { "Content-Type": "multipart/form-data" },
      };

      if (isEdit)
        await instance.put("/hrms/v1/AttendancePermission", fd, config);
      else await instance.post("/hrms/v1/AttendancePermission", fd, config);

      message.success(
        `Attendance Permission ${isEdit ? "updated" : "created"} successfully`,
      );

      closeModal();

      fetchData(
        isEdit ? pagination.current : 1,
        pagination.pageSize,
        searchText,
      );
    } catch (err) {
      console.error("Save error:", err);
      message.error("Failed to save punch control");
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (record) => {
    if (!record?.punchControl_ID) return;
    try {
      await instance.delete(
        `/hrms/v1/AttendancePermission/${record.punchControl_ID}`,
      );
      message.success("Deleted successfully");
      fetchData(pagination.current, pagination.pageSize, searchText);
    } catch {
      message.error("Failed to delete");
    }
  };

  const columns = useMemo(
    () => [
      {
        title: "Employee Code",
        dataIndex: "employeeCode",
        ...getColumnFilterProps(data, "employeeCode"),
        render: (text) => (
          <span style={{ fontWeight: 500 }}>{text || "-"}</span>
        ),
      },
      {
        title: "Employee Name",
        dataIndex: "employeeName",
        ...getColumnFilterProps(data, "employeeName"),
        render: (text) => (
          <span style={{ fontWeight: 500 }}>{text || "-"}</span>
        ),
      },
      {
        title: "Photo",
        dataIndex: "faceImage",
        align: "center",
        render: (val) =>
          val ? (
            <img
              src={val}
              alt="face"
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                objectFit: "cover",
                border: "1px solid #d9d9d9",
              }}
            />
          ) : (
            <Avatar icon={<UserOutlined />} size={38} />
          ),
      },
      {
        title: "Allow Punch",
        dataIndex: "allowPunch",
        align: "center",
        render: (val, record) => (
          <Switch
            checked={val}
            loading={toggleLoading[`${record.key}_allowPunch`]}
            onChange={(v) => handleToggleField(record, "allowPunch", v)}
            style={{
              background: val
                ? "linear-gradient(135deg, #52c41a 0%, #389e0d 100%)"
                : "linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)",
            }}
          />
        ),
      },

      {
        title: "Face",
        dataIndex: "face",
        align: "center",
        render: (val, record) => (
          <Switch
            checked={val}
            loading={toggleLoading[`${record.key}_face`]}
            onChange={(v) => handleToggleField(record, "face", v)}
            style={{
              background: val
                ? "linear-gradient(135deg, #52c41a 0%, #389e0d 100%)"
                : "linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)",
            }}
          />
        ),
      },

      {
        title: "Fingerprint",
        dataIndex: "fingerprint",
        align: "center",
        render: (val, record) => (
          <Switch
            checked={val}
            loading={toggleLoading[`${record.key}_fingerprint`]}
            onChange={(v) => handleToggleField(record, "fingerprint", v)}
            style={{
              background: val
                ? "linear-gradient(135deg, #52c41a 0%, #389e0d 100%)"
                : "linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)",
            }}
          />
        ),
      },
      getActionColumn({
        roleName: "Admin",
        onEdit: (record) => setModalState({ type: "edit", record }),
        onDelete: handleDelete,
        recordNameKey: "employeeName",
      }),
    ],
    [data, toggleLoading],
  );

  return (
    <>
      <Main
        title="Attendance Permission"
        columns={columns}
        dataSource={data}
        rowKey="key"
        loading={loading}
        showSearch
        searchValue={searchText}
        onSearchChange={setSearchText}
        addButtonTitle="Attendance Permission"
        onAddClick={() => setModalState({ type: "add", record: null })}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => fetchData(page, pageSize, searchText),
          onShowSizeChange: (_, size) => fetchData(1, size, searchText),
        }}
        extraActions={
          <RefreshButton
            onRefresh={() =>
              fetchData(pagination.current, pagination.pageSize, searchText)
            }
          />
        }
      />

      <AttendancePermissionModal
        open={!!modalState.type}
        type={modalState.type}
        record={modalState.record}
        onClose={closeModal}
        onSubmit={handleSubmit}
        confirmLoading={submitLoading}
        employeeOptions={employeeOptions}
        data={data}
      />
    </>
  );
}

export default AttendancePermission;
