import React, { useEffect, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Button as AntdButton,
  Space,
  notification,
  InputNumber,
  Row,
  Col,
  Select,
  Tag,
  DatePicker,
  Checkbox,
  Popconfirm,
  Tooltip,
  Dropdown,
  Spin,
} from "antd";
import {
  EyeOutlined,
  EditOutlined,
  SettingOutlined,
  DeleteOutlined,
  MoreOutlined,
  LoadingOutlined,
  EllipsisOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import Main from "../../layout/Main";
import instance from "../../Axios";
import ExpenseModal from "../PopModules/Expense";
import EmployeeSelect from "../leads/EmployeeSelect";
import ExpenseCategorySelect from "../Expense/ExpenseCategorySelect";
import { showErrorToast, showSuccessToast } from "../../utils/toastutils";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import PaymentModeSelect from "./PaymentModeSelect";
import { resetLayout } from "../../utils/resetLayout";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const { Option } = Select;
const { TextArea } = Input;

const DYNAMIC_FIELDS_VISIBLE_LIMIT = 15;

// ── Maps API fieldName → column key ──────────────────────────────────────────
const EXPENSE_FIELD_NAME_TO_COLUMN_KEY = {
  ExpenseTitle: "expenseTitle",
  Amount: "amount",
  ExpenseCategoryId: "expenseCategoryName",
  PaymentId: "paymentMode",
  EmployeeId: "employeeName",
  ExpenseDate: "expenseDate",
  Description: "description",
};
const EXPENSE_STATIC_MIDDLE_KEYS = [
  "expenseTitle",
  "amount",
  "expenseCategoryName",
  "employeeName",
  "paymentMode",
  "expenseDate",
  "description", // paymentMode was already here ✓
];

const STATIC_COLUMNS = [
  { key: "sno", label: "S.No", alwaysVisible: true },
  { key: "expenseTitle", label: "Expense Name", alwaysVisible: false },
  { key: "amount", label: "Amount", alwaysVisible: false },
  {
    key: "expenseCategoryName",
    label: "Expense Category",
    alwaysVisible: false,
  },
  { key: "employeeName", label: "Name", alwaysVisible: false },
  { key: "paymentMode", label: "Payment Mode", alwaysVisible: false },
  { key: "description", label: "Description", alwaysVisible: false },
  { key: "expenseDate", label: "Date", alwaysVisible: false },
  { key: "actions", label: "Actions", alwaysVisible: true },
];

const ExpensePage = () => {
  const [expenses, setExpenses] = useState([]);
  const [formFields, setFormFields] = useState({
    basicFields: [],
    dynamicFields: [],
  });
  const [loading, setLoading] = useState(false);

  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewingExpense, setViewingExpense] = useState(null);
  const [showAdditional, setShowAdditional] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();
  const [submitLoading, setSubmitLoading] = useState(false);
  const roleName = localStorage.getItem("roleName");
  const [editLoading, setEditLoading] = useState(false);

  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}),
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);

  const industryId = Number(localStorage.getItem("industryId")) || 1;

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

  const handleDelete = (record) => {
    Modal.confirm({
      title: "Delete Expense",
      content: "Are you sure you want to delete this expense?",
      okText: "Yes",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await instance.delete(`/ExpenseDynamic/${record.expenseId}/Inactive`);
          showSuccessToast("Expense deleted successfully");
          fetchExpenses();
        } catch (error) {
          console.error(error);
          showErrorToast("Failed to delete expense");
        }
      },
    });
  };

  /* ---------------- FETCH FORM FIELDS ---------------- */
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(`/ExpenseFieldForm/${industryId}`);
      setFormFields(response.data);
    } catch (error) {
      console.error("Error fetching form fields:", error);
      if (error.response?.status === 404) {
        setFormFields({ basicFields: [], dynamicFields: [] });
      } else {
        // notification.error({ message: "Failed to fetch form fields", description: error.message });
      }
    }
  };

  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "expense",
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
  // useEffect(() => {
  //   if (formFields.dynamicFields?.length > 0) {
  //     setDynamicVisibleColumns(
  //       formFields.dynamicFields.reduce((acc, f) => ({ ...acc, [f.fieldCode]: true }), {})
  //     );
  //   }
  // }, [formFields.dynamicFields?.length]);

  /* ---------------- FETCH EXPENSES ---------------- */
  const fetchExpenses = async (
    page = pagination.current,
    pageSize = pagination.pageSize,
  ) => {
    try {
      setLoading(true);
      const response = await instance.get(`/ExpenseDynamic/paged`, {
        params: { industryId, pageNumber: page, pageSize },
      });
      const { data, totalCount, totalRecords, total } = response.data;
      const items = Array.isArray(data)
        ? data
        : Array.isArray(response.data)
          ? response.data
          : [];
      const totalItems = totalCount ?? totalRecords ?? total ?? items.length;

      const transformedExpenses = items
        .map((expense) => {
          const expenseRead = expense.expenseRead || expense;
          if (!expenseRead) return null;
          return {
            expenseId: expenseRead.expenseId,
            industryId: expenseRead.industryId,
            employeeId: expenseRead.employeeId,
            employeeName: expenseRead.employeeName,
            expenseCategoryId: expenseRead.expenseCategoryId,
            expenseCategoryName: expenseRead.expenseCategoryName,
            expenseTitle: expenseRead.expenseTitle,
            description: expenseRead.description,
            amount: expenseRead.amount,
            expenseDate: expenseRead.expenseDate,
            paymentId: expenseRead.paymentId, // ✅ add this
            paymentName: expenseRead.paymentName,
            isActive: expenseRead.isActive,
            createdDate: expenseRead.createdDate,
            createdBy: expenseRead.createdBy,
            modifiedDate: expenseRead.modifiedDate,
            modifiedBy: expenseRead.modifiedBy,
            fields: expense.fields ?? {},
          };
        })
        .filter(Boolean);

      setExpenses(transformedExpenses);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: totalItems,
      }));
    } catch (error) {
      console.error("Error fetching expenses:", error);
      // notification.error({ message: "Failed to fetch expenses", description: error.response?.data?.message || error.message });
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFormFields();
    fetchExpenses(1, pagination.pageSize);
    fetchColumnOrder(); // from useColumnOrder hook
  }, []);

  const handleTableChange = (paginationConfig) => {
    fetchExpenses(paginationConfig.current, paginationConfig.pageSize);
  };

  /* ---------------- HELPERS ---------------- */
  const getFieldRawValue = (fields, field) => {
    if (!fields) return null;
    if (Array.isArray(fields)) {
      const found = fields.find(
        (f) =>
          f.expenseFieldId === field.expenseFieldId ||
          String(f.expenseFieldId) === String(field.expenseFieldId),
      );
      return found?.fieldValue ?? null;
    }
    const byId = fields[field.expenseFieldId];
    const byIdStr = fields[String(field.expenseFieldId)];
    const byCode = fields[field.fieldCode];
    const byName = fields[field.fieldName];
    const found = byId ?? byIdStr ?? byCode ?? byName ?? null;
    if (found !== null && typeof found === "object" && "fieldValue" in found)
      return found.fieldValue;
    return found;
  };

  const BASIC_FIELD_COUNT = 7;
  const allDynamicFields = formFields.dynamicFields || [];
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
  const hiddenFieldsCount = dynamicFieldsExtra.length;

  const formatFieldValue = (field, rawValue) => {
    if (
      rawValue !== null &&
      typeof rawValue === "object" &&
      "fieldValue" in rawValue
    )
      rawValue = rawValue.fieldValue;
    if (rawValue === null || rawValue === undefined || rawValue === "")
      return "-";
    if (field?.dataTypeId === 12) return dayjs(rawValue).format("YYYY-MM-DD");
    if (field?.dataTypeId === 11 && field.options) {
      const option = field.options.find((opt) => opt.value === rawValue);
      return option ? option.label : rawValue;
    }
    return String(rawValue);
  };

  const getCategoryColor = (c) =>
    ({
      "Office Supplies": "blue",
      Travel: "green",
      Utilities: "orange",
      Equipment: "purple",
      Marketing: "cyan",
    })[c] || "default";
  const getPaymentMethodColor = (m) =>
    ({
      Cash: "green",
      "Credit Card": "blue",
      "Debit Card": "cyan",
      "Bank Transfer": "purple",
      Cheque: "orange",
    })[m] || "default";
  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(amount || 0);

  /* ---------------- RENDER FIELDS ---------------- */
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

  const renderBasicField = (field) => {
    if (field.fieldCode === "EmployeeId")
      return <EmployeeSelect industryId={industryId} disabled={false} />;
    if (field.fieldCode === "ExpenseCategoryId")
      return <ExpenseCategorySelect industryId={industryId} disabled={false} />;
    if (field.fieldCode === "PaymentMode")
      return (
        <Select placeholder="Select Payment Mode" className="rounded-lg">
          <Option value="Cash">Cash</Option>
          <Option value="Card">Card</Option>
          <Option value="UPI">UPI</Option>
        </Select>
      );
    if (field.dataType === "text")
      return (
        <Input placeholder={`Enter ${field.label}`} className="rounded-lg" />
      );
    if (field.dataType === "textarea")
      return (
        <TextArea
          rows={3}
          placeholder={`Enter ${field.label}`}
          className="rounded-lg"
        />
      );
    if (field.dataType === "number")
      return (
        <Input
          type="number"
          placeholder={`Enter ${field.label}`}
          className="rounded-lg"
          min={0}
          step={0.01}
        />
      );
    if (field.dataType === "date")
      return (
        <DatePicker
          format="YYYY-MM-DD"
          style={{ width: "100%" }}
          className="rounded-lg"
          placeholder={`Select ${field.label}`}
        />
      );
    if (field.dataType === "dropdown" && field.options?.length > 0)
      return (
        <Select placeholder={`Select ${field.label}`} className="rounded-lg">
          {field.options.map((opt, idx) => (
            <Option key={idx} value={opt.value}>
              {opt.label}
            </Option>
          ))}
        </Select>
      );
    return (
      <Input placeholder={`Enter ${field.label}`} className="rounded-lg" />
    );
  };

  /* ---------------- ACTIONS ---------------- */
  const handleAdd = () => {
    form.resetFields();
    setEditingExpense(null);
    setShowAllDynamicFields(false);
    setIsAddEditModalOpen(true);
  };

  const handleEdit = async (record) => {
    setEditingExpense(record);
    setIsAddEditModalOpen(true);
    setEditLoading(true); // show spinner

    try {
      // Give selects time to fetch their options
      await new Promise((resolve) => setTimeout(resolve, 600));

      const dynamicFieldValues = {};
      if (record.fields) {
        formFields.dynamicFields.forEach((field) => {
          const rawValue = getFieldRawValue(record.fields, field);
          if (rawValue !== null && rawValue !== undefined) {
            dynamicFieldValues[field.fieldCode] =
              field.dataTypeId === 12 && rawValue ? dayjs(rawValue) : rawValue;
          }
        });
      }

      form.setFieldsValue({
        expenseTitle: record.expenseTitle,
        expenseCategoryId: record.expenseCategoryId,
        employeeId: record.employeeId,
        description: record.description,
        amount: record.amount,
        paymentId: record.paymentId, // ✅ fixed field name
        expenseDate: record.expenseDate ? dayjs(record.expenseDate) : null,
        ...dynamicFieldValues,
      });

      const hasExtraFieldValues = dynamicFieldsExtra.some((field) => {
        const raw = getFieldRawValue(record.fields, field);
        return raw !== null && raw !== undefined && raw !== "";
      });
      setShowAllDynamicFields(hasExtraFieldValues);
    } finally {
      setEditLoading(false); // hide spinner
    }
  };

  const handleView = (record) => {
    setViewingExpense(record);
    setShowAdditional(false);
    setIsViewModalOpen(true);
  };

  const onFinish = async (values) => {
    try {
      setSubmitLoading(true);
      const payload = {
        industryId,
        employeeId: parseInt(values.employeeId) || 0,
        expenseCategoryId: parseInt(values.expenseCategoryId) || 0,
        expenseTitle: values.expenseTitle || "",
        description: values.description || "",
        expenseDate: values.expenseDate
          ? dayjs(values.expenseDate).format("YYYY-MM-DDTHH:mm:ss")
          : null,
        amount: parseFloat(values.amount) || 0,
        paymentId: parseInt(values.paymentId) || 0,
        isActive: true,
        createdBy: 0,
        fields: formFields.dynamicFields.map((field) => {
          let value = values[field.fieldCode];
          if (field.dataTypeId === 12 && value)
            value = dayjs(value).format("YYYY-MM-DD");
          return {
            expenseFieldId: field.expenseFieldId,
            fieldValue: value ? String(value) : "",
          };
        }),
      };
      if (editingExpense) {
        await instance.put(
          `/ExpenseDynamic/${editingExpense.expenseId}`,
          payload,
        );
        notification.success({ message: "Expense updated successfully" });
      } else {
        await instance.post("/ExpenseDynamic", payload);
        notification.success({ message: "Expense added successfully" });
      }
      setIsAddEditModalOpen(false);
      setEditingExpense(null);
      form.resetFields();
      fetchExpenses(
        editingExpense ? pagination.current : 1,
        pagination.pageSize,
      );
    } catch (error) {
      notification.error({
        message: editingExpense
          ? "Failed to update expense"
          : "Failed to add expense",
        description: error.response?.data?.message || error.message,
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const filteredExpenses = expenses.filter((expense) => {
    const s = searchText.toLowerCase();
    return (
      expense.expenseTitle?.toLowerCase().includes(s) ||
      expense.description?.toLowerCase().includes(s) ||
      expense.employeeName?.toLowerCase().includes(s) ||
      expense.expenseCategoryName?.toLowerCase().includes(s)
    );
  });

  /* ── allColumnsMap for useColumnOrder ───────────────────────────────────── */
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      render: (_, __, index) =>
        (pagination.current - 1) * pagination.pageSize + index + 1,
      width: 80,
    },
    expenseTitle: {
      key: "expenseTitle",
      title: "Expense Name",
      dataIndex: "expenseTitle",
      render: (text) => <span className="font-medium">{text}</span>,
    },
    amount: {
      key: "amount",
      title: "Amount",
      dataIndex: "amount",
      render: (amount) => (
        <span className="font-semibold text-green-600">
          {formatCurrency(amount)}
        </span>
      ),
    },
    expenseCategoryName: {
      key: "expenseCategoryName",
      title: "Expense Category",
      dataIndex: "expenseCategoryName",
      render: (category) => (
        <Tag color={getCategoryColor(category)}>{category}</Tag>
      ),
    },
    employeeName: {
      key: "employeeName",
      title: "Employee Name",
      dataIndex: "employeeName",
      render: (text) => <span className="text-gray-600">{text || "-"}</span>,
    },
    expenseDate: {
      key: "expenseDate",
      title: "Date",
      dataIndex: "expenseDate",
      render: (date) => (date ? dayjs(date).format("MMM DD, YYYY") : "-"),
    },
    paymentMode: {
      key: "paymentMode", // ← was "paymentName"
      title: "Payment Mode",
      dataIndex: "paymentName", // renders paymentName text
      render: (method) => (
        <Tag color={getPaymentMethodColor(method)}>{method || "-"}</Tag>
      ),
    },

    description: {
      // ← new
      key: "description",
      title: "Description",
      dataIndex: "description",
      render: (text) => (
        <Tooltip title={text}>
          <span
            style={{
              maxWidth: 160,
              display: "inline-block",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {text || "-"}
          </span>
        </Tooltip>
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
            key: "edit",
            icon: <EditOutlined />,
            label: "Edit",
            onClick: () => handleEdit(record),
          },
        ];

        // if (roleName === "Admin") {
        //   items.push(
        //     { type: "divider" },
        //     {
        //       key: "delete",
        //       icon: <DeleteOutlined />,
        //       danger: true,
        //       label: (
        //         <Popconfirm
        //           title="Are you sure you want to delete?"
        //           onConfirm={() => handleDelete(record)}
        //           okText="Yes"
        //           cancelText="No"
        //         >
        //           <span style={{ color: "red" }}>Delete</span>
        //         </Popconfirm>
        //       ),
        //     }
        //   );
        // }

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

  // ── Dynamic columns map ───────────────────────────────────────────────────
  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce(
    (acc, field) => {
      acc[field.fieldCode] = {
        key: field.fieldCode,
        title: field.fieldName || field.fieldCode,
        render: (_, record) => {
          const rawValue = getFieldRawValue(record.fields, field);
          return <span>{formatFieldValue(field, rawValue)}</span>;
        },
      };
      return acc;
    },
    {},
  );

  /* ── useColumnOrder hook ─────────────────────────────────────────────────── */
  const {
    columnOrder,
    fetchColumnOrder,
    moveColumn,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
    updateVisibility,
  } = useColumnOrder({
    industryId,
    moduleName: "expense",
    fieldNameToColumnKey: EXPENSE_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: EXPENSE_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/ExpenseFieldLayout/visibility",
    moveEndpoint: "/ExpenseFieldLayout/move",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns = buildOrderedColumns();

  /* ---------------- JSX ---------------- */
  return (
    <>
      {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>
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
        />
      </div> */}

      <Main
        title="Expense"
        addButtonTitle=" Expense"
        columns={columns}
        dataSource={filteredExpenses}
        loading={loading}
        pagination={pagination}
        onTableChange={handleTableChange}
        rowKey="expenseId"
        onAddClick={handleAdd}
        showSearch
        searchValue={searchText}
        onSearchChange={setSearchText}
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
                fetchExpenses(pagination.current, pagination.pageSize)
              }
            />
          </>
        }
      />

      {/* ADD / EDIT MODAL */}
      <Modal
        title={editingExpense ? "Edit Expense" : "Add Expense "}
        open={isAddEditModalOpen}
        maskClosable={false}
        onCancel={() => {
          setIsAddEditModalOpen(false);
          setEditingExpense(null);
          form.resetFields();
        }}
        footer={null}
        width={900}
        styles={{
          body: {
            maxHeight: "75vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 8,
          },
        }}
      >
        {editLoading ? (
          <div
            style={{
              minHeight: 320,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <Spin
              indicator={<LoadingOutlined style={{ fontSize: 36 }} spin />}
              size="large"
            />
            <span style={{ color: "#888", fontSize: 14 }}>
              Loading expense data...
            </span>
          </div>
        ) : (
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <Form.Item
                  name="expenseTitle"
                  label="Expense Name"
                  rules={[
                    { required: true, message: "Please enter expense Name" },
                    max30Chars,
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();

                        const digitCount = (value.match(/\d/g) || []).length;

                        if (digitCount > 5) {
                          return Promise.reject(
                            new Error("Maximum 5 numbers are allowed"),
                          );
                        }

                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input placeholder="Enter expense Name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="expenseCategoryId"
                  label="Expense Category"
                  rules={[
                    { required: true, message: "Please select category" },
                  ]}
                >
                  <ExpenseCategorySelect industryId={industryId} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="employeeId" label="Employee">
                  <EmployeeSelect industryId={industryId} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="expenseDate"
                  label="Expense Date"
                  rules={[{ required: true, message: "Please select date" }]}
                >
                  <DatePicker style={{ width: "100%" }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="amount"
                  label="Amount"
                  rules={[
                    { required: true, message: "Please enter amount" },
                    {
                      pattern: /^\d+$/,
                      message: "Only digits are allowed",
                    },
                  ]}
                >
                  <InputNumber
                    placeholder="Enter amount"
                    style={{ width: "100%" }}
                    min={0}
                    controls={false}
                    onKeyPress={(e) => {
                      if (!/[0-9]/.test(e.key)) {
                        e.preventDefault();
                      }
                    }}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="paymentId"
                  label="Payment Mode"
                  rules={[
                    {
                      required: true,
                      message: "Please select payment mode",
                    },
                  ]}
                >
                  <PaymentModeSelect industryId={industryId} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="description" label="Description">
                  <Input.TextArea rows={3} placeholder="Enter description" />
                </Form.Item>
              </Col>

              {dynamicFieldsDefault.map((field) => (
                <Col xs={24} md={8} key={field.expenseFieldId}>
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
                  <Col xs={24} md={8} key={field.expenseFieldId}>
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
                      : `Show More Fields${hiddenFieldsCount > 1 ? "s" : ""}`}
                  </span>
                </Checkbox>
              </div>
            )}

            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
            >
              <AntdButton
                type="default"
                onClick={() => {
                  setIsAddEditModalOpen(false);
                  form.resetFields();
                }}
                style={{ width: 80, height: 36 }}
              >
                Cancel
              </AntdButton>
              <AntdButton
                type="primary"
                htmlType="submit"
                className="custom-btn"
                loading={submitLoading}
                style={{ width: 80, height: 36 }}
              >
                {editingExpense ? "Update Expense" : "Submit"}
              </AntdButton>
            </div>
          </Form>
        )}
      </Modal>

      {/* VIEW MODAL */}
      <Modal
        title="View Expense Details"
        open={isViewModalOpen}
        onCancel={() => {
          setIsViewModalOpen(false);
          setViewingExpense(null);
          setShowAdditional(false);
        }}
        footer={null}
        width={500}
        styles={{
          body: {
            maxHeight: "65vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 8,
          },
        }}
      >
        {viewingExpense && (
          <>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 14,
                padding: "8px 0",
              }}
            >
              {formFields.basicFields.map((field) => {
                let value;
                switch (field.fieldCode) {
                  case "EmployeeId": {
                    const empOpt = field.options?.find(
                      (opt) => opt.value === String(viewingExpense?.employeeId),
                    );
                    value =
                      empOpt?.label ||
                      viewingExpense?.employeeName ||
                      viewingExpense?.employeeId;
                    break;
                  }
                  case "ExpenseCategoryId": {
                    const catOpt = field.options?.find(
                      (opt) =>
                        opt.value === String(viewingExpense?.expenseCategoryId),
                    );
                    value =
                      catOpt?.label ||
                      viewingExpense?.expenseCategoryName ||
                      viewingExpense?.expenseCategoryId;
                    break;
                  }
                  case "ExpenseTitle":
                    value = viewingExpense?.expenseTitle;
                    break;
                  case "Description":
                    value = viewingExpense?.description;
                    break;
                  case "ExpenseDate":
                    value = viewingExpense?.expenseDate
                      ? dayjs(viewingExpense.expenseDate).format("MMM DD, YYYY")
                      : "-";
                    break;
                  case "Amount":
                    value = formatCurrency(viewingExpense?.amount);
                    break;
                  case "PaymentMode":
                    value = viewingExpense?.paymentName; // ✅ was paymentMode
                    break;
                  default:
                    value = "-";
                }

                return (
                  <div
                    key={field.fieldCode}
                    style={{ display: "flex", alignItems: "flex-start" }}
                  >
                    <span
                      style={{
                        fontWeight: 600,
                        minWidth: 160,
                        color: "#222",
                      }}
                    >
                      {field.label}:
                    </span>
                    <span style={{ color: "#444" }}>{value || "-"}</span>
                  </div>
                );
              })}

              {/* Additional fields */}
              {formFields.dynamicFields?.length > 0 && (
                <>
                  <Checkbox
                    checked={showAdditional}
                    onChange={(e) => setShowAdditional(e.target.checked)}
                    style={{ marginTop: 8 }}
                  >
                    Show More
                  </Checkbox>

                  {showAdditional && (
                    <div
                      className="small-scroll"
                      style={{
                        maxHeight: 180,
                        overflowY: "auto",
                        marginTop: 8,
                        paddingRight: 6,
                        borderTop: "1px solid #f0f0f0",
                        paddingTop: 10,
                      }}
                    >
                      {formFields.dynamicFields.map((field) => {
                        const rawValue = getFieldRawValue(
                          viewingExpense.fields,
                          field,
                        );

                        return (
                          <div
                            key={field.expenseFieldId}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              marginBottom: 12,
                            }}
                          >
                            <span
                              style={{
                                fontWeight: 600,
                                minWidth: 160,
                                color: "#222",
                              }}
                            >
                              {field.fieldName}:
                            </span>
                            <span style={{ color: "#444" }}>
                              {formatFieldValue(field, rawValue)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: 24,
              }}
            >
              <AntdButton
                onClick={() => {
                  setIsViewModalOpen(false);
                  setViewingExpense(null);
                }}
              >
                Close
              </AntdButton>
            </div>
          </>
        )}
      </Modal>

      {/* SETTINGS MODAL */}
      <ExpenseModal
        open={isSettingsOpen}
        onClose={() => {
          setIsSettingsOpen(false);
          fetchFormFields();
        }}
      />
    </>
  );
};

export default ExpensePage;
