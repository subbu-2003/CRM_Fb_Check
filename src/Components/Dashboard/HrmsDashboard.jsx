import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  CalendarOutlined,
  RestOutlined,
  HomeOutlined,
  HourglassOutlined,
  TeamOutlined,
  UserOutlined,
  SyncOutlined,
  CoffeeOutlined,
  FieldTimeOutlined,
} from "@ant-design/icons";
import { RiFingerprintFill } from "react-icons/ri";
import {
  Tag,
  Spin,
  message,
  DatePicker,
  Button,
  Table,
  Modal,
  Descriptions,
} from "antd";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import Main from "../../layout/Main";
import instance, { BASE_URL } from "../../Axios";
import DrawerModal from "../../utils/DrawerModal";
import RefreshButton from "../button/RefreshButton";

// ─── Constants ────────────────────────────────────────────────
const TEXT_COLOR = "#1a1a2e";

// ─── Stat Card ────────────────────────────────────────────────
const StatCard = ({ title, value, icon, color, onClick }) => {
  const isLongTitle = title.length > 15;

  return (
    <div
      onClick={onClick}
      style={{
        background: "#fff",
        border: `1px solid ${color}55`,
        borderRadius: 8,
        padding: "12px 13px",
        cursor: onClick ? "pointer" : "default",
        boxSizing: "border-box",
        minWidth: 150,
        minHeight: 78,
        boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        display: "flex",
        alignItems: "center",
        gap: 9,
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          background: `${color}18`,
          border: `1px solid ${color}30`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 16,
          color,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div
          style={{
            fontSize: 23,
            fontWeight: 700,
            color: "#1a1a2e",
            lineHeight: 1,
          }}
        >
          {value ?? 0}
        </div>
        <div
          title={title}
          style={{
            fontSize: isLongTitle ? 11 : 12,
            fontWeight: 500,
            color: TEXT_COLOR,
            marginTop: 6,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {title}
        </div>
      </div>
    </div>
  );
};

// ─── White Card ───────────────────────────────────────────────
const WhiteCard = ({ children, style = {} }) => (
  <div
    style={{
      background: "#fff",
      border: "1px solid #f0f0f0",
      borderRadius: 16,
      padding: "18px 20px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
      ...style,
    }}
  >
    {children}
  </div>
);

// ─── Dashboard Component ──────────────────────────────────────
const HrmsDashboard = () => {
  const industryId = localStorage.getItem("industryId") ?? 1;
  const industryName = localStorage.getItem("industryName") ?? "";
  const industryLogo = localStorage.getItem("logoUrl") ?? "";
  const navigate = useNavigate();

  const [shifts, setShifts] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [activeShiftId, setActiveShiftId] = useState(null);
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [industryDetails, setIndustryDetails] = useState(null);
  const [viewModal, setViewModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [punchData, setPunchData] = useState([]);
  const [punchLoading, setPunchLoading] = useState(false);
  const roleName = localStorage.getItem("roleName");
  const employeeId = Number(localStorage.getItem("employeeId"));
  const [employeeRequests, setEmployeeRequests] = useState([]);
  const [reqLoading, setReqLoading] = useState(false);
  const [myRequests, setMyRequests] = useState([]);
  const [attendanceDrawer, setAttendanceDrawer] = useState({
    open: false,
    title: "",
    data: [],
  });
  const [attendanceTableFilter, setAttendanceTableFilter] = useState(null);
  const [approvedLeaves, setApprovedLeaves] = useState([]);
  const [shiftCountSummary, setShiftCountSummary] = useState([]);
  const [shiftCountLoading, setShiftCountLoading] = useState(false);

  // ── All punches for live working / on-break derivation ──────
  const [allPunches, setAllPunches] = useState([]);

  // ── STATUS_MAP: maps every DB status code → display type ───
  const STATUS_MAP = {
    FD: { label: "Full Day", type: "fullDay", color: "#10b981" },
    P: { label: "Full Day", type: "fullDay", color: "#10b981" },
    HD: { label: "Half Day", type: "halfDay", color: "#f59e0b" },
    A: { label: "Absent", type: "absent", color: "#ef4444" },
    SL: { label: "Time Off", type: "timeOff", color: "#8b5cf6" },
    CL: { label: "Time Off", type: "timeOff", color: "#8b5cf6" },
    WO: { label: "Time Off", type: "timeOff", color: "#8b5cf6" },
    H: { label: "Time Off", type: "timeOff", color: "#8b5cf6" },
    PL: { label: "Time Off", type: "timeOff", color: "#8b5cf6" },
    LOP: { label: "Time Off", type: "timeOff", color: "#8b5cf6" },
  };

  // ── Attendance status counts: keyed by type ─────────────────
  const [attendanceStatusCounts, setAttendanceStatusCounts] = useState({});

  // ── Fetch my requests (non-admin) ──────────────────────────
  const fetchMyRequests = useCallback(async () => {
    try {
      const res = await instance.get(
        `/EmployeeRequest/industry/${industryId}/employee/${employeeId}`,
      );
      const data = Array.isArray(res.data) ? res.data : [];
      setMyRequests(data.filter((r) => r.status === "Pending"));
    } catch {
      message.error("Failed to load your requests");
      setMyRequests([]);
    }
  }, [industryId, employeeId]);

  useEffect(() => {
    if (roleName !== "Admin") fetchMyRequests();
  }, [fetchMyRequests, roleName]);

  // ── Fetch employee requests ─────────────────────────────────
  const fetchEmployeeRequests = useCallback(async () => {
    if (roleName === "Admin") return;
    setReqLoading(true);
    try {
      const res = await instance.get(
        `/EmployeeRequest/industry/${industryId}/employee/${employeeId}`,
      );
      setEmployeeRequests(res.data || []);
    } catch {
      message.error("Failed to load employee requests");
      setEmployeeRequests([]);
    } finally {
      setReqLoading(false);
    }
  }, [industryId, employeeId, roleName]);

  useEffect(() => {
    fetchEmployeeRequests();
  }, [fetchEmployeeRequests]);

  // ── Fetch attendance counts via Count API ───────────────────
  const fetchAttendanceCounts = useCallback(async () => {
    if (roleName !== "Admin") return;
    try {
      const dateStr = selectedDate.format("MM-DD-YYYY");

      const statusRes = await instance.get(
        `/hrms/v1/Count/attendance-statuses`,
        { params: { industryId, attendanceDate: dateStr } },
      );
      const statuses = Array.isArray(statusRes.data) ? statusRes.data : [];

      const results = await Promise.all(
        statuses.map((s) =>
          instance
            .get(`/hrms/v1/Count/attendance-count`, {
              params: { industryId, attendanceDate: dateStr, status: s },
            })
            .then((r) => ({ status: s, count: r.data?.attendanceCount ?? 0 }))
            .catch(() => ({ status: s, count: 0 })),
        ),
      );

      const merged = {};
      results.forEach(({ status, count }) => {
        const meta = STATUS_MAP[status];
        if (!meta) return;
        if (merged[meta.type]) {
          merged[meta.type] = {
            ...merged[meta.type],
            count: merged[meta.type].count + count,
          };
        } else {
          merged[meta.type] = { ...meta, count };
        }
      });

      setAttendanceStatusCounts(merged);
    } catch {
      // silent — counts fall back to 0
    }
  }, [industryId, selectedDate, roleName]);

  const fetchAllPunches = useCallback(async () => {
    if (roleName !== "Admin") return;
    try {
      const res = await instance.get(
        `/AttendancePunch/industry/${industryId}/date/${selectedDate.format("YYYY-MM-DD")}/all`,
      );
      setAllPunches(Array.isArray(res.data) ? res.data : []);
    } catch {
      setAllPunches([]);
    }
  }, [industryId, selectedDate, roleName]);

  useEffect(() => {
    fetchAllPunches();
  }, [fetchAllPunches]);

  // ── View punch details ──────────────────────────────────────
  const handleView = async (record) => {
    setSelectedEmployee(record);
    setViewModal(true);
    setPunchLoading(true);
    try {
      const res = await instance.get(
        `/AttendancePunch/industry/${industryId}/employee/${record.employeeId}/date/${selectedDate.format("YYYY-MM-DD")}`,
      );
      setPunchData(res.data || []);
    } catch {
      message.error("Failed to load punch details");
      setPunchData([]);
    } finally {
      setPunchLoading(false);
    }
  };

  const formatTime = (time) => (time ? dayjs(time).format("hh:mm:ss A") : "—");

  const formatHours = (val) => {
    if (!val || val === 0) return "00h 00m";
    if (typeof val === "string") return val;
    const hours = Math.floor(val);
    const minutes = Math.round((val - hours) * 60);
    return `${hours.toString().padStart(2, "0")}h ${minutes
      .toString()
      .padStart(2, "0")}m`;
  };

  // ── Industry details ────────────────────────────────────────
  const fetchIndustryDetails = useCallback(async () => {
    try {
      const res = await instance.get(`/Industry/${industryId}`);
      setIndustryDetails(res.data);
    } catch {
      // silent
    }
  }, [industryId]);

  useEffect(() => {
    fetchIndustryDetails();
  }, [fetchIndustryDetails]);

  // ── Shifts ──────────────────────────────────────────────────
  const fetchShifts = useCallback(async () => {
    try {
      const res = await instance.get(`/shifts/industry/${industryId}`);
      const data = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
      setShifts(data);
    } catch {
      // silent
    }
  }, [industryId]);

  // ── Dashboard data ──────────────────────────────────────────
  const fetchDashboard = useCallback(
    async (shiftId = null) => {
      setLoading(true);
      try {
        const params = { industryId, date: selectedDate.format("YYYY-MM-DD") };
        if (shiftId) params.shiftId = shiftId;
        const res = await instance.get(`/HRMSDashboard/full-dashboard`, {
          params,
        });
        setDashData(res.data ?? {});
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    },
    [industryId, selectedDate],
  );

  const fetchShiftCountSummary = useCallback(async () => {
    if (roleName !== "Admin" || shifts.length === 0) {
      setShiftCountSummary([]);
      return;
    }

    setShiftCountLoading(true);
    try {
      const attendanceDate = selectedDate.format("MM-DD-YYYY");
      const rows = await Promise.all(
        shifts.map((shift) =>
          instance
            .get(`/hrms/v1/Count/attendance-dashboard-count`, {
              params: {
                industryId,
                shiftId: shift.shiftId,
                attendanceDate,
              },
            })
            .then((res) => {
              const data = res.data ?? {};
              return {
                shiftId: shift.shiftId,
                shiftName: shift.shiftName || "-",
                checkedIn: data.checkInCount ?? data.CheckInCount ?? 0,
                onBreak: data.breakCount ?? data.BreakCount ?? 0,
                notInYet: data.notInYetCount ?? data.NotInYetCount ?? 0,
              };
            })
            .catch(() => ({
              shiftId: shift.shiftId,
              shiftName: shift.shiftName || "-",
              checkedIn: 0,
              onBreak: 0,
              notInYet: 0,
            })),
        ),
      );

      setShiftCountSummary(rows);
    } finally {
      setShiftCountLoading(false);
    }
  }, [industryId, roleName, selectedDate, shifts]);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);
  useEffect(() => {
    fetchDashboard(activeShiftId);
  }, [fetchDashboard, activeShiftId, selectedDate]);
  useEffect(() => {
    fetchAttendanceCounts();
  }, [fetchAttendanceCounts]);
  useEffect(() => {
    fetchShiftCountSummary();
  }, [fetchShiftCountSummary]);

  // ── Handlers ────────────────────────────────────────────────
  const handleTabChange = (tab, shiftId) => {
    setActiveTab(tab);
    setActiveShiftId(shiftId ?? null);
    setAttendanceTableFilter(null);
  };

  const handleDateChange = (date) => {
    setSelectedDate(date ?? dayjs());
    setAttendanceTableFilter(null);
  };

  const handleApproval = async (id, action) => {
    try {
      await instance.put(`/LeaveRequest/${id}/status`, { status: action });
      message.success(
        `Request ${action === "Approved" ? "approved" : "rejected"}`,
      );
      fetchDashboard(activeShiftId);
    } catch {
      message.error("Action failed");
    }
  };

  // ── Derived data ────────────────────────────────────────────
  const dash = dashData?.dashboard ?? {};
  const totalEmployees = dash.totalEmployees ?? 0;
  const notYet = dash.notYet ?? 0;

  const quickAttendance = dashData?.quickAttendance ?? {};
  const summary = quickAttendance.summary ?? {};
  const checkedIn = summary.checkedIn ?? 0;
  const notInYet = summary.notInYet ?? 0;
  const timeOff = summary.timeOff ?? 0;
  const attendanceList = quickAttendance.employees ?? [];

  // ── Live punch-derived working / on-break counts ─────────────
  // For each employee, take the punch with the latest punchDateTime.
  // If that punch is IN  → employee is currently working.
  // If that punch is OUT → employee is on break.
  const livePunchByEmployee = useMemo(() => {
    const map = {};
    allPunches.forEach((p) => {
      const eid = p.employeeId;
      if (
        !map[eid] ||
        new Date(p.punchDateTime) > new Date(map[eid].punchDateTime)
      ) {
        map[eid] = p;
      }
    });
    return Object.values(map);
  }, [allPunches]);

  const liveWorkingEmployees = useMemo(
    () => livePunchByEmployee.filter((p) => p.punchType === "IN"),
    [livePunchByEmployee],
  );

  const liveOnBreakEmployees = useMemo(
    () => livePunchByEmployee.filter((p) => p.punchType === "OUT"),
    [livePunchByEmployee],
  );

  const liveWorking = liveWorkingEmployees.length;
  const liveOnBreak = liveOnBreakEmployees.length;

  const approvedLeaveEmployeeIds = useMemo(() => {
    return new Set(approvedLeaves.map((l) => Number(l.employeeId)));
  }, [approvedLeaves]);

  const deptSummary = dashData?.departmentSummary ?? [];
  const shiftSummary = shiftCountSummary;

  const departmentFilters = useMemo(
    () =>
      [...new Set(deptSummary.map((item) => item.departmentName || "-"))].map(
        (name) => ({ text: name, value: name }),
      ),
    [deptSummary],
  );

  const shiftFilters = useMemo(
    () =>
      [...new Set(shiftSummary.map((item) => item.shiftName || "-"))].map(
        (name) => ({ text: name, value: name }),
      ),
    [shiftSummary],
  );

  const pendingApprovals =
    roleName === "Admin"
      ? (dashData?.pendingApprovals ?? [])
      : myRequests.map((r) => ({
          id: r.id,
          requestType: r.requestType,
          requestDate: r.requestDate || r.leaveFromDate,
        }));

  const isToday = selectedDate.isSame(dayjs(), "day");

  // ── Count cards ─────────────────────────────────────────────
  // TODAY  → live real-time counts (Checked In / Not In Yet / Time Off)
  // PAST   → Count API results (Full Day / Half Day / Absent / Time Off)
  const countCards = isToday
    ? [
        {
          count: checkedIn,
          label: "Checked In",
          type: "checkedIn",
          color: "#185FA5",
        },
        {
          count: notInYet,
          label: "Not In Yet",
          type: "pendingBiometrics",
          color: "#E24B4A",
        },
        {
          count: attendanceStatusCounts.timeOff?.count ?? timeOff,
          label: "Time Off",
          type: "timeOff",
          color: "#8b5cf6",
        },
      ]
    : [
        {
          count: attendanceStatusCounts.fullDay?.count ?? 0,
          label: "Full Day",
          type: "fullDay",
          color: "#10b981",
        },
        {
          count: attendanceStatusCounts.halfDay?.count ?? 0,
          label: "Half Day",
          type: "halfDay",
          color: "#f59e0b",
        },
        {
          count: attendanceStatusCounts.absent?.count ?? 0,
          label: "Absent",
          type: "absent",
          color: "#ef4444",
        },
        {
          count: attendanceStatusCounts.timeOff?.count ?? 0,
          label: "Time Off",
          type: "timeOff",
          color: "#8b5cf6",
        },
      ];

  // ── Columns ─────────────────────────────────────────────────
  const attendanceColumns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      key: "employeeCode",
      fixed: "left",
      width: 170,
      render: (v) => v || "-",
    },
    {
      title: "Employee Name",
      dataIndex: "employeeName",
      key: "employeeName",
      fixed: "left",
    },
    { title: "Department", dataIndex: "departmentName", key: "departmentName" },
    {
      title: "Designation",
      dataIndex: "designationName",
      key: "designationName",
    },
    {
      title: "First Punch",
      dataIndex: "firstPunch",
      key: "firstPunch",
      render: (v) => v || "—",
    },
    {
      title: "Last Punch",
      dataIndex: "lastPunch",
      key: "lastPunch",
      render: (v) => v || "—",
    },
    {
      title: "Break Time",
      dataIndex: "totalBreakHours",
      key: "totalBreakHours",
      render: (val) => formatHours(val),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        let color = "default";
        if (status === "Checked In") color = "green";
        else if (status === "On Break") color = "orange";
        else if (status === "Not Marked") color = "red";
        else if (status === "Time Off") color = "blue";
        return <Tag color={color}>{status || "—"}</Tag>;
      },
    },
    {
      title: "Total Working Hrs",
      dataIndex: "totalWorkingHours",
      key: "totalWorkingHours",
      render: (val) => formatHours(val),
    },
    {
      title: "Action",
      key: "action",
      width: 80,
      fixed: "right",
      render: (_, record) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => handleView(record)}
        />
      ),
    },
  ];

  const deptColumns = [
    {
      title: "Department",
      dataIndex: "departmentName",
      key: "departmentName",
      filters: departmentFilters,
      onFilter: (value, record) => (record.departmentName || "-") === value,
      sorter: (a, b) =>
        (a.departmentName || "-").localeCompare(b.departmentName || "-"),
      sortDirections: ["ascend", "descend"],
      render: (name, record) => (
        <span
          style={{ color: "#185FA5", cursor: "pointer", fontWeight: 500 }}
          onClick={() => navigate(`/app/employee/department`)}
        >
          {name || "-"}
        </span>
      ),
    },
    {
      title: "Checked In",
      dataIndex: "checkedIn",
      key: "checkedIn",
      render: (v) => v ?? 0,
    },
    {
      title: "On Break",
      dataIndex: "onBreak",
      key: "onBreak",
      render: (v) => v ?? 0,
    },
    {
      title: "Not In Yet",
      dataIndex: "notInYet",
      key: "notInYet",
      render: (v) => v ?? 0,
    },
  ];

  const shiftColumns = [
    {
      title: "Shift",
      dataIndex: "shiftName",
      key: "shiftName",
      filters: shiftFilters,
      onFilter: (value, record) => (record.shiftName || "-") === value,
      sorter: (a, b) => (a.shiftName || "-").localeCompare(b.shiftName || "-"),
      sortDirections: ["ascend", "descend"],
      render: (name, record) => (
        <span
          style={{ color: "#185FA5", cursor: "pointer", fontWeight: 500 }}
          onClick={() => navigate(`/app/shift`)}
        >
          {name || "-"}
        </span>
      ),
    },
    {
      title: "Checked In",
      dataIndex: "checkedIn",
      key: "checkedIn",
      render: (v) => v ?? 0,
    },
    {
      title: "On Break",
      dataIndex: "onBreak",
      key: "onBreak",
      render: (v) => v ?? 0,
    },
    {
      title: "Not In Yet",
      dataIndex: "notInYet",
      key: "notInYet",
      render: (v) => v ?? 0,
    },
  ];

  // ── Attendance filter helpers ────────────────────────────────
  const matchesAttendanceType = useCallback((item, type) => {
    const s = (item.status || item.attendanceStatus || "")
      .toString()
      .trim()
      .toLowerCase();

    if (!type || type === "total") return true;

    switch (type) {
      case "working":
      case "checkedIn":
        return [
          "checked in",
          "present",
          "p",
          "fd",
          "fullday",
          "full day",
        ].includes(s);

      case "onBreak":
        return ["on break"].includes(s);

      case "pendingBiometrics":
        return [
          "not marked",
          "not in yet",
          "pending biometrics",
          "pending",
        ].includes(s);

      case "fullDay":
        return ["present", "p", "fd", "fullday", "full day"].includes(s);

      case "halfDay":
        return ["hd", "halfday", "half day"].includes(s);

      case "absent":
        return ["a", "absent"].includes(s);

      case "timeOff":
        return [
          "time off",
          "sl",
          "cl",
          "wo",
          "h",
          "pl",
          "lop",
          "week off",
          "holiday",
          "sick leave",
          "casual leave",
          "paid leave",
          "loss of pay",
          "leave",
        ].includes(s);

      default:
        return false;
    }
  }, []);

  const attendanceWithLeaves = useMemo(() => {
    return attendanceList.map((emp) => {
      if (approvedLeaveEmployeeIds.has(Number(emp.employeeId))) {
        return {
          ...emp,
          status: "Time Off",
        };
      }
      return emp;
    });
  }, [attendanceList, approvedLeaveEmployeeIds]);

  const filteredAttendance = useMemo(() => {
    let data = attendanceWithLeaves;
    if (roleName !== "Admin") {
      data = data.filter((r) => r.employeeId === employeeId);
    }
    if (attendanceTableFilter?.type) {
      data = data.filter((r) =>
        matchesAttendanceType(r, attendanceTableFilter.type),
      );
    }
    if (!searchValue.trim()) return data;
    const q = searchValue.toLowerCase();
    return data.filter(
      (r) =>
        r.employeeName?.toLowerCase().includes(q) ||
        r.employeeCode?.toLowerCase().includes(q),
    );
  }, [
    attendanceList,
    searchValue,
    roleName,
    employeeId,
    attendanceTableFilter,
    matchesAttendanceType,
  ]);

  // ── Drawer row resolver ──────────────────────────────────────
  // For "working" and "onBreak", cross-reference the punch-derived
  // employee ID sets against attendanceWithLeaves so the drawer
  // shows full employee info (dept, designation, times, etc.).
  // All other types fall through to the existing status-string filter.
  const getAttendanceRowsByType = useCallback(
    (type) => {
      if (type === "total") return attendanceWithLeaves;

      if (type === "working") {
        const workingIds = new Set(
          liveWorkingEmployees.map((p) => p.employeeId),
        );
        return attendanceWithLeaves.filter((r) => workingIds.has(r.employeeId));
      }

      if (type === "onBreak") {
        const onBreakIds = new Set(
          liveOnBreakEmployees.map((p) => p.employeeId),
        );
        return attendanceWithLeaves.filter((r) => onBreakIds.has(r.employeeId));
      }

      return attendanceWithLeaves.filter((item) =>
        matchesAttendanceType(item, type),
      );
    },
    [
      attendanceWithLeaves,
      matchesAttendanceType,
      liveWorkingEmployees,
      liveOnBreakEmployees,
    ],
  );

  console.log(attendanceList);

  const openAttendanceDrawer = useCallback(
    (title, type) => {
      setAttendanceDrawer({
        open: true,
        title,
        data: getAttendanceRowsByType(type),
      });
    },
    [getAttendanceRowsByType],
  );

  const fetchApprovedLeaves = useCallback(async () => {
    try {
      const res = await instance.get(`/EmployeeRequest/industry/${industryId}`);

      const selected = selectedDate.startOf("day");

      const leaves = (res.data || []).filter((r) => {
        if (r.requestType !== "Leave") return false;
        if (r.status !== "Approved") return false;

        const from = dayjs(r.leaveFromDate).startOf("day");
        const to = dayjs(r.leaveToDate).startOf("day");

        return (
          selected.isSame(from) ||
          selected.isSame(to) ||
          (selected.isAfter(from) && selected.isBefore(to))
        );
      });

      setApprovedLeaves(leaves);
    } catch {
      setApprovedLeaves([]);
    }
  }, [industryId, selectedDate]);

  useEffect(() => {
    fetchApprovedLeaves();
  }, [fetchApprovedLeaves]);

  // ── Tabs ────────────────────────────────────────────────────
  const tabs = [
    { label: "All", shiftId: null },
    ...shifts.map((s) => ({ label: s.shiftName, shiftId: s.shiftId })),
  ];

  // ── Render ──────────────────────────────────────────────────
  return (
    <>
      {/* ── Punch Details Modal ─────────────────────────────── */}
      <Modal
        title="Attendance Details"
        open={viewModal}
        onCancel={() => setViewModal(false)}
        footer={null}
        width={700}
      >
        {selectedEmployee && (
          <>
            <Descriptions
              bordered
              column={2}
              size="small"
              style={{ marginBottom: 16 }}
            >
              <Descriptions.Item label="Employee Code">
                {selectedEmployee.employeeCode || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Name">
                {selectedEmployee.employeeName}
              </Descriptions.Item>
              <Descriptions.Item label="Department">
                {selectedEmployee.departmentName}
              </Descriptions.Item>
              <Descriptions.Item label="Designation">
                {selectedEmployee.designationName}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ maxHeight: 300, overflowY: "auto" }}>
              {punchLoading ? (
                <Spin />
              ) : punchData.length === 0 ? (
                <div style={{ textAlign: "center", color: TEXT_COLOR }}>
                  No punch data
                </div>
              ) : (
                punchData.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      borderBottom: "1px solid #f0f0f0",
                    }}
                  >
                    <span style={{ fontSize: 13 }}>
                      {formatTime(p.punchDateTime)}
                    </span>
                    <Tag color={p.punchType === "IN" ? "green" : "red"}>
                      {p.punchType}
                    </Tag>
                    <span style={{ fontSize: 11, color: TEXT_COLOR }}>
                      {p.source}
                    </span>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </Modal>

      {/* ── Attendance Drawer ───────────────────────────────── */}
      <DrawerModal
        open={attendanceDrawer.open}
        title={attendanceDrawer.title}
        dataSource={attendanceDrawer.data}
        onClose={() =>
          setAttendanceDrawer((prev) => ({
            ...prev,
            open: false,
          }))
        }
      />

      <div
        style={{
          padding: 24,
          borderRadius: 20,
          background: "rgba(255,255,255,0.1)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          border: "1px solid rgba(255,255,255,0.2)",
          boxShadow: "0 8px 32px rgba(31,38,135,0.2)",
          width: "100%",
        }}
      >
        <Spin spinning={loading}>
          {/* ── Top Stat Cards (Admin only) ─────────────────── */}
          {roleName === "Admin" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, minmax(150px, 1fr))",
                gap: 12,
                marginBottom: 24,
                overflowX: "auto",
                paddingBottom: 2,
              }}
            >
              <StatCard
                title="Total Employees"
                value={totalEmployees}
                color="#1677ff"
                icon={<TeamOutlined />}
                onClick={() => navigate("/app/employee/list")}
              />
              {/* Currently Working — derived from last punch type IN */}
              <StatCard
                title="Currently Working"
                value={liveWorking}
                color="#10b981"
                icon={<UserOutlined />}
                onClick={() =>
                  openAttendanceDrawer("Currently Working", "working")
                }
              />
              {/* On Break — derived from last punch type OUT */}
              <StatCard
                title="On Break"
                value={liveOnBreak}
                color="#f59e0b"
                icon={<CoffeeOutlined />}
                onClick={() => openAttendanceDrawer("On Break", "onBreak")}
              />
              <StatCard
                title="Time Off"
                value={timeOff}
                color="#8b5cf6"
                icon={<HomeOutlined />}
                onClick={() => openAttendanceDrawer("Time Off", "timeOff")}
              />
              <StatCard
                title="Pending Biometrics"
                value={notYet}
                color="#ef4444"
                icon={<RiFingerprintFill />}
                onClick={() =>
                  openAttendanceDrawer(
                    "Pending Biometrics",
                    "pendingBiometrics",
                  )
                }
              />
            </div>
          )}

          {/* ── Attendance Table Card ───────────────────────── */}
          <WhiteCard
            style={{ padding: 0, overflow: "hidden", marginBottom: 20 }}
          >
            {/* Shift Tabs (Admin only) */}
            {roleName === "Admin" && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 0,
                  borderBottom: "1px solid #f0f0f0",
                  padding: "0 16px",
                }}
              >
                {tabs.map((tab) => (
                  <div
                    key={`${tab.label}-${tab.shiftId ?? "all"}`}
                    onClick={() => handleTabChange(tab.label, tab.shiftId)}
                    style={{
                      padding: "12px 16px",
                      fontSize: 13,
                      cursor: "pointer",
                      color: activeTab === tab.label ? "#185FA5" : TEXT_COLOR,
                      borderBottom:
                        activeTab === tab.label
                          ? "2px solid #185FA5"
                          : "2px solid transparent",
                      fontWeight: activeTab === tab.label ? 600 : 400,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {tab.label}
                    {tab.label === "All" && (
                      <span
                        style={{
                          background: "#E6F1FB",
                          color: "#185FA5",
                          borderRadius: 20,
                          padding: "1px 8px",
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        {totalEmployees}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Count Cards Row */}
            {roleName === "Admin" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${countCards.length}, minmax(0,1fr))`,
                  gap: 12,
                  padding: "14px 16px",
                  background: "#fafafa",
                  borderBottom: "1px solid #f0f0f0",
                }}
              >
                {countCards.map((c) => (
                  <div
                    key={c.label}
                    onClick={() =>
                      setAttendanceTableFilter((current) =>
                        current?.type === c.type
                          ? null
                          : { title: c.label, type: c.type },
                      )
                    }
                    style={{
                      background: "#fff",
                      border:
                        attendanceTableFilter?.type === c.type
                          ? `1px solid ${c.color}`
                          : `1px solid ${c.color}55`,
                      borderRadius: 8,
                      padding: "14px 18px",
                      cursor: "pointer",
                      boxSizing: "border-box",
                      minHeight: 84,
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: c.color,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div
                        style={{
                          fontSize: 28,
                          fontWeight: 700,
                          color: "#1a1a2e",
                          lineHeight: 1,
                        }}
                      >
                        {c.count}
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: TEXT_COLOR,
                          marginTop: 6,
                        }}
                      >
                        {c.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Main
              title={
                <span
                  onClick={() => navigate("/app/attendance/attendance")}
                  style={{ cursor: "pointer" }}
                >
                  Quick Attendance Summary
                </span>
              }
              columns={attendanceColumns}
              dataSource={filteredAttendance}
              rowKey={(record, index) => `${record.employeeId}-${index}`}
              loading={loading}
              extraActions={
                roleName === "Admin" ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <DatePicker
                      value={selectedDate}
                      onChange={handleDateChange}
                      format="DD MMM YYYY"
                      allowClear={false}
                      disabledDate={(d) => d && d.isAfter(dayjs(), "day")}
                      style={{ borderRadius: 8, fontSize: 12 }}
                    />
                    <RefreshButton
                      onRefresh={() => {
                        fetchDashboard(activeShiftId);
                        fetchAttendanceCounts();
                        fetchShiftCountSummary();
                        fetchAllPunches();
                      }}
                    />
                  </div>
                ) : null
              }
              showSearch={roleName === "Admin"}
              searchValue={roleName === "Admin" ? searchValue : ""}
              onSearchChange={roleName === "Admin" ? setSearchValue : undefined}
              pagination={roleName === "Admin" ? { pageSize: 8 } : false}
            />
          </WhiteCard>

          {/* ── Shift Wise + Department Wise ────────────────── */}
          {roleName === "Admin" && (
            <WhiteCard style={{ marginBottom: 20 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 24,
                  alignItems: "stretch",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 320, // fixed height so pagination lands at the same spot
                  }}
                >
                  <Main
                    title={
                      <span
                        onClick={() => navigate("/app/shift")}
                        style={{ cursor: "pointer", fontSize:18 }}
                      >
                        Today's Shift Wise Attendance Summary
                      </span>
                    }
                    columns={shiftColumns}
                    dataSource={shiftSummary}
                    loading={shiftCountLoading}
                    rowKey={(record, index) =>
                      `${record.shiftId || record.shiftName}-${index}`
                    }
                    pagination={{ pageSize: 5 }}
                    showSearch={false}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 320, // same fixed height as the shift column
                    borderLeft: "1px solid #f0f0f0",
                    paddingLeft: 24,
                  }}
                >
                  <Main
                    title={
                      <span
                        onClick={() => navigate("/app/employee/department")}
                        style={{ cursor: "pointer", fontSize:18 }}
                      >
                        Today's Department Wise Attendance Summary
                      </span>
                    }
                    columns={deptColumns}
                    dataSource={deptSummary}
                    rowKey="departmentName"
                    pagination={{ pageSize: 5 }}
                    showSearch={false}
                  />
                </div>
              </div>
            </WhiteCard>
          )}

          {/* ── Pending Approvals ───────────────────────────── */}
          <WhiteCard>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
                cursor: "pointer",
              }}
              onClick={() => navigate("/app/approve-request")}
            >
              <span style={{ fontWeight: 600, fontSize: 14, color: "#1a1a2e" }}>
                {roleName === "Admin"
                  ? "Pending Approvals"
                  : "Pending Requests"}{" "}
                <span
                  style={{
                    background: "#E6F1FB",
                    color: "#185FA5",
                    borderRadius: 20,
                    padding: "1px 8px",
                    fontSize: 11,
                    marginLeft: 4,
                  }}
                >
                  {pendingApprovals.length}
                </span>
              </span>
            </div>

            {pendingApprovals.length === 0 ? (
              <div
                style={{
                  color: TEXT_COLOR,
                  fontSize: 13,
                  textAlign: "center",
                  padding: "20px 0",
                }}
              >
                No pending approvals
              </div>
            ) : (
              <div
                style={{
                  maxHeight: pendingApprovals.length > 2 ? 160 : "auto",
                  overflowY: pendingApprovals.length > 2 ? "auto" : "hidden",
                  paddingRight: 4,
                }}
              >
                {pendingApprovals.map((a, i) => (
                  <div
                    key={`${a.id || i}`}
                    onClick={() => navigate("/app/approve-request")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "10px 0",
                      cursor: "pointer",
                      borderBottom:
                        i < pendingApprovals.length - 1
                          ? "1px solid #f5f5f5"
                          : "none",
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background:
                          a.requestType === "Leave" ? "#EDFAF4" : "#EEF4FF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 15,
                      }}
                    >
                      {a.requestType === "Leave" ? (
                        <RestOutlined />
                      ) : (
                        <CalendarOutlined />
                      )}
                    </div>

                    <div style={{ flex: 1 }}>
                      {roleName === "Admin" ? (
                        <>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>
                            {a.requestType || "Request"} - {a.employeeName}
                          </div>
                          <div style={{ fontSize: 11, color: TEXT_COLOR }}>
                            {a.designationName} | {a.departmentName}
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>
                            {a.requestType}
                          </div>
                          <div style={{ fontSize: 11, color: TEXT_COLOR }}>
                            {a.requestDate
                              ? dayjs(a.requestDate).format("DD MMM YYYY")
                              : "—"}
                          </div>
                        </>
                      )}
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: 11, color: TEXT_COLOR }}>
                        {a.requestDate
                          ? dayjs(a.requestDate).format("DD MMM")
                          : "—"}
                      </span>
                    </div>

                    {roleName === "Admin" && (
                      <Button
                        type="text"
                        icon={<EyeOutlined />}
                        onClick={(e) => {
                          e.stopPropagation(); // prevents double navigation, harmless either way here
                          navigate("/app/approve-request");
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </WhiteCard>
        </Spin>
      </div>
    </>
  );
};

export default HrmsDashboard;
