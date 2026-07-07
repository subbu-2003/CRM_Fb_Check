import React, { useState, useMemo, useEffect } from "react";
import {
  Tabs,
  Button,
  Input,
  Select,
  Spin,
  DatePicker,
  Checkbox,
  Modal,
} from "antd";
import {
  SearchOutlined,
  DownOutlined,
  CheckOutlined,
  CloseOutlined,
} from "@ant-design/icons";
import instance from "../../../Axios";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { showSuccessToast, showErrorToast } from "../../../utils/toastutils";
import RefreshButton from "../../../Components/button/RefreshButton";

dayjs.extend(utc);
dayjs.extend(timezone);

const ApprovalRequest = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("pending");
  const [searchText, setSearchText] = useState("");
  const [typeFilter, setTypeFilter] = useState(null);
  const employeeId = Number(localStorage.getItem("employeeId"));
  const [expandedRow, setExpandedRow] = useState(null);
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const [selectedDate, setSelectedDate] = useState(null);
  const [oldRequests, setOldRequests] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [actionLoading, setActionLoading] = useState({
    id: null,
    type: null, // "approve" | "reject"
  });
  // ✅ FIXED COUNTS — never change on tab/filter/page
  const [tabCounts, setTabCounts] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [bulkLoading, setBulkLoading] = useState({
    type: null, // approve | reject
  });

  const [tableLoading, setTableLoading] = useState(false);

  const getLeaveDays = (from, to) => {
    if (!from || !to) return 0;

    const start = new Date(from);
    const end = new Date(to);

    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    return diffDays;
  };

  const toggleView = (id) => {
    setExpandedRow((prev) => (prev === id ? null : id));
  };

  // ✅ Fetch fixed tab counts ONCE from full industry API (no pagination)
  const fetchTabCounts = async () => {
    const res = await instance.get(`/EmployeeRequest/industry/${industryId}`);
    const all = res.data;
    setTabCounts({
      pending: all.filter((i) => i.status?.toLowerCase() === "pending").length,
      approved: all.filter((i) => i.status?.toLowerCase() === "approved")
        .length,
      rejected: all.filter((i) => i.status?.toLowerCase() === "rejected")
        .length,
    });
  };

  const fetchLeaveTypes = async () => {
    try {
      const res = await instance.get(`/LeaveType/industry/${industryId}`);
      setLeaveTypes(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ Fetch paged data for the list
  const fetchRequests = async () => {
    try {
      setTableLoading(true);
      const res = await instance.get(`/EmployeeRequest/industry/${industryId}`);

      const formatDate = (date) => new Date(date).toLocaleDateString("en-GB");

      const formatted = res.data
        .filter((item) => item.status !== "Withdraw")
        .map((item) => {
          const leaveType = leaveTypes.find(
            (l) => l.leaveTypeId === item.leaveTypeId,
          );

          const fromDate = item.leaveFromDate
            ? formatDate(item.leaveFromDate)
            : null;

          const toDate = item.leaveToDate ? formatDate(item.leaveToDate) : null;

          const leaveDate =
            fromDate && toDate
              ? fromDate === toDate
                ? fromDate
                : `${fromDate} - ${toDate}`
              : formatDate(item.requestDate);

          return {
            id: item.id,
            employeeId: item.employeeId,
            type: item.requestType,
            leaveTypeName: leaveType?.leaveName || "-",
            user: item.employee?.employeeName || `EMP-${item.employeeId}`,
            role: item.employee?.designationName || "-",
            requestDate: item.requestDate,

            displayDate:
              item.requestType === "Leave"
                ? leaveDate
                : formatDate(item.requestDate),

            date: formatDate(item.requestDate),

            leaveFromDate: item.leaveFromDate,
            leaveToDate: item.leaveToDate,

            status: item.status.toLowerCase(),
            createdDate: item.createdDate,
            actionType: (item.actionType || "")
              .toLowerCase()
              .replace(/[_-]/g, " ")
              .trim(),
            reason: item.reason,
            oldStatus: item.oldStatus,
          };
        });

      setData(formatted);
    } catch (err) {
      console.error(err);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveTypes();
    fetchTabCounts();
    fetchOldRequests();
  }, []);

  useEffect(() => {
    if (leaveTypes.length > 0) {
      fetchRequests();
    }
  }, [leaveTypes]);

  useEffect(() => {
    setSelectedRows([]);
  }, [activeTab, searchText, typeFilter, selectedDate]);

  // ✅ FILTERED DATA (client-side filter on paged data)
  const filteredData = useMemo(() => {
    return data
      .filter((item) => {
        const matchTab = item.status === activeTab;
        const matchSearch = item.user
          .toLowerCase()
          .includes(searchText.toLowerCase());
        const matchType = typeFilter ? item.type === typeFilter : true;

        let matchDate = true;
        if (selectedDate) {
          matchDate = dayjs(item.requestDate).isSame(selectedDate, "day");
        }

        return matchTab && matchSearch && matchType && matchDate;
      })
      .sort((a, b) => b.id - a.id);
  }, [data, activeTab, searchText, typeFilter, selectedDate]);

  // ✅ TABS use fixed tabCounts — never affected by tab switch
  const tabItems = [
    { key: "pending", label: `Pending (${tabCounts.pending})` },
    { key: "approved", label: `Approved (${tabCounts.approved})` },
    { key: "rejected", label: `Rejected (${tabCounts.rejected})` },
  ];

  const handleClear = () => {
    setSearchText("");
    setTypeFilter(null);
    setSelectedDate(null);
    fetchRequests();
  };

  const handleApprove = async (id) => {
    try {
      setActionLoading({ id, type: "approve" });

      await instance.put("/EmployeeRequest/status", {
        ids: [Number(id)],
        status: "Approved",
        approvedBy: Number(employeeId),
      });

      showSuccessToast("Request approved successfully");

      setSelectedRows((prev) => prev.filter((rowId) => rowId !== id));

      setData((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "approved" } : item,
        ),
      );

      fetchTabCounts();
    } catch (err) {
      showErrorToast(
        err.response?.data?.message ||
          "Employee does not have enough leave balance to approve this request.",
      );
    } finally {
      setActionLoading({ id: null, type: null });
    }
  };

  const handleReject = async (id) => {
    try {
      setActionLoading({ id, type: "reject" });

      await instance.put("/EmployeeRequest/status", {
        ids: [Number(id)],
        status: "Rejected",
        approvedBy: Number(employeeId),
      });

      setSelectedRows((prev) => prev.filter((rowId) => rowId !== id));

      setData((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "rejected" } : item,
        ),
      );
      fetchTabCounts();
    } catch (err) {
      showErrorToast(err.response?.data?.message || "Failed to reject request");
    } finally {
      setActionLoading({ id: null, type: null });
    }
  };

  const handleBulkAction = (type) => {
    if (selectedRows.length === 0) return;

    Modal.confirm({
      title:
        type === "approve"
          ? "Approve Selected Requests"
          : "Reject Selected Requests",

      content:
        type === "approve"
          ? "Are you sure you want to approve selected requests?"
          : "Are you sure you want to reject selected requests?",

      okText: type === "approve" ? "Approve" : "Reject",
      cancelText: "Cancel",

      okButtonProps: {
        danger: type === "reject",
      },

      onOk: async () => {
        try {
          setBulkLoading({ type });

          await instance.put("/EmployeeRequest/status", {
            ids: selectedRows,
            status: type === "approve" ? "Approved" : "Rejected",
            approvedBy: Number(employeeId),
          });

          showSuccessToast(
            `Selected requests ${
              type === "approve" ? "approved" : "rejected"
            } successfully`,
          );

          setSelectedRows([]);

          fetchTabCounts();
          fetchRequests();
        } catch (err) {
          showErrorToast(err.response?.data?.message || "Bulk action failed");
        } finally {
          setBulkLoading({ type: null });
        }
      },
    });
  };

  const fetchOldRequests = async () => {
    try {
      const res = await instance.get(`/EmployeeRequest/industry/${industryId}`);
      setOldRequests(res.data);
    } catch (err) {
      console.error("Old request fetch error:", err);
    }
  };

  useEffect(() => {
    fetchOldRequests();
  }, []);

  if (loading) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "#fff",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  const allSelected =
    filteredData.length > 0 &&
    filteredData.every((item) => selectedRows.includes(item.id));

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedRows(filteredData.map((item) => item.id));
    } else {
      setSelectedRows([]);
    }
  };

  const handleRowSelect = (id, checked) => {
    if (checked) {
      setSelectedRows((prev) => (prev.includes(id) ? prev : [...prev, id]));
    } else {
      setSelectedRows((prev) => prev.filter((rowId) => rowId !== id));
    }
  };

  return (
    <div className="mx-3 my-4 px-4 py-4 border rounded bg-white">
      <h4 className="mb-3">Approval Requests</h4>

      {/* TABS — counts fixed from full API, never change on tab click */}
      <Tabs
        activeKey={activeTab}
        onChange={(key) => {
          setActiveTab(key);
          setExpandedRow(null);
        }}
        items={tabItems}
      />
      {/* FILTERS */}
      <div className="d-flex justify-content-between align-items-center gap-2 mb-3 flex-wrap">
        <div className="d-flex gap-2 flex-wrap">
          <Select
            value={typeFilter}
            placeholder="Choose One"
            style={{ width: 180 }}
            allowClear
            onChange={(val) => setTypeFilter(val)}
            options={[
              { value: "Attendance", label: "Attendance" },
              { value: "Leave", label: "Leave" },
            ]}
          />

          <Input
            placeholder="Write Employee Name"
            allowClear
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 250 }}
          />

          <DatePicker
            value={selectedDate}
            onChange={(date) => setSelectedDate(date)}
            placeholder="Select Date"
          />

          <Button onClick={handleClear}>Clear</Button>
          <RefreshButton
            onRefresh={async () => {
              const res = await instance.get(
                `/LeaveType/industry/${industryId}`,
              );
              const lt = res.data || [];
              setLeaveTypes(lt);
              await fetchTabCounts();
              await fetchRequests(lt);
            }}
          />
        </div>

        {/* BULK ACTION BUTTONS */}
        {selectedRows.length > 0 && activeTab === "pending" && (
          <div className="d-flex gap-2">
            <div className="d-flex gap-2 flex-wrap">
              <Button
                danger
                loading={bulkLoading.type === "reject"}
                onClick={() => handleBulkAction("reject")}
                icon={<CloseOutlined />}
                style={{
                  fontWeight: 500,
                  minWidth: "155px",
                  height: "34px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  fontSize: "13px",
                }}
              >
                Decline Selected
              </Button>

              <Button
                loading={bulkLoading.type === "approve"}
                onClick={() => handleBulkAction("approve")}
                icon={<CheckOutlined />}
                style={{
                  borderColor: "#52c41a",
                  color: "#52c41a",
                  fontWeight: 500,
                  minWidth: "155px",
                  height: "34px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  fontSize: "13px",
                }}
              >
                Approve Selected
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* LIST */}
      <div className="border rounded">
        {/* HEADER */}
        {filteredData.length > 0 && !tableLoading && (
          <div
            className="d-grid align-items-center px-3 py-3 border-bottom bg-light fw-semibold"
            style={{
              gridTemplateColumns: "20px 1.2fr 1fr 2fr 80px",
              alignItems: "center",
              columnGap: "32px",
              width: "100%",
            }}
          >
            <div>
              {activeTab === "pending" && (
                <Checkbox checked={allSelected} onChange={handleSelectAll} />
              )}
            </div>

            <div>Type</div>

            <div>Requested by</div>

            <div>Details</div>

            <div className="text-end pe-4">Actions</div>
          </div>
        )}

        {/* LOADER */}
        {tableLoading && (
          <div className="d-flex justify-content-center align-items-center py-5">
            <Spin size="medium" />
          </div>
        )}
        {/* EMPTY */}
        {!tableLoading && filteredData.length === 0 && (
          <div className="text-center p-4 text-muted">No Data Found</div>
        )}

        {!tableLoading &&
          filteredData.map((item) => (
            <div key={item.id}>
              <div
                className="d-grid align-items-center px-3 py-3 border-bottom"
                style={{
                  gridTemplateColumns: "auto 1.2fr 1.0fr 1.4fr auto",
                  alignItems: "center",
                  columnGap: "32px",
                  rowGap: "12px",
                  width: "100%",
                }}
              >
                <div>
                  {activeTab === "pending" && (
                    <Checkbox
                      checked={selectedRows.includes(item.id)}
                      onChange={(e) =>
                        handleRowSelect(item.id, e.target.checked)
                      }
                    />
                  )}
                </div>
                <div
                  style={{
                    minWidth: 0,
                    overflow: "hidden",
                  }}
                >
                  <div className="fw-semibold">{item.type}</div>

                  {item.type === "Leave" && (
                    <div
                      className="text-muted small"
                      style={{ marginTop: "2px" }}
                    >
                      {item.leaveTypeName}
                    </div>
                  )}
                  {item.type === "Attendance" && (
                    <div
                      className="text-muted small"
                      style={{ marginTop: "2px" }}
                    >
                      New Punch Added
                    </div>
                  )}
                </div>

                <div
                  style={{
                    minWidth: 0,
                    overflow: "hidden",
                  }}
                >
                  <div className="text-muted small">Employee</div>

                  <div
                    className="fw-semibold"
                    style={{
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.user}
                  </div>

                  <div className="text-muted small">{item.role}</div>
                </div>

                <div style={{ minWidth: 0, overflow: "hidden" }}>
                  {item.type !== "Leave" && (
                    <div className="text-muted small">Date</div>
                  )}

                  {item.type === "Leave" ? (
                    <div
                      className="d-flex align-items-center"
                      style={{
                        gap: "28px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {/* FROM */}
                      <div>
                        <div className="text-muted small">From</div>
                        <div className="fw-semibold">
                          {item.leaveFromDate
                            ? new Date(item.leaveFromDate).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "2-digit",
                                  month: "short",
                                },
                              )
                            : "-"}
                        </div>
                      </div>

                      {/* COUNT (IN BETWEEN) */}
                      <div className="small mt-3">
                        <div className="fw">
                          {getLeaveDays(item.leaveFromDate, item.leaveToDate)}{" "}
                          Day
                          {getLeaveDays(item.leaveFromDate, item.leaveToDate) >
                          1
                            ? "s"
                            : ""}
                        </div>
                      </div>

                      {/* TO */}
                      <div>
                        <div className="text-muted small">To</div>
                        <div className="fw-semibold">
                          {item.leaveToDate
                            ? new Date(item.leaveToDate).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "2-digit",
                                  month: "short",
                                },
                              )
                            : "-"}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="fw-semibold"
                      style={{ whiteSpace: "nowrap" }}
                    >
                      {item.displayDate}
                    </div>
                  )}
                </div>

                <div
                  className="d-flex align-items-center justify-content-end gap-2"
                  style={{ minWidth: "180px" }}
                >
                  <Button onClick={() => toggleView(item.id)}>
                    {expandedRow === item.id ? "View Less" : "View More"}{" "}
                    <DownOutlined />
                  </Button>

                  {activeTab === "pending" && (
                    <>
                      <Button
                        danger
                        icon={<CloseOutlined />}
                        loading={
                          actionLoading.id === item.id &&
                          actionLoading.type === "reject"
                        }
                        onClick={() => handleReject(item.id)}
                      />

                      <Button
                        type="primary"
                        className="custom-btn"
                        icon={<CheckOutlined />}
                        loading={
                          actionLoading.id === item.id &&
                          actionLoading.type === "approve"
                        }
                        onClick={() => handleApprove(item.id)}
                      />
                    </>
                  )}
                </div>
              </div>

              {expandedRow === item.id && (
                <div className="px-4 py-3 border-bottom bg-light">
                  <table className="table table-bordered mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Applied On</th>

                        {/* ONLY for NON-Leave OR if you still want it conditionally */}
                        {item.type !== "Leave" && <th>Old Data</th>}

                        <th>New Data</th>
                        <th>Employee's Reason</th>
                      </tr>
                    </thead>

                    <tbody>
                      <tr>
                        {/* <td>{new Date(item.createdDate).toLocaleString()}</td> */}

                        <td>
                          {dayjs
                            .utc(item.createdDate)
                            .tz("Asia/Kolkata")
                            .format("DD MMM YYYY, hh:mm A")}
                        </td>

                        {/* OLD DATA hidden for Leave */}
                        {item.type !== "Leave" && (
                          <td>{item.oldStatus || "-"}</td>
                        )}

                        <td>{item.actionType}</td>
                        <td>{item.reason || "-"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
};

export default ApprovalRequest;
