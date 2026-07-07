import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  Button,
  Modal,
  Form,
  Input,
  Radio,
  Row,
  Col,
  Switch,
  message,
  Tag,
} from "antd";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import instance from "../../../Axios";
import { getActionColumn } from "../../../utils/ActionModal";
import { useNavigate } from "react-router-dom";
import RefreshButton from "../../../Components/button/RefreshButton";

// ── Field Config ──────────────────────────────────────────────────────────────
const LEAVE_FIELDS = [
  {
    name: "leaveName",
    label: "Leave Name",
    required: true,
    placeholder: "Leave Name",
    colSpan: 8,
    rules: [
      { required: true, message: "Please enter leave name" },
      { pattern: /^[a-zA-Z\s]*$/, message: "Only letters are allowed" },
      { max: 30, message: "Leave name cannot exceed 30 characters" },
    ],
  },
  {
    name: "alias",
    label: "Alias",
    required: true,
    placeholder: "Alias",
    colSpan: 8,
    rules: [
      { required: true, message: "Please enter Alias name" },
      { pattern: /^[a-zA-Z\s]*$/, message: "Only letters are allowed" },
      { max: 30, message: "Alias name cannot exceed 30 characters" },
    ],
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    placeholder: "Description",
    colSpan: 8,
    rows: 1,
  },
  {
    name: "numberOfAllocation",
    label: "Number Of Auto Allocation Leaves",
    required: true,
    type: "number",
    placeholder: "Enter Number Of Leaves",
    colSpan: 8,
  },
  {
    name: "allocationType",
    label: "",
    type: "radio",
    colSpan: 24,
    options: [
      { label: "Every Month", value: "Monthly" },
      { label: "Every Calendar Year", value: "Yearly" },
    ],
  },
  {
    name: "carryForward",
    label: "Carry Forward",
    required: true,
    type: "number",
    placeholder: "0",
    colSpan: 8,
  },
];

// ── Display Helpers ───────────────────────────────────────────────────────────
const formatAutoAllocation = (allocationType, allocationCount) => {
  if (!allocationType || allocationCount == null) return "-";
  const label =
    allocationType === "Yearly" ? "Every Calendar Year" : "Every Month";
  return `${label} ${allocationCount}`;
};

const formatCarryForward = (carryForwardType, carryForwardLimit) => {
  if (!carryForwardType || carryForwardType === "None") return "-";
  const label =
    carryForwardType === "Yearly"
      ? "End Of Every Calendar Year"
      : "End Of Every Month";
  return `${label} ${carryForwardLimit}`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ── Leave Form Modal ──────────────────────────────────────────────────────────
const LeaveFormModal = ({
  open,
  type,
  record,
  onClose,
  onSubmit,
  submitting,
}) => {
  const [form] = Form.useForm();
  const encashmentValue = Form.useWatch("encashmentOfLeave", form);

  const carryForwardTypeValue = Form.useWatch("carryForwardType", form);

  // AFTER
  const prevCarryForwardType = React.useRef(null);

  useEffect(() => {
    if (
      carryForwardTypeValue === "None" &&
      prevCarryForwardType.current !== null &&
      prevCarryForwardType.current !== "None"
    ) {
      form.setFieldsValue({ carryForward: 0 });
    }
    prevCarryForwardType.current = carryForwardTypeValue;
  }, [carryForwardTypeValue, form]);

  useEffect(() => {
    if (!open) return;

    if (type === "edit" && record) {
      form.setFieldsValue({
        leaveName: record.leaveName,
        alias: record.alias,
        description: record.description,
        numberOfAllocation: record.numberOfAllocation,
        allocationType: record.allocationType || "Monthly",
        carryForward: record.carryForward,
        carryForwardType: record.carryForwardType || "None",
        encashmentOfLeave: record.encashmentOfLeave || "off",
      });
    } else {
      form.resetFields();

      form.setFieldsValue({
        allocationType: "Monthly",
        carryForwardType: "None",
        encashmentOfLeave: "off",
        carryForward: 0,
      });
    }
  }, [open, type, record, form]);

  const handleClose = () => {
    onClose();
  };

  const handleSubmit = () => {
    form
      .validateFields()
      .then((values) => {
        onSubmit(values, type);
      })
      .catch(() => {});
  };

  return (
    <Modal
      title={type === "edit" ? "Edit Leave" : "Add Leave"}
      open={open}
      onCancel={handleClose}
      maskClosable={false}
      destroyOnHidden
      footer={null}
      width={900}
      styles={{
        body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" },
      }}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <style>{`
          .ant-form-item-label > label {
            font-weight: 400 !important;
            font-size: 14px !important;
            color: #595959;
          }
        `}</style>
        <Row gutter={[16, 8]}>
          {LEAVE_FIELDS.map((field) => {
            if (field.name === "numberOfAllocation") {
              return (
                <React.Fragment key="allocation-group">
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="numberOfAllocation"
                      label="Number Of Auto Allocation Leaves"
                      rules={[
                        { required: true, message: "Enter Number Of Leaves" },
                        {
                          validator: (_, value) => {
                            if (
                              value === undefined ||
                              value === null ||
                              value === ""
                            ) {
                              return Promise.resolve();
                            }

                            if (Number(value) <= 0) {
                              return Promise.reject(
                                new Error(
                                  "Number of leaves must be greater than 0",
                                ),
                              );
                            }

                            return Promise.resolve();
                          },
                        },
                      ]}
                    >
                      <Input
                        type="number"
                        min={1}
                        placeholder="Enter Number Of Leaves"
                        onKeyDown={(e) => {
                          if (["-", "e", "E", "+"].includes(e.key)) {
                            e.preventDefault();
                          }
                        }}
                        onWheel={(e) => e.target.blur()}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={16}>
                    <Form.Item name="allocationType" label=" " colon={false}>
                      <Radio.Group style={{ display: "flex", gap: 20 }}>
                        <Radio value="Monthly">Every Month</Radio>
                        <Radio value="Yearly">Every Calendar Year</Radio>
                      </Radio.Group>
                    </Form.Item>
                  </Col>
                </React.Fragment>
              );
            }

            if (field.name === "carryForward") {
              return (
                <React.Fragment key="carryForward-group">
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="carryForward"
                      label="Carry Forward"
                      rules={[
                        { required: true, message: "Enter Carry Forward" },
                        // AFTER
                        {
                          validator: (_, value) => {
                            if (
                              value === undefined ||
                              value === null ||
                              value === ""
                            ) {
                              return Promise.resolve();
                            }
                            if (Number(value) < 0) {
                              return Promise.reject(
                                new Error("Negative values are not allowed"),
                              );
                            }
                            return Promise.resolve();
                          },
                        },
                      ]}
                    >
                      <Input
                        type="number"
                        placeholder="0"
                        disabled={carryForwardTypeValue === "None"}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={16}>
                    <Form.Item name="carryForwardType" label=" " colon={false}>
                      <Radio.Group style={{ display: "flex", gap: 20 }}>
                        <Radio value="Monthly">End Of Every Month</Radio>
                        <Radio value="Yearly">End Of Every Calendar Year</Radio>
                        <Radio value="None">None</Radio>
                      </Radio.Group>
                    </Form.Item>
                  </Col>

                  {encashmentValue === "on" && (
                    <>
                      <Col xs={24} md={8}>
                        <Form.Item
                          name="encashmentLimit"
                          label="Encashment Limit"
                        >
                          <Input type="number" placeholder="Enter limit" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={16}>
                        <Form.Item
                          name="encashmentType"
                          label=" "
                          colon={false}
                        >
                          <Radio.Group style={{ display: "flex", gap: 20 }}>
                            <Radio value="Monthly">Every Month</Radio>
                            <Radio value="Yearly">Every Calendar Year</Radio>
                          </Radio.Group>
                        </Form.Item>
                      </Col>
                    </>
                  )}

                  <Col xs={24} md={8}>
                    <Form.Item
                      name="encashmentOfLeave"
                      label="Encashment Of Leave"
                    >
                      <Radio.Group>
                        <Radio value="off">Off</Radio>
                        <Radio value="on">On</Radio>
                      </Radio.Group>
                    </Form.Item>
                  </Col>
                </React.Fragment>
              );
            }

            if (
              [
                "carryForwardType",
                "encashmentOfLeave",
                "allocationType",
              ].includes(field.name)
            )
              return null;

            return (
              <Col xs={24} md={field.colSpan} key={field.name}>
                <Form.Item
                  name={field.name}
                  label={field.label}
                  rules={
                    field.rules
                      ? field.rules
                      : field.required
                        ? [
                            {
                              required: true,
                              message: `Please enter ${field.label}`,
                            },
                          ]
                        : []
                  }
                >
                  {field.type === "textarea" ? (
                    <Input.TextArea
                      rows={field.rows || 1}
                      placeholder={field.placeholder}
                    />
                  ) : (
                    <Input
                      type={field.type || "text"}
                      placeholder={field.placeholder}
                    />
                  )}
                </Form.Item>
              </Col>
            );
          })}
        </Row>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            marginTop: 8,
          }}
        >
          <Button
            disabled={submitting}
            onClick={handleClose}
            style={{ width: 80, height: 36, fontWeight: "normal" }}
          >
            Cancel
          </Button>
          <Button
            type="primary"
            className="custom-btn"
            loading={submitting}
            onClick={handleSubmit}
            style={{ width: 80, height: 36, fontWeight: "normal" }}
          >
            {type === "edit" ? "Update" : "Submit"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
const LeaveCreate = () => {
  const [dataSource, setDataSource] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState("");

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });
  const [formModal, setFormModal] = useState({
    open: false,
    type: null,
    record: null,
  });

  const industryId = Number(localStorage.getItem("industryId")) || 1;

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchLeaveTypes = useCallback(
    async (page = 1, pageSize = 10, search = "") => {
      try {
        setLoading(true);
        const res = await instance.get(`/LeaveType/paged`, {
          params: {
            industryId,
            pageNumber: page,
            pageSize,
            search: search || undefined,
          },
        });
        const raw = res.data;
        const list = raw?.data || [];
        const mapped = list.map((item) => ({
          id: item.leaveTypeId,
          leaveTypeId: item.leaveTypeId,
          leaveName: item.leaveName,
          alias: item.alias,
          description: item.description,
          allocationType: item.allocationType,
          allocationCount: item.allocationCount,
          carryForwardType: item.carryForwardType,
          carryForwardLimit: item.carryForwardLimit,
          isEncashmentAllowed: item.isEncashmentAllowed,
          isActive: item.isActive,
          createdDate: item.createdDate,
          autoAllocation: formatAutoAllocation(
            item.allocationType,
            item.allocationCount,
          ),
          carryForward: formatCarryForward(
            item.carryForwardType,
            item.carryForwardLimit,
          ),
          createdOn: formatDate(item.createdDate),
        }));

        mapped.push({
          id: "lop-static",
          leaveTypeId: 0,
          leaveName: "LOP",
          alias: "LOP",
          description: "Loss Of Pay",
          allocationType: null,
          allocationCount: 0,
          carryForwardType: "None",
          carryForwardLimit: 0,
          isEncashmentAllowed: false,
          isActive: true,
          createdDate: null,
          autoAllocation: "-",
          carryForward: "-",
          createdOn: "-",
        });
        setDataSource(mapped);
        setPagination((prev) => ({
          ...prev,
          current: page,
          pageSize,
          total: raw?.totalCount || 0,
        }));
      } catch {
        // message.error("Error fetching leave types");
      } finally {
        setLoading(false);
      }
    },
    [industryId],
  );

  useEffect(() => {
    fetchLeaveTypes(1, pagination.pageSize, "");
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeaveTypes(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const handlePageChange = (page, pageSize) => {
    fetchLeaveTypes(page, pageSize, searchText);
  };

  // ── Single Toggle isActive ────────────────────────────────────────────────
  const handleToggleActive = useCallback(async (record, checked) => {
    // Optimistic UI update
    setDataSource((prev) =>
      prev.map((r) => (r.id === record.id ? { ...r, isActive: checked } : r)),
    );
    try {
      await instance.patch("/LeaveType/status", {
        leaveTypeIds: [record.leaveTypeId],
        isActive: checked,
      });
      message.success(
        `${record.leaveName} ${checked ? "activated" : "deactivated"}`,
      );
    } catch {
      // Revert on failure
      setDataSource((prev) =>
        prev.map((r) =>
          r.id === record.id ? { ...r, isActive: !checked } : r,
        ),
      );
      message.error("Failed to update status");
    }
  }, []);

  // ── Create / Update ───────────────────────────────────────────────────────
  const handleSubmit = async (values, type) => {
    const nameExists = dataSource.some(
      (item) =>
        item.leaveName?.toLowerCase() === values.leaveName.toLowerCase() &&
        item.leaveTypeId !==
          (type === "edit" ? formModal.record.leaveTypeId : null),
    );

    const aliasExists = dataSource.some(
      (item) =>
        item.alias?.toLowerCase() === values.alias.toLowerCase() &&
        item.leaveTypeId !==
          (type === "edit" ? formModal.record.leaveTypeId : null),
    );

    // ✅ Both same
    if (nameExists && aliasExists) {
      message.error("Leave name & alias already exist for this industry");
      return;
    }

    // ✅ Only name duplicate
    if (nameExists) {
      message.error("Leave name already exists, use a different leave name");
      return;
    }

    // ✅ Only alias duplicate
    if (aliasExists) {
      message.error("Alias already exists, use a different alias");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        leaveTypeId: type === "edit" ? formModal.record.leaveTypeId : 0,
        industryId,
        leaveName: values.leaveName || "",
        alias: values.alias || "",
        description: values.description || "",
        allocationType: values.allocationType || "Monthly",
        allocationCount: Number(values.numberOfAllocation) || 0,
        carryForwardType: values.carryForwardType || "None",
        // AFTER
        carryForward:
          Number(values.carryForward) >= 0 ? Number(values.carryForward) : 0,
        isEncashmentAllowed: values.encashmentOfLeave === "on",
        isActive: true,
        createdDate:
          type === "edit"
            ? formModal.record.createdDate
            : new Date().toISOString(),
        updatedDate: new Date().toISOString(),
      };
      if (type === "edit") {
        await instance.put("/LeaveType", payload);
      } else {
        await instance.post("/LeaveType", payload);
      }
      message.success(
        type === "edit"
          ? "Leave updated successfully"
          : "Leave created successfully",
      );
      setFormModal({ open: false, type: null, record: null });
      fetchLeaveTypes(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      console.error(err);
      message.error("Error saving leave type");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Columns ───────────────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      {
        title: "Leave Name",
        dataIndex: "leaveName",
        ...getColumnFilterProps(dataSource, "leaveName"),
      },
      {
        title: "Alias",
        dataIndex: "alias",
        ...getColumnFilterProps(dataSource, "alias"),
      },
      {
        title: "Auto Allocation",
        dataIndex: "autoAllocation",
        ...getColumnFilterProps(dataSource, "autoAllocation"),
      },
      {
        title: "Carry Forward",
        dataIndex: "carryForward",
        ...getColumnFilterProps(dataSource, "carryForward"),
      },
      {
        title: "Created On",
        dataIndex: "createdOn",
        ...getColumnFilterProps(dataSource, "createdOn"),
      },
      {
        title: "Status",
        dataIndex: "isActive",
        width: 100,
        align: "center",
        render: (isActive, record) =>
          record.leaveTypeId === 0 ? (
            <Tag color="green">Active</Tag>
          ) : (
            <Switch
              checked={isActive}
              size="small"
              onChange={(checked) => handleToggleActive(record, checked)}
            />
          ),
      },
      (() => {
        const actionCol = getActionColumn({
          roleName: "Admin",
          onEdit: (rec) => {
            if (rec.leaveTypeId === 0) return; // LOP isn't editable
            setFormModal({
              open: true,
              type: "edit",
              record: {
                ...rec,
                numberOfAllocation: rec.allocationCount,
                carryForward: rec.carryForwardLimit,
                allocationType: rec.allocationType || "Monthly",
                carryForwardType: rec.carryForwardType || "None",
                encashmentOfLeave: rec.isEncashmentAllowed ? "on" : "off",
              },
            });
          },
        });
        const originalRender = actionCol.render;
        return {
          ...actionCol,
          render: (val, record, index) =>
            record.leaveTypeId === 0
              ? null
              : originalRender(val, record, index),
        };
      })(),
    ],
    [dataSource, handleToggleActive],
  );

  // ── JSX ───────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }`}</style>

      <Main
        title="Leave Create"
        columns={columns}
        dataSource={dataSource}
        rowKey="id"
        loading={loading}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) => {
            fetchLeaveTypes(1, size, searchText);
          },
        }}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        addButtonTitle="Leave"
        onAddClick={() =>
          setFormModal({ open: true, type: "add", record: null })
        }
        extraActions={<RefreshButton onRefresh={fetchLeaveTypes} />}
      />

      <LeaveFormModal
        open={formModal.open}
        type={formModal.type}
        record={formModal.record}
        onClose={() => setFormModal({ open: false, type: null, record: null })}
        onSubmit={handleSubmit}
        submitting={submitting}
      />
    </>
  );
};

export default LeaveCreate;
