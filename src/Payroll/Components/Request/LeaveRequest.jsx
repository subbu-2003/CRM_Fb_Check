import React, { useState, useEffect } from "react";
import { Modal, Form, Input, Row, Col, message } from "antd";
import { Button, DatePicker, Select, Tag } from "antd";
import Main from "../../../layout/Main";
import instance from "../../../Axios";
import { getActionColumn } from "../../../utils/ActionModal";
import dayjs from "dayjs";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
dayjs.extend(isSameOrBefore);
dayjs.extend(isSameOrAfter);
import { getColumnFilterProps } from "../../../utils/tableFilters";
import RefreshButton from "../../../Components/button/RefreshButton";

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return dayjs(dateStr).format("DD MMM YYYY");
};

const LeaveRequest = () => {
  const [formModal, setFormModal] = useState({ open: false });
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [requests, setRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });
  const [searchText, setSearchText] = useState("");

  const [dateError, setDateError] = useState("");

  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const roleName = localStorage.getItem("roleName");
  const employeeId = Number(localStorage.getItem("employeeId"));

  const fetchLeaveTypes = async () => {
    try {
      const balanceRes = await instance.get(
        `/LeaveBalance/employee-grid/${industryId}/${employeeId}`,
      );
      const balanceLeaves = balanceRes.data?.data?.leaves || [];

      const summaryRes = await instance.get(
        `/EmployeeLeaveAssignment/summary/paged?industryId=${industryId}&pageNumber=1&pageSize=1000`,
      );
      const summaryData = summaryRes.data?.data || [];
      const employeeSummary = summaryData.find(
        (e) => e.employeeId === employeeId,
      );
      const activeLeaveIds = new Set(
        (employeeSummary?.leaves || [])
          .filter((l) => l.isActive === 1)
          .map((l) => l.leaveTypeId),
      );

      const merged = balanceLeaves
        .filter((l) => activeLeaveIds.has(l.leaveTypeId))
        .map((l) => ({
          leaveTypeId: l.leaveTypeId,
          leaveName: l.leaveName,
          balance: l.balance,
        }));

      const hasAnyBalance = merged.some((l) => l.balance > 0);

      if (!hasAnyBalance) {
        setLeaveTypes([
          { leaveTypeId: 0, leaveName: "LOP (Loss of Pay)", balance: null },
        ]);
      } else {
        setLeaveTypes(merged);
      }
    } catch (err) {
      console.error("Failed to fetch leave types:", err);
    }
  };

  const fetchTableData = async () => {
    try {
      setTableLoading(true);

      let raw = [];

      if (roleName !== "Admin") {
        const res = await instance.get(
          `/EmployeeRequest/industry/${industryId}/employee/${employeeId}`,
        );
        raw = Array.isArray(res.data) ? res.data : [];
      } else {
        const res = await instance.get(
          `/EmployeeRequest/industry/${industryId}`,
        );
        raw = Array.isArray(res.data) ? res.data : [];
      }

      setAllRequests(raw);

      let list = raw.filter((item) => item.requestType === "Leave");

      if (searchText.trim()) {
        const search = searchText.toLowerCase();
        list = list.filter(
          (item) =>
            item.employee?.employeeName?.toLowerCase().includes(search) ||
            item.status?.toLowerCase().includes(search) ||
            item.reason?.toLowerCase().includes(search),
        );
      }

      setRequests(list);
    } catch (err) {
      console.error("Failed to fetch requests:", err);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      await fetchLeaveTypes();
      fetchTableData();
    };
    load();
  }, []);

  useEffect(() => {
    setPagination((p) => ({ ...p, current: 1 }));
    const timer = setTimeout(() => {
      fetchTableData();
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const handleStatusChange = async (id, status) => {
    try {
      await instance.put(`/EmployeeRequest/status`, {
        ids: [Number(id)],
        status,
        approvedBy: Number(employeeId),
      });
      message.success(`Request ${status} successfully`);
      fetchTableData();
    } catch (err) {
      console.error("Status update failed:", err);
      message.error("Failed to update status");
      throw err;
    }
  };

  const tableData = requests.map((item) => ({
    key: item.id,
    employeeId: item.employeeId,
    appliedOn: formatDate(item.createdDate),
    fromDate: formatDate(item.leaveFromDate),
    toDate: formatDate(item.leaveToDate),
    requestedDate: `${formatDate(item.leaveFromDate)} - ${formatDate(item.leaveToDate)}`,
    status: item.status,
    employeeName: item.employee?.employeeName || "-",
    leaveType:
      leaveTypes.find((leave) => leave.leaveTypeId === item.leaveTypeId)
        ?.leaveName || "-",
    leaveDayType: item.leaveDayType || "-",
    reason: item.reason || "-",
  }));

  const activeOwnRequests = allRequests.filter(
    (item) =>
      item.employeeId === employeeId &&
      item.status !== "Withdraw" &&
      item.status !== "Rejected",
  );

  const existingRanges = activeOwnRequests
    .filter((item) => item.requestType === "Leave")
    .map((item) => ({
      from: dayjs(item.leaveFromDate).startOf("day"),
      to: dayjs(item.leaveToDate).startOf("day"),
    }));

  const attendanceDates = activeOwnRequests
    .filter((item) => item.requestType === "Attendance")
    .map((item) => dayjs(item.requestDate).startOf("day"));

  const isRangeOverlapping = (from, to) => {
    const leaveConflict = existingRanges.some(
      (r) =>
        from.isSameOrBefore(r.to, "day") && to.isSameOrAfter(r.from, "day"),
    );
    if (leaveConflict) return true;

    return attendanceDates.some(
      (d) => d.isSameOrAfter(from, "day") && d.isSameOrBefore(to, "day"),
    );
  };

  const leaveOptions = leaveTypes.map((item) => ({
    label: item.leaveName,
    value: item.leaveTypeId,
    disabled: false,
    balance: item.balance,
  }));

  const columns = [
    {
      title: "Applied On",
      dataIndex: "appliedOn",
      ...getColumnFilterProps(tableData, "appliedOn"),
    },
    ...(roleName === "Admin"
      ? [
          {
            title: "Employee",
            dataIndex: "employeeName",
            ...getColumnFilterProps(tableData, "employeeName"),
          },
        ]
      : []),
    {
      title: "Requested Date",
      dataIndex: "requestedDate",
      ...getColumnFilterProps(tableData, "requestedDate"),
    },
    {
      title: "Leave Type",
      dataIndex: "leaveType",
      ...getColumnFilterProps(tableData, "leaveType"),
    },
    {
      title: "Leave Day Type",
      dataIndex: "leaveDayType",
      ...getColumnFilterProps(tableData, "leaveDayType"),
      render: (type) => {
        const labelMap = {
          FullDay: "Full Day",
          FirstHalf: "First Half",
          SecondHalf: "Second Half",
        };
        return labelMap[type] || type || "-";
      },
    },
    {
      title: "Reason",
      dataIndex: "reason",
      ellipsis: true,
      ...getColumnFilterProps(tableData, "reason"),
    },
    {
      title: "Status",
      dataIndex: "status",
      ...getColumnFilterProps(tableData, "status"),
      render: (status) => (
        <Tag
          color={
            status === "Approved"
              ? "green"
              : status === "Pending"
                ? "orange"
                : status === "Rejected"
                  ? "red"
                  : "default"
          }
        >
          {status}
        </Tag>
      ),
    },
    getActionColumn({
      roleName,
      employeeId,
      onApprove: (record) => handleStatusChange(record.key, "Approved"),
      onReject: (record) => handleStatusChange(record.key, "Rejected"),
      onWithdraw: (record) => {
        if (record.status !== "Pending") return;
        return handleStatusChange(record.key, "Withdraw");
      },
      recordNameKey: "employeeName",
    }),
  ];

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const values = await form.validateFields();

      const from = values.requestDate[0].startOf("day");
      const to = values.requestDate[1].startOf("day");

      if (isRangeOverlapping(from, to)) {
        setDateError(
          "Already submitted a attendance request for this date.",
        );
        setLoading(false);
        return;
      }

      const leaveFromDate = values.requestDate[0].format("YYYY-MM-DDT00:00:00");
      const leaveToDate = values.requestDate[1].format("YYYY-MM-DDT00:00:00");
      const now = dayjs().format("YYYY-MM-DDTHH:mm:ss");
      const selectedDayType = values.leaveDayType;
      const isFullDay = selectedDayType === "FullDay";
      const isLOP = values.quickAction === 0;

      const payload = isLOP
        ? {
            id: 0,
            industryId,
            employeeId,
            requestDate: leaveFromDate,
            requestType: "Leave",
            actionType: selectedDayType,
            leaveTypeId: 0,
            leaveFromDate,
            leaveToDate,
            leaveDayType: selectedDayType,
            reason: values.reason,
            status: "Pending",
            createdDate: now,
            updatedDate: now,
            oldStatus: "",
            employee: {
              employeeName: "Frontend User",
              designationName: "Employee",
            },
          }
        : {
            id: 0,
            industryId,
            employeeId,
            requestDate: leaveFromDate,
            requestType: "Leave",
            actionType: selectedDayType,
            requestedInTime: leaveFromDate,
            requestedOutTime: leaveToDate,
            requestedHours: isFullDay ? 8 : 4,
            leaveTypeId: values.quickAction,
            leaveFromDate,
            leaveToDate,
            leaveDayType: selectedDayType,
            reason: values.reason,
            status: "Pending",
            createdDate: now,
            updatedDate: now,
            oldStatus: "",
            employee: {
              employeeName: "Frontend User",
              designationName: "Employee",
            },
          };

      await instance.post(`/EmployeeRequest`, payload);

      message.success("Leave request submitted successfully!");
      form.resetFields();
      setFormModal({ open: false });
      fetchTableData();
    } catch (err) {
      console.error("Submit failed:", err.response?.data);
      const errorData = err.response?.data;
      let errorMsg = "Failed to submit leave request";
      if (typeof errorData === "string") {
        errorMsg = errorData;
      } else if (errorData?.title) {
        errorMsg = errorData.title;
      } else if (errorData?.errors) {
        const firstError = Object.values(errorData.errors)[0];
        if (Array.isArray(firstError)) errorMsg = firstError[0];
      }
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Main
        title="Leave Request"
        columns={columns}
        dataSource={tableData}
        rowKey="key"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => {
            setPagination((p) => ({ ...p, current: page, pageSize }));
          },
        }}
        showSearch={roleName === "Admin"}
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        loading={tableLoading}
        addButtonTitle="Leave Request"
        onAddClick={() => setFormModal({ open: true })}
        extraActions={
          <RefreshButton
            onRefresh={async () => {
              await fetchLeaveTypes();
              fetchTableData();
            }}
          />
        }
      />

      <Modal
        title="Leave Request"
        open={formModal.open}
        width={800}
        onCancel={() => {
          form.resetFields();
          setDateError("");
          setFormModal({ open: false });
        }}
        footer={null}
        styles={{
          body: {
            maxHeight: "75vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 8,
          },
        }}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="requestDate"
                label="Request Date"
                rules={[
                  { required: true, message: "Please select a date range" },
                ]}
              >
                <DatePicker.RangePicker
                  style={{ width: "100%" }}
                  onChange={(dates) => {
                    if (!dates || !dates[0] || !dates[1]) {
                      setDateError("");
                      return;
                    }
                    if (
                      isRangeOverlapping(
                        dates[0].startOf("day"),
                        dates[1].startOf("day"),
                      )
                    ) {
                      setDateError(
                        "Already submitted attendance request for this date.",
                      );
                    } else {
                      setDateError("");
                    }
                  }}
                />
              </Form.Item>
              {dateError && (
                <div
                  style={{
                    color: "#ff4d4f",
                    fontSize: 12,
                    marginTop: -16,
                    marginBottom: 8,
                  }}
                >
                  {dateError}
                </div>
              )}
            </Col>
            <Col span={8}>
              <Form.Item
                name="requestType"
                label="Request Type"
                initialValue="Leave"
              >
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="quickAction"
                label="Leave Type"
                rules={[
                  { required: true, message: "Please select a leave type" },
                ]}
              >
                <Select
                  options={leaveOptions}
                  placeholder="Select leave type"
                  showSearch
                  filterOption={(input, option) =>
                    option.label?.toLowerCase().includes(input.toLowerCase())
                  }
                  optionRender={(option) => (
                    <span
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span>{option.label}</span>
                      <span
                        style={{
                          fontSize: 12,
                          color:
                            option.data.balance === null
                              ? "#faad14"
                              : option.data.balance > 0
                                ? "#52c41a"
                                : "#999",
                          fontWeight: 500,
                        }}
                      >
                        {option.data.balance === null
                          ? "Unpaid"
                          : `${option.data.balance} left`}
                      </span>
                    </span>
                  )}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="leaveDayType"
                label="Leave Day Type"
                rules={[{ required: true, message: "Please select day type" }]}
              >
                <Select
                  placeholder="Select day type"
                  showSearch
                  filterOption={(input, option) =>
                    option.label.toLowerCase().includes(input.toLowerCase())
                  }
                  options={[
                    { label: "Full Day", value: "FullDay" },
                    { label: "First Half", value: "FirstHalf" },
                    { label: "Second Half", value: "SecondHalf" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={16}>
              <Form.Item
                name="reason"
                label="Reason"
                rules={[{ required: true, message: "Please enter a reason" }]}
              >
                <Input.TextArea rows={2} placeholder="Enter reason for leave" />
              </Form.Item>
            </Col>
          </Row>
          <div style={{ textAlign: "right" }}>
            <Button
              onClick={() => {
                form.resetFields();
                setFormModal({ open: false });
              }}
              style={{ width: 80, height: 36, fontWeight: "normal" }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              className="custom-btn"
              style={{
                width: 80,
                height: 36,
                fontWeight: "normal",
                marginLeft: 10,
              }}
              onClick={handleSubmit}
              loading={loading}
            >
              Submit
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  );
};

export default LeaveRequest;
