import React, { useEffect, useState, useRef } from "react";
import {
  Modal,
  Button,
  Form,
  Input, Popover,
  Button as AntdButton,
  Dropdown,
  notification,
  Row,
  Col,
  Select,
  Tooltip,
  Popconfirm,
  DatePicker,
  Checkbox,
  Tag,
  Tabs,
  Spin,
  Empty,
  Typography,
  Space,
} from "antd";
import {
  EditOutlined,
  EyeOutlined,
  UserOutlined,
  SwapOutlined,
  TableOutlined,
  AppstoreOutlined,
  TeamOutlined,
  UploadOutlined,
  CalendarOutlined,
  DownOutlined,
  UpOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  CheckOutlined,
  HistoryOutlined,
  MoreOutlined,
  EllipsisOutlined,
  SearchOutlined,
  PlusCircleOutlined,
  FacebookFilled,
} from "@ant-design/icons";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import { useNavigate } from "react-router-dom";
import FaceDetectModal from "../../layout/FaceDetectModal";
// import LeadNameWithContacts from "./LeadNameWithContacts";

import Main from "../../layout/Main";
import instance from "../../Axios";
import useLeadStatusUpdate from "./useLeadStatusUpdate";
import useUpdateFollowup from "./useUpdateFollowup";
import LeadsKanban from "./LeadsKanban";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import LeadSourceSelect from "./LeadSourceSelect";
import LeadStatusSelect from "./LeadStatusSelect";
import EmployeeSelect from "./EmployeeSelect";
import {
  getPhoneInputHandlers,
  getEmailInputHandlers,
} from "../../utils/fieldValidators";
import BulkUploadModal from "../../utils/BulkUploadModal";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import timezone from "dayjs/plugin/timezone";
import { useLeadView } from "./LeadTab";
import { resetLayout } from "../../utils/resetLayout";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";
import FacebookLeadConnect from "./FacebookLeadConnect";


dayjs.extend(utc);
dayjs.extend(timezone);

const { Option } = Select;
const { TextArea } = Input;
const { Text } = Typography;

const DYNAMIC_FIELDS_VISIBLE_LIMIT = 15;

const LEAD_FIELD_NAME_TO_COLUMN_KEY = {
  LeadName: "leadName",
  Email: "email",
  PhoneNumber: "phoneNumber",
  NextFollowupDate: "nextFollowup",
  AssignedToEmployeeId: "assignedTo",
  LeadStatusId: "status",
  LeadSourceId: "leadSource",
  Notes: "notes",
};
const LEAD_STATIC_MIDDLE_KEYS = [
  "leadName", "email", "phoneNumber", "nextFollowup", "assignedTo", "status", "notes", "leadSource",
];

const getLeadTimelineIcon = (eventType = "") => {
  const a = (eventType || "").toLowerCase();
  if (a.includes("updat") || a.includes("edit"))
    return <EditOutlined style={{ color: "#1890FF", fontSize: 13 }} />;
  if (a.includes("creat"))
    return <PlusCircleOutlined style={{ color: "#52C41A", fontSize: 13 }} />;
  if (a.includes("delet"))
    return <DeleteOutlined style={{ color: "#FF4D4F", fontSize: 13 }} />;
  if (a.includes("status"))
    return <CheckOutlined style={{ color: "#722ED1", fontSize: 13 }} />;
  if (a.includes("follow"))
    return <CalendarOutlined style={{ color: "#FA8C16", fontSize: 13 }} />;
  if (a.includes("assign"))
    return <TeamOutlined style={{ color: "#13C2C2", fontSize: 13 }} />;
  if (a.includes("note"))
    return <InfoCircleOutlined style={{ color: "#FAAD14", fontSize: 13 }} />;
  return <HistoryOutlined style={{ color: "#8C8C8C", fontSize: 13 }} />;
};

const groupLeadTimeline = (data) =>
  data.reduce((acc, item) => {
    const date =
      item.createdAt ?? item.eventDate ?? item.date ?? item.timestamp ?? null;
    const label = date
      ? dayjs.utc(date).tz("Asia/Kolkata").format("MMM DD, YYYY")
      : "Unknown Date";
    if (!acc[label]) acc[label] = [];
    acc[label].push(item);
    return acc;
  }, {});

const LeadNameWithContacts = ({ text, record, industryId, industryType, isConverted }) => {
  const [contactType, setContactType] = useState(null); // "Customer" | "Client" | null
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  const fetchContactType = async () => {
    if (fetched || !isConverted) return; // only fetch if already converted
    try {
      setLoading(true);
      // ✅ Only call the ONE relevant API based on industryType
      const type = industryType?.toLowerCase() === "service" ? "client" : "customer";
      const res = await instance.get(`/Contact/by-supplier/${industryId}/${type}`);
      const contacts = Array.isArray(res.data) ? res.data : res.data?.data || [];

      const matched = contacts.some(
        (c) =>
          (record.phoneNumber && c.phoneNumber === record.phoneNumber) ||
          (record.email && c.email?.toLowerCase() === record.email?.toLowerCase())
      );

      if (matched) {
        setContactType(industryType?.toLowerCase() === "service" ? "Client" : "Customer");
      }
      setFetched(true);
    } catch (err) {
      console.error("Failed to fetch contact type", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContactType();
  }, [isConverted]); // re-run if isConverted flips to true

  const getInitial = (name = "") => name.trim().charAt(0).toUpperCase() || "?";

  // ✅ Show green dot if isConverted prop is true (instant, no API wait)
  const hasConverted = isConverted;

  const popoverContent = (
    <div style={{ fontSize: 13 }}>
      {loading
        ? "Loading..."
        : hasConverted
          ? (contactType || (industryType?.toLowerCase() === "service" ? "Client" : "Customer"))
          : "Not yet converted"}
    </div>
  );

  return (
    <Popover content={popoverContent} trigger="hover" placement="rightTop">
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
        <span style={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
          <span
            style={{
              width: 28, height: 28, borderRadius: "50%", background: "#e0e0e0",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              fontWeight: 700, fontSize: 13, color: "#555",
            }}
          >
            {getInitial(text)}
          </span>
          {hasConverted && (
            <span
              style={{
                position: "absolute", bottom: 1, right: 0,
                width: 8, height: 8, borderRadius: "50%",
                background: "#52c41a", border: "1.5px solid #fff",
              }}
            />
          )}
        </span>
        <span className="font-medium" style={{ color: "#262626" }}>{text || "-"}</span>
      </span>
    </Popover>
  );
};

const LeadPage = () => {
  // ── Server-side pagination: store only current page + total ─────
  const [leadsData, setLeadsData] = useState([]);   // current page records
  const [totalRecords, setTotalRecords] = useState(0);    // from API totalRecords

  // ── Full cache for client-side column filters ────────────────────
  // NOTE: when column filters are active we fetch all & filter client-side.
  // When no filters, we use server pagination.
  const [allLeadsCache, setAllLeadsCache] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [clientFilterActive, setClientFilterActive] = useState(false);

  const [industries, setIndustries] = useState([]);
  const [formFields, setFormFields] = useState({ basicFields: [], dynamicFields: [] });
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [statusOptions, setStatusOptions] = useState([]);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const { confirmLoading, updateStatus } = useLeadStatusUpdate(setAllLeadsCache);
  const [followupSaveLoading, setFollowupSaveLoading] = useState(false);
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [employeeSearchLoading, setEmployeeSearchLoading] = useState(false);
  const [allEmployees, setAllEmployees] = useState([]);
  const [allEmployeesLoading, setAllEmployeesLoading] = useState(false);
  const industryType = localStorage.getItem("industryType")
  // const [viewMode, setViewMode]           = useState("table");
  const { viewMode, setViewMode } = useLeadView();
  const [saveLoading, setSaveLoading] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [showViewAdditional, setShowViewAdditional] = useState(false);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [contactTypes, setContactTypes] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmType, setConfirmType] = useState(null);
  // const [settingsPopoverOpen, setSettingsPopoverOpen] = useState(false);
  const [kanbanLeads, setKanbanLeads] = useState([]);
  const [kanbanLoading, setKanbanLoading] = useState(false);
  // ── Screen access check ──────────────────────────────────────────
const accessibleScreens = JSON.parse(localStorage.getItem("screenAccesses") || "[]");
const hasSalesAccess = accessibleScreens.some((s) => s.screenId === 9);
const hasContactsAccess = accessibleScreens.some((s) => s.screenId === 3);

const accessibleFeatures = JSON.parse(localStorage.getItem("featureAccesses") || "[]");
const hasLeadFeature = accessibleFeatures.some((f) => f.featureId === 1);
const hideBulkUploadForLead = hasLeadFeature; // scoped to this featureId only
const [fbConnectOpen, setFbConnectOpen] = useState(false);


  const getFieldValidationRules = (field) => {
    const name = (field.fieldName || field.fieldCode || "").toLowerCase();
    const rules = field.isRequired
      ? [{ required: true, message: `Please enter ${field.fieldName}` }]
      : [];

    if (
      name.includes("name") || name.includes("city") ||
      name.includes("state") || name.includes("country") ||
      name.includes("industry") || name.includes("type")
    ) {
      rules.push({
        pattern: /^[A-Za-z\s.\-']+$/,
        message: `${field.fieldName} must contain letters only`,
      });
    } else if (name.includes("phone") || name.includes("mobile") || name.includes("contact")) {
      rules.push({ pattern: /^[0-9]{10}$/, message: "Enter a valid 10-digit phone number" });
    } else if (name.includes("email")) {
      rules.push({
        pattern: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
        message: "Enter a valid email address",
      });
    } else if (name.includes("website") || name.includes("url") || name.includes("link")) {
      rules.push({ type: "url", message: "Enter a valid URL (e.g. https://example.com)" });
    } else if (name.includes("pincode") || name.includes("zip") || name.includes("postal")) {
      rules.push({ pattern: /^[0-9]{4,10}$/, message: "Enter a valid pincode" });
    } else if (
      field.dataTypeId === 4 || field.dataTypeId === 10 || field.dataTypeId === 13 ||
      name.includes("amount") || name.includes("price") || name.includes("qty") ||
      name.includes("quantity") || name.includes("count") || name.includes("number") ||
      name.includes("age") || name.includes("year") || name.includes("salary")
    ) {
      rules.push({ pattern: /^[0-9]+(\.[0-9]+)?$/, message: `${field.fieldName} must be a number` });
    }
    return rules;
  };

  const blockNonAlpha = (e) => { if (!/[A-Za-z\s.\-']/.test(e.key) && !["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault(); };
  const blockNonNumeric = (e) => { if (!/[0-9]/.test(e.key) && !["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault(); };

  const [columnFilters, setColumnFilters] = useState({});

  const roleName = localStorage.getItem("roleName");
  const isAdmin = roleName === "Admin";

  const [timelineData, setTimelineData] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [activeViewTab, setActiveViewTab] = useState("details");
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);

  const searchInputRef = useRef(null);

  const STATIC_COLUMNS = [
    { key: "sno", label: "S.No", alwaysVisible: true },
    { key: "leadName", label: "Lead Name", alwaysVisible: false },
    { key: "email", label: "Email", alwaysVisible: false },
    { key: "phoneNumber", label: "Phone", alwaysVisible: false },
    { key: "nextFollowup", label: "Next Follow-up", alwaysVisible: false },
    { key: "assignedTo", label: "Assigned To", alwaysVisible: false },
    { key: "status", label: "Status", alwaysVisible: false },
    { key: "leadSource", label: "Lead Source", alwaysVisible: false }, // ✅ Add this
    { key: "notes", label: "Notes", alwaysVisible: false },
    { key: "actions", label: "Actions", alwaysVisible: true },
  ];

  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [isBulkAssignModalOpen, setIsBulkAssignModalOpen] = useState(false);
  const [bulkAssignEmployee, setBulkAssignEmployee] = useState(null);
  const [bulkAssignLoading, setBulkAssignLoading] = useState(false);
  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState(null);
  const [bulkStatusLoading, setBulkStatusLoading] = useState(false);
  const [selectAllPages, setSelectAllPages] = useState(false);

  const loginEmployeeId = Number(localStorage.getItem("employeeId"));
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [followupForm] = Form.useForm();

  const navigate = useNavigate();
  const [form] = Form.useForm();
  const industryId = Number(localStorage.getItem("industryId")) || 1;

  const [validating, setValidating] = useState({ email: false, phone: false });
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [emailChecked, setEmailChecked] = useState(false);
  const [phoneChecked, setPhoneChecked] = useState(false);
  const [leadStatuses, setLeadStatuses] = useState([]);
  const [convertedLeadIds, setConvertedLeadIds] = useState(new Set());


  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    pageSizeOptions: ["10", "20", "50", "100"],
  });

  const DATA_TYPE_MAP = {
    1: "text", 2: "text", 3: "text", 4: "number", 5: "email",
    6: "tel", 7: "url", 8: "textarea", 9: "text", 10: "number",
    11: "dropdown", 12: "date", 13: "number",
  };

  const fetchKanbanLeads = async () => {
    try {
      setKanbanLoading(true);
      const response = await instance.get(`/LeadDynamic/industry/${industryId}`);
      const responseData = response.data;
      const leadArray = Array.isArray(responseData) ? responseData : responseData.data || [];
      const transformed = transformLeads(leadArray);
      setKanbanLeads(transformed);
    } catch (error) {
      console.error("Error fetching kanban leads:", error);
      setKanbanLeads([]);
    } finally {
      setKanbanLoading(false);
    }
  };

  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "lead",
      onSuccess: async () => {
        setVisibleColumns(STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}));
        setDynamicVisibleColumns(
          (formFields.dynamicFields || []).reduce((acc, f) => ({ ...acc, [f.fieldCode]: true }), {})
        );
        await fetchColumnOrder();
        showSuccessToast("Layout reset to default");
      },
      onError: () => showErrorToast("Failed to reset layout"),
    });
  };

  const bulkCheckConversions = async (leads) => {
  try {
    // ✅ Only call customer OR client, never both
    const type = industryType?.toLowerCase() === "service" ? "client" : "customer";
    const res = await instance.get(`/Contact/by-supplier/${industryId}/${type}`);
    const contacts = Array.isArray(res.data) ? res.data : res.data?.data || [];

    const convertedIds = new Set();
    leads.forEach((lead) => {
      const matched = contacts.some(
        (c) =>
          (lead.phoneNumber && c.phoneNumber === lead.phoneNumber) ||
          (lead.email && c.email?.toLowerCase() === lead.email?.toLowerCase())
      );
      if (matched) convertedIds.add(lead.leadId);
    });

    setConvertedLeadIds(convertedIds);

    return leads.map((lead) => ({
      ...lead,
      isConverted: convertedIds.has(lead.leadId),
    }));
  } catch (err) {
    console.error("bulkCheckConversions failed:", err);
    return leads;
  }
};
  // ────────────────────────────────────────────────────────────────
  //  applyColumnFilters (client-side, used when filters are active)
  // ────────────────────────────────────────────────────────────────
  const applyColumnFilters = (data, filters) => {
    let result = [...data];
    if (filters.leadName)
      result = result.filter((r) => r.leadName?.toLowerCase().includes(filters.leadName.toLowerCase()));
    if (filters.email)
      result = result.filter((r) => r.email?.toLowerCase().includes(filters.email.toLowerCase()));
    if (filters.phoneNumber)
      result = result.filter((r) => r.phoneNumber?.toLowerCase().includes(filters.phoneNumber.toLowerCase()));
    if (filters.employeeName)
      result = result.filter((r) => r.employeeName?.toLowerCase().includes(filters.employeeName.toLowerCase()));
    if (filters.notes)
      result = result.filter((r) => r.notes?.toLowerCase().includes(filters.notes.toLowerCase()));
    if (filters.nextFollowupDate)
      result = result.filter((r) =>
        r.nextFollowupDate && dayjs(r.nextFollowupDate).format("YYYY-MM-DD") === filters.nextFollowupDate
      );
    if (filters.leadStatusIds?.length)
      result = result.filter((r) => filters.leadStatusIds.includes(r.leadStatusId));
    return result;
  };

  // ── column search filter dropdown ───────────────────────────────
  const getColumnSearchProps = (dataIndex) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
      <div style={{ padding: 8, minWidth: 200 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          ref={searchInputRef}
          placeholder={`Search ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
          onPressEnter={() => handleColumnFilter(dataIndex, selectedKeys[0], confirm)}
          style={{ marginBottom: 8, display: "block" }}
        />
        <Space>
          <AntdButton type="primary" icon={<SearchOutlined />} size="small"
            onClick={() => handleColumnFilter(dataIndex, selectedKeys[0], confirm)}
            style={{ width: 90 }}>Search</AntdButton>
          <AntdButton size="small"
            onClick={() => {
              clearFilters?.();
              confirm();
              handleColumnFilter(dataIndex, undefined, confirm);
            }}
            style={{ width: 90 }}>Reset</AntdButton>
          <AntdButton type="primary" size="small" onClick={close}>Close</AntdButton>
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

  // When a column filter fires → load all records then filter client-side
  const handleColumnFilter = async (dataIndex, value, confirm) => {
    confirm?.();
    const newFilters = { ...columnFilters };
    if (value) newFilters[dataIndex] = value;
    else delete newFilters[dataIndex];
    setColumnFilters(newFilters);

    const hasActiveFilters = Object.keys(newFilters).length > 0;
    setClientFilterActive(hasActiveFilters);

    if (!hasActiveFilters) {
      // Go back to normal server pagination
      setFilteredLeads([]);
      fetchLeads(1, pagination.pageSize, searchText);
      return;
    }

    // Fetch all records once for client-side filtering
    try {
      setLoading(true);
      const loginEmpId = Number(localStorage.getItem("employeeId"));
      const role = localStorage.getItem("roleName");
      const params = { pageNumber: 1, pageSize: 99999 };
      let response;
      if (role === "Admin") {
        response = await instance.get(`/LeadDynamic/all/${industryId}`, { params });
      } else {
        response = await instance.get(`/LeadDynamic/employee/${loginEmpId}`, { params });
      }
      const responseData = response.data;
      const leadArray = Array.isArray(responseData) ? responseData : responseData.data || [];


      const transformed = transformLeads(leadArray);
      const withConversion = await bulkCheckConversions(transformed);
      setLeadsData(withConversion);
      setTotalRecords(totalFromApi);

      setAllLeadsCache(transformed);
      const filtered = applyColumnFilters(transformed, newFilters);
      setFilteredLeads(filtered);
      setPagination((prev) => ({ ...prev, current: 1, total: filtered.length }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === "kanban") {
      fetchKanbanLeads();
    }
  }, [viewMode]);

  // const handleLeadValidate = async (file) => {
  //   try {
  //     await handleLeadBulkUpload(file);
  //     // If upload succeeded with no errors, return success so modal proceeds
  //     return { success: true, totalRows: 0, errors: [] };
  //   } catch (err) {
  //     if (err.validationResult) {
  //       return err.validationResult; // show error table in modal
  //     }
  //     throw err; // real network/server error
  //   }
  // };

  // const handleLeadValidate = async (file) => {
  //   const formData = new FormData();
  //   formData.append("file", file);

  //   const res = await instance.post(
  //     `/LeadContactBulk/validate/${industryId}`,
  //     formData,
  //     {
  //       headers: {
  //         "Content-Type": "multipart/form-data",
  //       },
  //     }
  //   );

  //   return res.data;
  // };

  // ────────────────────────────────────────────────────────────────
  //  transformLeads — normalise API response
  // ────────────────────────────────────────────────────────────────
  const transformLeads = (leadArray) =>
    leadArray.map((item) => {
      const d = item.lead || item.leadRead || item;
      return {
        leadId: d.leadId,
        industryId: d.industryId,
        assignedToEmployeeId: d.assignedToEmployeeId,
        employeeName: d.employeeName,
        leadName: d.leadName,
        companyName: d.companyName,
        email: d.email,
        phoneNumber: d.phoneNumber,
        leadSourceId: d.leadSourceId || null,
        leadSourceName: d.leadSourceName || "", // ✅ ADD THIS
        leadStatusId: d.leadStatusId,
        leadStatusName: d.leadStatusName,
        leadPriorityId: d.leadPriorityId,
        leadPriorityName: d.leadPriorityName,
        leadStatus: d.leadStatus,
        priority: d.priority,
        nextFollowupDate: d.nextFollowupDate,
        notes: d.notes,
        leadRequirement: d.leadRequirement || "",
        isActive: d.isActive ?? true,
        createdAt: d.createdAt,
        createdBy: d.createdBy,
        createdDate: d.createdDate,
        modifiedDate: d.modifiedDate,
        modifiedBy: d.modifiedBy,
        fields: Array.isArray(item.fields) ? item.fields : [],
        isConverted: d.isConverted ?? false,
      };
    });

  const confirmConvertToInvoice = async () => {
    try {
      setActionLoading(true);
      await handleConvertToInvoice(selectedRecord);
      setConfirmVisible(false);
      setSelectedRecord(null);
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
      setSelectedRecord(null);
    }
  };

  const confirmConvertToContact = async () => {
    try {
      setActionLoading(true);
      await handleConvertToContact(selectedRecord);
      setConfirmVisible(false);
      setSelectedRecord(null);
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const fetchTimeline = async (leadId) => {
    if (!leadId) return;
    setTimelineLoading(true);
    setTimelineData([]);
    try {
      const res = await instance.get(`/LeadTimeline/lead/${leadId}/${industryId}`);
      const data = res.data;
      const list = Array.isArray(data) ? data
        : Array.isArray(data?.data) ? data.data
          : Array.isArray(data?.result) ? data.result : [];
      const sorted = [...list].sort((a, b) => {
        const dA = new Date(a.createdAt ?? a.eventDate ?? a.date ?? 0);
        const dB = new Date(b.createdAt ?? b.eventDate ?? b.date ?? 0);
        return dB - dA;
      });
      setTimelineData(sorted);
    } catch (err) {
      console.warn("fetchTimeline failed:", err?.response?.status, err?.message);
      setTimelineData([]);
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleLeadBulkUpload = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await instance.post(
        `/LeadContactBulk/upload-excel?industryId=${industryId}&employeeId=${loginEmployeeId}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      if (!res?.data?.success) throw new Error(res?.data?.message || "Upload failed");
      // showSuccessToast("Leads uploaded successfully");
      await fetchFormFields();
      await fetchColumnOrder();
      fetchLeads(1, pagination.pageSize, searchText);
    } catch (err) {
      return Promise.reject(err);
    }
  };
  const handleDelete = async (record) => {
    try {
      await instance.delete(`/LeadDynamic/${record.leadId}/Inactive`);
      showSuccessToast("Lead deleted successfully");
      fetchLeads(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Failed to delete lead");
    }
  };

  const fetchFormFields = async () => {
    try {
      const response = await instance.get(`/LeadFieldForm/industry/${industryId}`);
      setFormFields(response.data);
    } catch (error) {
      notification.error({ message: "Failed to fetch form fields", description: error.message });
    }
  };

  const onStatusSelect = (value, record) => {
    setPendingStatus({ value, record });
    setConfirmType("status");
    setConfirmVisible(true);
  };

  const confirmStatusChange = async () => {
    await updateStatus(pendingStatus, () => {
      const statusLabel = statusOptions.find((s) => s.value === pendingStatus?.value)?.label;
      const updater = (prev) =>
        prev.map((lead) =>
          lead.leadId === pendingStatus?.record?.leadId
            ? { ...lead, leadStatusId: pendingStatus.value, leadStatusName: statusLabel }
            : lead
        );
      setLeadsData(updater);
      setAllLeadsCache(updater);
      setFilteredLeads(updater);
      setConfirmVisible(false);
      setPendingStatus(null);
    });
  };

  const fetchEmployees = async (search = "") => {
    try {
      setEmployeeSearchLoading(true);
      const res = await instance.get(`/Employee/search`, {
        params: { industryId, employeeName: search },
      });
      const options = (res.data || []).map((item) => ({
        label: item.employeeName,
        value: item.employeeId,
      }));
      setEmployeeOptions(options);
    } catch (err) {
      console.error("Failed to fetch employees", err);
    } finally {
      setEmployeeSearchLoading(false);
    }
  };

  const fetchStatuses = async () => {
    try {
      const res = await instance.get(`/LeadStatus/industry/${industryId}`);
      setLeadStatuses(res.data || []);
      setStatusOptions(res.data.map((s) => ({ label: s.leadStatusName, value: s.leadStatusId })));
    } catch (err) {
      console.error("Failed to fetch statuses", err);
    }
  };

  useEffect(() => { fetchStatuses(); }, []);

  useEffect(() => {
    const fetchContactTypes = async () => {
      const res = await instance.get(`/ContactType/by-industry/${industryId}`);
      setContactTypes(res.data || []);
    };
    if (industryId) fetchContactTypes();
  }, [industryId]);

  // ────────────────────────────────────────────────────────────────
  //  fetchLeads — SERVER-SIDE pagination
  //  When column filters are active, we skip this and use client cache
  // ────────────────────────────────────────────────────────────────
  const fetchLeads = async (page = 1, pageSize = pagination.pageSize, search = "") => {
    if (clientFilterActive) return; // don't override client-filter mode
    try {
      setLoading(true);
      const loginEmpId = Number(localStorage.getItem("employeeId"));
      const role = localStorage.getItem("roleName");

      // ✅ Server-side pagination — request only one page
      const params = {
        pageNumber: page,
        pageSize,
        ...(search?.trim() ? { search } : {}),
      };

     
      let response;
      if (role === "Admin") {
        response = await instance.get(`/LeadDynamic/all/${industryId}`, { params });
      } else {
        response = await instance.get(`/LeadDynamic/employee/${loginEmpId}`, { params });
      }

      console.log("Sent params:", params); // ← ADD
      const responseData = response.data;
      const totalFromApi = responseData.totalRecords ?? responseData.total ?? 0;
      const leadArray = Array.isArray(responseData) ? responseData : responseData.data || [];
      console.log("Records actually returned:", leadArray.length, "Total reported:", totalFromApi); // ← ADD

      const transformed = transformLeads(leadArray);
      const withConversion = await bulkCheckConversions(transformed); // ← add this
      setLeadsData(withConversion);                                   // ← use withConversion
      setTotalRecords(totalFromApi);
      setPagination((prev) => ({ ...prev, current: page, pageSize, total: totalFromApi }));
    } catch (error) {
      console.error("Error fetching leads:", error);
      setLeadsData([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  };


  const checkIfLeadConverted = async (record) => {
  try {
    // ✅ One API only
    const type = industryType?.toLowerCase() === "service" ? "client" : "customer";
    const res = await instance.get(`/Contact/by-supplier/${industryId}/${type}`);
    const contacts = Array.isArray(res.data) ? res.data : res.data?.data || [];

    return contacts.some(
      (c) =>
        (record.phoneNumber && c.phoneNumber === record.phoneNumber) ||
        (record.email && c.email?.toLowerCase() === record.email?.toLowerCase())
    );
  } catch (err) {
    console.error("Conversion check failed:", err);
    return false;
  }
};

  const handlePageChange = (page, pageSize) => {
    if (clientFilterActive) {
      // client-side: just update page cursor
      setPagination((prev) => ({ ...prev, current: page, pageSize }));
    } else {
      fetchLeads(page, pageSize, searchText);
    }
  };

  const openFollowupModal = (record) => {
    setSelectedRecord(record);
    followupForm.setFieldsValue({
      notes: record?.notes || "",
      followupDateTime: record?.nextFollowupDate ? dayjs(record.nextFollowupDate) : null,
    });
    setIsFollowupModalOpen(true);
  };

  const handleFollowupSave = async () => {
    try {
      setFollowupSaveLoading(true);
      const values = await followupForm.validateFields();
      const combinedDateTime = dayjs(values.followupDateTime).format("YYYY-MM-DDTHH:mm:ss");
      const payload = { nextFollowupDate: combinedDateTime, notes: values.notes, modifiedBy: loginEmployeeId };
      const leadId = selectedRecord?.leadId;
      if (!leadId) return;
      await instance.put(`/Lead/${leadId}/followup`, payload);
      showSuccessToast("Follow-up updated successfully");
      setIsFollowupModalOpen(false);
      followupForm.resetFields();
      fetchLeads(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Failed to update follow-up");
    } finally {
      setFollowupSaveLoading(false);
    }
  };

  const validateEmailUnique = async (email) => {
    if (!email?.trim()) return;

    setValidating((prev) => ({ ...prev, email: true }));
    setEmailChecked(false);

    try {
      const res = await instance.get(
        `/LeadDynamic/industry/${industryId}`
      );

      const leads = Array.isArray(res.data)
        ? res.data
        : res.data.data || [];

      const exists = leads.some((item) => {
        const lead = item.lead || item;

        // Skip current editing record
        if (editingLead && lead.leadId === editingLead.leadId) {
          return false;
        }

        return (
          lead.email?.toLowerCase().trim() ===
          email.toLowerCase().trim()
        );
      });

      if (exists) {
        setEmailError("Email already exists");
        form.setFields([
          {
            name: "email",
            errors: ["Email already exists"],
          },
        ]);
        setEmailChecked(false);
        return;
      }

      setEmailError("");
      setEmailChecked(true);

      form.setFields([
        {
          name: "email",
          errors: [],
        },
      ]);
    } catch (err) {
      console.error("Email validation failed:", err);
    } finally {
      setValidating((prev) => ({ ...prev, email: false }));
    }
  };

  const validatePhoneUnique = async (phone) => {
    if (!phone?.trim()) return;

    setValidating((prev) => ({ ...prev, phone: true }));
    setPhoneChecked(false);

    try {
      const res = await instance.get(
        `/LeadDynamic/industry/${industryId}`
      );

      const leads = Array.isArray(res.data)
        ? res.data
        : res.data.data || [];

      const exists = leads.some((item) => {
        const lead = item.lead || item;

        // Skip current editing record
        if (editingLead && lead.leadId === editingLead.leadId) {
          return false;
        }

        return lead.phoneNumber?.trim() === phone.trim();
      });

      if (exists) {
        setPhoneError("Phone number already exists.");
        form.setFields([
          {
            name: "phoneNumber",
            errors: ["Phone number already exists."],
          },
        ]);
        setPhoneChecked(false);
        return;
      }

      setPhoneError("");
      setPhoneChecked(true);

      form.setFields([
        {
          name: "phoneNumber",
          errors: [],
        },
      ]);
    } catch (err) {
      console.error("Phone validation failed:", err);
    } finally {
      setValidating((prev) => ({ ...prev, phone: false }));
    }
  };



  const fetchIndustries = async () => {
    try {
      const response = await instance.get("/Industry");
      setIndustries(response.data);
    } catch (error) {
      notification.error({ message: "Failed to fetch industries", description: error.message });
    }
  };

  const fetchAllEmployees = async () => {
    setAllEmployeesLoading(true);
    try {
      const res = await instance.get("/EmployeeDynamic/paged", {
        params: { industryId, PageSize: 1000 },
      });
      setAllEmployees((res.data?.data || []).map((item) => item.employeeRead));
    } catch {
      showErrorToast("Failed to fetch employees");
    } finally {
      setAllEmployeesLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!clientFilterActive) fetchLeads(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const init = async () => {
      await fetchFormFields();   // ← wait for dynamic fields first
      await fetchColumnOrder();  // ← then build column order with dynamic fields available
      fetchIndustries();
      fetchAllEmployees();
      fetchLeads(1, pagination.pageSize, "");
    };
    init();
  }, []);

  const getAllDynamicFields = () => formFields.dynamicFields || [];

  const renderDynamicField = (field) => {
    const inputType = DATA_TYPE_MAP[field.dataTypeId] || "text";
    const displayLabel = field.fieldName || field.fieldCode;
    const name = (field.fieldName || field.fieldCode || "").toLowerCase();

    const isNameLike =
      name.includes("name") || name.includes("city") || name.includes("state") ||
      name.includes("country") || name.includes("industry") || name.includes("type");
    const isNumericLike =
      field.dataTypeId === 4 || field.dataTypeId === 10 || field.dataTypeId === 13 ||
      name.includes("amount") || name.includes("price") || name.includes("qty") ||
      name.includes("quantity") || name.includes("count") || name.includes("age") ||
      name.includes("year") || name.includes("salary") || name.includes("pincode") ||
      name.includes("zip") || name.includes("postal") || name.includes("phone") ||
      name.includes("mobile");

    const keyDownHandler = isNameLike ? blockNonAlpha : isNumericLike ? blockNonNumeric : undefined;

    if (inputType === "textarea")
      return <TextArea rows={3} placeholder={`Enter ${displayLabel}`} />;
    if (inputType === "date")
      return <DatePicker format="YYYY-MM-DD" style={{ width: "100%" }} placeholder={`Select ${displayLabel}`} />;
    if (inputType === "dropdown" && field.options?.length > 0)
      return (
        <Select placeholder={`Select ${displayLabel}`}>
          {field.options.map((opt, idx) => (
            <Option key={idx} value={opt.value}>{opt.label}</Option>
          ))}
        </Select>
      );
    if (inputType === "number")
      return <Input type="number" placeholder={`Enter ${displayLabel}`} onKeyDown={blockNonNumeric} />;
    return <Input type={inputType} placeholder={`Enter ${displayLabel}`} onKeyDown={keyDownHandler} />;
  };

  const handleAdd = () => {
    form.resetFields();
    setEditingLead(null);
    setIsViewMode(false);
    setShowMoreFields(false);
    setShowAllDynamicFields(false);
    setEmailChecked(false); setPhoneChecked(false);
    setEmailError(""); setPhoneError("");
    if (!isAdmin) form.setFieldsValue({ assignedToEmployeeId: loginEmployeeId });
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingLead(record);
    setIsViewMode(false);
    setShowMoreFields(false);
    setShowAllDynamicFields(false);
    setEmailChecked(false); setPhoneChecked(false);
    setEmailError(""); setPhoneError("");

    const formValues = {
      leadName: record.leadName,
      companyName: record.companyName,
      email: record.email,
      phoneNumber: record.phoneNumber,
      assignedToEmployeeId: isAdmin ? record.assignedToEmployeeId : loginEmployeeId,
      leadSourceId: record.leadSourceId,
      leadStatusId: record.leadStatusId,
      leadPriorityId: record.leadPriorityId,
      nextFollowupDate: record.nextFollowupDate ? dayjs(record.nextFollowupDate) : null,
      notes: record.notes || "",
      leadRequirement: record.leadRequirement || "",
    };

    if (Array.isArray(record.fields)) {
      record.fields.forEach((field) => {
        const fieldDef = formFields.dynamicFields.find((f) => f.leadFieldId === field.leadFieldId);
        if (fieldDef?.dataTypeId === 12 && field.fieldValue) {
          formValues[fieldDef.fieldCode] = dayjs(field.fieldValue);
        } else {
          formValues[fieldDef?.fieldCode] = field.fieldValue;
        }
      });
    }

    form.setFieldsValue(formValues);
    setIsModalOpen(true);
  };

  const handleView = (record) => {
    setEditingLead(record);
    setShowViewAdditional(false);
    setActiveViewTab("details");
    setTimelineData([]);
    setIsViewModalOpen(true);
    fetchTimeline(record.leadId);
  };

  useEffect(() => {
    if (isViewModalOpen && editingLead) {
      const updated = leadsData.find((l) => l.leadId === editingLead.leadId);
      if (updated) setEditingLead(updated);
    }
  }, [leadsData]);

  const handleConvertToContact = async (record) => {
    try {
      setActionLoading(true);

      // Find the correct contactTypeId for Customer or Client
      const targetTypeName =
        industryType?.toLowerCase() === "service" ? "client" : "customer";

      const matchedType = contactTypes.find(
        (c) => c.typeName?.toLowerCase() === targetTypeName
      );
      const contactTypeId = matchedType?.contactTypeId ?? null;

      if (!contactTypeId) {
        showErrorToast("Contact type not configured for this industry.");
        return;
      }

      // Update the lead's contact type to customer/client
      await instance.put(
        `/ContactDynamic/update-contact-type-by-lead/${record.leadId}?contactTypeId=${contactTypeId}`
      );

      showSuccessToast(
        `Lead converted to ${targetTypeName} successfully`
      );

      // Mark the lead as converted locally — no refetch needed
      const updater = (prev) =>
        prev.map((lead) =>
          lead.leadId === record.leadId
            ? { ...lead, isConverted: true }
            : lead
        );
      setLeadsData(updater);
      setAllLeadsCache(updater);
      setFilteredLeads(updater);

    } catch (err) {
      console.error("Conversion failed:", err);
      showErrorToast("Failed to convert lead to contact.");
    } finally {
      setActionLoading(false);
      setConfirmVisible(false);
      setSelectedRecord(null);
    }
  };

  const handleConvertToInvoice = async (record) => {
    try {
      const res = await instance.get(`/Contact/by-industry/${industryId}`);
      const contacts = Array.isArray(res.data) ? res.data : [];
      const matchedContact = contacts.find(
        (c) =>
          (record.phoneNumber && c.phoneNumber === record.phoneNumber) ||
          (record.email && c.email?.toLowerCase() === record.email?.toLowerCase())
      );
      navigate("/app/sales/sales-invoices", {
        state: {
          currentMode: "create",
          prefillContact: {
            contactId: matchedContact?.contactId || null,
            name: record.leadName,
            phoneNumber: record.phoneNumber,
            email: record.email,
          },
        },
      });
    } catch {
      navigate("/app/sales/sales-invoices", {
        state: {
          currentMode: "create",
          prefillContact: { contactId: null, name: record.leadName, phoneNumber: record.phoneNumber, email: record.email },
        },
      });
    }
  };

  const openBulkAssignModal = () => { setBulkAssignEmployee(null); setEmployeeOptions([]); setIsBulkAssignModalOpen(true); };

  const handleBulkAssign = async () => {
    if (!bulkAssignEmployee) { showErrorToast("Please select an employee to assign"); return; }
    try {
      setBulkAssignLoading(true);
      await Promise.all(
        selectedRowKeys.map((leadId) =>
          instance.put(`/Lead/${leadId}/assign`, { assignedToEmployeeId: bulkAssignEmployee })
        )
      );
      const selectedLabel = employeeOptions.find((o) => o.value === bulkAssignEmployee)?.label;
      showSuccessToast(`${selectedRowKeys.length} lead(s) assigned to ${selectedLabel}`);
      setSelectedRowKeys([]); setBulkAssignEmployee(null); setEmployeeOptions([]); setSelectAllPages(false);
      setIsBulkAssignModalOpen(false);
      fetchLeads(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Failed to assign leads. Please try again.");
    } finally {
      setBulkAssignLoading(false);
    }
  };

  const openBulkStatusModal = () => { setBulkStatus(null); setIsBulkStatusModalOpen(true); };

  const handleBulkStatus = async () => {
    if (!bulkStatus) { showErrorToast("Please select a status"); return; }
    try {
      setBulkStatusLoading(true);
      await Promise.all(
        selectedRowKeys.map((leadId) =>
          instance.put(`/Lead/status/${leadId}`, { leadStatusId: bulkStatus })
        )
      );
      const selectedStatusLabel = statusOptions.find((o) => o.value === bulkStatus)?.label;
      showSuccessToast(`${selectedRowKeys.length} lead(s) status updated to ${selectedStatusLabel}`);
      setSelectedRowKeys([]); setBulkStatus(null);
      setIsBulkStatusModalOpen(false);
      fetchLeads(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Failed to update status. Please try again.");
    } finally {
      setBulkStatusLoading(false);
    }
  };

  const newStatus = leadStatuses?.find(
    (s) => s.industryId === industryId && s.leadStatusName?.toLowerCase() === "new"
  );

  const leadContactType = contactTypes?.find(
    (c) => c.industryId === industryId && c.typeName?.toLowerCase() === "lead"
  );

  const onFinish = async (values) => {
    try {
      setSaveLoading(true);
      const payload = {
        industryId,
        assignedToEmployeeId:
          values.assignedToEmployeeId && values.assignedToEmployeeId !== 0
            ? Number(values.assignedToEmployeeId) : null,
        leadSourceId: values.leadSourceId || null,
        leadStatusId: editingLead
          ? (values.leadStatusId || editingLead.leadStatusId)
          : (newStatus?.leadStatusId || null),
        leadName: values.leadName || "",
        companyName: values.companyName || null,
        email: values.email || null,
        phoneNumber: values.phoneNumber || "",
        nextFollowupDate: values.nextFollowupDate
          ? dayjs(values.nextFollowupDate).format("YYYY-MM-DDTHH:mm:ss")
          : null,
        notes: values.notes || "",
        leadRequirement: values.leadRequirement || "",
        createdBy: loginEmployeeId,
        createdAt: dayjs().toISOString(),
        fields: [],
      };

      if (formFields.dynamicFields?.length > 0) {
        payload.fields = formFields.dynamicFields
          .map((field) => {
            const value = values[field.fieldCode];
            if (value === undefined || value === null || value === "") return null;
            return {
              leadFieldId: field.leadFieldId,
              fieldValue: field.dataTypeId === 12 ? dayjs(value).format("YYYY-MM-DD") : String(value),
            };
          })
          .filter(Boolean);
      }

      if (editingLead) {
        await instance.put(`/LeadDynamic/${editingLead.leadId}`, payload);
        showSuccessToast("Lead updated successfully");
      } else {
        const leadResponse = await instance.post("/LeadDynamic", payload);
        const newLeadId = leadResponse.data?.leadId ?? 0;
        try {
          const contactPayload = {
            industryId,
            leadId: newLeadId,
            leadSourceId: values.leadSourceId ? Number(values.leadSourceId) : null,
            contactTypeId: leadContactType?.contactTypeId || null,
            companyName: values.companyName || "",
            billingAddress: "",
            name: values.leadName || "",
            email: values.email || null,
            phoneNumber: values.phoneNumber || "",
            area: "", pincode: "", fields: [],
          };
          await instance.post("/ContactDynamic", contactPayload);
        } catch (contactError) {
          console.warn("Contact creation failed:", contactError?.response?.data ?? contactError.message);
          showErrorToast("Lead created, but contact sync failed.");
        }
        showSuccessToast("Lead added successfully");
      }

      setIsModalOpen(false);
      setEditingLead(null);
      setShowMoreFields(false);
      setShowAllDynamicFields(false);
      form.resetFields();
      // Reset client filter mode and reload from page 1
      setClientFilterActive(false);
      setColumnFilters({});
      setFilteredLeads([]);
      fetchLeads(1, pagination.pageSize, searchText);
    } catch (error) {
      const backendData = error.response?.data;
      if (backendData?.errors && typeof backendData.errors === "object") {
        const fieldsToSet = Object.entries(backendData.errors)
          .filter(([, msg]) => msg !== null && msg !== undefined && msg !== "")
          .map(([fieldName, msg]) => ({
            name: fieldName,
            errors: [typeof msg === "string" ? msg : msg.join(", ")],
          }));
        if (fieldsToSet.length > 0) form.setFields(fieldsToSet);
        return;
      }
      if (typeof backendData === "string") {
        const msg = backendData.toLowerCase();
        if (msg.includes("phone")) form.setFields([{ name: "phoneNumber", errors: [backendData] }]);
        else if (msg.includes("email")) form.setFields([{ name: "email", errors: [backendData] }]);
        else form.setFields([{ name: "employeeName", errors: [backendData] }]);
        return;
      }
    } finally {
      setSaveLoading(false);
    }
  };

  // ── Which records to show in the table ──────────────────────────
  // If client filter is active → slice from filteredLeads
  // Otherwise → leadsData is already the server page
  const displayData = clientFilterActive
    ? filteredLeads.slice(
      (pagination.current - 1) * pagination.pageSize,
      pagination.current * pagination.pageSize
    )
    : leadsData;

  const displayTotal = clientFilterActive ? filteredLeads.length : totalRecords;

  console.log("DEBUG render →", {
    clientFilterActive,
    leadsDataLength: leadsData.length,
    displayDataLength: displayData.length,
    paginationPageSize: pagination.pageSize,
    paginationCurrent: pagination.current,
  });

  const handleSelectAllPages = () => {
    // In server-pagination mode, "select all" selects visible page only
    // In filter mode, select all filtered
    setSelectedRowKeys(displayData.map((l) => l.leadId));
    setSelectAllPages(true);
  };

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys) => { setSelectedRowKeys(keys); setSelectAllPages(false); },
    onSelectAll: (selected) => {
      if (!selected) { setSelectedRowKeys([]); setSelectAllPages(false); }
    },
    preserveSelectedRowKeys: true,
    selections: [
      { key: "all-pages", text: "Select all on page", onSelect: handleSelectAllPages },
      {
        key: "clear-all", text: "Clear all",
        onSelect: () => { setSelectedRowKeys([]); setSelectAllPages(false); },
      },
    ],
  };

  // ═══════════════════════════════════════════════════════════════
  //  allColumnsMap
  // ═══════════════════════════════════════════════════════════════
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      width: 60,
      fixed:"left",
      // ✅ S.No counts down from totalRecords using server offset
      render: (_, __, index) => {
        const total = clientFilterActive ? filteredLeads.length : totalRecords;
        return total - ((pagination.current - 1) * pagination.pageSize + index);
      },
    },

    leadName: {
      key: "leadName",
      title: "Lead Name",
      dataIndex: "leadName",
      ...getColumnSearchProps("leadName"),
      render: (text, record) => (
         <LeadNameWithContacts
          text={text}
          record={record}
          industryId={industryId}
          industryType={industryType}
          isConverted={record.isConverted}   // ✅ pass the flag
        />
      ),
    },

    email: {
      key: "email", title: "Email", dataIndex: "email",
      ...getColumnSearchProps("email"),
      render: (text) => <span>{text || "-"}</span>,
    },

    phoneNumber: {
      key: "phoneNumber", title: "Phone", dataIndex: "phoneNumber",
      ...getColumnSearchProps("phoneNumber"),
      render: (text) => <span>{text || "-"}</span>,
    },

    nextFollowup: {
      key: "nextFollowup", title: "Next Follow-up", dataIndex: "nextFollowupDate",
      // filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
      //   <div style={{ padding: 8, minWidth: 220 }} onKeyDown={(e) => e.stopPropagation()}>
      //     <DatePicker
      //       value={selectedKeys[0] ? dayjs(selectedKeys[0]) : null}
      //       format="DD-MM-YYYY"
      //       onChange={(date) => setSelectedKeys(date ? [date.format("YYYY-MM-DD")] : [])}
      //       style={{ marginBottom: 8, display: "block", width: "100%" }}
      //       placeholder="Filter by date"
      //     />
      //     <Space>
      //       <AntdButton type="primary" icon={<SearchOutlined />} size="small"
      //         onClick={() => handleColumnFilter("nextFollowupDate", selectedKeys[0], confirm)}
      //         style={{ width: 90 }}>Filter</AntdButton>
      //       <AntdButton size="small"
      //         onClick={() => { clearFilters?.(); handleColumnFilter("nextFollowupDate", undefined, confirm); }}
      //         style={{ width: 90 }}>Reset</AntdButton>
      //       <AntdButton type="primary" size="small" onClick={close}>Close</AntdButton>
      //     </Space>
      //   </div>
      // ),
      // filterIcon: (filtered) => (
      //   <SearchOutlined style={{ color: filtered ? "#ffffff" : undefined }} />
      // ),
      render: (date) => (
        <span style={{ fontSize: 13 }}>
          {date
            ? dayjs(date).format("DD/MM/YYYY hh:mm A")
            : <span style={{ color: "#bfbfbf" }}>—</span>}
        </span>
      ),
    },

    assignedTo: {
      key: "assignedTo",
      title: "Assigned To",
      dataIndex: "employeeName",
      width: 200,
      // ...getColumnSearchProps("employeeName"),
      render: (text) => (
        <span>{text || "-"}</span>
      ),
    },
    leadSource: {
      key: "leadSource",
      title: "Lead Source",
      dataIndex: "leadSourceName",
      render: (text) => text || "-",
    },

    // assignedTo: {
    //   key: "assignedTo", title: "Assigned To", dataIndex: "employeeName", width: 200,
    //   ...getColumnSearchProps("employeeName"),
    //   render: (text, record) => {
    //     if (!isAdmin) return <span>{text || "-"}</span>;
    //     return (
    //       <EmployeeSelect
    //         industryId={industryId}
    //         value={record.assignedToEmployeeId || undefined}
    //         preloadedEmployees={allEmployees}
    //         style={{ width: "100%", minWidth: 160 }}
    //         onChange={async (val) => {
    //           if (!val) return;
    //           try {
    //             await instance.put(`/Lead/${record.leadId}/assign`, { assignedToEmployeeId: val });
    //             showSuccessToast("Employee assigned successfully");
    //             fetchLeads(pagination.current, pagination.pageSize, searchText);
    //           } catch {
    //             showErrorToast("Failed to assign employee");
    //           }
    //         }}
    //       />
    //     );
    //   },
    // },

    status: {
      key: "status", title: "Status", dataIndex: "leadStatusId",
      // filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
      //   <div style={{ padding: 8, minWidth: 180 }} onKeyDown={(e) => e.stopPropagation()}>
      //     <div style={{ marginBottom: 8, maxHeight: 200, overflowY: "auto" }}>
      //       {statusOptions.map((s) => (
      //         <div key={s.value}
      //           style={{
      //             padding: "6px 10px", cursor: "pointer", borderRadius: 6, marginBottom: 2,
      //             background: selectedKeys.includes(s.value) ? "#e6f4ff" : "transparent",
      //             color:      selectedKeys.includes(s.value) ? "#1677ff" : "inherit",
      //             fontWeight: selectedKeys.includes(s.value) ? 600 : 400,
      //             transition: "background 0.15s",
      //           }}
      //           onClick={() =>
      //             setSelectedKeys(
      //               selectedKeys.includes(s.value)
      //                 ? selectedKeys.filter((k) => k !== s.value)
      //                 : [...selectedKeys, s.value]
      //             )
      //           }
      //         >{s.label}</div>
      //       ))}
      //     </div>
      //     <Space>
      //       <AntdButton type="primary" icon={<SearchOutlined />} size="small"
      //         onClick={() => {
      //           const newFilters = {
      //             ...columnFilters,
      //             leadStatusIds: selectedKeys.length > 0 ? [...selectedKeys] : undefined,
      //           };
      //           if (!selectedKeys.length) delete newFilters.leadStatusIds;
      //           handleColumnFilter("leadStatusIds", selectedKeys.length > 0 ? selectedKeys : undefined, confirm);
      //         }}
      //         style={{ width: 90 }}>Filter</AntdButton>
      //       <AntdButton size="small"
      //         onClick={() => { clearFilters?.(); handleColumnFilter("leadStatusIds", undefined, confirm); }}
      //         style={{ width: 90 }}>Reset</AntdButton>
      //       <AntdButton type="primary" size="small" onClick={close}>Close</AntdButton>
      //     </Space>
      //   </div>
      // ),
      // filterIcon: (filtered) => (
      //   <SearchOutlined style={{ color: filtered ? "#ffffff" : undefined }} />
      // ),
      render: (_, record) => {
        const PALETTE = [
          { bg: "#e6f4ff", color: "#1677ff" }, { bg: "#f9f0ff", color: "#722ed1" },
          { bg: "#fff7e6", color: "#d46b08" }, { bg: "#e6fffb", color: "#08979c" },
          { bg: "#f6ffed", color: "#389e0d" }, { bg: "#fff1f0", color: "#cf1322" },
          { bg: "#f0f5ff", color: "#2f54eb" }, { bg: "#fff0f6", color: "#c41d7f" },
          { bg: "#fffbe6", color: "#d48806" }, { bg: "#e8f5e9", color: "#2e7d32" },
        ];
        const getTheme = (label = "") => {
          if (!label) return { bg: "#f5f5f5", color: "#595959" };
          let hash = 0;
          for (let i = 0; i < label.length; i++) hash = label.charCodeAt(i) + ((hash << 5) - hash);
          return PALETTE[Math.abs(hash) % PALETTE.length];
        };
        const currentLabel = record.leadStatusName ||
          statusOptions.find((s) => s.value === record.leadStatusId)?.label || "";
        const theme = getTheme(currentLabel);
        const cls = `status-select-${record.leadId}`;
        return (
          <>
            <style>{`
              .${cls} .ant-select-selector{border:none!important;box-shadow:none!important;background-color:transparent!important;padding:0 8px!important;}
              .${cls}:hover .ant-select-selector,.${cls}.ant-select-focused .ant-select-selector{border:none!important;box-shadow:none!important;}
              .${cls} .ant-select-selection-item{color:${theme.color}!important;font-weight:600!important;font-size:12px!important;line-height:24px!important;}
              .${cls}.ant-select-disabled .ant-select-selection-item{color:${theme.color}!important;}
            `}</style>
            <Select
              className={cls}
              value={record.leadStatusId > 0 ? record.leadStatusId : undefined}
              placeholder="Set status"
              onChange={(value) => onStatusSelect(value, record)}
              options={statusOptions}
              bordered={false}
              suffixIcon={<DownOutlined style={{ fontSize: 10, color: theme.color }} />}
              style={{ minWidth: 110, backgroundColor: theme.bg, borderRadius: 20, fontWeight: 600, fontSize: 12, height: 26 }}
              popupClassName="status-tag-dropdown"
            />
          </>
        );
      },
    },

    notes: {
      key: "notes", title: "Notes", dataIndex: "notes",
      // ...getColumnSearchProps("notes"),
      render: (_, record) => <div>{record.notes || "-"}</div>,
    },

    actions: {
      key: "actions",
      title: <span><EllipsisOutlined /></span>,
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key: "followup", icon: <CalendarOutlined />,
            label: record.nextFollowupDate ? "Follow-up" : "Add Follow-up",
            onClick: () => openFollowupModal(record),
          },
           hasSalesAccess && {
            key: "convert-invoice", icon: <SwapOutlined />, label: "Generate Invoice",
            onClick: () => { setSelectedRecord(record); setConfirmType("invoice"); setConfirmVisible(true); },
          },

          { key: "view", icon: <EyeOutlined />, label: "View", onClick: () => handleView(record) },
          { key: "edit", icon: <EditOutlined />, label: "Edit", onClick: () => handleEdit(record) },
          // !record.isConverted &&
            hasContactsAccess && 
            {
            key: "convert",
            icon: <SwapOutlined />,
            label:
              industryType?.toLowerCase() === "service"
                ? "Mark as Client"
                : "Mark as Customer",
            // ✅ Check both the record flag AND the pre-loaded Set
            disabled: record.isConverted,
            style: record.isConverted ? { color: "#bfbfbf", cursor: "not-allowed" } : {},
            onClick: record.isConverted ? undefined : () => {
              setSelectedRecord(record);
              setConfirmType("contact");
              setConfirmVisible(true);
            }
          },

        ].filter(Boolean);
        return (
          <Dropdown
            menu={{ items }}
            trigger={["click"]}
            placement="bottomRight"
            // ✅ Check conversion status when dropdown opens
            onOpenChange={async (open) => {
              if (!open) return;
              // Already marked as converted — no need to recheck
              if (record.isConverted) return;

              const converted = await checkIfLeadConverted(record);
              if (converted) {
                const updater = (prev) =>
                  prev.map((lead) =>
                    lead.leadId === record.leadId
                      ? { ...lead, isConverted: true }
                      : lead
                  );
                setLeadsData((prev) => prev.map((lead) =>
                  lead.leadId === record.leadId ? { ...lead, isConverted: true } : lead
                ));
                setAllLeadsCache((prev) => prev.map((lead) =>
                  lead.leadId === record.leadId ? { ...lead, isConverted: true } : lead
                ));
                setFilteredLeads((prev) => prev.map((lead) =>
                  lead.leadId === record.leadId ? { ...lead, isConverted: true } : lead
                ));
              }
            }}
          >
            <AntdButton type="text" icon={<MoreOutlined />} title="Actions" />
          </Dropdown>
        );
      },
    },
  };

  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce((acc, field) => {
    acc[field.fieldCode] = {
      key: field.fieldCode,
      title: field.fieldName || field.fieldCode,
      render: (_, record) => {
        const fieldData = record.fields?.find((f) => f.leadFieldId === field.leadFieldId);
        return <span>{fieldData?.fieldValue || "-"}</span>;
      },
    };
    return acc;
  }, {});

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
    moduleName: "lead",
    fieldNameToColumnKey: LEAD_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: LEAD_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/LeadFieldLayout/visibility",
    moveEndpoint: "/LeadFieldLayout/move",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns = buildOrderedColumns();

  const BASIC_FIELD_COUNT = 8;
  const allDynamicFields = getAllDynamicFields();
  const dynamicVisibleInCollapsed = Math.max(0, DYNAMIC_FIELDS_VISIBLE_LIMIT - BASIC_FIELD_COUNT);
  const dynamicFieldsDefault = allDynamicFields.slice(0, dynamicVisibleInCollapsed);
  const dynamicFieldsExtra = allDynamicFields.slice(dynamicVisibleInCollapsed);
  const hasMoreFields = allDynamicFields.length > dynamicVisibleInCollapsed;
  const hiddenFieldsCount = dynamicFieldsExtra.length;

  // ── Timeline Tab ─────────────────────────────────────────────────
  const TimelineTab = () => {
    if (timelineLoading) return <div style={{ textAlign: "center", padding: 40 }}><Spin tip="Loading timeline…" /></div>;
    if (timelineData.length === 0)
      return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No timeline events found" style={{ padding: "30px 0" }} />;

    return (
      <div style={{ padding: "8px 0" }}>
        {Object.entries(groupLeadTimeline(timelineData)).map(([date, events]) => (
          <div key={date} style={{ marginBottom: 28 }}>
            <div style={{ display: "inline-block", padding: "4px 14px", borderRadius: 20, background: "#F0F0F0", fontSize: 12, fontWeight: 600, color: "#595959", marginBottom: 16 }}>
              {date}
            </div>
            <div style={{ position: "relative" }}>
              <div style={{ position: "absolute", left: 88, top: 16, bottom: 0, width: 2, background: "#F0F0F0", zIndex: 0 }} />
              {events.map((event, idx) => {
                const eventType = event.eventType ?? event.action ?? event.type ?? "";
                const description = event.description ?? event.details ?? event.message ?? event.activityDescription ?? "";
                const notes = event.notes ?? event.note ?? "";
                const performedBy = event.performedBy ?? event.createdByName ?? event.employeeName ?? event.userName ?? "";
                const eventDate = event.createdAt ?? event.eventDate ?? event.date ?? event.timestamp ?? null;
                const oldValue = event.oldValue ?? event.previousValue ?? null;
                const newValue = event.newValue ?? event.currentValue ?? null;
                const followupDate = event.followupDate ?? event.nextFollowupDate ?? event.followUpDate ?? null;
                return (
                  <div key={event.leadTimelineId ?? event.id ?? idx} style={{ position: "relative", marginBottom: 20, display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ minWidth: 60, textAlign: "right", fontSize: 12, color: "#8C8C8C", paddingTop: 8, flexShrink: 0 }}>
                      {eventDate ? dayjs.utc(eventDate).tz("Asia/Kolkata").format("hh:mm A") : "—"}
                    </div>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#fff", border: "2px solid #E8E8E8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 1 }}>
                      {getLeadTimelineIcon(eventType)}
                    </div>
                    <div style={{ flex: 1, paddingTop: 4 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#262626", marginBottom: 2, lineHeight: 1.5 }}>{description || eventType}</div>
                      {(oldValue !== null || newValue !== null) && (
                        <div style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 3, color: "#6b7280" }}>
                          {oldValue !== null && <span style={{ color: "#ef4444", textDecoration: "line-through" }}>{String(oldValue)}</span>}
                          {oldValue !== null && newValue !== null && <span>→</span>}
                          {newValue !== null && <span style={{ color: "#22c55e", fontWeight: 600 }}>{String(newValue)}</span>}
                        </div>
                      )}
                      {notes && <div style={{ fontSize: 12, color: "#595959", marginBottom: 2 }}><span style={{ fontWeight: 600, color: "#d64545" }}>Notes: </span>{notes}</div>}
                      {followupDate && <div style={{ fontSize: 12, color: "#595959", marginBottom: 2 }}><span style={{ fontWeight: 600, color: "#d64545" }}>Follow-up Date: </span>{dayjs.utc(followupDate).tz("Asia/Kolkata").format("DD MMM YYYY, hh:mm A")}</div>}
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {performedBy ? `by ${performedBy}` : ""}
                        {eventDate ? `${performedBy ? "  " : ""}${dayjs.utc(eventDate).tz("Asia/Kolkata").format("MMM DD, YYYY")}` : ""}
                      </Text>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // ── Settings Popover Content ─────────────────────────────────────
  // ✅ Render column toggles directly (not ColumnSettingsPopover which wraps its own trigger)
  //   const settingsPopoverContent = (
  //   <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 220 }}>

  //     {/* ── View Mode ── */}
  //     {/* <div> */}

  //       {/* <div style={{ display: "flex", gap: 8 }}>
  //         <button
  //           onClick={() => setViewMode("table")}
  //           style={{
  //             flex: 1, padding: "6px 0", borderRadius: 7, border: "1.5px solid",
  //             borderColor: viewMode === "table" ? "#1677ff" : "#e0e0e0",
  //             background: viewMode === "table" ? "#e6f4ff" : "#fafafa",
  //             color: viewMode === "table" ? "#1677ff" : "#595959",
  //             fontWeight: viewMode === "table" ? 700 : 400,
  //             cursor: "pointer", display: "flex", alignItems: "center",
  //             justifyContent: "center", gap: 6, fontSize: 13,
  //           }}
  //         >
  //           <TableOutlined /> Table
  //         </button>
  //         <button
  //           onClick={() => setViewMode("kanban")}
  //           style={{
  //             flex: 1, padding: "6px 0", borderRadius: 7, border: "1.5px solid",
  //             borderColor: viewMode === "kanban" ? "#1677ff" : "#e0e0e0",
  //             background: viewMode === "kanban" ? "#e6f4ff" : "#fafafa",
  //             color: viewMode === "kanban" ? "#1677ff" : "#595959",
  //             fontWeight: viewMode === "kanban" ? 700 : 400,
  //             cursor: "pointer", display: "flex", alignItems: "center",
  //             justifyContent: "center", gap: 6, fontSize: 13,
  //           }}
  //         >
  //           <AppstoreOutlined /> Kanban
  //         </button>
  //       </div> */}
  //     {/* </div> */}

  //     <div style={{ borderTop: "1px solid #f0f0f0", paddingTop: 10 }}>
  //       <div style={{ fontSize: 11, color: "#8c8c8c", fontWeight: 700, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.6px" }}>
  //         Columns
  //       </div>
  //       {STATIC_COLUMNS.filter((c) => !c.alwaysVisible).map((col) => (
  //         <div key={col.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
  //           <span style={{ fontSize: 13, color: "#262626" }}>{col.label}</span>
  //           <Switch
  //             size="small"
  //             checked={visibleColumns[col.key] !== false}
  //             onChange={(checked) => {
  //               setVisibleColumns((prev) => ({ ...prev, [col.key]: checked }));
  //               updateVisibility(col.key, checked, false);
  //             }}
  //           />
  //         </div>
  //       ))}
  //       {(formFields.dynamicFields || []).map((field) => (
  //         <div key={field.fieldCode} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
  //           <span style={{ fontSize: 13, color: "#262626" }}>{field.fieldName || field.fieldCode}</span>
  //           <Switch
  //             size="small"
  //             checked={dynamicVisibleColumns[field.fieldCode] !== false}
  //             onChange={(checked) => {
  //               setDynamicVisibleColumns((prev) => ({ ...prev, [field.fieldCode]: checked }));
  //               updateVisibility(field.fieldCode, checked, true);
  //             }}
  //           />
  //         </div>
  //       ))}
  //     </div>

  //   </div>
  // );

  // ── JSX ──────────────────────────────────────────────────────────
  return (
    <>
      {/* Bulk selection banners */}

      {selectAllPages && (
        <div style={{ background: "#e6f4ff", border: "1px solid #91caff", borderRadius: 6, padding: "6px 12px", fontSize: 13, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
          <span>✓ <strong>{selectedRowKeys.length}</strong> records selected.</span>
          <AntdButton type="primary" size="small" style={{ padding: 0, height: "auto", color: "#ff4d4f" }}
            onClick={() => { setSelectedRowKeys([]); setSelectAllPages(false); }}>
            Clear selection
          </AntdButton>
        </div>
      )}

      {viewMode === "table" ? (
        <Main
          title="Leads"
          addButtonTitle="Lead"
          columns={columns}
          dataSource={displayData}
          loading={loading}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: displayTotal,
            showSizeChanger: true,
            pageSizeOptions: ["10", "20", "50", "100"],
            onChange: handlePageChange,
            onShowSizeChange: (_, size) => {
              setPagination((prev) => ({ ...prev, current: 1, pageSize: size }));
              if (!clientFilterActive) fetchLeads(1, size, searchText);
            },
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} leads`,
          }}
          rowKey="leadId"
          onAddClick={handleAdd}
          showSearch
          searchValue={searchText}
          onSearchChange={setSearchText}
          rowSelection={rowSelection}
          // ✅ Bulk buttons — only show when rows selected
          searchSuffixActions={
            selectedRowKeys.length > 0 && roleName === "Admin" ? (
              <>
                <AntdButton
                  type="primary"
                  icon={<TeamOutlined />}
                  onClick={openBulkAssignModal}
                  className="custom-btn"
                >
                  Assigned - ({selectedRowKeys.length})
                </AntdButton>
                <AntdButton
                  type="primary"
                  icon={<SwapOutlined />}
                  onClick={openBulkStatusModal}
                  style={{ background: "#722ed1", borderColor: "#722ed1", color: "#fff" }}
                >
                  Update Status ({selectedRowKeys.length})
                </AntdButton>
              </>
            ) : null
          }
          
          extraActions={
            <>
                {!hideBulkUploadForLead && (
              <Tooltip title="Bulk Upload">
                <Button
                  icon={<UploadOutlined />}
                  // type="primary"
                  style={{

                    color: "#1e17ac",
                    background: "transparent",
                  }}
                  onClick={() => setBulkUploadOpen(true)}
                >
                  {/* Bulk Upload */}
                </Button>
              </Tooltip>
            )}

            <Tooltip title="Facebook Lead Ads">
              <Button
                icon={<FacebookFilled />}
                style={{ color: "#1877F2", background: "transparent" }}
                onClick={() => setFbConnectOpen(true)}
              />
            </Tooltip>
              <ColumnSettingsPopover
                draggableItems={draggableItems}
                staticColumns={STATIC_COLUMNS}
                visibleColumns={visibleColumns}
                dynamicVisibleColumns={dynamicVisibleColumns}
                onVisibilityApiCall={updateVisibility}
                onVisibilityChange={(key, checked, isDynamic) => {
                  if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
                  else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
                }}
                dragItem={dragItem}
                dragOver={dragOver}
                onMoveColumn={moveColumn}
                onResetLayout={handleResetLayout}
              />
              <RefreshButton onRefresh={() => fetchLeads(1, pagination.pageSize, searchText)} />

            </>
          }
        />
      ) : (
        <LeadsKanban
          leads={kanbanLeads}
          loading={kanbanLoading}
          onLeadStatusChange={(leadId, newStatusId) => {
            const updater = (prev) =>
              prev.map((lead) =>
                String(lead.leadId) === String(leadId)
                  ? { ...lead, leadStatusId: Number(newStatusId) }
                  : lead
              );
            setKanbanLeads(updater);
            setLeadsData(updater);
            setAllLeadsCache(updater);
            setFilteredLeads(updater);
          }}
        />
      )}

      {/* ── ADD / EDIT MODAL ── */}
      <Modal
        title={editingLead ? "Edit Lead" : "Add Lead"}
        maskClosable={false}
        open={isModalOpen}
        onCancel={() => { setIsModalOpen(false); setEditingLead(null); setShowMoreFields(false); setShowAllDynamicFields(false); form.resetFields(); }}
        keyboard={false}
        footer={null}
        width={900}
        // ✅ Modal body scrolls internally — no page scroll
        styles={{ body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
      >
        <Form form={form} layout="vertical" onFinish={onFinish} initialValue={dayjs().hour(10).minute(0)}>
          <Row gutter={[16, 0]}>
            <Col xs={24} md={8}>
              <Form.Item
                name="leadName"
                label="Lead Name"
                validateTrigger={["onChange", "onBlur"]}  // ✅ add this
                rules={[
                  { required: true, message: "Please enter lead name" },
                  { min: 2, message: "Name must be at least 2 characters" },
                  max30Chars,
                  {
                    validator: (_, value) => {
                      if (!value) return Promise.resolve();
                      const trimmed = value.trim();
                      const letterCount = (trimmed.match(/[a-zA-Z]/g) || []).length;
                      const digitCount = (trimmed.match(/\d/g) || []).length;

                      if (letterCount === 0) {
                        return Promise.reject(new Error("Lead name cannot contain more digits than letters"));
                      }
                      if (digitCount > 3) {
                        return Promise.reject(new Error("Lead name cannot contain more than 3 digits"));
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Input placeholder="Enter lead name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="leadRequirement"
                label="Requirements"
                rules={[
                  {
                    validator: (_, value) => {
                      if (!value) return Promise.resolve(); // not required
                      const trimmed = value.trim();

                      const letterCount = (trimmed.match(/[a-zA-Z]/g) || []).length;
                      const digitCount = (trimmed.match(/\d/g) || []).length;

                      if (letterCount === 0 && digitCount > 0) {
                        return Promise.reject(new Error("Requirements cannot contain more digits than letters"));
                      }

                      if (digitCount > 10) {
                        return Promise.reject(new Error("Requirements cannot contain more than 10 digits"));
                      }

                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Input.TextArea rows={1} placeholder="Enter requirements" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="phoneNumber" label="Phone Number"
                rules={[{ required: true, message: "Please enter phone number" }, { pattern: /^[0-9]{10}$/, message: "Please enter valid 10-digit phone number" }]}
                validateStatus={validating.phone ? "validating" : phoneError ? "error" : phoneChecked && !phoneError ? "success" : ""}
                hasFeedback={validating.phone || !!phoneError || phoneChecked}
              >
                <Input
                  placeholder="1234567890"
                  maxLength={10}
                  {...getPhoneInputHandlers({ form, setPhoneError, setPhoneChecked, setValidating, validateFn: validatePhoneUnique })}
                  onKeyPress={(e) => {
                    if (!/[0-9]/.test(e.key)) e.preventDefault();
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData("text");
                    if (!/^[0-9]*$/.test(pasted)) e.preventDefault();
                  }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="companyName"
                label="Company Name"
                validateTrigger={["onChange", "onBlur"]}
                rules={[max30Chars,
                  {
                    validator: (_, value) => {
                      if (!value) return Promise.resolve();
                      const trimmed = value.trim();

                      const letterCount = (trimmed.match(/[a-zA-Z]/g) || []).length;
                      const digitCount = (trimmed.match(/\d/g) || []).length;

                      // ✅ same as leadName — remove the && digitCount > 0 condition
                      if (letterCount === 0) {
                        return Promise.reject(
                          new Error("Company name cannot contain more digits than letters")
                        );
                      }

                      if (digitCount > 3) {
                        return Promise.reject(
                          new Error("Company name cannot contain more than 3 digits")
                        );
                      }

                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Input placeholder="Enter company name" />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="email" label="Email"
                validateStatus={validating.email ? "validating" : emailError ? "error" : emailChecked ? "success" : ""}
                hasFeedback={validating.email || emailChecked}
                rules={[{ pattern: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/, message: "Enter valid email address" }]}>
                <Input placeholder="example@gmail.com"
                  {...getEmailInputHandlers({ form, setEmailError, setEmailChecked, validateFn: validateEmailUnique })} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="assignedToEmployeeId" label="Assigned Employee">
                {isAdmin
                  ? <EmployeeSelect industryId={industryId} />
                  : <EmployeeSelect industryId={industryId} value={loginEmployeeId} disabled />}
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="leadSourceId" label="Lead Source">
                <LeadSourceSelect industryId={industryId} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="nextFollowupDate"
                label="Next Follow-up Date"
              >
                <DatePicker
                  showTime
                  format="DD-MM-YYYY hh:mm A"
                  style={{ width: "100%" }}
                  disabledDate={(current) =>
                    current && current < dayjs().startOf("day")
                  }
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="notes" label="Notes">
                <Input.TextArea rows={1} placeholder="Enter notes" />
              </Form.Item>
            </Col>
            {dynamicFieldsDefault.map((field) => (
              <Col xs={24} md={8} key={field.leadFieldId}>
                <Form.Item name={field.fieldCode} label={field.fieldName || field.fieldCode} rules={getFieldValidationRules(field)}>
                  {renderDynamicField(field)}
                </Form.Item>
              </Col>
            ))}
            {showAllDynamicFields && dynamicFieldsExtra.map((field) => (
              <Col xs={24} md={8} key={field.leadFieldId}>
                <Form.Item name={field.fieldCode} label={field.fieldName || field.fieldCode} rules={getFieldValidationRules(field)}>
                  {renderDynamicField(field)}
                </Form.Item>
              </Col>
            ))}
          </Row>
          {hasMoreFields && (
            <div style={{ paddingTop: 10, borderTop: "1px dashed #e8e8e8", marginTop: 4, marginBottom: 8 }}>
              <Checkbox checked={showAllDynamicFields} onChange={(e) => setShowAllDynamicFields(e.target.checked)}>
                <span style={{ fontSize: 13 }}>{showAllDynamicFields ? "Show Less" : `Show More Field${hiddenFieldsCount > 1 ? "s" : ""}`}</span>
              </Checkbox>
            </div>
          )}
          {/* ✅ Sticky footer so buttons are always visible */}
          <div style={{
            position: "sticky", bottom: 0, background: "#fff",
            paddingTop: 12, marginTop: 8, borderTop: "1px solid #f0f0f0",
            display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10,
          }}>
            <AntdButton
              style={{ width: 80, height: 36 }}
              onClick={() => { setIsModalOpen(false); setShowMoreFields(false); setShowAllDynamicFields(false); form.resetFields(); }}
            >
              Cancel
            </AntdButton>
            <AntdButton
              style={{ width: 80, height: 36 }}
              type="primary" htmlType="submit" className="custom-btn" loading={saveLoading}
            >
              {editingLead ? "Update" : "Submit"}
            </AntdButton>
          </div>
        </Form>
      </Modal>

      {/* ── VIEW LEAD MODAL ── */}
      <Modal
        title={editingLead ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <UserOutlined style={{ color: "#1677ff" }} />
            <span>{editingLead.leadName}</span>
            {editingLead.leadStatusName && <Tag color="blue" style={{ marginLeft: 4, fontSize: 11 }}>{editingLead.leadStatusName}</Tag>}
          </div>
        ) : "View Lead Details"}
        open={isViewModalOpen}
        onCancel={() => { setIsViewModalOpen(false); setEditingLead(null); setShowViewAdditional(false); setTimelineData([]); setActiveViewTab("details"); }}
        footer={[<AntdButton key="close" onClick={() => { setIsViewModalOpen(false); setEditingLead(null); setShowViewAdditional(false); setTimelineData([]); setActiveViewTab("details"); }}>Close</AntdButton>]}
        width={500} destroyOnClose
        styles={{ body: { maxHeight: "65vh", overflowY: "auto", overflowX: "hidden" } }}
      >
        {editingLead && (
          <Tabs
            activeKey={activeViewTab}
            onChange={(key) => {
              setActiveViewTab(key);
              if (key === "timeline" && timelineData.length === 0 && !timelineLoading) fetchTimeline(editingLead.leadId);
            }}
            items={[
              {
                key: "details",
                label: <span><UserOutlined style={{ marginRight: 4 }} />Details</span>,
                children: (
                  <div style={{ padding: "8px 4px" }}>
                    {[
                      { label: "Lead Name", value: editingLead.leadName },
                      { label: "Company Name", value: editingLead.companyName },
                      { label: "Email", value: editingLead.email },
                      { label: "Phone Number", value: editingLead.phoneNumber },
                      { label: "Assigned To", value: editingLead.employeeName },
                      { label: "Status", value: editingLead.leadStatusName, isStatus: true },
                      { label: "Next Follow-up", value: editingLead.nextFollowupDate ? dayjs(editingLead.nextFollowupDate).format("YYYY-MM-DD") : "N/A" },
                      { label: "Notes", value: editingLead.notes },
                      { label: "Requirement", value: editingLead.leadRequirement },
                    ].map((item, index) => (
                      <div key={index} style={{ marginBottom: 14 }}>
                        <span style={{ fontWeight: 600 }}>{item.label} :</span>{" "}
                        {item.isStatus ? (
                          <Tag color={
                            item.value?.toLowerCase() === "new" ? "blue" :
                              item.value?.toLowerCase() === "interested" ? "purple" :
                                item.value?.toLowerCase() === "contacted" ? "orange" :
                                  item.value?.toLowerCase() === "qualified" ? "cyan" :
                                    item.value?.toLowerCase() === "won" ? "success" :
                                      item.value?.toLowerCase() === "lost" ? "red" :
                                        item.value?.toLowerCase() === "follow up" ? "geekblue" :
                                          item.value?.toLowerCase() === "converted" ? "green" : "blue"
                          }>{item.value || "-"}</Tag>
                        ) : <span>{item.value || "-"}</span>}
                      </div>
                    ))}
                    {Array.isArray(editingLead.fields) && editingLead.fields.length > 0 && (
                      <div>
                        <Checkbox checked={showViewAdditional} onChange={(e) => setShowViewAdditional(e.target.checked)}
                          style={{ transform: "scale(0.8)", transformOrigin: "left center" }}>
                          <span style={{ fontSize: 15, fontWeight: 500, color: "#595959" }}>Show More</span>
                        </Checkbox>
                        {showViewAdditional && (
                          <div style={{ marginTop: 12 }}>
                            {editingLead.fields.map((field) => (
                              <div key={field.leadFieldId} style={{ marginBottom: 14 }}>
                                <span style={{ fontWeight: 600 }}>{field.fieldName} :</span>{" "}
                                <span>{field.fieldValue || "-"}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                key: "timeline",
                label: (
                  <span>
                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                    Timeline
                    {timelineData.length > 0 && <Tag color="blue" style={{ marginLeft: 6, fontSize: 10, padding: "0 4px", lineHeight: "16px" }}>{timelineData.length}</Tag>}
                  </span>
                ),
                children: <TimelineTab />,
              },
            ]}
          />
        )}
      </Modal>

      {/* ── FOLLOW-UP MODAL ── */}
      <Modal title="Follow-up" open={isFollowupModalOpen} onCancel={() => setIsFollowupModalOpen(false)}
        onOk={handleFollowupSave} okText="Save" confirmLoading={followupSaveLoading}
        okButtonProps={{ className: "custom-btn" }}>
        <Form layout="vertical" form={followupForm}>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} placeholder="Enter follow-up notes" />
          </Form.Item>
          <Form.Item name="followupDateTime" label="Follow-up Date & Time"
            rules={[{ required: true, message: "Please select date and time" }]}>
            <DatePicker showTime={{ use12Hours: true, format: "hh:mm A" }}
              format="DD/MM/YYYY hh:mm A" style={{ width: "100%" }}
              placeholder="Select date and time"
              disabledDate={(current) => current && current < dayjs().startOf("day")} />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── BULK ASSIGN MODAL ── */}
      <Modal
        title={<span><TeamOutlined style={{ marginRight: 8 }} />Bulk Assign — {selectedRowKeys.length} lead{selectedRowKeys.length > 1 ? "s" : ""} selected</span>}
        open={isBulkAssignModalOpen}
        onCancel={() => { setIsBulkAssignModalOpen(false); setBulkAssignEmployee(null); setEmployeeOptions([]); setSelectAllPages(false); }}
        onOk={handleBulkAssign} okText="Assign" confirmLoading={bulkAssignLoading}
        okButtonProps={{ className: "custom-btn", disabled: !bulkAssignEmployee }}
        cancelButtonProps={{ className: "custom-btn", type: "primary" }}>
        <Form layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item label="Select Employee to Assign" required>
            <Select showSearch allowClear placeholder="Search and select employee" loading={employeeSearchLoading}
              filterOption={false} value={bulkAssignEmployee}
              onChange={(val) => { setBulkAssignEmployee(val); if (!val) setEmployeeOptions([]); }}
              onSearch={(val) => fetchEmployees(val)} options={employeeOptions} style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── BULK STATUS MODAL ── */}
      <Modal
        title={<span><SwapOutlined style={{ marginRight: 8 }} />Bulk Update Status — {selectedRowKeys.length} lead{selectedRowKeys.length > 1 ? "s" : ""} selected</span>}
        open={isBulkStatusModalOpen}
        onCancel={() => { setIsBulkStatusModalOpen(false); setBulkStatus(null); }}
        onOk={handleBulkStatus} okText="Update Status" confirmLoading={bulkStatusLoading}
        okButtonProps={{ className: "custom-btn", disabled: !bulkStatus }}
        cancelButtonProps={{ className: "custom-btn", type: "primary" }}>
        <Form layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item label="Select Status to Apply" required>
            <Select
              showSearch
              placeholder="Select a status"
              value={bulkStatus}
              onChange={(val) => setBulkStatus(val)}
              options={statusOptions}
              style={{ width: "100%" }}
              optionFilterProp="label"
              filterOption={(input, option) =>
                (option?.label ?? "")
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── UNIFIED CONFIRM MODAL ── */}
      <Modal
        open={confirmVisible}
        title={
          confirmType === "status" ? "Confirm Status Change" :
            confirmType === "contact" ? "Convert to Contact" : "Convert to Invoice"
        }
        onOk={() => {
          if (confirmType === "status") confirmStatusChange();
          if (confirmType === "contact") confirmConvertToContact(selectedRecord);
          if (confirmType === "invoice") confirmConvertToInvoice();
        }}
        confirmLoading={confirmType === "status" ? confirmLoading : actionLoading}
        onCancel={() => { setConfirmVisible(false); setConfirmType(null); setSelectedRecord(null); setPendingStatus(null); }}
        okText={confirmType === "status" ? "Yes, Change" : "Yes, Convert"}
        cancelText="Cancel"
        okButtonProps={{ className: "custom-btn" }}
        cancelButtonProps={{ className: "custom-btn", type: "primary" }}
      >
        {confirmType === "status" && "Are you sure you want to change the lead status?"}
        {confirmType === "contact" && "This lead will be converted into a contact. Are you sure?"}
        {confirmType === "invoice" && "This lead will be converted into an invoice. Are you sure?"}
      </Modal>

      <BulkUploadModal open={bulkUploadOpen} setOpen={setBulkUploadOpen} title="Bulk Lead Import"
        entity="lead"                          // ← API-driven sample download
        // onValidate={handleLeadValidate}        // ← intercepts 400 as validation
        onUpload={handleLeadBulkUpload} />

        <FacebookLeadConnect
  open={fbConnectOpen}
  onClose={() => setFbConnectOpen(false)}
  onLeadsImported={() => fetchLeads(1, pagination.pageSize, searchText)}
/>
    </>
  );
};

export default LeadPage;