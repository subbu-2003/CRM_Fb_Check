import React, { useState, useEffect } from "react";
import { Tag, Space, Select, Typography, message } from "antd";
import instance from "../../Axios";
import Main from "../../layout/Main";
import { DownOutlined } from "@ant-design/icons";
import RefreshButton from "../button/RefreshButton";

const { Text } = Typography;

const MyTask = () => {
  const [tasks,          setTasks]          = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [priorities,     setPriorities]     = useState([]);
  const [statuses,       setStatuses]       = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [searchText,     setSearchText]     = useState("");
  const [pagination,     setPagination]     = useState({ current: 1, pageSize: 10 });
  const [updatingStatus,   setUpdatingStatus]   = useState({});  // { taskId: true }
const [updatingPriority, setUpdatingPriority] = useState({});  // { taskId: true }

  const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);
  const industryId = parseInt(localStorage.getItem("industryId") || "0", 10);
  const roleName   = localStorage.getItem("roleName") || "";
  const isAdmin    = roleName.toLowerCase() === "admin";

  useEffect(() => {
    fetchMyTasks();
    fetchPriorities();
    fetchStatuses();
  }, []);

  // ─── Fetch ───────────────────────────────────────────────────────────────────
const fetchMyTasks = async () => {
  setLoading(true);
  try {
    // ✅ Always fetch by employeeId — shows only THIS employee's tasks
    // roleName doesn't matter here — My Tasks = my tasks only
    const { data } = await instance.get(`/TaskDynamic/by-employee`, {
      params: { employeeId, industryId },
    });

    const raw = Array.isArray(data) ? data : data?.data || [];

    // ✅ Flatten nested structure: [{projectId, tasks: [...]}, ...]
    const list = raw.flatMap((project) =>
      (project.tasks || []).map((task) => ({
        ...task,
        // ✅ Normalize fields object to array
        fields: task.fields && typeof task.fields === "object" && !Array.isArray(task.fields)
          ? Object.entries(task.fields)
              .filter(([key]) => key !== "id")
              .map(([fieldName, fieldValue]) => ({ fieldName, fieldValue }))
          : Array.isArray(task.fields) ? task.fields : [],
      }))
    );

    setTasks(list);
  } catch {
    setTasks([]);
  } finally {
    setLoading(false);
  }
};

  const fetchPriorities = async () => {
    setLoadingOptions(true);
    try {
      const { data } = await instance.get(`/TasksPriority/GetByIndustryId/${industryId}`);
      setPriorities(data);
    } catch {
      setPriorities([
        { priorityId: 1, priorityName: "Low" },
        { priorityId: 2, priorityName: "Medium" },
        { priorityId: 3, priorityName: "High" },
      ]);
    } finally { setLoadingOptions(false); }
  };

  const fetchStatuses = async () => {
    try {
      const { data } = await instance.get(`/TasksStatus/GetByIndustryId/${industryId}`);
      setStatuses(Array.isArray(data) ? data : data?.data || []);
    } catch {
      setStatuses([
        { statusId: 1, statusName: "Open" },
        { statusId: 2, statusName: "In Progress" },
        { statusId: 3, statusName: "Completed" },
      ]);
    }
  };

  // ─── Inline Updates ───────────────────────────────────────────────────────────
  const handleStatusChange = async (record, newStatusId) => {
  const taskId = record.taskRead?.taskId;
  setUpdatingStatus((prev) => ({ ...prev, [taskId]: true }));
  try {
    await instance.put(`/Task/UpdateStatus/${taskId}`, null, { params: { StatusId: newStatusId } });
    message.success("Status updated");
    setTasks((prev) => prev.map((item) =>
      item.taskRead?.taskId === taskId
        ? { ...item, taskRead: { ...item.taskRead, statusId: newStatusId,
            statusName: statuses.find((s) => s.statusId === newStatusId)?.statusName || item.taskRead.statusName } }
        : item
    ));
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
    await instance.put(`/Task/UpdatePriority/${taskId}`, null, { params: { PriorityId: newPriorityId } });
    message.success("Priority updated");
    setTasks((prev) => prev.map((item) =>
      item.taskRead?.taskId === taskId
        ? { ...item, taskRead: { ...item.taskRead, priorityId: newPriorityId,
            priorityName: priorities.find((p) => p.priorityId === newPriorityId)?.priorityName || item.taskRead.priorityName } }
        : item
    ));
  } catch {
    message.error("Failed to update priority");
  } finally {
    setUpdatingPriority((prev) => ({ ...prev, [taskId]: false }));
  }
};
  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns = [
    {
      title: "S.No", key: "sno", width: 60, fixed:"left",
      render: (_, __, idx) => (
        <span style={{ color: "#8c8c8c", fontWeight: 500 }}>
          {(pagination.current - 1) * pagination.pageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Title", dataIndex: ["taskRead", "title"], key: "title",
      render: (text) => <span style={{ fontWeight: 500 }}>{text || "—"}</span>,
    },
    {
      title: "Project", dataIndex: ["taskRead", "projectName"], key: "project",
      render: (name) => <Tag color="blue">{name || "—"}</Tag>,
    },
    {
      title: "Description", dataIndex: ["taskRead", "description"], key: "description",
      render: (text) => (
        <Text style={{ fontSize: 13 }} ellipsis={{ tooltip: text }}>{text || "—"}</Text>
      ),
    },
   {
  title: "Priority", dataIndex: ["taskRead", "priorityId"], key: "priority", width: 160,
  render: (priorityId, record) => {
    const taskId = record.taskRead?.taskId ?? record.taskId;
    const isUpdating = !!updatingPriority[taskId];

    const PRIORITY_PALETTE = {
      low:      { bg: "#F6FFED", color: "#389E0D" },
      medium:   { bg: "#FFFBE6", color: "#D48806" },
      high:     { bg: "#FFF7E6", color: "#D46B08" },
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
      if (PRIORITY_PALETTE[lower])        return PRIORITY_PALETTE[lower];
      if (lower.includes("low"))          return PRIORITY_PALETTE.low;
      if (lower.includes("medium"))       return PRIORITY_PALETTE.medium;
      if (lower.includes("high"))         return PRIORITY_PALETTE.high;
      if (lower.includes("critical"))     return PRIORITY_PALETTE.critical;
      let hash = 0;
      for (let i = 0; i < label.length; i++) hash = label.charCodeAt(i) + ((hash << 5) - hash);
      return PRIORITY_FALLBACK_PALETTE[Math.abs(hash) % PRIORITY_FALLBACK_PALETTE.length];
    };

    const priorityOpts = priorities.map((p) => ({ label: p.priorityName, value: p.priorityId }));
    const currentLabel = priorityOpts.find((p) => p.value === priorityId)?.label || "";
    const theme = getPriorityTheme(currentLabel);
    const cls = `priority-select-${taskId}`;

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
          options={priorityOpts}
          onChange={(val) => handlePriorityChange(record, val)}
          onClick={(e) => e.stopPropagation()}
          bordered={false}
          suffixIcon={isUpdating ? undefined : <DownOutlined style={{ fontSize: 10, color: theme.color }} />}
          style={{
            minWidth: 110, backgroundColor: theme.bg,
            borderRadius: 20, fontWeight: 600, fontSize: 12, height: 26,
          }}
          popupClassName="status-tag-dropdown"
        />
      </>
    );
  },
},
{
  title: "Status", dataIndex: ["taskRead", "statusId"], key: "status", width: 170,
  render: (statusId, record) => {
    const taskId = record.taskRead?.taskId ?? record.taskId;
    const isUpdating = !!updatingStatus[taskId];

    const STATUS_PALETTE = [
      { bg: "#E6F4FF", color: "#1677FF" }, { bg: "#F9F0FF", color: "#722ED1" },
      { bg: "#FFF7E6", color: "#D46B08" }, { bg: "#E6FFFB", color: "#08979C" },
      { bg: "#F6FFED", color: "#389E0D" }, { bg: "#FFF1F0", color: "#CF1322" },
      { bg: "#F0F5FF", color: "#2F54EB" }, { bg: "#FFF0F6", color: "#C41D7F" },
      { bg: "#FFFBE6", color: "#D48806" }, { bg: "#E8F5E9", color: "#2E7D32" },
    ];

    const getStatusTheme = (label = "") => {
      if (!label) return { bg: "#F5F5F5", color: "#595959" };
      const lower = label.toLowerCase();
      if (lower.includes("completed"))                                return { bg: "#F6FFED", color: "#389E0D" };
      if (lower.includes("cancelled") || lower.includes("canceled")) return { bg: "#FFF1F0", color: "#CF1322" };
      if (lower.includes("in progress"))                              return { bg: "#E6F4FF", color: "#1677FF" };
      if (lower.includes("on hold"))                                  return { bg: "#FFFBE6", color: "#D48806" };
      if (lower.includes("not started"))                              return { bg: "#F5F5F5", color: "#595959" };
      if (lower.includes("open"))                                     return { bg: "#E6F4FF", color: "#1677FF" };
      let hash = 0;
      for (let i = 0; i < label.length; i++) hash = label.charCodeAt(i) + ((hash << 5) - hash);
      return STATUS_PALETTE[Math.abs(hash) % STATUS_PALETTE.length];
    };

    const statusOpts = statuses.map((s) => ({ label: s.statusName, value: s.statusId }));
    const currentLabel = statusOpts.find((s) => s.value === statusId)?.label || "";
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
          options={statusOpts}
          onChange={(val) => handleStatusChange(record, val)}
          onClick={(e) => e.stopPropagation()}
          bordered={false}
          suffixIcon={isUpdating ? undefined : <DownOutlined style={{ fontSize: 10, color: theme.color }} />}
          style={{
            minWidth: 110, backgroundColor: theme.bg,
            borderRadius: 20, fontWeight: 600, fontSize: 12, height: 26,
          }}
          popupClassName="status-tag-dropdown"
        />
      </>
    );
  },
},
    {
      title: "Assigned By", dataIndex: ["taskRead", "createdByEmployeeName"], key: "assignedBy", width: 150,
      render: (name) => <span>{name || "—"}</span>,
    },
    {
      title: "Assigned To", key: "assignedTo", width: 180,
      render: (_, record) => {
        const seen = new Set();
        const assignments = (record.assignments || []).filter((a) => {
          if (seen.has(a.employeeId)) return false;
          seen.add(a.employeeId);
          return true;
        });
        if (!assignments.length) return <span style={{ color: "#bbb" }}>—</span>;
        return (
          <Space wrap size={4}>
            {assignments.map((a) => (
              <Tag key={a.employeeId} color="geekblue" style={{ fontSize: 12 }}>{a.employeeName}</Tag>
            ))}
          </Space>
        );
      },
    },
    {
      title: "Due Date", dataIndex: ["taskRead", "dueDate"], key: "dueDate", width: 130,
      render: (date) => date
        ? new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        : "—",
    },
  ];

  // ─── Search Filter ────────────────────────────────────────────────────────────
  const filteredTasks = tasks.filter((item) => {
    if (!searchText) return true;
    const q = searchText.toLowerCase();
    const t = item.taskRead;
    return (
      t.title?.toLowerCase().includes(q) ||
      t.projectName?.toLowerCase().includes(q) ||
      t.priorityName?.toLowerCase().includes(q) ||
      t.statusName?.toLowerCase().includes(q) ||
      t.createdByEmployeeName?.toLowerCase().includes(q)
    );
  });

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <Main
      title="My Tasks"
      columns={columns}
      dataSource={filteredTasks.map((item, idx) => ({ ...item, key: item.taskRead?.taskId ?? idx }))}
      loading={loading}
      pagination={{
        current:  pagination.current,
        pageSize: pagination.pageSize,
        total:    filteredTasks.length,
        onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
      }}
      rowKey={(r) => r.taskRead?.taskId ?? r.key}
      showSearch
      searchValue={searchText}
      onSearchChange={(val) => { setSearchText(val); setPagination({ current: 1, pageSize: 10 }); }}
      scroll={{ x: "max-content" }}
      extraActions={<RefreshButton onRefresh={fetchMyTasks} />}

    />
  );
};

export default MyTask;