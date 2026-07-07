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

const buildPunchTimes = (dateStr, actionType, settings) => {
  const base = dayjs(dateStr).startOf("day");

  const fullDayHours = settings?.fullDayHours ?? 8;
  const halfDayHours = settings?.halfDayHours ?? 4;

  const shiftStart = base.hour(9).minute(0).second(0);

  if (actionType === "FullDay") {
    return {
      requestedInTime: shiftStart.toISOString(),
      requestedOutTime: shiftStart.add(fullDayHours, "hour").toISOString(),
    };
  }
  if (actionType === "FirstHalf") {
    return {
      requestedInTime: shiftStart.toISOString(),
      requestedOutTime: shiftStart.add(halfDayHours, "hour").toISOString(),
    };
  }
  // SecondHalf
  const secondHalfStart = shiftStart.add(halfDayHours, "hour");
  return {
    requestedInTime: secondHalfStart.toISOString(),
    requestedOutTime: secondHalfStart.add(halfDayHours, "hour").toISOString(),
  };
};

const AttendanceRequest = () => {
  const [formModal, setFormModal] = useState({ open: false });
  const [form] = Form.useForm();
  const [requests, setRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });

  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const roleName = localStorage.getItem("roleName");
  const employeeId = Number(localStorage.getItem("employeeId"));

  const [attendanceSettings, setAttendanceSettings] = useState(null);
  const [dateError, setDateError] = useState("");

  const fetchAttendanceSettings = async () => {
    try {
      const res = await instance.get(
        `/attendance-settings/industry/${industryId}`,
      );
      const activeSetting = (res.data || []).find((x) => x.isActive);
      setAttendanceSettings(activeSetting || null);
    } catch (err) {
      console.error("Failed to fetch attendance settings", err);
    }
  };

  const fetchTableData = async () => {
    try {
      setTableLoading(true);

      const res = await instance.get(`/EmployeeRequest/industry/${industryId}`);
      const raw = Array.isArray(res.data) ? res.data : [];

      // keep full raw list (Leave + Attendance) for date-conflict checks
      setAllRequests(raw);

      let filtered = raw.filter((item) => item.requestType === "Attendance");

      if (roleName !== "Admin") {
        filtered = filtered.filter((item) => item.employeeId === employeeId);
      }

      if (searchText.trim()) {
        const search = searchText.toLowerCase();
        filtered = filtered.filter(
          (item) =>
            item.employee?.employeeName?.toLowerCase().includes(search) ||
            item.status?.toLowerCase().includes(search) ||
            item.reason?.toLowerCase().includes(search),
        );
      }

      setRequests(filtered);
    } catch (err) {
      console.error("Failed to fetch requests:", err);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    fetchTableData();
    fetchAttendanceSettings();
  }, []);

  useEffect(() => {
    setPagination((p) => ({ ...p, current: 1 }));
    const timer = setTimeout(() => fetchTableData(), 400);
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
      console.error("Status update error:", err);
      message.error("Failed to update status");
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();

      if (isDateConflicting(values.requestDate)) {
        setDateError(
          "You have already submitted a leave or attendance request for this date.",
        );
        setLoading(false);
        return;
      }

      const requestDate = values.requestDate.format("YYYY-MM-DDT00:00:00");
      const now = dayjs().format("YYYY-MM-DDTHH:mm:ss");

      const fullDayHours = attendanceSettings?.fullDayHours ?? 8;
      const halfDayHours = attendanceSettings?.halfDayHours ?? 4;

      const requestedHours =
        values.actionType === "FullDay" ? fullDayHours : halfDayHours;

      const { requestedInTime, requestedOutTime } = buildPunchTimes(
        requestDate,
        values.actionType,
        attendanceSettings,
      );

      const payload = {
        id: 0,
        industryId,
        employeeId,
        requestDate,
        requestType: "Attendance",
        actionType: values.actionType,
        requestedInTime,
        requestedOutTime,
        requestedHours,
        oldStatus: "",
        leaveTypeId: 0,
        leaveFromDate: requestDate,
        leaveToDate: requestDate,
        leaveDayType: values.actionType,
        reason: values.reason,
        status: "Pending",
        approvedBy: 0,
        approvedDate: now,
        createdDate: now,
        updatedDate: now,
        employee: {
          employeeName: "",
          designationName: "",
        },
      };

      await instance.post(`/EmployeeRequest`, payload);
      message.success("Attendance request submitted successfully!");
      form.resetFields();
      setFormModal({ open: false });
      fetchTableData();
    } catch (err) {
      console.error(err);
      message.error("Failed to submit attendance request");
    } finally {
      setLoading(false);
    }
  };

  const activeOwnRequests = allRequests.filter(
    (item) =>
      item.employeeId === employeeId &&
      item.status !== "Withdraw" &&
      item.status !== "Rejected",
  );

  const requestedDates = activeOwnRequests
    .filter((item) => item.requestType === "Attendance")
    .map((item) => dayjs(item.requestDate).format("YYYY-MM-DD"));

  const leaveRanges = activeOwnRequests
    .filter((item) => item.requestType === "Leave")
    .map((item) => ({
      from: dayjs(item.leaveFromDate).startOf("day"),
      to: dayjs(item.leaveToDate).startOf("day"),
    }));

  const isDateConflicting = (date) => {
    const d = date.startOf("day");
    if (requestedDates.includes(d.format("YYYY-MM-DD"))) return true;
    return leaveRanges.some(
      (r) => d.isSameOrBefore(r.to, "day") && d.isSameOrAfter(r.from, "day"),
    );
  };

  const tableData = requests.map((item) => ({
    key: item.id,
    employeeId: item.employeeId,
    appliedOn: formatDate(item.createdDate),
    requestedDate: formatDate(item.requestDate),
    status: item.status,
    attendanceType: item.actionType || "-",
    reason: item.reason || "-",
    requestedHours: item.requestedHours,
    employeeName: item.employee?.employeeName || "-",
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
      title: "Attendance Type",
      dataIndex: "attendanceType",
      ...getColumnFilterProps(tableData, "attendanceType"),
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
      onWithdraw: (record) => {
        if (record.status !== "Pending") return;
        handleStatusChange(record.key, "Withdraw");
      },
      recordNameKey: "employeeName",
    }),
  ];

  return (
    <>
      <Main
        title="Attendance Request"
        columns={columns}
        dataSource={tableData}
        rowKey="key"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) =>
            setPagination({ current: page, pageSize }),
        }}
        showSearch={roleName === "Admin"}
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        loading={tableLoading}
        addButtonTitle="Attendance Request"
        onAddClick={() => setFormModal({ open: true })}
        extraActions={<RefreshButton onRefresh={fetchTableData} />}
      />

      <Modal
        title="Attendance Request"
        open={formModal.open}
        onCancel={() => {
          form.resetFields();
          setDateError("");
          setFormModal({ open: false });
        }}
        footer={null}
        width={800}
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
          <Row gutter={8}>
            <Col span={8}>
              <Form.Item
                name="requestDate"
                label="Attendance Date"
                rules={[{ required: true, message: "Select date" }]}
              >
                <DatePicker
                  style={{ width: "100%" }}
                  disabledDate={(current) =>
                    current && current >= dayjs().startOf("day")
                  }
                  onChange={(date) => {
                    if (!date) {
                      setDateError("");
                      return;
                    }
                    if (isDateConflicting(date)) {
                      setDateError(
                        "Already submitted a leave request for this date.",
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
                initialValue="Attendance"
              >
                <Input value="Attendance" disabled />
              </Form.Item>
            </Col>

            <Col span={8}>
              <Form.Item
                name="actionType"
                label="Attendance Type"
                rules={[{ required: true, message: "Select type" }]}
              >
                <Select
                  showSearch
                  placeholder="Select attendance type"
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
                rules={[{ required: true, message: "Enter reason" }]}
              >
                <Input.TextArea rows={2} />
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
              onClick={handleSubmit}
              loading={loading}
              style={{
                width: 80,
                height: 36,
                fontWeight: "normal",
                marginLeft: 10,
              }}
            >
              Submit
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  );
};

export default AttendanceRequest;
