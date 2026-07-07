import React, { useState, useEffect, useRef } from "react";
import { Select, Switch, Input, Modal, Button, Radio, message, Row, Col, Spin } from "antd";
import { ClockCircleOutlined, CalendarOutlined, EditOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import instance from "../../Axios";

const { Option } = Select;

const BRAND = "#1a237e";

const SECTION = {
    padding: "28px 32px",
    borderBottom: "1px solid #e5e7eb",
};
const LABEL_TITLE = { fontWeight: 600, fontSize: 14, color: "#111827" };
const LABEL_SUB = { fontSize: 13, color: "#6b7280", marginTop: 3 };
const LEFT_W = 300;

/* ── converts minutes → "HH:MM" ── */
const minsToHHMM = (mins) => {
    if (mins == null || mins === "") return "00:00";
    const h = Math.floor(Number(mins) / 60);
    const m = Number(mins) % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/* ── converts "HH:MM" → minutes ── */
const HHMMToMins = (str) => {
    if (!str) return 0;
    const [h, m] = str.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
};

/* ── converts hours number → "HH:MM" ── */
const hoursToHHMM = (h) => {
    if (h == null) return "00:00";
    const hrs = Math.floor(Number(h));
    const mins = Math.round((Number(h) - hrs) * 60);
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

/* ────────────────────────────────────────────────────
   InlineField — shows value, click → edit in place
──────────────────────────────────────────────────── */
const InlineField = ({ label, value, onSave }) => {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const ref = useRef();

    useEffect(() => { setDraft(value); }, [value]);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [open]);

    const [hh, mm] = (draft || "00:00").split(":").map(Number);

    const setHH = (h) => setDraft(`${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`);
    const setMM = (m) => setDraft(`${String(hh).padStart(2, "0")}:${String(m).padStart(2, "0")}`);

    const confirm = () => { onSave(draft); setOpen(false); };

    const colStyle = { width: 48, height: 160, overflowY: "auto", borderRight: "1px solid #e5e7eb" };
    const itemStyle = (active) => ({
        padding: "6px 0", textAlign: "center", fontSize: 13, cursor: "pointer",
        background: active ? BRAND : "transparent",
        color: active ? "#fff" : "#111827",
        borderRadius: 4,
    });


    return (
        <div style={{ flex: 1, minWidth: 180, position: "relative" }} ref={ref}>
            {label && <div style={{ fontSize: 12, color: "#374151", marginBottom: 5, fontWeight: 500 }}>{label}</div>}

            {/* Display / trigger */}
            <div
                onClick={() => setOpen((p) => !p)}
                style={{
                    display: "flex", alignItems: "center", gap: 8,
                    height: 40, border: `1px solid ${open ? BRAND : "#d1d5db"}`, borderRadius: 8,
                    padding: "0 12px", background: "#fff", cursor: "pointer",
                    transition: "border-color .15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = BRAND)}
                onMouseLeave={(e) => { if (!open) e.currentTarget.style.borderColor = "#d1d5db"; }}
            >
                <ClockCircleOutlined style={{ color: "#9ca3af" }} />
                <span style={{ fontSize: 13, flex: 1 }}>{draft || "00:00"}</span>
                {open
                    ? <CloseOutlined style={{ color: "#9ca3af", fontSize: 11 }} onClick={(e) => { e.stopPropagation(); setOpen(false); }} />
                    : <EditOutlined style={{ color: "#c4c9d4", fontSize: 12 }} />
                }
            </div>

            {/* Dropdown picker */}
            {open && (
                <div style={{
                    position: "absolute", top: label ? 68 : 46, left: 0, zIndex: 1000,
                    background: "#fff", border: "1px solid #e5e7eb",
                    borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                    width: 120, overflow: "hidden",
                }}>
                    {/* Header */}
                    <div style={{
                        display: "grid", gridTemplateColumns: "1fr 1fr",
                        borderBottom: "1px solid #e5e7eb",
                        fontSize: 12, fontWeight: 600, color: "#6b7280",
                    }}>
                        <div style={{ textAlign: "center", padding: "5px 0", borderRight: "1px solid #e5e7eb" }}>HH</div>
                        <div style={{ textAlign: "center", padding: "5px 0" }}>MM</div>
                    </div>

                    {/* Columns */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", height: 160 }}>
                        {/* Hours */}
                        <div style={{
                            overflowY: "scroll", borderRight: "1px solid #e5e7eb",
                            scrollbarWidth: "none", msOverflowStyle: "none",
                        }}
                            ref={(el) => { if (el) el.scrollTop = hh * 28; }}
                        >
                            <style>{`.hh-col::-webkit-scrollbar{display:none}`}</style>
                            {Array.from({ length: 24 }, (_, i) => (
                                <div
                                    key={i}
                                    onClick={() => setHH(i)}
                                    style={{
                                        height: 28, display: "flex", alignItems: "center", justifyContent: "center",
                                        fontSize: 13, cursor: "pointer", borderRadius: 4, margin: "0 3px",
                                        background: i === hh ? BRAND : "transparent",
                                        color: i === hh ? "#fff" : "#111827",
                                        fontWeight: i === hh ? 600 : 400,
                                    }}
                                >
                                    {String(i).padStart(2, "0")}
                                </div>
                            ))}
                        </div>

                        {/* Minutes */}
                        <div style={{
                            overflowY: "scroll",
                            scrollbarWidth: "none", msOverflowStyle: "none",
                        }}
                            ref={(el) => { if (el) el.scrollTop = mm * 28; }}
                        >
                            {Array.from({ length: 60 }, (_, i) => (
                                <div
                                    key={i}
                                    onClick={() => setMM(i)}
                                    style={{
                                        height: 28, display: "flex", alignItems: "center", justifyContent: "center",
                                        fontSize: 13, cursor: "pointer", borderRadius: 4, margin: "0 3px",
                                        background: i === mm ? BRAND : "transparent",
                                        color: i === mm ? "#fff" : "#111827",
                                        fontWeight: i === mm ? 600 : 400,
                                    }}
                                >
                                    {String(i).padStart(2, "0")}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* OK button */}
                    <div style={{ padding: "6px 8px", borderTop: "1px solid #e5e7eb", textAlign: "right" }}>
                        <button
                            onClick={confirm}
                            style={{
                                background: BRAND, color: "#fff", border: "none",
                                borderRadius: 6, padding: "4px 16px", fontSize: 13,
                                cursor: "pointer", fontWeight: 600,
                            }}
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
};

/* ────────────────────────────────────────────────────
   InlineNumberField
──────────────────────────────────────────────────── */
const InlineNumberField = ({ label, value, onSave, prefix = "", suffix = "" }) => {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const inputRef = useRef();

    useEffect(() => { setDraft(value); }, [value]);
    useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

    const commit = () => { onSave(draft); setEditing(false); };
    const cancel = () => { setDraft(value); setEditing(false); };

    return (
        <div>
            {label && <div style={{ fontSize: 12, color: "#374151", marginBottom: 5, fontWeight: 500 }}>{label}</div>}
            {editing ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{
                        display: "flex", alignItems: "center", gap: 6,
                        height: 40, border: `1px solid ${BRAND}`, borderRadius: 8,
                        padding: "0 10px", background: "#fff",
                    }}>
                        {prefix && <span style={{ fontSize: 13, color: "#6b7280" }}>{prefix}</span>}
                        <input
                            ref={inputRef}
                            type="number"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") cancel(); }}
                            style={{ border: "none", outline: "none", fontSize: 13, width: 80, background: "transparent" }}
                        />
                        {suffix && <span style={{ fontSize: 13, color: "#6b7280" }}>{suffix}</span>}
                    </div>
                    <button onClick={commit} style={{ border: "none", background: "none", cursor: "pointer", color: "#16a34a", fontSize: 16 }}>
                        <CheckOutlined />
                    </button>
                    <button onClick={cancel} style={{ border: "none", background: "none", cursor: "pointer", color: "#e53935", fontSize: 16 }}>
                        <CloseOutlined />
                    </button>
                </div>
            ) : (
                <div
                    onClick={() => setEditing(true)}
                    style={{
                        display: "inline-flex", alignItems: "center", gap: 8,
                        height: 40, border: "1px solid #d1d5db", borderRadius: 8,
                        padding: "0 14px", background: "#fff", cursor: "pointer",
                        minWidth: 100, transition: "border-color .15s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = BRAND)}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#d1d5db")}
                >
                    <span style={{ fontSize: 13 }}>{prefix}{value}{suffix}</span>
                    <EditOutlined style={{ color: "#c4c9d4", fontSize: 12, marginLeft: 4 }} />
                </div>
            )}
        </div>
    );
};

/* ════════════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════════════ */
const PayrollManagement = () => {
    const industryId = Number(
    localStorage.getItem("industryId") || sessionStorage.getItem("industryId")
);

    /* ── Working Hour (from API) ── */
    const [settingsId, setSettingsId] = useState(null);
    const [fullDayHours, setFullDayHours] = useState("08:00");
    const [halfDayHours, setHalfDayHours] = useState("04:00");
    const [fullDayBufferMins, setFullDayBufferMins] = useState("00:15");
    const [halfDayBufferMins, setHalfDayBufferMins] = useState("01:00");
    const [fetchLoading, setFetchLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    /* ── Late Coming ── */
    const [lateId, setLateId] = useState(null);
    const [lateMinutes, setLateMinutes] = useState(0);
    const [latePenalty, setLatePenalty] = useState(0);
    const [lateFetching, setLateFetching] = useState(false);

    const fetchLateSettings = async () => {
        setLateFetching(true);
        try {
            const res = await instance.get(`/Late/industry/${industryId}`);
            const list = Array.isArray(res.data) ? res.data : [res.data];
            if (list.length > 0 && list[0]) {
                const d = list[0];
                setLateId(d.lateId);
                setLateMinutes(d.minutes);
                setLatePenalty(d.penalty);
                setLateComingPenalty(d.minutes > 0 || d.penalty > 0);
            } else {
                setLateId(null);
                setLateMinutes(0);
                setLatePenalty(0);
                setLateComingPenalty(false);
            }
        } catch (e) {
            console.warn("fetchLateSettings failed:", e?.message);
        } finally {
            setLateFetching(false);
        }
    };

    const fetchOvertimeSettings = async () => {
        setOtFetching(true);
        try {
            const res = await instance.get(`/OvertimeSettings/industry/${industryId}`);
            const list = Array.isArray(res.data) ? res.data : [res.data];
            if (list.length > 0 && list[0]) {
                const d = list[0];
                setOvertimeId(d.id);
                setOvertimeMinutes(d.overtimeMinutes);
                setPerMinuteAmount(d.perMinuteAmount);
                setOvertimeType(
                    d.overtimeMinutes > 0 || d.perMinuteAmount > 0
                        ? "Fixed Overtime"
                        : "No Overtime"
                );
            } else {
                setOvertimeId(null);
                setOvertimeMinutes(0);
                setPerMinuteAmount(0);
                setOvertimeType("No Overtime");
            }
        } catch (e) {
            console.warn("fetchOvertimeSettings failed:", e?.message);
        } finally {
            setOtFetching(false);
        }
    };

    const saveOvertimeSettings = async (patch = {}) => {
        try {
            const now = new Date().toISOString();
            const payload = {
                id: overtimeId ?? 0,
                industryId,
                overtimeMinutes,
                perMinuteAmount,
                createdDate: now,
                updatedDate: now,
                ...patch,
            };
            if (overtimeId) {
                await instance.post("/OvertimeSettings", { ...payload, id: overtimeId });
            } else {
                const res = await instance.post("/OvertimeSettings", payload);
                setOvertimeId(res.data?.id ?? null);
            }
            message.success("Overtime settings saved");
        } catch (e) {
            message.error(e?.response?.data?.message || "Failed to save overtime");
        }
    };

    const saveLateSettings = async (patch = {}) => {
        try {
            const payload = {
                lateId: lateId ?? 0,
                minutes: lateMinutes,
                penalty: latePenalty,
                industryId,
                createdAt: new Date().toISOString(),
                createdBy: 0,
                modifiedAt: new Date().toISOString(),
                modifiedBy: 0,
                ...patch,
            };
            if (lateId) {
                await instance.put("/Late", payload);
            } else {
                const res = await instance.post("/Late", payload);
                setLateId(res.data?.lateId || res.data?.id || null);
            }
            message.success("Late coming settings saved");
        } catch (e) {
            const errMsg = e?.response?.data?.message || e?.response?.data || "";
            if (typeof errMsg === "string" && errMsg.includes("already exists")) {
                try {
                    const res = await instance.get(`/Late/industry/${industryId}`);
                    const list = Array.isArray(res.data) ? res.data : [res.data];
                    if (list.length > 0 && list[0]) {
                        const existing = list[0];
                        setLateId(existing.lateId);
                        await instance.put("/Late", {
                            ...existing,
                            ...patch,
                            industryId,
                            modifiedAt: new Date().toISOString(),
                            modifiedBy: 0,
                        });
                        message.success("Late coming settings saved");
                        return;
                    }
                } catch (retryErr) {
                    console.warn("retry failed:", retryErr?.message);
                }
            }
            message.error("Failed to save");
        }
    };

    /* ── Compliance ── */
    const [complianceOn, setComplianceOn] = useState(true);
    const [complianceDate, setComplianceDate] = useState("01-03-2026");

    /* ── Overtime ── */
    const [overtimeId, setOvertimeId] = useState(null);
    const [overtimeType, setOvertimeType] = useState("No Overtime");
    const [overtimeMinutes, setOvertimeMinutes] = useState(0);
    const [perMinuteAmount, setPerMinuteAmount] = useState(0);
    const [otFetching, setOtFetching] = useState(false);


    /* ── Off Day ── */
    const [offDayType, setOffDayType] = useState("Monetary Compensation");
    const [offDayMultiplier, setOffDayMultiplier] = useState(1);

    /* ── Daily Wage ── */
    const [dailyWageType, setDailyWageType] = useState("Monthly Salary ÷ Calendar Days");

    /* ── Penalties ── */
    const [fullDayPenalty, setFullDayPenalty] = useState(false);
    const [halfDayPenalty, setHalfDayPenalty] = useState(false);
    const [lateComingPenalty, setLateComingPenalty] = useState(false);
    const [allowedDays, setAllowedDays] = useState(1);
    const [penaltyPeriod, setPenaltyPeriod] = useState("Fixed Penalty Per Day");
    const [perDayPenalty, setPerDayPenalty] = useState(25);

    /* ══ FETCH attendance settings ══ */
    useEffect(() => {
        fetchAttendanceSettings();
        fetchLateSettings();
        fetchOvertimeSettings(); 
    }, []);


    const fetchAttendanceSettings = async () => {
        setFetchLoading(true);
        try {
            const res = await instance.get(`/attendance-settings/industry/${industryId}`);
            const list = Array.isArray(res.data) ? res.data : [res.data];
            if (list.length > 0) {
                // ✅ prefer isActive=true, fallback to last item
                const d = list.find(x => x.isActive) ?? list[list.length - 1];
                setSettingsId(d.attendanceSettingsId);
                setFullDayHours(hoursToHHMM(d.fullDayHours));
                setHalfDayHours(hoursToHHMM(d.halfDayHours));
                setFullDayBufferMins(minsToHHMM(d.fullDayBufferMinutes));
                setHalfDayBufferMins(minsToHHMM(d.halfDayBufferMinutes));
            }
        } catch (e) {
            console.warn("fetchAttendanceSettings failed:", e?.message);
        } finally {
            setFetchLoading(false);
        }
    };

    /* ══ SAVE working hour inline field ══ */
    const saveAttendanceField = async (patch) => {
        setSaving(true);
        try {
            const now = new Date().toISOString();
            const payload = {
                attendanceSettingsId: settingsId ?? 0,
                industryId,
                workingHourType: "Fixed",
                fullDayHours: HHMMToMins(fullDayHours) / 60,
                halfDayHours: HHMMToMins(halfDayHours) / 60,
                fullDayBufferMinutes: HHMMToMins(fullDayBufferMins),
                halfDayBufferMinutes: HHMMToMins(halfDayBufferMins),
                isActive: true,
                createdDate: now,   // ✅ matches API schema
                updatedDate: now,   // ✅ matches API schema
                ...patch,
            };
            if (settingsId) {
                await instance.put(`/attendance-settings/${settingsId}`, payload);
            } else {
                const res = await instance.post("/attendance-settings", payload);
                setSettingsId(res.data?.attendanceSettingsId ?? res.data?.id ?? null);
            }
            message.success("Saved");
        } catch (e) {
            message.error(e?.response?.data?.message || "Failed to save");
        } finally {
            setSaving(false);
        }
    };

    const selStyle = { width: "100%", height: 40 };
    const Row2 = ({ children }) => (
        <div style={{ display: "flex", gap: 16, marginTop: 14, flexWrap: "wrap" }}>{children}</div>
    );

    return (
        <div style={{ fontFamily: "-apple-system,'Segoe UI',Roboto,sans-serif", fontSize: 13, color: "#111827", background: "#fff" }}>

            {/* ══ 1. Payroll with Compliance ══ */}
            {/* <div style={SECTION}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                    <div style={{ width: LEFT_W, flexShrink: 0 }}>
                        <div style={LABEL_TITLE}>Payroll with Compliance (Advance)</div>
                        <div style={LABEL_SUB}>This is the main profile that will be visible for everyone</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 300 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                            <Switch
                                checked={complianceOn}
                                onChange={setComplianceOn}
                                style={{ background: complianceOn ? BRAND : undefined }}
                            />
                            <span style={{ fontSize: 13, color: "#6b7280" }}>
                                (Basic payroll (Old) stays active unless advanced payroll is enabled)
                            </span>
                        </div>
                        <div style={{
                            display: "flex", alignItems: "center", gap: 8,
                            height: 40, border: "1px solid #d1d5db", borderRadius: 8,
                            padding: "0 12px", width: 200, background: "#fff",
                        }}>
                            <CalendarOutlined style={{ color: "#9ca3af" }} />
                            <span style={{ fontSize: 13 }}>{complianceDate}</span>
                        </div>
                    </div>
                </div>
            </div> */}

            {/* ══ 2. Working Hour Type ══ */}
            <div style={SECTION}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                    <div style={{ width: LEFT_W, flexShrink: 0 }}>
                        <div style={LABEL_TITLE}>Working Hour Type</div>
                        <div style={LABEL_SUB}>Choose how Employee working hours are calculated for payroll processing</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 300 }}>
                        {fetchLoading ? (
                            <Spin size="small" />
                        ) : (
                            <>
                                {/* Static "Shift Wise" display — no dropdown */}
                                <div style={{
                                    height: 40, border: "1px solid #d1d5db", borderRadius: 8,
                                    padding: "0 14px", display: "flex", alignItems: "center",
                                    fontSize: 13, color: "#111827", background: "#f9fafb",
                                    maxWidth: 500,
                                }}>
                                    Shift Wise
                                </div>

                                {/* Buffer fields — inline editable */}
                                <Row2>
                                    <InlineField
                                        label="Full Day Buffer Period"
                                        value={fullDayBufferMins}
                                        onSave={(val) => {
                                            setFullDayBufferMins(val);
                                            saveAttendanceField({ fullDayBufferMinutes: HHMMToMins(val) });
                                        }}
                                    />
                                    <InlineField
                                        label="Half Day Buffer Period"
                                        value={halfDayBufferMins}
                                        onSave={(val) => {
                                            setHalfDayBufferMins(val);
                                            saveAttendanceField({ halfDayBufferMinutes: HHMMToMins(val) });
                                        }}
                                    />
                                </Row2>

                                {/* Full Day / Half Day Hours — inline editable */}
                                <Row2>
                                    <InlineField
                                        label="Full Day Working Hours"
                                        value={fullDayHours}
                                        onSave={(val) => {
                                            setFullDayHours(val);
                                            saveAttendanceField({ fullDayHours: HHMMToMins(val) / 60 });
                                        }}
                                    />
                                    <InlineField
                                        label="Half Day Working Hours"
                                        value={halfDayHours}
                                        onSave={(val) => {
                                            setHalfDayHours(val);
                                            saveAttendanceField({ halfDayHours: HHMMToMins(val) / 60 });
                                        }}
                                    />
                                </Row2>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* ══ 3. Attendance Mode ══ */}
            {/* <div style={SECTION}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                    <div style={{ width: LEFT_W, flexShrink: 0 }}>
                        <div style={LABEL_TITLE}>Attendance Mode</div>
                        <div style={LABEL_SUB}>Configure how attendance punches are calculated</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 300 }}>
                        <Select defaultValue="Default Full Day" style={{ ...selStyle, maxWidth: 500 }}>
                            <Option value="Default Full Day">Default Full Day</Option>
                            <Option value="Punch Based">Punch Based</Option>
                            <Option value="Shift Based">Shift Based</Option>
                        </Select>
                    </div>
                </div>
            </div> */}

            {/* ══ 4. Off Day ══ */}
            {/* <div style={SECTION}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                    <div style={{ width: LEFT_W, flexShrink: 0 }}>
                        <div style={LABEL_TITLE}>Off Day</div>
                        <div style={LABEL_SUB}>Configure off day compensation settings</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 300 }}>
                        <Select value={offDayType} onChange={setOffDayType} style={{ ...selStyle, maxWidth: 500 }}>
                            <Option value="Monetary Compensation">Monetary Compensation</Option>
                            <Option value="Comp Off">Comp Off</Option>
                            <Option value="No Compensation">No Compensation</Option>
                        </Select>
                        {offDayType === "Monetary Compensation" && (
                            <div style={{ marginTop: 14 }}>
                                <div style={{ fontSize: 12, color: "#374151", marginBottom: 8 }}>
                                    Week off working is paid out as <strong>{offDayMultiplier} x</strong> times daily wage*
                                </div>
                                <InlineNumberField
                                    value={offDayMultiplier}
                                    onSave={setOffDayMultiplier}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div> */}

            {/* ══ 5. Daily Wage ══ */}
            {/* <div style={SECTION}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                    <div style={{ width: LEFT_W, flexShrink: 0 }}>
                        <div style={LABEL_TITLE}>Daily Wage</div>
                        <div style={LABEL_SUB}>Configure daily wage calculation settings</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 300 }}>
                        <Select value={dailyWageType} onChange={setDailyWageType} style={{ ...selStyle, maxWidth: 500 }}>
                            <Option value="Monthly Salary ÷ Calendar Days">Monthly Salary ÷ Calendar Days</Option>
                            <Option value="Monthly Salary ÷ Working Days">Monthly Salary ÷ Working Days</Option>
                            <Option value="Monthly Salary ÷ 26">Monthly Salary ÷ 26</Option>
                        </Select>
                    </div>
                </div>
            </div> */}

            {/* ══ 6. Overtime ══ */}
            {/* ══ 6. Overtime ══ */}
            <div style={SECTION}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                    <div style={{ width: LEFT_W, flexShrink: 0 }}>
                        <div style={LABEL_TITLE}>Overtime</div>
                        <div style={LABEL_SUB}>Configure overtime settings</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 300 }}>
                        {otFetching ? <Spin size="small" /> : (
                            <>
                                <Select
                                    value={overtimeType}
                                    onChange={(val) => {
                                        setOvertimeType(val);
                                        if (val === "No Overtime") {
                                            setOvertimeMinutes(0);
                                            setPerMinuteAmount(0);
                                            saveOvertimeSettings({ overtimeMinutes: 0, perMinuteAmount: 0 });
                                        } else if (val === "Fixed Overtime") {
                                            setOvertimeMinutes(1);
                                            setPerMinuteAmount(1);
                                            saveOvertimeSettings({ overtimeMinutes: 1, perMinuteAmount: 1 });
                                        }
                                    }}
                                    style={{ ...selStyle, maxWidth: 500 }}
                                >
                                    <Option value="No Overtime">No Overtime</Option>
                                    <Option value="Fixed Overtime">Fixed Overtime</Option>
                                    {/* <Option value="Shift Based Overtime">Shift Based Overtime</Option> */}
                                </Select>

                                {overtimeType !== "No Overtime" && (
                                    <Row2>
                                        {/* Overtime Minutes */}
                                        <div style={{ flex: 1, minWidth: 180 }}>
                                           
                                        </div>
                                        {/* Per Minute Amount */}
                                        <div style={{ flex: 1, minWidth: 180 }}>
                                           
                                        </div>
                                    </Row2>
                                )}

                                {overtimeType !== "No Overtime" && (
                                    <Row2>
                                        {/* Overtime Minutes — inline editable */}
                                        {/* <div style={{ flex: 1, minWidth: 180 }}>
                                            <div style={{ fontSize: 12, color: "#374151", marginBottom: 5, fontWeight: 500 }}>
                                                Overtime Minutes
                                            </div>
                                            <InlineNumberField
                                                value={overtimeMinutes}
                                                onSave={(val) => {
                                                    const v = Number(val);
                                                    setOvertimeMinutes(v);
                                                    saveOvertimeSettings({ overtimeMinutes: v });
                                                }}
                                                suffix=" min"
                                            />
                                        </div> */}

                                        {/* Per Minute Amount — inline editable */}
                                        <div style={{ flex: 1, minWidth: 180 }}>
                                            <div style={{ fontSize: 12, color: "#374151", marginBottom: 5, fontWeight: 500 }}>
                                                Per Minute Amount (₹)
                                            </div>
                                            <InlineNumberField
                                                value={perMinuteAmount}
                                                onSave={(val) => {
                                                    const v = Number(val);
                                                    setPerMinuteAmount(v);
                                                    saveOvertimeSettings({ perMinuteAmount: v });
                                                }}
                                                prefix="₹ "
                                            />
                                        </div>
                                    </Row2>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* ══ 7. Penalties ══ */}
            <div style={{ ...SECTION, borderBottom: "none" }}>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                    <div style={{ width: LEFT_W, flexShrink: 0 }}>
                        <div style={LABEL_TITLE}>Penalties</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 300, maxWidth: 520 }}>

                        {/* Full Day Penalty */}
                        {/* <PenaltyRow
                            label="Full Day Penalty"
                            checked={fullDayPenalty}
                            onChange={setFullDayPenalty}
                        />

                        Half Day Penalty
                        <PenaltyRow
                            label="Half Day Penalty"
                            checked={halfDayPenalty}
                            onChange={setHalfDayPenalty}
                        /> */}

                        {/* Late Coming Penalty */}
                        {/* Late Coming Penalty */}
                        <div style={{
                            border: "1px solid #e5e7eb", borderRadius: 8,
                            marginBottom: 8, background: "#fff", overflow: "hidden",
                        }}>
                            <div style={{
                                display: "flex", alignItems: "center", justifyContent: "space-between",
                                padding: "12px 16px",
                            }}>
                                <span style={{ fontSize: 13, fontWeight: 500 }}>Late Coming Penalty</span>
                                <Switch
                                    checked={lateComingPenalty}
                                    onChange={(val) => {
                                        setLateComingPenalty(val);

                                        if (val) {
                                            setLateMinutes(1);
                                            setLatePenalty(1);

                                            saveLateSettings({
                                                minutes: 1,
                                                penalty: 1,
                                            });
                                        } else {
                                            setLateMinutes(0);
                                            setLatePenalty(0);

                                            saveLateSettings({
                                                minutes: 0,
                                                penalty: 0,
                                            });
                                        }
                                    }}
                                    style={{ background: lateComingPenalty ? BRAND : undefined }}
                                />
                            </div>

                            {lateComingPenalty && (
                                <div style={{ padding: "0 16px 16px", borderTop: "1px solid #f0f0f0" }}>
                                    {lateFetching ? (
                                        <div style={{ padding: "12px 0" }}><Spin size="small" /></div>
                                    ) : (
                                        <>
                                        
                                            {/* <div style={{ marginTop: 12, marginBottom: 14 }}>
                                                <div style={{ fontSize: 12, color: "#374151", marginBottom: 6, fontWeight: 500 }}>
                                                    Allowed Minutes (Late threshold)
                                                </div>
                                                <InlineNumberField
                                                    value={lateMinutes}
                                                    onSave={(val) => {
                                                        const v = Number(val);
                                                        setLateMinutes(v);
                                                        saveLateSettings({ minutes: v });
                                                    }}
                                                    suffix=" min"
                                                />
                                            </div> */}

                                            <div style={{ marginBottom: 4 }}>
                                                <div style={{ fontSize: 12, color: "#374151", marginBottom: 6, fontWeight: 500 }}>
                                                    Per Day Penalty (₹)
                                                </div>
                                                <InlineNumberField
                                                    value={latePenalty}
                                                    onSave={(val) => {
                                                        const v = Number(val);
                                                        setLatePenalty(v);
                                                        saveLateSettings({ penalty: v });
                                                    }}
                                                    prefix="₹ "
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>

        </div>
    );
};

/* ── Simple penalty toggle row ── */
const PenaltyRow = ({ label, checked, onChange }) => (
    <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 16px", border: "1px solid #e5e7eb", borderRadius: 8,
        marginBottom: 8, background: "#fff",
    }}>
        <span style={{ fontSize: 13, fontWeight: 500 }}>{label}</span>
        <Switch
            checked={checked}
            onChange={onChange}
            style={{ background: checked ? BRAND : undefined }}
        />
    </div>
);

export default PayrollManagement;