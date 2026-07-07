import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Modal, Tooltip } from "antd";
import DrawerModal from "../../../utils/DrawerModal";
import { Collapse, Table } from "antd";
import { Descriptions } from "antd";
import {
  Select,
  Button,
  DatePicker,
  Typography,
  Tag,
  Space,
  Dropdown,
  Popconfirm,
  Spin,
  message,
  Switch,
} from "antd";
import {
  FileExcelOutlined,
  FilePdfOutlined,
  DownOutlined,
  PrinterOutlined,
  PlusOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
} from "@ant-design/icons";
import { Input } from "antd";
import dayjs from "dayjs";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import Main from "../../../layout/Main";
import instance from "../../../Axios";
import ActionModal, { getActionColumn } from "../../../utils/ActionModal";
import { showSuccessToast, showErrorToast } from "../../../utils/toastutils";

// ✅ PDF libs
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import RefreshButton from "../../../Components/button/RefreshButton";

const { Text } = Typography;
const { RangePicker } = DatePicker;

// ── Attendance status color map ──────────────────────────────────────────────
const STATUS_COLOR_MAP = {
  FD: "#1677ff",
  HD: "#722ed1",
  A: "#f5222d",
  SL: "#fa8c16",
  CL: "#52c41a",
  WO: "#8c8c8c",
  L: "#13c2c2",
  P: "#52c41a",
  H: "#722ed1",
  LOP: "#f5222d",
  PL: "#52c41a",
};

// ── FIX 1: Extended normalizeStatus to cover all possible API strings ────────
// The Attendance API returns `Status` as the Description (e.g. "Full Day",
// "Holiday", "Week Off") while BulkAttendance returns short codes (e.g. "FD").
// This map handles both so that status-based filtering in drawers works correctly.
const normalizeStatus = (status) => {
  if (!status) return null;
  const s = status.trim();
  const map = {
    // Full strings from Description column
    "Full Day": "FD",
    FullDay: "FD",
    Present: "P",
    "Half Day": "HD",
    HalfDay: "HD",
    Absent: "A",
    "Week Off": "WO",
    WeekOff: "WO",
    Holiday: "H", // ✅ FIX: was missing — caused H to not match in offDays filter
    "Sick Leave": "SL",
    SickLeave: "SL",
    "Casual Leave": "CL",
    CasualLeave: "CL",
    Leave: "L",
    "Loss of Pay": "LOP",
    LossOfPay: "LOP",
    LOP: "LOP",
    "Paid Leave": "PL",
    PaidLeave: "PL",
    PL: "PL",
    // Short codes (pass-through)
    FD: "FD",
    HD: "HD",
    A: "A",
    WO: "WO",
    H: "H",
    SL: "SL",
    CL: "CL",
    L: "L",
    P: "P",
  };
  return map[s] ?? null;
};

const normalizeBulkStatus = (status) => {
  const normalized = normalizeStatus(status);
  return normalized ?? null;
};

// ── Format hours helper ──────────────────────────────────────────────────────
const formatHours = (val) => {
  if (!val || val === 0) return "-";
  if (typeof val === "string") return val;
  const hours = Math.floor(val);
  const minutes = Math.round((val - hours) * 60);
  return `${hours.toString().padStart(2, "0")}h ${minutes
    .toString()
    .padStart(2, "0")}m`;
};

// ── Format time helper (ISO → HH:MM AM/PM) ──────────────────────────────────
const formatTime = (iso) => {
  if (!iso) return "-";
  return dayjs(iso).format("hh:mm A");
};

// ── Underlined clickable cell ────────────────────────────────────────────────
const ClickableCell = ({ value, onClick, color }) => (
  <span
    onClick={onClick}
    style={{
      textDecoration: "underline",
      cursor: "pointer",
      color: color || "#1677ff",
      fontWeight: 500,
    }}
  >
    {value}
  </span>
);

// ── Column title with tooltip ────────────────────────────────────────────────
const TipTitle = ({ title, tip }) => (
  <Tooltip title={tip} placement="top">
    <span style={{ borderBottom: "1px dashed #aaa", cursor: "help" }}>
      {title}
    </span>
  </Tooltip>
);

// ────────────────────────────────────────────────────────────────────────────
// Main component
// ────────────────────────────────────────────────────────────────────────────
function ProcessPayroll() {
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const employeeId = Number(localStorage.getItem("employeeId")) || 0;
  const location = useLocation();

  // ── If navigated from FinalizedPayroll, use that date range ─────────────
  const navState = location.state ?? {};
  const previousMonth = dayjs().subtract(1, "month");

  const getInitialDateRange = () => {
    if (navState.fromDate && navState.toDate) {
      const from = dayjs(navState.fromDate);
      const to = dayjs(navState.toDate);
      if (from.isValid() && to.isValid()) {
        return [from.startOf("day"), to.endOf("day")];
      }
    }
    return [previousMonth.startOf("month"), previousMonth.endOf("month")];
  };

  const [loading, setLoading] = useState(false);
  const [payrollGroups, setPayrollGroups] = useState([]);
  const [payrollGroup, setPayrollGroup] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [dateRange, setDateRange] = useState(getInitialDateRange);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  // ── real attendance data for the popup ──────────────────────────────────
  const [attendanceCols, setAttendanceCols] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const roleName = localStorage.getItem("roleName");
  const isAdmin = roleName === "Admin";

  const [data, setData] = useState([]);
  const applyLateDeduction = true;
  const [removingLateId, setRemovingLateId] = useState(null);
  const [removingOvertimeId, setRemovingOvertimeId] = useState(null);
  const [rejectingLeaveId, setRejectingLeaveId] = useState(null);
  const [payrollRefreshKey, setPayrollRefreshKey] = useState(0);
  const [employeeRequests, setEmployeeRequests] = useState([]);

  // ── NEW: latest finalized "ToDate" for the selected payroll group ───────
  const [latestFinalizedTo, setLatestFinalizedTo] = useState(null);

  // ── Drawer state ─────────────────────────────────────────────────────────
  const [drawer, setDrawer] = useState({
    open: false,
    title: "",
    subTitle: "",
    type: "",
    employee: null,
    data: [],
    loading: false,
  });

  const [finalizing, setFinalizing] = useState(false);
  const [sendingSalarySlips, setSendingSalarySlips] = useState(false);

  // ── Generate date columns ────────────────────────────────────────────────
  const generateDateColumns = (from, to) => {
    const cols = [];
    let cur = dayjs(from);
    const end = dayjs(to);
    while (cur.isBefore(end) || cur.isSame(end, "day")) {
      cols.push({
        date: cur.format("YYYY-MM-DD"),
        label: cur.format("DD-MMM"),
        day: cur.format("ddd"),
      });
      cur = cur.add(1, "day");
    }
    return cols;
  };

  // ── Map a raw API attendance row → normalized record ─────────────────────
  // Handles both AttendanceDto (from industry endpoint, has isLate from punch join)
  // and Attendance model (from employee endpoint, has Late column from DB).
  // The Attendance.Late DB column is the authoritative source for late flag —
  // it is set by the daily job and is what the payroll API uses for lateCount.
  const mapAttendanceRow = (r) => ({
    date: dayjs(r.attendanceDate).format("YYYY-MM-DD"),
    formattedDate: dayjs(r.attendanceDate).format("DD-MM-YYYY"),
    workedHours: r.totalWorkingHours ?? null,
    // overtimeHours field: Attendance model uses OvertimeHours → JS camelCase overtimeHours
    overtimeHours: r.overtimeHours ?? r.OvertimeHours ?? 0,
    rawStatus: r.status ?? r.Status ?? null,
    // status: API may return Description ("Full Day") or code ("FD") depending on endpoint
    status: normalizeStatus(r.status ?? r.Status ?? null),
    attendanceCode: r.attendanceCode ?? r.AttendanceCode ?? null,
    firstPunch: r.firstPunchTime ?? r.FirstPunchTime ?? null,
    lastPunch: r.lastPunchTime ?? r.LastPunchTime ?? null,
    isInProgress: r.isInProgress ?? false,
    // ✅ FIX: Check both Attendance.Late (DB column, int 0/1) and AttendancePunch.IsLate
    // (from punch join in AttendanceDto). Attendance.Late = 1 is the primary source.
    // Using Number() coercion handles true/false/0/1/null all correctly.
    late: Number(r.late ?? r.Late ?? r.isLate ?? r.IsLate ?? 0) === 1,
    id: r.id ?? r.Id,
    employeeId: r.employeeId ?? r.EmployeeId,
    attendanceRequestId: r.attendanceRequestId ?? null,
  });

  // ── Fetch ALL attendance for an employee ─────────────────────────────────
  // Primary: GET /Attendance/industry/{id}/employee/{empId}
  // This endpoint returns the Attendance model which includes the Late column
  // from the DB directly — the same value the payroll API uses for lateCount.
  // Fallback: industry-wide search filtered by employeeId (AttendanceDto with isLate from punch join).
  const fetchAllAttendanceForEmployee = async (emp) => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return [];

    const from = dateRange[0].startOf("day");
    const to = dateRange[1].endOf("day");
    const today = dayjs().endOf("day");

    const filterByRange = (records) =>
      records.filter((r) => {
        const d = dayjs(r.attendanceDate ?? r.AttendanceDate);
        return (
          (d.isAfter(from) || d.isSame(from, "day")) &&
          (d.isBefore(to) || d.isSame(to, "day")) &&
          (d.isBefore(today) || d.isSame(today, "day"))
        );
      });

    const dedupeByDate = (records) => {
      const byDate = {};
      records.forEach((r) => {
        const dateKey = dayjs(r.attendanceDate ?? r.AttendanceDate).format(
          "YYYY-MM-DD",
        );
        if (
          !byDate[dateKey] ||
          (r.id ?? r.Id) > (byDate[dateKey].id ?? byDate[dateKey].Id)
        ) {
          byDate[dateKey] = r;
        }
      });
      return Object.values(byDate);
    };

    try {
      // ✅ Primary: employee-specific endpoint — returns Attendance model with
      // the actual Late column value from the DB (integer 0/1). This is what
      // the payroll API reads for lateCount, so it is the correct source.
      const res = await instance.get(
        `/Attendance/industry/${industryId}/employee/${emp.key}`,
      );
      console.log("First record:", res.data[0]);
      const raw = Array.isArray(res.data) ? res.data : [];
      const lateRecords = raw.filter((r) => r.late === true);
      console.log("Total records:", raw.length);
      console.log("Late records from API:", lateRecords);
      const filtered = filterByRange(dedupeByDate(raw));
      return filtered
        .map(mapAttendanceRow)
        .sort((a, b) => (a.date > b.date ? 1 : -1));
    } catch (err) {
      console.error(
        "Employee attendance fetch error — falling back to industry search:",
        err,
      );

      try {
        // Fallback: industry-wide with name search, then filter by employeeId.
        // AttendanceDto has isLate from AttendancePunch join (not the DB Late column),
        // so the late flag may differ from what the payroll API reports.
        const res = await instance.get(`/Attendance/industry/${industryId}`, {
          params: { pageNumber: 1, pageSize: 1000, search: emp.name },
        });
        const raw = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data)
            ? res.data
            : [];
        const forEmployee = raw.filter(
          (r) => (r.employeeId ?? r.EmployeeId) === Number(emp.key),
        );
        const filtered = filterByRange(dedupeByDate(forEmployee));
        return filtered
          .map(mapAttendanceRow)
          .sort((a, b) => (a.date > b.date ? 1 : -1));
      } catch (fallbackErr) {
        console.error("Attendance fallback fetch error:", fallbackErr);
        return [];
      }
    }
  };

  const fetchEmployeeRequests = async (emp) => {
    try {
      const res = await instance.get(
        `/EmployeeRequest/industry/${industryId}/employee/${emp.key}`,
      );
      const raw = Array.isArray(res.data) ? res.data : [];
      setEmployeeRequests(
        raw.filter((r) => r.requestType === "Leave" && r.status === "Approved"),
      );
    } catch (err) {
      console.error("Employee requests fetch error:", err);
      setEmployeeRequests([]);
    }
  };

  // ── Open Drawer ───────────────────────────────────────────────────────────
  const openDrawer = async (type, label, employee) => {
    setDrawer({
      open: true,
      title: employee.name,
      subTitle: label,
      type,
      employee,
      data: [],
      loading: true,
    });

    if (type === "paidLeaves") {
      await fetchEmployeeRequests(employee);
    }

    try {
      const allAttendance = await fetchAllAttendanceForEmployee(employee);
      let filtered = [];

      switch (type) {
        case "fullDay":
          filtered = allAttendance.filter((r) => r.status === "FD");
          break;
        case "halfDay":
          filtered = allAttendance.filter((r) => r.status === "HD");
          break;

        // ✅ FIX 3: Off days = WO + H (Holiday). Before this fix,
        // "Holiday" description string wasn't normalizing to "H" so holidays
        // were silently dropped. Now covered by the extended normalizeStatus map.
        case "offDays":
          filtered = allAttendance.filter(
            (r) => r.status === "WO" || r.status === "H",
          );
          break;

        case "paidLeaves":
          filtered = allAttendance.filter(
            (r) =>
              r.status === "SL" ||
              r.status === "CL" ||
              r.status === "L" ||
              r.status === "PL",
          );
          break;

        // ✅ FIX 4: Paid days = FD + HD + all leave types (SL/CL/L/PL).
        // WO and H are NOT paid days (they are off days), so they are
        // intentionally excluded here. This matches the payroll API logic.
        case "paidDays":
          filtered = allAttendance.filter(
            (r) =>
              r.status === "FD" ||
              r.status === "HD" ||
              r.status === "SL" ||
              r.status === "CL" ||
              r.status === "L" ||
              r.status === "PL",
          );
          break;

        case "unpaidDays":
          filtered = allAttendance.filter(
            (r) => r.status === "A" || r.status === "LOP",
          );
          break;
        case "overtime":
          filtered = allAttendance.filter(
            (r) => r.overtimeHours && r.overtimeHours > 0,
          );
          break;
        case "penalties":
          filtered = allAttendance.filter(
            (r) => r.late === true && r.status !== "A" && r.status !== null,
          );
          break;
        case "extras":
          filtered = allAttendance.filter(
            (r) =>
              r.workedHours !== null && (r.status === "WO" || r.status === "H"),
          );
          break;
        case "grossEarnings":
          filtered = allAttendance.filter((r) => r.workedHours !== null);
          break;
        default:
          filtered = allAttendance;
      }

      filtered.sort((a, b) => (a.date > b.date ? 1 : -1));

      setDrawer((prev) => ({ ...prev, data: filtered, loading: false }));
    } catch (err) {
      console.error("Drawer data fetch error:", err);
      setDrawer((prev) => ({ ...prev, data: [], loading: false }));
    }
  };

  const closeDrawer = () => setDrawer((prev) => ({ ...prev, open: false }));

  // ── FIX 5: Remove late deduction — uses PUT /Attendance/update-late ──────
  // Sets late = false for the specific attendance record by Id.
  const handleRemoveLateDeduction = async (record) => {
    console.log("record:", record);
    if (!record?.id) {
      message.error("Attendance record id is missing.");
      return;
    }

    setRemovingLateId(record.id);
    try {
      await instance.put("/Attendance/update-late", {
        id: Number(record.id),
        industryId: Number(industryId),
        late: false,
      });

      // ✅ Re-fetch fresh attendance data for the current drawer employee
      // instead of just filtering local state — ensures the drawer reflects
      // the actual DB state after the late flag is cleared.
      const employee = drawer.employee;
      if (employee) {
        const allAttendance = await fetchAllAttendanceForEmployee(employee);
        const updatedPenalties = allAttendance.filter((r) => r.late === true);
        setDrawer((prev) => ({ ...prev, data: updatedPenalties }));
      }

      setPayrollRefreshKey((prev) => prev + 1);
      message.success("Late deduction removed.");
    } catch (err) {
      console.error("Remove late deduction error:", err);
      message.error("Failed to remove late deduction.");
    } finally {
      setRemovingLateId(null);
    }
  };

  // ── FIX 6: Remove overtime — uses PUT /Attendance/update-overtime ─────────
  // Posts OvertimeHours = 0 for the specific attendance record by Id.
  // Backend sets OvertimeHours = 0 for the given attendance row.
  const handleRemoveOvertime = async (record) => {
    if (!record?.id) {
      message.error("Attendance record id is missing.");
      return;
    }

    setRemovingOvertimeId(record.id);
    try {
      await instance.put("/Attendance/update-overtime", {
        id: Number(record.id),
        industryId: Number(industryId),
      });

      // ✅ Re-fetch and filter overtime rows fresh from DB
      const employee = drawer.employee;
      if (employee) {
        const allAttendance = await fetchAllAttendanceForEmployee(employee);
        const updatedOvertime = allAttendance.filter(
          (r) => r.overtimeHours && r.overtimeHours > 0,
        );
        setDrawer((prev) => ({ ...prev, data: updatedOvertime }));
      }

      setPayrollRefreshKey((prev) => prev + 1);
      message.success("Overtime removed for this record.");
    } catch (err) {
      console.error("Remove overtime error:", err);
      message.error("Failed to remove overtime.");
    } finally {
      setRemovingOvertimeId(null);
    }
  };

  // ── Reject paid leave ─────────────────────────────────────────────────────
  const handleRejectLeave = async (record) => {
    // Match the attendance date against EmployeeRequest.LeaveFromDate
    const matched = employeeRequests.find((req) => {
      const from = dayjs(req.leaveFromDate).format("YYYY-MM-DD");
      const to = dayjs(req.leaveToDate).format("YYYY-MM-DD");
      return record.date >= from && record.date <= to;
    });

    const requestId = matched?.id ?? record.attendanceRequestId ?? record.id;
    if (!requestId) {
      message.error("Request ID is missing for this leave record.");
      return;
    }

    setRejectingLeaveId(record.id);
    try {
      await instance.put("/EmployeeRequest/status", {
        ids: [Number(requestId)],
        status: "Rejected",
        approvedBy: Number(employeeId),
      });

      setDrawer((prev) => ({
        ...prev,
        data: prev.data.filter((item) => item.id !== record.id),
      }));
      // Also remove from local employeeRequests so re-open is consistent
      setEmployeeRequests((prev) => prev.filter((r) => r.id !== requestId));
      setPayrollRefreshKey((prev) => prev + 1);
      message.success("Leave rejected successfully.");
    } catch (err) {
      console.error("Reject leave error:", err);
      message.error("Failed to reject leave. Please try again.");
    } finally {
      setRejectingLeaveId(null);
    }
  };

  // ── Drawer table columns ──────────────────────────────────────────────────
  const getDrawerColumns = (type, employee) => {
    const baseDate = {
      title: "Date",
      dataIndex: "formattedDate",
      key: "formattedDate",
    };

    const workedHoursCol = {
      title: "Worked Hours",
      dataIndex: "workedHours",
      key: "workedHours",
      render: (val) =>
        val !== null && val !== undefined ? formatHours(val) : "-",
    };

    const firstPunchCol = {
      title: "Punch In",
      dataIndex: "firstPunch",
      key: "firstPunch",
      render: (val) => formatTime(val),
    };

    const lastPunchCol = {
      title: "Punch Out",
      dataIndex: "lastPunch",
      key: "lastPunch",
      render: (val) => formatTime(val),
    };

    const statusCol = {
      title: "Status",
      dataIndex: "rawStatus",
      key: "status",
      render: (val) => {
        if (!val) return "-";
        const normalized = normalizeStatus(val);
        const color = STATUS_COLOR_MAP[normalized] ?? "#333";
        return <span style={{ color, fontWeight: 500 }}>{val}</span>;
      },
    };

    const overtimeCol = {
      title: "Overtime Hours",
      dataIndex: "overtimeHours",
      key: "overtimeHours",
      render: (val) => (val ? formatHours(val) : "-"),
    };

    switch (type) {
      case "fullDay":
        return [baseDate, firstPunchCol, lastPunchCol, workedHoursCol];

      case "halfDay":
        return [
          baseDate,
          {
            title: "Type",
            dataIndex: "rawStatus",
            key: "type",
            render: (val) => val || "-",
          },
          firstPunchCol,
          lastPunchCol,
          workedHoursCol,
        ];

      // ✅ Off days shows both WO and H with their status label
      case "offDays":
        return [baseDate, statusCol];

      case "paidLeaves":
        return [
          baseDate,
          {
            title: "Leave Taken For",
            key: "leaveTakenFor",
            render: (_, record) =>
              record.status === "HD" ? "Half Day" : "Full Day",
          },
          {
            title: "Leave Type",
            dataIndex: "rawStatus",
            key: "leaveType",
            render: (val) => {
              if (!val) return "-";
              const normalized = normalizeStatus(val);
              const color = STATUS_COLOR_MAP[normalized] ?? "#333";
              return <span style={{ color, fontWeight: 500 }}>{val}</span>;
            },
          },
          {
            title: "Action",
            key: "action",
            align: "center",
            render: (_, record) => (
              <Popconfirm
                title="Reject Leave"
                description="This will reject this leave. Continue?"
                okText="Reject"
                cancelText="Cancel"
                okButtonProps={{ danger: true }}
                onConfirm={() => handleRejectLeave(record)}
              >
                <Button
                  size="small"
                  danger
                  loading={rejectingLeaveId === record.id}
                >
                  Reject Leave
                </Button>
              </Popconfirm>
            ),
          },
        ];

      case "paidDays":
        return [baseDate, statusCol, workedHoursCol];

      case "unpaidDays":
        return [baseDate, statusCol, workedHoursCol];

      // ✅ FIX 7: Overtime — replaced Toggle with a "Remove" button.
      // Calls PUT /Attendance/update-overtime which sets OvertimeHours = 0
      // for that specific attendance row.
      case "overtime":
        return [
          baseDate,
          firstPunchCol,
          lastPunchCol,
          workedHoursCol,
          overtimeCol,
          {
            title: "Action",
            key: "action",
            align: "center",
            render: (_, record) => (
              <Popconfirm
                title="Remove Overtime"
                description="This will set overtime to 0 for this date. Continue?"
                okText="Remove"
                cancelText="Cancel"
                okButtonProps={{ danger: true }}
                onConfirm={() => handleRemoveOvertime(record)}
              >
                <Button
                  size="small"
                  danger
                  loading={removingOvertimeId === record.id}
                >
                  Remove
                </Button>
              </Popconfirm>
            ),
          },
        ];

      // ✅ FIX 8: Penalties — replaced Switch + two Popconfirms with a single
      // clear "Remove Deduction" button. Clicking it removes the late flag
      // for that specific attendance record via PUT /Attendance/update-late.
      case "penalties":
        return [
          baseDate,
          firstPunchCol,
          lastPunchCol,
          workedHoursCol,
          {
            title: "Action",
            key: "action",
            align: "center",
            render: (_, record) => (
              <Popconfirm
                title="Remove Late Deduction"
                description="This will remove the late deduction for this date. Continue?"
                okText="Remove"
                cancelText="Cancel"
                okButtonProps={{ danger: true }}
                onConfirm={() => handleRemoveLateDeduction(record)}
              >
                <Button
                  size="small"
                  danger
                  loading={removingLateId === record.id}
                >
                  Remove
                </Button>
              </Popconfirm>
            ),
          },
        ];

      case "extras":
        return [baseDate, statusCol, workedHoursCol];

      case "grossEarnings":
        return [
          baseDate,
          statusCol,
          firstPunchCol,
          lastPunchCol,
          workedHoursCol,
        ];

      default:
        return [baseDate, workedHoursCol];
    }
  };

  // ── Fetch BulkAttendance for the preview popup ───────────────────────────
  const fetchAttendanceForEmployee = async (emp) => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return;
    setLoading(true);

    const from = dateRange[0];
    const to = dateRange[1];
    const cols = generateDateColumns(from, to);
    setAttendanceCols(cols);

    const VALID = new Set([
      "FD",
      "HD",
      "A",
      "SL",
      "CL",
      "WO",
      "H",
      "L",
      "P",
      "LOP",
      "PL",
    ]);

    try {
      const res = await instance.get("/BulkAttendance", {
        params: {
          IndustryId: industryId,
          FromDate: from.format("YYYY-MM-DD"),
          ToDate: to.format("YYYY-MM-DD"),
          pageNumber: 1,
          pageSize: 1000,
          search: emp.name,
        },
      });

      const raw = res.data;
      const apiData = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];

      const map = {};
      apiData.forEach((e) => {
        map[e.employeeId] = {};
        cols.forEach((col) => {
          map[e.employeeId][col.date] = null;
        });
        e.days.forEach((d, idx) => {
          const col = cols[idx];
          if (!col) return;
          const status = normalizeBulkStatus(d.status);
          if (!status || !VALID.has(status)) return;
          map[e.employeeId][col.date] = status;
        });
      });

      setAttendanceMap(map);
    } catch (err) {
      console.error("BulkAttendance fetch error:", err);
      setAttendanceMap({});
    } finally {
      setLoading(false);
    }
  };

  const handleView = (record) => {
    setSelectedEmployee(record);
    setPreviewVisible(true);
    fetchAttendanceForEmployee(record);
  };

  // ── Fetch ALL payroll rows for export (all pages) ─────────────────────────
  const fetchAllPayrollForExport = async () => {
    const from = dateRange[0].format("YYYY-MM-DD");
    const to = dateRange[1].format("YYYY-MM-DD");
    const BATCH_SIZE = 100;
    let pageNumber = 1;
    let totalFetched = 0;
    let totalCount = Infinity;
    let allRows = [];

    while (totalFetched < totalCount) {
      const res = await instance.get("/ProcessPayroll/process", {
        params: {
          industryId,
          fromDate: from,
          toDate: to,
          payrollGroupId: payrollGroup || null,
          applyLateDeduction: true,
          pageNumber,
          pageSize: BATCH_SIZE,
        },
      });

      const apiData = res?.data?.data || [];
      totalCount = res?.data?.totalCount ?? 0;

      allRows = [
        ...allRows,
        ...apiData.map((item) => ({
          key: item.employeeId,
          employeeCode: item.employeeCode,
          name: item.employeeName ?? "-",
          department: item.department ?? "-",
          designation: item.designation ?? "-",
          fullDay: item.fullDay ?? 0,
          halfDay: item.halfDay ?? 0,
          offDays: item.offDays ?? 0,
          paidLeaves: item.paidLeaves ?? 0,
          paidDays: item.paidDays ?? 0,
          unpaidDays: item.unpaidDays ?? 0,
          dailyWage: item.dailyWage ?? 0,
          grossWages: item.grossWages ?? 0,
          grossEarnings: item.grossEarnings ?? 0,
          overtime: item.overtimeEarnings ?? 0,
          overtimeHours: item.overtime ?? 0,
          lateCount: item.lateCount ?? 0,
          lateDeduction: item.lateDeduction ?? 0,
          penalty: item.penalty ?? 0,
          otherDeduction: item.otherDeduction ?? 0,
        })),
      ];

      totalFetched += apiData.length;
      if (apiData.length === 0) break;
      pageNumber++;
    }

    return allRows;
  };

  const handleExportPDF = async () => {
    const hide = message.loading("Fetching all payroll data for PDF…", 0);
    let allData = [];
    try {
      allData = await fetchAllPayrollForExport();
      hide();
    } catch (err) {
      hide();
      message.error("Failed to fetch data for PDF export.");
      return;
    }

    if (!allData.length) return;

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    });
    const pageW = doc.internal.pageSize.getWidth();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(22, 119, 255);
    doc.text("Payroll Report", 15, 35, { align: "left" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(
      `Period: ${dateRange[0].format("DD-MMM-YYYY")} to ${dateRange[1].format("DD-MMM-YYYY")}`,
      15,
      48,
      { align: "left" },
    );

    const head = [
      [
        "Emp ID",
        "Name",
        "Department",
        "Designation",
        "Full",
        "Half",
        "Off",
        "Paid Lv",
        "Paid Days",
        "Unpaid",
        "Daily Wage",
        "Gross",
        "Overtime",
        "Late Count",
        "Late Deduction",
        "Take Home",
      ],
    ];

    const body = allData.map((row) => [
      row.employeeCode ?? "-",
      row.name ?? "-",
      row.department ?? "-",
      row.designation ?? "-",
      row.fullDay ?? 0,
      row.halfDay ?? 0,
      row.offDays ?? 0,
      row.paidLeaves ?? 0,
      row.paidDays ?? 0,
      row.unpaidDays ?? 0,
      row.dailyWage ?? 0,
      row.grossWages ?? 0,
      row.overtime ?? 0,
      row.lateCount ?? 0,
      row.lateDeduction ?? 0,
      getTakeHome(row),
    ]);

    autoTable(doc, {
      startY: 60,
      head,
      body,
      theme: "plain",
      styles: {
        font: "helvetica",
        fontSize: 7,
        cellPadding: 3,
        halign: "center",
        valign: "middle",
        overflow: "hidden",
        lineWidth: 0.2,
        lineColor: [220, 220, 220],
        textColor: [30, 30, 30],
      },
      headStyles: {
        fillColor: [22, 119, 255],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7,
        lineWidth: 0,
        halign: "center",
        valign: "middle",
        minCellHeight: 24,
      },
      bodyStyles: { lineColor: [210, 210, 210], lineWidth: 0.3 },
      tableWidth: pageW - 30,
      margin: { left: 15, right: 15 },
      columnStyles: {
        0: { cellWidth: 65, halign: "left" },
        1: { cellWidth: 38, halign: "left" },
        2: { cellWidth: 52, halign: "left" },
        3: { cellWidth: 55, halign: "left" },
        4: { cellWidth: 16 },
        5: { cellWidth: 16 },
        6: { cellWidth: 16 },
        7: { cellWidth: 22 },
        8: { cellWidth: 28 },
        9: { cellWidth: 24 },
        10: { cellWidth: 40 },
        11: { cellWidth: 24 },
        12: { cellWidth: 30 },
        13: { cellWidth: 30 },
        14: { cellWidth: 42 },
        15: { cellWidth: 33 },
      },
      didParseCell: (hookData) => {
        if (hookData.section === "body") {
          if (hookData.column.index === 12)
            hookData.cell.styles.textColor = [82, 196, 26];
          if (hookData.column.index === 14)
            hookData.cell.styles.textColor = [245, 34, 45];
          if (hookData.column.index === 15) {
            hookData.cell.styles.textColor = [22, 119, 255];
            hookData.cell.styles.fontStyle = "bold";
          }
        }
      },
    });

    doc.save("Payroll_Report.pdf");
  };

  const handleRowPDF = async (record) => {
    if (!record) return;
    const hide = message.loading("Generating salary slip…", 0);
    try {
      const from = dateRange[0].startOf("day").format("YYYY-MM-DDTHH:mm:ss");

      const response = await instance.post(
        "/ProcessPayroll/download-salary-slip",
        {
          industryId: Number(industryId),
          fromDate: from,
          employee: {
            employeeId: Number(record.key),
            employeeName: record.name,
            employeeCode: record.employeeCode,
            designation: record.designation,
            department: record.department,
            fullDay: Number(record.fullDay ?? 0),
            halfDay: Number(record.halfDay ?? 0),
            offDays: Number(record.offDays ?? 0),
            paidLeaves: Number(record.paidLeaves ?? 0),
            paidDays: Number(record.paidDays ?? 0),
            unpaidDays: Number(record.unpaidDays ?? 0),
            dailyWage: Number(record.dailyWage ?? 0),
            grossWages: Number(record.grossWages ?? 0),
            grossEarnings: Number(record.grossEarnings ?? 0),
            overtime: Number(record.overtime ?? 0),
            lateCount: Number(record.lateCount ?? 0),
            lateDeduction: Number(record.lateDeduction ?? 0),
            penalty: Number(record.penalty ?? 0),
            otherDeduction: Number(record.otherDeduction ?? 0),
          },
        },
        { responseType: "blob" },
      );

      console.log(response);

      const url = URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `SalarySlip_${record.employeeCode}_${dateRange[0].format("MMM-YYYY")}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Salary slip download error:", err);
      message.error("Failed to download salary slip.");
    } finally {
      hide();
    }
  };

  const cellStyle = {
    border: "1px solid #ddd",
    padding: 8,
    textAlign: "center",
    fontSize: 12,
  };
  const getStatusStyle = (status) => {
    const color = STATUS_COLOR_MAP[status];
    return { ...cellStyle, color: color || "#333", fontWeight: 600 };
  };

  // ── Payroll groups ────────────────────────────────────────────────────────
  useEffect(() => {
    instance
      .get(`/PayrollGroup/getbyindustryid/${industryId}`)
      .then((response) => {
        const d = response.data?.data || [];
        const groups = d.map((item) => ({
          label: item.groupName,
          value: item.id.toString(),
        }));
        setPayrollGroups(groups);
        if (groups.length > 0) {
          setPayrollGroup(groups[0].value);
        }
      })
      .catch((err) => console.error("Error fetching payroll groups:", err));
  }, []);

  // ── Debounce search ───────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchText), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  // ── Fetch the latest finalized payroll period for the selected group ───────
  useEffect(() => {
    if (!payrollGroup) {
      setLatestFinalizedTo(null);
      return;
    }

    instance
      .get("/ProcessPayroll/finalized", {
        params: {
          industryId,
          pageNumber: 1,
          pageSize: 50,
        },
      })
      .then((res) => {
        const list = res.data?.data || [];
        const matches = list.filter(
          (f) => String(f.payrollGroupId) === String(payrollGroup),
        );

        if (matches.length > 0) {
          const latest = matches.reduce((a, b) =>
            dayjs(a.toDate).isAfter(dayjs(b.toDate)) ? a : b,
          );
          setLatestFinalizedTo(dayjs(latest.toDate).endOf("day"));
        } else {
          setLatestFinalizedTo(null);
        }
      })
      .catch((err) => {
        console.error("Finalized payroll fetch error:", err);
        setLatestFinalizedTo(null);
      });
  }, [payrollGroup, payrollRefreshKey]);

  // ── Earliest selectable date = day after the last finalized period ───────
  const minSelectableDate = latestFinalizedTo
    ? latestFinalizedTo.add(1, "day").startOf("day")
    : null;

  // ── Standalone fetchPayroll ───────────────────────────────────────────────
  const fetchPayroll = async (page = 1, pageSize = pagination.pageSize) => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return;

    try {
      setLoading(true);

      if (roleName !== "Admin") {
        const res = await instance.get(`/ProcessPayroll/process/employee`, {
          params: { industryId, employeeId, applyLateDeduction },
        });
        const item = res.data;
        setData([
          {
            key: item.employeeId,
            employeeCode: item.employeeCode,
            name: item.employeeName,
            department: item.department,
            designation: item.designation,
            fullDay: item.fullDay,
            halfDay: item.halfDay,
            offDays: item.offDays,
            paidLeaves: item.paidLeaves,
            paidDays: item.paidDays,
            unpaidDays: item.unpaidDays,
            dailyWage: item.dailyWage,
            grossWages: item.grossWages,
            grossEarnings: item.grossEarnings ?? 0,
            overtime: item.overtimeEarnings ?? 0,
            overtimeHours: item.overtime ?? 0,
            lateCount: item.lateCount ?? 0,
            lateDeduction: item.lateDeduction ?? 0,
            penalty: item.penalty,
            otherDeduction: item.otherDeduction,
          },
        ]);
        setPagination((prev) => ({ ...prev, total: 1, current: 1 }));
        return;
      }

      const from = dateRange[0].format("YYYY-MM-DD");
      const to = dateRange[1].format("YYYY-MM-DD");

      const response = await instance.get("/ProcessPayroll/process", {
        params: {
          industryId,
          fromDate: from,
          toDate: to,
          payrollGroupId: payrollGroup || null,
          pageNumber: page,
          pageSize: pageSize,
          applyLateDeduction,
        },
      });

      const apiData = response?.data?.data || [];
      const totalCount = response?.data?.totalCount || 0;

      setData(
        apiData.map((item) => ({
          key: item.employeeId,
          employeeCode: item.employeeCode,
          name: item.employeeName ?? null,
          department: item.department ?? null,
          designation: item.designation ?? null,
          fullDay: item.fullDay ?? 0,
          halfDay: item.halfDay ?? 0,
          offDays: item.offDays ?? 0,
          paidLeaves: item.paidLeaves ?? 0,
          paidDays: item.paidDays ?? 0,
          unpaidDays: item.unpaidDays ?? 0,
          dailyWage: item.dailyWage ?? 0,
          grossWages: item.grossWages ?? 0,
          grossEarnings: item.grossEarnings ?? 0,
          overtime: item.overtimeEarnings ?? 0,
          overtimeHours: item.overtime ?? 0,  
          lateCount: item.lateCount ?? 0,
          lateDeduction: item.lateDeduction ?? 0,
          penalty: item.penalty ?? 0,
          otherDeduction: item.otherDeduction ?? 0,
        })),
      );

      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize: pageSize,
        total: totalCount,
      }));
    } catch (err) {
      console.error("Payroll API error:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page, pageSize) => {
    fetchPayroll(page, pageSize);
  };

  // ── Main payroll data fetch — reset to page 1 on filter changes ──────────
  useEffect(() => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return;
    fetchPayroll(1, pagination.pageSize);
  }, [dateRange, payrollGroup, debouncedSearch, payrollRefreshKey]);

  // ── Finalize payroll ──────────────────────────────────────────────────────
  const handleFinalize = async () => {
    if (!dateRange?.[0] || !dateRange?.[1]) {
      message.warning("Please select a date range first.");
      return;
    }

    if (!payrollGroup) {
      message.warning(
        "Please select a payroll group before finalizing payroll.",
      );
      return;
    }

    setFinalizing(true);

    try {
      const fromDate = dateRange[0]
        .startOf("day")
        .format("YYYY-MM-DDTHH:mm:ss");
      const toDate = dateRange[1].endOf("day").format("YYYY-MM-DDTHH:mm:ss");
      const from = dateRange[0].format("YYYY-MM-DD");
      const to = dateRange[1].format("YYYY-MM-DD");
      const now = new Date().toISOString();

      const hideLoadMsg = message.loading("Fetching latest payroll data…", 0);
      let freshPayrollRows = [];

      try {
        const BATCH_SIZE = 100;
        let pageNumber = 1;
        let totalFetched = 0;
        let totalCount = Infinity;

        while (totalFetched < totalCount) {
          const processRes = await instance.get("/ProcessPayroll/process", {
            params: {
              industryId,
              fromDate: from,
              toDate: to,
              payrollGroupId: payrollGroup ? Number(payrollGroup) : null,
              search: debouncedSearch || null,
              applyLateDeduction: true,
              pageNumber,
              pageSize: BATCH_SIZE,
            },
          });

          const apiData = processRes?.data?.data || [];
          totalCount = processRes?.data?.totalCount ?? 0;

          const mapped = apiData.map((item) => ({
            key: item.employeeId,
            employeeCode: item.employeeCode,
            name: item.employeeName ?? null,
            department: item.department ?? null,
            designation: item.designation ?? null,
            fullDay: item.fullDay ?? 0,
            halfDay: item.halfDay ?? 0,
            offDays: item.offDays ?? 0,
            paidLeaves: item.paidLeaves ?? 0,
            paidDays: item.paidDays ?? 0,
            unpaidDays: item.unpaidDays ?? 0,
            dailyWage: item.dailyWage ?? 0,
            grossWages: item.grossWages ?? 0,
            grossEarnings: item.grossEarnings ?? 0,
            overtime: item.overtimeEarnings ?? 0,
            overtimeHours: item.overtime ?? 0,
            lateCount: item.lateCount ?? 0,
            lateDeduction: item.lateDeduction ?? 0,
            penalty: item.penalty ?? 0,
            otherDeduction: item.otherDeduction ?? 0,
          }));

          freshPayrollRows = [...freshPayrollRows, ...mapped];
          totalFetched += apiData.length;

          if (apiData.length === 0) break;

          pageNumber++;
        }

        if (!freshPayrollRows.length) {
          hideLoadMsg();
          message.warning("No payroll data found for the selected period.");
          return;
        }

        hideLoadMsg();
      } catch (fetchErr) {
        hideLoadMsg();
        console.error("Fresh payroll fetch error:", fetchErr);
        message.error("Failed to fetch latest payroll data. Please try again.");
        return;
      }

      const totalGrossEarnings = freshPayrollRows.reduce(
        (sum, row) => sum + Number(row.grossEarnings ?? 0),
        0,
      );

      const finalizeRes = await instance.post("/ProcessPayroll/finalize", {
        industryId: Number(industryId),
        payrollGroupId: payrollGroup ? Number(payrollGroup) : 0,
        fromDate,
        toDate,
        applyLateDeduction: true,
        finalizedAmount: totalGrossEarnings,
        totalPaidAmount: totalGrossEarnings,
        paidAmount: totalGrossEarnings,
        finalizedOn: now,
        paidOn: now,
        status: "Paid",
      });

      console.log("Finalize response:", finalizeRes.data);

      const finalizedPayrollId =
        finalizeRes.data?.id ??
        finalizeRes.data?.Id ??
        finalizeRes.data?.finalizedPayrollId ??
        finalizeRes.data?.FinalizedPayrollId ??
        0;

      if (!finalizedPayrollId) {
        console.warn(
          "finalizedPayrollId is 0 or missing — FinalizeDetails will use 0.",
          finalizeRes.data,
        );
      }

      await Promise.all(
        freshPayrollRows.map((row) =>
          instance.post("/FinalizeDetails", {
            id: 0,
            industryId: Number(industryId),
            employeeId: Number(row.key),
            fromDate,
            toDate,
            fullday: Number(row.fullDay ?? 0),
            halfday: Number(row.halfDay ?? 0),
            offday: Number(row.offDays ?? 0),
            paidLeaves: Number(row.paidLeaves ?? 0),
            paidDays: Number(row.paidDays ?? 0),
            unpaidDays: Number(row.unpaidDays ?? 0),
            overtime: Number(row.overtimeHours ?? 0),
            overtimeEarnings: Number(row.overtime ?? 0),
            penalaties: Number(row.lateDeduction ?? 0),
            extras: 0,
            grossEarnings: Number(row.grossEarnings ?? 0),
            dailyWages: Number(row.dailyWage ?? 0),
            grossWages: Number(row.grossWages ?? 0),
            finalizedPayrollId: Number(finalizedPayrollId),
            createdDate: now,
            updatedDate: now,
          }),
        ),
      );

      message.success(
        `Payroll finalized successfully for ${freshPayrollRows.length} employee(s)!`,
      );

      const nextStart = dateRange[1].add(1, "day").startOf("day");
      const nextEnd = nextStart.endOf("month");

      setDateRange([nextStart, nextEnd]);
      setData([]);

      setPayrollRefreshKey((prev) => prev + 1);

      setFinalizing(false);

      instance
        .post("/ProcessPayroll/send-salary-slips", {
          industryId: Number(industryId),
          fromDate,
          toDate,
          employees: freshPayrollRows.map((row) => ({
            employeeId: Number(row.key),
            employeeName: row.name,
            employeeCode: row.employeeCode,
            designation: row.designation,
            department: row.department,
            fullDay: Number(row.fullDay ?? 0),
            halfDay: Number(row.halfDay ?? 0),
            offDays: Number(row.offDays ?? 0),
            paidLeaves: Number(row.paidLeaves ?? 0),
            paidDays: Number(row.paidDays ?? 0),
            unpaidDays: Number(row.unpaidDays ?? 0),
            dailyWage: Number(row.dailyWage ?? 0),
            grossWages: Number(row.grossWages ?? 0),
            grossEarnings: Number(row.grossEarnings ?? 0),
            overtime: Number(row.overtime ?? 0),
            lateCount: Number(row.lateCount ?? 0),
            lateDeduction: Number(row.lateDeduction ?? 0),
            penalty: Number(row.penalty ?? 0),
            otherDeduction: Number(row.otherDeduction ?? 0),
          })),
        })
        .then((slipRes) => {
          const { sent = 0, failed = 0 } = slipRes.data ?? {};
          if (failed > 0) {
            message.warning(`Salary slips: ${sent} sent, ${failed} failed.`);
          } else {
            message.success(`Salary slips emailed to all ${sent} employee(s).`);
          }
        })
        .catch((emailErr) => {
          console.error("Salary slip email error:", emailErr);
          message.error("Salary slip emails could not be sent.");
        });
    } catch (err) {
      console.error("Finalize error:", err);
      console.error("Backend detail:", err.response?.data);
      message.error(
        err.response?.data?.message ||
          err.response?.data?.title ||
          "Failed to finalize payroll. Please try again.",
      );
    } finally {
      setFinalizing(false);
    }
  };

  const getTakeHome = (record) =>
    Math.max(0, Number(record.grossEarnings ?? 0));

  // ── Table columns ─────────────────────────────────────────────────────────
  const columns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      ...getColumnFilterProps(data, "employeeCode"),
      fixed: "left",
    },
    {
      title: "Employee Name",
      dataIndex: "name",
      ...getColumnFilterProps(data, "name"),
      fixed: "left",
    },
    {
      title: "Department",
      dataIndex: "department",
      ...getColumnFilterProps(data, "department"),
      render: (val) => val ?? <Text type="secondary">-</Text>,
    },
    {
      title: "Designation",
      dataIndex: "designation",
      ...getColumnFilterProps(data, "designation"),
      render: (val) => val ?? <Text type="secondary">-</Text>,
    },
    {
      title: (
        <TipTitle
          title="Full Day"
          tip="Days on which the employee was present for the full shift"
        />
      ),
      dataIndex: "fullDay",
      align: "center",
      render: (val, record) =>
        val !== null ? (
          <ClickableCell
            value={val}
            onClick={() => openDrawer("fullDay", "Full Day", record)}
          />
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: (
        <TipTitle
          title="Half Day"
          tip="Days on which the employee was present for half the shift"
        />
      ),
      dataIndex: "halfDay",
      align: "center",
      render: (val, record) =>
        val !== null ? (
          <ClickableCell
            value={val}
            onClick={() => openDrawer("halfDay", "Half Day", record)}
          />
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: (
        <TipTitle
          title="Off Days"
          tip="Week-offs and holidays are considered as off days"
        />
      ),
      dataIndex: "offDays",
      align: "center",
      render: (val, record) =>
        val !== null ? (
          <ClickableCell
            value={val}
            onClick={() => openDrawer("offDays", "Off Days", record)}
          />
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: (
        <TipTitle
          title="Paid Leaves"
          tip="On paid leave, the employee continues to receive their regular salary or wages"
        />
      ),
      dataIndex: "paidLeaves",
      align: "center",
      render: (val, record) =>
        val === null ? (
          <Text>-</Text>
        ) : val > 0 ? (
          <ClickableCell
            value={<Tag>{val}</Tag>}
            onClick={() => openDrawer("paidLeaves", "Paid Leave", record)}
          />
        ) : (
          <ClickableCell
            value={0}
            onClick={() => openDrawer("paidLeaves", "Paid Leave", record)}
          />
        ),
    },
    {
      title: (
        <TipTitle
          title="Paid Days"
          tip="Sum of days for which the employee will get paid (Full Day + Half Day + Paid Leaves)"
        />
      ),
      dataIndex: "paidDays",
      align: "center",
      render: (val, record) =>
        val !== null ? (
          <ClickableCell
            value={val}
            onClick={() => openDrawer("paidDays", "Paid Days", record)}
          />
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: (
        <TipTitle
          title="Unpaid Days"
          tip="On unpaid leave, the employee will not receive their regular salary or wages"
        />
      ),
      dataIndex: "unpaidDays",
      align: "center",
      render: (val, record) =>
        val === null ? (
          <Text>-</Text>
        ) : val > 0 ? (
          <ClickableCell
            value={<Tag color="red">{val}</Tag>}
            onClick={() => openDrawer("unpaidDays", "Unpaid Days", record)}
          />
        ) : (
          <ClickableCell
            value={0}
            onClick={() => openDrawer("unpaidDays", "Unpaid Days", record)}
          />
        ),
    },
    {
      title: "Daily Wage",
      dataIndex: "dailyWage",
      align: "right",
      render: (val) =>
        val !== null ? (
          <Text>&#8377;{Number(val).toLocaleString()}</Text>
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: "Gross Wages",
      dataIndex: "grossWages",
      align: "right",
      render: (val) =>
        val !== null ? (
          <Text>&#8377;{Number(val).toLocaleString()}</Text>
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: "Overtime",
      dataIndex: "overtime",
      align: "right",
      render: (val, record) =>
        val !== null ? (
          <ClickableCell
            value={`₹${Number(val).toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
            color="#389e0d"
            onClick={() => openDrawer("overtime", "Overtime", record)}
          />
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: "Late Count",
      dataIndex: "lateCount",
      align: "center",
      render: (val) => <Text>{val ?? 0}</Text>,
    },
    {
      title: "Late Deduction",
      dataIndex: "lateDeduction",
      align: "right",
      render: (val, record) =>
        val !== null ? (
          <ClickableCell
            value={`₹${Number(val).toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
            color="#f5222d"
            onClick={() => openDrawer("penalties", "Penalties", record)}
          />
        ) : (
          <Text>-</Text>
        ),
    },
    {
      title: "Take Home",
      key: "takeHome",
      align: "right",
      render: (_, record) => (
        <ClickableCell
          value={`₹${getTakeHome(record).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          color="#1677ff"
          onClick={() => openDrawer("grossEarnings", "Gross Earnings", record)}
        />
      ),
    },

    ...(navState.fromDate
      ? [
          getActionColumn({
            roleName: "Admin",
            recordNameKey: "name",
            extraItems:
              roleName === "Admin"
                ? [
                    {
                      key: "download-payslip",
                      label: "Download Payslip",
                      icon: <FilePdfOutlined />,
                      onClick: (record) => handleRowPDF(record),
                    },
                  ]
                : [],
          }),
        ]
      : []),
  ];

  const filterUI = isAdmin ? <div /> : null;

  const getExportData = () =>
    data.map((row) => [
      row.id,
      row.name,
      row.department,
      row.designation,
      row.fullDay,
      row.halfDay,
      row.offDays,
      row.paidLeaves,
      row.paidDays,
      row.unpaidDays,
      row.dailyWage,
      row.grossWages,
      getTakeHome(row),
    ]);

  const handlePrint = async () => {
    const hide = message.loading("Fetching all payroll data for print…", 0);
    let allData = [];
    try {
      allData = await fetchAllPayrollForExport();
      hide();
    } catch (err) {
      hide();
      message.error("Failed to fetch data for print.");
      return;
    }

    if (!allData.length) return;

    const rows = allData
      .map(
        (row) =>
          `<tr>
      <td>${row.employeeCode}</td><td>${row.name}</td>
      <td>${row.department || "-"}</td><td>${row.designation || "-"}</td>
      <td>${row.fullDay}</td><td>${row.halfDay}</td><td>${row.offDays}</td>
      <td>${row.paidLeaves}</td><td>${row.paidDays}</td><td>${row.unpaidDays}</td>
      <td>${row.dailyWage}</td><td>${row.grossWages}</td><td>${row.overtime}</td>
      <td>${row.lateCount}</td><td>${row.lateDeduction}</td><td>${getTakeHome(row)}</td>
    </tr>`,
      )
      .join("");

    const html = `<html>
    <head><title>Payroll Report</title>
    <style>
      @page{size:A4 landscape;margin:8mm}
      body{zoom:0.85}
      h2{text-align:center;color:#1677ff}
      table{width:100%;border-collapse:collapse;table-layout:auto}
      th,td{border:1px solid #000;padding:3px;font-size:10px;word-break:break-word}
      th{background:#1677ff;color:#fff}
      td:nth-child(2),td:nth-child(3),td:nth-child(4){text-align:left}
    </style></head>
    <body>
      <h2>Payroll Report</h2>
      <div style="text-align:center;font-size:10px;margin-bottom:6px;">
        Period: ${dateRange[0].format("DD-MMM-YYYY")} to ${dateRange[1].format("DD-MMM-YYYY")} &nbsp;|&nbsp;
        Generated: ${dayjs().format("DD-MMM-YYYY")}
      </div>
      <table>
        <thead><tr>
          <th>Emp ID</th><th>Name</th><th>Department</th><th>Designation</th>
          <th>Full</th><th>Half</th><th>Off</th><th>Paid Lv</th>
          <th>Paid Days</th><th>Unpaid</th><th>Daily Wage</th><th>Gross</th>
          <th>Overtime</th><th>Late Count</th><th>Late Deduction</th><th>Take Home</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <script>window.onload=()=>{setTimeout(()=>window.print(),200);}</script>
    </body></html>`;

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();
  };

  const extraActions = isAdmin ? (
    <div className="d-flex gap-2 align-items-center flex-wrap">
      <Select
        value={payrollGroup}
        allowClear
        onChange={setPayrollGroup}
        style={{ width: 200 }}
        options={payrollGroups}
        placeholder="Select payroll group"
      />
      <RangePicker
        value={dateRange}
        onChange={(dates) => {
          if (dates && dates[0] && dates[1]) {
            setDateRange([dates[0].startOf("day"), dates[1].endOf("day")]);
          } else {
            setDateRange([]);
          }
        }}
        format="DD-MMM-YYYY"
        allowClear={false}
        disabledDate={(current) => {
          if (!current) return false;
          if (current.isAfter(dayjs(), "day")) return true;
          if (minSelectableDate && current.isBefore(minSelectableDate, "day")) {
            return true;
          }
          return false;
        }}
      />
      <Popconfirm
        title="Finalize Payroll"
        description={`This will finalize payroll for the selected period. Continue?`}
        onConfirm={handleFinalize}
        okText="Yes, Finalize"
        cancelText="Cancel"
        okButtonProps={{ danger: false }}
      >
        <Button
          type="primary"
          className="custom-btn"
          loading={finalizing || sendingSalarySlips}
        >
          Finalize
        </Button>
      </Popconfirm>
      <Dropdown
        menu={{
          items: [
            {
              key: "pdf",
              icon: <FilePdfOutlined />,
              label: "Export as PDF",
              onClick: handleExportPDF,
            },
            {
              key: "print",
              icon: <PrinterOutlined />,
              label: "Print",
              onClick: handlePrint,
            },
          ],
        }}
        trigger={["click"]}
      >
        <Button type="primary" className="custom-btn" icon={<DownOutlined />}>
          Export
        </Button>
      </Dropdown>
      <RefreshButton
        onRefresh={() => fetchPayroll(pagination.current, pagination.pageSize)}
      />
    </div>
  ) : null;

  const tableNote = (
    <div style={{ textAlign: "right", marginBottom: 8 }}>
      <Text type="secondary" style={{ fontSize: 12 }}>
        <strong>Note:</strong> You can configure column settings by clicking
        column Title which have underline
      </Text>
    </div>
  );

  const empAttendance = selectedEmployee
    ? (attendanceMap[selectedEmployee.key] ?? {})
    : {};

  const attendanceDrawerData = attendanceCols
    .filter((col) => !dayjs(col.date).isAfter(dayjs(), "day"))
    .map((col) => ({
      key: col.date,
      date: dayjs(col.date).format("DD-MM-YYYY"),
      rawDate: col.date,
      status: empAttendance[col.date],
    }));

  const attendanceDrawerColumns = [
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (val) => {
        if (!val) return <Text type="secondary">-</Text>;
        const color = STATUS_COLOR_MAP[val] ?? "#333";
        return <span style={{ color, fontWeight: 500 }}>{val}</span>;
      },
    },
  ];

  return (
    <>
      <Main
        title="Process Payroll"
        columns={columns}
        loading={loading}
        dataSource={data}
        rowKey="key"
        extraActions={extraActions}
        tableNote={tableNote}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) => fetchPayroll(1, size),
        }}
        showSearch={false}
        searchValue={isAdmin ? searchText : ""}
        onSearchChange={isAdmin ? setSearchText : undefined}
        scroll={{ x: 1400 }}
      />

      {/* ── View Popup Drawer ── */}
      <DrawerModal
        open={previewVisible}
        onClose={() => setPreviewVisible(false)}
        width={750}
        title={selectedEmployee?.name || ""}
        columns={attendanceDrawerColumns}
        dataSource={attendanceDrawerData}
        rowKey="key"
        summaryContent={
          selectedEmployee && (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 20,
                }}
              >
                <div>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>
                    {selectedEmployee?.name}
                  </div>
                  <div style={{ fontSize: 15, color: "#556677" }}>Full Day</div>
                </div>
                <Button type="default">Edit Settings</Button>
              </div>
              <Descriptions
                bordered
                size="small"
                column={2}
                style={{ marginBottom: 20 }}
              >
                <Descriptions.Item label="Full Day">
                  {selectedEmployee.fullDay}
                </Descriptions.Item>
                <Descriptions.Item label="Half Day">
                  {selectedEmployee.halfDay}
                </Descriptions.Item>
                <Descriptions.Item label="Off Days">
                  {selectedEmployee.offDays}
                </Descriptions.Item>
                <Descriptions.Item label="Paid Leaves">
                  {selectedEmployee.paidLeaves}
                </Descriptions.Item>
                <Descriptions.Item label="Paid Days">
                  {selectedEmployee.paidDays}
                </Descriptions.Item>
                <Descriptions.Item label="Unpaid Days">
                  {selectedEmployee.unpaidDays}
                </Descriptions.Item>
                <Descriptions.Item label="Daily Wage">
                  &#8377;
                  {Number(selectedEmployee.dailyWage || 0).toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="Gross Wages">
                  &#8377;
                  {Number(selectedEmployee.grossWages || 0).toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="Overtime">
                  &#8377;
                  {Number(selectedEmployee.overtime || 0).toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="Gross Earnings">
                  &#8377;
                  {Number(selectedEmployee.grossEarnings || 0).toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="To Pay">
                  <Text strong style={{ color: "#1677ff" }}>
                    &#8377;{getTakeHome(selectedEmployee).toLocaleString()}
                  </Text>
                </Descriptions.Item>
              </Descriptions>
              <Collapse
                defaultActiveKey={["1"]}
                items={[
                  {
                    key: "1",
                    label: "Insight",
                    children: (
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <span>Total Casual Leave Used</span>
                        <strong>{selectedEmployee.paidLeaves || 0}</strong>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )
        }
      />

      {/* ── Detail Drawer (underlined cells) ── */}
      <DrawerModal
        open={drawer.open}
        onClose={closeDrawer}
        width={600}
        title={
          <div>
            <div style={{ fontWeight: 600, fontSize: 15, color: "#185FA5" }}>
              {drawer.title}
            </div>
            <div style={{ fontSize: 12, color: "#666", fontWeight: 400 }}>
              {drawer.subTitle}
            </div>
          </div>
        }
        summaryContent={
          drawer.loading ? (
            <div style={{ textAlign: "center", padding: "40px 0" }}>
              <Spin />
            </div>
          ) : null
        }
        dataSource={drawer.loading ? [] : drawer.data}
        columns={getDrawerColumns(drawer.type, drawer.employee)}
        rowKey={(record, index) => `${record.date}-${index}`}
      />
    </>
  );
}

export default ProcessPayroll;
