import React, { useState, useEffect, useCallback } from "react";
import {
  Row, Col, Button, Space, Tag, Modal, Form, Input,
  DatePicker, Select, Divider, Checkbox, Avatar,
  Empty, Spin, message, Typography, Tooltip, Tabs, Badge, Upload, Popconfirm, Breadcrumb
} from "antd";
import {
  ArrowLeftOutlined, CalendarOutlined,
  CheckCircleOutlined, ClockCircleOutlined, PlusCircleOutlined,
  TeamOutlined, ProjectOutlined,
  HistoryOutlined, EditOutlined, CheckOutlined,
  PlusOutlined, MinusCircleOutlined, PaperClipOutlined,
  UploadOutlined, FileImageOutlined, EyeOutlined, DownOutlined,
  FlagOutlined, LoadingOutlined, DeleteOutlined, DownloadOutlined,
  MessageOutlined,
  FilePdfOutlined, FileWordOutlined, FileExcelOutlined, FilePptOutlined,
  FileZipOutlined, FileTextOutlined, FileUnknownOutlined
} from "@ant-design/icons";
import CustomButton from "../button/button";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import instance, { BASE_URL } from "../../Axios";
import ProjectChat from "./ProjectChat";
import RefreshButton from "../button/RefreshButton";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isSameOrBefore);

const { Text } = Typography;

const DATA_TYPE_MAP = {
  1: "text", 2: "text", 3: "text", 4: "number",
  5: "email", 6: "tel", 7: "url", 8: "textarea",
  9: "text", 10: "number", 11: "dropdown", 12: "date", 13: "number",
};

const PRIORITY_COLORS = {
  "High Priority": "red", "Medium Priority": "orange",
  "Low Priority": "green", "Critical": "purple",
};
const STATUS_COLORS = {
  "Pending": "gold", "finished": "green", "In Progress": "blue",
  "Completed": "green", "Open": "blue",
};

const MEMBER_COLORS = ["#4f46e5", "#0891b2", "#059669", "#d97706", "#dc2626", "#7c3aed", "#db2777"];

const FILE_TYPE_CONFIG = {
  pdf: { Icon: FilePdfOutlined, bg: "#fff0f0", color: "#ff4d4f" },
  doc: { Icon: FileWordOutlined, bg: "#e6f4ff", color: "#1677ff" },
  docx: { Icon: FileWordOutlined, bg: "#e6f4ff", color: "#1677ff" },
  xls: { Icon: FileExcelOutlined, bg: "#f6ffed", color: "#52c41a" },
  xlsx: { Icon: FileExcelOutlined, bg: "#f6ffed", color: "#52c41a" },
  ppt: { Icon: FilePptOutlined, bg: "#fff7e6", color: "#fa8c16" },
  pptx: { Icon: FilePptOutlined, bg: "#fff7e6", color: "#fa8c16" },
  txt: { Icon: FileTextOutlined, bg: "#f5f5f5", color: "#8c8c8c" },
  csv: { Icon: FileTextOutlined, bg: "#e6fffb", color: "#13c2c2" },
  zip: { Icon: FileZipOutlined, bg: "#f9f0ff", color: "#722ed1" },
  rar: { Icon: FileZipOutlined, bg: "#f9f0ff", color: "#722ed1" },
};
const DEFAULT_FILE_TYPE = { Icon: FileUnknownOutlined, bg: "#fafafa", color: "#bfbfbf" };

const getFileTypeConfig = (displayName = "") => {
  const lower = displayName.toLowerCase();
  const ext = lower.includes(".") ? lower.split(".").pop() : "";
  return FILE_TYPE_CONFIG[ext] || DEFAULT_FILE_TYPE;
};

// Option A tile: colored square, centered icon, hover-to-download
const FileTypeTile = ({ displayName, fileType, onDownload, height = 100 }) => {
  const { Icon, bg, color } = getFileTypeConfig(displayName) !== DEFAULT_FILE_TYPE
    ? getFileTypeConfig(displayName)
    : getFileTypeConfig(`file.${(fileType || "").toLowerCase()}`);
  return (
    <div style={{ position: "relative", height, background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Icon style={{ fontSize: 32, color }} />
      <div
        onClick={(e) => { e.stopPropagation(); onDownload(); }}
        style={{
          position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)",
          display: "flex", alignItems: "center", justifyContent: "center",
          opacity: 0, transition: "opacity 0.2s", cursor: "pointer",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = 1)}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = 0)}
      >
        <DownloadOutlined style={{ color: "#fff", fontSize: 20 }} />
      </div>
    </div>
  );
};

const AttachmentsModal = ({ taskId, projectId, open, onClose }) => {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [failedImages, setFailedImages] = useState(new Set());

  const employeeId = localStorage.getItem("employeeId") || "";
  const employeeName = localStorage.getItem("employeeName") || String(employeeId);

  const getFullUrl = (att) => {
    const path = att.filePath || att.fileUrl || "";
    if (!path) return "";
    if (path.startsWith("http")) return path;
    const staticBase = BASE_URL.replace(/\/api\/?$/, "");
    return `${staticBase}${path.startsWith("/") ? path : `/${path}`}`;
  };

  const fetchAttachments = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const { data } = await instance.get(`/TaskAttachment/task/${taskId}`);
      const list = Array.isArray(data) ? data : data?.data || [];
      setAttachments(list);
      setFailedImages(new Set());
    } catch { setAttachments([]); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (open && taskId) fetchAttachments();
    else { setAttachments([]); setFailedImages(new Set()); }
  }, [open, taskId]);

  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("taskId", taskId);
      formData.append("uploadedBy", employeeName);
      formData.append("files", file);
      await instance.post("/TaskAttachment/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      message.success("Attachment uploaded!");
      onSuccess?.("ok");
      fetchAttachments();
    } catch (err) {
      message.error(err?.response?.data?.message || "Failed to upload attachment");
      onError?.(err);
    } finally {
      setUploading(false);
    }
  };

  const getDisplayName = (att) => {
    const base =
      att.originalFileName || att.fileName || att.originalName ||
      att.name || att.filePath?.split("/").pop() || "File";

    if (base.includes(".")) return base; // already has extension

    // Try to extract extension from filePath URL
    const urlPath = att.filePath || att.fileUrl || "";
    const urlExt = urlPath.split("?")[0].split(".").pop().toLowerCase();
    if (urlExt && urlExt.length <= 5) {
      return `${base}.${urlExt}`;
    }

    // Fallback to fileType
    if (att.fileType) {
      return `${base}.${att.fileType.toLowerCase()}`;
    }

    return base;
  };

  const isImage = (att) => {
    if (att.fileType) {
      return /^(JPG|JPEG|PNG|GIF|WEBP|SVG|BMP)$/i.test(att.fileType);
    }
    const name = getDisplayName(att).toLowerCase();
    const filePath = (att.filePath || att.fileUrl || "").toLowerCase();
    return /\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(name) ||
      /\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(filePath);
  };

  const getFileIcon = (att) => {
    const n = getDisplayName(att).toLowerCase();
    const ext = n.split(".").pop();
    const config = {
      pdf: { label: "PDF", bg: "#fff0f0", color: "#ff4d4f" },
      doc: { label: "DOC", bg: "#e6f4ff", color: "#1677ff" },
      docx: { label: "DOC", bg: "#e6f4ff", color: "#1677ff" },
      xls: { label: "XLS", bg: "#f6ffed", color: "#52c41a" },
      xlsx: { label: "XLS", bg: "#f6ffed", color: "#52c41a" },
      ppt: { label: "PPT", bg: "#fff7e6", color: "#fa8c16" },
      pptx: { label: "PPT", bg: "#fff7e6", color: "#fa8c16" },
      txt: { label: "TXT", bg: "#f5f5f5", color: "#595959" },
      csv: { label: "CSV", bg: "#e6fffb", color: "#13c2c2" },
      zip: { label: "ZIP", bg: "#f9f0ff", color: "#722ed1" },
      rar: { label: "RAR", bg: "#f9f0ff", color: "#722ed1" },
    }[ext] || { label: ext?.toUpperCase() || "FILE", bg: "#fafafa", color: "#8c8c8c" };

    return (
      <div style={{
        width: "100%", height: "100%",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        background: config.bg, gap: 6,
      }}>
        {/* File shape icon */}
        <div style={{
          width: 36, height: 44, borderRadius: "3px 8px 3px 3px",
          background: "#fff", border: `1.5px solid ${config.color}30`,
          display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative", boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        }}>
          {/* Folded corner */}
          <div style={{
            position: "absolute", top: 0, right: 0,
            width: 10, height: 10,
            background: config.bg,
            borderLeft: `1.5px solid ${config.color}30`,
            borderBottom: `1.5px solid ${config.color}30`,
            borderRadius: "0 0 0 3px",
          }} />
          <span style={{
            fontSize: 9, fontWeight: 800, color: config.color,
            letterSpacing: 0.3, marginTop: 4,
          }}>
            {config.label}
          </span>
        </div>
      </div>
    );
  };

  return (
    <>
      <Modal
        title={
          <Space>
            <PaperClipOutlined />
            Attachments
            {attachments.length > 0 && <Tag color="blue">{attachments.length}</Tag>}
          </Space>
        }
        open={open} onCancel={onClose} footer={null} width={640} destroyOnClose
      >
        <Upload
          customRequest={handleUpload}
          showUploadList={false}
          multiple={false}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        >
          <Button
            icon={<UploadOutlined />}
            loading={uploading}
            type="dashed"
            size="small"
            style={{ width: "100%", marginBottom: 12 }}
          >
            {uploading ? "Uploading..." : "Upload Attachment"}
          </Button>
        </Upload>

        {loading ? (
          <div style={{ textAlign: "center", padding: 40 }}><Spin /></div>
        ) : attachments.length === 0 ? (
          <Empty description="No attachments yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {attachments.map((att, idx) => {
              const url = getFullUrl(att);
              const img = isImage(att);
              const displayName = getDisplayName(att);
              const hasFailed = failedImages.has(idx);
              return (
                <div key={att.taskAttachmentId ?? att.fileId ?? idx}
                  style={{
                    width: 140, border: "1px solid #e8e8e8",
                    borderRadius: 8, overflow: "hidden", background: "#fafafa",
                  }}
                >
                  {img ? (
                    <div onClick={() => !hasFailed && setPreviewImage(url)}
                      style={{ position: "relative", cursor: hasFailed ? "default" : "pointer", height: 100, background: "#f0f0f0" }}
                    >
                      {hasFailed ? (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 100, fontSize: 32, color: "#bbb" }}>
                          <FileImageOutlined />
                        </div>
                      ) : (
                        <>
                          <img src={url} alt={displayName}
                            style={{ width: "100%", height: 100, objectFit: "cover", display: "block" }}
                            onError={() => setFailedImages((prev) => new Set([...prev, idx]))}
                          />
                          <div style={{
                            position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            opacity: 0, transition: "opacity 0.2s",
                          }}
                            onMouseEnter={(e) => (e.currentTarget.style.opacity = 1)}
                            onMouseLeave={(e) => (e.currentTarget.style.opacity = 0)}
                          >
                            <EyeOutlined style={{ color: "#fff", fontSize: 22 }} />
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <FileTypeTile
                      displayName={displayName}
                        fileType={att.fileType}
                      onDownload={async () => {
                        try {
                          const response = await fetch(url);
                          if (!response.ok) throw new Error();
                          const blob = await response.blob();
                          const blobUrl = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = blobUrl;
                          a.download = displayName;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(blobUrl);
                        } catch {
                          message.error("Failed to download attachment");
                        }
                      }}
                      height={100}
                    />
                  )}
                  <div style={{ padding: "6px 8px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                      <Text style={{ fontSize: 11, color: "#595959", flex: 1, minWidth: 0 }} ellipsis={{ tooltip: displayName }}>
                        {displayName}
                      </Text>
                      <Tooltip title="Download">
                        <div
                          onClick={async () => {
                            try {
                              const response = await fetch(url);
                              if (!response.ok) throw new Error();
                              const blob = await response.blob();
                              const blobUrl = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = blobUrl;
                              a.download = displayName;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              URL.revokeObjectURL(blobUrl);
                            } catch {
                              message.error("Failed to download attachment");
                            }
                          }}
                          style={{
                            width: 22, height: 22, borderRadius: "50%",
                            background: "#f6ffed", border: "1px solid #b7eb8f",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            cursor: "pointer", flexShrink: 0, transition: "all 0.2s",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = "#52c41a";
                            e.currentTarget.querySelector("span").style.color = "#fff";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "#f6ffed";
                            e.currentTarget.querySelector("span").style.color = "#52c41a";
                          }}
                        >
                          <DownloadOutlined style={{ fontSize: 11, color: "#52c41a" }} />
                        </div>
                      </Tooltip>
                    </div>
                    <div style={{ fontSize: 10, color: "#aaa", marginTop: 2 }}>
                      {att.uploadedBy} · {att.uploadedDate ? dayjs.utc(att.uploadedDate).tz("Asia/Kolkata").format("MMM DD") : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      <Modal
        open={!!previewImage}
        footer={null}
        onCancel={() => setPreviewImage(null)}
        width={820}
        centered
        destroyOnClose
      >
        {previewImage && (
          <img src={previewImage} alt="preview"
            style={{ maxWidth: "90%", maxHeight: "80vh", objectFit: "contain", display: "block", margin: "0 auto" }}
          />
        )}
      </Modal>
    </>
  );
};

// ─── Overview Attachments Panel ───────────────────────────────────────────────
const OverviewAttachmentsPanel = ({ projectId }) => {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [failedImages, setFailedImages] = useState(new Set());
  const [deletingId, setDeletingId] = useState(null);        // ← NEW
  const employeeName = localStorage.getItem("employeeName") || "";

  const getFullUrl = (att) => {
    const path = att.fileUrl || "";
    if (!path) return "";
    if (path.startsWith("http")) return path;
    const staticBase = BASE_URL.replace(/\/api\/?$/, "");
    return `${staticBase}${path.startsWith("/") ? path : `/${path}`}`;
  };

  // REPLACE WITH:
  const getDisplayName = (att) => {
    const base = att.originalFileName || att.fileName ||
      att.filePath?.split("/").pop() ||
      att.fileUrl?.split("/").pop() || "File";
    // Append extension from fileType if base has no extension
    if (att.fileType && !base.includes(".")) {
      return `${base}.${att.fileType.toLowerCase()}`;
    }
    return base;
  };

  const isImage = (att) => {
    if (att.fileType) {
      return /^(JPG|JPEG|PNG|GIF|WEBP|SVG|BMP)$/i.test(att.fileType.trim());
    }
    return /\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(att.fileUrl || "");
  };

  const getFileIcon = (att) => {
    const n = getDisplayName(att).toLowerCase();
    if (n.endsWith(".pdf")) return "📄";
    if (n.endsWith(".doc") || n.endsWith(".docx")) return "📝";
    if (n.endsWith(".xls") || n.endsWith(".xlsx")) return "📊";
    if (n.endsWith(".txt")) return "📃";
    return "📎";
  };

  const fetchAttachments = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const { data } = await instance.get(`/ProjectAttachment/project/${projectId}`);
      const list = Array.isArray(data) ? data : data?.data || [];
      setAttachments(list);
      setFailedImages(new Set());
    } catch {
      setAttachments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttachments();
  }, [projectId]);

  // ✅ REPLACE with this in OverviewAttachmentsPanel
  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("projectId", projectId);
      formData.append("uploadedBy", employeeName);
      formData.append("files", file);          // ← "files" plural
      await instance.post("/ProjectAttachment/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      message.success("Attachment uploaded!");
      onSuccess?.("ok");
      fetchAttachments();
    } catch (err) {
      message.error(err?.response?.data?.message || "Failed to upload attachment");
      onError?.(err);
    } finally {
      setUploading(false);
    }
  };

  // ── EDIT: replace attachment ──────────────────────────────────────────────
  const handleEditUpload = async ({ file }, att) => {
    const attId = att.projectAttachmentId ?? att.fileId ?? att.attachmentId;
    try {
      const formData = new FormData();
      formData.append("updatedBy", employeeName);
      formData.append("file", file);
      await instance.put(`/ProjectAttachment/${attId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      message.success("Attachment updated!");
      fetchAttachments();
    } catch {
      message.error("Failed to update attachment");
    }
    return false;
  };

  // ── DELETE attachment ─────────────────────────────────────────────────────
  const handleDelete = async (att) => {
    const attId = att.projectAttachmentId ?? att.fileId ?? att.attachmentId;
    setDeletingId(attId);
    try {
      await instance.delete(`/ProjectAttachment/${attId}`);
      message.success("Attachment deleted!");
      fetchAttachments();
    } catch {
      message.error("Failed to delete attachment");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownload = async (att) => {
    const url = getFullUrl(att);
    const name = getDisplayName(att);
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank");
    }
  };

  return (
    <>
      <div style={{
        background: "#fafafa",
        border: "1px solid #f0f0f0",
        borderRadius: 12,
        padding: "16px 18px",
        marginBottom: 16,
      }}>
        <div style={{
          fontSize: 11, fontWeight: 700, color: "#8c8c8c",
          letterSpacing: 1, textTransform: "uppercase", marginBottom: 12,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <Space size={6}>
            <PaperClipOutlined />
            Attachments
          </Space>
          {attachments.length > 0 && (
            <Tag color="blue" style={{ fontWeight: 600 }}>{attachments.length}</Tag>
          )}
        </div>

        <Upload
          customRequest={handleUpload}
          showUploadList={false}
          multiple={false}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        >
          <Button
            icon={<UploadOutlined />}
            loading={uploading}
            type="dashed"
            size="small"
            style={{ width: "100%", marginBottom: 12 }}
          >
            {uploading ? "Uploading..." : "Upload Attachment"}
          </Button>
        </Upload>

        {loading ? (
          <div style={{ textAlign: "center", padding: 24 }}><Spin size="small" /></div>
        ) : attachments.length === 0 ? (
          <Empty
            description="No attachments"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            style={{ margin: "12px 0" }}
          />
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, maxHeight: 320, overflowY: "auto" }}>
            {attachments.map((att, idx) => {
              console.log("att:", JSON.stringify(att));
              const url = getFullUrl(att);
              const img = isImage(att);
              const displayName = getDisplayName(att);
              const hasFailed = failedImages.has(idx);
              const uid = att.projectAttachmentId ?? idx;
              const attId = att.projectAttachmentId ?? att.fileId ?? att.attachmentId;
              const isDeleting = deletingId === attId;

              return (
                <div key={uid} style={{
                  width: 130, border: "1px solid #e8e8e8", borderRadius: 8,
                  overflow: "hidden", background: "#fff", display: "flex",
                  flexDirection: "column", boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                  opacity: isDeleting ? 0.5 : 1,
                  transition: "opacity 0.2s",
                }}>
                  {img ? (
                    <div style={{ position: "relative", height: 88, background: "#f0f0f0", flexShrink: 0 }}>
                      {hasFailed ? (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 88, fontSize: 28, color: "#bbb" }}>
                          <FileImageOutlined />
                        </div>
                      ) : (
                        <img
                          src={url} alt={displayName}
                          style={{ width: "100%", height: 88, objectFit: "cover", display: "block" }}
                          onError={() => setFailedImages((prev) => new Set([...prev, idx]))}
                        />
                      )}

                      {/* ── Hover overlay: Preview + Edit + Delete ── */}
                      {!hasFailed && (
                        <div
                          style={{
                            position: "absolute", inset: 0,
                            background: "rgba(0,0,0,0.45)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            gap: 8,
                            opacity: 0, transition: "opacity 0.2s",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = 1)}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = 0)}
                        >
                          {/* Preview */}
                          <Tooltip title="Preview">
                            <div
                              onClick={() => setPreviewImage(url)}
                              style={{
                                width: 26, height: 26, borderRadius: "50%",
                                background: "rgba(255,255,255,0.2)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                cursor: "pointer",
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.35)")}
                              onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.2)")}
                            >
                              <EyeOutlined style={{ color: "#fff", fontSize: 13 }} />
                            </div>
                          </Tooltip>

                          {/* Replace */}
                          <Tooltip title="Replace">
                            <Upload
                              showUploadList={false}
                              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                              customRequest={(opts) => handleEditUpload(opts, att)}
                            >
                              <div
                                style={{
                                  width: 26, height: 26, borderRadius: "50%",
                                  background: "rgba(255,255,255,0.2)",
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  cursor: "pointer",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(24,144,255,0.6)")}
                                onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.2)")}
                              >
                                <EditOutlined style={{ color: "#fff", fontSize: 13 }} />
                              </div>
                            </Upload>
                          </Tooltip>

                          {/* Delete */}
                          <Tooltip title="Delete">
                            <Popconfirm
                              title="Delete this attachment?"
                              okText="Yes" cancelText="No"
                              okButtonProps={{ danger: true }}
                              onConfirm={() => handleDelete(att)}
                            >
                              <div
                                style={{
                                  width: 26, height: 26, borderRadius: "50%",
                                  background: "rgba(255,255,255,0.2)",
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  cursor: "pointer",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,77,79,0.6)")}
                                onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.2)")}
                              >
                                {isDeleting
                                  ? <LoadingOutlined style={{ color: "#fff", fontSize: 13 }} />
                                  : <DeleteOutlined style={{ color: "#fff", fontSize: 13 }} />
                                }
                              </div>
                            </Popconfirm>
                          </Tooltip>
                        </div>
                      )}
                    </div>
                  ) : (
                    // ── Non-image file ──
                    <div style={{ position: "relative", height: 88, flexShrink: 0, overflow: "hidden", borderRadius: "8px 8px 0 0" }}>
                      <FileTypeTile displayName={displayName} onDownload={() => handleDownload(att)} height={88} />
                      <div style={{ position: "absolute", bottom: 4, right: 4, display: "flex", gap: 4 }}>
                        <Tooltip title="Replace">
                          <Upload
                            showUploadList={false}
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                            customRequest={(opts) => handleEditUpload(opts, att)}
                          >
                            <Button size="small" type="text" icon={<EditOutlined />}
                              style={{ color: "#1890ff", padding: "0 4px" }} />
                          </Upload>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <Popconfirm
                            title="Delete this attachment?"
                            okText="Yes" cancelText="No"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => handleDelete(att)}
                          >
                            <Button size="small" type="text"
                              icon={isDeleting ? <LoadingOutlined /> : <DeleteOutlined />}
                              style={{ color: "#ff4d4f", padding: "0 4px" }} />
                          </Popconfirm>
                        </Tooltip>
                      </div>
                    </div>
                  )}

                  <div style={{ padding: "6px 8px 8px", flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                    <Tooltip title={displayName}>
                      <Text style={{ fontSize: 11, color: "#595959", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {displayName}
                      </Text>
                    </Tooltip>
                    <div style={{ fontSize: 10, color: "#aaa" }}>
                      {att.uploadedBy} · {att.uploadedDate ? dayjs(att.uploadedDate).format("MMM DD") : ""}
                    </div>
                    <Tooltip title="Download">
                      <div
                        onClick={() => handleDownload(att)}
                        style={{
                          width: 22, height: 22, borderRadius: "50%",
                          background: "#f6ffed", border: "1px solid #b7eb8f",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          cursor: "pointer", flexShrink: 0, transition: "all 0.2s",
                          marginTop: 2, alignSelf: "flex-end",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "#52c41a";
                          e.currentTarget.querySelector("span").style.color = "#fff";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "#f6ffed";
                          e.currentTarget.querySelector("span").style.color = "#52c41a";
                        }}
                      >
                        <DownloadOutlined style={{ fontSize: 11, color: "#52c41a" }} />
                      </div>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={!!previewImage} footer={null} onCancel={() => setPreviewImage(null)} width={820} centered destroyOnClose>
        {previewImage && (
          <img src={previewImage} alt="preview" style={{ maxWidth: "90%", maxHeight: "80vh", objectFit: "contain", display: "block", margin: "0 auto" }} />
        )}
      </Modal>
    </>
  );
};


// ═════════════════════════════════════════════════════════════════════════════
const ProjectDetail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { projectId, projectName } = location.state || {};

<Breadcrumb.Item>{projectName || `Project ${projectId}`}</Breadcrumb.Item>

  const [selectedProject, setSelectedProject] = useState(location.state?.selectedProject || null);
  const [projectLoading, setProjectLoading] = useState(!location.state?.selectedProject);
  const [projectLoadError, setProjectLoadError] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);

  // ── Create Task ──
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [createForm] = Form.useForm();

  // ── Edit Task ──
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [updatingTask, setUpdatingTask] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [editForm] = Form.useForm();
  const [editFileList, setEditFileList] = useState([]);
  const [createFileList, setCreateFileList] = useState([]);
  const [editAttachmentCount, setEditAttachmentCount] = useState(0);

  // ── Attachments ──
  const [attachmentTaskId, setAttachmentTaskId] = useState(null);
  const [isAttachmentOpen, setIsAttachmentOpen] = useState(false);

  const [taskFormFields, setTaskFormFields] = useState({ basicFields: [], dynamicFields: [] });
  const [taskPriorities, setTaskPriorities] = useState([]);
  const [taskStatuses, setTaskStatuses] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [filterPriority, setFilterPriority] = useState(null);
  const [filterStatus, setFilterStatus] = useState(null);


  const [projectMembers, setProjectMembers] = useState(
    location.state?.selectedProject?.projectMembers || []
  );

  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";

  const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);
  const employeeName = localStorage.getItem("employeeName") || String(employeeId);
  const industryId = parseInt(localStorage.getItem("industryId") || "0", 10);

  const allDynamicFields = taskFormFields.dynamicFields || [];
  const DYNAMIC_LIMIT = 10;
  const BASIC_COUNT = taskFormFields.basicFields?.length || 0;
  const visibleCount = Math.max(0, DYNAMIC_LIMIT - BASIC_COUNT);
  const dynamicDefault = allDynamicFields.slice(0, visibleCount);
  const dynamicExtra = allDynamicFields.slice(visibleCount);
  const hasMoreFields = allDynamicFields.length > visibleCount;
  const [messageCount, setMessageCount] = useState(0);
  const handleMessageCountChange = useCallback((count) => setMessageCount(count), []);

  const priorityOptions = (taskPriorities || []).map(p => ({ label: p.priorityName, value: p.priorityId }));
  const statusOptions = (taskStatuses || []).map(s => ({ label: s.statusName, value: s.statusId }));

  // ── Fallback: load project by URL projectId when not passed via navigation state ──
  // (e.g. notification click, direct link, page refresh)
  useEffect(() => {
    if (selectedProject) return;
    if (!projectId) return;

    let cancelled = false;
    setProjectLoading(true);
    setProjectLoadError(false);

    instance.get(`/ProjectDynamic/${projectId}`)
      .then(({ data }) => {
        if (cancelled) return;
        // ProjectDynamic/{id} returns the same shape used elsewhere: { projectRead, projectMembers, ... }
        if (data?.projectRead) {
          setSelectedProject(data);
          setProjectMembers(data.projectMembers || []);
        } else {
          setProjectLoadError(true);
        }
      })
      .catch(() => {
        if (!cancelled) setProjectLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setProjectLoading(false);
      });

    return () => { cancelled = true; };
  }, [projectId, selectedProject]);

  // ── Load tasks/timeline/form-options once we have a project ──
  // Runs when selectedProject is set directly (nav state) or after the
  // fallback fetch above resolves it (e.g. notification click / direct link).
  useEffect(() => {
    if (!selectedProject) return;
    const projId = selectedProject.projectRead.projectId;
    fetchTasks(projId);
    fetchTimeline(projId);
    fetchTaskFormFields();
    fetchTaskPriorities();
    fetchTaskStatuses();
    fetchProjectMembers(projId);
  }, [selectedProject?.projectRead?.projectId]);

  const fetchProjectMembers = async (pid) => {
    try {
      const { data } = await instance.get(`/ProjectDynamic/${pid}`);
      setProjectMembers(data.projectMembers || []);
    } catch { setProjectMembers([]); }
  };

  const fetchTasks = async (pid) => {
    setTasksLoading(true);
    try {
      const { data } = await instance.get(`/TaskDynamic/project/${pid}`);
      setTasks(Array.isArray(data) ? data : data?.data || []);
    } catch { setTasks([]); }
    finally { setTasksLoading(false); }
  };

  const fetchTaskFormFields = async () => {
    try {
      const { data } = await instance.get(`/TaskFieldForm/industry/${industryId}`);
      setTaskFormFields(data);
    } catch { setTaskFormFields({ basicFields: [], dynamicFields: [] }); }
  };

  const fetchTaskPriorities = async () => {
    setLoadingOptions(true);
    try {
      const { data } = await instance.get(`/TasksPriority/GetByIndustryId/${industryId}`);
      setTaskPriorities(data);
    } catch {
      setTaskPriorities([
        { priorityId: 1, priorityName: "Low" },
        { priorityId: 2, priorityName: "Medium" },
        { priorityId: 3, priorityName: "High" },
      ]);
    } finally { setLoadingOptions(false); }
  };

  const fetchTaskStatuses = async () => {
    try {
      const { data } = await instance.get(`/TasksStatus/GetByIndustryId/${industryId}`);
      if (Array.isArray(data)) setTaskStatuses(data);
      else if (data?.data) setTaskStatuses(data.data);
      else setTaskStatuses([]);
    } catch {
      setTaskStatuses([
        { statusId: 1, statusName: "Open" },
        { statusId: 2, statusName: "In Progress" },
        { statusId: 3, statusName: "Completed" },
      ]);
    }
  };

  const fetchTimeline = async (pid) => {
    setTimelineLoading(true);
    try {
      const { data } = await instance.get(`/project-timeline/project/${pid}`);
      setTimeline(Array.isArray(data) ? data : data?.data || []);
    } catch { setTimeline([]); }
    finally { setTimelineLoading(false); }
  };

  const handleRefresh = () => {
    if (!selectedProject) return Promise.resolve();
    const projId = selectedProject.projectRead.projectId;
    return Promise.all([
      fetchTasks(projId),
      fetchTimeline(projId),
      fetchProjectMembers(projId),
    ]);
  };

  // ── Inline Status Change (everyone) ──────────────────────────────────────
  const handleStatusChange = async (record, newStatusId) => {
    const taskId = record.taskRead?.taskId;
    try {
      await instance.put(`/Task/UpdateStatus/${taskId}`, null, {
        params: { StatusId: newStatusId, modifiedBy: employeeId },
      });
      message.success("Status updated");
      setTasks((prev) => prev.map((item) =>
        item.taskRead?.taskId === taskId
          ? {
            ...item,
            taskRead: {
              ...item.taskRead,
              statusId: newStatusId,
              statusName: taskStatuses.find((s) => s.statusId === newStatusId)?.statusName || item.taskRead.statusName,
            },
          }
          : item
      ));
      fetchTimeline(selectedProject.projectRead.projectId);
    } catch { message.error("Failed to update status"); }
  };

  // ── Inline Priority Change (admin only) ──────────────────────────────────
  const handlePriorityChange = async (record, newPriorityId) => {
    const taskId = record.taskRead?.taskId;
    try {
      await instance.put(`/Task/UpdatePriority/${taskId}`, null, {
        params: { PriorityId: newPriorityId },
      });
      message.success("Priority updated");
      setTasks((prev) => prev.map((item) =>
        item.taskRead?.taskId === taskId
          ? {
            ...item,
            taskRead: {
              ...item.taskRead,
              priorityId: newPriorityId,
              priorityName: taskPriorities.find((p) => p.priorityId === newPriorityId)?.priorityName || item.taskRead.priorityName,
            },
          }
          : item
      ));
    } catch { message.error("Failed to update priority"); }
  };

  const getDefaultStatusId = () => {
    if (!taskStatuses.length) return 0;
    const pending = taskStatuses.find(
      (s) => s.statusCode === "PENDING" || s.statusName?.toLowerCase() === "pending"
    );
    return pending?.statusId || 0;
  };

  // ── Upload attachments helper ─────────────────────────────────────────────
  const uploadAttachments = async (taskId, fileList) => {
    if (!fileList || fileList.length === 0) return;
    for (const f of fileList) {
      const rawFile = f.originFileObj || f;
      if (!rawFile) continue;
      try {
        const formData = new FormData();
        formData.append("taskId", taskId);
        formData.append("uploadedBy", employeeName);
        formData.append("files", rawFile);
        await instance.post("/TaskAttachment/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } catch { message.warning(`Failed to upload: ${rawFile.name}`); }
    }
  };

  const resolveFieldId = (f) => {
    const id = f.taskFieldId ?? f.TaskFieldId ?? f.fieldId ?? f.id;
    return id != null ? Number(id) : null;
  };

  const buildDynamicFieldsPayload = (values) =>
    allDynamicFields
      .filter((f) => values[f.fieldCode] != null && values[f.fieldCode] !== "")
      .map((f) => {
        let fieldValue = values[f.fieldCode];
        if (f.dataTypeId === 12 && fieldValue) fieldValue = dayjs(fieldValue).format("YYYY-MM-DD");
        const taskFieldId = resolveFieldId(f);
        if (taskFieldId == null) return null;
        return { taskFieldId, fieldValue: String(fieldValue) };
      })
      .filter(Boolean);

  const syncAssignments = async (taskId, newAssignments = [], existingAssignments = []) => {
    if (!taskId) return;
    const newIds = new Set(newAssignments.map((a) => Number(a.employeeId?.value ?? a.employeeId)));
    const oldMap = new Map(existingAssignments.map((a) => [Number(a.employeeId), a]));
    const toAdd = newAssignments.filter((a) => !oldMap.has(Number(a.employeeId?.value ?? a.employeeId)));
    const toRemove = existingAssignments.filter((a) => !newIds.has(Number(a.employeeId)));
    await Promise.all([
      ...toAdd.map((a) => instance.post("/task-assignment", {
        taskId, employeeId: Number(a.employeeId?.value ?? a.employeeId), createdBy: employeeId,
      })),
      ...toRemove.map((a) => {
        const existing = oldMap.get(Number(a.employeeId));
        const assignmentId = existing?.taskAssignmentId ?? a.taskAssignmentId;
        if (!assignmentId) return Promise.resolve();
        return instance.delete(`/task-assignment/delete-task-assignment/${assignmentId}`);
      }),
    ]);
  };

  const buildTaskPayload = (values, isUpdate = false) => ({
    projectId: values.projectId || selectedProject?.projectRead?.projectId || 0,
    industryId,
    createdByEmployeeId: employeeId,
    priorityId: values.priorityId || 0,
    statusId: values.statusId || getDefaultStatusId(),
    title: values.title,
    description: values.description || "",
    dueDate: values.dueDate ? values.dueDate.format("YYYY-MM-DDTHH:mm:ss") : null,
    fields: buildDynamicFieldsPayload(values),
    ...(isUpdate ? { modifiedBy: employeeId } : { createdBy: employeeId }),
  });

  // ── Create ────────────────────────────────────────────────────────────────
  const handleCreateTask = async (values) => {
    setCreatingTask(true);
    try {
      const res = await instance.post("/TaskDynamic/Create", buildTaskPayload(values));
      const newTaskId =
        res.data?.taskId ?? res.data?.data?.taskId ?? res.data?.taskRead?.taskId;
      await syncAssignments(newTaskId, values.assignments || [], []);
      if (createFileList.length > 0 && newTaskId) await uploadAttachments(newTaskId, createFileList);
      message.success("Task created!");
      createForm.resetFields();
      setCreateFileList([]);
      setShowAllDynamicFields(false);
      setIsCreateOpen(false);
      fetchTasks(selectedProject.projectRead.projectId);
      fetchTimeline(selectedProject.projectRead.projectId); // ← add

    } catch (err) {
      message.error(err?.response?.data?.message || err.message || "Failed to create task");
    } finally { setCreatingTask(false); }
  };

  // ── Edit ──────────────────────────────────────────────────────────────────
  const handleEditTask = async (record) => {
    setShowAllDynamicFields(false);
    setEditFileList([]);
    setSelectedTask(null);
    setIsEditOpen(true);
    setEditLoading(true);
    const taskId = record.taskRead?.taskId ?? record.taskId;
    instance.get(`/TaskAttachment/task/${taskId}`)
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data?.data || [];
        setEditAttachmentCount(list.length);
      })
      .catch(() => setEditAttachmentCount(0));
    try {
      const { data } = await instance.get(`/TaskDynamic/GetById/${taskId}`);
      setSelectedTask(data);
      const t = data.taskRead || data;
      const taskProjectId = t.projectId || selectedProject?.projectRead?.projectId;
      if (taskProjectId) fetchProjectMembers(taskProjectId);
      const seen = new Set();
      const uniqueAssignments = (data.assignments || []).filter((a) => {
        if (seen.has(a.employeeId)) return false;
        seen.add(a.employeeId);
        return true;
      });
      const formValues = {
        projectId: taskProjectId || undefined,
        title: t.title,
        description: t.description,
        priorityId: t.priorityId || undefined,
        statusId: t.statusId || undefined,
        dueDate: t.dueDate ? dayjs(t.dueDate) : null,
        assignments: uniqueAssignments.map((a) => ({
          employeeId: a.employeeId,
          taskAssignmentId: a.taskAssignmentId,
        })),
      };
      if (Array.isArray(data.fields)) {
        data.fields.forEach(({ taskFieldId, fieldValue }) => {
          const fieldDef = allDynamicFields.find((f) => f.taskFieldId === taskFieldId);
          if (fieldDef) {
            formValues[fieldDef.fieldCode] =
              fieldDef.dataTypeId === 12 && fieldValue ? dayjs(fieldValue) : fieldValue;
          }
        });
      }
      editForm.setFieldsValue(formValues);
    } catch {
      setSelectedTask(record);
      const t = record.taskRead || record;
      editForm.setFieldsValue({
        projectId: t.projectId || selectedProject?.projectRead?.projectId || undefined,
        title: t.title,
        description: t.description,
        priorityId: t.priorityId || undefined,
        statusId: t.statusId || undefined,
        dueDate: t.dueDate ? dayjs(t.dueDate) : null,
      });
    } finally { setEditLoading(false); }
  };

  const handleUpdateTask = async (values) => {
    setUpdatingTask(true);
    const taskId = selectedTask?.taskRead?.taskId ?? selectedTask?.taskId;
    try {
      await instance.put(`/TaskDynamic/${taskId}`, buildTaskPayload(values, true));
      const seenIds = new Set();
      const existingUnique = (selectedTask?.assignments || []).filter((a) => {
        const id = Number(a.employeeId);
        if (seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      });
      await syncAssignments(taskId, values.assignments || [], existingUnique);
      if (editFileList.length > 0) await uploadAttachments(taskId, editFileList);
      message.success("Task updated successfully!");
      editForm.resetFields();
      setEditFileList([]);
      setShowAllDynamicFields(false);
      setIsEditOpen(false);
      setSelectedTask(null);
      fetchTasks(selectedProject.projectRead.projectId);
      fetchTimeline(selectedProject.projectRead.projectId); // ← add
    } catch (error) {
      message.error(error?.response?.data?.message || error.message || "Failed to update task");
    } finally { setUpdatingTask(false); }
  };

  const renderDynamicField = (field) => {
    const inputType = DATA_TYPE_MAP[field.dataTypeId] || "text";
    const displayLabel = field.fieldName || field.fieldCode;
    if (["text", "email", "tel", "url"].includes(inputType))
      return <Input type={inputType} placeholder={`Enter ${displayLabel}`} />;
    if (inputType === "number")
      return <Input type="number" placeholder={`Enter ${displayLabel}`} />;
    if (inputType === "textarea")
      return <Input.TextArea rows={3} placeholder={`Enter ${displayLabel}`} />;
    if (inputType === "date")
      return <DatePicker format="YYYY-MM-DD" style={{ width: "100%" }} />;
    if (inputType === "dropdown" && field.options?.length > 0)
      return (
        <Select placeholder={`Select ${displayLabel}`}>
          {field.options.map((opt) => (
            <Select.Option key={opt.taskFieldOptionId ?? opt.value} value={opt.optionValue ?? opt.value}>
              {opt.optionLabel ?? opt.label}
            </Select.Option>
          ))}
        </Select>
      );
    return <Input placeholder={`Enter ${displayLabel}`} />;
  };

  const renderAssignmentFields = () => (
    <>
      <Divider orientation="left" style={{ fontSize: 13, color: "#888", margin: "12px 0" }}>
        Assign Employees
      </Divider>
      <Form.List name="assignments">
        {(fields, { add, remove }) => (
          <>
            <Row gutter={[12, 8]}>
              {fields.map(({ key, name, ...restField }) => (
                <Col xs={24} sm={12} key={key}>
                  <Form.Item {...restField} name={[name, "taskAssignmentId"]} hidden><Input /></Form.Item>
                  <Form.Item shouldUpdate noStyle>
                    {({ getFieldValue }) => {
                      const allAssignments = getFieldValue("assignments") || [];
                      const selectedIds = new Set(
                        allAssignments.map((a, i) => i !== name ? Number(a?.employeeId) : null).filter(Boolean)
                      );
                      const availableOptions = projectMembers
                        .filter((m) => !selectedIds.has(m.employeeId))
                        .map((m) => ({
                          label: m.employeeName ? `${m.employeeName} (${m.roleName || "Member"})` : `Employee ${m.employeeId}`,
                          value: m.employeeId,
                        }));
                      return (
                        <Form.Item {...restField} name={[name, "employeeId"]} style={{ marginBottom: 0 }}
                          rules={[{ required: true, message: "Please select employee" }]}>
                          <Select placeholder="Select employee" showSearch optionFilterProp="label"
                            options={availableOptions}
                            suffixIcon={
                              <MinusCircleOutlined onClick={() => remove(name)}
                                style={{ color: "#ff4d4f", cursor: "pointer", fontSize: 14 }} />
                            }
                          />
                        </Form.Item>
                      );
                    }}
                  </Form.Item>
                </Col>
              ))}
            </Row>
            <Button type="dashed" onClick={() => add()} icon={<PlusCircleOutlined />}
              size="small" style={{ marginTop: 8, marginBottom: 8 }}>
              Assignee
            </Button>
          </>
        )}
      </Form.List>
    </>
  );

  const renderTaskForm = (fileList, setFileList, currentTask = null) => (
    <>
      <Row gutter={16}>
        <Col xs={24} sm={8}>
          <Form.Item name="title" label="Task Title" rules={[{ required: true, message: "Please enter task title" }]}>
            <Input placeholder="Enter task title" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item label="Project">
            <Input value={proj?.projectName} disabled style={{ background: "#fafafa" }} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item label="Priority" name="priorityId" rules={[{ required: true, message: "Please select a Priority" }]} >
            <Select
              placeholder="Select priority"
              loading={loadingOptions}
              showSearch                          // ✅ add
              optionFilterProp="label"            // ✅ add
              options={taskPriorities.map((p) => ({ label: p.priorityName, value: p.priorityId }))}
            />
          </Form.Item>
        </Col>
      </Row>
      <Row gutter={16}>
        <Col xs={24} sm={8}>
          <Form.Item label="Due Date" name="dueDate">
            <DatePicker style={{ width: "100%" }} placeholder="Select due date" disabledDate={(current) => {
              // disable any date before today
              return current && current.isBefore(dayjs().startOf("day"));
            }} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={16}>
          <Form.Item label="Description" name="description">
            <Input.TextArea placeholder="Enter task description" rows={3} />
          </Form.Item>
        </Col>

      </Row>


      <Row gutter={24} align="top">
        <Col xs={24} sm={12}>
          {renderAssignmentFields()}
        </Col>
        <Col xs={24} sm={12}>
          <Divider orientation="left" style={{ fontSize: 13, color: "#888", margin: "12px 0" }}>
            Attachments
          </Divider>
          {currentTask ? (
            <Button
              icon={<PaperClipOutlined />}
              size="small"
              type="dashed"
              onClick={() => {
                const taskId = currentTask.taskRead?.taskId ?? currentTask.taskId;
                setAttachmentTaskId(taskId);
                setIsAttachmentOpen(true);
              }}
            >
              Manage Attachments
              {editAttachmentCount > 0 && (
                <span style={{
                  marginLeft: 6,
                  background: "#1677ff",
                  color: "#fff",
                  borderRadius: "50%",
                  fontSize: 11,
                  fontWeight: 700,
                  minWidth: 18,
                  height: 18,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0 5px",
                  lineHeight: 1,
                }}>
                  {editAttachmentCount}
                </span>
              )}
            </Button>
          ) : (
            <Upload
              fileList={fileList}
              beforeUpload={(file) => { setFileList((prev) => [...prev, file]); return false; }}
              onRemove={(file) => setFileList((prev) => prev.filter((f) => f.uid !== file.uid))}
              multiple
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
            >
              <Button icon={<PaperClipOutlined />} size="small" type="dashed">
                Attach Files
              </Button>
            </Upload>
          )}
        </Col>
      </Row>

      {allDynamicFields.length > 0 && (
        <>
          <Divider orientation="left" style={{ fontSize: 12, color: "#aaa", margin: "8px 0 12px" }}>
            Additional Fields
          </Divider>
          <Row gutter={[16, 0]}>
            {dynamicDefault.map((field) => (
              <Col xs={24} md={8} key={field.taskFieldId ?? field.fieldCode}>
                <Form.Item name={field.fieldCode} label={field.fieldName || field.fieldCode}
                  rules={field.isRequired ? [{ required: true, message: `Please enter ${field.fieldName}` }] : []}>
                  {renderDynamicField(field)}
                </Form.Item>
              </Col>
            ))}
            {showAllDynamicFields && dynamicExtra.map((field) => (
              <Col xs={24} md={8} key={field.taskFieldId ?? field.fieldCode}>
                <Form.Item name={field.fieldCode} label={field.fieldName || field.fieldCode}
                  rules={field.isRequired ? [{ required: true, message: `Please enter ${field.fieldName}` }] : []}>
                  {renderDynamicField(field)}
                </Form.Item>
              </Col>
            ))}
          </Row>
          {hasMoreFields && (
            <Checkbox checked={showAllDynamicFields} onChange={(e) => setShowAllDynamicFields(e.target.checked)}>
              <span style={{ fontSize: 12 }}>{showAllDynamicFields ? "Show Less" : "Show More Fields"}</span>
            </Checkbox>
          )}
        </>
      )}
    </>
  );

  // ── Loading state while fetching project via fallback (e.g. notification click) ──
  if (!selectedProject && projectLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <Spin size="large" tip="Loading project..." />
      </div>
    );
  }

  if (!selectedProject) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <Empty description={projectLoadError ? "Could not load this project." : "No project selected."}>
          <Button type="primary" onClick={() => navigate("/app/projects/projects")}>Go to Projects</Button>
        </Empty>
      </div>
    );
  }

  const proj = selectedProject.projectRead;
  const members = projectMembers;

  const filteredTasks = tasks.filter((item) => {
    const t = item.taskRead;
    if (filterPriority && t.priorityId !== filterPriority) return false;
    if (filterStatus && t.statusId !== filterStatus) return false;
    return true;
  });

  const openTasks = tasks.filter((t) => {
    const s = t.taskRead?.statusName?.toLowerCase();
    return s !== "finished" && s !== "completed";
  }).length;
  const closedTasks = tasks.length - openTasks;

  const getTimelineIcon = (activityType) => {
    const a = activityType?.toLowerCase() || "";
    if (a.includes("updated")) return <EditOutlined style={{ color: "#1890ff", fontSize: 13 }} />;
    if (a.includes("created")) return <PlusCircleOutlined style={{ color: "#52c41a", fontSize: 13 }} />;
    if (a.includes("deleted")) return <EditOutlined style={{ color: "#ff4d4f", fontSize: 13 }} />;
    if (a.includes("status")) return <CheckOutlined style={{ color: "#722ed1", fontSize: 13 }} />;
    return <HistoryOutlined style={{ color: "#8c8c8c", fontSize: 13 }} />;
  };

  const groupedTimeline = timeline.reduce((acc, item) => {
    const date = item.createdAt ? dayjs(item.createdAt).format("MMM DD, YYYY") : "Unknown Date";
    if (!acc[date]) acc[date] = [];
    acc[date].push(item);
    return acc;
  }, {});

  const isPending = proj.projectStatusName?.toLowerCase() === "pending";

  // ── Priority pill theme ───────────────────────────────────────────────────
  const PRIORITY_PALETTE = {
    low: { bg: "#F6FFED", color: "#389E0D" },
    medium: { bg: "#FFFBE6", color: "#D48806" },
    high: { bg: "#FFF7E6", color: "#D46B08" },
    critical: { bg: "#FFF1F0", color: "#CF1322" },
  };
  const PRIORITY_FALLBACK = [
    { bg: "#E6F4FF", color: "#1677FF" },
    { bg: "#F9F0FF", color: "#722ED1" },
    { bg: "#FFF7E6", color: "#D46B08" },
    { bg: "#E6FFFB", color: "#08979C" },
    { bg: "#F6FFED", color: "#389E0D" },
  ];
  const getPriorityTheme = (label = "") => {
    if (!label) return { bg: "#F5F5F5", color: "#595959" };
    const lower = label.toLowerCase();
    if (PRIORITY_PALETTE[lower]) return PRIORITY_PALETTE[lower];
    if (lower.includes("low")) return PRIORITY_PALETTE.low;
    if (lower.includes("medium")) return PRIORITY_PALETTE.medium;
    if (lower.includes("high")) return PRIORITY_PALETTE.high;
    if (lower.includes("critical")) return PRIORITY_PALETTE.critical;
    let hash = 0;
    for (let i = 0; i < label.length; i++) hash = label.charCodeAt(i) + ((hash << 5) - hash);
    return PRIORITY_FALLBACK[Math.abs(hash) % PRIORITY_FALLBACK.length];
  };

  // ── Status pill theme ─────────────────────────────────────────────────────
  const STATUS_PALETTE_LIST = [
    { bg: "#E6F4FF", color: "#1677FF" },
    { bg: "#F9F0FF", color: "#722ED1" },
    { bg: "#FFF7E6", color: "#D46B08" },
    { bg: "#E6FFFB", color: "#08979C" },
    { bg: "#F6FFED", color: "#389E0D" },
    { bg: "#FFF1F0", color: "#CF1322" },
  ];
  const getStatusTheme = (label = "") => {
    if (!label) return { bg: "#F5F5F5", color: "#595959" };
    const lower = label.toLowerCase();
    if (lower.includes("completed")) return { bg: "#F6FFED", color: "#389E0D" };
    if (lower.includes("cancelled") || lower.includes("canceled")) return { bg: "#FFF1F0", color: "#CF1322" };
    if (lower.includes("in progress")) return { bg: "#E6F4FF", color: "#1677FF" };
    if (lower.includes("on hold")) return { bg: "#FFFBE6", color: "#D48806" };
    if (lower.includes("open")) return { bg: "#E6F4FF", color: "#1677FF" };
    let hash = 0;
    for (let i = 0; i < label.length; i++) hash = label.charCodeAt(i) + ((hash << 5) - hash);
    return STATUS_PALETTE_LIST[Math.abs(hash) % STATUS_PALETTE_LIST.length];
  };

  return (
    <div style={{ padding: "0 0 24px" }}>
      <div style={{
        background: "#fff",
        borderRadius: 16,
        boxShadow: "0 2px 16px rgba(0,0,0,0.07)",
        overflow: "hidden",
        border: "1px solid #f0f0f0",
      }}>

        {/* ── Top Header Band ── */}
        <div style={{
          padding: "18px 24px",
          borderBottom: "1px solid #f0f0f0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate("/app/projects/projects")}
              style={{
                background: "#f5f5f5", border: "1px solid #d9d9d9",
                color: "#595959", borderRadius: 8, height: 34,
                display: "flex", alignItems: "center",
              }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 700, fontSize: 18, color: "#262626" }}>{proj.projectName}</span>
                <Tag color={isPending ? "warning" : "success"} style={{ borderRadius: 6, fontSize: 13 }}>
                  {proj.projectStatusName}
                </Tag>
              </div>
              <div style={{ color: "#ac9999", fontSize: 12, marginTop: 3 }}>
                <CalendarOutlined style={{ marginRight: 5 }} />
                {proj.startDate ? dayjs(proj.startDate).format("MMM DD, YYYY") : "—"}
                {" → "}
                {proj.endDate ? dayjs(proj.endDate).format("MMM DD, YYYY") : "—"}
              </div>
            </div>
          </div>
          {[
            { label: "Total Tasks", value: tasks.length, color: "#1890ff", bg: "#e6f7ff", icon: <ProjectOutlined /> },
            { label: "Open Tasks", value: openTasks, color: "#fa8c16", bg: "#fff7e6", icon: <ClockCircleOutlined /> },
            { label: "Closed Tasks", value: closedTasks, color: "#52c41a", bg: "#f6ffed", icon: <CheckCircleOutlined /> },
          ].map((stat, i) => (
            <div key={i} style={{
              padding: "6px 12px",
              borderRight: i < 2 ? "1px solid #f0f0f0" : "none",
              display: "flex", alignItems: "center", gap: 6,
              minWidth: 110,
            }}>
              <div style={{
                width: 26, height: 26, borderRadius: 6,
                background: stat.bg, display: "flex",
                alignItems: "center", justifyContent: "center",
                fontSize: 12, color: stat.color, flexShrink: 0,
              }}>
                {stat.icon}
              </div>
              <div>
                <div style={{ fontSize: 9, color: "#8c8c8c", fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.4 }}>
                  {stat.label}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: stat.color, lineHeight: 1.2 }}>
                  {stat.value}
                </div>
              </div>
            </div>
          ))}

          <RefreshButton onRefresh={handleRefresh} />



          <CustomButton
            text="Task"
            icon={<PlusCircleOutlined />}
            className="custom-btn fw-semibold"
            onClick={async () => {
              setIsCreateOpen(true);
              await fetchProjectMembers(selectedProject.projectRead.projectId);
            }}
          />
        </div>

        {/* ── Body ── */}
        <div style={{ display: "flex", minHeight: 400 }}>

          {/* ── Left: Members Panel ── */}
          <div style={{
            width: 220, flexShrink: 0,
            borderRight: "1px solid #f0f0f0",
            padding: "16px 14px",
            background: "#fafafa",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <TeamOutlined style={{ color: "#1890ff", fontSize: 14 }} />
                <span style={{ fontWeight: 600, fontSize: 13, color: "#262626" }}>Members</span>
              </div>
              <span style={{
                background: "#e6f7ff", color: "#1890ff",
                fontSize: 11, fontWeight: 600, borderRadius: 10,
                padding: "1px 8px", border: "1px solid #bae7ff",
              }}>{members.length}</span>
            </div>

            {members.length === 0 ? (
              <Empty description="No members" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginTop: 24 }} />
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 350, overflowY: "auto", paddingRight: 2 }}>
                {members.map((m, idx) => {
                  const color = MEMBER_COLORS[idx % MEMBER_COLORS.length];
                  return (
                    <div key={m.projectMemberId ?? m.employeeId} style={{
                      display: "flex", alignItems: "center", gap: 9,
                      padding: "8px 10px", borderRadius: 10,
                      background: "#fff", border: "1px solid #f0f0f0",
                      transition: "box-shadow 0.15s",
                    }}
                      onMouseEnter={e => e.currentTarget.style.boxShadow = "0 2px 8px rgba(24,144,255,0.1)"}
                      onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
                    >
                      <div style={{
                        width: 32, height: 32, borderRadius: "50%",
                        background: color, display: "flex", alignItems: "center",
                        justifyContent: "center", fontWeight: 700, fontSize: 13,
                        color: "#fff", flexShrink: 0,
                      }}>
                        {m.employeeName?.[0]?.toUpperCase() || "?"}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{
                          fontSize: 12, fontWeight: 600, color: "#262626",
                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                        }}>
                          {m.employeeName}
                        </div>
                        <div style={{
                          fontSize: 10, color: "#fff", background: color,
                          borderRadius: 4, padding: "1px 6px",
                          display: "inline-block", marginTop: 2, opacity: 0.9,
                        }}>
                          {m.roleName || "Member"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Right: Tabs ── */}
          <div style={{ flex: 1, minWidth: 0, padding: "0 0 16px" }}>
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              style={{ height: "100%" }}
              tabBarStyle={{ padding: "0 16px", marginBottom: 0, borderBottom: "1px solid #f0f0f0" }}
              tabBarExtraContent={
                activeTab === "tasks" && (
                  <Space size={6} style={{ paddingRight: 8 }}>
                    <Select
                      allowClear placeholder="Priority" size="medium"
                      style={{ width: 110, fontSize: 12 }}
                      value={filterPriority} onChange={setFilterPriority}
                      options={taskPriorities.map((p) => ({ label: p.priorityName, value: p.priorityId }))}
                    />
                    <Select
                      allowClear placeholder="Status" size="medium"
                      style={{ width: 110, fontSize: 12 }}
                      value={filterStatus} onChange={setFilterStatus}
                      options={taskStatuses.map((s) => ({ label: s.statusName, value: s.statusId }))}
                    />
                  </Space>
                )
              }
              items={[
                // ── NEW: Overview Tab ──────────────────────────────────────────────
                {
                  key: "overview",
                  label: (
                    <Space size={5}>
                      <ProjectOutlined />
                      <span>Overview</span>
                    </Space>
                  ),
                  children: (
                    <div style={{ padding: "16px 20px", maxHeight: 480, overflowY: "auto" }}>
                      <Row gutter={[24, 0]}>
                        {/* ── Left: Project Info ── */}
                        <Col xs={24} md={12}>
                          <div style={{
                            background: "#fafafa",
                            border: "1px solid #f0f0f0",
                            borderRadius: 12,
                            padding: "16px 18px",
                            marginBottom: 16,
                          }}>
                            <div style={{
                              fontSize: 11, fontWeight: 700, color: "#8c8c8c",
                              letterSpacing: 1, textTransform: "uppercase", marginBottom: 12,
                            }}>
                              Project Info
                            </div>
                            <table style={{ width: "100%", borderCollapse: "collapse" }}>
                              <tbody>
                                {[
                                  { label: "Name", value: proj.projectName || "—" },
                                  { label: "Code", value: proj.projectCode || "—" },
                                  { label: "Start Date", value: proj.startDate ? dayjs(proj.startDate).format("MMM DD, YYYY") : "—" },
                                  { label: "End Date", value: proj.endDate ? dayjs(proj.endDate).format("MMM DD, YYYY") : "—" },
                                  { label: "Description", value: proj.description || "—" },
                                ].map(({ label, value }) => (
                                  <tr key={label}>
                                    <td style={{
                                      padding: "6px 12px 6px 0",
                                      color: "#8c8c8c", fontSize: 12,
                                      fontWeight: 600, whiteSpace: "nowrap",
                                      verticalAlign: "top", width: 90,
                                    }}>
                                      {label}
                                    </td>
                                    <td style={{ padding: "6px 0", fontSize: 13, color: "#262626" }}>
                                      {value}
                                    </td>
                                  </tr>
                                ))}
                                <tr>
                                  <td style={{ padding: "6px 12px 6px 0", color: "#8c8c8c", fontSize: 12, fontWeight: 600, verticalAlign: "middle", width: 90 }}>
                                    Status
                                  </td>
                                  <td style={{ padding: "6px 0" }}>
                                    <span style={{
                                      background: isPending ? "#FFFBE6" : "#F6FFED",
                                      color: isPending ? "#D48806" : "#389E0D",
                                      borderRadius: 20, fontSize: 12, fontWeight: 600,
                                      padding: "2px 12px", display: "inline-block",
                                    }}>
                                      {proj.projectStatusName || "—"}
                                    </span>
                                  </td>
                                </tr>
                                <tr>
                                  <td style={{ padding: "6px 12px 6px 0", color: "#8c8c8c", fontSize: 12, fontWeight: 600, verticalAlign: "middle" }}>
                                    Active
                                  </td>
                                  <td style={{ padding: "6px 0" }}>
                                    <Tag color={proj.isActive ? "green" : "red"} style={{ margin: 0 }}>
                                      {proj.isActive ? "Active" : "Inactive"}
                                    </Tag>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </Col>

                        {/* ── Right: Task Summary + Members ── */}
                        <Col xs={24} md={12}>
                          <OverviewAttachmentsPanel projectId={proj.projectId} />
                        </Col>
                      </Row>
                    </div>
                  ),
                },
                {
                  key: "chat",
                  label: (
                    <Space size={5}>
                      <MessageOutlined />
                      <span>Chat</span>
                      <Badge count={messageCount} style={{ backgroundColor: "#4f46e5" }} />
                      {/* Remove showZero so badge hides when 0 */}
                    </Space>
                  ),
                  children: (
                    <div style={{ padding: "0" }}>
                      <ProjectChat
                        projectId={proj.projectId}
                        projectName={proj.projectName}
                        isActive={activeTab === "chat"}
                        // onMessageCountChange={setMessageCount}
                        onMessageCountChange={handleMessageCountChange}
                      />
                    </div>
                  ),
                },

                {
                  key: "tasks",
                  label: (
                    <Space size={5}>
                      <ProjectOutlined />
                      <span>Tasks</span>
                      <Badge count={filteredTasks.length} style={{ backgroundColor: "#1890ff" }} showZero />
                    </Space>
                  ),
                  children: (
                    <div style={{ padding: "12px 16px", maxHeight: 480, overflowY: "auto" }}>
                      {tasksLoading ? (
                        <div style={{ textAlign: "center", padding: 40 }}><Spin /></div>
                      ) : filteredTasks.length === 0 ? (
                        <Empty description="No tasks found" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginTop: 40 }} />
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {filteredTasks.map((item) => {
                            const t = item.taskRead;
                            const seen = new Set();
                            const uniqueAssignments = (item.assignments || []).filter((a) => {
                              if (seen.has(a.employeeId)) return false;
                              seen.add(a.employeeId);
                              return true;
                            });

                            const priorityLabel = priorityOptions.find(p => p.value === t.priorityId)?.label || t.priorityName || "";
                            const statusLabel = statusOptions.find(s => s.value === t.statusId)?.label || t.statusName || "";
                            const pTheme = getPriorityTheme(priorityLabel);
                            const sTheme = getStatusTheme(statusLabel);
                            const pCls = `pd-p-${t.taskId}`;
                            const sCls = `pd-s-${t.taskId}`;

                            return (
                              <div key={t.taskId} style={{
                                padding: "11px 14px",
                                borderRadius: 10,
                                border: "1px solid #f0f0f0",
                                background: "#fff",
                                display: "flex",
                                gap: 12,
                                alignItems: "flex-start",
                                transition: "all 0.15s",
                              }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = "#91d5ff";
                                  e.currentTarget.style.background = "#f0f8ff";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = "#f0f0f0";
                                  e.currentTarget.style.background = "#fff";
                                }}
                              >
                                {/* Priority Color Bar */}
                                <div style={{
                                  width: 3, borderRadius: 4, flexShrink: 0,
                                  background: pTheme.color,
                                  minHeight: 36,
                                }} />

                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontWeight: 600, fontSize: 13, color: "#262626" }}>{t.title}</div>
                                      {t.description && (
                                        <div style={{
                                          fontSize: 11, color: "#8c8c8c", marginTop: 2,
                                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 300,
                                        }}>
                                          {t.description}
                                        </div>
                                      )}

                                      <Space size={4} wrap style={{ marginTop: 6 }}>
                                        {/* PRIORITY */}
                                        <Tooltip title="Priority">
                                          <Select
                                            className={pCls}
                                            size="small"
                                            value={t.priorityId || undefined}
                                            placeholder="Priority"
                                            loading={loadingOptions}
                                            options={priorityOptions}
                                            onChange={(val) => handlePriorityChange(item, val)}
                                            onClick={(e) => e.stopPropagation()}
                                            bordered={false}
                                            suffixIcon={<DownOutlined style={{ fontSize: 9, color: pTheme.color }} />}
                                            style={{
                                              minWidth: 100,
                                              backgroundColor: pTheme.bg,
                                              borderRadius: 20,
                                              height: 22,
                                            }}
                                          />
                                        </Tooltip>

                                        {/* STATUS */}
                                        <Tooltip title="Status">
                                          <Select
                                            className={sCls}
                                            size="small"
                                            value={t.statusId || undefined}
                                            placeholder="Status"
                                            loading={loadingOptions}
                                            options={statusOptions}
                                            onChange={(val) => handleStatusChange(item, val)}
                                            onClick={(e) => e.stopPropagation()}
                                            bordered={false}
                                            suffixIcon={<DownOutlined style={{ fontSize: 9, color: sTheme.color }} />}
                                            style={{
                                              minWidth: 100,
                                              backgroundColor: sTheme.bg,
                                              borderRadius: 20,
                                              height: 22,
                                            }}
                                          />
                                        </Tooltip>

                                        {/* DUE DATE */}
                                        <Tooltip title="Due Date">
                                          <DatePicker
                                            size="small"
                                            value={t.dueDate ? dayjs(t.dueDate) : null}
                                            format="MMM DD"
                                            bordered={false}
                                            allowClear={false}
                                            inputReadOnly={false}
                                            suffixIcon={
                                              <DownOutlined style={{ fontSize: 9, color: t.dueDate ? "#3B6D11" : "#8c8c8c" }} />
                                            }
                                            disabledDate={(current) => current && current.isBefore(dayjs().startOf("day"))}
                                            onChange={async (date) => {
                                              if (!date) return;
                                              const taskId = t.taskId;
                                              try {
                                                await instance.put(`/TaskDynamic/${taskId}`, buildTaskPayload(
                                                  {
                                                    priorityId: t.priorityId,
                                                    statusId: t.statusId,
                                                    title: t.title,
                                                    description: t.description,
                                                    dueDate: date,
                                                  },
                                                  true
                                                ));
                                                message.success("Due date updated");
                                                setTasks((prev) =>
                                                  prev.map((item) =>
                                                    item.taskRead?.taskId === taskId
                                                      ? { ...item, taskRead: { ...item.taskRead, dueDate: date.toISOString() } }
                                                      : item
                                                  )
                                                );
                                              } catch {
                                                message.error("Failed to update due date");
                                              }
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                            placeholder="Set date"
                                            style={{
                                              width: 85,
                                              backgroundColor: !t.dueDate ? "#F5F5F5" : dayjs(t.dueDate).isSameOrBefore(dayjs(), "day") ? "#FFF1F0" : "#EAF3DE",
                                              borderRadius: 20,
                                              height: 22,

                                              padding: "0 10px",
                                              fontSize: 11,
                                              color: !t.dueDate ? "#8c8c8c" : dayjs(t.dueDate).isSameOrBefore(dayjs(), "day") ? "#CF1322" : "#3B6D11",
                                              display: "inline-flex",
                                              alignItems: "center",
                                              cursor: "pointer",
                                              border: !t.dueDate ? "0.5px solid #e8e8e8" : dayjs(t.dueDate).isSameOrBefore(dayjs(), "day") ? "0.5px solid #FFA39E" : "0.5px solid #C0DD97",
                                              transition: "all 0.15s",
                                            }}
                                          />
                                        </Tooltip>
                                      </Space>
                                    </div>

                                    {/* RIGHT SIDE */}
                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                                      <Text type="secondary" style={{ fontSize: 10, whiteSpace: "nowrap" }}>
                                        By: {t.createdByEmployeeName || "—"}
                                      </Text>

                                      {uniqueAssignments.length > 0 ? (
                                        <Avatar.Group maxCount={3} size={22}>
                                          {uniqueAssignments.map((a, ai) => (
                                            <Tooltip key={a.employeeId} title={a.employeeName}>
                                              <Avatar size={22} style={{
                                                background: MEMBER_COLORS[ai % MEMBER_COLORS.length],
                                                fontSize: 9, fontWeight: 600,
                                              }}>
                                                {a.employeeName?.[0]?.toUpperCase()}
                                              </Avatar>
                                            </Tooltip>
                                          ))}
                                        </Avatar.Group>
                                      ) : (
                                        <Text type="secondary" style={{ fontSize: 10 }}>Unassigned</Text>
                                      )}

                                      {/* Actions — Edit (everyone) + Attachment (everyone) */}
                                      <Space size={2}>
                                        <Tooltip title="Edit">
                                          <Button
                                            size="small"
                                            type="text"
                                            icon={<EditOutlined />}
                                            className="btn-edit"
                                            onClick={() => handleEditTask(item)}
                                          />
                                        </Tooltip>
                                        <Tooltip title="Attachments">
                                          <Button
                                            size="small"
                                            type="text"
                                            icon={<PaperClipOutlined />}
                                            className="btn-view"
                                            onClick={() => {
                                              setAttachmentTaskId(t.taskId);
                                              setIsAttachmentOpen(true);
                                            }}
                                          />
                                        </Tooltip>
                                      </Space>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: "timeline",
                  label: (
                    <Space size={5}>
                      <HistoryOutlined />
                      <span>Timeline</span>
                      <Badge count={timeline.length} style={{ backgroundColor: "#722ed1" }} showZero />
                    </Space>
                  ),
                  children: (
                    <div style={{ padding: "12px 16px", maxHeight: 480, overflowY: "auto" }}>
                      {timelineLoading ? (
                        <div style={{ textAlign: "center", padding: 40 }}><Spin /></div>
                      ) : timeline.length === 0 ? (
                        <Empty description="No timeline events" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginTop: 40 }} />
                      ) : (
                        <div>
                          {Object.entries(groupedTimeline).map(([date, events]) => (
                            <div key={date} style={{ marginBottom: 20 }}>
                              <div style={{
                                display: "inline-flex", alignItems: "center", gap: 6,
                                padding: "3px 12px", borderRadius: 20,
                                background: "#f5f5f5", border: "1px solid #e8e8e8",
                                fontSize: 11, fontWeight: 600, color: "#595959", marginBottom: 12,
                              }}>
                                <CalendarOutlined style={{ fontSize: 10 }} />{date}
                              </div>
                              <div style={{ position: "relative", paddingLeft: 28 }}>
                                <div style={{ position: "absolute", left: 11, top: 8, bottom: 0, width: 1, background: "#f0f0f0" }} />
                                {events.map((event) => {
                                  const member = members.find((m) => m.employeeId === event.employeeId);
                                  const empName = member?.employeeName || (event.employeeId > 0 ? `Employee #${event.employeeId}` : null);
                                  return (
                                    <div key={event.projectTimelineId} style={{ position: "relative", marginBottom: 14, display: "flex", alignItems: "flex-start", gap: 10 }}>
                                      <div style={{
                                        position: "absolute", left: -17,
                                        width: 22, height: 22, borderRadius: "50%",
                                        background: "#fff", border: "1.5px solid #e8e8e8",
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                        zIndex: 1, flexShrink: 0,
                                      }}>
                                        {getTimelineIcon(event.activityType)}
                                      </div>
                                      <div style={{ flex: 1, background: "#fafafa", border: "1px solid #f0f0f0", borderRadius: 8, padding: "8px 12px" }}>
                                        <div style={{ fontSize: 12, fontWeight: 600, color: "#262626" }}>{event.activityDescription || "—"}</div>
                                        <div style={{ fontSize: 11, color: "#8c8c8c", marginTop: 3 }}>
                                          {empName && <span>{empName} · </span>}
                                          {event.createdAt &&
                                            dayjs.utc(event.createdAt).tz("Asia/Kolkata").format("hh:mm A")
                                          }
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* ── Create Task Modal ── */}
      <Modal
        title={<span style={{ fontSize: 15, fontWeight: 600 }}>Add Task</span>}
        open={isCreateOpen}
        maskClosable={false}
        onCancel={() => { setIsCreateOpen(false); createForm.resetFields(); setCreateFileList([]); setShowAllDynamicFields(false); }} footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button onClick={() => { setIsCreateOpen(false); createForm.resetFields(); setCreateFileList([]); setShowAllDynamicFields(false); }}>              Cancel
            </Button>
            <Button type="primary" loading={creatingTask} className="custom-btn" onClick={() => createForm.submit()}>
              Submit
            </Button>
          </div>
        }
        width={800}
        destroyOnClose
        styles={{
          body: { paddingTop: 8, maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 },
        }}
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreateTask} scrollToFirstError>
          {renderTaskForm(createFileList, setCreateFileList, null)}
        </Form>
      </Modal>

      {/* ── Edit Task Modal ── */}
      <Modal
        title={<span style={{ fontSize: 15, fontWeight: 600 }}>Edit Task</span>}
        open={isEditOpen}
        maskClosable={false}
        onCancel={() => {
          setIsEditOpen(false);
          editForm.resetFields();
          setEditFileList([]);
          setSelectedTask(null);
          setShowAllDynamicFields(false);
          setEditLoading(false);
        }}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              disabled={editLoading}
              onClick={() => {
                setIsEditOpen(false);
                editForm.resetFields();
                setEditFileList([]);
                setSelectedTask(null);
                setShowAllDynamicFields(false);
                setEditLoading(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              loading={updatingTask}
              disabled={editLoading}
              className="custom-btn"
              onClick={() => editForm.submit()}
            >
              Update
            </Button>
          </div>
        }
        width={800}
        destroyOnClose
        styles={{
          body: { paddingTop: 8, maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 },
        }}
      >
        {editLoading ? (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 300 }}>
            <Spin size="medium" />
          </div>
        ) : (
          <Form form={editForm} layout="vertical" onFinish={handleUpdateTask} scrollToFirstError>
            {renderTaskForm(editFileList, setEditFileList, selectedTask)}
          </Form>
        )}
      </Modal>

      {/* ── Attachments Modal ── */}
      <AttachmentsModal
        taskId={attachmentTaskId}
        projectId={proj.projectId}
        open={isAttachmentOpen}
        onClose={() => {
          setIsAttachmentOpen(false);
          if (selectedTask && attachmentTaskId === (selectedTask.taskRead?.taskId ?? selectedTask.taskId)) {
            instance.get(`/TaskAttachment/task/${attachmentTaskId}`)
              .then(({ data }) => {
                const list = Array.isArray(data) ? data : data?.data || [];
                setEditAttachmentCount(list.length);
              })
              .catch(() => { });
          }
          setAttachmentTaskId(null);
        }}
      />
    </div>
  );
};

export default ProjectDetail;