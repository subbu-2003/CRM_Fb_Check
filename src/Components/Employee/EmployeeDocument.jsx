import React, { useEffect, useState, useMemo } from "react";
import {
  Modal,
  Button as AntdButton,
  Tag,
  Spin,
  Input,
  Dropdown,
  Tooltip,
  Form,
  Row,
  Col,
  Upload,
} from "antd";
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  MoreOutlined,
  EllipsisOutlined,
  CheckCircleOutlined,
  UploadOutlined,
  PaperClipOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import RefreshButton from "../button/RefreshButton";
import getFileUrl from "../../utils/getFileUrl";
import UpgradeModal from "../FeatureBasedAccess/UpgradeModal";
import { useResourceLimits } from "../../utils/Useresourcelimits";
import { getColumnFilterProps } from "../../utils/tableFilters";

// ─── Constants ────────────────────────────────────────────────────────────────
const MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024;

// ─── File Upload Field ────────────────────────────────────────────────────────

const FileUploadField = ({
  value,
  onChange,
  previewUrl,
  onPreview,
  disabled,
  error,
}) => {
  const inputRef = React.useRef();

  // ── Stable blob URL — only recreate when `value` actually changes ──
  const blobUrl = React.useMemo(() => {
    if (!value) return null;
    return URL.createObjectURL(
      value.type ? value : new Blob([value], { type: "application/pdf" }),
    );
  }, [value]);

  // ── Revoke on unmount or when value changes to avoid memory leaks ──
  React.useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const src = blobUrl || previewUrl;

  const getDisplayName = () => {
    if (value) return value.name;
    if (previewUrl) return previewUrl.split("/").pop()?.split("?")[0] || "File";
    return null;
  };

  const isImageFile = () => {
    if (value) return value.type?.startsWith("image/");
    if (previewUrl)
      return /\.(png|jpg|jpeg|gif|webp|bmp)(\?|$)/i.test(previewUrl);
    return false;
  };

  const getFileIcon = () => {
    const n = (getDisplayName() || "").toLowerCase();
    if (n.endsWith(".pdf")) return "📄";
    if (n.endsWith(".doc") || n.endsWith(".docx")) return "📝";
    return "📎";
  };

  const displayName = getDisplayName();
  const hasFile = !!(value || previewUrl);
  const img = isImageFile();

  return (
    <div>
      <div
        style={{
          width: 120,
          border: error ? "1px solid #ff4d4f" : "1px solid #e8e8e8",
          borderRadius: 8,
          overflow: "hidden",
          background: error ? "#fff1f0" : "#fafafa",
        }}
      >
        {" "}
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > MAX_FILE_SIZE_BYTES) {
              showErrorToast(`${file.name} exceeds the 3 MB limit`);
              return;
            }
            onChange(file);
            // reset so same file can be re-selected
            e.target.value = "";
          }}
        />
        {!hasFile ? (
          <AntdButton
            icon={
              <PaperClipOutlined style={{ fontSize: 13, color: "#475569" }} />
            }
            disabled={disabled}
            onClick={() => inputRef.current.click()}
            type="dashed"
            style={{ width: "100%", height: 72, borderRadius: 0, fontSize: 12 }}
          >
            Attach File
          </AntdButton>
        ) : img ? (
          // ── Image: show thumbnail with hover overlay ──
          <div
            style={{ position: "relative", height: 72, background: "#f0f0f0" }}
          >
            <img
              src={src}
              alt={displayName}
              style={{
                width: "100%",
                height: 72,
                objectFit: "cover",
                display: "block",
              }}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(0,0,0,0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                opacity: 0,
                transition: "opacity 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = 1)}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = 0)}
            >
              <Tooltip title="Preview">
                <div
                  onClick={() => onPreview?.(src)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: "rgba(255,255,255,0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background =
                      "rgba(255,255,255,0.35)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "rgba(255,255,255,0.2)")
                  }
                >
                  <EyeOutlined style={{ color: "#fff", fontSize: 14 }} />
                </div>
              </Tooltip>
              {!disabled && (
                <Tooltip title="Replace">
                  <div
                    onClick={() => inputRef.current.click()}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: "rgba(255,255,255,0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background =
                        "rgba(24,144,255,0.6)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background =
                        "rgba(255,255,255,0.2)")
                    }
                  >
                    <EditOutlined style={{ color: "#fff", fontSize: 14 }} />
                  </div>
                </Tooltip>
              )}
            </div>
          </div>
        ) : (
          // ── Non-image (PDF/doc): open in new tab like ProjectAttachmentsModal ──
          <div style={{ position: "relative", height: 72 }}>
            <div
              onClick={() => window.open(src, "_blank")}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: 72,
                fontSize: 28,
                cursor: "pointer",
              }}
            >
              {getFileIcon()}
            </div>
            {!disabled && (
              <div style={{ position: "absolute", bottom: 4, right: 4 }}>
                <Tooltip title="Replace">
                  <AntdButton
                    size="small"
                    type="text"
                    icon={<EditOutlined />}
                    onClick={(e) => {
                      e.preventDefault();
                      inputRef.current.click();
                    }}
                    style={{ color: "#1890ff", padding: "0 4px" }}
                  />
                </Tooltip>
              </div>
            )}
          </div>
        )}
        <div style={{ padding: "6px 8px" }}>
          <span
            style={{
              fontSize: 11,
              color: "#595959",
              display: "block",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={displayName || ""}
          >
            {displayName || "No file"}
          </span>
        </div>
      </div>
      {error && (
        <div style={{ color: "#ff4d4f", fontSize: 11, marginTop: 3 }}>
          This file is mandatory
        </div>
      )}
    </div>
  );
};

// ─── Helper: fetch existing file via backend axios instance ──────────────────
// const fetchFileAsBlob = async (filePath, filename) => {
//   try {
//     // Use instance (your authenticated axios) to fetch the file as a blob
//     const response = await instance.get(
//       `/EmployeeDocuments/file-stream?path=${encodeURIComponent(filePath)}`,
//       { responseType: "blob" }
//     );
//     return new File([response.data], filename, { type: response.data.type });
//   } catch {
//     return null;
//   }
// };

// ─── Helper: fetch existing file via your backend (not Azure directly) ────────
// const fetchFileViaBackend = async (filePath, filename) => {
//   try {
//     // Use your axios instance which has the Bearer token for YOUR backend
//     const response = await instance.get(`/EmployeeDocuments/file`, {
//       params: { path: filePath },
//       responseType: "blob",
//     });
//     return new File([response.data], filename, { type: response.data.type });
//   } catch {
//     return null;
//   }
// };

// ─── Image with PDF fallback preview ─────────────────────────────────────────
const ImgWithPdfFallback = ({ url }) => {
  const [showPdf, setShowPdf] = React.useState(false);

  if (showPdf) {
    return (
      <iframe
        src={url}
        title="Document Preview"
        style={{ width: "100%", height: 520, border: "none", borderRadius: 8 }}
      />
    );
  }

  return (
    <img
      src={url}
      alt="Document"
      style={{
        maxWidth: "100%",
        maxHeight: 520,
        display: "block",
        margin: "0 auto",
        borderRadius: 8,
      }}
      onError={() => setShowPdf(true)}
    />
  );
};

// ─── Document Form Modal ──────────────────────────────────────────────────────
const DocumentFormModal = ({
  open,
  modalLoading,
  isViewMode,
  isEdit,
  isAdmin,
  employeeName,
  editingRecord,
  onClose,
  onSubmit,
  saveLoading,
  verifyLoading,
  aadhaarVerified,
  onVerifyAadhaar,
  setAadhaarVerified,
  aadhaarFile,
  setAadhaarFile,
  panFile,
  setPanFile,
  dlFile,
  setDlFile,
  photoFile,
  setPhotoFile,
}) => {
  const [form] = Form.useForm();
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const aadhaarNumber = Form.useWatch("aadhaarNumber", form);

  // ─── Cache existing files as blobs when modal opens (edit mode) ──────────────
  const [cachedAadhaarFile, setCachedAadhaarFile] = useState(null);
  const [cachedPanFile, setCachedPanFile] = useState(null);
  const [cachedDlFile, setCachedDlFile] = useState(null);
  const [cachedPhotoFile, setCachedPhotoFile] = useState(null);
  const [cacheLoading, setCacheLoading] = useState(false);

  const [submitAttempted, setSubmitAttempted] = useState(false);

  useEffect(() => {
    if (!open) setSubmitAttempted(false);
  }, [open]);

  useEffect(() => {
    // Reset cache whenever modal closes or record changes
    setCachedAadhaarFile(null);
    setCachedPanFile(null);
    setCachedDlFile(null);
    setCachedPhotoFile(null);

    if (!open || !isEdit || !editingRecord) return;

    // ── Fetch one file from Azure SAS URL (no auth header needed for SAS) ──
    const fetchBlob = async (filePath) => {
      if (!filePath) return null;
      try {
        // ── if already a full URL use directly, else convert via getFileUrl ──
        const fullUrl = filePath.startsWith("http")
          ? filePath
          : getFileUrl(filePath);
        const res = await fetch(fullUrl);
        if (!res.ok) return null;
        const blob = await res.blob();
        // extract filename from URL
        const filename = fullUrl.split("/").pop().split("?")[0] || "file";
        return new File([blob], filename, { type: blob.type });
      } catch {
        return null;
      }
    };

    const cacheAll = async () => {
      setCacheLoading(true);
      try {
        const [a, p, d, ph] = await Promise.all([
          fetchBlob(editingRecord.aadhaarFilePath),
          fetchBlob(editingRecord.panFilePath),
          fetchBlob(editingRecord.drivingLicenseFilePath),
          fetchBlob(editingRecord.photoPath),
        ]);
        setCachedAadhaarFile(a);
        setCachedPanFile(p);
        setCachedDlFile(d);
        setCachedPhotoFile(ph);
      } finally {
        setCacheLoading(false);
      }
    };

    cacheAll();
  }, [open, isEdit, editingRecord]);

  useEffect(() => {
    if (!open) return;
    if (isEdit && editingRecord) {
      form.setFieldsValue({
        aadhaarNumber: editingRecord.aadhaarNumber || "",
        panNumber: editingRecord.panNumber || "", // ✅ normalized key
        dlNumber: editingRecord.drivingLicenseNumber || "",
      });
    } else {
      form.resetFields();
    }
  }, [open, isEdit, editingRecord, form]);

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  const handleSubmit = async () => {
    setSubmitAttempted(true); 

    if (isAdmin) {
      form
        .validateFields()
        .then(async (values) => {
          const finalAadhaar = aadhaarFile || cachedAadhaarFile;
          const finalPan = panFile || cachedPanFile;
          const finalDl = dlFile || cachedDlFile;
          const finalPhoto = photoFile || cachedPhotoFile;

          if (!isEdit) {
            const missing =
              !finalAadhaar ||
              !finalPan ||
              !finalDl ||
              !finalPhoto ||
              finalPhoto.size < 200;

            if (missing) {
              showErrorToast("Please upload all mandatory documents");
              return;
            }
          }

          const payload = new FormData();
          payload.append("EmployeeId", "");
          payload.append("IndustryId", "");
          payload.append("AadhaarNumber", values.aadhaarNumber || "");
          payload.append("PANNumber", values.panNumber || "");
          payload.append("DrivingLicenseNumber", values.dlNumber || "");

          if (finalAadhaar) payload.append("AadhaarFile", finalAadhaar);
          if (finalPan) payload.append("PANFile", finalPan);
          if (finalDl) payload.append("DrivingLicenseFile", finalDl);

          if (finalPhoto && finalPhoto.size >= 200) {
            payload.append("Photo", finalPhoto);
          } else {
            const base64 =
              "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
            const bytes = atob(base64);
            const ab = new ArrayBuffer(bytes.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < bytes.length; i++) ia[i] = bytes.charCodeAt(i);
            payload.append(
              "Photo",
              new File([ab], "photo.png", { type: "image/png" }),
            );
          }
          onSubmit(payload);
        })
        .catch(() => {});
      return;
    }

    // ── Non-admin path ────────────────────────────────────────────────────────
    const missingAadhaar = !aadhaarFile && !editingRecord?.aadhaarFilePath;
    const missingPan = !panFile && !editingRecord?.panFilePath;
    const missingDl = !dlFile && !editingRecord?.drivingLicenseFilePath;

    if (missingAadhaar || missingPan || missingDl) {
      showErrorToast("Please attach all mandatory documents");
      return;
    }

    const payload = new FormData();
    payload.append("EmployeeId", "");
    payload.append("IndustryId", "");

    const finalAadhaar = aadhaarFile || cachedAadhaarFile;
    const finalPan = panFile || cachedPanFile;
    const finalDl = dlFile || cachedDlFile;
    const finalPhoto = cachedPhotoFile; // use cached on edit

    if (finalAadhaar) payload.append("AadhaarFile", finalAadhaar);
    if (finalPan) payload.append("PANFile", finalPan);
    if (finalDl) payload.append("DrivingLicenseFile", finalDl);

    // ── Backend requires Photo — send cached on edit, placeholder on create ──
    if (finalPhoto) {
      payload.append("Photo", finalPhoto);
    } else if (!isEdit) {
      // 1x1 transparent PNG placeholder for new uploads
      const base64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
      const bytes = atob(base64);
      const ab = new ArrayBuffer(bytes.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < bytes.length; i++) ia[i] = bytes.charCodeAt(i);
      const placeholder = new File([ab], "photo.png", { type: "image/png" });
      payload.append("Photo", placeholder);
    }

    onSubmit(payload);
  };

  const openPreview = (url) => {
    setPreviewUrl(url);
    setPreviewOpen(true);
  };

  const modalTitle = isViewMode
    ? `View Documents — ${employeeName?.toUpperCase()}`
    : isEdit
      ? `Edit Documents — ${employeeName?.toUpperCase()}`
      : `Upload Documents — ${employeeName?.toUpperCase()}`;

  const labelStyle = {
    fontSize: 13,
    fontWeight: 600,
    color: "#475569",
    marginBottom: 3,
    display: "block",
  };
  const inputStyle = {
    borderRadius: 8,
    fontSize: 13,
    height: 36,
    border: "1px solid #d9d9d9",
  };
  const rowStyle = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "0 20px",
    alignItems: "start",
    paddingBottom: 8,
    marginBottom: 8,
  };

  // view mode div style — use this for all 3 text fields
  const viewDivStyle = {
    padding: "8px 12px",
    background: "#f8faff",
    border: "1px solid #e6edf8",
    borderRadius: 8,
    fontSize: 13,
    color: "#334155",
    minHeight: 36,
  };

  return (
    <>
      <Modal
        title={
          <span style={{ fontWeight: 700, fontSize: 16 }}>{modalTitle}</span>
        }
        open={open}
        onCancel={handleClose}
        maskClosable={false}
        destroyOnHidden
        footer={null}
        width={780}
        centered
        styles={{ body: { padding: 0 } }}
      >
        <Spin
          spinning={modalLoading || cacheLoading}
          tip={cacheLoading ? "Loading existing files..." : undefined}
        >
          <div
            style={{
              padding: "50px 24px 18px",
              overflowY: "auto",
              scrollbarWidth: "thin",
              maxHeight: "calc(70vh - 64px)",
            }}
          >
            <Form form={form} layout="vertical">
              {/* ── Non-admin: only 3 files ── */}
              {!isAdmin && (
                <div
                  style={{
                    display: "flex",
                    gap: 16,
                    marginBottom: 20,
                    flexWrap: "wrap",
                  }}
                >
                  {[
                    {
                      label: "Aadhaar File",
                      value: aadhaarFile,
                      onChange: setAadhaarFile,
                      path: editingRecord?.aadhaarFilePath,
                      error:
                        submitAttempted &&
                        !aadhaarFile &&
                        !editingRecord?.aadhaarFilePath, // ADD
                    },
                    {
                      label: "PAN File",
                      value: panFile,
                      onChange: setPanFile,
                      path: editingRecord?.panFilePath,
                      error:
                        submitAttempted &&
                        !panFile &&
                        !editingRecord?.panFilePath, // ADD
                    },
                    {
                      label: "Driving Licence File",
                      value: dlFile,
                      onChange: setDlFile,
                      path: editingRecord?.drivingLicenseFilePath,
                      error:
                        submitAttempted &&
                        !dlFile &&
                        !editingRecord?.drivingLicenseFilePath, // ADD
                    },
                  ].map(
                    (
                      { label, value, onChange, path, error }, // ADD `error` here too
                    ) => (
                      <div key={label} style={{ flex: 1, minWidth: 180 }}>
                        <label style={labelStyle}>
                          <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                            *
                          </span>
                          {label}
                        </label>
                        <FileUploadField
                          value={value}
                          onChange={onChange}
                          previewUrl={path || null}
                          onPreview={openPreview}
                          error={error} // ADD
                        />
                      </div>
                    ),
                  )}
                </div>
              )}

              {/* ── Aadhaar row (admin only) ── */}
              {isAdmin && (
                <div style={rowStyle}>
                  <div>
                    <label style={labelStyle}>
                      <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                        *
                      </span>
                      Aadhaar Card Number
                    </label>
                    {isViewMode ? (
                      <div style={viewDivStyle}>
                        {editingRecord?.aadhaarNumber || (
                          <span style={{ color: "#94a3b8" }}>Not provided</span>
                        )}
                      </div>
                    ) : (
                      <Form.Item
                        name="aadhaarNumber"
                        style={{ marginBottom: 0 }}
                        validateTrigger={["onChange", "onBlur"]}
                        rules={[
                          {
                            required: true,
                            message: "Aadhaar number is required",
                          },
                          { pattern: /^\d{12}$/, message: "Must be 12 digits" },
                        ]}
                      >
                        <Input
                          placeholder="12-digit Aadhaar"
                          maxLength={12}
                          style={inputStyle}
                        />
                      </Form.Item>
                    )}
                  </div>
                  <div>
                    <label style={labelStyle}>
                      {!isEdit && (
                        <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                          *
                        </span>
                      )}
                      Aadhaar File
                    </label>

                    <FileUploadField
                      value={aadhaarFile}
                      onChange={setAadhaarFile}
                      previewUrl={editingRecord?.aadhaarFilePath || null}
                      onPreview={openPreview}
                      disabled={isViewMode}
                      error={
                        submitAttempted &&
                        !isEdit &&
                        !aadhaarFile &&
                        !cachedAadhaarFile
                      } // ADD
                    />
                  </div>
                </div>
              )}

              {/* ── PAN row (admin only) ── */}
              {isAdmin && (
                <div style={rowStyle}>
                  <div>
                    <label style={labelStyle}>
                      <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                        *
                      </span>
                      PAN Card Number
                    </label>
                    {isViewMode ? (
                      <div style={viewDivStyle}>
                        {editingRecord?.pANNumber ||
                          editingRecord?.panNumber || (
                            <span style={{ color: "#94a3b8" }}>
                              Not provided
                            </span>
                          )}
                      </div>
                    ) : (
                      <Form.Item
                        name="panNumber"
                        style={{ marginBottom: 0 }}
                        validateTrigger={["onChange", "onBlur"]}
                        rules={[
                          { required: true, message: "PAN number is required" },
                          {
                            pattern: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
                            message: "Invalid PAN (e.g. ABCDE1234F)",
                          },
                        ]}
                      >
                        <Input
                          placeholder="ABCDE1234F"
                          maxLength={10}
                          onChange={(e) =>
                            form.setFieldsValue({
                              panNumber: e.target.value.toUpperCase(),
                            })
                          }
                          style={{ ...inputStyle, textTransform: "uppercase" }}
                        />
                      </Form.Item>
                    )}
                  </div>
                  <div>
                    <label style={labelStyle}>
                      {!isEdit && (
                        <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                          *
                        </span>
                      )}
                      PAN File
                    </label>

                    <FileUploadField
                      value={panFile}
                      onChange={setPanFile}
                      previewUrl={editingRecord?.panFilePath || null}
                      onPreview={openPreview}
                      disabled={isViewMode}
                      error={
                        submitAttempted && !isEdit && !panFile && !cachedPanFile
                      } // ADD
                    />
                  </div>
                </div>
              )}

              {/* ── Driving Licence row (admin only) ── */}
              {/* ── Driving Licence row (admin only) ── */}
              {isAdmin && (
                <div style={{ ...rowStyle, borderBottom: "1px solid #f3f4f6" }}>
                  <div>
                    <label style={labelStyle}>
                      <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                        *
                      </span>
                      Driving Licence Number
                    </label>
                    {isViewMode ? (
                      <div
                        style={{
                          padding: "8px 12px",
                          background: "#f8faff",
                          border: "1px solid #e6edf8",
                          borderRadius: 8,
                          fontSize: 13,
                          color: "#334155",
                        }}
                      >
                        {editingRecord?.drivingLicenseNumber || (
                          <span style={{ color: "#94a3b8" }}>Not provided</span>
                        )}
                      </div>
                    ) : (
                      <Form.Item
                        name="dlNumber"
                        style={{ marginBottom: 0 }}
                        validateTrigger={["onChange", "onBlur"]}
                        rules={[
                          {
                            required: true,
                            message: "Driving licence number is required",
                          },
                          {
                            pattern: /^[A-Z0-9]{10,16}$/,
                            message:
                              "Enter a valid licence number (10–16 characters)",
                          },
                        ]}
                      >
                        <Input
                          placeholder="Enter licence number"
                          maxLength={16}
                          onChange={(e) =>
                            form.setFieldsValue({
                              dlNumber: e.target.value
                                .toUpperCase()
                                .replace(/\s/g, ""),
                            })
                          }
                          style={{ ...inputStyle, textTransform: "uppercase" }}
                        />
                      </Form.Item>
                    )}
                  </div>
                  <div>
                    <label style={labelStyle}>
                      {!isEdit && (
                        <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                          *
                        </span>
                      )}
                      Driving Licence File
                    </label>
                    <FileUploadField
                      value={dlFile}
                      onChange={setDlFile}
                      previewUrl={editingRecord?.drivingLicenseFilePath || null}
                      onPreview={openPreview}
                      disabled={isViewMode}
                      error={
                        submitAttempted && !isEdit && !dlFile && !cachedDlFile
                      } // ADD
                    />
                  </div>
                </div>
              )}

              {/* ── Passport Photo (admin only) ── */}
              {isAdmin && (
                <div
                  style={{ ...rowStyle, borderBottom: "none", marginBottom: 0 }}
                >
                  <div>
                    <label style={labelStyle}>
                      {!isEdit && (
                        <span style={{ color: "#ff4d4f", marginRight: 4 }}>
                          *
                        </span>
                      )}
                      Passport Size Photo
                    </label>
                    <FileUploadField
                      value={photoFile}
                      onChange={setPhotoFile}
                      previewUrl={
                        editingRecord?.photoPath &&
                        cachedPhotoFile &&
                        cachedPhotoFile.size >= 200
                          ? editingRecord.photoPath
                          : null
                      }
                      onPreview={openPreview}
                      disabled={isViewMode}
                      error={
                        submitAttempted &&
                        !isEdit &&
                        !photoFile &&
                        (!cachedPhotoFile || cachedPhotoFile.size < 200)
                      } // ADD
                    />
                  </div>
                  <div></div>
                </div>
              )}
            </Form>
          </div>

          {/* ── Sticky Footer ── */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              padding: "12px 24px",
              borderTop: "1px solid #e6edf8",
              background: "#fff",
              flexShrink: 0,
            }}
          >
            <AntdButton
              style={{ minWidth: 80, height: 36, borderRadius: 8 }}
              disabled={saveLoading}
              onClick={handleClose}
            >
              Cancel
            </AntdButton>
            {!isViewMode && (
              <AntdButton
                type="primary"
                className="custom-btn"
                style={{
                  minWidth: 110,
                  height: 36,
                  borderRadius: 8,
                  fontWeight: 600,
                }}
                loading={saveLoading}
                onClick={handleSubmit}
              >
                {isEdit ? "Update" : "Submit"}
              </AntdButton>
            )}
          </div>
        </Spin>
      </Modal>

      {/* ── File Preview Modal ── */}
      <Modal
        open={previewOpen}
        onCancel={() => {
          setPreviewOpen(false);
          setPreviewUrl(null);
        }}
        footer={null}
        width={780}
        centered
        title="Document Preview"
        destroyOnClose
      >
        {previewUrl &&
          (() => {
            const url = previewUrl;

            // For blob: URLs created from a local File, check the staged file objects
            const stagedFiles = [
              aadhaarFile,
              panFile,
              dlFile,
              photoFile,
            ].filter(Boolean);
            const matchedFile = stagedFiles.find(
              (f) => url === URL.createObjectURL(f) || url.startsWith("blob:"),
            );
            const stagedMime = matchedFile?.type || "";

            const isPdf =
              stagedMime === "application/pdf" ||
              url.toLowerCase().includes(".pdf") ||
              url.includes("blob.core.windows.net");
            const isImage =
              stagedMime.startsWith("image/") ||
              /\.(png|jpg|jpeg|gif|webp|bmp)(\?|$)/i.test(url);

            if (isPdf && !isImage) {
              return (
                <iframe
                  src={url}
                  title="Document Preview"
                  style={{
                    width: "100%",
                    height: 520,
                    border: "none",
                    borderRadius: 8,
                  }}
                />
              );
            }
            return (
              <img
                src={url}
                alt="Document"
                style={{
                  maxWidth: "100%",
                  maxHeight: 520,
                  display: "block",
                  margin: "0 auto",
                  borderRadius: 8,
                }}
              />
            );
          })()}
      </Modal>
    </>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const EmployeeDocument = () => {
  const industryId = Number(localStorage.getItem("industryId")) || 1;

  // ── Role / self-service detection ──
  // Adjust these keys to match what your app stores in localStorage
  const roleName = localStorage.getItem("roleName") || "";
  const selfEmployeeId = Number(localStorage.getItem("employeeId")) || null;
  const isAdmin = roleName.toLowerCase() === "admin";

  // ── Table state ──
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });
  // const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  // ── Modal state ──
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const {
    isStorageFull,
    storageUsedMB,
    storageLimitMB,
    refresh: refreshResourceLimits,
  } = useResourceLimits();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  // ── Form state ──
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [panFile, setPanFile] = useState(null);
  const [dlFile, setDlFile] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [aadhaarVerified, setAadhaarVerified] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);

  // ─── Fetch employees ──────────────────────────────────────────────────────
  const fetchEmployees = async (page = 1, pageSize = 10, keyword = "") => {
    try {
      setLoading(true);

      // Non-admins only ever see themselves
      if (!isAdmin && selfEmployeeId) {
        const { data } = await instance.get(
          `/EmployeeDynamic/${selfEmployeeId}`,
        );
        const emp = data?.employeeRead || data;
        const row = {
          employeeId: emp.employeeId,
          employeeName: emp.employeeName,
          employeeCode: emp.employeeCode || "-",
          departmentName: emp.departmentName || "-",
          designationName: emp.designationName || "-",
          roleName: emp.roleName,
          isActive: emp.isActive,
        };
        setEmployees([row]);
        setPagination({ current: 1, pageSize: 10, total: 1 });
        return;
      }

      const { data } = await instance.get("/EmployeeDynamic/paged", {
        params: {
          industryId,
          PageNumber: page,
          PageSize: pageSize,
          Search: keyword.trim() || undefined,
        },
      });
      const rows = (data.data || []).map((emp) => ({
        employeeId: emp.employeeRead.employeeId,
        employeeName: emp.employeeRead.employeeName,
        employeeCode: emp.employeeRead.employeeCode || "-",
        departmentName: emp.employeeRead.departmentName || "-",
        designationName: emp.employeeRead.designationName || "-",
        roleName: emp.employeeRead.roleName,
        isActive: emp.employeeRead.isActive,
      }));
      setEmployees(rows);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: data.totalCount,
      }));
    } catch {
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees(1, pagination.pageSize);
  }, []);
  useEffect(() => {
    const t = setTimeout(
      () => fetchEmployees(1, pagination.pageSize, searchText),
      400,
    );
    return () => clearTimeout(t);
  }, [searchText]);

  // ─── Fetch document for employee ─────────────────────────────────────────
  const fetchDocumentForEmployee = async (employeeId) => {
    try {
      setModalLoading(true);
      const res = await instance.get(
        `/EmployeeDocuments/get-by-employee/${employeeId}/${industryId}`,
      );
      const d = res.data;
      if (!d) return null;
      // Normalize all possible casing variants to consistent keys
      return {
        ...d,
        panNumber: d.panNumber || d.pANNumber || "",
        panFilePath: d.panFilePath || d.pANFilePath || "",
        aadhaarFilePath: d.aadhaarFilePath || "",
        drivingLicenseFilePath: d.drivingLicenseFilePath || "",
        photoPath: d.photoPath || "",
      };
    } catch {
      return null;
    } finally {
      setModalLoading(false);
    }
  };

  // ─── Reset form ───────────────────────────────────────────────────────────
  const resetForm = () => {
    setAadhaarFile(null);
    setPanFile(null);
    setDlFile(null);
    setPhotoFile(null);
    setAadhaarVerified(false);
    setEditingRecord(null);
  };

  // ─── Open modal ───────────────────────────────────────────────────────────
  const openModal = async (employee, viewOnly = false) => {
    setSelectedEmployee(employee);
    setIsViewMode(viewOnly);

    const doc = await fetchDocumentForEmployee(employee.employeeId);

    console.log("Fetched Doc:", doc);

    setEditingRecord(doc || null);
    setIsEdit(!!doc);

    setModalOpen(true);
  };

  // ─── Aadhaar verify ───────────────────────────────────────────────────────
  const handleVerifyAadhaar = async (aadhaarNumber) => {
    if (!aadhaarNumber?.trim()) {
      showErrorToast("Please enter the Aadhaar number first");
      return;
    }
    if (!/^\d{12}$/.test(aadhaarNumber.replace(/\s/g, ""))) {
      showErrorToast("Aadhaar number must be 12 digits");
      return;
    }
    try {
      setVerifyLoading(true);
      // TODO: replace with real endpoint
      await new Promise((r) => setTimeout(r, 800));
      setAadhaarVerified(true);
      showSuccessToast("Aadhaar verified successfully");
    } catch {
      showErrorToast("Aadhaar verification failed");
    } finally {
      setVerifyLoading(false);
    }
  };

  // ─── Save ─────────────────────────────────────────────────────────────────
  const handleSave = async (payload) => {
    if (isStorageFull) {
      setModalOpen(false);
      setUpgradeOpen(true);
      return;
    }
    try {
      setSaveLoading(true);
      payload.set("EmployeeId", String(selectedEmployee.employeeId));
      payload.set("IndustryId", String(industryId));
      payload.set("IsVerified", String(isAdmin ? aadhaarVerified : false));

      if (isEdit) {
        payload.set("Id", String(editingRecord.id));
        await instance.put("/EmployeeDocuments/update", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        showSuccessToast("Documents updated successfully");
      } else {
        await instance.post("/EmployeeDocuments/create", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        showSuccessToast("Documents uploaded successfully");
      }

      refreshResourceLimits();
      setModalOpen(false);
      resetForm();
      fetchEmployees(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      // ✅ Fix: always convert error to string before passing to toast
      const msg =
        typeof err?.response?.data === "string"
          ? err.response.data
          : err?.response?.data?.message ||
            err?.response?.data?.title ||
            err?.message ||
            "Failed to save documents";
      showErrorToast(msg);
    } finally {
      setSaveLoading(false);
    }
  };
  // ─── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async (employee) => {
    const doc = await fetchDocumentForEmployee(employee.employeeId);
    if (!doc) {
      showErrorToast("No documents found for this employee");
      return;
    }
    Modal.confirm({
      title: "Delete Documents",
      icon: <DeleteOutlined style={{ color: "#ff4d4f" }} />,
      content: (
        <span>
          Are you sure you want to delete all documents for{" "}
          <strong>{employee.employeeName}</strong>? This action cannot be
          undone.
        </span>
      ),
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      centered: true,
      onOk: async () => {
        try {
          await instance.delete(`/EmployeeDocuments/delete/${doc.id}`);
          showSuccessToast("Documents deleted");
          fetchEmployees(pagination.current, pagination.pageSize, searchText);
        } catch {
          showErrorToast("Failed to delete documents");
        }
      },
    });
  };

  // ─── Handle modal close (including "switch to edit" from view mode) ────────
  const handleModalClose = (action) => {
    if (action === "switchToEdit") {
      setIsViewMode(false);
      return;
    }
    setModalOpen(false);
    resetForm();
  };

  // ─── Table columns ─────────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      {
        title: "S.No",
        key: "serialNo",
        width: 70,
        render: (_, __, index) =>
          (pagination.current - 1) * pagination.pageSize + index + 1,
      },
      {
        key: "employeeName",
        title: "Name",
        dataIndex: "employeeName",
        render: (text, record) => (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: "#e0e7ff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: 600,
                color: "#4f46e5",
                border: "1px solid #c7d2fe",
                flexShrink: 0,
              }}
            >
              {text?.charAt(0)?.toUpperCase() || "?"}
            </div>
            <div>
              <div style={{ fontWeight: 500, fontSize: 13 }}>{text}</div>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>
                {record.employeeCode}
              </div>
            </div>
          </div>
        ),
      },
      {
        key: "departmentName",
        title: "Department",
        dataIndex: "departmentName",
        render: (t) => <span style={{ color: "#475569" }}>{t}</span>,
        ...getColumnFilterProps(employees, "departmentName"),
      },
      {
        key: "designationName",
        title: "Designation",
        dataIndex: "designationName",
        render: (t) => <span style={{ color: "#475569" }}>{t}</span>,
        ...getColumnFilterProps(employees, "designationName"),
      },
      {
        key: "roleName",
        title: "Role",
        dataIndex: "roleName",
        render: (t) => <Tag color="purple">{t}</Tag>,
      },
      {
        key: "status",
        title: "Status",
        render: (_, record) => (
          <Tag color={record.isActive ? "green" : "red"}>
            {record.isActive ? "Active" : "Inactive"}
          </Tag>
        ),
      },
      {
        key: "actions",
        title: <EllipsisOutlined />,
        width: 50,
        fixed: "right",
        render: (_, record) => {
          const items = [
            ...(isAdmin
              ? [
                  {
                    key: "view",
                    label: "View Documents",
                    icon: <EyeOutlined />,
                    onClick: () => openModal(record, true),
                  },
                ]
              : []),

            {
              key: "edit",
              label: "Upload / Edit Documents",
              icon: <EditOutlined />,
              onClick: () => openModal(record, false),
            },
            // Delete only for admins
            ...(isAdmin
              ? [
                  {
                    key: "delete",
                    label: (
                      <span style={{ color: "#ef4444" }}>Delete Documents</span>
                    ),
                    icon: <DeleteOutlined style={{ color: "#ef4444" }} />,
                    onClick: () => handleDelete(record),
                  },
                ]
              : []),
          ];
          return (
            <Dropdown menu={{ items }} trigger={["click"]}>
              <AntdButton type="text" icon={<MoreOutlined />} />
            </Dropdown>
          );
        },
      },
    ],
    [employees, isAdmin],
  );

  // ─── Row selection (checkbox) ────────────────────────────────────────────
  // const rowSelection = isAdmin
  //   ? {
  //       type: "checkbox",
  //       selectedRowKeys,
  //       onChange: (keys) => setSelectedRowKeys(keys),
  //     }
  //   : undefined;

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <>
      {/* <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }`}</style> */}

      <Main
        title="Employee Document"
        // addButtonTitle="Upload Documents"
        columns={columns}
        dataSource={employees}
        loading={loading}
        rowKey="employeeId"
        // rowSelection={rowSelection}
        pagination={
          isAdmin
            ? {
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: pagination.total,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50", "100"],
                onChange: (page, size) => {
                  setPagination((p) => ({
                    ...p,
                    current: page,
                    pageSize: size,
                  }));
                  fetchEmployees(page, size, searchText);
                },
                showTotal: (total, range) =>
                  `${range[0]}–${range[1]} of ${total} employees`,
              }
            : false
        }
        // onAddClick={() =>
        //   showErrorToast(
        //     "Select an employee from the table and use the Edit action to upload documents"
        //   )
        // }
        showSearch={isAdmin}
        searchValue={searchText}
        onSearchChange={(val) => setSearchText(val)}
        extraActions={
          isAdmin && (
            <RefreshButton
              onRefresh={() =>
                fetchEmployees(
                  pagination.current,
                  pagination.pageSize,
                  searchText,
                )
              }
            />
          )
        }
      />

      {/* ── Document Form Modal ── */}
      <DocumentFormModal
        open={modalOpen}
        modalLoading={modalLoading}
        isViewMode={isViewMode}
        isEdit={isEdit}
        isAdmin={isAdmin}
        employeeName={selectedEmployee?.employeeName}
        editingRecord={editingRecord}
        onClose={handleModalClose}
        onSubmit={handleSave}
        saveLoading={saveLoading}
        verifyLoading={verifyLoading}
        aadhaarVerified={aadhaarVerified}
        onVerifyAadhaar={handleVerifyAadhaar}
        setAadhaarVerified={setAadhaarVerified}
        aadhaarFile={aadhaarFile}
        setAadhaarFile={setAadhaarFile}
        panFile={panFile}
        setPanFile={setPanFile}
        dlFile={dlFile}
        setDlFile={setDlFile}
        photoFile={photoFile}
        setPhotoFile={setPhotoFile}
      />

      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        type="storage"
        used={storageUsedMB}
        limit={storageLimitMB}
        unit="MB"
      />
    </>
  );
};

export default EmployeeDocument;
