import React, { useState, useEffect } from "react";
import {
  Card,
  Row,
  Col,
  Button,
  Space,
  Tag,
  Modal,
  Spin,
  Divider,
  Input,
  Form,
  DatePicker,
  Select,
  message,
  Typography,
  Checkbox,
  Collapse,
  Tabs,
  Empty,
  Dropdown,
  Upload,
  Avatar,
  Tooltip,
  Popconfirm,
  Popover,
  Badge,
} from "antd";
import {
  ArrowLeftOutlined,
  EyeOutlined,
  EditOutlined,
  UserOutlined,
  PlusOutlined,
  PlusCircleOutlined,
  MinusCircleOutlined,
  HistoryOutlined,
  DeleteOutlined,
  MoreOutlined,
  PaperClipOutlined,
  UploadOutlined,
  FileImageOutlined,
  DownOutlined,
  EllipsisOutlined,
  LoadingOutlined,
  DownloadOutlined,
  FilterOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FilePptOutlined,
  FileZipOutlined,
  FileTextOutlined,
  FileUnknownOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import instance from "../../Axios";
import Main from "../../layout/Main";
import { useNavigate, useLocation } from "react-router-dom";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { BASE_URL } from "../../Axios";
// import { max30Chars } from "../../utils/validationRules";
import { resetLayout } from "../../utils/resetLayout";
import RefreshButton from "../button/RefreshButton";
import getFileUrl from "../../utils/getFileUrl";
import UpgradeModal from "../FeatureBasedAccess/UpgradeModal";
import { useResourceLimits } from "../../utils/Useresourcelimits";

dayjs.extend(utc);
dayjs.extend(timezone);

const { Text } = Typography;
const { Panel } = Collapse;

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
const DEFAULT_FILE_TYPE = {
  Icon: FileUnknownOutlined,
  bg: "#fafafa",
  color: "#bfbfbf",
};

const getFileTypeConfig = (displayName = "", fileType = "", filePath = "") => {
  const extFrom = (str) =>
    str && str.toLowerCase().includes(".")
      ? str.toLowerCase().split(".").pop()
      : null;

  const ext =
    extFrom(displayName) ||
    extFrom(filePath) ||
    fileType.toLowerCase().replace(".", "");

  return FILE_TYPE_CONFIG[ext] || DEFAULT_FILE_TYPE;
};

const FileTypeTile = ({
  displayName,
  fileType = "",
  filePath = "",
  onDownload,
  height = 100,
}) => {
  const { Icon, bg, color } = getFileTypeConfig(
    displayName,
    fileType,
    filePath,
  );
  return (
    <div
      style={{
        position: "relative",
        height,
        background: bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon style={{ fontSize: 32, color }} />
      <div
        onClick={(e) => {
          e.stopPropagation();
          onDownload();
        }}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.45)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: 0,
          transition: "opacity 0.2s",
          cursor: "pointer",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = 1)}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = 0)}
      >
        <DownloadOutlined style={{ color: "#fff", fontSize: 20 }} />
      </div>
    </div>
  );
};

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

const DYNAMIC_FIELDS_VISIBLE_LIMIT = 10;

const TASK_FIELD_NAME_TO_COLUMN_KEY = {
  Title: "title",
  Description: "description",
  PriorityId: "priority",
  StatusId: "status",
  DueDate: "dueDate",
  ActualHours: "actualHours",

  // ── ADD THESE — match exact fieldName values from your API response ──
  CreatedByEmployeeName: "assignedBy",
  Assignments: "assignedTo",
  Attachments: "attachments",

  // ── intentionally hidden ──
  ProjectId: "projectName",
  IndustryId: "__hidden__",
  CreatedByEmployeeId: "__hidden__",
};

const TASK_STATIC_MIDDLE_KEYS = [
  "projectName",
  "startDate",
  "title",
  "description",
  "assignedTo",
  "priority",
  "status",
  "assignedBy",
  "dueDate",
  "actualHours",
  "attachments",
];

const TASK_STATIC_COLUMNS = [
  { key: "sno", label: "S.No", alwaysVisible: true },
  { key: "projectName", label: "Project Name", alwaysVisible: false },
  { key: "startDate", label: "Start Date", alwaysVisible: false },
  { key: "title", label: "Title", alwaysVisible: false },
  { key: "description", label: "Description", alwaysVisible: false },
  { key: "assignedTo", label: "Assigned To", alwaysVisible: false },
  { key: "priority", label: "Priority", alwaysVisible: false },
  { key: "status", label: "Status", alwaysVisible: false },
  { key: "assignedBy", label: "Assigned By", alwaysVisible: false },
  { key: "dueDate", label: "Due Date", alwaysVisible: false },
  { key: "attachments", label: "Attachments", alwaysVisible: false },
  { key: "actualHours", label: "Actual Hours", alwaysVisible: false },
  { key: "actions", label: "Actions", alwaysVisible: true },
];

const AVATAR_COLORS = [
  "#1677ff",
  "#52c41a",
  "#fa8c16",
  "#eb2f96",
  "#722ed1",
  "#13c2c2",
  "#f5222d",
  "#2f54eb",
  "#faad14",
  "#389e0d",
];
const getAvatarColor = (name = "") =>
  AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
const getInitial = (name = "") => (name || "?").charAt(0).toUpperCase();

const EmployeeAvatar = ({ name, size = 28, style = {}, clickable = false }) => (
  <Tooltip title={name}>
    <Avatar
      size={size}
      style={{
        backgroundColor: getAvatarColor(name),
        fontSize: size * 0.45,
        fontWeight: 600,
        flexShrink: 0,
        cursor: clickable ? "pointer" : "default",
        ...style,
      }}
    >
      {getInitial(name)}
    </Avatar>
  </Tooltip>
);

// ─── Attachments Modal ────────────────────────────────────────────────────────
const AttachmentsModal = ({ taskId, open, onClose }) => {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [failedImages, setFailedImages] = useState(new Set());
  // const [blobUrls, setBlobUrls] = useState({});
  const [deletingId, setDeletingId] = useState(null);

  const [originalNames, setOriginalNames] = useState({}); // { fileId: "originalName.jpg" }

  const employeeId = localStorage.getItem("employeeId") || "";
  const employeeName =
    localStorage.getItem("employeeName") || String(employeeId);
  const {
    isStorageFull,
    storageUsedMB,
    storageLimitMB,
    refresh: refreshResourceLimits,
  } = useResourceLimits();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  // const fetchImageAsBlob = async (filePath, key) => {
  //   if (!filePath) return;
  //   try {
  //     const cleanPath = filePath.startsWith("/") ? filePath : `/${filePath}`;
  //     const staticBase = BASE_URL.replace(/\/api\/?$/, "");
  //     const fullUrl = `${staticBase}${cleanPath}`;
  //     const token = localStorage.getItem("token");
  //     const response = await fetch(fullUrl, {
  //       headers: token ? { Authorization: `Bearer ${token}` } : {},
  //     });
  //     if (!response.ok) throw new Error(`HTTP ${response.status}`);
  //     const blob = await response.blob();
  //     const objectUrl = URL.createObjectURL(blob);
  //     setBlobUrls((prev) => ({ ...prev, [key]: objectUrl }));
  //   } catch {
  //     setFailedImages((prev) => new Set([...prev, key]));
  //   }
  // };

  const fetchAttachments = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const { data } = await instance.get(`/TaskAttachment/task/${taskId}`);
      const list = Array.isArray(data) ? data : data?.data || [];
      console.log("Attachment fields:", list[0]); // ← ADD THIS
      setAttachments(list);
      setFailedImages(new Set());
    } catch {
      setAttachments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && taskId) fetchAttachments();
    else {
      setAttachments([]);
      setFailedImages(new Set());
      // setBlobUrls((prev) => {
      //   Object.values(prev).forEach((u) => URL.revokeObjectURL(u));
      //   return {};
      // });
    }
  }, [open, taskId]);

  const handleUpload = async ({ file }) => {
    if (isStorageFull) {
      setUpgradeOpen(true);
      return false;
    }
    setUploading(true);
    const originalName = file.name; // capture before upload
    try {
      const formData = new FormData();
      formData.append("taskId", taskId);
      formData.append("uploadedBy", employeeName);
      formData.append("files", file, file.name);
      const { data } = await instance.post("/TaskAttachment/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      // Map the returned fileId → original name
      const newFileId = Array.isArray(data) ? data[0]?.fileId : data?.fileId;
      if (newFileId) {
        setOriginalNames((prev) => ({ ...prev, [newFileId]: originalName }));
      }
      message.success("Attachment uploaded!");
      fetchAttachments();
      refreshResourceLimits();
    } catch {
      message.error("Failed to upload attachment");
    } finally {
      setUploading(false);
    }
    return false;
  };

  // ── EDIT: replace attachment ──────────────────────────────────────────────
  const handleEditUpload = async ({ file }, att) => {
    if (isStorageFull) {
      setUpgradeOpen(true);
      return false;
    }
    const attId = att.fileId ?? att.attachmentId ?? att.taskAttachmentId;
    try {
      const formData = new FormData();
      formData.append("updatedBy", employeeName);
      formData.append("file", file, file.name);
      await instance.put(`/TaskAttachment/${attId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      message.success("Attachment updated!");
      fetchAttachments();
      refreshResourceLimits();
    } catch {
      message.error("Failed to update attachment");
    }
    return false;
  };

  // ── DELETE attachment ─────────────────────────────────────────────────────
  const handleDelete = async (att) => {
    const attId = att.fileId ?? att.attachmentId ?? att.taskAttachmentId;
    setDeletingId(attId);
    try {
      await instance.delete(`/TaskAttachment/${attId}`);
      message.success("Attachment deleted!");
      fetchAttachments();
    } catch {
      message.error("Failed to delete attachment");
    } finally {
      setDeletingId(null);
    }
  };

  const getDisplayName = (att) => {
    const base =
      att.originalFileName ||
      att.fileName ||
      att.originalName ||
      att.name ||
      att.fileUrl?.split("/").pop() ||
      att.filePath?.split("/").pop() ||
      "File";
    if (att.fileType && !base.includes(".")) {
      return `${base}.${att.fileType.toLowerCase()}`;
    }
    return base;
  };

  const isImage = (att) => {
    const name = getDisplayName(att).toLowerCase();
    const mime = (
      att.contentType ||
      att.mimeType ||
      att.fileType ||
      ""
    ).toLowerCase();
    const filePath = (att.filePath || att.fileUrl || "").toLowerCase();
    const knownNonImage =
      /\.(pdf|doc|docx|xls|xlsx|txt|csv|zip|rar|mp4|mp3|ppt|pptx)$/i;
    if (knownNonImage.test(name) || knownNonImage.test(filePath)) return false;
    if (mime.startsWith("image/")) return true;
    if (/\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(name)) return true;
    if (/\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(filePath)) return true;
    return false; // unknown type → render as file tile, not <img>
  };

  const getFileIcon = (att) => {
    const n = getDisplayName(att).toLowerCase();
    if (n.endsWith(".pdf")) return "📄";
    if (n.endsWith(".doc") || n.endsWith(".docx")) return "📝";
    if (n.endsWith(".xls") || n.endsWith(".xlsx")) return "📊";
    if (n.endsWith(".txt")) return "📃";
    return "📎";
  };

  // const getFullUrl = (path = "") => {
  //   if (!path) return "";
  //   if (path.startsWith("http")) return path;
  //   const cleanPath = path.startsWith("/") ? path : `/${path}`;
  //   const staticBase = BASE_URL.replace(/\/api\/?$/, "");
  //   return `${staticBase}${cleanPath}`;
  // };

  return (
    <>
      <Modal
        title={
          <Space>
            <PaperClipOutlined />
            Attachments
            {attachments.length > 0 && (
              <Tag color="blue">{attachments.length}</Tag>
            )}
          </Space>
        }
        open={open}
        onCancel={onClose}
        footer={null}
        width={640}
        destroyOnClose
      >
        <Upload
          customRequest={handleUpload}
          showUploadList={false}
          multiple={true}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        >
          <Button
            icon={<UploadOutlined />}
            loading={uploading}
            type="dashed"
            style={{ width: "100%", marginBottom: 16 }}
          >
            {uploading ? "Uploading..." : "Upload Attachment"}
          </Button>
        </Upload>

        {loading ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <Spin />
          </div>
        ) : attachments.length === 0 ? (
          <Empty
            description="No attachments yet"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {attachments.map((att, idx) => {
              const img = isImage(att);
              const displayName = getDisplayName(att);
              const hasFailed = failedImages.has(idx);
              const attId =
                att.fileId ?? att.attachmentId ?? att.taskAttachmentId;
              const isDeleting = deletingId === attId;
              const url = getFileUrl(att.filePath || att.fileUrl);
              return (
                <div
                  key={attId ?? idx}
                  style={{
                    width: 140,
                    border: "1px solid #e8e8e8",
                    borderRadius: 8,
                    overflow: "hidden",
                    background: "#fafafa",
                    opacity: isDeleting ? 0.5 : 1,
                    transition: "opacity 0.2s",
                  }}
                >
                  {img ? (
                    <div
                      style={{
                        position: "relative",
                        height: 100,
                        background: "#f0f0f0",
                      }}
                    >
                      {/* Image or fallback */}
                      {hasFailed ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            height: 100,
                            fontSize: 32,
                            color: "#bbb",
                          }}
                        >
                          <FileImageOutlined />
                        </div>
                      ) : (
                        <img
                          src={getFileUrl(att.fileUrl || att.filePath)}
                          alt={displayName}
                          style={{
                            width: "100%",
                            height: 100,
                            objectFit: "cover",
                            display: "block",
                          }}
                          onError={() =>
                            setFailedImages((prev) => new Set([...prev, idx]))
                          }
                        />
                      )}

                      {/* Hover overlay with 3 action icons */}
                      {!hasFailed && (
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            background: "rgba(0,0,0,0.45)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 10,
                            opacity: 0,
                            transition: "opacity 0.2s",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.opacity = 1)
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.opacity = 0)
                          }
                        >
                          {/* Preview */}
                          <Tooltip title="Preview">
                            <div
                              onClick={() => setPreviewImage(url)}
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
                                (e.currentTarget.style.background =
                                  "rgba(255,255,255,0.2)")
                              }
                            >
                              <EyeOutlined
                                style={{ color: "#fff", fontSize: 14 }}
                              />
                            </div>
                          </Tooltip>

                          {/* Replace */}
                          <Tooltip title="Replace">
                            <Upload
                              showUploadList={false}
                              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                              customRequest={(opts) =>
                                handleEditUpload(opts, att)
                              }
                            >
                              <div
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
                                <EditOutlined
                                  style={{ color: "#fff", fontSize: 14 }}
                                />
                              </div>
                            </Upload>
                          </Tooltip>

                          {/* Delete */}
                          <Tooltip title="Delete">
                            <Popconfirm
                              title="Delete this attachment?"
                              okText="Yes"
                              cancelText="No"
                              okButtonProps={{ danger: true }}
                              onConfirm={() => handleDelete(att)}
                            >
                              <div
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
                                    "rgba(255,77,79,0.6)")
                                }
                                onMouseLeave={(e) =>
                                  (e.currentTarget.style.background =
                                    "rgba(255,255,255,0.2)")
                                }
                              >
                                {isDeleting ? (
                                  <LoadingOutlined
                                    style={{ color: "#fff", fontSize: 14 }}
                                  />
                                ) : (
                                  <DeleteOutlined
                                    style={{ color: "#fff", fontSize: 14 }}
                                  />
                                )}
                              </div>
                            </Popconfirm>
                          </Tooltip>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Non-image file
                    <div style={{ position: "relative", height: 100 }}>
                      <FileTypeTile
                        displayName={displayName}
                        fileType={
                          att.fileType || att.contentType || att.mimeType || ""
                        }
                        filePath={att.filePath || att.fileUrl || ""}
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
                      {/* Edit/Delete for non-image — always visible */}
                      <div
                        style={{
                          position: "absolute",
                          bottom: 4,
                          right: 4,
                          display: "flex",
                          gap: 4,
                        }}
                      >
                        <Tooltip title="Replace">
                          <Upload
                            showUploadList={false}
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                            customRequest={(opts) =>
                              handleEditUpload(opts, att)
                            }
                          >
                            <Button
                              size="small"
                              type="text"
                              icon={<EditOutlined />}
                              style={{ color: "#1890ff", padding: "0 4px" }}
                            />
                          </Upload>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <Popconfirm
                            title="Delete this attachment?"
                            okText="Yes"
                            cancelText="No"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => handleDelete(att)}
                          >
                            <Button
                              size="small"
                              type="text"
                              icon={
                                isDeleting ? (
                                  <LoadingOutlined />
                                ) : (
                                  <DeleteOutlined />
                                )
                              }
                              style={{ color: "#ff4d4f", padding: "0 4px" }}
                            />
                          </Popconfirm>
                        </Tooltip>
                      </div>
                    </div>
                  )}

                  <div style={{ padding: "6px 8px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          color: "#595959",
                          flex: 1,
                          minWidth: 0,
                        }}
                        ellipsis={{ tooltip: displayName }}
                      >
                        {displayName}
                      </Text>
                      <Tooltip title="Download">
                        <div
                          onClick={async () => {
                            const fileName = displayName;
                            const fileUrl = getFileUrl(
                              att.filePath || att.fileUrl,
                            );
                            try {
                              const response = await fetch(fileUrl);
                              if (!response.ok) throw new Error();
                              const blob = await response.blob();
                              const blobUrl = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = blobUrl;
                              a.download = fileName;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              URL.revokeObjectURL(blobUrl);
                            } catch {
                              message.error("Failed to download attachment");
                            }
                          }}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            background: "#f6ffed",
                            border: "1px solid #b7eb8f",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            flexShrink: 0,
                            transition: "all 0.2s",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = "#52c41a";
                            e.currentTarget.querySelector("span").style.color =
                              "#fff";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "#f6ffed";
                            e.currentTarget.querySelector("span").style.color =
                              "#52c41a";
                          }}
                        >
                          <DownloadOutlined
                            style={{ fontSize: 11, color: "#52c41a" }}
                          />
                        </div>
                      </Tooltip>
                    </div>
                    <div style={{ fontSize: 10, color: "#aaa", marginTop: 2 }}>
                      {att.uploadedBy} ·{" "}
                      {att.uploadedDate
                        ? dayjs
                            .utc(att.uploadedDate)
                            .tz("Asia/Kolkata")
                            .format("MMM DD")
                        : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={!!previewImage}
        footer={null}
        onCancel={() => setPreviewImage(null)}
        width={820}
        centered
        destroyOnClose
        bodyStyle={{
          padding: 0,
          textAlign: "center",
          background: "#000",
          borderRadius: 8,
        }}
      >
        {previewImage && (
          <img
            src={previewImage}
            alt="preview"
            style={{
              maxWidth: "100%",
              maxHeight: "80vh",
              objectFit: "contain",
              display: "block",
              margin: "0 auto",
            }}
          />
        )}
      </Modal>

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

// ─── Assign Employee Modal ────────────────────────────────────────────────────
const AssignEmployeeModal = ({
  open,
  onClose,
  taskId,
  projectMembers,
  existingAssignments,
  onAssigned,
}) => {
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([undefined]);
  const [posting, setPosting] = useState(false);
  const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);

  const existingIds = new Set(
    (existingAssignments || []).map((a) => a.employeeId),
  );

  const handleAssign = async () => {
    const validIds = selectedEmployeeIds.filter(Boolean);
    if (validIds.length === 0) {
      message.warning("Please select at least one employee");
      return;
    }
    setPosting(true);
    try {
      await Promise.all(
        validIds.map((empId) =>
          instance.post("/task-assignment", {
            taskId,
            employeeId: Number(empId),
            createdBy: employeeId,
          }),
        ),
      );
      message.success("Employee(s) assigned successfully!");
      setSelectedEmployeeIds([undefined]);
      onAssigned?.();
      onClose();
    } catch {
      message.error("Failed to assign employee");
    } finally {
      setPosting(false);
    }
  };

  // Reset on close
  const handleClose = () => {
    setSelectedEmployeeIds([undefined]);
    onClose();
  };

  return (
    <Modal
      title={
        <Space>
          <UserOutlined />
          Assign Employee
        </Space>
      }
      open={open}
      onCancel={handleClose}
      onOk={handleAssign}
      confirmLoading={posting}
      width={400}
      destroyOnClose
      footer={[
        <Button key="cancel" onClick={handleClose}>
          Cancel
        </Button>,
        <Button
          key="assign"
          className="custom-btn"
          type="primary"
          loading={posting}
          onClick={handleAssign}
        >
          Assign
        </Button>,
      ]}
    >
      <div
        style={{
          padding: "8px 0",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            color: "#595959",
            display: "block",
            marginBottom: 4,
          }}
        >
          Select project member(s) to assign to this task:
        </Text>

        {selectedEmployeeIds.map((val, index) => {
          const otherSelected = new Set(
            selectedEmployeeIds.filter((_, i) => i !== index && _).map(Number),
          );
          const availableMembers = projectMembers
            .filter(
              (m) =>
                !existingIds.has(m.employeeId) &&
                !otherSelected.has(m.employeeId),
            )
            .map((m) => ({
              label: m.employeeName
                ? `${m.employeeName} (${m.roleName || "Member"})`
                : `Employee ${m.employeeId}`,
              value: m.employeeId,
            }));

          return (
            <div
              key={index}
              style={{ display: "flex", gap: 8, alignItems: "center" }}
            >
              <Select
                placeholder="Select employee"
                style={{ flex: 1 }}
                value={val}
                onChange={(v) => {
                  const updated = [...selectedEmployeeIds];
                  updated[index] = v;
                  setSelectedEmployeeIds(updated);
                }}
                showSearch
                optionFilterProp="label"
                options={availableMembers}
                notFoundContent="No members available"
              />

              {/* + shown when row is empty OR it's the last row */}
              {!val || index === selectedEmployeeIds.length - 1 ? (
                <PlusCircleOutlined
                  style={{ fontSize: 18, color: "#1677ff", cursor: "pointer" }}
                  onClick={() =>
                    setSelectedEmployeeIds((prev) => [
                      ...prev.slice(0, index + 1),
                      undefined,
                      ...prev.slice(index + 1),
                    ])
                  }
                />
              ) : (
                <span style={{ width: 18 }} />
              )}

              {/* - disabled only when single row */}
              <MinusCircleOutlined
                style={{
                  fontSize: 18,
                  color:
                    selectedEmployeeIds.length === 1 ? "#d9d9d9" : "#ff4d4f",
                  cursor:
                    selectedEmployeeIds.length === 1
                      ? "not-allowed"
                      : "pointer",
                }}
                onClick={() => {
                  if (selectedEmployeeIds.length > 1)
                    setSelectedEmployeeIds((prev) =>
                      prev.filter((_, i) => i !== index),
                    );
                }}
              />
            </div>
          );
        })}
      </div>
    </Modal>
  );
};

// ═════════════════════════════════════════════════════════════════════════════
const ProjectTasks = () => {
  const location = useLocation();

  const [selectedProject, setSelectedProject] = useState(
    location.state?.selectedProject || null,
  );
  const [allProjects, setAllProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(
    location.state?.selectedProject?.projectRead?.projectId || null,
  );
  const [projectMembers, setProjectMembers] = useState(
    location.state?.selectedProject?.projectMembers || [],
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const [attachmentTaskId, setAttachmentTaskId] = useState(null);
  const [isAttachmentOpen, setIsAttachmentOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [assignTargetTask, setAssignTargetTask] = useState(null);

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [taskSearchText, setTaskSearchText] = useState("");
  const [taskPagination, setTaskPagination] = useState({
    current: 1,
    pageSize: 10,
  });
  const [taskTotalCount, setTaskTotalCount] = useState(0);

  const [taskFormFields, setTaskFormFields] = useState({
    basicFields: [],
    dynamicFields: [],
  });
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);
  const [showViewAdditional, setShowViewAdditional] = useState(false);

  const [createForm] = Form.useForm();
  const [editForm] = Form.useForm();
  const [editLoading, setEditLoading] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [updatingTask, setUpdatingTask] = useState(false);

  const [createFileList, setCreateFileList] = useState([]);
  const [editFileList, setEditFileList] = useState([]);
  const [editAttachmentCount, setEditAttachmentCount] = useState(0);

  const [taskPriorities, setTaskPriorities] = useState([]);
  const [taskStatuses, setTaskStatuses] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [taskTimeline, setTaskTimeline] = useState([]);
  const [taskTimelineLoading, setTaskTimelineLoading] = useState(false);
  const [projectMembersLoading, setProjectMembersLoading] = useState(false);
  const { RangePicker } = DatePicker;
  const [filterStatusId, setFilterStatusId] = useState(undefined);
  const [filterPriorityId, setFilterPriorityId] = useState(undefined);
  const [filterStartDate, setFilterStartDate] = useState(null); // dayjs | null
  const navigate = useNavigate();
  const [filterProjectId, setFilterProjectId] = useState(undefined);
  const [navigatingProjectId, setNavigatingProjectId] = useState(null);
  const [filterAssigneeId, setFilterAssigneeId] = useState(undefined);

  const activeFilterCount = [
    filterStatusId,
    filterPriorityId,
    filterStartDate,
    filterProjectId,
    filterAssigneeId,
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    setFilterStatusId(undefined);
    setFilterPriorityId(undefined);
    setFilterStartDate(null);
    setFilterProjectId(undefined);
    setFilterAssigneeId(undefined);
    setTaskPagination((p) => ({ ...p, current: 1 }));
  };
  // ── Per-row inline update loading maps ──────────────────────────────────────
  // { [taskId]: true } — only the specific row shows a spinner, others stay interactive
  const [updatingStatus, setUpdatingStatus] = useState({});
  const [updatingPriority, setUpdatingPriority] = useState({});

  const [visibleColumns, setVisibleColumns] = useState(
    TASK_STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}),
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);
  const employeeName =
    localStorage.getItem("employeeName") || String(employeeId);
  const industryId = parseInt(localStorage.getItem("industryId") || "0", 10);
  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";
  const {
    isStorageFull,
    storageUsedMB,
    storageLimitMB,
    refresh: refreshResourceLimits,
  } = useResourceLimits();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const allDynamicFields = taskFormFields.dynamicFields || [];
  const BASIC_COUNT = taskFormFields.basicFields?.length || 0;
  const dynamicVisibleInCollapsed = Math.max(
    0,
    DYNAMIC_FIELDS_VISIBLE_LIMIT - BASIC_COUNT,
  );
  const dynamicFieldsDefault = allDynamicFields.slice(
    0,
    dynamicVisibleInCollapsed,
  );
  const dynamicFieldsExtra = allDynamicFields.slice(dynamicVisibleInCollapsed);
  const hasMoreFields = allDynamicFields.length > dynamicVisibleInCollapsed;

  // ─── Fetch helpers ──────────────────────────────────────────────────────────
  const fetchTaskFormFields = async () => {
    try {
      const { data } = await instance.get(
        `/TaskFieldForm/industry/${industryId}`,
      );
      setTaskFormFields(data);
    } catch {
      setTaskFormFields({ basicFields: [], dynamicFields: [] });
    }
  };

  const fetchTaskPriorities = async () => {
    setLoadingOptions(true);
    try {
      const { data } = await instance.get(
        `/TasksPriority/GetByIndustryId/${industryId}`,
      );
      setTaskPriorities(data);
    } catch {
      setTaskPriorities([
        { priorityId: 1, priorityName: "Low" },
        { priorityId: 2, priorityName: "Medium" },
        { priorityId: 3, priorityName: "High" },
      ]);
    } finally {
      setLoadingOptions(false);
    }
  };

  const fetchTaskStatuses = async () => {
    try {
      const { data } = await instance.get(
        `/TasksStatus/GetByIndustryId/${industryId}`,
      );
      if (Array.isArray(data)) setTaskStatuses(data);
      else if (data?.data) setTaskStatuses(data.data);
      else setTaskStatuses([]);
    } catch {
      setTaskStatuses([
        { statusId: 1, statusCode: "OPEN", statusName: "Open" },
        { statusId: 2, statusCode: "IN_PROGRESS", statusName: "In Progress" },
        { statusId: 3, statusCode: "FINISHED", statusName: "Completed" },
      ]);
    }
  };

  const fetchTasks = async (projectId) => {
    setTasksLoading(true);
    try {
      const { data } = await instance.get(`/TaskDynamic/project/${projectId}`);
      let list = Array.isArray(data) ? data : data?.data || [];
      if (!isAdmin) {
        list = list.filter(
          (item) =>
            item.taskRead?.createdByEmployeeId === employeeId ||
            (item.assignments || []).some((a) => a.employeeId === employeeId),
        );
      }
      setTasks(list);
      setTaskTotalCount(list.length);
    } catch {
      setTasks([]);
      setTaskTotalCount(0);
    } finally {
      setTasksLoading(false);
    }
  };

  const fetchAllTasksByIndustry = async (page = 1, pageSize = 1000) => {
    setTasksLoading(true);
    try {
      const { data } = await instance.get(`/TaskDynamic/Paged`, {
        params: { industryId, PageNumber: page, PageSize: pageSize },
      });
      let list = data?.data || [];
      if (!isAdmin) {
        list = list.filter(
          (item) =>
            item.taskRead?.createdByEmployeeId === employeeId ||
            (item.assignments || []).some((a) => a.employeeId === employeeId),
        );
      }
      setTasks(list);
      setTaskTotalCount(list.length);
    } catch {
      setTasks([]);
      setTaskTotalCount(0);
    } finally {
      setTasksLoading(false);
    }
  };

  const fetchProjectMembers = async (projectId) => {
    setProjectMembersLoading(true);

    try {
      const { data } = await instance.get(`/ProjectDynamic/${projectId}`);
      setProjectMembers(data.projectMembers || []);
    } catch {
      setProjectMembers([]);
    } finally {
      setProjectMembersLoading(false);
    }
  };

  const fetchAllProjects = async () => {
    try {
      const url = isAdmin
        ? `/project/industry/${industryId}`
        : `/ProjectDynamic/employee/${employeeId}`;

      const { data } = await instance.get(url);
      setAllProjects(data?.data || []);
    } catch {
      setAllProjects([]);
    }
  };

  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "task",
      onSuccess: async () => {
        setVisibleColumns(
          TASK_STATIC_COLUMNS.reduce(
            (acc, col) => ({ ...acc, [col.key]: true }),
            {},
          ),
        );
        setDynamicVisibleColumns(
          allDynamicFields.reduce(
            (acc, f) => ({ ...acc, [f.fieldCode]: true }),
            {},
          ),
        );
        await fetchColumnOrder();
        message.success("Layout reset to default");
      },
      onError: () => message.error("Failed to reset layout"),
    });
  };

  useEffect(() => {
    fetchTaskPriorities();
    fetchTaskStatuses();
    fetchTaskFormFields();
    fetchAllProjects();
    fetchColumnOrder().then(() => {
      console.log("columns after fetch:", columns);
    });
    if (selectedProject) {
      const projId = selectedProject.projectRead.projectId;
      fetchTasks(projId);
      fetchProjectMembers(projId);
    } else {
      fetchAllTasksByIndustry();
    }
  }, []);

  // ── Restore list state (page/filters) when returning via browser back ──
  useEffect(() => {
    const saved = sessionStorage.getItem("projectTasksListState");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.pagination) setTaskPagination(parsed.pagination);
        if (parsed.searchText) setTaskSearchText(parsed.searchText);
        if (parsed.filterStatusId != null) setFilterStatusId(parsed.filterStatusId);
        if (parsed.filterPriorityId != null) setFilterPriorityId(parsed.filterPriorityId);
        if (parsed.filterStartDate) setFilterStartDate(dayjs(parsed.filterStartDate));
        if (parsed.filterProjectId != null) setFilterProjectId(parsed.filterProjectId);
        if (parsed.filterAssigneeId != null) setFilterAssigneeId(parsed.filterAssigneeId);
      } catch {
        // ignore malformed state
      }
      sessionStorage.removeItem("projectTasksListState");
    }
  }, []);

  const uploadAttachments = async (taskId, fileList) => {
    if (!fileList || fileList.length === 0) return;
    if (isStorageFull) {
      setUpgradeOpen(true);
      message.warning("Storage is full — attachments were not uploaded.");
      return;
    }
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
      } catch {
        message.warning(`Failed to upload: ${rawFile.name}`);
      }
    }
    refreshResourceLimits();
  };

  // ─── Inline update handlers with per-row loading ────────────────────────────
  const handleStatusChange = async (record, newStatusId) => {
    const taskId = record.taskRead?.taskId;
    setUpdatingStatus((prev) => ({ ...prev, [taskId]: true }));
    try {
      await instance.put(`/Task/UpdateStatus/${taskId}`, null, {
        params: { StatusId: newStatusId, modifiedBy: employeeId },
      });
      message.success("Status updated");
      setTasks((prev) =>
        prev.map((item) =>
          item.taskRead?.taskId === taskId
            ? {
                ...item,
                taskRead: {
                  ...item.taskRead,
                  statusId: newStatusId,
                  statusName:
                    taskStatuses.find((s) => s.statusId === newStatusId)
                      ?.statusName || item.taskRead.statusName,
                },
              }
            : item,
        ),
      );
    } catch {
      message.error("Failed to update status");
    } finally {
      setUpdatingStatus((prev) => ({ ...prev, [taskId]: false }));
    }
  };

  const handlePriorityChange = async (record, newPriorityId) => {
    const taskId = record.taskRead?.taskId;
    setUpdatingPriority((prev) => ({ ...prev, [taskId]: true }));
    try {
      await instance.put(`/Task/UpdatePriority/${taskId}`, null, {
        params: { PriorityId: newPriorityId },
      });
      message.success("Priority updated");
      setTasks((prev) =>
        prev.map((item) =>
          item.taskRead?.taskId === taskId
            ? {
                ...item,
                taskRead: {
                  ...item.taskRead,
                  priorityId: newPriorityId,
                  priorityName:
                    taskPriorities.find((p) => p.priorityId === newPriorityId)
                      ?.priorityName || item.taskRead.priorityName,
                },
              }
            : item,
        ),
      );
    } catch {
      message.error("Failed to update priority");
    } finally {
      setUpdatingPriority((prev) => ({ ...prev, [taskId]: false }));
    }
  };

  // ─── View / Edit handlers ───────────────────────────────────────────────────
  const handleViewTask = async (record) => {
    setSelectedTask(null);
    setTaskTimeline([]);
    setShowViewAdditional(false);
    setIsViewOpen(true);
    setTaskTimelineLoading(true);
    const taskId = record.taskRead?.taskId ?? record.taskId;
    try {
      const [taskRes] = await Promise.all([
        instance.get(`/TaskDynamic/GetById/${taskId}`),
        instance
          .get(`/task-status-history/task/${taskId}`)
          .then((r) =>
            setTaskTimeline(
              Array.isArray(r.data) ? r.data : r.data?.data || [],
            ),
          )
          .catch(() => setTaskTimeline([])),
      ]);
      setSelectedTask(taskRes.data);
    } catch {
      setSelectedTask(record);
    } finally {
      setTaskTimelineLoading(false);
    }
  };

  const handleEditTask = async (record) => {
    setShowAllDynamicFields(false);
    setEditFileList([]);
    setSelectedTask(null);
    setIsEditOpen(true);
    setEditLoading(true);

    const taskId = record.taskRead?.taskId ?? record.taskId;

    instance
      .get(`/TaskAttachment/task/${taskId}`)
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data?.data || [];
        setEditAttachmentCount(list.length);
      })
      .catch(() => setEditAttachmentCount(0));
    try {
      const { data } = await instance.get(`/TaskDynamic/GetById/${taskId}`);
      const taskData = data;
      setSelectedTask(taskData);
      const t = taskData.taskRead || taskData;
      const taskProjectId =
        t.projectId || selectedProject?.projectRead?.projectId;
      if (taskProjectId) fetchProjectMembers(taskProjectId);
      const seen = new Set();
      const uniqueAssignments = (taskData.assignments || []).filter((a) => {
        if (seen.has(a.employeeId)) return false;
        seen.add(a.employeeId);
        return true;
      });
      const formValues = {
        projectId: taskProjectId || undefined,
        title: t.title,
        description: t.description,
        priorityId: t.priorityId || undefined,
        statusId: t.statusId ?? undefined,
        dueDate: t.dueDate ? dayjs(t.dueDate) : null,
        assignments: uniqueAssignments.map((a) => ({
          employeeId: {
            value: a.employeeId,
            label: `${a.employeeName} (${a.roleName || "Member"})`,
          },

          taskAssignmentId: a.taskAssignmentId,
        })),
      };
      if (Array.isArray(taskData.fields)) {
        taskData.fields.forEach(({ taskFieldId, fieldValue }) => {
          const fieldDef = allDynamicFields.find(
            (f) => f.taskFieldId === taskFieldId,
          );
          if (fieldDef) {
            formValues[fieldDef.fieldCode] =
              fieldDef.dataTypeId === 12 && fieldValue
                ? dayjs(fieldValue)
                : fieldValue;
          }
        });
      }
      editForm.setFieldsValue(formValues);
    } catch {
      setSelectedTask(record);
      const t = record.taskRead || record;
      editForm.setFieldsValue({
        projectId:
          t.projectId || selectedProject?.projectRead?.projectId || undefined,
        title: t.title,
        description: t.description,
        priorityId: t.priorityId || undefined,
        statusId: t.statusId || undefined,
        dueDate: t.dueDate ? dayjs(t.dueDate) : null,
      });
    } finally {
      setEditLoading(false);
    }
  };

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "—";

  const formatFieldValue = (fieldCode, value) => {
    if (!value) return "—";
    const field = allDynamicFields.find((f) => f.fieldCode === fieldCode);
    if (field?.dataTypeId === 12) return dayjs(value).format("YYYY-MM-DD");
    if (field?.dataTypeId === 11 && field.options) {
      const opt = field.options.find(
        (o) => o.optionValue === value || o.value === value,
      );
      return opt ? (opt.optionLabel ?? opt.label) : value;
    }
    return value;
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
        if (f.dataTypeId === 12 && fieldValue)
          fieldValue = dayjs(fieldValue).format("YYYY-MM-DD");
        const taskFieldId = resolveFieldId(f);
        if (taskFieldId == null) return null;
        return { taskFieldId, fieldValue: String(fieldValue) };
      })
      .filter(Boolean);

  const getDefaultStatusId = () => {
    if (!taskStatuses.length) return 0;

    const pending = taskStatuses.find(
      (s) =>
        s.statusCode === "PENDING" || s.statusName?.toLowerCase() === "pending",
    );

    return pending?.statusId || 0;
  };

  const buildTaskPayload = (values, isUpdate = false) => ({
    projectId: values.projectId || selectedProject?.projectRead?.projectId || 0,
    industryId,
    createdByEmployeeId: employeeId,
    priorityId: values.priorityId || 0,
    // On update: always send the form's statusId (which was pre-filled from
    // the existing task), never fall back to the default "Pending" status.
    // On create: fall back to the default only when no status is chosen.
    statusId: isUpdate
      ? (values.statusId ?? selectedTask?.taskRead?.statusId ?? 0)
      : values.statusId || getDefaultStatusId(),
    title: values.title,
    description: values.description || "",
    dueDate: values.dueDate
      ? values.dueDate.format("YYYY-MM-DDTHH:mm:ss")
      : null,
    fields: buildDynamicFieldsPayload(values),
    ...(isUpdate ? { modifiedBy: employeeId } : { createdBy: employeeId }),
  });

  const syncAssignments = async (
    taskId,
    newAssignments = [],
    existingAssignments = [],
  ) => {
    if (!taskId) return;
    const newIds = new Set(
      newAssignments.map((a) => Number(a.employeeId?.value ?? a.employeeId)),
    );
    const oldMap = new Map(
      existingAssignments.map((a) => [Number(a.employeeId), a]),
    );
    const toAdd = newAssignments.filter(
      (a) => !oldMap.has(Number(a.employeeId?.value ?? a.employeeId)),
    );
    const toRemove = existingAssignments.filter(
      (a) => !newIds.has(Number(a.employeeId)),
    );
    await Promise.all([
      ...toAdd.map((a) =>
        instance.post("/task-assignment", {
          taskId,
          employeeId: Number(a.employeeId?.value ?? a.employeeId),
          createdBy: employeeId,
        }),
      ),
      ...toRemove.map((a) => {
        const existing = oldMap.get(Number(a.employeeId));
        const assignmentId = existing?.taskAssignmentId ?? a.taskAssignmentId;
        if (!assignmentId) return Promise.resolve();
        return instance.delete(
          `/task-assignment/delete-task-assignment/${assignmentId}`,
        );
      }),
    ]);
  };

  const handleCreateTask = async (values) => {
    setCreatingTask(true);
    try {
      const res = await instance.post(
        "/TaskDynamic/Create",
        buildTaskPayload(values, false),
      );
      const newTaskId =
        res.data?.taskId ??
        res.data?.data?.taskId ??
        res.data?.taskRead?.taskId;
      await syncAssignments(newTaskId, values.assignments || [], []);
      if (createFileList.length > 0)
        await uploadAttachments(newTaskId, createFileList);
      message.success("Task created successfully!");
      createForm.resetFields();
      setCreateFileList([]);
      setShowAllDynamicFields(false);
      setIsCreateOpen(false);
      if (selectedProject) fetchTasks(selectedProject.projectRead.projectId);
      else fetchAllTasksByIndustry();
    } catch (error) {
      message.error(
        error?.response?.data?.message ||
          error.message ||
          "Failed to create task",
      );
    } finally {
      setCreatingTask(false);
    }
  };

  const handleUpdateTask = async (values) => {
    setUpdatingTask(true);
    const taskId = selectedTask?.taskRead?.taskId ?? selectedTask?.taskId;
    try {
      await instance.put(
        `/TaskDynamic/${taskId}`,
        buildTaskPayload(values, true),
      );
      const seenIds = new Set();
      const existingUnique = (selectedTask?.assignments || []).filter((a) => {
        const id = Number(a.employeeId);
        if (seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      });
      await syncAssignments(taskId, values.assignments || [], existingUnique);
      if (editFileList.length > 0)
        await uploadAttachments(taskId, editFileList);
      message.success("Task updated successfully!");
      editForm.resetFields();
      setEditFileList([]);
      setShowAllDynamicFields(false);
      setIsEditOpen(false);
      setSelectedTask(null);
      if (selectedProject) fetchTasks(selectedProject.projectRead.projectId);
      else fetchAllTasksByIndustry();
    } catch (error) {
      message.error(
        error?.response?.data?.message ||
          error.message ||
          "Failed to update task",
      );
    } finally {
      setUpdatingTask(false);
    }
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
      return (
        <DatePicker
          format="YYYY-MM-DD"
          style={{ width: "100%" }}
          placeholder={`Select ${displayLabel}`}
        />
      );
    if (inputType === "dropdown" && field.options?.length > 0)
      return (
        <Select placeholder={`Select ${displayLabel}`}>
          {field.options.map((opt) => (
            <Select.Option
              key={opt.taskFieldOptionId ?? opt.value}
              value={opt.optionValue ?? opt.value}
            >
              {opt.optionLabel ?? opt.label}
            </Select.Option>
          ))}
        </Select>
      );
    return <Input placeholder={`Enter ${displayLabel}`} />;
  };

  const renderAssignmentFields = () => (
    <>
      <Divider
        orientation="left"
        style={{ fontSize: 13, color: "#888", margin: "12px 0" }}
      >
        Assign Employees
      </Divider>
      <Form.List name="assignments">
        {(fields, { add, remove }) => (
          <>
            <Row gutter={[12, 8]}>
              {fields.map(({ key, name, ...restField }) => (
                <Col xs={24} sm={12} key={key}>
                  <Form.Item
                    {...restField}
                    name={[name, "taskAssignmentId"]}
                    hidden
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item shouldUpdate noStyle>
                    {({ getFieldValue }) => {
                      const allAssignments = getFieldValue("assignments") || [];
                      const currentValue = allAssignments[name]?.employeeId;

                      const selectedIds = new Set(
                        allAssignments
                          .map((a, i) =>
                            i !== name ? Number(a?.employeeId) : null,
                          )
                          .filter(Boolean),
                      );

                      const availableOptions = projectMembers
                        .filter((m) => !selectedIds.has(m.employeeId))
                        .map((m) => ({
                          label: m.employeeName
                            ? `${m.employeeName} (${m.roleName || "Member"})`
                            : `Employee ${m.employeeId}`,
                          value: m.employeeId,
                        }));

                      // Ensure the currently selected value has a matching label option
                      const hasCurrentInOptions = availableOptions.some(
                        (o) => o.value === currentValue,
                      );
                      const currentMember = projectMembers.find(
                        (m) => m.employeeId === currentValue,
                      );

                      const finalOptions =
                        !hasCurrentInOptions && currentMember
                          ? [
                              {
                                label: currentMember.employeeName
                                  ? `${currentMember.employeeName} (${currentMember.roleName || "Member"})`
                                  : `Employee ${currentMember.employeeId}`,
                                value: currentMember.employeeId,
                              },
                              ...availableOptions,
                            ]
                          : availableOptions;
                      return (
                        <Form.Item
                          {...restField}
                          name={[name, "employeeId"]}
                          style={{ marginBottom: 0 }}
                          rules={[
                            {
                              required: true,
                              message: "Please select employee",
                            },
                          ]}
                        >
                          <Select
                            placeholder="Select employee"
                            showSearch
                            labelInValue
                            optionFilterProp="label"
                            loading={projectMembersLoading}
                            notFoundContent={
                              projectMembersLoading ? (
                                <Spin size="small" />
                              ) : (
                                "No members found"
                              )
                            }
                            options={projectMembersLoading ? [] : finalOptions}
                            suffixIcon={
                              projectMembersLoading ? (
                                <LoadingOutlined style={{ fontSize: 14 }} />
                              ) : (
                                <MinusCircleOutlined
                                  onClick={() => remove(name)}
                                  style={{
                                    color: "#ff4d4f",
                                    cursor: "pointer",
                                    fontSize: 14,
                                  }}
                                />
                              )
                            }
                          />
                        </Form.Item>
                      );
                    }}
                  </Form.Item>
                </Col>
              ))}
            </Row>
            <Button
              type="dashed"
              onClick={() => add()}
              icon={<PlusCircleOutlined />}
              size="small"
              style={{ marginTop: 8, marginBottom: 8 }}
            >
              Assignee
            </Button>
          </>
        )}
      </Form.List>
    </>
  );

  const renderTaskFormFields = (
    proj,
    fileList = [],
    setFileList = () => {},
    currentTask = null,
  ) => (
    <>
      <Row gutter={16}>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Task Title"
            name="title"
            rules={[
              { required: true, message: "Please enter task title" },
              { max: 100, message: "Task title cannot exceed 100 characters" },
              {
                validator: (_, value) => {
                  if (!value) return Promise.resolve();

                  const digitCount = (value.match(/\d/g) || []).length;

                  if (digitCount > 10) {
                    return Promise.reject(
                      new Error("Maximum 10 numbers are allowed"),
                    );
                  }

                  return Promise.resolve();
                },
              },
            ]}
          >
            <Input placeholder="Enter task title" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Project"
            name="projectId"
            rules={[{ required: !proj, message: "Please select a project" }]}
          >
            <Select
              placeholder="Select project"
              showSearch
              optionFilterProp="label"
              disabled={!!proj}
              value={selectedProjectId}
              options={allProjects.map((p) => ({
                label: p.projectName,
                value: p.projectId,
              }))}
              allowClear
              onChange={(val) => {
                setSelectedProjectId(val);
                if (val) fetchProjectMembers(val);
                else setProjectMembers([]); // ← ADD THIS — clear when project deselected
              }}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Priority"
            name="priorityId"
            rules={[{ required: true, message: "Please select a Priority" }]}
          >
            <Select
              placeholder="Select priority"
              loading={loadingOptions}
              showSearch
              optionFilterProp="label"
              options={taskPriorities.map((p) => ({
                label: p.priorityName,
                value: p.priorityId,
              }))}
            />
          </Form.Item>
        </Col>
      </Row>
      <Row gutter={16}>
        <Col xs={24} sm={8}>
          <Form.Item label="Due Date" name="dueDate">
            <DatePicker
              style={{ width: "100%" }}
              placeholder="Select due date"
              disabledDate={(current) => {
                // disable any date before today
                return current && current.isBefore(dayjs().startOf("day"));
              }}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={16}>
          <Form.Item label="Description" name="description">
            <Input.TextArea placeholder="Enter task description" rows={2} />
          </Form.Item>
        </Col>
      </Row>
      <Row gutter={16} align="top">
        <Col xs={24} sm={16}>
          {renderAssignmentFields()}
        </Col>
        <Col xs={24} sm={8}>
          <Divider
            orientation="left"
            style={{ fontSize: 13, color: "#888", margin: "12px 0" }}
          >
            Attachments
          </Divider>
          <Form.Item name="attachments" style={{ marginBottom: 8 }}>
            {currentTask ? (
              <Button
                icon={<PaperClipOutlined />}
                size="small"
                type="dashed"
                onClick={() => {
                  const taskId =
                    currentTask.taskRead?.taskId ?? currentTask.taskId;
                  setAttachmentTaskId(taskId);
                  setIsAttachmentOpen(true);
                }}
              >
                Manage Attachments
                {editAttachmentCount > 0 && (
                  <span
                    style={{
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
                    }}
                  >
                    {editAttachmentCount}
                  </span>
                )}
              </Button>
            ) : (
              <Upload
                fileList={fileList}
                beforeUpload={(file) => {
                  if (isStorageFull) {
                    setUpgradeOpen(true);
                    return false;
                  }
                  setFileList((prev) => [...prev, file]);
                  return false;
                }}
                onRemove={(file) =>
                  setFileList((prev) => prev.filter((f) => f.uid !== file.uid))
                }
                multiple
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
              >
                <Button icon={<PaperClipOutlined />} size="small" type="dashed">
                  Attach Files
                </Button>
              </Upload>
            )}
          </Form.Item>
        </Col>
      </Row>

      {allDynamicFields.length > 0 && (
        <>
          <Row gutter={[16, 0]}>
            {dynamicFieldsDefault.map((field) => (
              <Col xs={24} md={8} key={field.taskFieldId ?? field.fieldCode}>
                <Form.Item
                  name={field.fieldCode}
                  label={field.fieldName || field.fieldCode}
                  rules={
                    field.isRequired
                      ? [
                          {
                            required: true,
                            message: `Please enter ${field.fieldName}`,
                          },
                        ]
                      : []
                  }
                >
                  {renderDynamicField(field)}
                </Form.Item>
              </Col>
            ))}
            {showAllDynamicFields &&
              dynamicFieldsExtra.map((field) => (
                <Col xs={24} md={8} key={field.taskFieldId ?? field.fieldCode}>
                  <Form.Item
                    name={field.fieldCode}
                    label={field.fieldName || field.fieldCode}
                    rules={
                      field.isRequired
                        ? [
                            {
                              required: true,
                              message: `Please enter ${field.fieldName}`,
                            },
                          ]
                        : []
                    }
                  >
                    {renderDynamicField(field)}
                  </Form.Item>
                </Col>
              ))}
          </Row>
          {hasMoreFields && (
            <div
              style={{
                paddingTop: 10,
                borderTop: "1px dashed #e8e8e8",
                marginTop: 4,
                marginBottom: 8,
              }}
            >
              <Checkbox
                checked={showAllDynamicFields}
                onChange={(e) => setShowAllDynamicFields(e.target.checked)}
              >
                <span style={{ fontSize: 13 }}>
                  {showAllDynamicFields
                    ? "Show Less Fields"
                    : "Show More Fields"}
                </span>
              </Checkbox>
            </div>
          )}
        </>
      )}
    </>
  );

  const priorityOptions = taskPriorities.map((p) => ({
    label: p.priorityName,
    value: p.priorityId,
  }));
  const statusOptions = taskStatuses.map((s) => ({
    label: s.statusName,
    value: s.statusId,
  }));

  const filterPopoverContent = (
    <div
      style={{ width: 240, display: "flex", flexDirection: "column", gap: 14 }}
    >
      {!selectedProject && (
        <div>
          <Text
            style={{
              fontSize: 12,
              color: "#8c8c8c",
              display: "block",
              marginBottom: 4,
            }}
          >
            Project
          </Text>
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: "100%" }}
            placeholder="All projects"
            value={filterProjectId}
            options={allProjects.map((p) => ({
              label: p.projectName,
              value: p.projectId,
            }))}
            onChange={(val) => {
              setFilterProjectId(val);
              setTaskPagination((p) => ({ ...p, current: 1 }));
            }}
          />
        </div>
      )}
      <div>
        <Text
          style={{
            fontSize: 12,
            color: "#8c8c8c",
            display: "block",
            marginBottom: 4,
          }}
        >
          Status
        </Text>
        <Select
          allowClear
          style={{ width: "100%" }}
          placeholder="All statuses"
          value={filterStatusId}
          options={statusOptions}
          onChange={(val) => {
            setFilterStatusId(val);
            setTaskPagination((p) => ({ ...p, current: 1 }));
          }}
        />
      </div>
      <div>
        <Text
          style={{
            fontSize: 12,
            color: "#8c8c8c",
            display: "block",
            marginBottom: 4,
          }}
        >
          Priority
        </Text>
        <Select
          allowClear
          style={{ width: "100%" }}
          placeholder="All priorities"
          value={filterPriorityId}
          options={priorityOptions}
          onChange={(val) => {
            setFilterPriorityId(val);
            setTaskPagination((p) => ({ ...p, current: 1 }));
          }}
        />
      </div>
      <div>
        <Text
          style={{
            fontSize: 12,
            color: "#8c8c8c",
            display: "block",
            marginBottom: 4,
          }}
        >
          Start Date
        </Text>
        <DatePicker
          style={{ width: "100%" }}
          placeholder="Select date"
          value={filterStartDate}
          onChange={(date) => {
            setFilterStartDate(date);
            setTaskPagination((p) => ({ ...p, current: 1 }));
          }}
        />
      </div>
      <div>
        <Text
          style={{
            fontSize: 12,
            color: "#8c8c8c",
            display: "block",
            marginBottom: 4,
          }}
        >
          Assigned To
        </Text>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          style={{ width: "100%" }}
          placeholder="All assignees"
          value={filterAssigneeId}
          options={[
            ...new Map(
              tasks.flatMap((item) =>
                (item.assignments || []).map((a) => [
                  a.employeeId,
                  {
                    label: a.employeeName || `Employee ${a.employeeId}`,
                    value: a.employeeId,
                  },
                ]),
              ),
            ).values(),
          ]}
          onChange={(val) => {
            setFilterAssigneeId(val);
            setTaskPagination((p) => ({ ...p, current: 1 }));
          }}
        />
      </div>

      {activeFilterCount > 0 && (
        <Button size="small" onClick={clearAllFilters}>
          Clear All
        </Button>
      )}
    </div>
  );

  // ─── Column definitions ─────────────────────────────────────────────────────
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      width: 30,
      fixed: "left",
      render: (_, __, idx) => (
        <span>
          {(taskPagination.current - 1) * taskPagination.pageSize + idx + 1}
        </span>
      ),
    },
    title: {
      key: "title",
      title: "Title",
      dataIndex: ["taskRead", "title"],
      render: (text) => <span>{text || "—"}</span>,
    },
    description: {
      key: "description",
      title: "Description",
      dataIndex: ["taskRead", "description"],
      width: 200,
      render: (text) => (
        <Tooltip title={text || ""}>
          <div
            style={{
              fontSize: 13,
              width: 450,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "normal",
              lineHeight: 1.4,
            }}
          >
            {text || "—"}
          </div>
        </Tooltip>
      ),
    },

    // ── Priority column ────────────────────────────────────────────────────────
    priority: {
      key: "priority",
      title: "Priority",
      dataIndex: ["taskRead", "priorityId"],
      width: 160,
      render: (priorityId, record) => {
        const taskId = record.taskRead?.taskId ?? record.taskId;
        const isUpdating = !!updatingPriority[taskId];

        const PRIORITY_PALETTE = {
          low: { bg: "#F6FFED", color: "#389E0D" },
          medium: { bg: "#FFFBE6", color: "#D48806" },
          high: { bg: "#FFF7E6", color: "#D46B08" },
          critical: { bg: "#FFF1F0", color: "#CF1322" },
        };
        const PRIORITY_FALLBACK_PALETTE = [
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
          for (let i = 0; i < label.length; i++)
            hash = label.charCodeAt(i) + ((hash << 5) - hash);
          return PRIORITY_FALLBACK_PALETTE[
            Math.abs(hash) % PRIORITY_FALLBACK_PALETTE.length
          ];
        };

        const currentLabel =
          priorityOptions.find((p) => p.value === priorityId)?.label || "";
        const theme = getPriorityTheme(currentLabel);
        const cls = `priority-select-${taskId}`;

        // Read-only pill for non-admins
        // if (roleName !== "Admin") {
        //   return (
        //     <>
        //       <style>{`
        //         .${cls}-tag {
        //           background-color: ${theme.bg}; color: ${theme.color};
        //           border: none; border-radius: 20px; font-weight: 600;
        //           font-size: 12px; padding: 2px 12px; display: inline-block;
        //         }
        //       `}</style>
        //       <span className={`${cls}-tag`}>{currentLabel || "—"}</span>
        //     </>
        //   );
        // }

        return (
          <>
            <style>{`
              .${cls} .ant-select-selector {
                border: none !important; box-shadow: none !important;
                background-color: transparent !important; padding: 0 8px !important;
              }
              .${cls}:hover .ant-select-selector,
              .${cls}.ant-select-focused .ant-select-selector {
                border: none !important; box-shadow: none !important;
              }
              .${cls} .ant-select-selection-item {
                color: ${theme.color} !important; font-weight: 600 !important;
                font-size: 12px !important; line-height: 24px !important;
              }
              .${cls}.ant-select-disabled .ant-select-selection-item {
                color: ${theme.color} !important;
              }
            `}</style>
            <Select
              className={cls}
              value={priorityId || undefined}
              placeholder="Set priority"
              loading={isUpdating}
              disabled={isUpdating}
              options={priorityOptions}
              onChange={(val) => handlePriorityChange(record, val)}
              onClick={(e) => e.stopPropagation()}
              bordered={false}
              suffixIcon={
                isUpdating ? undefined : (
                  <DownOutlined style={{ fontSize: 10, color: theme.color }} />
                )
              }
              style={{
                minWidth: 110,
                backgroundColor: theme.bg,
                borderRadius: 20,
                fontWeight: 600,
                fontSize: 12,
                height: 26,
              }}
              popupClassName="status-tag-dropdown"
            />
          </>
        );
      },
    },

    // ── Status column ──────────────────────────────────────────────────────────
    status: {
      key: "status",
      title: "Status",
      dataIndex: ["taskRead", "statusId"],
      width: 170,
      render: (statusId, record) => {
        const taskId = record.taskRead?.taskId ?? record.taskId;
        const isUpdating = !!updatingStatus[taskId];

        const STATUS_PALETTE = [
          { bg: "#E6F4FF", color: "#1677FF" },
          { bg: "#F9F0FF", color: "#722ED1" },
          { bg: "#FFF7E6", color: "#D46B08" },
          { bg: "#E6FFFB", color: "#08979C" },
          { bg: "#F6FFED", color: "#389E0D" },
          { bg: "#FFF1F0", color: "#CF1322" },
          { bg: "#F0F5FF", color: "#2F54EB" },
          { bg: "#FFF0F6", color: "#C41D7F" },
          { bg: "#FFFBE6", color: "#D48806" },
          { bg: "#E8F5E9", color: "#2E7D32" },
        ];
        const getStatusTheme = (label = "") => {
          if (!label) return { bg: "#F5F5F5", color: "#595959" };
          const lower = label.toLowerCase();
          if (lower.includes("completed"))
            return { bg: "#F6FFED", color: "#389E0D" };
          if (lower.includes("cancelled") || lower.includes("canceled"))
            return { bg: "#FFF1F0", color: "#CF1322" };
          if (lower.includes("in progress"))
            return { bg: "#E6F4FF", color: "#1677FF" };
          if (lower.includes("on hold"))
            return { bg: "#FFFBE6", color: "#D48806" };
          if (lower.includes("not started"))
            return { bg: "#F5F5F5", color: "#595959" };
          if (lower.includes("open"))
            return { bg: "#E6F4FF", color: "#1677FF" };
          let hash = 0;
          for (let i = 0; i < label.length; i++)
            hash = label.charCodeAt(i) + ((hash << 5) - hash);
          return STATUS_PALETTE[Math.abs(hash) % STATUS_PALETTE.length];
        };

        const currentLabel =
          statusOptions.find((s) => s.value === statusId)?.label || "";
        const theme = getStatusTheme(currentLabel);
        const cls = `status-select-task-${taskId}`;

        return (
          <>
            <style>{`
              .${cls} .ant-select-selector {
                border: none !important; box-shadow: none !important;
                background-color: transparent !important; padding: 0 8px !important;
              }
              .${cls}:hover .ant-select-selector,
              .${cls}.ant-select-focused .ant-select-selector {
                border: none !important; box-shadow: none !important;
              }
              .${cls} .ant-select-selection-item {
                color: ${theme.color} !important; font-weight: 600 !important;
                font-size: 12px !important; line-height: 24px !important;
              }
              .${cls}.ant-select-disabled .ant-select-selection-item {
                color: ${theme.color} !important;
              }
            `}</style>
            <Select
              className={cls}
              value={statusId || undefined}
              placeholder="Set status"
              loading={isUpdating}
              disabled={isUpdating}
              options={statusOptions}
              onChange={(val) => handleStatusChange(record, val)}
              onClick={(e) => e.stopPropagation()}
              bordered={false}
              suffixIcon={
                isUpdating ? undefined : (
                  <DownOutlined style={{ fontSize: 10, color: theme.color }} />
                )
              }
              style={{
                minWidth: 110,
                backgroundColor: theme.bg,
                borderRadius: 20,
                fontWeight: 600,
                fontSize: 12,
                height: 26,
              }}
              popupClassName="status-tag-dropdown"
            />
          </>
        );
      },
    },

    assignedBy: {
      key: "assignedBy",
      title: "Assigned By",
      dataIndex: ["taskRead", "createdByEmployeeName"],
      width: 150,
      render: (name) => <span>{name || "—"}</span>,
    },

    assignedTo: {
      key: "assignedTo",
      title: "Assigned To",
      width: 120,
      render: (_, record) => {
        const seen = new Set();
        const assignments = (record.assignments || []).filter((a) => {
          if (seen.has(a.employeeId)) return false;
          seen.add(a.employeeId);
          return true;
        });
        const projId =
          record.taskRead?.projectId || selectedProject?.projectRead?.projectId;

        const handleAvatarClick = (e) => {
          e.stopPropagation();
          setAssignTargetTask(record);
          setIsAssignOpen(true);
          if (projId) fetchProjectMembers(projId);
        };

        return (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              cursor: roleName === "Admin" ? "pointer" : "default",
            }}
            onClick={handleAvatarClick}
            title={
              roleName === "Admin" ? "Click to assign employee" : undefined
            }
          >
            {assignments.length === 0 ? (
              <span style={{ color: "#bbb", fontSize: 12 }}>Unassigned</span>
            ) : (
              <Avatar.Group
                max={{
                  count: 4,
                  style: {
                    color: "#fff",
                    backgroundColor: "#aaa",
                    fontSize: 12,
                  },
                }}
                size={28}
              >
                {assignments.map((a) => (
                  <EmployeeAvatar
                    key={a.employeeId}
                    name={a.employeeName}
                    size={28}
                    clickable={roleName === "Admin"}
                  />
                ))}
              </Avatar.Group>
            )}
          </div>
        );
      },
    },

    dueDate: {
      key: "dueDate",
      title: "Due Date",
      dataIndex: ["taskRead", "dueDate"],
      width: 130,
      render: (date) => formatDate(date),
    },
    attachments: {
      key: "attachments",
      title: "Attachments",
      width: 110,
      render: (_, record) => (
        <Tooltip title="View Attachments">
          <Button
            type="text"
            icon={
              <PaperClipOutlined style={{ fontSize: 16, color: "#1677ff" }} />
            }
            onClick={(e) => {
              e.stopPropagation();
              setAttachmentTaskId(record.taskRead?.taskId ?? record.taskId);
              setIsAttachmentOpen(true);
            }}
          />
        </Tooltip>
      ),
    },
    actualHours: {
      key: "actualHours",
      title: "Actual Hours",
      dataIndex: ["taskRead", "actualHoursDisplay"],
      width: 120,
      render: (val) => <span>{val != null ? `${val}` : "—"}</span>,
    },

    projectName: {
      key: "projectName",
      title: "Project",
      width: 120,
      render: (_, record) => {
        const name = record.taskRead?.projectName || record.projectName || "—";
        const projectId = record.taskRead?.projectId || record.projectId;
        if (!projectId || name === "—") return <span>{name}</span>;

        const isNavigating = navigatingProjectId === projectId;

        const goToProject = async (e) => {
          e.stopPropagation();
          if (isNavigating) return;
          setNavigatingProjectId(projectId);

          // ── Persist current list state so browser back returns here correctly ──
          sessionStorage.setItem(
            "projectTasksListState",
            JSON.stringify({
              pagination: taskPagination,
              searchText: taskSearchText,
              filterStatusId,
              filterPriorityId,
              filterStartDate: filterStartDate ? filterStartDate.toISOString() : null,
              filterProjectId,
              filterAssigneeId,
            }),
          );

          try {
            const { data } = await instance.get(
              `/ProjectDynamic/get-project-with-tasks/${projectId}`,
            );
            navigate(`/app/projects/projectdetail/${projectId}`, {
              state: { selectedProject: data, projectName: name },
            });
          } catch {
            navigate(`/app/projects/projectdetail/${projectId}`, {
              state: {
                selectedProject: {
                  projectRead: { projectId, projectName: name },
                },
                projectName: name,
              },
            });
          } finally {
            setNavigatingProjectId(null);
          }
        };

        return (
          <a
            onClick={goToProject}
            style={{
              color: "#1677ff",
              cursor: isNavigating ? "wait" : "pointer",
            }}
          >
            {name}{" "}
            {isNavigating && (
              <LoadingOutlined style={{ marginLeft: 4, fontSize: 12 }} />
            )}
          </a>
        );
      },
    },

    startDate: {
      key: "startDate",
      title: "Start Date",
      width: 100,
      render: (_, record) => (
        <span>
          {record.taskRead?.createdAt
            ? dayjs(record.taskRead.createdAt).format("MMMM DD, YYYY")
            : "—"}
        </span>
      ),
    },

    actions: {
      key: "actions",
      title: (
        <span>
          <EllipsisOutlined style={{ marginRight: 6 }} />
        </span>
      ),
      width: 80,
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key: "view",
            icon: <EyeOutlined />,
            label: "View",
            onClick: (e) => {
              e.domEvent.stopPropagation();
              handleViewTask(record);
            },
          },
          {
            key: "edit",
            icon: <EditOutlined />,
            label: "Edit",
            onClick: (e) => {
              e.domEvent.stopPropagation();
              handleEditTask(record);
            },
          },
          {
            key: "attachments",
            icon: <PaperClipOutlined />,
            label: "Attachments",
            onClick: (e) => {
              e.domEvent.stopPropagation();
              setAttachmentTaskId(record.taskRead?.taskId ?? record.taskId);
              setIsAttachmentOpen(true);
            },
          },
        ];
        return (
          <Dropdown
            menu={{ items }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <Button
              type="text"
              icon={<MoreOutlined />}
              onClick={(e) => e.stopPropagation()}
            />
          </Dropdown>
        );
      },
    },
  };

  const dynamicColumnsMap = allDynamicFields.reduce((acc, field) => {
    acc[field.fieldCode] = {
      key: field.fieldCode,
      title: field.fieldName || field.fieldCode,
      render: (_, record) => {
        const entry = (record.fields || []).find(
          (f) => f.taskFieldId === field.taskFieldId,
        );
        return (
          <span>{formatFieldValue(field.fieldCode, entry?.fieldValue)}</span>
        );
      },
    };
    return acc;
  }, {});

  const {
    fetchColumnOrder,
    moveColumn,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
    updateVisibility,
  } = useColumnOrder({
    industryId,
    moduleName: "task",
    fieldNameToColumnKey: TASK_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: TASK_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: allDynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/TaskFieldLayout/visibility",
    moveEndpoint: "/TaskFieldLayout/move",
  });

  const draggableItems = buildDraggableItems(TASK_STATIC_COLUMNS);
  const KEY_ORDER = [
    "sno",
    "projectName",
    "startDate",
    "title",
    "description",
    "assignedTo",
    "priority",
    "status",
    "assignedBy",
    "dueDate",
    "actualHours",
    "attachments",
    "actions",
  ];

  const columns = buildOrderedColumns().sort((a, b) => {
    const ai = KEY_ORDER.indexOf(a.key);
    const bi = KEY_ORDER.indexOf(b.key);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  const filteredTasks = tasks.filter((item) => {
    const t = item.taskRead;
    if (!t) return false;

    if (taskSearchText) {
      const q = taskSearchText.toLowerCase();
      const matchesSearch =
        t.title?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.priorityName?.toLowerCase().includes(q) ||
        t.statusName?.toLowerCase().includes(q) ||
        t.createdByEmployeeName?.toLowerCase().includes(q) ||
        t.projectName?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
    }

    if (filterStatusId && t.statusId !== filterStatusId) return false;
    if (filterPriorityId && t.priorityId !== filterPriorityId) return false;
    if (filterProjectId && Number(t.projectId) !== Number(filterProjectId))
      return false;

    if (filterStartDate) {
      if (!t.createdAt) return false;
      if (!dayjs(t.createdAt).isSame(filterStartDate, "day")) return false;
    }

    if (filterAssigneeId) {
      const hasAssignee = (item.assignments || []).some(
        (a) => a.employeeId === filterAssigneeId,
      );
      if (!hasAssignee) return false;
    }

    return true;
  });

  const paginatedTasks = filteredTasks.slice(
    (taskPagination.current - 1) * taskPagination.pageSize,
    taskPagination.current * taskPagination.pageSize,
  );

  const proj = selectedProject?.projectRead || null;
  return (
    <>
      {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>
        
      </div> */}

      <Main
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "#262626" }}>
              Tasks
            </span>
            {proj && (
              <>
                <span
                  style={{ fontSize: 18, fontWeight: 700, color: "#262626" }}
                >
                  -
                </span>
                <Tag color="blue">{proj.projectName}</Tag>
              </>
            )}
          </div>
        }
        addButtonTitle={"Task"}
        onAddClick={async () => {
          const projId = selectedProject?.projectRead?.projectId;
          if (projId) {
            setSelectedProjectId(projId);
            createForm.setFieldsValue({ projectId: projId });
            fetchProjectMembers(projId);
          } else {
            setProjectMembers([]);
          }
          setCreateFileList([]);
          setIsCreateOpen(true);
        }}
        columns={columns}
        dataSource={paginatedTasks.map((item, idx) => ({
          ...item,
          key: item.taskRead?.taskId ?? idx,
        }))}
        loading={tasksLoading}
        pagination={{
          current: taskPagination.current,
          pageSize: taskPagination.pageSize,
          total: filteredTasks.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) =>
            setTaskPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) =>
            setTaskPagination({ current: 1, pageSize }),
        }}
        rowKey={(record) => record.taskRead?.taskId ?? record.key}
        showSearch
        searchValue={taskSearchText}
        onSearchChange={(val) => {
          setTaskSearchText(val);
          setTaskPagination({ current: 1, pageSize: 10 });
        }}
        extraActions={
          <>
            <Popover
              content={filterPopoverContent}
              title="Filters"
              trigger="click"
              placement="bottomRight"
            >
              <Badge count={activeFilterCount} size="small">
                <Button icon={<FilterOutlined />}>Filter</Button>
              </Badge>
            </Popover>

            <ColumnSettingsPopover
              draggableItems={draggableItems}
              staticColumns={TASK_STATIC_COLUMNS}
              visibleColumns={visibleColumns}
              onVisibilityApiCall={updateVisibility}
              dynamicVisibleColumns={dynamicVisibleColumns}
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
                selectedProject
                  ? fetchTasks(selectedProject.projectRead.projectId)
                  : fetchAllTasksByIndustry()
              }
            />
          </>
        }
      />

      {/* ── Create Modal ── */}
      <Modal
        title="Create Task"
        open={isCreateOpen}
        maskClosable={false}
        onCancel={() => {
          setIsCreateOpen(false);
          createForm.resetFields();
          setCreateFileList([]);
          setShowAllDynamicFields(false);
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setIsCreateOpen(false);
              createForm.resetFields();
              setCreateFileList([]);
              setShowAllDynamicFields(false);
            }}
            style={{ width: 80, height: 36 }}
          >
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={creatingTask}
            className="custom-btn"
            onClick={() => createForm.submit()}
            style={{ width: 80, height: 36 }}
          >
            Submit
          </Button>,
        ]}
        width={800}
        destroyOnClose
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateTask}
          scrollToFirstError
          style={{
            marginTop: 16,
            maxHeight: "68vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 4,
          }}
        >
          {renderTaskFormFields(proj, createFileList, setCreateFileList, null)}
        </Form>
      </Modal>

      {/* ── View Modal ── */}
      <Modal
        title="Task Details"
        open={isViewOpen}
        onCancel={() => {
          setIsViewOpen(false);
          setSelectedTask(null);
          setTaskTimeline([]);
          setTaskTimelineLoading(false);
          setShowViewAdditional(false);
        }}
        width={680}
        styles={{
          body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" },
        }}
        footer={null}
        destroyOnClose
      >
        {taskTimelineLoading || !selectedTask ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              minHeight: 300,
            }}
          >
            <Spin size="medium" />
          </div>
        ) : (
          <Tabs
            defaultActiveKey="details"
            items={[
              {
                key: "details",
                label: "Details",
                children: (
                  <div style={{ minHeight: 320, padding: "8px 0" }}>
                    {[
                      {
                        label: "Task Title",
                        value:
                          (selectedTask.taskRead || selectedTask).title || "—",
                      },
                      {
                        label: "Project",
                        value:
                          (selectedTask.taskRead || selectedTask).projectName ||
                          proj?.projectName ||
                          "—",
                      },
                      {
                        label: "Assigned By",
                        value:
                          (selectedTask.taskRead || selectedTask)
                            .createdByEmployeeName || "—",
                      },
                      {
                        label: "Due Date",
                        value: (selectedTask.taskRead || selectedTask).dueDate
                          ? dayjs(
                              (selectedTask.taskRead || selectedTask).dueDate,
                            ).format("MMMM DD, YYYY")
                          : "—",
                      },
                      {
                        label: "Priority",
                        value:
                          (selectedTask.taskRead || selectedTask)
                            .priorityName || "—",
                      },
                      {
                        label: "Status",
                        value:
                          (selectedTask.taskRead || selectedTask).statusName ||
                          "—",
                      },
                    ].map(({ label, value }) => (
                      <div key={label} style={{ marginBottom: 10 }}>
                        <span style={{ fontWeight: 600 }}>{label} : </span>
                        <span>{value}</span>
                      </div>
                    ))}

                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontWeight: 600, marginBottom: 8 }}>
                        Assigned To :
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 10,
                        }}
                      >
                        {(selectedTask.assignments || []).length > 0 ? (
                          (selectedTask.assignments || []).map((a) => (
                            <div
                              key={a.employeeId}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              <EmployeeAvatar name={a.employeeName} size={32} />
                              <span style={{ fontSize: 13, color: "#262626" }}>
                                {a.employeeName}
                              </span>
                            </div>
                          ))
                        ) : (
                          <span style={{ color: "#bbb", fontSize: 13 }}>
                            No one assigned
                          </span>
                        )}
                      </div>
                    </div>

                    {allDynamicFields.length > 0 && (
                      <>
                        <Divider style={{ margin: "12px 0" }} />
                        <Checkbox
                          checked={showViewAdditional}
                          onChange={(e) =>
                            setShowViewAdditional(e.target.checked)
                          }
                          style={{
                            transform: "scale(0.8)",
                            transformOrigin: "left center",
                          }}
                        >
                          <span
                            style={{
                              fontSize: 15,
                              fontWeight: 500,
                              color: "#595959",
                            }}
                          >
                            Show More
                          </span>
                        </Checkbox>

                        {showViewAdditional && (
                          <div style={{ marginTop: 12 }}>
                            {(() => {
                              const LIMIT = DYNAMIC_FIELDS_VISIBLE_LIMIT;
                              const showingAll = selectedTask._showAllDynamic;
                              const fieldsToShow =
                                allDynamicFields.length > LIMIT && !showingAll
                                  ? allDynamicFields.slice(0, LIMIT)
                                  : allDynamicFields;
                              const remaining = allDynamicFields.length - LIMIT;
                              return (
                                <>
                                  {fieldsToShow.map((fieldDef) => {
                                    const fieldEntry = (
                                      selectedTask.fields || []
                                    ).find(
                                      (f) =>
                                        f.taskFieldId ===
                                          fieldDef.taskFieldId ||
                                        f.fieldCode === fieldDef.fieldCode,
                                    );
                                    return (
                                      <div
                                        key={fieldDef.taskFieldId}
                                        style={{ marginBottom: 10 }}
                                      >
                                        <span
                                          style={{
                                            fontWeight: 600,
                                            fontSize: 13,
                                            color: "#8c8c8c",
                                          }}
                                        >
                                          {fieldDef.fieldName ||
                                            fieldDef.fieldCode}
                                          :{" "}
                                        </span>
                                        <span
                                          style={{
                                            fontSize: 13,
                                            color: "#262626",
                                          }}
                                        >
                                          {formatFieldValue(
                                            fieldDef.fieldCode,
                                            fieldEntry?.fieldValue,
                                          ) || "-"}
                                        </span>
                                      </div>
                                    );
                                  })}
                                  {allDynamicFields.length > LIMIT && (
                                    <div
                                      style={{
                                        textAlign: "center",
                                        marginTop: 8,
                                      }}
                                    >
                                      <Button
                                        type="primary"
                                        size="small"
                                        onClick={() =>
                                          setSelectedTask((prev) => ({
                                            ...prev,
                                            _showAllDynamic:
                                              !prev._showAllDynamic,
                                          }))
                                        }
                                      >
                                        {showingAll
                                          ? "Show Less"
                                          : `Show ${remaining} More Field${remaining > 1 ? "s" : ""}`}
                                      </Button>
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ),
              },
              {
                key: "timeline",
                label: (
                  <Space>
                    <HistoryOutlined />
                    Timeline
                    {taskTimeline.length > 0 && (
                      <Tag color="purple" style={{ marginLeft: 2 }}>
                        {taskTimeline.length}
                      </Tag>
                    )}
                  </Space>
                ),
                children: (
                  <div style={{ minHeight: 320 }}>
                    {taskTimeline.length === 0 ? (
                      <Empty
                        description="No timeline events"
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                      />
                    ) : (
                      <div
                        style={{
                          padding: "8px 0",
                          maxHeight: 480,
                          overflowY: "auto",
                        }}
                      >
                        {Object.entries(
                          taskTimeline.reduce((acc, item) => {
                            const date = item.changedAt
                              ? dayjs(item.changedAt).format("MMM DD, YYYY")
                              : "Unknown Date";
                            if (!acc[date]) acc[date] = [];
                            acc[date].push(item);
                            return acc;
                          }, {}),
                        ).map(([date, events]) => (
                          <div key={date} style={{ marginBottom: 24 }}>
                            <div
                              style={{
                                display: "inline-block",
                                padding: "4px 14px",
                                borderRadius: 20,
                                background: "#F0F0F0",
                                fontSize: 12,
                                fontWeight: 600,
                                color: "#595959",
                                marginBottom: 16,
                              }}
                            >
                              {date}
                            </div>
                            <div style={{ position: "relative" }}>
                              <div
                                style={{
                                  position: "absolute",
                                  left: 88,
                                  top: 16,
                                  bottom: 0,
                                  width: 2,
                                  background: "#F0F0F0",
                                  zIndex: 0,
                                }}
                              />
                              {events.map((event, idx) => {
                                const notes = event.notes?.toLowerCase() || "";
                                const getIcon = () => {
                                  if (notes.includes("created"))
                                    return (
                                      <PlusCircleOutlined
                                        style={{ color: "#52C41A" }}
                                      />
                                    );
                                  if (
                                    notes.includes("updated") ||
                                    notes.includes("changed")
                                  )
                                    return (
                                      <EditOutlined
                                        style={{ color: "#1890FF" }}
                                      />
                                    );
                                  if (
                                    notes.includes("deleted") ||
                                    notes.includes("removed")
                                  )
                                    return (
                                      <DeleteOutlined
                                        style={{ color: "#FF4D4F" }}
                                      />
                                    );
                                  return (
                                    <HistoryOutlined
                                      style={{ color: "#8C8C8C" }}
                                    />
                                  );
                                };
                                const statusName =
                                  taskStatuses.find(
                                    (s) => s.statusId === event.statusId,
                                  )?.statusName || `Status #${event.statusId}`;
                                return (
                                  <div
                                    key={event.taskStatusHistoryId ?? idx}
                                    style={{
                                      position: "relative",
                                      marginBottom: 20,
                                      display: "flex",
                                      alignItems: "flex-start",
                                      gap: 12,
                                    }}
                                  >
                                    <div
                                      style={{
                                        minWidth: 60,
                                        textAlign: "right",
                                        fontSize: 12,
                                        color: "#8C8C8C",
                                        paddingTop: 6,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {dayjs
                                        .utc(event.changedAt)
                                        .tz("Asia/Kolkata")
                                        .format("hh:mm A")}
                                    </div>
                                    <div
                                      style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: "50%",
                                        background: "#fff",
                                        border: "2px solid #E8E8E8",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        flexShrink: 0,
                                        zIndex: 1,
                                      }}
                                    >
                                      {getIcon()}
                                    </div>
                                    <div style={{ flex: 1, paddingTop: 4 }}>
                                      <div
                                        style={{
                                          fontSize: 13,
                                          color: "#262626",
                                          fontWeight: 600,
                                          marginBottom: 4,
                                          lineHeight: 1.5,
                                        }}
                                      >
                                        {event.notes || "—"}
                                      </div>
                                      <div
                                        style={{
                                          fontSize: 12,
                                          color: "#8C8C8C",
                                        }}
                                      >
                                        Status :{" "}
                                        <Tag
                                          color="blue"
                                          style={{
                                            fontSize: 11,
                                            marginLeft: 2,
                                          }}
                                        >
                                          {statusName}
                                        </Tag>
                                        <span style={{ marginLeft: 6 }}>
                                          {dayjs
                                            .utc(event.changedAt)
                                            .tz("Asia/Kolkata")
                                            .format("MMM DD, YYYY")}
                                        </span>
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
        )}
      </Modal>

      {/* ── Edit Modal ── */}
      <Modal
        title="Edit Task"
        open={isEditOpen}
        maskClosable={false}
        onCancel={() => {
          setIsEditOpen(false);
          editForm.resetFields();
          setEditFileList([]);
          setSelectedTask(null);
          setShowAllDynamicFields(false);
          setEditLoading(false);
          if (!selectedProject) setProjectMembers([]);
        }}
        footer={[
          <Button
            key="cancel"
            disabled={editLoading}
            style={{ width: 80, height: 36 }}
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
          </Button>,
          <Button
            key="update"
            type="primary"
            loading={updatingTask}
            disabled={editLoading}
            className="custom-btn"
            onClick={() => editForm.submit()}
            style={{ width: 80, height: 36 }}
          >
            Update
          </Button>,
        ]}
        width={800}
        destroyOnClose
      >
        {editLoading ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              minHeight: 300,
            }}
          >
            <Spin size="medium" />
          </div>
        ) : (
          <Form
            form={editForm}
            layout="vertical"
            onFinish={handleUpdateTask}
            scrollToFirstError
            style={{
              marginTop: 16,
              maxHeight: "68vh",
              overflowY: "auto",
              overflowX: "hidden",
              paddingRight: 4,
            }}
          >
            {renderTaskFormFields(
              proj,
              editFileList,
              setEditFileList,
              selectedTask,
            )}
          </Form>
        )}
      </Modal>

      {/* ── Attachments Modal ── */}
      <AttachmentsModal
        taskId={attachmentTaskId}
        open={isAttachmentOpen}
        onClose={() => {
          setIsAttachmentOpen(false);
          if (
            selectedTask &&
            attachmentTaskId ===
              (selectedTask.taskRead?.taskId ?? selectedTask.taskId)
          ) {
            instance
              .get(`/TaskAttachment/task/${attachmentTaskId}`)
              .then(({ data }) => {
                const list = Array.isArray(data) ? data : data?.data || [];
                setEditAttachmentCount(list.length);
              })
              .catch(() => {});
          }
          setAttachmentTaskId(null);
        }}
      />

      {/* ── Assign Employee Modal ── */}
      <AssignEmployeeModal
        open={isAssignOpen}
        onClose={() => {
          setIsAssignOpen(false);
          setAssignTargetTask(null);
        }}
        taskId={assignTargetTask?.taskRead?.taskId ?? assignTargetTask?.taskId}
        projectMembers={projectMembers}
        existingAssignments={assignTargetTask?.assignments || []}
        onAssigned={() => {
          if (selectedProject)
            fetchTasks(selectedProject.projectRead.projectId);
          else fetchAllTasksByIndustry();
        }}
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

export default ProjectTasks;
