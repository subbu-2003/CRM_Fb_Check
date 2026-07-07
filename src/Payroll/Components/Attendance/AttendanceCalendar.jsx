import React, { useMemo, useState, useEffect, useRef } from "react";
import dayjs from "dayjs";
import {
  LeftOutlined,
  RightOutlined,
  ArrowLeftOutlined,
  ClockCircleOutlined,
  HistoryOutlined,
  CalendarOutlined,
  DownOutlined,
  FileAddOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Flex,
  Grid,
  Typography,
  Spin,
  Tabs,
  message,
  DatePicker,
  Modal,
  Input,
  Tooltip,
} from "antd";
import instance from "../../../Axios";
import { useNavigate } from "react-router-dom";

/* ─── Colour tokens ──────────────────────────────────────────────────── */
const C = {
  present: "#D1FAE5",
  presentText: "#065F46",
  presentBorder: "#34D399",
  absent: "#FFE4E6",
  absentText: "#9B1C1C",
  absentBorder: "#F87171",
  leave: "#EDE9FE",
  leaveText: "#4C1D95",
  leaveBorder: "#A78BFA",
  halfDay: "#FEF3C7",
  halfDayText: "#92400E",
  halfDayBorder: "#FBBF24",
  holiday: "#DBEAFE",
  holidayText: "#1E3A8A",
  holidayBorder: "#60A5FA",
  weekOff: "#F1F5F9",
  weekOffText: "#334155",
  weekOffBorder: "#94A3B8",
  future: "#F8FAFC",
  futureText: "#94A3B8",
  futureBorder: "#E2E8F0",
  today: "#c1d7ec",
  todayText: "#0C447C",
  todayBorder: "#0C447C",
  late: "#D97706",
};

const STATUS_CFG = {
  present:     { bg: C.present,  text: C.presentText,  border: C.presentBorder  },
  fullDay:     { bg: C.present,  text: C.presentText,  border: C.presentBorder  },
  absent:      { bg: C.absent,   text: C.absentText,   border: C.absentBorder   },
  halfDay:     { bg: C.halfDay,  text: C.halfDayText,  border: C.halfDayBorder  },
  holiday:     { bg: C.holiday,  text: C.holidayText,  border: C.holidayBorder  },
  weekOff:     { bg: C.weekOff,  text: C.weekOffText,  border: C.weekOffBorder  },
  leave:       { bg: C.leave,    text: C.leaveText,    border: C.leaveBorder    },
  sickLeave:   { bg: C.leave,    text: C.leaveText,    border: C.leaveBorder    },
  casualLeave: { bg: C.leave,    text: C.leaveText,    border: C.leaveBorder    },
  lop:         { bg: C.leave,    text: C.leaveText,    border: C.leaveBorder    },
  testLeave:   { bg: C.leave,    text: C.leaveText,    border: C.leaveBorder    },
};

const normaliseStatus = (raw = "") => {
  const s = raw.trim().toLowerCase();
  if (s === "p" || s === "present") return "present";
  if (s === "fd" || s === "full day" || s === "fullday") return "fullDay";
  if (s === "a" || s === "absent") return "absent";
  if (s === "hd" || s === "half day" || s === "halfday") return "halfDay";
  if (s === "wo" || s === "week off" || s === "weekoff") return "weekOff";
  if (s === "h" || s === "holiday" || s === "month" || s === "public holiday") return "holiday";
  if (s === "l" || s === "leave") return "leave";
  if (s === "lop" || s === "loss of pay" || s === "lossofpay") return "lop";
  if (s === "cl" || s === "cls" || s === "casual leave" || s === "casualleave") return "casualLeave";
  if (s === "sl" || s === "sick leave" || s === "sickleave") return "sickLeave";
  if (s === "tl" || s === "test leave" || s === "testleave") return "testLeave";
  return "fullDay";
};

/* ─── Helpers ────────────────────────────────────────────────────────── */
const fmtHours = (h) => {
  if (h == null || isNaN(h)) return "00h 00m";
  const totalMin = Math.round(Math.abs(h) * 60);
  const hh = Math.floor(totalMin / 60).toString().padStart(2, "0");
  const mm = (totalMin % 60).toString().padStart(2, "0");
  return `${hh}h ${mm}m`;
};

const safeDay = (v) => {
  if (!v) return null;
  const d = dayjs(v);
  return d.isValid() ? d : null;
};

const fmtTime = (v) => {
  const d = safeDay(v);
  return d ? d.format("hh:mm a") : null;
};

const decimalToTime = (val) => {
  if (val == null || isNaN(val)) return null;
  const abs = Math.abs(val);
  const hours = Math.floor(abs);
  const mins = Math.round((abs - hours) * 100);
  return dayjs().hour(hours % 24).minute(mins).second(0).format("hh:mm A");
};

const statusLabel = (raw = "") => {
  const s = raw.trim().toLowerCase();
  if (s === "present" || s === "p" || s === "fullday" || s === "fd") return "Present";
  if (s === "absent" || s === "a") return "Absent";
  if (s === "halfday" || s === "hd") return "Half Day";
  if (s === "weekoff" || s === "wo") return "Week Off";
  if (s === "holiday" || s === "h") return "Holiday";
  if (s === "leave" || s === "l") return "Leave";
  return raw || "—";
};

const asList = (data) => (Array.isArray(data) ? data : (data?.data ?? []));

const isRequestStatus = (item, statuses) =>
  statuses.includes(String(item.status ?? "").toLowerCase());

/* ─── Build punch-in/out times for a quick attendance request ────────── */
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

/* ─── Shared UI ──────────────────────────────────────────────────────── */
const { Title, Text } = Typography;
const { useBreakpoint } = Grid;
const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/* ─── Global styles injected once ───────────────────────────────────── */
const GLOBAL_STYLES = `
  @keyframes att-slideIn {
    from { opacity: 0; transform: translateX(16px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes att-bounceDown {
    0%,100% { transform: translateY(0); }
    50%      { transform: translateY(5px); }
  }
  @keyframes att-fadeIn {
    from { opacity: 0; transform: scale(0.85); }
    to   { opacity: 1; transform: scale(1); }
  }
  .att-icon-btn-fade {
    animation: att-fadeIn 0.25s ease;
  }
  .att-scroll::-webkit-scrollbar { width: 3px; }
  .att-scroll::-webkit-scrollbar-track { background: transparent; }
  .att-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
  .att-scroll { scrollbar-width: thin; scrollbar-color: #cbd5e1 transparent; }

  .att-cal-cell {
    transition: transform 0.12s ease, box-shadow 0.12s ease;
  }
  .att-cal-cell:hover {
    transform: scale(1.09) !important;
    box-shadow: 0 4px 16px rgba(0,0,0,0.13) !important;
    z-index: 1;
  }
  .att-cal-cell.att-future:hover {
    transform: none !important;
    box-shadow: none !important;
  }

  .att-leave-card {
    transition: transform 0.18s ease, box-shadow 0.18s ease;
    cursor: pointer;
  }
  .att-leave-card:hover {
    transform: translateY(-3px) scale(1.03);
    box-shadow: 0 8px 28px rgba(15,23,42,0.13);
  }

  .att-req-card {
    transition: box-shadow 0.15s ease;
  }
  .att-req-card:hover {
    box-shadow: 0 6px 24px rgba(15,23,42,0.1);
  }

  .att-withdraw-btn {
    border: 1.5px solid #d1d5db;
    border-radius: 999px;
    background: #fff;
    color: #374151;
    font-size: 12px;
    font-weight: 600;
    padding: 3px 14px;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s;
    outline: none;
    line-height: 20px;
    flex-shrink: 0;
  }
  .att-withdraw-btn:hover {
    border-color: #f87171;
    color: #dc2626;
  }

  .att-bounce-arrow {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0px;
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
  }
  .att-bounce-arrow.visible {
    opacity: 1;
  }
  .att-bounce-arrow .b1 {
    animation: att-bounceDown 1.2s ease-in-out infinite;
  }
  .att-bounce-arrow .b2 {
    animation: att-bounceDown 1.2s ease-in-out 0.18s infinite;
    margin-top: -5px;
  }

  .att-side-tabs .ant-tabs-nav { margin-bottom: 0 !important; }
  .att-side-tabs .ant-tabs-tab {
    font-size: 12.5px !important;
    font-weight: 500 !important;
    padding: 8px 2px !important;
    color: #64748b !important;
  }
  .att-side-tabs .ant-tabs-tab .ant-tabs-tab-btn {
    display: inline-flex !important;
    align-items: center !important;
    gap: 6px !important;
  }
  .att-side-tabs .ant-tabs-tab-icon { display: inline-flex !important; align-items: center !important; margin-right: 0 !important; }
  .att-side-tabs .ant-tabs-tab + .ant-tabs-tab { margin-left: 24px !important; }
  .att-side-tabs .ant-tabs-tab-active .ant-tabs-tab-btn { color: #185FA5 !important; font-weight: 700 !important; }
  .att-side-tabs .ant-tabs-ink-bar { background: #185FA5 !important; height: 2.5px !important; border-radius: 2px !important; }
  .att-side-tabs .ant-tabs-nav::before { border-color: #e8eaed !important; }

  .att-month-btn {
    width: 32px; height: 32px; border-radius: 50%;
    background: #EDF2FB; border: none; color: #185FA5;
    cursor: pointer; display: flex; align-items: center;
    justify-content: center; font-size: 15px; font-weight: 700;
    transition: background 0.15s, transform 0.1s;
    flex-shrink: 0;
  }
  .att-month-btn:hover { background: #d6e6f9; transform: scale(1.1); }
  .att-month-btn:disabled { opacity: 0.35; cursor: not-allowed; transform: none; background: #EDF2FB; }

  .att-month-picker.ant-picker,
  .att-date-picker.ant-picker {
    background: transparent;
    padding: 4px 8px;
    border-radius: 8px;
    transition: background 0.15s;
  }
  .att-month-picker.ant-picker:hover,
  .att-date-picker.ant-picker:hover {
    background: #F1F5F9;
  }
  .att-month-picker .ant-picker-input input {
    font-size: 15px; font-weight: 700; color: #0f172a;
    text-align: center; cursor: pointer;
  }
  .att-date-picker .ant-picker-input input {
    font-size: 15px; font-weight: 700; color: #0f172a;
    cursor: pointer;
  }

  .att-icon-btn {
    width: 30px; height: 30px; border-radius: 9px;
    background: #EDF2FB; border: none; color: #185FA5;
    cursor: pointer; display: flex; align-items: center;
    justify-content: center; font-size: 14px;
    transition: background 0.15s, transform 0.1s;
    flex-shrink: 0;
  }
  .att-icon-btn:hover { background: #d6e6f9; transform: scale(1.08); }

  .att-type-card {
    border: 1.5px solid #e2e8f0;
    border-radius: 12px;
    padding: 12px 10px;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s, transform 0.1s;
    background: #fff;
  }
  .att-type-card:hover { transform: translateY(-1px); border-color: #93C5FD; }
  .att-type-card.selected {
    border-color: #185FA5;
    background: #EAF3FF;
  }
`;

/* ─── ScrollHint ─────────────────────────────────────────────────────── */
const ScrollHint = ({ containerRef, deps }) => {
  const [show, setShow] = useState(false);
  const arrowRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const check = () => {
      const hasScroll = el.scrollHeight > el.clientHeight + 6;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 8;
      setShow(hasScroll && !atBottom);
    };
    const timer = setTimeout(check, 80);
    el.addEventListener("scroll", check, { passive: true });
    return () => { clearTimeout(timer); el.removeEventListener("scroll", check); };
  }, [containerRef, ...(deps ?? [])]);

  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "5px 0 8px", minHeight: 28 }}>
      <div ref={arrowRef} className={`att-bounce-arrow${show ? " visible" : ""}`}>
        <span className="b2" style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1 }}>&#8964;</span>
        <span style={{ fontSize: 10, color: "#b0bac7", marginTop: 1, letterSpacing: "0.03em" }}>scroll</span>
      </div>
    </div>
  );
};

/* ─── LegendPill ─────────────────────────────────────────────────────── */
const LegendPill = ({ bg, border, label, isDot = false }) => (
  <span
    style={{
      display: "inline-flex", alignItems: "center", fontWeight: 500,
      color: "#555e6b", background: "#f7f8fa", border: "1px solid #e4e7ec",
      borderRadius: 999, fontSize: 11, padding: "3px 9px", gap: 5, whiteSpace: "nowrap",
    }}
  >
    {isDot ? (
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.late, display: "inline-block", flexShrink: 0 }} />
    ) : (
      <span style={{ width: 10, height: 10, borderRadius: 3, background: bg, border: `1.5px solid ${border}`, display: "inline-block", flexShrink: 0 }} />
    )}
    {label}
  </span>
);

/* ─── PunchRow ───────────────────────────────────────────────────────── */
const PunchRow = ({ isPunchIn, time, tag, hideDivider }) => (
  <div
    style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "10px 0", borderBottom: hideDivider ? "none" : "0.5px solid #f1f5f9",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
      <span
        style={{
          width: 34, height: 34, borderRadius: 9,
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          background: isPunchIn ? "#D1FAE5" : "#FFE4E6",
          fontSize: 15, fontWeight: 700,
          color: isPunchIn ? "#065F46" : "#9B1C1C",
        }}
      >
        {isPunchIn ? "→" : "←"}
      </span>
      <div>
        <Text style={{ fontWeight: 700, color: "#0f172a", fontSize: 13, display: "block", lineHeight: 1.3 }}>
          {isPunchIn ? "Punch In" : "Punch Out"}
        </Text>
        {tag && <Text style={{ fontSize: 10, color: "#94a3b8", fontWeight: 500 }}>{tag}</Text>}
      </div>
    </div>
    <Text style={{ color: "#334155", fontSize: 13, fontWeight: 600 }}>{time ?? "—"}</Text>
  </div>
);

/* ─── BreakPill ──────────────────────────────────────────────────────── */
const BreakPill = ({ label }) => (
  <div style={{ display: "flex", justifyContent: "center", margin: "4px 0" }}>
    <span
      style={{
        background: "#FEF3C7", color: "#92400E", border: "1.5px solid #FBBF24",
        borderRadius: 999, fontSize: 11, padding: "3px 14px", fontWeight: 600,
        display: "inline-flex", alignItems: "center", gap: 5,
      }}
    >
      ⏱ {label}
    </span>
  </div>
);

/* ─── RequestAttendanceModal ─────────────────────────────────────────── */
const ATTENDANCE_TYPES = [
  { label: "Full Day",    value: "FullDay",    hint: "Full working day" },
  { label: "First Half",  value: "FirstHalf",  hint: "Morning session" },
  { label: "Second Half", value: "SecondHalf", hint: "Afternoon session" },
];

const RequestAttendanceModal = ({
  open,
  onClose,
  date,
  employeeId,
  industryId,
  attendanceSettings,
  onSubmitted,
}) => {
  const [actionType, setActionType] = useState("FullDay");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setActionType("FullDay");
      setReason("");
      setTouched(false);
    }
  }, [open]);

  const handleOk = async () => {
    if (!reason.trim()) {
      setTouched(true);
      return;
    }
    try {
      setSubmitting(true);
      const requestDate = date.format("YYYY-MM-DDT00:00:00");
      const now = dayjs().format("YYYY-MM-DDTHH:mm:ss");

      const fullDayHours = attendanceSettings?.fullDayHours ?? 8;
      const halfDayHours = attendanceSettings?.halfDayHours ?? 4;
      const requestedHours = actionType === "FullDay" ? fullDayHours : halfDayHours;

      const { requestedInTime, requestedOutTime } = buildPunchTimes(
        requestDate,
        actionType,
        attendanceSettings,
      );

      const payload = {
        id: 0,
        industryId,
        employeeId,
        requestDate,
        requestType: "Attendance",
        actionType,
        requestedInTime,
        requestedOutTime,
        requestedHours,
        oldStatus: "",
        leaveTypeId: 0,
        leaveFromDate: requestDate,
        leaveToDate: requestDate,
        leaveDayType: actionType,
        reason,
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
      onSubmitted?.();
      onClose();
    } catch (err) {
      console.error("Attendance request failed", err);
      message.error("Failed to submit attendance request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Request Attendance"
      open={open}
      onCancel={onClose}
      footer={null}
      width={640}
      destroyOnClose
      styles={{
        body: {
          maxHeight: "75vh",
          overflowY: "auto",
          overflowX: "hidden",
          paddingRight: 8,
        },
      }}
    >
      <div style={{ marginBottom: 6 }}>
        <Text style={{ fontSize: 13, color: "#94a3b8", fontWeight: 500 }}>
          {date ? date.format("dddd, D MMM YYYY") : ""}
        </Text>
      </div>

      <Text style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "block", margin: "18px 0 10px" }}>
        Attendance Type
      </Text>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        {ATTENDANCE_TYPES.map((t) => (
          <div
            key={t.value}
            className={`att-type-card${actionType === t.value ? " selected" : ""}`}
            onClick={() => setActionType(t.value)}
            style={{ padding: "18px 14px" }}
          >
            <Text style={{ fontSize: 14, fontWeight: 700, color: actionType === t.value ? "#185FA5" : "#334155", display: "block" }}>
              {t.label}
            </Text>
            <Text style={{ fontSize: 12, color: "#94a3b8", display: "block", marginTop: 4 }}>
              {t.hint}
            </Text>
          </div>
        ))}
      </div>

      <Text style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "block", margin: "20px 0 8px" }}>
        Reason <span style={{ color: "#ff4d4f" }}>*</span>
      </Text>
      <Input.TextArea
        rows={4}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Enter reason for this attendance request"
        status={touched && !reason.trim() ? "error" : ""}
        style={{ fontSize: 14 }}
      />
      {touched && !reason.trim() && (
        <Text style={{ fontSize: 12, color: "#ff4d4f", display: "block", marginTop: 4 }}>
          Reason is required
        </Text>
      )}

      <div style={{ textAlign: "right", marginTop: 24 }}>
        <Button
          onClick={onClose}
          style={{ width: 80, height: 36, fontWeight: "normal" }}
        >
          Cancel
        </Button>
        <Button
          type="primary"
          className="custom-btn"
          loading={submitting}
          onClick={handleOk}
          style={{ width: 80, height: 36, fontWeight: "normal", marginLeft: 10 }}
        >
          Submit
        </Button>
      </div>
    </Modal>
  );
};

/* ─── DayDetail ──────────────────────────────────────────────────────── */
const DayDetail = ({
  date,
  employeeId,
  industryId,
  onBack,
  onDateChange,
  shifts,
  attendanceSettings,
  onRequestSubmitted,
  minSelectableDate,
  maxSelectableDate,
}) => {
  const [data, setData] = useState(null);
  const [punchLogs, setPunchLogs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const activityRef = useRef(null);

  const dateStr = date.format("YYYY-MM-DD");

  useEffect(() => {
    let cancelled = false;
    const go = async () => {
      try {
        setLoading(true);
        setData(null);
        setPunchLogs(null);

        const [attRes, punchRes] = await Promise.allSettled([
          instance.get(`/Attendance/industry/${industryId}/employee/${employeeId}/date/${dateStr}`),
          instance.get(`/AttendancePunch/industry/${industryId}/employee/${employeeId}/date/${dateStr}`),
        ]);

        if (!cancelled) {
          if (attRes.status === "fulfilled") {
            const list = Array.isArray(attRes.value.data) ? attRes.value.data : [attRes.value.data];
            setData(list[0] ?? null);
          } else {
            setData(null);
          }
          if (punchRes.status === "fulfilled") {
            const logs = Array.isArray(punchRes.value.data) ? punchRes.value.data : [];
            setPunchLogs(logs.length ? logs : null);
          } else {
            setPunchLogs(null);
          }
        }
      } catch (err) {
        console.error("Day detail fetch failed", err);
        if (!cancelled) { setData(null); setPunchLogs(null); }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    go();
    return () => { cancelled = true; };
  }, [dateStr, employeeId, industryId]);

  const resolveShiftTiming = () => {
    const shiftRecord =
      shifts.find((s) => s.shift?.shiftId === data?.shiftId) ??
      shifts.find((s) => s.shiftId === data?.shiftId) ?? null;
    const timings = shiftRecord?.shift?.shiftTimings ?? shiftRecord?.shiftTimings ?? [];

    if (timings.length > 0) {
      const jsDay = date.day();
      const apiDay = jsDay === 0 ? 7 : jsDay;
      const daySlot = timings.find((t) => t.weekDayId === apiDay);
      if (daySlot) {
        if (daySlot.isWeekOff === 1) return "Week Off";
        const s = decimalToTime(daySlot.startTime);
        const e = decimalToTime(daySlot.endTime);
        if (s && e) return `${s} – ${e}`;
        if (s) return `From ${s}`;
      }
      const active = timings.find((t) => t.isWeekOff !== 1 && t.startTime != null);
      if (active) {
        const s = decimalToTime(active.startTime);
        const e = decimalToTime(active.endTime);
        if (s && e) return `${s} – ${e}`;
      }
    }
    return shiftRecord?.shift?.shiftName ?? shiftRecord?.shiftName ?? "—";
  };

  const buildTimeline = () => {
    if (punchLogs && punchLogs.length > 0) {
      const normalised = punchLogs
        .map((p) => {
          const rawTime = p.punchTime ?? p.time ?? p.attendanceTime ?? p.punchDateTime ?? null;
          const t = safeDay(rawTime);
          const typeRaw = String(p.punchType ?? p.type ?? p.attendanceType ?? "").toLowerCase();
          const isIn = typeRaw === "in" || typeRaw === "punchin" || typeRaw === "1" ||
            typeRaw === "checkin" || typeRaw === "entry" || typeRaw === "i";
          return { t, isIn };
        })
        .filter((p) => p.t !== null);

      normalised.sort((a, b) => a.t.valueOf() - b.t.valueOf());

      const rows = [];
      normalised.forEach((p, i) => {
        if (i > 0 && p.isIn && !normalised[i - 1].isIn) {
          const diffMin = p.t.diff(normalised[i - 1].t, "minute");
          if (diffMin > 0) rows.push({ kind: "break", label: `${diffMin} Min Break` });
        }
        const isFirst = i === 0;
        const isLast = i === normalised.length - 1;
        rows.push({
          kind: "punch", isPunchIn: p.isIn,
          time: p.t.format("hh:mm a"),
          tag: isFirst && p.isIn ? "First entry" : isLast && !p.isIn ? "Last exit" : null,
          hideDivider: isLast,
        });
      });
      return rows;
    }

    if (!data) return [];
    const rows = [];
    const firstIn = safeDay(data.firstPunchTime);
    const lastOut = safeDay(data.lastPunchTime);
    const rawBreak = data.totalBreakHours ?? 0;
    const breakMin = Math.round(
      Math.abs(rawBreak) > 24 ? Math.abs(rawBreak) : Math.abs(rawBreak) * 60
    );

    if (firstIn) rows.push({ kind: "punch", isPunchIn: true, time: firstIn.format("hh:mm a"), tag: "First entry", hideDivider: !lastOut && breakMin === 0 });
    if (breakMin > 0) rows.push({ kind: "break", label: `${breakMin} Min Break` });
    if (lastOut) rows.push({ kind: "punch", isPunchIn: false, time: lastOut.format("hh:mm a"), tag: "Last exit", hideDivider: true });

    return rows;
  };

  const timeline = buildTimeline();
  const shiftTiming = data ? resolveShiftTiming() : "—";

  const rawWork = data?.totalWorkingHours ?? 0;
  const workMin = Math.round(Math.abs(rawWork) > 200 ? Math.abs(rawWork) : Math.abs(rawWork) * 60);
  const wh = Math.floor(workMin / 60).toString().padStart(2, "0");
  const wm = (workMin % 60).toString().padStart(2, "0");

  return (
    <div style={{ width: "100%", animation: "att-slideIn 0.22s ease" }}>

      {/* Header */}
      <Flex align="center" gap={10} style={{ marginBottom: 16 }}>
        <button
          className="att-month-btn"
          onClick={onBack}
          aria-label="Back to calendar"
          style={{ background: "#EDF2FB", color: "#185FA5" }}
        >
          <ArrowLeftOutlined />
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500, display: "block", lineHeight: 1.4 }}>
            Attendance details
          </Text>
          <DatePicker
            className="att-date-picker"
            value={date}
            allowClear={false}
            bordered={false}
            inputReadOnly
            format="ddd, D MMM YYYY"
            suffixIcon={<DownOutlined style={{ fontSize: 9, color: "#94a3b8" }} />}
            disabledDate={(current) =>
              (minSelectableDate && current.isBefore(minSelectableDate, "day")) ||
              (maxSelectableDate && current.isAfter(maxSelectableDate, "day"))
            }
            onChange={(d) => { if (d) onDateChange(d.startOf("day")); }}
            style={{ marginLeft: -8 }}
          />
        </div>

        {date.isBefore(maxSelectableDate, "day") && (
          <Tooltip title="Request attendance for this date">
            <button
              className="att-icon-btn att-icon-btn-fade"
              onClick={() => setReqModalOpen(true)}
              aria-label="Request attendance for this date"
              style={{
                width: 40,
                height: 40,
                fontSize: 20,
              }}
            >
              <FileAddOutlined />
            </button>
          </Tooltip>
        )}
      </Flex>

      <Spin spinning={loading}>
        {/* Hero card */}
        <div
          style={{
            borderRadius: 16,
            background: "linear-gradient(135deg, #1d6fc4 0%, #0c447c 100%)",
            padding: "20px 20px 18px",
            position: "relative",
            overflow: "hidden",
            marginBottom: 12,
          }}
        >
          <div style={{ position: "absolute", right: -28, top: -28, width: 110, height: 110, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
          <div style={{ position: "absolute", right: 24, bottom: -32, width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />

          <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", display: "block" }}>
            Working Hours
          </Text>
          <div style={{ margin: "5px 0 2px" }}>
            <span style={{ fontSize: 44, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{wh}:{wm}</span>
          </div>
          <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 12 }}>Total hours worked</Text>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
            {[
              { label: "⏱ Break Time",    value: fmtHours(data?.totalBreakHours) },
              { label: "🕘 Shift Timing",  value: shiftTiming },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: "rgba(255,255,255,0.13)", borderRadius: 10, padding: "9px 12px" }}>
                <Text style={{ color: "rgba(255,255,255,0.62)", fontSize: 10, display: "block", marginBottom: 2 }}>{label}</Text>
                <Text style={{ color: "#fff", fontWeight: 700, fontSize: 13 }}>{value}</Text>
              </div>
            ))}
          </div>
        </div>

        {/* Activity */}
        <div style={{ background: "#fff", borderRadius: 14, border: "0.5px solid #e8eaed", padding: "13px 16px 6px" }}>
          <Flex align="center" gap={6} style={{ marginBottom: 6 }}>
            <span style={{ fontSize: 13, color: "#185FA5" }}>↗</span>
            <Text style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>Activity</Text>
          </Flex>

          {!loading && timeline.length === 0 && (
            <Text style={{ color: "#94a3b8", fontSize: 13, display: "block", padding: "8px 0" }}>
              No punch records found.
            </Text>
          )}

          <div
            ref={activityRef}
            className="att-scroll"
            style={{ maxHeight: timeline.length > 3 ? 140 : "none", overflowY: timeline.length > 3 ? "auto" : "visible", paddingRight: 4 }}
          >
            {timeline.map((row, i) =>
              row.kind === "break"
                ? <BreakPill key={`b-${i}`} label={row.label} />
                : <PunchRow key={`p-${i}`} isPunchIn={row.isPunchIn} time={row.time} tag={row.tag} hideDivider={row.hideDivider} />
            )}
          </div>
          {timeline.length > 3 && <ScrollHint containerRef={activityRef} deps={[timeline.length]} />}
        </div>
      </Spin>

      <RequestAttendanceModal
        open={reqModalOpen}
        onClose={() => setReqModalOpen(false)}
        date={date}
        employeeId={employeeId}
        industryId={industryId}
        attendanceSettings={attendanceSettings}
        onSubmitted={onRequestSubmitted}
      />
    </div>
  );
};

/* ─── Detect leave vs attendance request ─────────────────────────────── */
const isLeaveRequest = (item) => {
  const hasLeaveType = !!(item.leaveTypeName ?? item.leaveType ?? item.leaveTypeId);
  const hasPunchTimes = !!(item.originalInTime ?? item.requestedInTime);
  if (hasPunchTimes) return false;
  if (hasLeaveType) return true;
  return false;
};

/* ─── Shared request card sub-components ────────────────────────────── */
const TypeBadge = ({ isLeave }) => (
  <span
    style={{
      display: "inline-block", marginTop: 3,
      background: isLeave ? "#EDE9FE" : "#DBEAFE",
      color: isLeave ? "#4C1D95" : "#1E3A8A",
      border: `1px solid ${isLeave ? "#A78BFA" : "#60A5FA"}`,
      borderRadius: 999, fontSize: 10, fontWeight: 700, padding: "1px 8px",
    }}
  >
    {isLeave ? "Leave" : "Attendance"}
  </span>
);

const TimeGrid = ({ item }) => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
    {[
    ].map(({ label, bg, labelColor, valColor, vals }) => (
      <div key={label} style={{ background: bg, borderRadius: 8, padding: "7px 10px" }}>
        <Text style={{ fontSize: 10, color: labelColor, display: "block", marginBottom: 2 }}>{label}</Text>
        {vals.map((v, i) => (
          <Text key={i} style={{ fontSize: 11, fontWeight: 600, color: valColor, display: "block" }}>{v ?? "—"}</Text>
        ))}
      </div>
    ))}
  </div>
);

const LeaveInfo = ({ item, showRight = true }) => (
  <Flex justify="space-between" align="flex-start" style={{ marginTop: 4 }}>
    <div>
      <Text style={{ fontSize: 10, color: "#94a3b8", display: "block" }}>Leave Type</Text>
      <Text style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
        {item.leaveTypeName ?? item.leaveType ?? "—"}
      </Text>
    </div>
    {showRight && (item.numberOfDays ?? item.duration) && (
      <div style={{ textAlign: "right" }}>
        <Text style={{ fontSize: 10, color: "#94a3b8", display: "block" }}>Duration</Text>
        <Text style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
          {item.numberOfDays ?? item.duration} Day{(item.numberOfDays ?? item.duration) !== 1 ? "s" : ""}
        </Text>
      </div>
    )}
    {showRight && item.reason && !(item.numberOfDays ?? item.duration) && (
      <div style={{ textAlign: "right", maxWidth: "55%" }}>
        <Text style={{ fontSize: 10, color: "#94a3b8", display: "block" }}>Reason</Text>
        <Text style={{ fontSize: 12, color: "#334155", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {item.reason}
        </Text>
      </div>
    )}
  </Flex>
);

/* ─── PendingRegularizationTab ───────────────────────────────────────── */
const PendingRegularizationTab = ({ employeeId, data, loading, onWithdraw }) => {
  const listRef = useRef(null);

  const handleWithdraw = async (id) => {
    try {
      await instance.put(`/EmployeeRequest/status`, {
        ids: [Number(id)],
        status: "Withdraw",
        approvedBy: Number(employeeId),
      });
      message.success("Request withdrawn successfully");
      onWithdraw(id);
    } catch (err) {
      console.error("Withdraw failed", err);
      message.error("Failed to withdraw request");
    }
  };

  return (
    <Spin spinning={loading}>
      <div
        ref={listRef}
        className="att-scroll"
        style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 310, overflowY: "auto", paddingRight: 4 }}
      >
        {!loading && data.length === 0 && (
          <div style={{ textAlign: "center", padding: "28px 16px" }}>
            <Text style={{ color: "#94a3b8", fontSize: 13 }}>No pending regularizations</Text>
          </div>
        )}

        {data.map((item, idx) => {
          const isLeave = isLeaveRequest(item);
          return (
            <div key={idx} className="att-req-card" style={{ background: "#fff", borderRadius: 12, border: "0.5px solid #e8eaed", padding: "12px 14px" }}>
              <Flex align="center" justify="space-between" style={{ marginBottom: 6 }}>
                <div>
                  <Text style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", display: "block" }}>
                    {dayjs(item.requestDate).format("ddd, D MMM YYYY")}
                  </Text>
                  <TypeBadge isLeave={isLeave} />
                </div>
                <button className="att-withdraw-btn" onClick={() => handleWithdraw(item.id)}>
                  Withdraw
                </button>
              </Flex>
              {isLeave ? <LeaveInfo item={item} /> : <TimeGrid item={item} />}
            </div>
          );
        })}
      </div>
      <ScrollHint containerRef={listRef} deps={[data.length, loading]} />
    </Spin>
  );
};

/* ─── HistoryTab ─────────────────────────────────────────────────────── */
const HistoryTab = ({ data, loading }) => {
  const listRef = useRef(null);

  const statusColor = {
    approved: { bg: "#D1FAE5", text: "#065F46", border: "#34D399" },
    rejected:  { bg: "#FFE4E6", text: "#9B1C1C", border: "#F87171" },
    pending:   { bg: "#FEF3C7", text: "#92400E", border: "#FBBF24" },
  };

  return (
    <Spin spinning={loading}>
      <div
        ref={listRef}
        className="att-scroll"
        style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 360, overflowY: "auto", paddingRight: 2 }}
      >
        {!loading && data.length === 0 && (
          <div style={{ textAlign: "center", padding: "28px 16px" }}>
            <Text style={{ color: "#94a3b8", fontSize: 13 }}>No history records found</Text>
          </div>
        )}

        {data.map((item, idx) => {
          const statusKey = String(item.status ?? "pending").toLowerCase();
          const cfg = statusColor[statusKey] ?? statusColor.pending;
          const isLeave = isLeaveRequest(item);

          return (
            <div key={idx} className="att-req-card" style={{ background: "#fff", borderRadius: 12, border: "0.5px solid #e8eaed", padding: "12px 14px" }}>
              <Flex align="center" justify="space-between" style={{ marginBottom: 6 }}>
                <div>
                  <Text style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", display: "block" }}>
                    {dayjs(item.requestDate).format("ddd, D MMM YYYY")}
                  </Text>
                  <TypeBadge isLeave={isLeave} />
                </div>
                <span
                  style={{
                    background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}`,
                    borderRadius: 999, fontSize: 11, fontWeight: 700, padding: "2px 10px", flexShrink: 0,
                  }}
                >
                  {String(item.status ?? "—")}
                </span>
              </Flex>

              {isLeave ? (
                <Flex gap={16} wrap="wrap" style={{ marginTop: 4 }}>
                  <div>
                    <Text style={{ fontSize: 10, color: "#94a3b8", display: "block" }}>Leave Type</Text>
                    <Text style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>{item.leaveTypeName ?? item.leaveType ?? "—"}</Text>
                  </div>
                  {(item.numberOfDays ?? item.duration) && (
                    <div>
                      <Text style={{ fontSize: 10, color: "#94a3b8", display: "block" }}>Duration</Text>
                      <Text style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
                        {item.numberOfDays ?? item.duration} Day{(item.numberOfDays ?? item.duration) !== 1 ? "s" : ""}
                      </Text>
                    </div>
                  )}
                </Flex>
              ) : (
                <TimeGrid item={item} />
              )}

              {item.remarks && (
                <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 6, display: "block" }}>{item.remarks}</Text>
              )}
            </div>
          );
        })}
      </div>
      <ScrollHint containerRef={listRef} deps={[data.length, loading]} />
    </Spin>
  );
};

/* ─── LeaveBalanceTab ────────────────────────────────────────────────── */
const LeaveBalanceTab = ({ employeeId, industryId }) => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const go = async () => {
      try {
        setLoading(true);
        const [balanceRes, summaryRes] = await Promise.allSettled([
          instance.get(`/LeaveBalance/employee-grid/${industryId}/${employeeId}`),
          instance.get(`/EmployeeLeaveAssignment/summary/paged?industryId=${industryId}&pageNumber=1&pageSize=1000`),
        ]);

        const balanceLeaves =
          balanceRes.status === "fulfilled" ? balanceRes.value.data?.data?.leaves || [] : [];
        const summaryData =
          summaryRes.status === "fulfilled" ? summaryRes.value.data?.data || [] : [];

        const employeeSummary = summaryData.find((e) => e.employeeId === employeeId);
        const activeLeaveIds = new Set(
          (employeeSummary?.leaves || []).filter((l) => l.isActive === 1).map((l) => l.leaveTypeId)
        );

        const merged = balanceLeaves
          .filter((l) => activeLeaveIds.has(l.leaveTypeId))
          .map((l) => ({
            leaveTypeId: l.leaveTypeId,
            leaveName: l.leaveName,
            total: Number(l.assigned ?? l.total ?? 0),
            used: Number(l.used ?? l.usedLeaves ?? 0),
            balance: Number(l.balance ?? 0),
          }));

        if (!cancelled) setData(merged);
      } catch (err) {
        console.error("Leave balance fetch failed", err);
        if (!cancelled) setData([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    go();
    return () => { cancelled = true; };
  }, [employeeId, industryId]);

  const leaveColors = [
    { bg: "rgba(219,234,254,0.6)",  text: "#1E3A8A", border: "rgba(96,165,250,0.5)"  },
    { bg: "rgba(209,250,229,0.6)",  text: "#065F46", border: "rgba(52,211,153,0.5)"  },
    { bg: "rgba(237,233,254,0.6)",  text: "#4C1D95", border: "rgba(167,139,250,0.5)" },
    { bg: "rgba(254,243,199,0.6)",  text: "#92400E", border: "rgba(251,191,36,0.5)"  },
    { bg: "rgba(255,228,230,0.6)",  text: "#9B1C1C", border: "rgba(248,113,113,0.5)" },
    { bg: "rgba(240,253,244,0.6)",  text: "#14532D", border: "rgba(134,239,172,0.5)" },
  ];

  return (
    <Spin spinning={loading}>
      <div
        ref={gridRef}
        className="att-scroll"
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, maxHeight: 310, overflowY: "auto", paddingBottom: 4 }}
      >
        {!loading && data.length === 0 && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "28px 16px" }}>
            <Text style={{ color: "#94a3b8", fontSize: 13 }}>No leave balance data</Text>
          </div>
        )}

        {data.map((item, idx) => {
          const clr = leaveColors[idx % leaveColors.length];
          return (
            <div
              key={item.leaveTypeId}
              className="att-leave-card"
              onClick={() => navigate("/app/request/leave-request")}
              style={{
                background: clr.bg,
                border: `1.5px solid ${clr.border}`,
                borderRadius: 14, padding: "13px 14px 11px",
                display: "flex", flexDirection: "column", gap: 5,
                position: "relative", overflow: "hidden",
              }}
            >
              {/* Shine streak */}
              <div
                style={{
                  position: "absolute", top: 0, left: 0, right: 0, height: "40%",
                  background: "linear-gradient(180deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0) 100%)",
                  borderRadius: "14px 14px 0 0", pointerEvents: "none",
                }}
              />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 26, fontWeight: 800, color: clr.text, lineHeight: 1 }}>{item.balance}</span>
                <span style={{ fontSize: 20, fontWeight: 700, color: clr.text, opacity: 0.6, lineHeight: 1 }}>→</span>
              </div>
              <Text style={{ fontSize: 11, fontWeight: 600, color: clr.text, opacity: 0.85, lineHeight: 1.3, wordBreak: "break-word" }}>
                {item.leaveName}
              </Text>
            </div>
          );
        })}
      </div>
      <ScrollHint containerRef={gridRef} deps={[data.length, loading]} />
    </Spin>
  );
};

/* ─── SidePanel ──────────────────────────────────────────────────────── */
const SidePanel = ({ employeeId, industryId, refreshKey }) => {
  const [requests, setRequests] = useState([]);
  const [reqLoading, setReqLoading] = useState(true);

  const loadRequests = async () => {
    try {
      setReqLoading(true);
      const res = await instance.get(`/EmployeeRequest/industry/${industryId}/employee/${employeeId}`);
      setRequests(asList(res.data));
    } catch {
      setRequests([]);
    } finally {
      setReqLoading(false);
    }
  };

  useEffect(() => {
    if (!employeeId || !industryId) return;
    loadRequests();
  }, [employeeId, industryId, refreshKey]);

  const pending = requests.filter((x) => isRequestStatus(x, ["pending"]));
  const history = requests.filter((x) => isRequestStatus(x, ["approved", "rejected"]));
  const pendingCount = pending.length;

  const handleWithdraw = (id) => {
    setRequests((prev) => prev.filter((item) => item.id !== id));
  };

  const tabItems = [
    {
      key: "pending",
      icon: <ClockCircleOutlined style={{ fontSize: 13 }} />,
      label: (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <span>Pending</span>
          {pendingCount > 0 && (
            <span
              style={{
                background: "#EAF3FF", color: "#185FA5", border: "1px solid #185FA5",
                borderRadius: 999, fontSize: 10, fontWeight: 700, minWidth: 16, height: 16,
                display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 5px",
              }}
            >
              {pendingCount}
            </span>
          )}
        </span>
      ),
      children: (
        <div style={{ paddingTop: 12 }}>
          <PendingRegularizationTab
            employeeId={employeeId}
            data={pending}
            loading={reqLoading}
            onWithdraw={handleWithdraw}
          />
        </div>
      ),
    },
    {
      key: "history",
      icon: <HistoryOutlined style={{ fontSize: 13 }} />,
      label: "History",
      children: (
        <div style={{ paddingTop: 12 }}>
          <HistoryTab data={history} loading={reqLoading} />
        </div>
      ),
    },
    {
      key: "leave",
      icon: <CalendarOutlined style={{ fontSize: 13 }} />,
      label: "Leave Balance",
      children: (
        <div style={{ paddingTop: 12 }}>
          <LeaveBalanceTab employeeId={employeeId} industryId={industryId} />
        </div>
      ),
    },
  ];

  return (
    <Card
      bordered={false}
      style={{
        borderRadius: 20,
        background: "#ffffff",
        boxShadow: "0 2px 16px rgba(15,23,42,0.08), 0 1px 4px rgba(15,23,42,0.04)",
        border: "0.5px solid #e8eaed",
        flex: 1, minWidth: 0, height: "100%",
      }}
      bodyStyle={{ padding: "20px 20px 4px", height: "100%", boxSizing: "border-box" }}
    >
      <Text style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", display: "block", marginBottom: 14 }}>
        Regularization
      </Text>

      <Tabs
        className="att-side-tabs"
        defaultActiveKey="pending"
        size="small"
        items={tabItems}
      />
    </Card>
  );
};

/* ─── Main AttendanceCalendar ────────────────────────────────────────── */
const AttendanceCalendar = () => {
  const screens = useBreakpoint();
  const realToday = dayjs();
  const today = realToday.startOf("day");

  const [displayedMonth, setDisplayedMonth] = useState(realToday.startOf("month"));
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [joiningDate, setJoiningDate] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [attendanceSettings, setAttendanceSettings] = useState(null);
  const [sideRefreshKey, setSideRefreshKey] = useState(0);

  const attendanceCache = useRef({});

  const employeeId = Number(localStorage.getItem("employeeId"));
  const industryId = Number(localStorage.getItem("industryId"));

  const startOfMonth = displayedMonth.startOf("month");
  const daysInMonth = displayedMonth.daysInMonth();
  const monthLabel = displayedMonth.format("MMMM YYYY");
  const todayDate = realToday.date();
  const isCurrentMonth = displayedMonth.isSame(realToday, "month");

  const isWide = screens.xl;

  const FUTURE_VISIBLE = new Set([
    "holiday", "weekOff", "casualLeave", "leave", "sickLeave", "lop", "testLeave",
  ]);

  /* ── Parallel initial fetch: joining date + shifts + attendance settings ── */
  useEffect(() => {
    if (!employeeId || !industryId) return;
    const go = async () => {
      const [empRes, shiftsRes, settingsRes] = await Promise.allSettled([
        instance.get(`/Employee/industry/${industryId}`),
        instance.get(`/shifts/industry/${industryId}/shifts`, { params: { pageNumber: 1, pageSize: 100 } }),
        instance.get(`/attendance-settings/industry/${industryId}`),
      ]);

      if (empRes.status === "fulfilled") {
        const list = Array.isArray(empRes.value.data) ? empRes.value.data : (empRes.value.data?.data ?? []);
        const match = list.find((e) => (e.employeeId ?? e.employeeRead?.employeeId) === employeeId);
        const doj = match?.dateOfJoining ?? match?.employeeRead?.dateOfJoining;
        setJoiningDate(doj ? dayjs(doj).startOf("day") : null);
      }

      if (shiftsRes.status === "fulfilled") {
        const list = shiftsRes.value.data?.data ?? (Array.isArray(shiftsRes.value.data) ? shiftsRes.value.data : []);
        setShifts(list);
      }

      if (settingsRes.status === "fulfilled") {
        const activeSetting = (settingsRes.value.data || []).find((x) => x.isActive);
        setAttendanceSettings(activeSetting || null);
      }
    };
    go();
  }, [employeeId, industryId]);

  /* ── Build attendance map ── */
  const buildAttendanceMap = (rawData) => {
    const map = {};
    const data = Array.isArray(rawData) ? rawData : [rawData];
    data.forEach((emp) => {
      const empMap = {};
      emp.days.forEach((d) => {
        const day = dayjs(d.date).date();
        empMap[day] = { status: normaliseStatus(d.status), late: d.late > 0 };
      });
      map[String(emp.employeeId)] = empMap;
    });
    return map;
  };

  /* ── Fetch one month, cache it ── */
  const fetchMonthAttendance = async (month) => {
    const key = month.format("YYYY-MM");
    const fromDate = month.startOf("month").format("YYYY-MM-DD");
    const toDate = month.endOf("month").format("YYYY-MM-DD");

    const res = await instance.get("/BulkAttendance/employee", {
      params: { employeeId, industryId, fromDate, toDate },
    });
    const map = buildAttendanceMap(res.data);
    attendanceCache.current[key] = map;
    return map;
  };

  /* ── Load displayed month (cache-first) ── */
  const loadAttendance = async () => {
    const key = displayedMonth.format("YYYY-MM");
    if (attendanceCache.current[key]) {
      setAttendanceMap(attendanceCache.current[key]);
      return;
    }
    try {
      setLoading(true);
      const map = await fetchMonthAttendance(displayedMonth);
      setAttendanceMap(map);
    } catch (err) {
      console.error("Attendance fetch failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAttendance(); }, [displayedMonth]);

  /* ── Prefetch adjacent month on nav button hover ── */
  const prefetchMonth = (month) => {
    const key = month.format("YYYY-MM");
    if (attendanceCache.current[key]) return;
    fetchMonthAttendance(month).catch(() => {});
  };

  /* ── Calendar grid cells ── */
  const days = useMemo(() => {
    const arr = [];
    for (let i = 0; i < startOfMonth.day(); i++) arr.push(null);
    for (let i = 1; i <= daysInMonth; i++) arr.push(i);
    while (arr.length < 42) arr.push(null); // always 6 rows so grid height is constant
    return arr;
  }, [daysInMonth, startOfMonth]);

  const CELL_HEIGHT = screens.lg ? 56 : 38;
  const GAP = screens.lg ? 6 : 4;

  /* ── Navigate to a date, switching month if needed, and open detail view ── */
  const goToDate = (d) => {
    const nd = d.startOf("day");
    setDisplayedMonth(nd.startOf("month"));
    setSelectedDate(nd);
  };

  /* ── Calendar view JSX ── */
  const CalendarView = (
    <>
      {/* Legend */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, justifyContent: "center", marginBottom: 14 }}>
        <LegendPill bg={C.present}  border={C.presentBorder}  label="Present"  />
        <LegendPill bg={C.absent}   border={C.absentBorder}   label="Absent"   />
        <LegendPill bg={C.leave}    border={C.leaveBorder}    label="Leave"    />
        <LegendPill bg={C.halfDay}  border={C.halfDayBorder}  label="Half Day" />
        <LegendPill bg={C.weekOff}  border={C.weekOffBorder}  label="Week Off" />
        <LegendPill bg={C.holiday}  border={C.holidayBorder}  label="Holiday"  />
        <LegendPill isDot label="Late" />
      </div>

      {/* {displayedMonth.isAfter(today, "month") && (
        <div style={{ textAlign: "center", marginBottom: 10, animation: "att-fadeIn 0.2s ease" }}>
          <Text
            style={{
              fontSize: 11.5, color: "#94a3b8", background: "#F8FAFC",
              border: "1px dashed #e2e8f0", borderRadius: 999, padding: "4px 12px",
              display: "inline-block",
            }}
          >
            Viewing an upcoming month — dates aren't clickable yet
          </Text>
        </div>
      )} */}

      {/* Month nav */}
      <Flex align="center" justify="center" gap={4} style={{ marginBottom: 12 }}>
        <button
          className="att-month-btn"
          aria-label="Previous month"
          onMouseEnter={() => prefetchMonth(displayedMonth.subtract(1, "month"))}
          onClick={() => { setDisplayedMonth((c) => c.subtract(1, "month")); setSelectedDate(null); }}
        >
          <LeftOutlined />
        </button>

        <Text
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: "#0f172a",
            minWidth: 132,
            textAlign: "center",
            userSelect: "none",
          }}
        >
          {monthLabel}
        </Text>

        <button
          className="att-month-btn"
          aria-label="Next month"
          onMouseEnter={() => prefetchMonth(displayedMonth.add(1, "month"))}
          onClick={() => {
            setDisplayedMonth((c) => c.add(1, "month"));
            setSelectedDate(null);
          }}
        >
          <RightOutlined />
        </button>
      </Flex>

      {/* Grid */}
      <div style={{ background: "#f9fafb", padding: GAP, borderRadius: 14, border: "0.5px solid #e8eaed" }}>
        {/* Weekday headers */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: GAP, marginBottom: 4 }}>
          {weekDays.map((d) => (
            <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 600, color: "#9aa3b2", paddingBottom: 2 }}>
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <Spin spinning={loading}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: GAP }}>
            {days.map((day, index) => {
              if (!day) return <div key={`empty-${index}`} style={{ height: CELL_HEIGHT }} />;

              const cellDate = displayedMonth.date(day);
              const isFuture = cellDate.isAfter(today, "day");
              const isToday = isCurrentMonth && day === todayDate;
              const isBeforeJoining = joiningDate && !isFuture && cellDate.isBefore(joiningDate, "day");
              const entry = attendanceMap[String(employeeId)]?.[day] ?? null;

              const effectiveStatus = isBeforeJoining ? "absent" : (entry?.status ?? null);
              const isLate = !isFuture && !isBeforeJoining && Boolean(entry?.late);

              let bg, textColor, borderColor;
              if (isToday) {
                bg = C.today; textColor = C.todayText; borderColor = C.todayBorder;
              } else if (effectiveStatus && STATUS_CFG[effectiveStatus]) {
                if (!isFuture || FUTURE_VISIBLE.has(effectiveStatus)) {
                  const cfg = STATUS_CFG[effectiveStatus];
                  bg = cfg.bg; textColor = cfg.text; borderColor = cfg.border;
                } else {
                  bg = C.future; textColor = C.futureText; borderColor = C.futureBorder;
                }
              } else {
                bg = C.future; textColor = C.futureText; borderColor = C.futureBorder;
              }

              const isClickable = !isFuture;

              const cellNode = (
                <div
                  key={`${monthLabel}-${index}`}
                  className={`att-cal-cell${isFuture && !FUTURE_VISIBLE.has(effectiveStatus) ? " att-future" : ""}`}
                  onClick={() => { if (isClickable) setSelectedDate(cellDate); }}
                  style={{
                    width: "100%",
                    minHeight: CELL_HEIGHT,
                    borderRadius: 10,
                    background: bg,
                    border: `1.5px solid ${borderColor}`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: isToday ? "0 3px 10px rgba(24,95,165,0.28)" : "none",
                    cursor: isClickable ? "pointer" : "default",
                    opacity: isFuture && !FUTURE_VISIBLE.has(effectiveStatus) ? 0.4 : 1,
                    position: "relative",
                  }}
                >
                  <span
                    style={{
                      fontSize: screens.lg ? 14 : 12,
                      fontWeight: isToday ? 700 : 600,
                      color: textColor,
                      lineHeight: 1,
                      userSelect: "none",
                    }}
                  >
                    {day}
                  </span>
                  {isLate && (
                    <span
                      style={{ width: 4, height: 4, borderRadius: "50%", background: C.late, marginTop: 3, display: "block" }}
                    />
                  )}
                </div>
              );

              return isClickable ? (
                <Tooltip key={`${monthLabel}-${index}-tt`}>
                  {cellNode}
                </Tooltip>
              ) : cellNode;
            })}
          </div>
        </Spin>
      </div>
    </>
  );

  return (
    <>
      {/* Inject global styles once */}
      <style>{GLOBAL_STYLES}</style>

      <div style={{ padding: "6px 12px 16px", background: "transparent" }}>
        <div
          style={{
            display: "flex",
            flexDirection: isWide ? "row" : "column",
            gap: 16,
            alignItems: isWide ? "stretch" : "flex-start",
          }}
        >
          {/* ── Calendar Card ── */}
          <Card
            bordered={false}
            style={{
              borderRadius: 20,
              background: "#ffffff",
              boxShadow: "0 2px 16px rgba(15,23,42,0.08), 0 1px 4px rgba(15,23,42,0.04)",
              border: "0.5px solid #e8eaed",
              flex: isWide ? "0 0 660px" : "unset",
              width: isWide ? "auto" : "100%",
              minWidth: 0,
              height: screens.lg ? 560 : "auto",
            }}
            bodyStyle={{
              padding: screens.lg ? 24 : 16,
              height: screens.lg ? "100%" : "auto",
              overflow: "hidden",
              boxSizing: "border-box",
            }}
          >
            {selectedDate ? (
              <DayDetail
                date={selectedDate}
                employeeId={employeeId}
                industryId={industryId}
                shifts={shifts}
                attendanceSettings={attendanceSettings}
                onBack={() => setSelectedDate(null)}
                onDateChange={goToDate}
                onRequestSubmitted={() => setSideRefreshKey((k) => k + 1)}
                minSelectableDate={joiningDate}
                maxSelectableDate={today}
              />
            ) : (
              CalendarView
            )}
          </Card>

          {/* ── Side Panel Card ── */}
          <div
            style={{
              flex: isWide ? "1 1 320px" : "unset",
              minWidth: 0,
              width: isWide ? "auto" : "100%",
              alignSelf: "stretch",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <SidePanel employeeId={employeeId} industryId={industryId} refreshKey={sideRefreshKey} />
          </div>
        </div>
      </div>
    </>
  );
};

export default AttendanceCalendar;