import React from "react";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  Dropdown,
  Tag,
  Modal,
  Descriptions,
  Form,
  Row,
  Col,
  DatePicker,
  Select,
  message,
  Input,
  Table,
  Spin,
  Typography,
  Tooltip,
  Collapse,
  Drawer,
  TimePicker,
  Space,
  Divider,
} from "antd";
import {
  MoreOutlined,
  EyeOutlined,
  FilePdfOutlined,
  PlusOutlined,
  CloseOutlined,
  ClockCircleOutlined,
  LoginOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import instance from "../../../Axios";
import RefreshButton from "../../../Components/button/RefreshButton";

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

const IST = "Asia/Kolkata";

const { Text } = Typography;

// ── Status color map ─────────────────────────────────────────────────────────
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
};

const normalizeStatus = (status) => {
  if (!status) return null;
  const s = status.trim();
  const map = {
    FullDay: "FD",
    "Full Day": "FD",
    Present: "FD",
    HalfDay: "HD",
    "Half Day": "HD",
    Absent: "A",
    "Week Off": "WO",
    WeekOff: "WO",
    Holiday: "H",
    "Sick Leave": "SL",
    SickLeave: "SL",
    "Casual Leave": "CL",
    CasualLeave: "CL",
    Leave: "L",
    FD: "FD",
    HD: "HD",
    A: "A",
    WO: "WO",
    H: "H",
    SL: "SL",
    CL: "CL",
    L: "L",
  };
  return map[s] ?? null;
};

const formatHours = (val) => {
  if (!val || val === 0) return "-";
  if (typeof val === "string") return val;
  const hours = Math.floor(val);
  const minutes = Math.round((val - hours) * 60);
  return `${hours.toString().padStart(2, "0")}h ${minutes.toString().padStart(2, "0")}m`;
};

const TipTitle = ({ title, tip }) => (
  <Tooltip title={tip} placement="top">
    <span style={{ borderBottom: "1px dashed #aaa", cursor: "help" }}>
      {title}
    </span>
  </Tooltip>
);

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

// ── Attendance Log Drawer (nested inside View Payroll modal) ─────────────────
function AttendanceLogDrawer({
  open,
  onClose,
  employee,
  initialDate,
  industryId,
}) {
  const [attendanceList, setAttendanceList] = useState([]);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [loadingList, setLoadingList] = useState(false);
  const [showAddPunch, setShowAddPunch] = useState(false);
  const [punchRows, setPunchRows] = useState([{ type: "PunchIn", time: null }]);
  const [savingPunch, setSavingPunch] = useState(false);

  useEffect(() => {
    if (!open || !employee) return;
    setSelectedDate(initialDate);
    setShowAddPunch(false);
    setPunchRows([{ type: "PunchIn", time: null }]);
    fetchEmployeeAttendance();
  }, [open, employee, initialDate]);

  const fetchEmployeeAttendance = async () => {
    setLoadingList(true);
    try {
      const res = await instance.get(
        `/Attendance/industry/${industryId}/employee/${employee.key}`,
      );
      const raw = Array.isArray(res.data) ? res.data : [];
      const byDate = {};
      raw.forEach((r) => {
        const dk = dayjs(r.attendanceDate).format("YYYY-MM-DD");
        if (!byDate[dk] || r.id > byDate[dk].id) byDate[dk] = r;
      });
      const sorted = Object.values(byDate).sort((a, b) =>
        dayjs(b.attendanceDate).diff(dayjs(a.attendanceDate)),
      );
      setAttendanceList(sorted);
    } catch (err) {
      console.error("AttendanceLog fetch error:", err);
      setAttendanceList([]);
    } finally {
      setLoadingList(false);
    }
  };

  const selectedRecord = attendanceList.find(
    (r) => dayjs(r.attendanceDate).format("YYYY-MM-DD") === selectedDate,
  );

  const fmt12 = (dt) => (!dt ? "--" : dayjs(dt).format("h:mm A"));

  const statusLabel = (raw) => {
    const n = normalizeStatus(raw);
    if (!n) return raw || "Present";
    const labels = {
      FD: "Full Day",
      HD: "Half Day",
      A: "Absent",
      WO: "Week Off",
      H: "Holiday",
      SL: "Sick Leave",
      CL: "Casual Leave",
      L: "Leave",
    };
    return labels[n] ?? raw;
  };

  const addPunchRow = () =>
    setPunchRows((p) => [
      ...p,
      { type: p.length % 2 === 0 ? "PunchIn" : "PunchOut", time: null },
    ]);
  const removePunchRow = (idx) =>
    setPunchRows((p) => p.filter((_, i) => i !== idx));
  const updatePunchRow = (idx, field, value) =>
    setPunchRows((p) =>
      p.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    );

  const handleSavePunches = async () => {
    if (punchRows.some((r) => !r.time)) {
      message.warning("Please fill in all punch times.");
      return;
    }
    setSavingPunch(true);
    try {
      await Promise.all(
        punchRows.map((row) => {
          const punchDateTime = dayjs(
            `${selectedDate} ${row.time.format("HH:mm:ss")}`,
          ).toISOString();
          return instance.post("/AttendancePunch", {
            id: 0,
            industryId: Number(industryId),
            employeeId: Number(employee.key),
            punchDate: dayjs(selectedDate).toISOString(),
            punchDateTime,
            punchType: row.type,
            source: "Manual",
            deviceId: "",
            branchId: 0,
            isLate: false,
            latitude: 0,
            longitude: 0,
            createdDate: new Date().toISOString(),
          });
        }),
      );
      message.success("Punch(es) saved successfully!");
      setShowAddPunch(false);
      setPunchRows([{ type: "PunchIn", time: null }]);
      await fetchEmployeeAttendance();
    } catch (err) {
      message.error("Failed to save punch(es). Please try again.");
    } finally {
      setSavingPunch(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={520}
      title={
        <div>
          <div style={{ fontWeight: 700, fontSize: 16, color: "#0f2a4a" }}>
            Attendance Log
          </div>
          <div style={{ fontSize: 12, color: "#888", fontWeight: 400 }}>
            {selectedRecord ? statusLabel(selectedRecord.status) : "Full Day"}
          </div>
        </div>
      }
      styles={{
        header: {
          background: "#f0f7ff",
          borderBottom: "1px solid #d0e4f7",
          padding: "14px 16px 10px",
        },
        body: { padding: 0, background: "#fff" },
      }}
      destroyOnClose
    >
      {employee && (
        <div
          style={{
            background: "#eaf3ff",
            padding: "8px 16px",
            fontSize: 13,
            fontWeight: 600,
            color: "#185FA5",
            borderBottom: "1px solid #d0e4f7",
          }}
        >
          {employee.employeeCode} – {employee.name}
        </div>
      )}

      {loadingList ? (
        <div style={{ textAlign: "center", padding: 40 }}>
          <Spin />
        </div>
      ) : (
        <div style={{ display: "flex", height: "100%", overflow: "hidden" }}>
          {/* Left date list */}
          <div
            style={{
              width: 120,
              borderRight: "1px solid #e8f0fb",
              overflowY: "auto",
              background: "#f8faff",
              flexShrink: 0,
            }}
          >
            {attendanceList.length === 0 && (
              <div style={{ padding: 12, fontSize: 11, color: "#aaa" }}>
                No records
              </div>
            )}
            {attendanceList.map((rec) => {
              const dk = dayjs(rec.attendanceDate).format("YYYY-MM-DD");
              const isSelected = dk === selectedDate;
              const norm = normalizeStatus(rec.status);
              return (
                <div
                  key={dk}
                  onClick={() => {
                    setSelectedDate(dk);
                    setShowAddPunch(false);
                    setPunchRows([{ type: "PunchIn", time: null }]);
                  }}
                  style={{
                    padding: "10px 12px",
                    cursor: "pointer",
                    background: isSelected ? "#e6f0ff" : "transparent",
                    borderLeft: isSelected
                      ? "3px solid #1677ff"
                      : "3px solid transparent",
                    transition: "all 0.15s",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: isSelected ? "#1677ff" : "#ccc",
                        border: `2px solid ${isSelected ? "#1677ff" : "#ccc"}`,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: isSelected ? 700 : 500,
                          color: isSelected ? "#1677ff" : "#333",
                        }}
                      >
                        {dayjs(rec.attendanceDate).format("DD MMM")}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: STATUS_COLOR_MAP[norm] ?? "#ccc",
                          fontWeight: 500,
                          marginTop: 1,
                        }}
                      >
                        {statusLabel(rec.status)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right detail */}
          <div style={{ flex: 1, overflowY: "auto", padding: "0 0 80px 0" }}>
            {selectedRecord && (
              <div
                style={{
                  padding: "14px 16px 10px",
                  borderBottom: "1px solid #f0f0f0",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: "#1677ff",
                        border: "2px solid #1677ff",
                        display: "inline-block",
                      }}
                    />
                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#1677ff",
                      }}
                    >
                      {dayjs(selectedRecord.attendanceDate).format(
                        "DD MMM YYYY",
                      )}
                    </span>
                    <Tag
                      style={{
                        color:
                          STATUS_COLOR_MAP[
                            normalizeStatus(selectedRecord.status)
                          ] ?? "#333",
                        borderColor:
                          STATUS_COLOR_MAP[
                            normalizeStatus(selectedRecord.status)
                          ] ?? "#ccc",
                        background: `${STATUS_COLOR_MAP[normalizeStatus(selectedRecord.status)] ?? "#ccc"}18`,
                        fontWeight: 600,
                        fontSize: 11,
                      }}
                    >
                      {statusLabel(selectedRecord.status)}
                    </Tag>
                  </div>
                  <Button
                    type="primary"
                    shape="circle"
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      setShowAddPunch((v) => !v);
                      if (!showAddPunch)
                        setPunchRows([{ type: "PunchIn", time: null }]);
                    }}
                    style={{ background: "#1677ff" }}
                  />
                </div>
                {selectedRecord.shiftId && (
                  <div
                    style={{
                      margin: "10px 0 0",
                      background: "#f0f7ff",
                      border: "1px solid #d0e4f7",
                      borderRadius: 6,
                      padding: "8px 12px",
                      fontSize: 12,
                      color: "#444",
                    }}
                  >
                    <ClockCircleOutlined
                      style={{ color: "#1677ff", marginRight: 6 }}
                    />
                    Shift {selectedRecord.shiftId} — standard shift hours apply.
                  </div>
                )}
              </div>
            )}

            {showAddPunch && selectedRecord && (
              <div
                style={{
                  background: "#fafcff",
                  border: "1px solid #d0e4f7",
                  borderRadius: 8,
                  margin: "12px 16px",
                  padding: "12px 14px",
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 13,
                    marginBottom: 10,
                    color: "#0f2a4a",
                  }}
                >
                  Add Punch
                </div>
                {punchRows.map((row, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <Select
                      value={row.type}
                      onChange={(v) => updatePunchRow(idx, "type", v)}
                      style={{ width: 130 }}
                      size="small"
                      options={[
                        {
                          label: (
                            <span>
                              <LoginOutlined style={{ color: "#52c41a" }} />{" "}
                              Punch In
                            </span>
                          ),
                          value: "PunchIn",
                        },
                        {
                          label: (
                            <span>
                              <LogoutOutlined style={{ color: "#f5222d" }} />{" "}
                              Punch Out
                            </span>
                          ),
                          value: "PunchOut",
                        },
                      ]}
                    />
                    <TimePicker
                      value={row.time}
                      onChange={(v) => updatePunchRow(idx, "time", v)}
                      format="h:mm A"
                      use12Hours
                      size="small"
                      style={{ flex: 1 }}
                      placeholder="Select time"
                    />
                    {punchRows.length > 1 && (
                      <Button
                        type="text"
                        danger
                        size="small"
                        icon={<CloseOutlined />}
                        onClick={() => removePunchRow(idx)}
                      />
                    )}
                  </div>
                ))}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 10,
                  }}
                >
                  <Button
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={addPunchRow}
                    type="dashed"
                  >
                    Add more
                  </Button>
                  <Space>
                    <Button
                      size="small"
                      onClick={() => {
                        setShowAddPunch(false);
                        setPunchRows([{ type: "PunchIn", time: null }]);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="small"
                      type="primary"
                      loading={savingPunch}
                      onClick={handleSavePunches}
                    >
                      Save
                    </Button>
                  </Space>
                </div>
              </div>
            )}

            {selectedRecord && (
              <div style={{ padding: "14px 16px 0" }}>
                <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
                  <div
                    style={{
                      flex: 1,
                      background: "#f6ffed",
                      border: "1px solid #b7eb8f",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                  >
                    <div
                      style={{ fontSize: 11, color: "#888", marginBottom: 2 }}
                    >
                      <LoginOutlined style={{ color: "#52c41a" }} /> 1st Punch
                    </div>
                    <div
                      style={{
                        fontSize: 18,
                        fontWeight: 700,
                        color: selectedRecord.firstPunchTime
                          ? "#237804"
                          : "#bbb",
                      }}
                    >
                      {fmt12(selectedRecord.firstPunchTime)}
                    </div>
                  </div>
                  <div
                    style={{
                      flex: 1,
                      background: "#fff1f0",
                      border: "1px solid #ffa39e",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                  >
                    <div
                      style={{ fontSize: 11, color: "#888", marginBottom: 2 }}
                    >
                      <LogoutOutlined style={{ color: "#f5222d" }} /> 2nd Punch
                    </div>
                    <div
                      style={{
                        fontSize: 18,
                        fontWeight: 700,
                        color: selectedRecord.lastPunchTime
                          ? "#a8071a"
                          : "#bbb",
                      }}
                    >
                      {selectedRecord.lastPunchTime &&
                      selectedRecord.lastPunchTime !==
                        selectedRecord.firstPunchTime
                        ? fmt12(selectedRecord.lastPunchTime)
                        : "--"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div style={{ padding: "0 16px" }}>
              <Collapse
                defaultActiveKey={["qa"]}
                ghost={false}
                style={{
                  background: "#fff",
                  border: "1px solid #f0f0f0",
                  borderRadius: 8,
                }}
                items={[
                  {
                    key: "qa",
                    label: (
                      <span style={{ fontWeight: 600, color: "#0f2a4a" }}>
                        Quick Actions
                      </span>
                    ),
                    children: (
                      <div
                        style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
                      >
                        {[
                          "Mark Full Day",
                          "Add Penalty",
                          "Mark Half Day",
                          "Mark Absent",
                          "Add Working Hours",
                          "Use Leave",
                          "Mark Week Off",
                        ].map((label) => (
                          <Button
                            key={label}
                            size="small"
                            style={{ fontSize: 12 }}
                          >
                            {label}
                          </Button>
                        ))}
                      </div>
                    ),
                  },
                ]}
              />
            </div>

            {selectedRecord && (
              <div style={{ padding: "12px 16px 0" }}>
                <Collapse
                  defaultActiveKey={["insight"]}
                  ghost={false}
                  style={{
                    background: "#fff",
                    border: "1px solid #f0f0f0",
                    borderRadius: 8,
                  }}
                  items={[
                    {
                      key: "insight",
                      label: (
                        <span style={{ fontWeight: 600, color: "#0f2a4a" }}>
                          Insight
                        </span>
                      ),
                      children: (
                        <div style={{ display: "flex", gap: 24 }}>
                          <div>
                            <div style={{ fontSize: 11, color: "#888" }}>
                              Total Working Time
                            </div>
                            <div
                              style={{
                                fontSize: 20,
                                fontWeight: 700,
                                color: "#0f2a4a",
                              }}
                            >
                              {formatHours(selectedRecord.totalWorkingHours) !==
                              "-"
                                ? formatHours(selectedRecord.totalWorkingHours)
                                : "00h 00m"}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: "#888" }}>
                              Total Break Time
                            </div>
                            <div
                              style={{
                                fontSize: 20,
                                fontWeight: 700,
                                color: "#888",
                              }}
                            >
                              {selectedRecord.totalBreakHours
                                ? formatHours(selectedRecord.totalBreakHours)
                                : "--"}
                            </div>
                          </div>
                          {selectedRecord.overtimeHours > 0 && (
                            <div>
                              <div style={{ fontSize: 11, color: "#888" }}>
                                Overtime
                              </div>
                              <div
                                style={{
                                  fontSize: 20,
                                  fontWeight: 700,
                                  color: "#52c41a",
                                }}
                              >
                                {formatHours(selectedRecord.overtimeHours)}
                              </div>
                            </div>
                          )}
                        </div>
                      ),
                    },
                  ]}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}

// ── View Payroll Modal – shows the process payroll for a finalized record ─────
function ViewPayrollModal({ open, onClose, record, industryId }) {
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [detailDrawer, setDetailDrawer] = useState({
    open: false,
    employee: null,
    type: "",
    title: "",
    data: [],
    loading: false,
  });
  const [attendanceLogDrawer, setAttendanceLogDrawer] = useState({
    open: false,
    employee: null,
    initialDate: null,
  });

  // ── Fetch finalize details when modal opens ─────────────────────────────
  useEffect(() => {
    if (!open || !record) return;
    fetchFinalizeDetails();
  }, [open, record]);

  const fetchFinalizeDetails = async () => {
    setLoading(true);
    try {
      // Using the provided API endpoint with fromDate/toDate derived from the record
      const res = await instance.get(
        `/FinalizeDetails/industry/${industryId}/daterange`,
        {
          params: {
            fromDate: formatDateParam(record.rawFrom),
            toDate: formatDateParam(record.rawTo),
          },
        },
      );
      const raw = res.data;
      const apiData = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];

      setEmployees(
        apiData.map((item) => ({
          key: item.employeeId ?? item.id,
          employeeCode: item.employeeCode ?? "-",
          name: item.employeeName ?? item.name ?? "-",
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
          overtime: item.overtime ?? 0,
          lateCount: item.lateCount ?? 0,
          lateDeduction: item.lateDeduction ?? 0,
          penalty: item.penalty ?? 0,
          otherDeduction: item.otherDeduction ?? 0,
        })),
      );
    } catch (err) {
      console.error("FinalizeDetails fetch error:", err);
      message.error("Failed to load payroll details");
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  // Convert "02 Jun 2026" → "06-02-2026" format expected by API
  const formatDateParam = (dateStr) => {
    if (!dateStr) return "";
    const d = dayjs(dateStr, ["DD MMM YYYY", "YYYY-MM-DD", "DD-MMM-YYYY"]);
    return d.isValid() ? d.format("MM-DD-YYYY") : dateStr;
  };

  const getTakeHome = (row) => Math.max(0, Number(row.grossEarnings ?? 0));

  // ── Open detail drawer for a stat cell ──────────────────────────────────
  const openDetailDrawer = (type, label, employee) => {
    setDetailDrawer({
      open: true,
      employee,
      type,
      title: label,
      data: [],
      loading: true,
    });
    // Re-use existing attendance fetch pattern
    fetchDrawerData(type, employee);
  };

  const fetchDrawerData = async (type, employee) => {
    try {
      const res = await instance.get(
        `/Attendance/industry/${industryId}/employee/${employee.key}`,
      );
      const raw = Array.isArray(res.data) ? res.data : [];
      const byDate = {};
      raw.forEach((r) => {
        const dk = dayjs(r.attendanceDate).format("YYYY-MM-DD");
        if (!byDate[dk] || r.id > byDate[dk].id) byDate[dk] = r;
      });

      // Filter by the record's date range
      const from = dayjs(record.rawFrom, ["DD MMM YYYY"]).startOf("day");
      const to = dayjs(record.rawTo, ["DD MMM YYYY"]).endOf("day");

      let filtered = Object.values(byDate)
        .filter((r) => {
          const d = dayjs(r.attendanceDate);
          return (
            (d.isAfter(from) || d.isSame(from, "day")) &&
            (d.isBefore(to) || d.isSame(to, "day"))
          );
        })
        .map((r) => ({
          date: dayjs(r.attendanceDate).format("YYYY-MM-DD"),
          formattedDate: dayjs(r.attendanceDate).format("DD-MM-YYYY"),
          workedHours: r.totalWorkingHours ?? null,
          overtimeHours: r.overtimeHours ?? 0,
          rawStatus: r.status,
          status: normalizeStatus(r.status),
          firstPunch: r.firstPunchTime,
          lastPunch: r.lastPunchTime,
          late: r.late ?? false,
          id: r.id,
        }));

      switch (type) {
        case "fullDay":
          filtered = filtered.filter((r) => r.status === "FD");
          break;
        case "halfDay":
          filtered = filtered.filter((r) => r.status === "HD");
          break;
        case "offDays":
          filtered = filtered.filter(
            (r) => r.status === "WO" || r.status === "H",
          );
          break;
        case "paidLeaves":
          filtered = filtered.filter((r) =>
            ["SL", "CL", "L"].includes(r.status),
          );
          break;
        case "paidDays":
          filtered = filtered.filter((r) =>
            ["FD", "HD", "SL", "CL", "L"].includes(r.status),
          );
          break;
        case "unpaidDays":
          filtered = filtered.filter((r) => r.status === "A");
          break;
        case "overtime":
          filtered = filtered.filter((r) => r.overtimeHours > 0);
          break;
        case "penalties":
          filtered = filtered.filter((r) => r.late === true);
          break;
        default:
          break;
      }

      filtered.sort((a, b) => (a.date > b.date ? 1 : -1));
      setDetailDrawer((prev) => ({ ...prev, data: filtered, loading: false }));
    } catch (err) {
      console.error("Drawer data fetch error:", err);
      setDetailDrawer((prev) => ({ ...prev, data: [], loading: false }));
    }
  };

  const getDrawerColumns = (type, employee) => {
    const dateCol = {
      title: "Date",
      dataIndex: "formattedDate",
      render: (val, rec) => (
        <span
          onClick={() =>
            setAttendanceLogDrawer({
              open: true,
              employee,
              initialDate: rec.date,
            })
          }
          style={{
            textDecoration: "underline",
            color: "#185FA5",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          {val}
        </span>
      ),
    };
    const hoursCol = {
      title: "Worked Hours",
      dataIndex: "workedHours",
      render: (v) => (v != null ? formatHours(v) : "-"),
    };
    const statusCol = {
      title: "Status",
      dataIndex: "rawStatus",
      render: (val) => {
        if (!val) return "-";
        const norm = normalizeStatus(val);
        const color = STATUS_COLOR_MAP[norm] ?? "#333";
        return (
          <Tag style={{ color, borderColor: color, background: `${color}15` }}>
            {val}
          </Tag>
        );
      },
    };

    switch (type) {
      case "fullDay":
        return [dateCol, hoursCol];
      case "halfDay":
        return [dateCol, { title: "Type", dataIndex: "rawStatus" }, hoursCol];
      case "offDays":
        return [dateCol, statusCol, hoursCol];
      case "paidLeaves":
        return [
          dateCol,
          { title: "Leave Type", dataIndex: "rawStatus" },
          statusCol,
        ];
      case "paidDays":
        return [dateCol, statusCol, hoursCol];
      case "unpaidDays":
        return [dateCol, statusCol, hoursCol];
      case "overtime":
        return [
          dateCol,
          hoursCol,
          {
            title: "Overtime Hours",
            dataIndex: "overtimeHours",
            render: (v) => (v ? formatHours(v) : "-"),
          },
        ];
      case "penalties":
        return [
          dateCol,
          hoursCol,
          {
            title: "Late",
            dataIndex: "late",
            render: (v) =>
              v ? (
                <Tag color="red">Late</Tag>
              ) : (
                <Tag color="green">On Time</Tag>
              ),
          },
        ];
      default:
        return [dateCol, hoursCol];
    }
  };

  // ── Summary row for the payroll table ────────────────────────────────────
  const summary = () => {
    if (!employees.length) return null;
    const total = employees.reduce(
      (acc, r) => {
        acc.grossWages += Number(r.grossWages || 0);
        acc.overtime += Number(r.overtime || 0);
        acc.lateDeduction += Number(r.lateDeduction || 0);
        acc.takeHome += getTakeHome(r);
        return acc;
      },
      { grossWages: 0, overtime: 0, lateDeduction: 0, takeHome: 0 },
    );

    return (
      <Table.Summary fixed>
        <Table.Summary.Row style={{ background: "#f0f7ff", fontWeight: 700 }}>
          <Table.Summary.Cell index={0} colSpan={4}>
            <Text strong>Total ({employees.length} employees)</Text>
          </Table.Summary.Cell>
          <Table.Summary.Cell index={4} colSpan={6} />
          <Table.Summary.Cell index={10} align="right">
            <Text strong>₹{total.grossWages.toLocaleString("en-IN")}</Text>
          </Table.Summary.Cell>
          <Table.Summary.Cell index={11} align="right">
            <Text strong style={{ color: "#389e0d" }}>
              ₹{total.overtime.toLocaleString("en-IN")}
            </Text>
          </Table.Summary.Cell>
          <Table.Summary.Cell index={12} align="center" />
          <Table.Summary.Cell index={13} align="right">
            <Text strong style={{ color: "#f5222d" }}>
              ₹{total.lateDeduction.toLocaleString("en-IN")}
            </Text>
          </Table.Summary.Cell>
          <Table.Summary.Cell index={14} align="right">
            <Text strong style={{ color: "#1677ff" }}>
              ₹{total.takeHome.toLocaleString("en-IN")}
            </Text>
          </Table.Summary.Cell>
        </Table.Summary.Row>
      </Table.Summary>
    );
  };

  // ── Table columns (mirrors ProcessPayroll) ────────────────────────────────
  const columns = [
    {
      title: "Emp Code",
      dataIndex: "employeeCode",
      fixed: "left",
      width: 110,
      ...getColumnFilterProps(employees, "employeeCode"),
    },
    {
      title: "Name",
      dataIndex: "name",
      fixed: "left",
      width: 150,
      ...getColumnFilterProps(employees, "name"),
    },
    {
      title: "Department",
      dataIndex: "department",
      width: 120,
      ellipsis: true,
    },
    {
      title: "Designation",
      dataIndex: "designation",
      width: 120,
      ellipsis: true,
    },
    {
      title: <TipTitle title="Full Day" tip="Days present for full shift" />,
      dataIndex: "fullDay",
      align: "center",
      width: 80,
      render: (v, r) => (
        <ClickableCell
          value={v}
          onClick={() => openDetailDrawer("fullDay", "Full Day", r)}
        />
      ),
    },
    {
      title: <TipTitle title="Half Day" tip="Days present for half shift" />,
      dataIndex: "halfDay",
      align: "center",
      width: 80,
      render: (v, r) => (
        <ClickableCell
          value={v}
          onClick={() => openDetailDrawer("halfDay", "Half Day", r)}
        />
      ),
    },
    {
      title: <TipTitle title="Off Days" tip="Week-offs and holidays" />,
      dataIndex: "offDays",
      align: "center",
      width: 80,
      render: (v, r) => (
        <ClickableCell
          value={v}
          onClick={() => openDetailDrawer("offDays", "Off Days", r)}
        />
      ),
    },
    {
      title: <TipTitle title="Paid Leaves" tip="Leaves with pay" />,
      dataIndex: "paidLeaves",
      align: "center",
      width: 90,
      render: (v, r) =>
        v > 0 ? (
          <ClickableCell
            value={<Tag>{v}</Tag>}
            onClick={() => openDetailDrawer("paidLeaves", "Paid Leaves", r)}
          />
        ) : (
          <span>0</span>
        ),
    },
    {
      title: <TipTitle title="Paid Days" tip="Full + Half + Paid Leaves" />,
      dataIndex: "paidDays",
      align: "center",
      width: 90,
      render: (v, r) => (
        <ClickableCell
          value={v}
          onClick={() => openDetailDrawer("paidDays", "Paid Days", r)}
        />
      ),
    },
    {
      title: <TipTitle title="Unpaid Days" tip="Absent days without pay" />,
      dataIndex: "unpaidDays",
      align: "center",
      width: 95,
      render: (v, r) =>
        v > 0 ? (
          <ClickableCell
            value={<Tag color="red">{v}</Tag>}
            onClick={() => openDetailDrawer("unpaidDays", "Unpaid Days", r)}
          />
        ) : (
          <span>0</span>
        ),
    },
    {
      title: "Gross Wages",
      dataIndex: "grossWages",
      align: "right",
      width: 110,
      render: (v) => <Text>₹{Number(v).toLocaleString("en-IN")}</Text>,
    },
    {
      title: "Overtime",
      dataIndex: "overtime",
      align: "right",
      width: 100,
      render: (v, r) => (
        <ClickableCell
          value={`₹${Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          color="#389e0d"
          onClick={() => openDetailDrawer("overtime", "Overtime", r)}
        />
      ),
    },
    {
      title: "Late Count",
      dataIndex: "lateCount",
      align: "center",
      width: 90,
      render: (v) => <Text>{v ?? 0}</Text>,
    },
    {
      title: "Late Deduction",
      dataIndex: "lateDeduction",
      align: "right",
      width: 120,
      render: (v, r) => (
        <ClickableCell
          value={`₹${Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          color="#f5222d"
          onClick={() => openDetailDrawer("penalties", "Penalties", r)}
        />
      ),
    },
    {
      title: "Take Home",
      key: "takeHome",
      align: "right",
      width: 120,
      fixed: "right",
      render: (_, r) => (
        <ClickableCell
          value={`₹${getTakeHome(r).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          color="#1677ff"
          onClick={() => openDetailDrawer("paidDays", "Paid Days", r)}
        />
      ),
    },
  ];

  return (
    <>
      <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        width="92vw"
        style={{ top: 70 }}
        styles={{
          body: { padding: "0", maxHeight: "88vh", overflowY: "auto" },
        }}
        title={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "4px 0",
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: "#0f2a4a" }}>
                Payroll Details
              </div>
              {record && (
                <div
                  style={{
                    fontSize: 12,
                    color: "#888",
                    fontWeight: 400,
                    marginTop: 2,
                  }}
                >
                  Period: {record.from} → {record.to} &nbsp;·&nbsp;
                  <Tag
                    color={
                      record.status === "Finalized"
                        ? "green"
                        : record.status === "Paid"
                          ? "blue"
                          : "orange"
                    }
                  >
                    {record.status}
                  </Tag>
                  &nbsp;·&nbsp; Group: {record.group}
                </div>
              )}
            </div>
          </div>
        }
        destroyOnClose
      >
        {/* Summary cards */}
        {record && (
          <div
            style={{
              background: "#f8faff",
              padding: "14px 20px",
              borderBottom: "1px solid #e8f0fb",
              display: "flex",
              gap: 24,
              flexWrap: "wrap",
            }}
          >
            {[
              {
                label: "Finalized Amount",
                value: record.finalizedAmount,
                color: "#1677ff",
              },
              {
                label: "Total Paid Amount",
                value: record.totalPaidAmount,
                color: "#52c41a",
              },
              {
                label: "Finalized On",
                value: record.finalizedOn,
                color: "#595959",
              },
              { label: "Paid On", value: record.paidOn, color: "#595959" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ minWidth: 160 }}>
                <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>
                  {label}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color }}>
                  {value || "-"}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Employee payroll table */}
        <div style={{ padding: "16px 20px" }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: "60px 0" }}>
              <Spin size="large" />
              <div style={{ marginTop: 12, color: "#888" }}>
                Loading payroll data…
              </div>
            </div>
          ) : (
            <Table
              columns={columns}
              dataSource={employees}
              rowKey="key"
              size="small"
              scroll={{ x: 1400 }}
              summary={summary}
              pagination={{
                pageSize: 20,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
                showTotal: (t) => `${t} employees`,
              }}
              locale={{
                emptyText: (
                  <div style={{ padding: 40, color: "#aaa" }}>
                    No employee records found for this period
                  </div>
                ),
              }}
            />
          )}
        </div>
      </Modal>

      {/* Detail Drawer (date breakdown) */}
      <Drawer
        open={detailDrawer.open}
        onClose={() => setDetailDrawer((p) => ({ ...p, open: false }))}
        width={480}
        title={
          <div>
            <div style={{ fontWeight: 600, fontSize: 15, color: "#185FA5" }}>
              {detailDrawer.employee?.name}
            </div>
            <div style={{ fontSize: 12, color: "#666", fontWeight: 400 }}>
              {detailDrawer.title}
            </div>
          </div>
        }
        styles={{ body: { padding: 0 } }}
        destroyOnClose
      >
        {detailDrawer.loading ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <Spin />
          </div>
        ) : (
          <Table
            columns={getDrawerColumns(detailDrawer.type, detailDrawer.employee)}
            dataSource={detailDrawer.data}
            rowKey={(r, i) => `${r.date}-${i}`}
            size="small"
            pagination={false}
            style={{ padding: "0 16px" }}
            locale={{
              emptyText: (
                <div style={{ padding: 32, color: "#aaa" }}>No records</div>
              ),
            }}
          />
        )}
      </Drawer>

      {/* Attendance Log Drawer */}
      <AttendanceLogDrawer
        open={attendanceLogDrawer.open}
        onClose={() => setAttendanceLogDrawer((p) => ({ ...p, open: false }))}
        employee={attendanceLogDrawer.employee}
        initialDate={attendanceLogDrawer.initialDate}
        industryId={industryId}
      />
    </>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
const FinalizedPayrollDetails = () => {
  const [previewVisible, setPreviewVisible] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const [formModal, setFormModal] = useState({ open: false });
  const [form] = Form.useForm();
  const [payrollGroups, setPayrollGroups] = useState([]);
  const [submitLoading, setSubmitLoading] = useState(false);

  // View payroll modal state
  const [viewPayrollModal, setViewPayrollModal] = useState({
    open: false,
    record: null,
  });

  const navigate = useNavigate();
  const industryId = Number(localStorage.getItem("industryId")) || 30;

  // ── Fetch payroll groups ──────────────────────────────────────────────────
  const fetchPayrollGroups = async () => {
    try {
      const res = await instance.get(`/PayrollGroup`, {
        params: { industryId },
      });
      const raw = res.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
      setPayrollGroups(
        list.map((g) => ({ label: g.groupName || g.name, value: g.id })),
      );
    } catch (err) {
      console.error("Failed to fetch payroll groups:", err);
    }
  };

  // ── Finalize submit ───────────────────────────────────────────────────────
  const handleFinalizeSubmit = async () => {
    try {
      setSubmitLoading(true);
      const values = await form.validateFields();
      const selectedMonth = values.month;
      const payload = {
        industryId,
        payrollGroupId: values.payrollGroupId,
        fromDate: selectedMonth.startOf("month").format("YYYY-MM-DD"),
        toDate: selectedMonth.endOf("month").format("YYYY-MM-DD"),
        applyLateDeduction: true,
      };
      await instance.post(`/ProcessPayroll/finalize`, payload);
      message.success("Payroll finalized successfully!");
      form.resetFields();
      setFormModal({ open: false });
      fetchFinalizedPayroll(1, pagination.pageSize, searchText);
    } catch (err) {
      if (err?.errorFields) return;
      console.error("Finalize error:", err);
      message.error("Failed to finalize payroll");
    } finally {
      setSubmitLoading(false);
    }
  };

  // ── Fetch finalized payroll list ──────────────────────────────────────────
  const fetchFinalizedPayroll = async (
    page = 1,
    pageSize = 10,
    search = "",
  ) => {
    try {
      setLoading(true);
      const res = await instance.get(`/ProcessPayroll/finalized`, {
        params: {
          industryId,
          pageNumber: page,
          pageSize,
          search: search || undefined,
        },
      });
      const raw = res.data;
      const apiData = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];

      // const fmt = (dt, opts) =>
      //   dt ? new Date(dt).toLocaleString("en-IN", opts) : "-";
      // const dateOpts = { day: "2-digit", month: "short", year: "numeric" };
      // const dtOpts = {
      //   ...dateOpts,
      //   hour: "2-digit",
      //   minute: "2-digit",
      //   second: "2-digit",
      //   hour12: true,
      // };

      const fmtDate = (dt) =>
        dt ? dayjs.utc(dt).tz(IST).format("DD MMM YYYY") : "-";
      const fmtDateTime = (dt) =>
        dt ? dayjs.utc(dt).tz(IST).format("DD MMM YYYY, hh:mm:ss A") : "-";

      setData(
        apiData.map((item) => ({
          key: item.id,
          rawFrom: item.fromDate ? fmtDate(item.fromDate) : "-",
          rawTo: item.toDate ? fmtDate(item.toDate) : "-",
          from: fmtDate(item.fromDate),
          to: fmtDate(item.toDate),
          rawFinalizedAmount: item.finalizedAmount ?? 0,
          finalizedAmount:
            item.finalizedAmount != null ? `₹ ${item.finalizedAmount}` : "-",
          finalizedOn: fmtDateTime(item.finalizedOn),
          paidAmount: item.paidAmount != null ? `₹ ${item.paidAmount}` : "-",
          totalPaidAmount:
            item.totalPaidAmount != null && item.totalPaidAmount !== 0
              ? `₹ ${item.totalPaidAmount}`
              : item.finalizedAmount != null
                ? `₹ ${item.finalizedAmount}`
                : "-",
          paidOn: item.paidOn
            ? fmtDateTime(item.paidOn)
            : item.finalizedOn
              ? fmtDateTime(item.finalizedOn)
              : "-",
          group: item.payrollGroup || "-",
          status: item.status || "-",
        })),
      );

      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: raw?.totalCount || apiData.length,
      }));
    } catch (error) {
      console.error("Error fetching payroll:", error);
      message.error("Failed to fetch payroll data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinalizedPayroll(1, pagination.pageSize, "");
    fetchPayrollGroups();
  }, []);

  useEffect(() => {
    const timer = setTimeout(
      () => fetchFinalizedPayroll(1, pagination.pageSize, searchText),
      400,
    );
    return () => clearTimeout(timer);
  }, [searchText]);

  const handlePageChange = (page, pageSize) =>
    fetchFinalizedPayroll(page, pageSize, searchText);

  // ── Table columns ─────────────────────────────────────────────────────────
  const columns = [
    {
      title: "From",
      dataIndex: "from",
      fixed: "left",
      sorter: (a, b) => new Date(a.from) - new Date(b.from),
      ...getColumnFilterProps(data, "from"),
    },
    {
      title: "To",
      dataIndex: "to",
      fixed: "left",
      sorter: (a, b) => new Date(a.to) - new Date(b.to),
      ...getColumnFilterProps(data, "to"),
    },
    {
      title: "Finalized Amount",
      dataIndex: "finalizedAmount",
      ...getColumnFilterProps(data, "finalizedAmount"),
    },
    { title: "Finalized On", dataIndex: "finalizedOn" },
    { title: "Total Paid Amount", dataIndex: "totalPaidAmount" },
    { title: "Paid On", dataIndex: "paidOn" },
    {
      title: "Payroll Group",
      dataIndex: "group",
      ...getColumnFilterProps(data, "group"),
    },
    {
      title: "Action",
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key: "viewPayroll",
            label: "View Payroll",
            icon: <EyeOutlined />,
            onClick: () => {
              // Parse the dates from the record
              const from = dayjs(record.rawFrom, ["DD MMM YYYY", "YYYY-MM-DD"]);
              const to = dayjs(record.rawTo, ["DD MMM YYYY", "YYYY-MM-DD"]);
              navigate("/app/payroll/process-payroll", {
                state: {
                  fromDate: from.isValid() ? from.format("YYYY-MM-DD") : null,
                  toDate: to.isValid() ? to.format("YYYY-MM-DD") : null,
                },
              });
            },
          },
        ];

        return (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Dropdown menu={{ items }}>
              <Button type="text" icon={<MoreOutlined />} />
            </Dropdown>

            <Tag
              color={
                record.status === "Finalized"
                  ? "green"
                  : record.status === "Pending"
                    ? "green" // ← was "orange"
                    : record.status === "Paid"
                      ? "blue"
                      : "default"
              }
            >
              ● {record.status === "Pending" ? "Paid" : record.status}
            </Tag>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <Main
        title="Finalized Payroll Details"
        columns={columns}
        dataSource={data}
        loading={loading}
        rowKey="key"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) =>
            fetchFinalizedPayroll(1, size, searchText),
        }}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        // addButtonTitle="Finalize Payroll"
        // onAddClick={() => { form.resetFields(); setFormModal({ open:true }); }}

        extraActions={
          <RefreshButton
            onRefresh={() =>
              fetchFinalizedPayroll(
                pagination.current,
                pagination.pageSize,
                searchText,
              )
            }
          />
        }
      />
      {/* ── View Details Modal (existing summary) ── */}
      <Modal
        title="Payroll Summary"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={null}
        width={800}
        styles={{
          body: {
            maxHeight: "70vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 8,
          },
        }}
      >
        {selectedPayroll && (
          <Descriptions
            bordered
            column={2}
            size="small"
            style={{ marginBottom: 16 }}
          >
            <Descriptions.Item label="From">
              {selectedPayroll.from}
            </Descriptions.Item>
            <Descriptions.Item label="To">
              {selectedPayroll.to}
            </Descriptions.Item>
            <Descriptions.Item label="Group">
              {selectedPayroll.group}
            </Descriptions.Item>
            <Descriptions.Item label="Finalized Amount">
              {selectedPayroll.finalizedAmount}
            </Descriptions.Item>
            <Descriptions.Item label="Finalized On">
              {selectedPayroll.finalizedOn}
            </Descriptions.Item>
            <Descriptions.Item label="Paid Amount">
              {selectedPayroll.paidAmount}
            </Descriptions.Item>
            <Descriptions.Item label="Total Paid Amount">
              {selectedPayroll.totalPaidAmount}
            </Descriptions.Item>
            <Descriptions.Item label="Paid On">
              {selectedPayroll.paidOn}
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              <Tag
                color={
                  selectedPayroll.status === "Finalized"
                    ? "green"
                    : selectedPayroll.status === "Pending"
                      ? "orange"
                      : selectedPayroll.status === "Paid"
                        ? "blue"
                        : "default"
                }
              >
                {selectedPayroll.status}
              </Tag>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
      {/* ── Finalize Payroll Modal ── */}
      <Modal
        title="Finalize Payroll"
        open={formModal.open}
        onCancel={() => {
          form.resetFields();
          setFormModal({ open: false });
        }}
        footer={null}
        width={500}
        styles={{
          body: {
            maxHeight: "70vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 8,
          },
        }}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="payrollGroupId"
                label="Payroll Group"
                rules={[
                  { required: true, message: "Please select a payroll group" },
                ]}
              >
                <Select
                  placeholder="Select payroll group"
                  options={payrollGroups}
                  allowClear
                  showSearch
                  filterOption={(input, option) =>
                    option.label.toLowerCase().includes(input.toLowerCase())
                  }
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="month"
                label="Month"
                rules={[{ required: true, message: "Please select a month" }]}
              >
                <DatePicker
                  picker="month"
                  style={{ width: "100%" }}
                  placeholder="Select month"
                  disabledDate={(current) =>
                    current && current > dayjs().endOf("month")
                  }
                />
              </Form.Item>
            </Col>
          </Row>
          <div style={{ textAlign: "right", marginTop: 8 }}>
            <Button
              onClick={() => {
                form.resetFields();
                setFormModal({ open: false });
              }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              className="custom-btn"
              style={{ marginLeft: 10 }}
              onClick={handleFinalizeSubmit}
              loading={submitLoading}
            >
              Submit
            </Button>
          </div>
        </Form>
      </Modal>
      {/* ── View Payroll Modal (full process payroll view) ── */}
      <ViewPayrollModal
        open={viewPayrollModal.open}
        onClose={() => setViewPayrollModal({ open: false, record: null })}
        record={viewPayrollModal.record}
        industryId={industryId}
      />
    </>
  );
};

export default FinalizedPayrollDetails;
