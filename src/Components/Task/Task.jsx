import React, { useEffect, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Button as AntdButton,
  Dropdown,
  Row,
  Col,
  Select,
  Tag,
  Popconfirm,
  DatePicker,
  Checkbox,
} from "antd";
import {
  DeleteOutlined,
  EyeOutlined,
  EditOutlined,
  SettingOutlined,
  ProjectOutlined,
  MoreOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import Main from "../../layout/Main";
import instance from "../../Axios";
import TaskModal from "../PopModules/Task";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";

const { Option } = Select;
const { TextArea } = Input;

// ── Maps API fieldName → column key ──────────────────────────────────────────
const TASK_FIELD_NAME_TO_COLUMN_KEY = {
  Title:                  "title",
  Description:            "description",
  ProjectId:              "projectId",
  AssignedToEmployeeId:   "assignedToEmployeeId",
  PriorityId:             "priorityId",
  StatusId:               "statusId",
  DueDate:                "dueDate",
};
const TASK_STATIC_MIDDLE_KEYS = [
  "title", "description", "projectId", "assignedToEmployeeId",
  "priorityId", "statusId", "dueDate",
];

const STATIC_COLUMNS = [
  { key: "sno",                   label: "S.No",        alwaysVisible: true  },
  { key: "title",                 label: "Title",       alwaysVisible: false  },
  { key: "description",           label: "Description", alwaysVisible: false },
  { key: "projectId",             label: "Project",     alwaysVisible: false },
  { key: "assignedToEmployeeId",  label: "Assigned To", alwaysVisible: false },
  { key: "priorityId",            label: "Priority",    alwaysVisible: false },
  { key: "statusId",              label: "Status",      alwaysVisible: false },
  { key: "dueDate",               label: "Due Date",    alwaysVisible: false },
  { key: "actions",               label: "Actions",     alwaysVisible: true  },
];

const TaskPage = () => {
  const [tasks, setTasks] = useState([]);
  const [formFields, setFormFields] = useState({ basicFields: [], dynamicFields: [] });
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const roleName = localStorage.getItem("roleName");

  const DYNAMIC_FIELDS_VISIBLE_LIMIT = 15;
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);

  // ── Column visibility states ──────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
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
    1: "text", 2: "text", 3: "text", 4: "number", 5: "email",
    6: "tel", 7: "url", 8: "textarea", 9: "text", 10: "number",
    11: "dropdown", 12: "date", 13: "number",
  };

  /* ---------------- FETCH FORM FIELDS ---------------- */
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(`/TaskFieldForm/Industry/${industryId}`);
      setFormFields(response.data);
    } catch (error) {
      console.error("Error fetching form fields:", error);
    }
  };

  const handleResetLayout = async () => {
  await resetLayout({
    industryId,
    moduleName: "task",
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

  /* ---------------- FETCH TASKS ---------------- */
  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await instance.get(`/TaskDynamic/GetById/all/${industryId}`);
      const transformedTasks = response.data.map((task) => ({
        taskId:               task.taskRead.taskId,
        projectId:            task.taskRead.projectId,
        industryId:           task.taskRead.industryId,
        assignedToEmployeeId: task.taskRead.assignedToEmployeeId,
        createdByEmployeeId:  task.taskRead.createdByEmployeeId,
        priorityId:           task.taskRead.priorityId,
        statusId:             task.taskRead.statusId,
        title:                task.taskRead.title,
        description:          task.taskRead.description,
        startDate:            task.taskRead.startDate,
        endDate:              task.taskRead.endDate,
        dueDate:              task.taskRead.dueDate,
        estimatedHours:       task.taskRead.estimatedHours,
        completedHours:       task.taskRead.completedHours,
        actualHours:          task.taskRead.actualHours,
        isActive:             task.taskRead.isActive,
        createdBy:            task.taskRead.createdBy,
        createdAt:            task.taskRead.createdAt,
        modifiedBy:           task.taskRead.modifiedBy,
        modifiedAt:           task.taskRead.modifiedAt,
        fields:               task.fields || {},
      }));
      setTasks(transformedTasks);
      setPagination((p) => ({ ...p, total: transformedTasks.length }));
    } catch (error) {
      console.error("Error fetching tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- INITIAL LOAD ---------------- */
  useEffect(() => {
    fetchFormFields();
    fetchTasks();
    fetchColumnOrder(); // from useColumnOrder hook
  }, []);

  /* ---------------- HELPERS ---------------- */
  const getPriorityLabel = (priorityId) => {
    const field = formFields.basicFields.find((f) => f.fieldCode === "PriorityId");
    const option = field?.options?.find((opt) => opt.value === String(priorityId));
    return option ? option.label : priorityId;
  };

  const getStatusLabel = (statusId) => {
    const field = formFields.basicFields.find((f) => f.fieldCode === "StatusId");
    const option = field?.options?.find((opt) => opt.value === String(statusId));
    return option ? option.label : statusId;
  };

  const getAssignedToLabel = (employeeId) => {
    const field = formFields.basicFields.find((f) => f.fieldCode === "AssignedToEmployeeId");
    const option = field?.options?.find((opt) => opt.value === String(employeeId));
    return option ? option.label : employeeId;
  };

  const getProjectLabel = (projectId) => {
    const field = formFields.basicFields.find((f) => f.fieldCode === "ProjectId");
    const option = field?.options?.find((opt) => opt.value === String(projectId));
    return option ? option.label : projectId;
  };

  const getPriorityColor = (priorityId) => {
    const label = String(getPriorityLabel(priorityId) ?? "").toLowerCase();
    if (label.includes("high")) return "red";
    if (label.includes("medium")) return "orange";
    if (label.includes("low")) return "green";
    return "default";
  };

  const getStatusColor = (statusId) => {
    const label = String(getStatusLabel(statusId) ?? "").toLowerCase();
    if (label.includes("new")) return "blue";
    if (label.includes("progress")) return "orange";
    if (label.includes("completed")) return "green";
    return "default";
  };

  const formatFieldValue = (fieldCode, value) => {
    if (value === null || value === undefined || value === "") return "N/A";
    const field = formFields.dynamicFields.find((f) => f.fieldCode === fieldCode);
    if (field?.dataTypeId === 12) {
      const date = dayjs(value);
      return date.isValid() ? date.format("YYYY-MM-DD") : "N/A";
    }
    if (field?.dataTypeId === 11 && Array.isArray(field.options)) {
      const option = field.options.find((opt) => String(opt.value) === String(value));
      return option ? option.label : value;
    }
    return String(value);
  };

  const getAllBasicFields = () => formFields.basicFields || [];
  const allDynamicFields = formFields.dynamicFields || [];
  const BASIC_FIELD_COUNT = getAllBasicFields().length;
  const dynamicVisibleInCollapsed = Math.max(0, DYNAMIC_FIELDS_VISIBLE_LIMIT - BASIC_FIELD_COUNT);
  const dynamicFieldsDefault = allDynamicFields.slice(0, dynamicVisibleInCollapsed);
  const dynamicFieldsExtra   = allDynamicFields.slice(dynamicVisibleInCollapsed);
  const hasMoreFields        = allDynamicFields.length > dynamicVisibleInCollapsed;
  const hiddenFieldsCount    = dynamicFieldsExtra.length;

  /* ---------------- RENDER FIELD INPUTS ---------------- */
  const renderDynamicField = (field) => {
    const inputType = DATA_TYPE_MAP[field.dataTypeId] || "text";
    const displayLabel = field.fieldName || field.fieldCode;
    if (["text", "email", "tel", "url"].includes(inputType))
      return <Input type={inputType} placeholder={`Enter ${displayLabel}`} className="rounded-lg" />;
    if (inputType === "number")
      return <Input type="number" placeholder={`Enter ${displayLabel}`} className="rounded-lg" />;
    if (inputType === "textarea")
      return <TextArea rows={3} placeholder={`Enter ${displayLabel}`} className="rounded-lg" />;
    if (inputType === "date")
      return <DatePicker format="YYYY-MM-DD" style={{ width: "100%" }} className="rounded-lg" placeholder={`Select ${displayLabel}`} />;
    if (inputType === "dropdown" && field.options?.length > 0)
      return (
        <Select placeholder={`Select ${displayLabel}`} className="rounded-lg">
          {field.options.map((opt, idx) => <Option key={idx} value={opt.value}>{opt.label}</Option>)}
        </Select>
      );
    return <Input placeholder={`Enter ${displayLabel}`} className="rounded-lg" />;
  };

  const renderBasicField = (field) => {
    const fieldCode = field.fieldCode;
    if (field.dataType === "date")
      return <DatePicker format="YYYY-MM-DD" style={{ width: "100%" }} className="rounded-lg" placeholder={`Select ${field.label}`} />;
    if (field.dataType === "dropdown" && field.options?.length > 0)
      return (
        <Select placeholder={`Select ${field.label}`} className="rounded-lg" showSearch optionFilterProp="children">
          {field.options.map((opt, idx) => <Option key={idx} value={opt.value}>{opt.label}</Option>)}
        </Select>
      );
    if (field.dataType === "number")
      return <Input type="number" placeholder={`Enter ${field.label}`} className="rounded-lg" />;
    if (field.dataType === "textarea")
      return <TextArea rows={3} placeholder={`Enter ${field.label}`} className="rounded-lg" />;
    if (fieldCode === "Title")
      return <Input prefix={<ProjectOutlined className="text-gray-400" />} placeholder={field.label} className="rounded-lg" />;
    if (fieldCode === "AssignedToEmployeeId")
      return (
        <Select placeholder={`Select ${field.label}`} className="rounded-lg" showSearch optionFilterProp="children">
          {field.options?.map((opt, idx) => <Option key={idx} value={opt.value}>{opt.label}</Option>)}
        </Select>
      );
    return <Input placeholder={`Enter ${field.label}`} className="rounded-lg" />;
  };

  /* ---------------- ACTIONS ---------------- */
  const handleAdd = () => {
    form.resetFields();
    setEditingTask(null);
    setIsViewMode(false);
    setShowAllDynamicFields(false);
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingTask(record);
    setIsViewMode(false);
    setShowAllDynamicFields(false);
    const formValues = {};
    formFields.basicFields.forEach((field) => {
      const fieldCode = field.fieldCode;
      let value = record[fieldCode.charAt(0).toLowerCase() + fieldCode.slice(1)];
      if (fieldCode === "Title") value = record.title;
      if (fieldCode === "Description") value = record.description;
      if (fieldCode === "ProjectId") value = String(record.projectId);
      if (fieldCode === "AssignedToEmployeeId") value = String(record.assignedToEmployeeId);
      if (fieldCode === "CreatedByEmployeeId") value = String(record.createdByEmployeeId);
      if (fieldCode === "PriorityId") value = String(record.priorityId);
      if (fieldCode === "StatusId") value = String(record.statusId);
      if (["StartDate", "EndDate", "DueDate"].includes(fieldCode)) {
        const dateField = fieldCode.charAt(0).toLowerCase() + fieldCode.slice(1);
        value = record[dateField] ? dayjs(record[dateField]) : null;
      }
      if (fieldCode === "EstimatedHours") value = record.estimatedHours;
      formValues[fieldCode] = value;
    });
    if (record.fields) {
      Object.entries(record.fields).forEach(([fieldKey, value]) => {
        const fieldDef = formFields.dynamicFields.find((f) => f.fieldCode === fieldKey || f.fieldName === fieldKey);
        if (fieldDef) {
          formValues[fieldDef.fieldCode] = fieldDef.dataTypeId === 12 && value ? dayjs(value) : value;
        }
      });
    }
    form.setFieldsValue(formValues);
    setIsModalOpen(true);
  };

  const handleView = (record) => {
    setEditingTask(record);
    setIsViewMode(true);
    setIsModalOpen(true);
  };

  const handleDelete = async (record) => {
    try {
      await instance.delete(`/TaskDynamic/Delete/${record.taskId}`);
      showSuccessToast("Task deleted successfully");
      fetchTasks();
    } catch (error) {
      console.error("Error deleting task:", error);
      showErrorToast("Failed to delete task");
    }
  };

  const onFinish = async (values) => {
    try {
      const payload = {
        projectId:            parseInt(values.ProjectId),
        industryId,
        assignedToEmployeeId: parseInt(values.AssignedToEmployeeId),
        createdByEmployeeId:  values.CreatedByEmployeeId ? parseInt(values.CreatedByEmployeeId) : 1,
        priorityId:           parseInt(values.PriorityId),
        statusId:             parseInt(values.StatusId),
        title:                values.Title,
        description:          values.Description || "",
        startDate:            values.StartDate ? dayjs(values.StartDate).format("YYYY-MM-DDTHH:mm:ss") : null,
        endDate:              values.EndDate ? dayjs(values.EndDate).format("YYYY-MM-DDTHH:mm:ss") : null,
        dueDate:              values.DueDate ? dayjs(values.DueDate).format("YYYY-MM-DDTHH:mm:ss") : null,
        estimatedHours:       values.EstimatedHours ? parseFloat(values.EstimatedHours) : 0,
        completedHours: 0, actualHours: 0, isActive: 1, createdBy: 1,
        fields: [],
      };

      if (formFields.dynamicFields?.length > 0) {
        payload.fields = formFields.dynamicFields
          .filter((field) => { const v = values[field.fieldCode]; return v !== null && v !== undefined && v !== ""; })
          .map((field) => {
            let value = values[field.fieldCode];
            if (field.dataTypeId === 12 && value) value = dayjs(value).format("YYYY-MM-DDTHH:mm:ss");
            else value = String(value);
            return { taskFieldId: field.taskFieldId, fieldValue: value };
          });
      }

      if (editingTask) {
        await instance.put(`/TaskDynamic/Update/${editingTask.taskId}`, { ...payload, modifiedBy: 1 });
        showSuccessToast("Task updated successfully");
      } else {
        await instance.post("/TaskDynamic/Create", payload);
        showSuccessToast("Task added successfully");
      }

      setIsModalOpen(false);
      setEditingTask(null);
      setShowAllDynamicFields(false);
      form.resetFields();
      fetchTasks();
    } catch (error) {
      console.error("Error saving task:", error.response?.data);
      showErrorToast(error.response?.data?.message || error.message || "Failed to save task");
    }
  };

  /* ---------------- FILTERED DATA ---------------- */
  const filteredTasks = tasks.filter((task) => {
    const s = searchText.toLowerCase();
    return (
      task.title?.toLowerCase().includes(s) ||
      task.description?.toLowerCase().includes(s) ||
      getAssignedToLabel(task.assignedToEmployeeId)?.toLowerCase().includes(s)
    );
  });

  /* ── allColumnsMap for useColumnOrder ───────────────────────────────────── */
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
      width: 80,
    },
    title: {
      key: "title",
      title: "Title",
      dataIndex: "title",
      render: (text) => <span className="font-medium">{text}</span>,
    },
    description: {
      key: "description",
      title: "Description",
      dataIndex: "description",
      render: (text) => (
        <span className="text-gray-600">
          {text?.length > 50 ? `${text.substring(0, 50)}...` : text}
        </span>
      ),
    },
    projectId: {
      key: "projectId",
      title: "Project",
      dataIndex: "projectId",
      render: (projectId) => getProjectLabel(projectId),
    },
    assignedToEmployeeId: {
      key: "assignedToEmployeeId",
      title: "Assigned To",
      dataIndex: "assignedToEmployeeId",
      render: (employeeId) => getAssignedToLabel(employeeId),
    },
    priorityId: {
      key: "priorityId",
      title: "Priority",
      dataIndex: "priorityId",
      render: (priorityId) => (
        <Tag color={getPriorityColor(priorityId)}>{getPriorityLabel(priorityId)}</Tag>
      ),
    },
    statusId: {
      key: "statusId",
      title: "Status",
      dataIndex: "statusId",
      render: (statusId) => (
        <Tag color={getStatusColor(statusId)}>{getStatusLabel(statusId)}</Tag>
      ),
    },
    dueDate: {
      key: "dueDate",
      title: "Due Date",
      dataIndex: "dueDate",
      render: (date) => (date ? dayjs(date).format("MMM DD, YYYY") : "N/A"),
    },
   actions: {
  key: "actions",
  title: "Actions",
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
          handleView(record);
        },
      },
      {
        key: "edit",
        icon: <EditOutlined />,
        label: "Edit",
        onClick: (e) => {
          e.domEvent.stopPropagation();
          handleEdit(record);
        },
      },
    ];

    if (roleName === "Admin") {
      items.push(
        { type: "divider" },
        {
          key: "delete",
          icon: <DeleteOutlined />,
          danger: true,
          label: (
            <Popconfirm
              title="Are you sure to delete this task?"
              onConfirm={(e) => {
                e?.stopPropagation?.();
                handleDelete(record);
              }}
              okText="Yes"
              cancelText="No"
            >
              <span style={{ color: "red" }}>Delete</span>
            </Popconfirm>
          ),
        }
      );
    }

    return (
      <Dropdown
        menu={{ items }}
        trigger={["click"]}
        placement="bottomRight"
      >
        <AntdButton
          type="text"
          icon={<MoreOutlined />}
          title="Actions"
          onClick={(e) => e.stopPropagation()}
        />
      </Dropdown>
    );
  },
},
  };

  // ── Dynamic columns map ───────────────────────────────────────────────────
  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce((acc, field) => {
    acc[field.fieldCode] = {
      key: field.fieldCode,
      title: field.fieldName || field.fieldCode,
      render: (_, record) => {
        const value = record.fields?.[field.fieldCode];
        return <span>{formatFieldValue(field.fieldCode, value)}</span>;
      },
    };
    return acc;
  }, {});

  /* ── useColumnOrder hook ─────────────────────────────────────────────────── */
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
    fieldNameToColumnKey:  TASK_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys:      TASK_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields:         formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint:    "/TaskFieldLayout/visibility",
     moveEndpoint: "/TaskFieldLayout/move"
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns        = buildOrderedColumns();

  /* ---------------- JSX ---------------- */
  return (
    <>
      {/* ── Column settings gear ── */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>
        <ColumnSettingsPopover
          draggableItems={draggableItems}
          staticColumns={STATIC_COLUMNS}
          visibleColumns={visibleColumns}
          onVisibilityApiCall={updateVisibility}
          dynamicVisibleColumns={dynamicVisibleColumns}
          onVisibilityChange={(key, checked, isDynamic) => {
            if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
            else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
          }}
          dragItem={dragItem}
          dragOver={dragOver}
          onMoveColumn={moveColumn}
          onResetLayout={handleResetLayout}
        />
      </div>

      <Main
        title="Task"
        addButtonTitle="Task"
        columns={columns}
        dataSource={filteredTasks}
        loading={loading}
        pagination={pagination}
        rowKey="taskId"
        onAddClick={handleAdd}
        showSearch
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraButtons={[
          <AntdButton key="settings" icon={<SettingOutlined />} onClick={() => setIsSettingsOpen(true)}>
            Field Settings
          </AntdButton>,
        ]}
      />

      {/* TASK MODAL */}
      <Modal
        title={isViewMode ? "Task Details" : editingTask ? "Edit Task" : "Add Task"}
        open={isModalOpen}
        maskClosable={false}
        onCancel={() => {
          setIsModalOpen(false);
          setIsViewMode(false);
          setEditingTask(null);
          setShowAllDynamicFields(false);
          form.resetFields();
        }}
        footer={null}
        width={900}
      >
        {isViewMode ? (
          editingTask ? (
            <div>
              <p><strong>Title:</strong> {editingTask?.title || "-"}</p>
              <p><strong>Description:</strong> {editingTask?.description || "-"}</p>
              <p><strong>Project:</strong> {getProjectLabel(editingTask?.projectId) || "-"}</p>
              <p><strong>Assigned To:</strong> {getAssignedToLabel(editingTask?.assignedToEmployeeId) || "-"}</p>
              <p><strong>Start Date:</strong> {editingTask?.startDate ? dayjs(editingTask.startDate).format("MMM DD, YYYY") : "N/A"}</p>
              <p><strong>End Date:</strong> {editingTask?.endDate ? dayjs(editingTask.endDate).format("MMM DD, YYYY") : "N/A"}</p>
              <p><strong>Due Date:</strong> {editingTask?.dueDate ? dayjs(editingTask.dueDate).format("MMM DD, YYYY") : "N/A"}</p>
              <p><strong>Estimated Hours:</strong> {editingTask?.estimatedHours || 0} hrs</p>
              <p>
                <strong>Priority:</strong>{" "}
                <Tag color={getPriorityColor(editingTask?.priorityId)}>{getPriorityLabel(editingTask?.priorityId)}</Tag>
              </p>
              <p>
                <strong>Status:</strong>{" "}
                <Tag color={getStatusColor(editingTask?.statusId)}>{getStatusLabel(editingTask?.statusId)}</Tag>
              </p>
              {editingTask?.fields && Object.keys(editingTask.fields).length > 0 && (
                <>
                  <hr style={{ margin: "16px 0", border: "none", borderTop: "1px solid #f0f0f0" }} />
                  <div style={{ marginBottom: 8, fontWeight: 600 }}>Additional Information</div>
                  {Object.entries(editingTask.fields).map(([fieldKey, value]) => (
                    <p key={fieldKey}>
                      <strong>{fieldKey}:</strong> {formatFieldValue(fieldKey, value)}
                    </p>
                  ))}
                </>
              )}
            </div>
          ) : (
            <p>No data available</p>
          )
        ) : (
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Row gutter={[16, 16]}>
              {getAllBasicFields().map((field) => {
                const fieldCode = field.fieldCode;
                let colSpan = 8;
                if (fieldCode === "Description" || field.dataType === "textarea") colSpan = 16;
                return (
                  <Col xs={24} md={colSpan} key={fieldCode}>
                    <Form.Item
                      name={fieldCode}
                      label={field.label}
                      rules={field.isRequired ? [{ required: true, message: `Please enter ${field.label}` }] : []}
                    >
                      {renderBasicField(field)}
                    </Form.Item>
                  </Col>
                );
              })}
            </Row>

            <Row gutter={[16, 16]}>
              {dynamicFieldsDefault.map((field) => (
                <Col xs={24} md={8} key={field.taskFieldId}>
                  <Form.Item
                    name={field.fieldCode}
                    label={field.fieldName || field.fieldCode}
                    rules={field.isRequired ? [{ required: true, message: `Please enter ${field.fieldName}` }] : []}
                  >
                    {renderDynamicField(field)}
                  </Form.Item>
                </Col>
              ))}
              {showAllDynamicFields && dynamicFieldsExtra.map((field) => (
                <Col xs={24} md={8} key={field.taskFieldId}>
                  <Form.Item
                    name={field.fieldCode}
                    label={field.fieldName || field.fieldCode}
                    rules={field.isRequired ? [{ required: true, message: `Please enter ${field.fieldName}` }] : []}
                  >
                    {renderDynamicField(field)}
                  </Form.Item>
                </Col>
              ))}
            </Row>

            {hasMoreFields && (
              <div style={{ paddingTop: 10, borderTop: "1px dashed #e8e8e8", marginTop: 4, marginBottom: 8 }}>
                <Checkbox checked={showAllDynamicFields} onChange={(e) => setShowAllDynamicFields(e.target.checked)}>
                  <span style={{ fontSize: 13 }}>
                    {showAllDynamicFields ? "Show Less" : `Show More Field${hiddenFieldsCount > 1 ? "s" : ""}`}
                  </span>
                </Checkbox>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <AntdButton
                onClick={() => { setIsModalOpen(false); setShowAllDynamicFields(false); form.resetFields(); }}
                className="custom-btn" type="primary"
              >
                Cancel
              </AntdButton>
              <AntdButton type="primary" htmlType="submit" className="custom-btn">
                {editingTask ? "Update Task" : "Add Task"}
              </AntdButton>
            </div>
          </Form>
        )}
      </Modal>

      {/* SETTINGS MODAL */}
      <TaskModal open={isSettingsOpen} onClose={() => { setIsSettingsOpen(false); fetchFormFields(); }} />
    </>
  );
};

export default TaskPage;