import React, { useEffect, useState } from "react";
import {
  Table, Button, Modal, Select, DatePicker, Tag, Space, Input,
} from "antd";
import { EyeOutlined, SearchOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import useLeadStatusUpdate from "./useLeadStatusUpdate";
import instance from "../../Axios";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";
import RefreshButton from "../button/RefreshButton";

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

const STATIC_COLUMNS = [
  { key: "sno",          label: "S.No",          alwaysVisible: true  },
  { key: "leadName",     label: "Lead Name",      alwaysVisible: false },
  { key: "companyName",  label: "Company",        alwaysVisible: false },
  { key: "phoneNumber",  label: "Phone",          alwaysVisible: false },
  { key: "assignedTo",   label: "Assigned To",    alwaysVisible: false },
  { key: "status",       label: "Status",         alwaysVisible: false },
  { key: "nextFollowup", label: "Next Follow-up", alwaysVisible: false },
  { key: "actions",      label: "Actions",        alwaysVisible: true  },
];

const LEAD_REMINDER_FIELD_NAME_TO_COLUMN_KEY = {
  LeadName:             "leadName",
  CompanyName:          "companyName",
  PhoneNumber:          "phoneNumber",
  AssignedToEmployeeId: "assignedTo",
  LeadStatusId:         "status",
  NextFollowupDate:     "nextFollowup",
};

const LEAD_REMINDER_STATIC_MIDDLE_KEYS = [
  "leadName", "companyName", "phoneNumber", "assignedTo", "status", "nextFollowup",
];

const QUICK_FILTERS = [
  { label: "Today",      days: 0  },
  { label: "Tomorrow",   days: 1  },
  { label: "In 3 Days",  days: 3  },
  { label: "In 7 Days",  days: 7  },
  { label: "In 15 Days", days: 15 },
  { label: "In 30 Days", days: 30 },
];

const LeadReminder = () => {
  const [leads, setLeads] = useState([]);
  const [formFields, setFormFields] = useState({ basicFields: [], dynamicFields: [] });
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [filteredData, setFilteredData] = useState([]);
  const [viewLead, setViewLead] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [showViewAdditional, setShowViewAdditional] = useState(false);
  const [employeeSearchLoading, setEmployeeSearchLoading] = useState(false);
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const { confirmLoading, updateStatus } = useLeadStatusUpdate(setLeads);

  // ── Date filter — single source of truth ──────────────────────────────────
  //   mode "exact" → only leads on `date`
  //   mode "range" → leads from `startDate` to `endDate` (inclusive)
  //
  //  Button behaviour:
  //   Today      → exact: today
  //   Tomorrow   → exact: tomorrow
  //   In N Days  → range: tomorrow → today+N   (excludes today)
  const [activeFilter, setActiveFilter] = useState({
    mode: "exact",
    date: dayjs().startOf("day"),
  });
  const [quickFilterDays, setQuickFilterDays] = useState(0);
  const [datePickerValue, setDatePickerValue] = useState(dayjs());

  // ── Column visibility ──────────────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const navigate = useNavigate();

  const [pagination, setPagination] = useState({
    current: 1, pageSize: 10, total: 0,
  });

  /* ── Fetch form fields ── */
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(`/LeadFieldForm/industry/${industryId}`);
      setFormFields(response.data);
    } catch (error) {
      console.error("Error fetching form fields:", error);
    }
  };

  useEffect(() => { fetchFormFields(); }, []);

  useEffect(() => {
    if (formFields.dynamicFields?.length > 0) {
      setDynamicVisibleColumns(
        formFields.dynamicFields.reduce((acc, f) => ({ ...acc, [f.fieldCode]: true }), {})
      );
    }
  }, [formFields.dynamicFields?.length]);

  /* ── Fetch statuses ── */
  const fetchStatuses = async () => {
    try {
      const res = await instance.get(`/LeadStatus/industry/${industryId}`);
      setStatusOptions(res.data.map((s) => ({ label: s.leadStatusName, value: s.leadStatusId })));
    } catch (err) {
      console.error("Failed to fetch statuses", err);
    }
  };

  useEffect(() => { fetchStatuses(); }, []);

  /* ── Fetch employees ── */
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

  /* ── Status change ── */
  const onStatusSelect = (value, record) => {
    setPendingStatus({ value, record });
    setConfirmVisible(true);
  };

  const confirmStatusChange = async () => {
    await updateStatus(pendingStatus, () => {
      setConfirmVisible(false);
      setFilteredData((prev) =>
        prev.map((item) =>
          item.leadId === pendingStatus.record.leadId
            ? { ...item, leadStatusId: pendingStatus.value }
            : item
        )
      );
      setPendingStatus(null);
    });
  };

  /* ── Apply date filter ── */
  const applyDateFilter = (allLeads, filter) =>
    allLeads.filter((lead) => {
      if (!lead.nextFollowupDate) return false;
      const followup = dayjs(lead.nextFollowupDate).startOf("day");

      if (filter.mode === "range") {
        return (
          followup.isSameOrAfter(filter.startDate) &&
          followup.isSameOrBefore(filter.endDate)
        );
      }
      // exact
      return followup.isSame(filter.date);
    });

  /* ── Fetch leads ── */
  const getLeadReminders = async (filter) => {
    setLoading(true);
    try {
      const response = await instance.get(`/LeadDynamic/all/${industryId}`, {
        params: { pageNumber: pagination.current, pageSize: pagination.pageSize },
      });

      const apiData = response.data?.data || [];

      const transformedLeads = apiData.map((item) => {
        const leadData = item.lead || item.leadRead || item;
        return {
          leadId:               leadData.leadId,
          industryId:           leadData.industryId,
          assignedToEmployeeId: leadData.assignedToEmployeeId,
          employeeName:         leadData.employeeName,
          leadName:             leadData.leadName,
          companyName:          leadData.companyName,
          email:                leadData.email,
          phoneNumber:          leadData.phoneNumber,
          leadSource:           leadData.leadSourceName,
          leadStatusId:         leadData.leadStatusId,
          leadStatusName:       leadData.leadStatusName,
          nextFollowupDate:     leadData.nextFollowupDate,
          createdAt:            leadData.createdAt,
          fields:               item.fields || [],
        };
      });

      const filtered = applyDateFilter(transformedLeads, filter);
      setLeads(filtered);
      setFilteredData(filtered);
      setPagination((prev) => ({ ...prev, total: filtered.length, current: 1 }));
    } catch (error) {
      console.error(error);
      setLeads([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getLeadReminders(activeFilter);
  }, [activeFilter, pagination.current, pagination.pageSize]);

  /* ── Quick filter handler ── */
  const handleQuickFilter = (days) => {
    setQuickFilterDays(days);
    setSearchText("");

    const today    = dayjs().startOf("day");
    const tomorrow = dayjs().add(1, "day").startOf("day");

    let newFilter;

    if (days === 0) {
      // Today only
      newFilter = { mode: "exact", date: today };
      setDatePickerValue(dayjs());
    } else if (days === 1) {
      // Tomorrow only
      newFilter = { mode: "exact", date: tomorrow };
      setDatePickerValue(tomorrow);
    } else {
      // "In N Days" → range: tomorrow → today+N
      // Starts from tomorrow so today's leads are excluded
      const end = dayjs().add(days, "day").startOf("day");
      newFilter = { mode: "range", startDate: tomorrow, endDate: end };
      setDatePickerValue(dayjs());
    }

    setActiveFilter(newFilter);
  };

  /* ── DatePicker handler ── */
  const handleDatePickerChange = (d) => {
    if (!d) return;
    setQuickFilterDays(null);
    setSearchText("");
    setDatePickerValue(d);
    setActiveFilter({ mode: "exact", date: d.startOf("day") });
  };

  /* ── Helpers ── */
  const getFieldLabel = (fieldCode) => {
    const field = formFields.dynamicFields.find((f) => f.fieldCode === fieldCode);
    return field?.fieldName?.trim() || fieldCode;
  };

  const formatFieldValue = (fieldCode, value) => {
    if (!value) return "N/A";
    const field = formFields.dynamicFields.find((f) => f.fieldCode === fieldCode);
    if (field?.dataTypeId === 12) return dayjs(value).format("YYYY-MM-DD");
    if (field?.dataTypeId === 11 && field.options) {
      const option = field.options.find((opt) => opt.value === value);
      return option ? option.label : value;
    }
    return value;
  };

  const getDaysUntilFollowup = (followupDate) => {
    if (!followupDate) return null;
    const diff = dayjs(followupDate).startOf("day").diff(dayjs().startOf("day"), "day");
    if (diff === 0)  return { text: "Today",                          color: "red"    };
    if (diff === 1)  return { text: "Tomorrow",                       color: "orange" };
    if (diff === -1) return { text: "Yesterday (Overdue)",            color: "red"    };
    if (diff < -1)   return { text: `${Math.abs(diff)} days overdue`, color: "red"   };
    if (diff <= 7)   return { text: `In ${diff} days`,                color: "blue"   };
    return               { text: `In ${diff} days`,                   color: "green"  };
  };

  /* ── Search ── */
  const handleSearch = (value) => {
    setSearchText(value);
    if (!value) {
      setFilteredData(leads);
      setPagination((prev) => ({ ...prev, total: leads.length }));
      return;
    }
    const lower = value.toLowerCase().trim();
    const result = leads.filter((lead) =>
      lead.leadName?.toLowerCase().includes(lower) ||
      lead.companyName?.toLowerCase().includes(lower) ||
      lead.phoneNumber?.toString().includes(lower) ||
      lead.email?.toLowerCase().includes(lower)
    );
    setFilteredData(result);
    setPagination((prev) => ({ ...prev, total: result.length, current: 1 }));
  };

  /* ── View ── */
  const handleView = (record) => {
    setViewLead(record);
    setShowViewAdditional(false);
    setIsViewModalOpen(true);
  };

  /* ── Column map ── */
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      width: 60,
      fixed:"left",
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    leadName: {
      key: "leadName",
      title: "Lead Name",
      dataIndex: "leadName",
      width: 150,
      render: (text) => <span className="fw-medium">{text || "-"}</span>,
    },
    companyName: {
      key: "companyName",
      title: "Company",
      dataIndex: "companyName",
      width: 150,
      render: (text) => <span>{text || "-"}</span>,
    },
    phoneNumber: {
      key: "phoneNumber",
      title: "Phone",
      dataIndex: "phoneNumber",
      width: 130,
      render: (text) => <span>{text || "-"}</span>,
    },
    assignedTo: {
      key: "assignedTo",
      title: "Assigned To",
      dataIndex: "assignedToEmployeeId",
      width: 190,
      render: (_, record) => (
        <Select
          showSearch
          allowClear
          value={record.assignedToEmployeeId || undefined}
          placeholder="Search employee"
          loading={employeeSearchLoading}
          filterOption={false}
          onSearch={(val) => { if (val?.trim().length > 0) fetchEmployees(val); }}
          options={[
            ...(record.assignedToEmployeeId && record.employeeName
              ? [{ value: record.assignedToEmployeeId, label: record.employeeName }]
              : []),
            ...employeeOptions,
          ]}
          style={{ width: 160 }}
          onChange={async (value) => {
            try {
              await instance.put(`/Lead/${record.leadId}/assign`, { assignedToEmployeeId: value });
              const updater = (prev) =>
                prev.map((item) =>
                  item.leadId === record.leadId
                    ? {
                        ...item,
                        assignedToEmployeeId: value,
                        employeeName: employeeOptions.find((o) => o.value === value)?.label,
                      }
                    : item
                );
              setLeads(updater);
              setFilteredData(updater);
            } catch (err) {
              console.error("Error updating assigned employee:", err);
            }
          }}
        />
      ),
    },
    status: {
      key: "status",
      title: "Status",
      dataIndex: "leadStatusId",
      width: 160,
      render: (_, record) => (
        <Select
          value={record.leadStatusId > 0 ? record.leadStatusId : undefined}
          placeholder="Select status"
          style={{ width: 140 }}
          onChange={(value) => onStatusSelect(value, record)}
          options={statusOptions}
        />
      ),
    },
    nextFollowup: {
      key: "nextFollowup",
      title: "Next Follow-up",
      dataIndex: "nextFollowupDate",
      width: 160,
      render: (date) => {
        if (!date) return "-";
        const daysInfo = getDaysUntilFollowup(date);
        return (
          <div>
            <div>{dayjs(date).format("DD-MM-YYYY")}</div>
            {daysInfo && (
              <Tag color={daysInfo.color} style={{ marginTop: 4 }}>{daysInfo.text}</Tag>
            )}
          </div>
        );
      },
    },
    actions: {
      key: "actions",
      title: "Action",
      width: 80,
      fixed: "right",
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-primary"
            title="View"
            onClick={() => handleView(record)}
          />
        </Space>
      ),
    },
  };

  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce((acc, field) => {
    acc[field.fieldCode] = {
      key: field.fieldCode,
      title: field.fieldName || field.fieldCode,
      width: 130,
      render: (_, record) => {
        if (Array.isArray(record.fields)) {
          const fieldData = record.fields.find((f) => f.leadFieldId === field.leadFieldId);
          return <span>{fieldData?.fieldValue || "-"}</span>;
        }
        return <span>{formatFieldValue(field.fieldCode, record.fields?.[field.fieldCode]) || "-"}</span>;
      },
    };
    return acc;
  }, {});

  const {
    fetchColumnOrder, moveColumn, updateVisibility,
    dragItem, dragOver, buildOrderedColumns, buildDraggableItems,
  } = useColumnOrder({
    industryId,
    moduleName:           "lead",
    fieldNameToColumnKey: LEAD_REMINDER_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys:     LEAD_REMINDER_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields:        formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint:   "/Leadfieldlayout/visibility",
    moveEndpoint:         "/LeadRemainderFieldLayout/move",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns        = buildOrderedColumns();

  useEffect(() => { fetchColumnOrder(); }, []);

  /* ── JSX ── */
  return (
    <div className="crm-page mx-0 my-4 px-4 py-4 border">
      {/* HEADER */}
      <div className="d-flex justify-content-between align-item-center pb-3 mb-3 border-bottom">
        <h3 className="mb-0 crm-page-title d-flex align-items-center gap-2">
          <span>Lead Follow-up Reminders</span>
        </h3>

        <div className="d-flex align-items-center gap-3">
          <Input
            prefix={<SearchOutlined className="text-muted" />}
            placeholder="Search leads..."
            value={searchText}
            onChange={(e) => handleSearch(e.target.value)}
            allowClear
            style={{ width: 240, borderRadius: 8 }}
            size="middle"
          />

          <DatePicker
            value={datePickerValue}
            onChange={handleDatePickerChange}
            format="DD-MM-YYYY"
            style={{ width: 150, borderRadius: 8 }}
            size="middle"
          />

          <ColumnSettingsPopover
            draggableItems={draggableItems}
            staticColumns={STATIC_COLUMNS}
            visibleColumns={visibleColumns}
            onVisibilityApiCall={updateVisibility}
            dynamicVisibleColumns={dynamicVisibleColumns}
            onVisibilityChange={(key, checked, isDynamic) => {
              if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
              else           setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
            }}
            dragItem={dragItem}
            dragOver={dragOver}
            onMoveColumn={moveColumn}
            onResetLayout={handleResetLayout}
          />
          <RefreshButton onRefresh={() => getLeadReminders(activeFilter)} />
        </div>
      </div>

      {/* Quick Filter Buttons */}
      <div className="mb-3">
        <Space wrap size="small">
          {QUICK_FILTERS.map((btn) => {
            const isActive = quickFilterDays === btn.days;
            return (
              <Button
                key={btn.days}
                onClick={() => handleQuickFilter(btn.days)}
                type={isActive ? "primary" : "default"}
                size="small"
                style={{
                  borderRadius: 6,
                  backgroundColor: isActive ? "#00437d" : undefined,
                  color:           isActive ? "#fff"    : undefined,
                }}
              >
                {btn.label}
              </Button>
            );
          })}
        </Space>
      </div>

      {/* Table */}
      <Table
        columns={columns}
        dataSource={filteredData}
        rowKey={(record) => record.leadId}
        loading={loading}
        pagination={pagination}
        onChange={(newPagination) => {
          setPagination((prev) => ({
            ...prev,
            current:  newPagination.current,
            pageSize: newPagination.pageSize,
          }));
        }}
        bordered
        size="middle"
        className="custom-table"
        locale={{ emptyText: "No data" }}
        scroll={{ x: "max-content" }}
      />

      {/* VIEW MODAL */}
      <Modal
        title="View Lead Details"
        open={isViewModalOpen}
        onCancel={() => { setIsViewModalOpen(false); setViewLead(null); setShowViewAdditional(false); }}
        footer={[<Button key="close" onClick={() => setIsViewModalOpen(false)}>Close</Button>]}
        width={500}
      >
        {viewLead && (
          <div style={{ padding: "8px 4px" }}>
            {[
              { label: "Lead Name",      value: viewLead.leadName       },
              { label: "Company Name",   value: viewLead.companyName    },
              { label: "Email",          value: viewLead.email          },
              { label: "Phone Number",   value: viewLead.phoneNumber    },
              { label: "Assigned To",    value: viewLead.employeeName   },
              { label: "Status",         value: viewLead.leadStatusName },
              { label: "Next Follow-up", value: viewLead.nextFollowupDate
                  ? dayjs(viewLead.nextFollowupDate).format("YYYY-MM-DD")
                  : "N/A" },
            ].map((item, index) => (
              <div key={index} style={{ marginBottom: 14 }}>
                <span style={{ fontWeight: 600 }}>{item.label} :</span>{" "}
                <span>{item.value || "N/A"}</span>
              </div>
            ))}

            {viewLead.fields && (
              Array.isArray(viewLead.fields)
                ? viewLead.fields.length > 0
                : Object.keys(viewLead.fields).length > 0
            ) && (
              <div style={{ marginTop: 20 }}>
                <Button type="primary" onClick={() => setShowViewAdditional(!showViewAdditional)}>
                  {showViewAdditional ? "Hide Additional Information" : "Show Additional Information"}
                </Button>
              </div>
            )}

            {showViewAdditional && viewLead.fields && (
              <>
                <div style={{ marginTop: 10, marginBottom: 10, fontWeight: 600, borderTop: "1px solid #f0f0f0", paddingTop: 12 }}>
                  Additional Information
                </div>
                {Array.isArray(viewLead.fields)
                  ? viewLead.fields.map((field) => (
                      <div key={field.leadFieldId} style={{ marginBottom: 14 }}>
                        <span style={{ fontWeight: 600 }}>{field.fieldName} :</span>{" "}
                        <span>{field.fieldValue || "N/A"}</span>
                      </div>
                    ))
                  : Object.entries(viewLead.fields).map(([key, value]) => (
                      <div key={key} style={{ marginBottom: 14 }}>
                        <span style={{ fontWeight: 600 }}>{getFieldLabel(key)} :</span>{" "}
                        <span>{formatFieldValue(key, value) || "N/A"}</span>
                      </div>
                    ))
                }
              </>
            )}
          </div>
        )}
      </Modal>

      {/* STATUS CONFIRM MODAL */}
      <Modal
        open={confirmVisible}
        title="Confirm Status Change"
        onOk={confirmStatusChange}
        confirmLoading={confirmLoading}
        onCancel={() => { setConfirmVisible(false); setPendingStatus(null); }}
        okText="Yes, Change"
        cancelText="Cancel"
        okButtonProps={{ className: "custom-btn" }}
        cancelButtonProps={{ className: "custom-btn", type: "primary" }}
      >
        Are you sure you want to change the lead status?
      </Modal>
    </div>
  );
};

export default LeadReminder;