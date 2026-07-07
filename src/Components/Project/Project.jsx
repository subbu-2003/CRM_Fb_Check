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
  DatePicker,
  Checkbox,
  Divider,
  Popconfirm,
  Collapse,
  Button,
  Tabs,
  Timeline as AntTimeline,
  Spin,
  Dropdown,
  Upload,
  Avatar,
  Tooltip,
  Typography,
  Empty,
} from "antd";
import {
  EditOutlined,
  EyeOutlined,
  DeleteOutlined,
  PlusOutlined,
  MinusCircleOutlined,
  CheckSquareOutlined,
  UserAddOutlined,
  HistoryOutlined,
  PlusOutlined as PlusIcon,
  MoreOutlined,
  EllipsisOutlined,
  PlusCircleOutlined,
  DownOutlined,
  LoadingOutlined,
  SearchOutlined,
  DownloadOutlined,
  PaperClipOutlined,
  UploadOutlined,
  FileImageOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FilePptOutlined,
  FileZipOutlined,
  FileTextOutlined,
  FileUnknownOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import Main from "../../layout/Main";
import instance, { BASE_URL } from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import ContactSelect from "../../utils/ContactSelect";
import EmployeeSelect from "../../Components/leads/EmployeeSelect";
import ProjectRoleSelect from "../../Components/Project/ProjectRoleSelect";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { useNavigate } from "react-router-dom";
import { formatDateTime } from "../../utils/dateHelper";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { resetLayout } from "../../utils/resetLayout";
import AddEditContactModal from "../Modal/AddEditContactModal";

import { max30Chars } from "../../utils/validationRules";
import getFileUrl from "../../utils/getFileUrl";
import { toTitleCase } from "../../utils/validationRules";

import RefreshButton from "../button/RefreshButton";

dayjs.extend(utc);
dayjs.extend(timezone);

const { Option } = Select;
const { TextArea } = Input;
const { Panel } = Collapse;

const PRIORITY_OPTIONS = [
  { value: 1, label: "Low" },
  { value: 2, label: "Medium" },
  { value: 3, label: "High" },
  { value: 4, label: "Critical" },
];

const PROJECT_FIELD_NAME_TO_COLUMN_KEY = {
  ProjectName: "projectName",
  StartDate: "startDate",
  EndDate: "endDate",
  // ProjectStatusId: "projectStatusId",
  Status: "projectStatusId", // API sends both "Status" and "ProjectStatusId"
  // IndustryId: "industryId",
  ProjectCode: "projectCode",
  Description: "projectDescription",
  // ── intentionally hidden ──
  ContactId: "__hidden__",
  Budget: "__hidden__",
  ProjectStatusId: "__hidden__",
  //   Status: "__hidden__",
};
const PROJECT_STATIC_MIDDLE_KEYS = [
  "projectName",
  "projectCode",
  "startDate",
  "endDate",
  "projectStatusId",
  "members",
  "budget",
  "projectDescription",
];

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

const getFileTypeConfig = (displayName = "", fileType = "") => {
  const ext = displayName.toLowerCase().includes(".")
    ? displayName.toLowerCase().split(".").pop()
    : fileType.toLowerCase().replace(".", "");
  return FILE_TYPE_CONFIG[ext] || DEFAULT_FILE_TYPE;
};

const FileTypeTile = ({
  displayName,
  fileType = "",
  onDownload,
  height = 100,
}) => {
  const { Icon, bg, color } = getFileTypeConfig(displayName, fileType);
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

const STATIC_COLUMNS = [
  { key: "sno", label: "S.No", alwaysVisible: true },
  { key: "projectName", label: "Project Name", alwaysVisible: false },
  { key: "projectCode", label: "Project Code", alwaysVisible: false },
  { key: "startDate", label: "Start Date", alwaysVisible: false },
  { key: "endDate", label: "End Date", alwaysVisible: false },
  { key: "projectStatusId", label: "Status", alwaysVisible: false },
  { key: "budget", label: "Budget", alwaysVisible: false },
  { key: "members", label: "Members", alwaysVisible: false },
  { key: "industryId", label: "Industry", alwaysVisible: false },
  { key: "projectDescription", label: "Description", alwaysVisible: false },
  { key: "actions", label: "Actions", alwaysVisible: true },
];

const { Text } = Typography;

const ProjectAttachmentsModal = ({
  projectId,
  open,
  onClose,
  addFileList,
  setAddFileList,
  editFileList,
  setEditFileList,
}) => {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [failedImages, setFailedImages] = useState(new Set());
  // const [blobUrls, setBlobUrls] = useState({});
  const [deletingId, setDeletingId] = useState(null);
  const [editingAttachment, setEditingAttachment] = useState(null); // holds the att being replaced

  const employeeId = localStorage.getItem("employeeId") || "";
  const employeeName =
    localStorage.getItem("employeeName") || String(employeeId);

  //   const getFullUrl = (path = "") => {
  //   if (!path) return "";
  //   if (path.startsWith("http")) return path;
  //   const cleanPath = path.startsWith("/") ? path : `/${path}`;
  //   const staticBase = BASE_URL.replace(/\/api\/?$/, "");
  //   return `${staticBase}${cleanPath}`;
  // };

  const closePreview = () => setPreviewImage(null);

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
  //   } catch (err) {
  //     setFailedImages((prev) => new Set([...prev, key]));
  //   }
  // };

  const fetchAttachments = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const { data } = await instance.get(
        `/ProjectAttachment/project/${projectId}`,
      );
      const list = Array.isArray(data) ? data : data?.data || [];
      setAttachments(list);
      setFailedImages(new Set());
      // setBlobUrls({});
      // list.forEach((att, idx) => {
      //   const path = att.fileUrl || att.filePath;
      //   if (path) fetchImageAsBlob(path, idx);
      // });
    } catch {
      setAttachments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && projectId) {
      fetchAttachments();
    } else {
      setAttachments([]);
      setFailedImages(new Set());
      // setBlobUrls((prev) => {
      //   Object.values(prev).forEach((u) => URL.revokeObjectURL(u));
      //   return {};
      // });
    }
  }, [open, projectId]);

  const handleUpload = async ({ file }) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("projectId", projectId);
      formData.append("uploadedBy", employeeName);
      formData.append("files", file);
      await instance.post("/ProjectAttachment/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      showSuccessToast("Attachment uploaded!");
      fetchAttachments();
    } catch {
      showErrorToast("Failed to upload attachment");
    } finally {
      setUploading(false);
    }
    return false;
  };

  // ── EDIT: replace attachment via PUT ─────────────────────────────────────────
  const handleEditUpload = async ({ file }, att) => {
    const attId = att.fileId ?? att.attachmentId ?? att.projectAttachmentId;
    try {
      const formData = new FormData();
      formData.append("updatedBy", employeeName); // ✅ was "uploadedBy"
      formData.append("file", file); // ✅ was "files", no projectId needed
      await instance.put(`/ProjectAttachment/${attId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      showSuccessToast("Attachment updated!");
      setEditingAttachment(null);
      fetchAttachments();
    } catch (err) {
      console.log("PUT error:", err.response?.data);
      showErrorToast("Failed to update attachment");
    }
    return false;
  };

  const handleDownload = async (att) => {
    const url = getFileUrl(att.fileUrl || att.filePath);
    const fileName = getDisplayName(att);
    try {
      const response = await fetch(url); // no auth headers — Azure blob is public
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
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
      showErrorToast("Failed to download attachment");
    }
  };

  // ── DELETE attachment ─────────────────────────────────────────────────────────
  const handleDelete = async (att) => {
    const attId = att.fileId ?? att.attachmentId ?? att.projectAttachmentId;
    setDeletingId(attId);
    try {
      await instance.delete(`/ProjectAttachment/${attId}`);
      showSuccessToast("Attachment deleted!");
      fetchAttachments();
    } catch {
      showErrorToast("Failed to delete attachment");
    } finally {
      setDeletingId(null);
    }
  };

  const getDisplayName = (att) =>
    att.originalFileName ||
    att.fileName ||
    att.originalName ||
    att.name ||
    att.fileUrl?.split("/").pop() ||
    att.filePath?.split("/").pop() ||
    "File";

  const isImage = (att) => {
    const name = getDisplayName(att).toLowerCase();
    const mime = (
      att.contentType ||
      att.mimeType ||
      att.fileType ||
      ""
    ).toLowerCase();
    const filePath = (att.fileUrl || att.filePath || "").toLowerCase();
    const knownNonImage =
      /\.(pdf|doc|docx|xls|xlsx|txt|csv|zip|rar|mp4|mp3|ppt|pptx)$/i;
    if (knownNonImage.test(name) || knownNonImage.test(filePath)) return false;
    if (mime.startsWith("image/")) return true;
    if (/\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(name)) return true;
    if (/\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(filePath)) return true;
    return true;
  };

  const getFileIcon = (att) => {
    const n = getDisplayName(att).toLowerCase();
    if (n.endsWith(".pdf")) return "📄";
    if (n.endsWith(".doc") || n.endsWith(".docx")) return "📝";
    if (n.endsWith(".xls") || n.endsWith(".xlsx")) return "📊";
    if (n.endsWith(".txt")) return "📃";
    return "📎";
  };

  return (
    <>
      <Modal
        title={
          <Space>
            <PaperClipOutlined />
            Project Attachments
            {attachments.length > 0 && (
              <Tag color="blue">{attachments.length}</Tag>
            )}
          </Space>
        }
        open={open}
        onCancel={onClose}
        footer={null}
        width={640}
        styles={{
          body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" },
        }}
        destroyOnClose
      >
        <Upload
          customRequest={handleUpload}
          showUploadList={false}
          multiple={false}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        >
          <AntdButton
            icon={<UploadOutlined />}
            loading={uploading}
            type="dashed"
            style={{ width: "100%", marginBottom: 16 }}
          >
            {uploading ? "Uploading..." : "Upload Attachment"}
          </AntdButton>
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
              // const url = getFullUrl(att.fileUrl || att.filePath);
              const url = getFileUrl(att.fileUrl || att.filePath);

              const img = isImage(att);
              const displayName = getDisplayName(att);
              const hasFailed = failedImages.has(idx);
              const attId =
                att.fileId ?? att.attachmentId ?? att.projectAttachmentId;
              const isDeleting = deletingId === attId;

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
                      className={`att-hover-wrap-${idx}`}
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
                          // src={getFullUrl(att.fileUrl || att.filePath)}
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

                      {/* ── Hover overlay with 3 action icons ── */}
                      {!hasFailed && (
                        <div
                          className={`att-overlay-${idx}`}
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
                              // onClick={() => setPreviewImage(getFullUrl(att.fileUrl || att.filePath))}
                              onClick={() =>
                                setPreviewImage(
                                  getFileUrl(att.fileUrl || att.filePath),
                                )
                              }
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: "50%",
                                background: "rgba(255,255,255,0.2)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                transition: "background 0.15s",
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

                          {/* Edit / Replace */}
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
                                  transition: "background 0.15s",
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
                                  transition: "background 0.15s",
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

                          {/* Download */}
                        </div>
                      )}
                    </div>
                  ) : (
                    // Non-image file: show FileTypeTile + edit/delete below
                    // Non-image file: show FileTypeTile + edit/delete below
                    <div style={{ position: "relative", height: 100 }}>
                      <FileTypeTile
                        displayName={
                          displayName.includes(".")
                            ? displayName
                            : `${displayName}.${(att.fileType || att.contentType || att.mimeType || "").toLowerCase().replace(".", "")}`
                        }
                        fileType={
                          att.contentType || att.mimeType || att.fileType || ""
                        }
                        onDownload={() => handleDownload(att)}
                        height={100}
                      />

                      {/* Edit/Delete for non-image files — always visible at bottom-right */}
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
                            <AntdButton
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
                            <AntdButton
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
                          onClick={() => handleDownload(att)}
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
                        ? dayjs(att.uploadedDate).format("MMM DD")
                        : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Image Preview Modal */}
      <Modal
        open={!!previewImage}
        footer={null}
        onCancel={closePreview}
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
    </>
  );
};

const ProjectPage = () => {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [projectStatuses, setProjectStatuses] = useState([]);
  const [formFields, setFormFields] = useState({
    basicFields: [],
    dynamicFields: [],
  });
  const [loading, setLoading] = useState(false);
  const [navigatingId, setNavigatingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();
  const searchInputRef = useRef(null);
  const [hoveredRow, setHoveredRow] = useState(null);
  const industryId = Number(localStorage.getItem("industryId"));
  const roleName = localStorage.getItem("roleName");
  const [timelineData, setTimelineData] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);
  const [membersModalProject, setMembersModalProject] = useState(null);
  const [addingMember, setAddingMember] = useState(false);
  const [addMemberSubmitting, setAddMemberSubmitting] = useState(false);
  const [addMemberFormInstance] = Form.useForm();
  const [showViewAdditional, setShowViewAdditional] = useState(false);
  const [statusLoadingId, setStatusLoadingId] = useState(null);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [viewingProject, setViewingProject] = useState(null);
  const [taskPriorities, setTaskPriorities] = useState([]);
  const [taskStatuses, setTaskStatuses] = useState([]);
  const [attachmentProjectId, setAttachmentProjectId] = useState(null);
  const [isAttachmentOpen, setIsAttachmentOpen] = useState(false);
  const [addFileList, setAddFileList] = useState([]);
  const [editFileList, setEditFileList] = useState([]);
  const [existingProjectNames, setExistingProjectNames] = useState([]);
  const [editAttachmentCount, setEditAttachmentCount] = useState(0);

  const [addContactModalOpen, setAddContactModalOpen] = useState(false);

  const DYNAMIC_FIELDS_VISIBLE_LIMIT = 15;
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);

  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}),
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    pageSizeOptions: ["5", "10", "20", "50"],
  });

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

  const industryType = localStorage.getItem("industryType");

  const contactLabel =
    industryType?.toLowerCase() === "goods" ? "Customer" : "Client";

  // ─── Fetch ───────────────────────────────────────────────────────────────────
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(
        `/ProjectFieldForm/industry/${industryId}`,
      );
      setFormFields(response.data);
    } catch (error) {
      // showErrorToast(error.message || "Failed to fetch form fields");
    }
  };

  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "project",
      onSuccess: async () => {
        setVisibleColumns(
          STATIC_COLUMNS.reduce(
            (acc, col) => ({ ...acc, [col.key]: true }),
            {},
          ),
        );
        setDynamicVisibleColumns(
          (formFields.dynamicFields || []).reduce(
            (acc, f) => ({ ...acc, [f.fieldCode]: true }),
            {},
          ),
        );
        await fetchColumnOrder();
        showSuccessToast("Layout reset to default");
      },
      onError: () => showErrorToast("Failed to reset layout"),
    });
  };

  // ── Add this fetch alongside fetchProjects ──
  const fetchAllProjectNames = async () => {
    try {
      const res = await instance.get(`/project/industry/${industryId}`);
      const names = (res.data?.data || res.data || []).map((p) =>
        p.projectName?.toLowerCase().trim(),
      );
      setExistingProjectNames(names);
    } catch {
      // silently fail — backend will still catch duplicates on submit
    }
  };

  const fetchProjects = async (page = 1, pageSize = 10, keyword = "") => {
    try {
      setLoading(true);

      const isAdmin = roleName === "Admin";
      const employeeId = localStorage.getItem("employeeId");

      let data;

      if (isAdmin) {
        const response = await instance.get(`/ProjectDynamic/paged`, {
          params: {
            industryId,
            PageNumber: page,
            PageSize: pageSize,
            Search: keyword.trim() || undefined,
          },
        });
        data = response.data;
      } else {
        const response = await instance.get(`/ProjectDynamic/by-employee`, {
          params: {
            employeeId,
            industryId,
            PageNumber: page,
            PageSize: pageSize,
            Search: keyword.trim() || undefined,
          },
        });
        data = response.data;
      }

      const transformedProjects = data.data.map((proj) => {
        const rawFields = proj.fields;
        const normalizedFields =
          rawFields &&
          typeof rawFields === "object" &&
          !Array.isArray(rawFields)
            ? Object.entries(rawFields).map(([fieldCode, fieldValue]) => ({
                fieldCode,
                fieldValue,
                projectFieldId:
                  formFields.dynamicFields.find(
                    (f) => f.fieldCode === fieldCode,
                  )?.projectFieldId ?? null,
              }))
            : Array.isArray(rawFields)
              ? rawFields
              : [];

        return {
          projectId: proj.projectRead.projectId,
          industryId: proj.projectRead.industryId,
          contactId: proj.projectRead.contactId,
          employeeId: proj.projectRead.employeeId,
          projectName: proj.projectRead.projectName,
          projectCode: proj.projectRead.projectCode,
          budget: proj.projectRead.budget,
          description: proj.projectRead.description ?? "",
          startDate: proj.projectRead.startDate,
          endDate: proj.projectRead.endDate,
          // budget: proj.projectRead.budget,
          projectStatusId: proj.projectRead.projectStatusId,
          projectStatusName: proj.projectRead.projectStatusName,
          isActive: proj.projectRead.isActive,
          createdDate: proj.projectRead.createdAt,
          createdBy: proj.projectRead.createdBy,
          modifiedDate: proj.projectRead.modifiedAt,
          modifiedBy: proj.projectRead.modifiedBy,
          members: Array.isArray(proj.projectMembers)
            ? proj.projectMembers
            : [],
          tasks: Array.isArray(proj.projectRead.tasks)
            ? proj.projectRead.tasks
            : [],
          fields: normalizedFields,
          projectRead: proj.projectRead,
          projectMembers: Array.isArray(proj.projectMembers)
            ? proj.projectMembers
            : [],
        };
      });

      setProjects(transformedProjects);
      setPagination((prev) => ({
        ...prev,
        current: data.pageNumber,
        pageSize: data.pageSize,
        total: data.totalCount,
      }));
    } catch {
      // showErrorToast("Failed to fetch projects");
    } finally {
      setLoading(false);
    }
  };

  const fetchIndustries = async () => {
    try {
      const response = await instance.get("/Industry");
      setIndustries(response.data);
    } catch (error) {
      // showErrorToast(error.message || "Failed to fetch industries");
    }
  };

  const fetchProjectStatuses = async () => {
    try {
      const { data } = await instance.get(
        `/ProjectStatus/industry/${industryId}`,
      );
      setProjectStatuses(data);
    } catch {
      // showErrorToast("Failed to fetch project statuses");
    }
  };

  useEffect(() => {
    fetchFormFields();
    fetchProjects();
    fetchAllProjectNames();
    fetchIndustries();
    fetchProjectStatuses();
    fetchTaskPriorities();
    fetchTaskStatuses();
    fetchColumnOrder();
  }, []);

  const fetchTaskPriorities = async () => {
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
        { statusId: 1, statusName: "Open" },
        { statusId: 2, statusName: "In Progress" },
        { statusId: 3, statusName: "Completed" },
      ]);
    }
  };

  // ─── Navigate to Tasks ────────────────────────────────────────────────────────
  const handleProjectDetailClick = async (record) => {
    setNavigatingId(record.projectId);
    try {
      const { data } = await instance.get(
        `/ProjectDynamic/get-project-with-tasks/${record.projectId}`,
      );

      navigate(`/app/projects/projectdetail/${record.projectId}`, {
        state: { selectedProject: data, projectName: record.projectName },
      });
    } catch {
      navigate(`/app/projects/projectdetail/${record.projectId}`, {
        state: { selectedProject: record, projectName: record.projectName },
      });
    } finally {
      setNavigatingId(null);
    }
  };

  // ─── Helpers ─────────────────────────────────────────────────────────────────
  const getIndustryName = (id) => {
    const industry = industries.find((i) => i.industryId === id);
    return industry ? industry.industryName : "-";
  };

  const formatFieldValue = (fieldCode, value) => {
    if (!value) return "-";
    const field = formFields.dynamicFields.find(
      (f) => f.fieldCode === fieldCode,
    );
    if (field?.dataTypeId === 12) return dayjs(value).format("YYYY-MM-DD");
    if (field?.dataTypeId === 11 && field.options) {
      const option = field.options.find((opt) => opt.value === value);
      return option ? option.label : value;
    }
    return value;
  };

  const getStatusColor = (status) => {
    const map = {
      Pending: "gold",
      "In Progress": "blue",
      Completed: "green",
      "On Hold": "orange",
      Cancelled: "red",
      Planning: "purple",
      Active: "cyan",
    };
    return map[status] || "default";
  };

  const getPriorityLabel = (priorityId) =>
    PRIORITY_OPTIONS.find((p) => p.value === priorityId)?.label || "—";

  const getPriorityColor = (priorityId) => {
    const map = { 1: "default", 2: "blue", 3: "orange", 4: "red" };
    return map[priorityId] || "default";
  };

  // ─── Helper to get task status name ──────────────────────────────────────────
  const getTaskStatusName = (statusId) => {
    const found = taskStatuses.find((s) => s.statusId === statusId);
    return found ? found.statusName : null;
  };

  const getTaskStatusColor = (statusId) => {
    const name = getTaskStatusName(statusId)?.toLowerCase() || "";
    if (name.includes("open")) return "default";
    if (name.includes("progress")) return "blue";
    if (name.includes("completed")) return "green";
    if (name.includes("cancelled")) return "red";
    return "default";
  };

  const allDynamicFields = formFields.dynamicFields || [];
  const BASIC_FIELD_COUNT = 4;
  const dynamicVisibleInCollapsed = Math.max(
    0,
    DYNAMIC_FIELDS_VISIBLE_LIMIT - BASIC_FIELD_COUNT,
  );
  const dynamicFieldsDefault = allDynamicFields.slice(
    0,
    dynamicVisibleInCollapsed,
  );
  const dynamicFieldsExtra = allDynamicFields.slice(dynamicVisibleInCollapsed);
  const hasMoreFields = allDynamicFields.length > dynamicVisibleInCollapsed;

  // ─── Render Dynamic Field Input ───────────────────────────────────────────────
  const renderDynamicField = (field) => {
    const inputType = DATA_TYPE_MAP[field.dataTypeId] || "text";
    const displayLabel = field.fieldName || field.fieldCode;
    if (["text", "email", "tel", "url"].includes(inputType))
      return <Input type={inputType} placeholder={`Enter ${displayLabel}`} />;
    if (inputType === "number")
      return <Input type="number" placeholder={`Enter ${displayLabel}`} />;
    if (inputType === "textarea")
      return <TextArea rows={3} placeholder={`Enter ${displayLabel}`} />;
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
            <Option key={opt.projectFieldOptionId} value={opt.optionValue}>
              {opt.optionLabel}
            </Option>
          ))}
        </Select>
      );
    return <Input placeholder={`Enter ${displayLabel}`} />;
  };

  // ─── Actions ──────────────────────────────────────────────────────────────────
  const handleAdd = () => {
    form.resetFields();
    setEditingProject(null);
    setShowAllDynamicFields(false);
    setAddModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingProject(record);
    setShowAllDynamicFields(false);
    setEditAttachmentCount(0);
    // ✅ Fetch attachment count for this project
    instance
      .get(`/ProjectAttachment/project/${record.projectId}`)
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data?.data || [];
        setEditAttachmentCount(list.length);
      })
      .catch(() => setEditAttachmentCount(0));
    const formValues = {
      contactId: record.contactId || null,
      ProjectName: record.projectName,
      ProjectCode: record.projectCode,
      Budget: record.budget ?? record.projectRead?.budget ?? null,
      Description: record.description || "",
      StartDate: record.startDate ? dayjs(record.startDate) : null,
      EndDate: record.endDate ? dayjs(record.endDate) : null,
      Status: record.projectStatusId,
      members: (record.members || []).map((m) => ({
        employeeId: m.employeeId || null,
        projectRoleId: m.roleName
          ? { value: m.projectRoleId, label: m.roleName }
          : m.projectRoleId,
      })),
    };
    if (Array.isArray(record.fields)) {
      record.fields.forEach(({ projectFieldId, fieldValue }) => {
        const fieldDef = formFields.dynamicFields.find(
          (f) => f.projectFieldId === projectFieldId,
        );
        if (fieldDef) {
          formValues[fieldDef.fieldCode] =
            fieldDef.dataTypeId === 12 && fieldValue
              ? dayjs(fieldValue)
              : fieldValue;
        }
      });
    }
    form.setFieldsValue(formValues);
    setEditModalOpen(true);
  };

  // ─── Timeline ────────────────────────────────────────────────────────────────
  const fetchTimeline = async (projectId) => {
    try {
      setTimelineLoading(true);
      const { data } = await instance.get(
        `/project-timeline/project/${projectId}`,
      );
      setTimelineData(Array.isArray(data) ? data : data?.data || []);
    } catch {
      setTimelineData([]);
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleView = async (record) => {
    setViewModalOpen(true); // ✅ open modal instantly
    setViewLoading(true);
    setViewingProject(null);
    setTimelineData([]);

    try {
      const [projectRes] = await Promise.all([
        instance.get(
          `/ProjectDynamic/get-project-with-tasks/${record.projectId}`,
        ),
        instance
          .get(`/project-timeline/project/${record.projectId}`)
          .then((r) =>
            setTimelineData(
              Array.isArray(r.data) ? r.data : r.data?.data || [],
            ),
          )
          .catch(() => setTimelineData([])),
      ]);

      const data = projectRes.data;
      const tasks = data.projectRead?.tasks || data.tasks || record.tasks || [];

      const rawFields =
        data.fields || data.projectRead?.fields || record.fields || [];
      const normalizedFields =
        rawFields && typeof rawFields === "object" && !Array.isArray(rawFields)
          ? Object.entries(rawFields).map(([fieldCode, fieldValue]) => ({
              fieldCode,
              fieldValue,
              projectFieldId:
                formFields.dynamicFields.find((f) => f.fieldCode === fieldCode)
                  ?.projectFieldId ?? null,
            }))
          : Array.isArray(rawFields)
            ? rawFields
            : [];

      setViewingProject({
        ...record,
        projectName: data.projectRead?.projectName || record.projectName,
        projectCode: data.projectRead?.projectCode || record.projectCode,
        description: data.projectRead?.description || record.description || "—",
        startDate: data.projectRead?.startDate || record.startDate,
        endDate: data.projectRead?.endDate || record.endDate,
        projectStatusId:
          data.projectRead?.projectStatusId || record.projectStatusId,
        projectStatusName:
          data.projectRead?.projectStatusName || record.projectStatusName,
        industryId: data.projectRead?.industryId || record.industryId,
        isActive: data.projectRead?.isActive ?? record.isActive,
        createdDate: data.projectRead?.createdAt || record.createdDate,
        members: data.projectMembers || record.members || [],
        tasks,
        fields: normalizedFields,
      });
    } catch {
      setViewingProject(record); // fallback to basic data
    } finally {
      setViewLoading(false);
    }
  };

  const handleStatusChange = async (record, newStatusId) => {
    try {
      setStatusLoadingId(record.projectId);

      // Get logged in user id
      const userId = localStorage.getItem("employeeId"); // adjust key if needed

      if (!userId) {
        showErrorToast("User ID not found");
        return;
      }

      // Optimistic UI update
      setProjects((prev) =>
        prev.map((p) =>
          p.projectId === record.projectId
            ? { ...p, projectStatusId: newStatusId }
            : p,
        ),
      );

      const payload = {
        projectStatusId: newStatusId,
        modifiedBy: userId,
      };

      console.log("Payload:", payload);

      await instance.put(`/ProjectDynamic/${record.projectId}/status`, payload);

      showSuccessToast("Project status updated");

      fetchProjects(pagination.current, pagination.pageSize, searchText);
    } catch (error) {
      console.error("Status update error:", error.response?.data || error);

      showErrorToast(
        error.response?.data?.message || "Failed to update project status",
      );

      fetchProjects(pagination.current, pagination.pageSize, searchText);
    } finally {
      setStatusLoadingId(null);
    }
  };

  // ─── On Finish ────────────────────────────────────────────────────────────────
  const onFinish = async (values) => {
    try {
      setSubmitting(true);
      const createdBy = Number(localStorage.getItem("employeeId"));
      const employeeId = Number(localStorage.getItem("employeeId"));

      const membersArray = (values.members || []).map((m) => ({
        employeeId: Number(m.employeeId?.value ?? m.employeeId),
        projectRoleId: Number(m.projectRoleId?.value ?? m.projectRoleId),
        industryId,
      }));

      const getPendingStatusId = async (industryId) => {
        try {
          const res = await instance.get(
            `/ProjectStatus/industry/${industryId}`,
          );

          const pending = res.data.find(
            (s) =>
              s.statusCode === "PENDING" ||
              s.projectStatusName?.toLowerCase() === "pending",
          );

          return pending?.projectStatusId || null;
        } catch (err) {
          console.error("Error fetching project status", err);
          return null;
        }
      };

      // 🔹 fetch before payload
      const pendingStatusId = await getPendingStatusId(industryId);

      const payload = {
        industryId,
        createdBy,
        contactId: values.contactId ? Number(values.contactId) : null,
        projectName: values.ProjectName,
        projectCode:
          values.ProjectCode ||
          (editingProject ? editingProject.projectCode : ""),
        startDate: values.StartDate
          ? values.StartDate.format("YYYY-MM-DD")
          : null,
        endDate: values.EndDate ? values.EndDate.format("YYYY-MM-DD") : null,
        budget: values.Budget ? Number(values.Budget) : null,
        description: values.Description || "",
        projectStatusId: pendingStatusId, // ✅ dynamic pending id
        members: membersArray,
        tasks: [],
        fields: allDynamicFields
          .filter((f) => {
            const v = values[f.fieldCode];
            return v !== null && v !== undefined && v !== "";
          })
          .map((f) => {
            let fieldValue = values[f.fieldCode];
            if (f.dataTypeId === 12 && fieldValue)
              fieldValue = dayjs(fieldValue).format("YYYY-MM-DD");

            const projectFieldId = f.projectFieldId ?? null;
            if (projectFieldId == null) return null;

            return { projectFieldId, fieldValue: String(fieldValue) };
          })
          .filter(Boolean),
      };

      let projectId = editingProject?.projectId;

      if (editingProject) {
        await instance.put(`/ProjectDynamic/${projectId}`, payload);
        showSuccessToast("Project updated successfully");
        setEditModalOpen(false);

        // ✅ Upload attachments after project updated
        if (editFileList.length > 0 && projectId) {
          for (const file of editFileList) {
            try {
              const formData = new FormData();
              formData.append("projectId", projectId);
              formData.append(
                "uploadedBy",
                localStorage.getItem("employeeName") || String(employeeId),
              );
              formData.append("file", file);
              await instance.post("/ProjectAttachment/upload", formData, {
                headers: { "Content-Type": "multipart/form-data" },
              });
            } catch {
              showErrorToast(`Failed to upload: ${file.name}`);
            }
          }
          setEditFileList([]);
        }
      } else {
        console.log("FINAL PAYLOAD", payload); // 👈 debug
        const res = await instance.post("/ProjectDynamic", payload);
        console.log("Create response:", res.data); // ← add this first
        projectId = res.data?.projectId ?? res.data?.data?.projectId;
        console.log("Got projectId:", projectId); // ← add this
        showSuccessToast("Project added successfully");
        setAddModalOpen(false);

        // ✅ Upload attachments after project created
        if (addFileList.length > 0 && projectId) {
          for (const file of addFileList) {
            try {
              const formData = new FormData();
              formData.append("projectId", projectId);
              formData.append(
                "uploadedBy",
                localStorage.getItem("employeeName") || String(employeeId),
              );
              formData.append("files", file);
              console.log(
                "Uploading file:",
                file.name,
                "to projectId:",
                projectId,
              );
              await instance.post("/ProjectAttachment/upload", formData, {
                headers: { "Content-Type": "multipart/form-data" },
              });
            } catch {
              showErrorToast(`Failed to upload: ${file.name}`);
            }
          }
          setAddFileList([]);
        }
      }

      // ✅ Create each task separately using /TaskDynamic/Create
      // ✅ Create each task + its assignments separately
      if (!editingProject && projectId && (values.tasks || []).length > 0) {
        for (const t of values.tasks) {
          try {
            // Step 1: Create the task (no assignments here)
            const taskRes = await instance.post("/TaskDynamic/Create", {
              projectId,
              industryId,
              createdByEmployeeId: employeeId,
              priorityId: t.priorityId ? Number(t.priorityId) : 0,
              statusId: t.statusId ? Number(t.statusId) : 1,
              title: t.title,
              description: t.description || "",
              dueDate: t.dueDate
                ? t.dueDate.toISOString()
                : new Date().toISOString(),
              createdBy,
              fields: [],
            });

            // Step 2: Get the created taskId from response
            const taskId = taskRes.data?.taskId ?? taskRes.data?.data?.taskId;

            // Step 3: Create assignments separately via /api/task-assignment
            if (taskId && (t.assignments || []).length > 0) {
              for (const a of t.assignments) {
                const empId = a.employeeId?.value ?? a.employeeId;
                if (!empId) continue;
                try {
                  await instance.post("/task-assignment", {
                    taskId,
                    employeeId: Number(empId),
                    createdBy: employeeId,
                  });
                } catch {
                  showErrorToast(
                    `Failed to assign employee to task: ${t.title}`,
                  );
                }
              }
            }
          } catch {
            showErrorToast(`Failed to create task: ${t.title}`);
          }
        }
      }

      setEditingProject(null);
      setShowAllDynamicFields(false);
      form.resetFields();
      fetchProjects();
      fetchAllProjectNames(); // ✅ keep names in sync
    } catch (error) {
      const errorMessage = error.response?.data?.error;

      if (
        errorMessage &&
        errorMessage.toLowerCase().includes("project name already exists")
      ) {
        form.setFields([
          {
            name: "ProjectName",
            errors: ["Project name already exists"],
          },
        ]);
      } else {
        showErrorToast(
          errorMessage ||
            (error.response?.data?.errors
              ? Object.values(error.response.data.errors).flat().join(", ")
              : error.response?.data?.title) ||
            error.response?.data?.message ||
            error.message ||
            "Failed to save project",
        );
      }
    } finally {
      setSubmitting(false);
    }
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
          onPressEnter={() => confirm()}
          style={{ marginBottom: 8, display: "block" }}
        />
        <Space>
          <AntdButton
            type="primary"
            icon={<SearchOutlined />}
            size="small"
            onClick={() => confirm()}
            style={{ width: 90 }}
          >
            Search
          </AntdButton>
          <AntdButton
            size="small"
            onClick={() => {
              clearFilters?.();
              confirm();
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
    onFilter: (value, record) =>
      record[dataIndex]?.toString().toLowerCase().includes(value.toLowerCase()),
  });

  // ─── Columns Map ──────────────────────────────────────────────────────────────
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      width: 70,
      fixed: "left",
      render: (_, __, index) =>
        (pagination.current - 1) * pagination.pageSize + index + 1,
    },

    projectName: {
      key: "projectName",
      title: "Project Name",
      dataIndex: "projectName",
      ...getColumnSearchProps("projectName"),
      render: (text, record) => {
        const isHovered = hoveredRow === record.projectId;
        const isNavigating = navigatingId === record.projectId; // ← already exists
        return (
          <div
            onMouseEnter={() => setHoveredRow(record.projectId)}
            onMouseLeave={() => setHoveredRow(null)}
            onClick={() => !isNavigating && handleProjectDetailClick(record)}
            style={{
              padding: "6px 8px",
              borderRadius: "6px",
              background: isHovered ? "#F0F5FF" : "transparent",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              transition: "all 0.2s",
              minWidth: 180,
              cursor: isNavigating ? "wait" : "pointer",
            }}
          >
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontWeight: 500,
                  color: "#1890FF",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {text}
                {isNavigating && (
                  <LoadingOutlined
                    style={{ fontSize: 13, color: "#1890FF" }}
                    spin
                  />
                )}
              </div>
              <div style={{ fontSize: 12, color: "#8C8C8C" }}>
                {record.projectCode || "No code"}
              </div>
            </div>
            {isHovered && !isNavigating && (
              <Button
                type="primary"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleProjectDetailClick(record);
                }}
                style={{ marginLeft: 8, whiteSpace: "nowrap" }}
              >
                Details
              </Button>
            )}
            {isNavigating && (
              <Button
                type="primary"
                size="small"
                loading
                disabled
                style={{ marginLeft: 8, whiteSpace: "nowrap" }}
              >
                Loading...
              </Button>
            )}
          </div>
        );
      },
    },

    startDate: {
      key: "startDate",
      title: "Start Date",
      dataIndex: "startDate",
      render: (date) => formatDateTime(date, "MMM DD, YYYY"),
    },
    endDate: {
      key: "endDate",
      title: "End Date",
      dataIndex: "endDate",
      render: (date) => formatDateTime(date, "MMM DD, YYYY"),
    },

    projectStatusId: {
      key: "projectStatusId",
      title: "Status",
      dataIndex: "projectStatusId",
      render: (statusId, record) => {
        const PALETTE = [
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

        const getTheme = (label = "") => {
          if (!label) return { bg: "#F5F5F5", color: "#595959" };

          const lower = label.toLowerCase();
          if (lower.includes("completed"))
            return { bg: "#F6FFED", color: "#389E0D" }; // green
          if (lower.includes("cancelled") || lower.includes("canceled"))
            return { bg: "#FFF1F0", color: "#CF1322" }; // red
          if (lower.includes("in progress"))
            return { bg: "#E6F4FF", color: "#1677FF" }; // blue
          if (lower.includes("on hold"))
            return { bg: "#FFFBE6", color: "#D48806" }; // yellow
          if (lower.includes("not started"))
            return { bg: "#F5F5F5", color: "#595959" }; // grey

          let hash = 0;
          for (let i = 0; i < label.length; i++) {
            hash = label.charCodeAt(i) + ((hash << 5) - hash);
          }
          return PALETTE[Math.abs(hash) % PALETTE.length];
        };

        const currentLabel =
          record.projectStatusName ||
          projectStatuses.find((s) => s.projectStatusId === statusId)
            ?.projectStatusName ||
          "";

        const theme = getTheme(currentLabel);
        const cls = `status-select-${record.projectId}`;

        // Read-only pill for non-admins
        if (roleName !== "Admin") {
          return (
            <>
              <style>{`
            .${cls}-tag {
              background-color: ${theme.bg};
              color: ${theme.color};
              border: none;
              border-radius: 20px;
              font-weight: 600;
              font-size: 12px;
              padding: 2px 12px;
              display: inline-block;
            }
          `}</style>
              <span className={`${cls}-tag`}>{currentLabel || "—"}</span>
            </>
          );
        }

        // Editable styled pill Select for admins
        return (
          <>
            <style>{`
          .${cls} .ant-select-selector {
            border: none !important;
            box-shadow: none !important;
            background-color: transparent !important;
            padding: 0 8px !important;
          }
          .${cls}:hover .ant-select-selector,
          .${cls}.ant-select-focused .ant-select-selector {
            border: none !important;
            box-shadow: none !important;
          }
          .${cls} .ant-select-selection-item {
            color: ${theme.color} !important;
            font-weight: 600 !important;
            font-size: 12px !important;
            line-height: 24px !important;
          }
          .${cls}.ant-select-disabled .ant-select-selection-item {
            color: ${theme.color} !important;
          }
        `}</style>
            <Select
              className={cls}
              value={statusId > 0 ? statusId : undefined}
              placeholder="Set status"
              onChange={(value) => handleStatusChange(record, value)}
              options={projectStatuses.map((s) => ({
                value: s.projectStatusId,
                label: s.projectStatusName,
              }))}
              bordered={false}
              disabled={statusLoadingId === record.projectId}
              suffixIcon={
                statusLoadingId === record.projectId ? (
                  <LoadingOutlined spin style={{ fontSize: 12 }} />
                ) : (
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
    members: {
      key: "members",
      title: "Members",
      dataIndex: "members",
      render: (members = [], record) => {
        if (!members.length) return "-";
        const colors = [
          "#4f46e5",
          "#0891b2",
          "#059669",
          "#d97706",
          "#dc2626",
          "#7c3aed",
        ];
        return (
          <div
            style={{ display: "flex", alignItems: "center", cursor: "pointer" }}
            onClick={() => setMembersModalProject(record)}
            title="Click to view all members"
          >
            {members.slice(0, 3).map((m, i) => (
              <div
                key={m.projectMemberId ?? m.employeeId}
                title={toTitleCase(m.employeeName) || `Emp #${m.employeeId}`}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: colors[i % colors.length],
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 600,
                  fontSize: 13,
                  marginLeft: i === 0 ? 0 : -8,
                  border: "2px solid #fff",
                  cursor: "pointer",
                  zIndex: members.slice(0, 3).length - i,
                  position: "relative",
                }}
              >
                {(m.employeeName || `E${m.employeeId}`)[0].toUpperCase()}
              </div>
            ))}
            {members.length > 3 && (
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: "#e5e7eb",
                  color: "#6b7280",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 600,
                  fontSize: 12,
                  marginLeft: -8,
                  border: "2px solid #fff",
                  position: "relative",
                  cursor: "pointer",
                }}
              >
                +{members.length - 3}
              </div>
            )}
          </div>
        );
      },
    },
    projectCode: {
      key: "projectCode",
      title: "Project Code",
      dataIndex: "projectCode",
      render: (text) => <span>{text || "-"}</span>,
    },

    budget: {
      key: "budget",
      title: "Budget",
      dataIndex: "budget",
      render: (val) => (val ? ` ${Number(val).toLocaleString("en-IN")}` : "—"),
    },

    projectDescription: {
      key: "projectDescription",
      title: "Description",
      dataIndex: "description",
      render: (text) => (
        <span>
          {text
            ? text.length > 50
              ? `${text.substring(0, 50)}...`
              : text
            : "-"}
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
            onClick: () => handleView(record),
          },
          {
            key: "addMember",
            icon: <UserAddOutlined />,
            label: "Add Member",
            onClick: () => {
              setMembersModalProject(record);
              setAddingMember(true);
            },
          },

          {
            key: "attachments",
            icon: <PaperClipOutlined />,
            label: "Attachments",
            onClick: () => {
              setAttachmentProjectId(record.projectId);
              setIsAttachmentOpen(true);
            },
          },
        ];

        if (roleName === "Admin") {
          items.push({
            key: "edit",
            icon: <EditOutlined />,
            label: "Edit",
            onClick: () => handleEdit(record),
          });
        }

        return (
          <Dropdown
            menu={{ items }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <AntdButton type="text" icon={<MoreOutlined />} title="Actions" />
          </Dropdown>
        );
      },
    },
  };

  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce(
    (acc, field) => {
      acc[field.fieldCode] = {
        key: field.fieldCode,
        title: field.fieldName || field.fieldCode,
        render: (_, record) => {
          const fields = Array.isArray(record.fields) ? record.fields : [];
          const fieldEntry = fields.find(
            (f) =>
              f.projectFieldId === field.projectFieldId ||
              f.fieldCode === field.fieldCode,
          );
          return (
            <span>
              {formatFieldValue(field.fieldCode, fieldEntry?.fieldValue)}
            </span>
          );
        },
      };
      return acc;
    },
    {},
  );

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
    moduleName: "project",
    fieldNameToColumnKey: PROJECT_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: PROJECT_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/ProjectFieldLayout/visibility",
    moveEndpoint: "/ProjectFieldLayout/move",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns = buildOrderedColumns();

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <>
      {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>
      
      </div> */}

      <Main
        title="Project"
        addButtonTitle="Project"
        columns={columns}
        dataSource={projects}
        loading={loading}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          showTotal: (total, range) =>
            `${range[0]}-${range[1]} of ${total} projects`,
          onChange: (page, pageSize) =>
            fetchProjects(page, pageSize, searchText),
          onShowSizeChange: (current, size) =>
            fetchProjects(1, size, searchText),
          locale: {
            items_per_page: "/ page",
          },
        }}
        rowKey="projectId"
        onAddClick={roleName === "Admin" ? handleAdd : undefined}
        showAddButton={roleName === "Admin"}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => {
          setSearchText(value);
          fetchProjects(1, pagination.pageSize, value);
        }}
        extraActions={
          <>
            <ColumnSettingsPopover
              draggableItems={draggableItems}
              staticColumns={STATIC_COLUMNS}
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
                fetchProjects(1, pagination.pageSize, searchText)
              }
            />
          </>
        }
      />

      {/* ADD / EDIT MODAL */}
      <Modal
        title={editingProject ? "Edit Project" : "Add Project"}
        open={addModalOpen || editModalOpen}
        maskClosable={false}
        onCancel={() => {
          setAddModalOpen(false);
          setEditModalOpen(false);
          setEditingProject(null);
          setShowAllDynamicFields(false);
          setShowViewAdditional(false);
          form.resetFields();
        }}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <AntdButton
              disabled={submitting}
              onClick={() => {
                setAddModalOpen(false);
                setEditModalOpen(false);
                setEditingProject(null);
                setShowAllDynamicFields(false);
                form.resetFields();
              }}
              style={{ width: 80, height: 36, fontWeight: "normal" }}
            >
              Cancel
            </AntdButton>
            <AntdButton
              type="primary"
              className="custom-btn"
              loading={submitting}
              onClick={() => form.submit()}
              style={{ width: 80, height: 36, fontWeight: "normal" }}
            >
              {editingProject ? "Update" : "Submit"}
            </AntdButton>
          </div>
        }
        width={850}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="ProjectCode" hidden>
            <Input />
          </Form.Item>

          <div
            style={{
              maxHeight: "70vh",
              overflowY: "auto",
              overflowX: "hidden",
              paddingRight: 8,
            }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} md={6}>
                <Form.Item label="Contact" style={{ marginBottom: 0 }}>
                  <Input.Group
                    compact
                    style={{ display: "flex", alignItems: "center" }}
                  >
                    <Form.Item name="contactId" noStyle>
                      <ContactSelect industryId={industryId} />
                    </Form.Item>
                    <AntdButton
                      type="primary"
                      icon={<PlusCircleOutlined />}
                      className="custom-btn"
                      onClick={() => setAddContactModalOpen(true)}
                      style={{ height: 32 }}
                    />
                  </Input.Group>
                </Form.Item>
              </Col>

              <Col xs={24} md={6}>
                <Form.Item
                  name="ProjectName"
                  label="Project Name"
                  validateTrigger={["onChange", "onBlur"]}
                  rules={[
                    { required: true, message: "Please enter project name" },
                    {
                      min: 3,
                      message: "Project name must be at least 3 characters",
                    },
                    max30Chars,
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();
                        const trimmed = value.trim();
                        if (/^[\d\s]+$/.test(trimmed))
                          return Promise.reject(
                            new Error(
                              "Project name must contain at least one letter",
                            ),
                          );
                        const letterCount = (trimmed.match(/[a-zA-Z]/g) || [])
                          .length;
                        const digitCount = (trimmed.match(/\d/g) || []).length;
                        if (digitCount > 0 && letterCount < digitCount)
                          return Promise.reject(
                            new Error(
                              "Project name cannot contain more digits than letters",
                            ),
                          );
                        const isDuplicate = existingProjectNames.some(
                          (name) =>
                            name === trimmed.toLowerCase() &&
                            name !==
                              editingProject?.projectName?.toLowerCase().trim(),
                        );
                        if (isDuplicate)
                          return Promise.reject(
                            new Error("Project name already exists"),
                          );
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input
                    placeholder="Enter project name"
                    onChange={() => form.validateFields(["ProjectName"])}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={6}>
                <Form.Item name="Budget" label="Budget">
                  <Input type="number" placeholder="Enter budget" min={0} />
                </Form.Item>
              </Col>

              <Col xs={24} md={6}>
                <Form.Item name="StartDate" label="Start Date">
                  <DatePicker
                    style={{ width: "100%" }}
                    format="YYYY-MM-DD"
                    onChange={(val) => {
                      const endDate = form.getFieldValue("EndDate");
                      if (endDate && val && endDate.isBefore(val, "day"))
                        form.setFieldValue("EndDate", null);
                    }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={6}>
                <Form.Item name="EndDate" label="End Date">
                  <DatePicker
                    style={{ width: "100%" }}
                    format="YYYY-MM-DD"
                    disabledDate={(current) => {
                      const startDate = form.getFieldValue("StartDate");
                      return startDate
                        ? current && current.isBefore(startDate, "day")
                        : false;
                    }}
                  />
                </Form.Item>
              </Col>

              {/* ✅ Description */}
              <Col xs={24} md={11}>
                <Form.Item name="Description" label="Description">
                  <TextArea
                    rows={3}
                    placeholder="Enter project description"
                    maxLength={500}
                    showCount
                  />
                </Form.Item>
              </Col>

              {/* ✅ Attachments moved here — right after description */}
              <Col xs={24} md={6}>
                <Form.Item label="Attachments">
                  {editingProject ? (
                    <AntdButton
                      icon={<PaperClipOutlined />}
                      size="small"
                      type="dashed"
                      onClick={() => {
                        setAttachmentProjectId(editingProject.projectId);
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
                    </AntdButton>
                  ) : (
                    <Upload
                      fileList={addFileList}
                      beforeUpload={(file) => {
                        setAddFileList((prev) => [...prev, file]);
                        return false;
                      }}
                      onRemove={(file) =>
                        setAddFileList((prev) =>
                          prev.filter((f) => f.uid !== file.uid),
                        )
                      }
                      multiple
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                    >
                      <AntdButton
                        icon={<PaperClipOutlined />}
                        size="small"
                        type="dashed"
                      >
                        Attach Files
                      </AntdButton>
                    </Upload>
                  )}
                </Form.Item>
              </Col>
            </Row>

            {/* ✅ Members only — no attachments col here */}
            <Row gutter={24} style={{ marginTop: 8 }}>
              <Col xs={24}>
                <Divider
                  orientation="left"
                  style={{ fontSize: 13, color: "#888", margin: "12px 0" }}
                >
                  Project Members
                </Divider>
                <Form.List name="members" initialValue={[{}]}>
                  {(fields, { add, remove }) => (
                    <>
                      {fields.map(({ key, name, ...restField }) => (
                        <Row
                          gutter={[16, 0]}
                          key={key}
                          align="middle"
                          style={{ marginBottom: 4 }}
                        >
                          <Col xs={24} md={11}>
                            <Form.Item
                              {...restField}
                              name={[name, "employeeId"]}
                              label={name === 0 ? "Employee" : ""}
                              rules={[
                                {
                                  required: true,
                                  message: "Please select employee",
                                },
                              ]}
                            >
                              <EmployeeSelect industryId={industryId} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={10}>
                            <Form.Item
                              {...restField}
                              name={[name, "projectRoleId"]}
                              label={name === 0 ? "Role" : ""}
                              rules={[
                                {
                                  required: true,
                                  message: "Please select role",
                                },
                              ]}
                            >
                              <ProjectRoleSelect
                                hidePlusButton={false}
                                //                                 value={form.getFieldValue(["roles", name, "projectRoleId"])}
                                //                                 onChange={(val) => {
                                //                                   const roles = form.getFieldValue("roles") || [];
                                //                                   roles[name] = { ...roles[name], projectRoleId: val };
                                //                                   form.setFieldsValue({ roles });
                                //                                 }}
                              />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={2}>
                            <Form.Item
                              label={name === 0 ? " " : ""}
                              style={{ marginBottom: 0 }}
                            >
                              <Form.Item
                                shouldUpdate={(prev, curr) =>
                                  prev?.members?.[name]?.employeeId !==
                                    curr?.members?.[name]?.employeeId ||
                                  prev?.members?.[name]?.projectRoleId !==
                                    curr?.members?.[name]?.projectRoleId
                                }
                                noStyle
                              >
                                {({ getFieldValue }) => {
                                  const members =
                                    getFieldValue("members") || [];
                                  const current = members[name];
                                  const canAdd = !!(
                                    current?.employeeId &&
                                    current?.projectRoleId
                                  );
                                  return (
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 6,
                                        paddingLeft: 8,
                                      }}
                                    >
                                      {/* <PlusCircleOutlined
                                        onClick={() => canAdd && add({})}
                                        style={{
                                          fontSize: 18,
                                          cursor: canAdd
                                            ? "pointer"
                                            : "not-allowed",
                                          color: canAdd ? "#1677ff" : "#d9d9d9",
                                        }}
                                      /> */}
                                      {fields.length > 1 && (
                                        <MinusCircleOutlined
                                          onClick={() => remove(name)}
                                          style={{
                                            fontSize: 18,
                                            color: "#ff4d4f",
                                            cursor: "pointer",
                                          }}
                                        />
                                      )}
                                    </div>
                                  );
                                }}
                              </Form.Item>
                            </Form.Item>
                          </Col>
                        </Row>
                      ))}
                      {/* <AntdButton type="dashed" onClick={() => add()} icon={<PlusCircleOutlined />} style={{ marginBottom: 12 }}>
                        
                      </AntdButton> */}
                    </>
                  )}
                </Form.List>
              </Col>
            </Row>

            {/* Attachments — inline in form, same style as task modal */}
            <Row gutter={24} style={{ marginTop: 8 }}>
              {/* LEFT: Project Members */}
              {/* <Col xs={24} md={14}>
                <Divider orientation="left" style={{ fontSize: 13, color: "#888", margin: "12px 0" }}>
                  Project Members
                </Divider>
                <Form.List name="members">
                  {(fields, { add, remove }) => (
                    <>
                      {fields.map(({ key, name, ...restField }) => (
                        <Row gutter={[16, 0]} key={key} align="middle" style={{ marginBottom: 4 }}>
                          <Col xs={24} md={11}>
                            <Form.Item {...restField} name={[name, "employeeId"]} label={name === 0 ? "Employee" : ""}
                              rules={[{ required: true, message: "Please select employee" }]}>
                              <EmployeeSelect industryId={industryId} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={11}>
                            <Form.Item
                              {...restField}
                              name={[name, "projectRoleId"]}
                              label={name === 0 ? "Role" : ""}
                              rules={[{ required: true, message: "Please select role" }]}
                            >
                              <ProjectRoleSelect
                                hidePlusButton={false}
                                value={form.getFieldValue(["roles", name, "projectRoleId"])}
                                onChange={(val) => {
                                  const roles = form.getFieldValue("roles") || [];
                                  roles[name] = { ...roles[name], projectRoleId: val };
                                  form.setFieldsValue({ roles });
                                }}
                              />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={1}>
                            <Form.Item label={name === 0 ? " " : ""}>
                              <div style={{ display: "flex", alignItems: "center", height: "100%" }}>
                                <MinusCircleOutlined onClick={() => remove(name)} style={{ fontSize: 18, color: "#ff4d4f", cursor: "pointer" }} />
                              </div>
                            </Form.Item>
                          </Col>
                        </Row>
                      ))}
                      <AntdButton type="dashed" onClick={() => add()} icon={<PlusCircleOutlined />} style={{ marginBottom: 12 }}>
                        Member
                      </AntdButton>
                    </>
                  )}
                </Form.List>
              </Col> */}

              {/* RIGHT: Attachments */}
              {/* <Col xs={24} md={10}>
                <Divider orientation="left" style={{ fontSize: 13, color: "#888", margin: "12px 0" }}>
                  <PaperClipOutlined style={{ marginRight: 6 }} />Attachments
                </Divider>

                {editingProject ? (
                  // Edit mode → open the attachments modal directly
                  <AntdButton
                    icon={<PaperClipOutlined />}
                    size="small"
                    type="dashed"
                    onClick={() => {
                      setAttachmentProjectId(editingProject.projectId);
                      setIsAttachmentOpen(true);
                    }}
                  >
                    Manage Attachments
                  </AntdButton>
                ) : (
                  // Add mode → stage files to upload after project is created
                  <Form.Item name="attachments" style={{ marginBottom: 8 }}>
                    <Upload
                      fileList={addFileList}
                      beforeUpload={(file) => {
                        setAddFileList((prev) => [...prev, file]);
                        return false;
                      }}
                      onRemove={(file) => {
                        setAddFileList((prev) => prev.filter((f) => f.uid !== file.uid));
                      }}
                      multiple
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                    >
                      <AntdButton icon={<PaperClipOutlined />} size="small" type="dashed">
                        Attach Files
                      </AntdButton>
                    </Upload>
                  </Form.Item>
                )}
              </Col> */}
            </Row>

            {/* Tasks section — only show in Add modal, not Edit */}
            {/* {!editingProject && (
              <>
                <Divider orientation="left" style={{ fontSize: 13, color: "#888", margin: "12px 0" }}>
                  <CheckSquareOutlined style={{ marginRight: 6 }} />Tasks
                </Divider>

                <Form.List name="tasks">
                  {(taskFields, { add: addTask, remove: removeTask }) => (
                    <>
                      {taskFields.length > 0 && (
                        <Collapse accordion={false} style={{ marginBottom: 12, background: "#fafafa" }} defaultActiveKey={["0"]}>
                          {taskFields.map(({ key: tk, name: tn, ...restTask }) => (
                            <Panel
                              key={String(tn)}
                              header={
                                <Form.Item
                                  shouldUpdate={(prev, curr) => prev?.tasks?.[tn]?.title !== curr?.tasks?.[tn]?.title}
                                  noStyle
                                >
                                  {({ getFieldValue }) => {
                                    const title = getFieldValue(["tasks", tn, "title"]);
                                    return <span style={{ fontWeight: 500 }}>{title ? `Task ${tn + 1}: ${title}` : `Task ${tn + 1}`}</span>;
                                  }}
                                </Form.Item>
                              }
                              extra={
                                <MinusCircleOutlined
                                  onClick={(e) => { e.stopPropagation(); removeTask(tn); }}
                                  style={{ color: "#ff4d4f", fontSize: 16 }}
                                />
                              }
                              style={{ marginBottom: 4 }}
                            >
                              <Row gutter={[16, 0]}>
                                <Col xs={24} md={12}>
                                  <Form.Item {...restTask} name={[tn, "title"]} label="Task Title"
                                    rules={[{ required: true, message: "Please enter task title" }]}>
                                    <Input placeholder="Enter task title" />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} md={6}>
                                  <Form.Item {...restTask} name={[tn, "priorityId"]} label="Priority">
                                    <Select placeholder="Select priority" allowClear
                                      options={taskPriorities.map((p) => ({ label: p.priorityName, value: p.priorityId }))}
                                    />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} md={6}>
                                  <Form.Item {...restTask} name={[tn, "statusId"]} label="Status">
                                    <Select placeholder="Select status" allowClear
                                      options={taskStatuses.map((s) => ({ label: s.statusName, value: s.statusId }))}
                                    />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} md={12}>
                                  <Form.Item {...restTask} name={[tn, "dueDate"]} label="Due Date">
                                    <DatePicker style={{ width: "100%" }} format="YYYY-MM-DD" />
                                  </Form.Item>
                                </Col>
                                <Col xs={24}>
                                  <Form.Item {...restTask} name={[tn, "description"]} label="Description">
                                    <TextArea rows={2} placeholder="Enter task description (optional)" />
                                  </Form.Item>
                                </Col>
                              </Row>

                              <Divider orientation="left" style={{ fontSize: 12, color: "#aaa", margin: "8px 0" }}>
                                Assign Employees
                              </Divider>
                              <Form.List name={[tn, "assignments"]}>
                                {(assignFields, { add: addAssign, remove: removeAssign }) => (
                                  <>
                                    {assignFields.map(({ key: ak, name: an, ...restAssign }) => (
                                      <Row gutter={[12, 0]} key={ak} align="middle" style={{ marginBottom: 8 }}>
                                        <Col xs={22}>
                                          <Form.Item
                                            {...restAssign}
                                            name={[an, "employeeId"]}
                                            style={{ marginBottom: 0 }}
                                            rules={[{ required: true }]}
                                          >
                                            <EmployeeSelect industryId={industryId} placeholder="Select employee to assign" />
                                          </Form.Item>
                                        </Col>
                                        <Col xs={2}>
                                          <MinusCircleOutlined
                                            onClick={() => removeAssign(an)}
                                            style={{ fontSize: 16, color: "#ff4d4f", cursor: "pointer" }}
                                          />
                                        </Col>
                                      </Row>
                                    ))}
                                    <AntdButton size="small" type="dashed" onClick={() => addAssign()} icon={<PlusCircleOutlined />} style={{ marginTop: 4 }}>
                                      Add Assignee
                                    </AntdButton>
                                  </>
                                )}
                              </Form.List>
                            </Panel>
                          ))}
                        </Collapse>
                      )}
                      <AntdButton type="dashed" onClick={() => addTask({ assignments: [] })} icon={<PlusCircleOutlined />} style={{ marginBottom: 12 }}>
                        Task
                      </AntdButton>
                    </>
                  )}
                </Form.List>
              </>
            )} */}

            <Row gutter={[16, 16]}>
              {dynamicFieldsDefault.map((field) => (
                <Col xs={24} md={8} key={field.projectFieldId}>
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
                  <Col xs={24} md={8} key={field.projectFieldId}>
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
                      : `Show More Field`}
                  </span>
                </Checkbox>
              </div>
            )}
          </div>
        </Form>
      </Modal>

      {/* VIEW MODAL */}
      <Modal
        title="Project Details"
        open={viewModalOpen}
        onCancel={() => {
          setViewModalOpen(false);
          setViewingProject(null);
          setTimelineData([]);
          setViewLoading(false);
        }}
        width={800}
        styles={{
          body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" },
        }}
        footer={null}
        destroyOnClose
      >
        {viewLoading ? (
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
        ) : viewingProject ? (
          <Tabs
            defaultActiveKey="details"
            items={[
              {
                key: "details",
                label: "Details",
                children: (
                  <div
                    style={{
                      minHeight: 420,
                      maxHeight: "62vh",
                      overflowY: "auto",
                      overflowX: "hidden",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: 0,
                        alignItems: "flex-start",
                      }}
                    >
                      {/* ── LEFT: Project Info ── */}
                      <div
                        style={{
                          width: "40%",
                          flexShrink: 0,
                          paddingRight: 20,
                        }}
                      >
                        <div style={{ marginBottom: 16 }}>
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: "#8c8c8c",
                              letterSpacing: 1,
                              textTransform: "uppercase",
                              marginBottom: 10,
                            }}
                          >
                            Project Info
                          </div>
                          <table
                            style={{
                              width: "100%",
                              borderCollapse: "collapse",
                            }}
                          >
                            <tbody>
                              {[
                                {
                                  label: "Name",
                                  value: viewingProject.projectName || "—",
                                },
                                {
                                  label: "Code",
                                  value: viewingProject.projectCode || "—",
                                },
                                {
                                  label: "Budget",
                                  value: viewingProject.budget
                                    ? `₹ ${Number(viewingProject.budget).toLocaleString("en-IN")}`
                                    : "—",
                                }, // ✅ ADD
                                {
                                  label: "Start",
                                  value: formatDateTime(
                                    viewingProject.startDate,
                                    "MMM DD, YYYY",
                                  ),
                                },
                                {
                                  label: "End",
                                  value: formatDateTime(
                                    viewingProject.endDate,
                                    "MMM DD, YYYY",
                                  ),
                                },
                                {
                                  label: "Created",
                                  value: formatDateTime(
                                    viewingProject.createdDate,
                                    "MMM DD, YYYY",
                                  ),
                                },
                                {
                                  label: "Description",
                                  value: viewingProject.description || "—",
                                },
                              ].map(({ label, value }) => (
                                <tr key={label}>
                                  <td
                                    style={{
                                      padding: "5px 10px 5px 0",
                                      color: "#8c8c8c",
                                      fontSize: 13,
                                      fontWeight: 600,
                                      whiteSpace: "nowrap",
                                      verticalAlign: "top",
                                      width: 70,
                                    }}
                                  >
                                    {label}
                                  </td>
                                  <td
                                    style={{
                                      padding: "5px 0",
                                      fontSize: 13,
                                      color: "#262626",
                                    }}
                                  >
                                    {value}
                                  </td>
                                </tr>
                              ))}
                              <tr>
                                <td
                                  style={{
                                    padding: "5px 10px 5px 0",
                                    color: "#8c8c8c",
                                    fontSize: 13,
                                    fontWeight: 600,
                                    verticalAlign: "middle",
                                    width: 70,
                                  }}
                                >
                                  Status
                                </td>
                                <td style={{ padding: "5px 0" }}>
                                  <Tag
                                    color={getStatusColor(
                                      viewingProject.projectStatusName,
                                    )}
                                    style={{ margin: 0 }}
                                  >
                                    {viewingProject.projectStatusName || "—"}
                                  </Tag>
                                </td>
                              </tr>
                              <tr>
                                <td
                                  style={{
                                    padding: "5px 10px 5px 0",
                                    color: "#8c8c8c",
                                    fontSize: 13,
                                    fontWeight: 600,
                                    verticalAlign: "middle",
                                    width: 70,
                                  }}
                                >
                                  Industry
                                </td>
                                <td style={{ padding: "5px 0" }}>
                                  <Tag color="blue" style={{ margin: 0 }}>
                                    {getIndustryName(viewingProject.industryId)}
                                  </Tag>
                                </td>
                              </tr>
                              <tr>
                                <td
                                  style={{
                                    padding: "5px 10px 5px 0",
                                    color: "#8c8c8c",
                                    fontSize: 13,
                                    fontWeight: 600,
                                    verticalAlign: "middle",
                                    width: 70,
                                  }}
                                >
                                  Active
                                </td>
                                <td style={{ padding: "5px 0" }}>
                                  <Tag
                                    color={
                                      viewingProject.isActive ? "green" : "red"
                                    }
                                    style={{ margin: 0 }}
                                  >
                                    {viewingProject.isActive
                                      ? "Active"
                                      : "Inactive"}
                                  </Tag>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* Dynamic Fields — same as Lead view modal */}
                        {viewingProject.fields?.length > 0 && (
                          <div>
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
                                  const allFields = viewingProject.fields;
                                  const LIMIT = DYNAMIC_FIELDS_VISIBLE_LIMIT;
                                  const showingAll = allFields._showAll;
                                  const fieldsToShow =
                                    allFields.length > LIMIT && !showingAll
                                      ? allFields.slice(0, LIMIT)
                                      : allFields;
                                  const remaining = allFields.length - LIMIT;

                                  return (
                                    <>
                                      {fieldsToShow.map(
                                        ({
                                          projectFieldId,
                                          fieldCode,
                                          fieldValue,
                                        }) => {
                                          const field =
                                            formFields.dynamicFields.find(
                                              (f) =>
                                                f.projectFieldId ===
                                                  projectFieldId ||
                                                f.fieldCode === fieldCode,
                                            );
                                          const label =
                                            field?.fieldName || fieldCode;
                                          return (
                                            <div
                                              key={projectFieldId ?? fieldCode}
                                              style={{ marginBottom: 10 }}
                                            >
                                              <span
                                                style={{
                                                  fontWeight: 600,
                                                  fontSize: 13,
                                                  color: "#8c8c8c",
                                                }}
                                              >
                                                {label}:{" "}
                                              </span>
                                              <span
                                                style={{
                                                  fontSize: 13,
                                                  color: "#262626",
                                                }}
                                              >
                                                {formatFieldValue(
                                                  field?.fieldCode ?? fieldCode,
                                                  fieldValue,
                                                ) || "-"}
                                              </span>
                                            </div>
                                          );
                                        },
                                      )}

                                      {allFields.length > LIMIT && (
                                        <div
                                          style={{
                                            textAlign: "center",
                                            marginTop: 8,
                                          }}
                                        >
                                          <AntdButton
                                            type="primary"
                                            size="small"
                                            onClick={() => {
                                              setViewingProject((prev) => ({
                                                ...prev,
                                                fields: Object.assign(
                                                  [...prev.fields],
                                                  {
                                                    _showAll:
                                                      !prev.fields._showAll,
                                                  },
                                                ),
                                              }));
                                            }}
                                          >
                                            {showingAll
                                              ? "Show Less"
                                              : `Show ${remaining} More Field${remaining > 1 ? "s" : ""}`}
                                          </AntdButton>
                                        </div>
                                      )}
                                    </>
                                  );
                                })()}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Members */}
                        {viewingProject.members?.length > 0 && (
                          <div style={{ marginBottom: 16 }}>
                            <Divider style={{ margin: "10px 0" }} />
                            <div
                              style={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: "#8c8c8c",
                                letterSpacing: 1,
                                textTransform: "uppercase",
                                marginBottom: 10,
                              }}
                            >
                              Members
                            </div>
                            {viewingProject.members.map((m, i) => (
                              <div
                                key={i}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  marginBottom: 7,
                                }}
                              >
                                <div
                                  style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: "50%",
                                    background: "#e6f4ff",
                                    color: "#1677ff",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: 700,
                                    fontSize: 12,
                                    flexShrink: 0,
                                  }}
                                >
                                  {(m.employeeName || "?")[0].toUpperCase()}
                                </div>
                                <div>
                                  <div
                                    style={{
                                      fontSize: 13,
                                      fontWeight: 600,
                                      lineHeight: 1.3,
                                    }}
                                  >
                                    {toTitleCase(m.employeeName)}
                                  </div>{" "}
                                  {(m.roleName || m.projectRoleId) && (
                                    <div
                                      style={{ fontSize: 11, color: "#8c8c8c" }}
                                    >
                                      {m.roleName || `Role #${m.projectRoleId}`}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* ── Vertical Divider ── */}
                      <div
                        style={{
                          width: 1,
                          background: "#f0f0f0",
                          alignSelf: "stretch",
                          flexShrink: 0,
                        }}
                      />

                      {/* ── RIGHT: Tasks ── */}
                      <div style={{ flex: 1, paddingLeft: 20, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#8c8c8c",
                            letterSpacing: 1,
                            textTransform: "uppercase",
                            marginBottom: 10,
                          }}
                        >
                          <CheckSquareOutlined style={{ marginRight: 6 }} />
                          Tasks{" "}
                          {viewingProject.tasks?.length > 0 &&
                            `(${viewingProject.tasks.length})`}
                        </div>

                        {!viewingProject.tasks?.length ? (
                          <div
                            style={{
                              color: "#bfbfbf",
                              fontSize: 13,
                              paddingTop: 8,
                            }}
                          >
                            No tasks found
                          </div>
                        ) : (
                          viewingProject.tasks.map((taskObj, ti) => {
                            const task = taskObj.taskRead ?? taskObj;
                            const assignments =
                              taskObj.assignments ?? task.taskMembers ?? [];
                            const taskFields = taskObj.fields ?? [];

                            const statusName =
                              task.statusName ||
                              getTaskStatusName(task.statusId) ||
                              "";
                            const priorityName =
                              task.priorityName ||
                              getPriorityLabel(task.priorityId) ||
                              "";

                            const statusColor = (() => {
                              const s = statusName.toLowerCase();
                              if (s.includes("complete")) return "green";
                              if (s.includes("progress")) return "blue";
                              if (s.includes("pending")) return "gold";
                              if (s.includes("cancel")) return "red";
                              return "default";
                            })();

                            const priorityColor = (() => {
                              const p = priorityName.toLowerCase();
                              if (p.includes("high") || p.includes("critical"))
                                return "red";
                              if (p.includes("medium")) return "orange";
                              if (p.includes("low")) return "default";
                              return getPriorityColor(task.priorityId);
                            })();

                            const leftBorderColor =
                              statusColor === "green"
                                ? "#52c41a"
                                : statusColor === "blue"
                                  ? "#1890ff"
                                  : statusColor === "gold"
                                    ? "#faad14"
                                    : statusColor === "red"
                                      ? "#ff4d4f"
                                      : "#d9d9d9";

                            return (
                              <div
                                key={task.taskId ?? ti}
                                style={{
                                  marginBottom:
                                    ti < viewingProject.tasks.length - 1
                                      ? 10
                                      : 0,
                                  paddingBottom:
                                    ti < viewingProject.tasks.length - 1
                                      ? 10
                                      : 0,
                                  borderBottom:
                                    ti < viewingProject.tasks.length - 1
                                      ? "1px solid #f5f5f5"
                                      : "none",
                                  paddingLeft: 10,
                                  borderLeft: `3px solid ${leftBorderColor}`,
                                }}
                              >
                                {/* Title + badges */}
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    marginBottom: 4,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <span
                                    style={{
                                      fontWeight: 600,
                                      fontSize: 13,
                                      color: "#262626",
                                    }}
                                  >
                                    {ti + 1}. {task.title || "—"}
                                  </span>
                                  {priorityName && (
                                    <Tag
                                      color={priorityColor}
                                      style={{ fontSize: 11, margin: 0 }}
                                    >
                                      {priorityName}
                                    </Tag>
                                  )}
                                  {statusName && (
                                    <Tag
                                      color={statusColor}
                                      style={{ fontSize: 11, margin: 0 }}
                                    >
                                      {statusName}
                                    </Tag>
                                  )}
                                </div>

                                {/* Description */}
                                {task.description && (
                                  <div
                                    style={{
                                      fontSize: 12,
                                      color: "#8c8c8c",
                                      marginBottom: 4,
                                    }}
                                  >
                                    {task.description}
                                  </div>
                                )}

                                {/* Due date + created by */}
                                <div
                                  style={{
                                    display: "flex",
                                    gap: 14,
                                    flexWrap: "wrap",
                                    marginBottom:
                                      assignments.length > 0 ||
                                      taskFields.length > 0
                                        ? 4
                                        : 0,
                                  }}
                                >
                                  {task.dueDate && (
                                    <span
                                      style={{ fontSize: 12, color: "#8c8c8c" }}
                                    >
                                      📅{" "}
                                      {formatDateTime(
                                        task.dueDate,
                                        "MMM DD, YYYY",
                                      )}
                                    </span>
                                  )}
                                  {task.createdByEmployeeName && (
                                    <span
                                      style={{ fontSize: 12, color: "#8c8c8c" }}
                                    >
                                      👤{" "}
                                      {toTitleCase(task.createdByEmployeeName)}
                                    </span>
                                  )}
                                </div>

                                {/* Assignees */}
                                {assignments.length > 0 && (
                                  <div
                                    style={{
                                      marginBottom:
                                        taskFields.length > 0 ? 4 : 0,
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: 12,
                                        color: "#8c8c8c",
                                        marginRight: 4,
                                      }}
                                    >
                                      Assigned:
                                    </span>
                                    <Space wrap size={4}>
                                      {assignments.map((a, ai) => (
                                        <Tag
                                          key={ai}
                                          color="geekblue"
                                          style={{ fontSize: 11, margin: 0 }}
                                        >
                                          {toTitleCase(a.employeeName) ||
                                            `#${a.employeeId}`}
                                        </Tag>
                                      ))}
                                    </Space>
                                  </div>
                                )}

                                {/* Task dynamic fields */}
                                {taskFields.length > 0 && (
                                  <div style={{ marginTop: 4 }}>
                                    {taskFields.map((tf) => (
                                      <span
                                        key={tf.taskFieldId}
                                        style={{
                                          fontSize: 12,
                                          color: "#595959",
                                          marginRight: 12,
                                        }}
                                      >
                                        <span style={{ fontWeight: 600 }}>
                                          {tf.fieldName}:
                                        </span>{" "}
                                        {tf.fieldValue || "—"}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                key: "timeline",
                label: (
                  <Space>
                    <HistoryOutlined />
                    Timeline
                    {timelineData.length > 0 && (
                      <Tag color="purple" style={{ marginLeft: 2 }}>
                        {timelineData.length}
                      </Tag>
                    )}
                  </Space>
                ),
                children: (
                  <div style={{ minHeight: 420 }}>
                    {timelineData.length === 0 ? (
                      <div
                        style={{
                          textAlign: "center",
                          padding: 40,
                          color: "#8c8c8c",
                        }}
                      >
                        No timeline events
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: "8px 0",
                          maxHeight: 480,
                          overflowY: "auto",
                        }}
                      >
                        {Object.entries(
                          timelineData.reduce((acc, item) => {
                            const date = item.createdAt
                              ? formatDateTime(item.createdAt, "MMM DD, YYYY")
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

                              {events.map((event) => {
                                const member = viewingProject.members?.find(
                                  (m) => m.employeeId === event.employeeId,
                                );
                                const employeeName =
                                  member?.employeeName ||
                                  (event.employeeId > 0
                                    ? `Employee #${event.employeeId}`
                                    : null);

                                const getIcon = (activityType) => {
                                  const a = activityType?.toLowerCase() || "";
                                  if (
                                    a.includes("updated") ||
                                    a.includes("changed")
                                  )
                                    return (
                                      <EditOutlined
                                        style={{ color: "#1890FF" }}
                                      />
                                    );
                                  if (
                                    a.includes("created") ||
                                    a.includes("added")
                                  )
                                    return (
                                      <PlusCircleOutlined
                                        style={{ color: "#52C41A" }}
                                      />
                                    );
                                  if (
                                    a.includes("deleted") ||
                                    a.includes("removed")
                                  )
                                    return (
                                      <DeleteOutlined
                                        style={{ color: "#FF4D4F" }}
                                      />
                                    );
                                  if (a.includes("status"))
                                    return (
                                      <CheckSquareOutlined
                                        style={{ color: "#722ED1" }}
                                      />
                                    );
                                  return (
                                    <HistoryOutlined
                                      style={{ color: "#8C8C8C" }}
                                    />
                                  );
                                };

                                return (
                                  <div
                                    key={event.projectTimelineId}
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
                                      {formatDateTime(
                                        event.createdAt,
                                        "hh:mm A",
                                      )}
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
                                      {getIcon(event.activityType)}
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
                                        {event.activityDescription || "—"}
                                      </div>
                                      <span
                                        style={{
                                          fontSize: 12,
                                          color: "#8C8C8C",
                                        }}
                                      >
                                        {employeeName
                                          ? `by ${employeeName} · `
                                          : ""}
                                        {event.createdAt
                                          ? formatDateTime(
                                              event.createdAt,
                                              "MMM DD, YYYY",
                                            )
                                          : ""}
                                      </span>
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
        ) : (
          <p>No data available</p>
        )}
      </Modal>

      {/* MEMBERS MODAL */}
      <Modal
        title={
          <span>
            <UserAddOutlined style={{ marginRight: 8, color: "#1677ff" }} />
            {membersModalProject?.projectName} — Members
          </span>
        }
        open={!!membersModalProject}
        onCancel={() => {
          setMembersModalProject(null);
          setAddingMember(false);
          addMemberFormInstance.resetFields();
        }}
        footer={null}
        width={500}
        styles={{
          body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" },
        }}
        destroyOnClose
      >
        {membersModalProject && (
          <div style={{ padding: "4px 0" }}>
            {/* Header row: count + Add button */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <span style={{ color: "#8c8c8c", fontSize: 13 }}>
                {membersModalProject.members?.length || 0} member
                {(membersModalProject.members?.length || 0) !== 1 ? "s" : ""}
              </span>
              {roleName === "Admin" && !addingMember && (
                <AntdButton
                  type="primary"
                  size="small"
                  className="custom-btn"
                  icon={<PlusCircleOutlined />}
                  onClick={() => setAddingMember(true)}
                >
                  Member
                </AntdButton>
              )}
            </div>

            {/* Inline Add Member Form */}
            {addingMember && (
              <div
                style={{
                  background: "#f6f8ff",
                  border: "1px dashed #adc6ff",
                  borderRadius: 8,
                  padding: "12px 14px",
                  marginBottom: 14,
                }}
              >
                {/* <Form
                  form={addMemberFormInstance}
                  layout="vertical"
                  onFinish={async (vals) => {
                    try {
                      setAddMemberSubmitting(true);
                      await instance.post("/ProjectMember", {
                        projectId: membersModalProject.projectId,
                        employeeId: Number(vals.employeeId?.value ?? vals.employeeId),
                        projectRoleId: Number(vals.projectRoleId?.value ?? vals.projectRoleId),
                        roleName: vals.projectRoleId?.label ?? "",
                        industryId,
                      });
                      showSuccessToast("Member added successfully");
                      addMemberFormInstance.resetFields();
                      setAddingMember(false);

                      // Refresh members list in modal
                      const { data } = await instance.get(`/ProjectDynamic/${membersModalProject.projectId}`);
                      const updatedMembers = data.projectMembers || [];
                      setMembersModalProject((prev) => ({ ...prev, members: updatedMembers }));

                      // Also refresh the projects table
                      fetchProjects(pagination.current, pagination.pageSize, searchText);
                    } catch {
                      showErrorToast("Failed to add member");
                    } finally {
                      setAddMemberSubmitting(false);
                    }
                  }}
                >
                  <Row gutter={12}>
                    <Col xs={24} sm={11}>
                      <Form.Item
                        name="employeeId"
                        label="Employee"
                        rules={[{ required: true, message: "Please select employee" }]}
                        style={{ marginBottom: 8 }}
                      >
                        <EmployeeSelect industryId={industryId} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={11}>
                      <Form.Item
                        name="projectRoleId"
                        label="Role"
                        rules={[{ required: true, message: "Please select role" }]}
                        style={{ marginBottom: 8 }}
                      >
                        <ProjectRoleSelect hidePlusButton={false} labelInValue />
                      </Form.Item>
                    </Col>
                  </Row>
                  <div style={{ display: "flex", gap: 8 }}>
                    <AntdButton
                      type="primary"
                      size="small"
                      className="custom-btn"
                      htmlType="submit"
                      loading={addMemberSubmitting}
                      style={{ width: 80, height: 36 }}
                    >
                      Save
                    </AntdButton>
                    <AntdButton
                      size="small"

                      onClick={() => {
                        setAddingMember(false);
                        addMemberFormInstance.resetFields();

                      }}
                      style={{ width: 80, height: 36, borderRadius: "12px" }}
                    >
                      Cancel
                    </AntdButton>
                  </div>
                </Form> */}

                <Spin spinning={addMemberSubmitting}>
                  <Form
                    form={addMemberFormInstance}
                    layout="vertical"
                    onFinish={async (vals) => {
                      try {
                        setAddMemberSubmitting(true);
                        const membersToAdd = (vals.members || []).filter(
                          (m) => m?.employeeId && m?.projectRoleId,
                        );
                        for (const m of membersToAdd) {
                          await instance.post("/ProjectMember", {
                            projectId: membersModalProject.projectId,
                            employeeId: Number(
                              m.employeeId?.value ?? m.employeeId,
                            ),
                            projectRoleId: Number(
                              m.projectRoleId?.value ?? m.projectRoleId,
                            ),
                            roleName: m.projectRoleId?.label ?? "",
                            industryId,
                          });
                        }
                        showSuccessToast("Member(s) added successfully");
                        addMemberFormInstance.resetFields();
                        setAddingMember(false);

                        const { data } = await instance.get(
                          `/ProjectDynamic/${membersModalProject.projectId}`,
                        );
                        const updatedMembers = data.projectMembers || [];
                        setMembersModalProject((prev) => ({
                          ...prev,
                          members: updatedMembers,
                        }));
                        fetchProjects(
                          pagination.current,
                          pagination.pageSize,
                          searchText,
                        );
                      } catch {
                        showErrorToast("Failed to add member");
                      } finally {
                        setAddMemberSubmitting(false);
                      }
                    }}
                  >
                    <Form.List name="members" initialValue={[{}]}>
                      {(fields, { add, remove }) => (
                        <>
                          {fields.map(({ key, name, ...restField }) => (
                            <Row
                              gutter={12}
                              key={key}
                              align="middle"
                              style={{ marginBottom: 8 }}
                            >
                              <Col xs={24} sm={10}>
                                <Form.Item
                                  {...restField}
                                  name={[name, "employeeId"]}
                                  label={name === 0 ? "Employee" : ""}
                                  rules={[
                                    {
                                      required: true,
                                      message: "Please select employee",
                                    },
                                  ]}
                                  style={{ marginBottom: 0 }}
                                >
                                  <EmployeeSelect industryId={industryId} />
                                </Form.Item>
                              </Col>
                              <Col xs={24} sm={11}>
                                <Form.Item
                                  {...restField}
                                  name={[name, "projectRoleId"]}
                                  label={name === 0 ? "Role" : ""}
                                  rules={[
                                    {
                                      required: true,
                                      message: "Please select role",
                                    },
                                  ]}
                                  style={{ marginBottom: 0 }}
                                >
                                  <ProjectRoleSelect
                                    hidePlusButton={true}
                                    labelInValue
                                  />
                                </Form.Item>
                              </Col>
                              <Col xs={24} sm={2}>
                                <Form.Item
                                  label={name === 0 ? " " : ""}
                                  style={{ marginBottom: 0 }}
                                >
                                  <Form.Item
                                    shouldUpdate={(prev, curr) =>
                                      prev?.members?.[name]?.employeeId !==
                                        curr?.members?.[name]?.employeeId ||
                                      prev?.members?.[name]?.projectRoleId !==
                                        curr?.members?.[name]?.projectRoleId
                                    }
                                    noStyle
                                  >
                                    {({ getFieldValue }) => {
                                      const members =
                                        getFieldValue("members") || [];
                                      const current = members[name];
                                      const canAdd = !!(
                                        current?.employeeId &&
                                        current?.projectRoleId
                                      );
                                      return (
                                        <div
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            paddingLeft: 8,
                                          }}
                                        >
                                          <PlusCircleOutlined
                                            onClick={() => canAdd && add({})}
                                            style={{
                                              fontSize: 18,
                                              cursor: canAdd
                                                ? "pointer"
                                                : "not-allowed",
                                              color: canAdd
                                                ? "#1677ff"
                                                : "#d9d9d9",
                                            }}
                                          />
                                          {fields.length > 1 && (
                                            <MinusCircleOutlined
                                              onClick={() => remove(name)}
                                              style={{
                                                fontSize: 18,
                                                color: "#ff4d4f",
                                                cursor: "pointer",
                                              }}
                                            />
                                          )}
                                        </div>
                                      );
                                    }}
                                  </Form.Item>
                                </Form.Item>
                              </Col>
                            </Row>
                          ))}
                        </>
                      )}
                    </Form.List>

                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <AntdButton
                        type="primary"
                        size="small"
                        className="custom-btn"
                        htmlType="submit"
                        loading={addMemberSubmitting}
                        style={{ width: 80, height: 36 }}
                      >
                        Save
                      </AntdButton>
                      <AntdButton
                        size="small"
                        onClick={() => {
                          setAddingMember(false);
                          addMemberFormInstance.resetFields();
                        }}
                        style={{ width: 80, height: 36, borderRadius: "12px" }}
                      >
                        Cancel
                      </AntdButton>
                    </div>
                  </Form>
                </Spin>
              </div>
            )}

            {/* Members List */}
            {!membersModalProject.members?.length ? (
              <div
                style={{ textAlign: "center", color: "#bfbfbf", padding: 32 }}
              >
                No members assigned to this project
              </div>
            ) : (
              <div
                style={{ maxHeight: 380, overflowY: "auto", paddingRight: 4 }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                  }}
                >
                  {membersModalProject.members.map((m, i) => {
                    const colors = [
                      "#4f46e5",
                      "#0891b2",
                      "#059669",
                      "#d97706",
                      "#dc2626",
                      "#7c3aed",
                    ];
                    return (
                      <div
                        key={m.projectMemberId ?? m.employeeId}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "10px 12px",
                          borderRadius: 8,
                          background: "#fafafa",
                          border: "1px solid #f0f0f0",
                        }}
                      >
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: "50%",
                            background: colors[i % colors.length],
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: 14,
                            flexShrink: 0,
                          }}
                        >
                          {(m.employeeName ||
                            `E${m.employeeId}`)[0].toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: 13,
                              color: "#262626",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {toTitleCase(m.employeeName) ||
                              `Employee #${m.employeeId}`}
                          </div>
                          {(m.roleName || m.projectRoleId) && (
                            <div
                              style={{
                                fontSize: 11,
                                color: "#8c8c8c",
                                marginTop: 1,
                              }}
                            >
                              {m.roleName || `Role #${m.projectRoleId}`}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ADD CONTACT MODAL */}
      <AddEditContactModal
        visible={addContactModalOpen}
        onCancel={() => setAddContactModalOpen(false)}
        onSuccess={(newContact) => {
          if (newContact?.contactId) {
            form.setFieldValue("contactId", newContact.contactId);
          }
        }}
        industryId={industryId}
        lockContactType={
          industryType?.toLowerCase() === "goods" ? "customer" : "client"
        }
      />

      <ProjectAttachmentsModal
        projectId={attachmentProjectId}
        open={isAttachmentOpen}
        onClose={() => {
          setIsAttachmentOpen(false);
          // Refresh count if closed from within the edit modal
          if (
            editingProject &&
            attachmentProjectId === editingProject.projectId
          ) {
            instance
              .get(`/ProjectAttachment/project/${editingProject.projectId}`)
              .then(({ data }) => {
                const list = Array.isArray(data) ? data : data?.data || [];
                setEditAttachmentCount(list.length);
              })
              .catch(() => {});
          }
          setAttachmentProjectId(null);
        }}
        addFileList={addFileList}
        setAddFileList={setAddFileList}
        editFileList={editFileList}
        setEditFileList={setEditFileList}
      />
    </>
  );
};

export default ProjectPage;
