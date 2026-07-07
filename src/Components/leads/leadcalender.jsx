import { useState, useEffect, useRef } from "react";
import dayjs from "dayjs";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import weekOfYear from "dayjs/plugin/weekOfYear";
import instance from "../../Axios"; // adjust path as needed

dayjs.extend(isSameOrBefore);
dayjs.extend(weekOfYear);

/* ─── Status colours ─────────────────────────────────────────────────────── */
const STATUS_COLORS = {
  "DNP":            { bg: "#fff3cd", text: "#856404", border: "#ffc107" },
  "Not Interested": { bg: "#fde8e8", text: "#b91c1c", border: "#f87171" },
  "Interested":     { bg: "#d1fae5", text: "#065f46", border: "#34d399" },
  "New":            { bg: "#dbeafe", text: "#1e40af", border: "#60a5fa" },
  "Follow Up":      { bg: "#ede9fe", text: "#5b21b6", border: "#a78bfa" },
  default:          { bg: "#f0fdf4", text: "#166534", border: "#86efac" },
};
const getStatusStyle = (s) => STATUS_COLORS[s] || STATUS_COLORS.default;

/* ─── Time helpers ───────────────────────────────────────────────────────── */
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const fmtHour = (h) => {
  if (h === 0)  return "";
  if (h < 12)   return `${h} AM`;
  if (h === 12) return "12 PM";
  return `${h - 12} PM`;
};

/* ─── Calendar grid helpers ──────────────────────────────────────────────── */
function getMiniCalDays(year, month) {
  const first  = dayjs(new Date(year, month, 1));
  const offset = (first.day() + 6) % 7;
  const cells  = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= first.daysInMonth(); d++) cells.push(d);
  return cells;
}

function getCalendarGrid(year, month) {
  const first    = dayjs(new Date(year, month, 1));
  const offset   = (first.day() + 6) % 7;
  const prevDays = first.subtract(1, "month").daysInMonth();
  const cells = [];
  for (let i = offset - 1; i >= 0; i--)
    cells.push({ day: prevDays - i, month: month - 1, year, outside: true });
  for (let d = 1; d <= first.daysInMonth(); d++)
    cells.push({ day: d, month, year, outside: false });
  const rem = 42 - cells.length;
  for (let d = 1; d <= rem; d++)
    cells.push({ day: d, month: month + 1, year, outside: true });
  return cells;
}

function getWeekDays(date) {
  const dow    = (date.day() + 6) % 7;
  const monday = date.subtract(dow, "day");
  return Array.from({ length: 7 }, (_, i) => monday.add(i, "day"));
}

/* ══════════════════════════════════════════════════════════════════════════ */
export default function LeadsCalendar() {
  const today = dayjs();

  const [viewDate, setViewDate]     = useState(today);
  const [miniDate, setMiniDate]     = useState(today);
  const [leads, setLeads]           = useState([]);       // FIX: flat array of lead objects
  const [loading, setLoading]       = useState(true);
  const [activeTab, setActiveTab]   = useState("Calendar");
  const [viewMode, setViewMode]     = useState("Month");
  const [tooltip, setTooltip]       = useState(null);
  const [actionMenu, setActionMenu] = useState(null);
  const tooltipRef = useRef(null);

  // Read from session once
  const industryId = Number(localStorage.getItem("industryId")) || 0;

  /* ── fetch leads ── */
  const fetchLeads = async () => {
    try {
      setLoading(true);
      const loginEmpId = Number(localStorage.getItem("employeeId"));
      const role       = localStorage.getItem("roleName");

      let response;
      if (role === "Admin") {
        response = await instance.get(`/LeadDynamic/all/${industryId}`, {
          params: { pageNumber: 1, pageSize: 200 },
        });
      } else {
        response = await instance.get(`/LeadDynamic/employee/${loginEmpId}`, {
          params: { pageNumber: 1, pageSize: 200 },
        });
      }

      const responseData = response.data;
      const leadArray    = Array.isArray(responseData)
        ? responseData
        : responseData.data || [];

      // FIX: transform to flat lead objects (was broken — { lead } destructure failed on flat items)
      const transformedLeads = leadArray.map((item) => {
        const leadData = item.lead || item.leadRead || item;
        return {
          leadId:               leadData.leadId,
          industryId:           leadData.industryId,
          assignedToEmployeeId: leadData.assignedToEmployeeId,
          employeeName:         leadData.employeeName,
          leadName:             leadData.leadName,
          companyName:          leadData.companyName,
          email:                leadData.email,
          phoneNumber:          leadData.phoneNumber,
          leadSourceId:         leadData.leadSourceId,
          leadSourceName:       leadData.leadSourceName,
          leadStatusId:         leadData.leadStatusId,
          leadStatusName:       leadData.leadStatusName,
          leadPriorityId:       leadData.leadPriorityId,
          leadPriorityName:     leadData.leadPriorityName,
          nextFollowupDate:     leadData.nextFollowupDate,
          notes:                leadData.notes,
          leadRequirement:      leadData.leadRequirement || "",
          isActive:             leadData.isActive ?? true,
          createdAt:            leadData.createdAt,
          createdDate:          leadData.createdDate,
          fields:               Array.isArray(item.fields) ? item.fields : [],
        };
      });

      setLeads(transformedLeads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, []);

  /* ── FIX: index leads by date directly (leads is now a flat array) ── */
  const leadsByDate = {};
  leads.forEach((lead) => {
    if (!lead.nextFollowupDate) return;
    const key = dayjs(lead.nextFollowupDate).format("YYYY-MM-DD");
    if (!leadsByDate[key]) leadsByDate[key] = [];
    leadsByDate[key].push(lead);
  });

  /* ── derived ── */
  const year      = viewDate.year();
  const month     = viewDate.month();
  const grid      = getCalendarGrid(year, month);
  const miniYear  = miniDate.year();
  const miniMonth = miniDate.month();
  const miniCells = getMiniCalDays(miniYear, miniMonth);
  const weekDays  = getWeekDays(viewDate);

  /* ── navigation ── */
  const goBack = () => {
    if (viewMode === "Month") { setViewDate(v => v.subtract(1, "month")); setMiniDate(m => m.subtract(1, "month")); }
    if (viewMode === "Week")  setViewDate(v => v.subtract(1, "week"));
    if (viewMode === "Day")   setViewDate(v => v.subtract(1, "day"));
  };
  const goNext = () => {
    if (viewMode === "Month") { setViewDate(v => v.add(1, "month")); setMiniDate(m => m.add(1, "month")); }
    if (viewMode === "Week")  setViewDate(v => v.add(1, "week"));
    if (viewMode === "Day")   setViewDate(v => v.add(1, "day"));
  };
  const goToday = () => { setViewDate(today); setMiniDate(today); };

  const toolbarLabel = () => {
    if (viewMode === "Month") return viewDate.format("MMMM YYYY");
    if (viewMode === "Week") {
      const wd = getWeekDays(viewDate);
      return `${wd[0].format("MMM D")} – ${wd[6].format("MMM D")}`;
    }
    return viewDate.format("MMMM D, YYYY");
  };

  const closeAll = () => { setTooltip(null); setActionMenu(null); };

  /* ── current-time top for time grid (56px per hour) ── */
  const nowMinutes = today.hour() * 60 + today.minute();
  const nowTop     = (nowMinutes / 60) * 56;

  /* ── + button handler ── */
  const handlePlusClick = (e, dateKey) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    setTooltip(null);
    setActionMenu(prev =>
      prev && prev.date === dateKey ? null : { x: r.left, y: r.bottom + 4, date: dateKey }
    );
  };

  /* ─────────────────────────────────────────── Lead chip (month grid) ── */
  const LeadChip = ({ lead }) => {
    const st = getStatusStyle(lead.leadStatusName);
    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          setActionMenu(null);
          setTooltip({ lead, x: r.left, y: r.bottom + 6 });
        }}
        style={{
          background: st.bg, color: st.text,
          borderLeft: `3px solid ${st.border}`,
          borderRadius: 3, padding: "2px 6px",
          fontSize: 11, fontWeight: 500, marginBottom: 2,
          cursor: "pointer", whiteSpace: "nowrap",
          overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%",
        }}
      >
        {lead.leadName}{lead.companyName ? ` · ${lead.companyName}` : ""}
      </div>
    );
  };

  /* ──────────────────────────────────────────────────── ACTION MENU ── */
  const ActionMenu = ({ x, y, date }) => (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        position: "fixed", left: x, top: y, zIndex: 9999,
        background: "#fff", border: "1px solid #e5e7eb",
        borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.14)",
        padding: "6px 0", minWidth: 185,
      }}
    >
      {[
        { emoji: "✅", label: "Create a Task" },
        { emoji: "📅", label: "Create an Event" },
        { emoji: "📞", label: "Log a Call" },
      ].map(({ emoji, label }) => (
        <button key={label}
          onClick={() => { alert(`${label}\nDate: ${date}`); setActionMenu(null); }}
          onMouseEnter={e => e.currentTarget.style.background = "#f3f4f6"}
          onMouseLeave={e => e.currentTarget.style.background = "none"}
          style={{
            display: "flex", alignItems: "center", gap: 10,
            width: "100%", padding: "9px 16px",
            background: "none", border: "none", cursor: "pointer",
            fontSize: 13, color: "#374151", textAlign: "left",
          }}
        >
          <span style={{ fontSize: 15 }}>{emoji}</span>
          {label}
        </button>
      ))}
    </div>
  );

  /* ──────────────────────────────────────────────────── TOOLTIP CARD ── */
  const TooltipCard = ({ lead, x, y }) => (
    <div ref={tooltipRef} onClick={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        top:  Math.min(y, window.innerHeight - 240),
        left: Math.min(x, window.innerWidth  - 255),
        zIndex: 9999,
        background: "#fff", border: "1px solid #e5e7eb",
        borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.14)",
        padding: "14px 16px", width: 245,
      }}
    >
      <button onClick={closeAll} style={{
        position: "absolute", top: 8, right: 10,
        background: "none", border: "none", cursor: "pointer", color: "#9ca3af", fontSize: 16,
      }}>×</button>
      <div style={{ fontWeight: 700, fontSize: 14, color: "#111827", marginBottom: 3 }}>{lead.leadName}</div>
      <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>{lead.companyName}</div>
      {[
        ["Email",    lead.email],
        ["Phone",    lead.phoneNumber],
        ["Source",   lead.leadSourceName || "—"],
        ["Status",   lead.leadStatusName || "—"],
        ["Followup", lead.nextFollowupDate ? dayjs(lead.nextFollowupDate).format("DD MMM YYYY, hh:mm A") : "—"],
        ["Notes",    lead.notes || "—"],
      ].map(([label, val]) => (
        <div key={label} style={{ display: "flex", gap: 6, marginBottom: 4, fontSize: 12 }}>
          <span style={{ color: "#9ca3af", minWidth: 55 }}>{label}:</span>
          <span style={{ color: "#374151", wordBreak: "break-all" }}>{val}</span>
        </div>
      ))}
    </div>
  );

  /* ────────────────────────────────────────────────── TIME GRID VIEW ── */
  const TimeGrid = ({ days }) => {
    const isWeek      = days.length > 1;
    const colTemplate = isWeek ? `68px repeat(7,1fr)` : `68px 1fr`;

    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Column headers */}
        <div style={{
          display: "grid", gridTemplateColumns: colTemplate,
          borderBottom: "2px solid #e5e7eb",
          background: "#fff", flexShrink: 0,
        }}>
          <div style={{ padding: "8px 0 8px 8px", fontSize: 11, color: "#9ca3af", lineHeight: 1.4 }}>
            GMT<br />+05:30
          </div>
          {days.map((d) => {
            const isToday = d.isSame(today, "day");
            return (
              <div key={d.toString()} onClick={() => { setViewDate(d); setViewMode("Day"); }}
                style={{
                  textAlign: "center", padding: "6px 0",
                  borderLeft: "1px solid #e5e7eb", cursor: isWeek ? "pointer" : "default",
                }}>
                <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, letterSpacing: .3 }}>
                  {d.format("ddd").toUpperCase()}
                </div>
                <div style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  width: 30, height: 30, borderRadius: "50%",
                  background: isToday ? "#1d6f42" : "transparent",
                  color: isToday ? "#fff" : "#111827",
                  fontWeight: isToday ? 700 : 500, fontSize: 16, marginTop: 2,
                }}>{d.date()}</div>
              </div>
            );
          })}
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: "auto", position: "relative" }}>
          <div style={{ display: "grid", gridTemplateColumns: colTemplate }}>

            {/* Hour labels */}
            <div>
              {HOURS.map(h => (
                <div key={h} style={{
                  height: 56, display: "flex", alignItems: "flex-start",
                  justifyContent: "flex-end", paddingRight: 8, paddingTop: 2,
                  fontSize: 11, color: "#9ca3af", boxSizing: "border-box",
                }}>{fmtHour(h)}</div>
              ))}
            </div>

            {/* Day columns */}
            {days.map((d, colIdx) => {
              const dateKey  = d.format("YYYY-MM-DD");
              const dayLeads = leadsByDate[dateKey] || [];   // FIX: now works — leadsByDate has flat leads
              const isToday  = d.isSame(today, "day");

              return (
                <div key={colIdx} onClick={closeAll}
                  style={{ position: "relative", borderLeft: "1px solid #e5e7eb" }}>

                  {/* Hour rows */}
                  {HOURS.map(h => (
                    <div key={h} style={{
                      height: 56,
                      borderTop: `1px solid ${h % 2 === 0 ? "#e5e7eb" : "#f3f4f6"}`,
                      background: isToday && h % 2 !== 0 ? "rgba(29,111,66,0.02)" : "transparent",
                    }} />
                  ))}

                  {/* Red "now" line */}
                  {isToday && (
                    <div style={{
                      position: "absolute", top: nowTop, left: 0, right: 0,
                      height: 2, background: "#ef4444", zIndex: 5, borderRadius: 1,
                      pointerEvents: "none",
                    }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: "50%",
                        background: "#ef4444", position: "absolute", left: -4, top: -3,
                      }} />
                    </div>
                  )}

                  {/* Lead events by time — FIX: lead is now the direct object, not lead.lead */}
                  {dayLeads.map((lead, li) => {
                    const hr  = dayjs(lead.nextFollowupDate).hour();
                    const min = dayjs(lead.nextFollowupDate).minute();
                    const top = hr * 56 + (min / 60) * 56;
                    const st  = getStatusStyle(lead.leadStatusName);
                    return (
                      <div key={li}
                        onClick={(e) => {
                          e.stopPropagation();
                          const r = e.currentTarget.getBoundingClientRect();
                          setActionMenu(null);
                          setTooltip({ lead, x: r.right + 6, y: r.top });
                        }}
                        style={{
                          position: "absolute", top: top + 2,
                          left: 4, right: 4, minHeight: 24,
                          background: st.bg, color: st.text,
                          borderLeft: `3px solid ${st.border}`,
                          borderRadius: 4, padding: "2px 6px",
                          fontSize: 11, fontWeight: 500, cursor: "pointer",
                          zIndex: 4, boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                        }}
                      >
                        {dayjs(lead.nextFollowupDate).format("h:mm A")} · {lead.leadName}
                      </div>
                    );
                  })}

                  {/* + button */}
                  <button
                    onClick={(e) => handlePlusClick(e, dateKey)}
                    onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                    onMouseLeave={e => { if (!isToday) e.currentTarget.style.opacity = "0"; }}
                    style={{
                      position: "absolute", top: 6, right: 6,
                      width: 22, height: 22, borderRadius: "50%",
                      border: "1.5px solid #1d6f42", color: "#1d6f42",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 15, cursor: "pointer", background: "#fff",
                      zIndex: 6, opacity: isToday ? "1" : "0", transition: "opacity .15s",
                    }}
                  >+</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  /* ─────────────────────────────────────────────────────── MONTH VIEW ── */
  const MonthView = () => (
    <div style={{ flex: 1, padding: "0 16px 16px", overflowY: "auto" }}>
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(7,1fr)",
        borderLeft: "1px solid #e5e7eb", borderTop: "1px solid #e5e7eb", marginTop: 8,
      }}>
        {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => (
          <div key={d} style={{
            padding: "8px 0", textAlign: "center", fontWeight: 600,
            fontSize: 12, color: "#6b7280", textTransform: "uppercase",
            letterSpacing: .5, borderRight: "1px solid #e5e7eb", background: "#fff",
          }}>{d}</div>
        ))}
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(7,1fr)",
        gridTemplateRows: "repeat(6,minmax(100px,1fr))",
        borderLeft: "1px solid #e5e7eb", background: "#e5e7eb", gap: "1px",
      }}>
        {grid.map((cell, idx) => {
          const isToday = !cell.outside &&
            cell.day === today.date() && cell.month === today.month() && cell.year === today.year();
          const dateKey  = dayjs(new Date(cell.year, cell.month, cell.day)).format("YYYY-MM-DD");
          const dayLeads = leadsByDate[dateKey] || [];   // FIX: now flat leads, no more .lead wrapper
          return (
            <div key={idx} onClick={closeAll}
              style={{ background: cell.outside ? "#f9fafb" : "#fff", padding: "6px 8px", minHeight: 100, position: "relative" }}>
              <div style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 26, height: 26, borderRadius: "50%",
                background: isToday ? "#1d6f42" : "transparent",
                color: isToday ? "#fff" : cell.outside ? "#9ca3af" : "#111827",
                fontWeight: isToday ? 700 : 400, fontSize: 13, marginBottom: 4,
              }}>{cell.day}</div>

              {/* FIX: lead is now direct object, LeadChip receives it correctly */}
              {dayLeads.slice(0, 3).map((lead, li) => <LeadChip key={li} lead={lead} />)}
              {dayLeads.length > 3 && (
                <div style={{ fontSize: 10, color: "#6b7280", marginTop: 1 }}>+{dayLeads.length - 3} more</div>
              )}

              <button
                onClick={(e) => handlePlusClick(e, dateKey)}
                onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                onMouseLeave={e => { if (!isToday) e.currentTarget.style.opacity = "0"; }}
                style={{
                  position: "absolute", bottom: 6, right: 6,
                  width: 20, height: 20, borderRadius: "50%",
                  border: "1.5px solid #1d6f42", color: "#1d6f42",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 14, cursor: "pointer", background: "#fff",
                  opacity: isToday ? "1" : "0", transition: "opacity .15s",
                }}>+</button>
            </div>
          );
        })}
      </div>
    </div>
  );

  /* ──────────────────────────────────────────────────── RIGHT SIDEBAR ── */
  const Sidebar = () => (
    <div style={{
      width: 260, background: "#fff", borderLeft: "1px solid #e5e7eb",
      display: "flex", flexDirection: "column",
      overflowY: "auto", padding: "16px 12px", gap: 20, flexShrink: 0,
    }}>
      {/* Mini calendar */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: "#111827" }}>
            {miniDate.format("MMMM YYYY")}
          </span>
          <div style={{ display: "flex", gap: 4 }}>
            {["‹","›"].map((ch, i) => (
              <button key={i} onClick={() => setMiniDate(m => i === 0 ? m.subtract(1,"month") : m.add(1,"month"))}
                style={{ background:"none", border:"none", cursor:"pointer", color:"#6b7280", fontSize:14, padding:"0 4px" }}>
                {ch}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", marginBottom: 4 }}>
          {["M","T","W","T","F","S","S"].map((d,i) => (
            <div key={i} style={{ textAlign:"center", fontSize:10, fontWeight:600, color:"#9ca3af" }}>{d}</div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: "2px 0" }}>
          {miniCells.map((d, i) => {
            const isTodayMini = d === today.date() && miniMonth === today.month() && miniYear === today.year();
            const hasLeads    = d ? !!leadsByDate[dayjs(new Date(miniYear, miniMonth, d)).format("YYYY-MM-DD")] : false;
            return (
              <div key={i}
                onClick={() => d && setViewDate(dayjs(new Date(miniYear, miniMonth, d)))}
                style={{
                  textAlign: "center", fontSize: 12, padding: "3px 0", borderRadius: "50%",
                  background: isTodayMini ? "#1d6f42" : "transparent",
                  color: isTodayMini ? "#fff" : d ? "#374151" : "transparent",
                  fontWeight: isTodayMini ? 700 : 400,
                  cursor: d ? "pointer" : "default", position: "relative",
                }}>
                {d || ""}
                {hasLeads && !isTodayMini && (
                  <span style={{
                    position: "absolute", bottom: 1, left: "50%", transform: "translateX(-50%)",
                    width: 4, height: 4, borderRadius: "50%", background: "#1d6f42", display: "block",
                  }} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <hr style={{ border:"none", borderTop:"1px solid #e5e7eb", margin:0 }} />

      {/* Upcoming follow-ups — FIX: leads is flat array, no { lead } destructure */}
      <div>
        <div style={{ fontWeight:700, fontSize:13, color:"#111827", marginBottom:10 }}>Upcoming Follow-ups</div>
        {loading && <div style={{ color:"#9ca3af", fontSize:12 }}>Loading…</div>}
        {!loading && leads.length === 0 && (
          <div style={{ color:"#9ca3af", fontSize:12 }}>No upcoming follow-ups.</div>
        )}
        {!loading && leads
          .filter((lead) => lead.nextFollowupDate)
          .sort((a, b) => dayjs(a.nextFollowupDate).diff(dayjs(b.nextFollowupDate)))
          .slice(0, 6)
          .map((lead) => {                          // FIX: was ({ lead }) — broken destructure
            const st = getStatusStyle(lead.leadStatusName);
            return (
              <div key={lead.leadId} style={{
                padding:"8px 10px", borderRadius:8, background:"#f9fafb",
                marginBottom:6, borderLeft:`3px solid ${st.border}`,
              }}>
                <div style={{ fontWeight:600, fontSize:12, color:"#111827" }}>{lead.leadName}</div>
                <div style={{ fontSize:11, color:"#6b7280" }}>{lead.companyName}</div>
                <div style={{ display:"flex", justifyContent:"space-between", marginTop:4, alignItems:"center" }}>
                  <span style={{ fontSize:10, fontWeight:600, color:st.text, background:st.bg, padding:"1px 6px", borderRadius:10 }}>
                    {lead.leadStatusName || "New"}
                  </span>
                  <span style={{ fontSize:10, color:"#9ca3af" }}>
                    {lead.nextFollowupDate ? dayjs(lead.nextFollowupDate).format("DD MMM") : ""}
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );

  /* ─────────────────────────────────────────────────────────── RENDER ── */
  return (
    <div onClick={closeAll} style={{
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      fontSize: 13, background: "#f4f5f7",
      height: "100vh", display: "flex", flexDirection: "column",
    }}>

      {/* TOP TABS */}
      <div style={{
        background: "#fff", borderBottom: "1px solid #e5e7eb",
        padding: "0 20px", display: "flex", alignItems: "center",
        height: 48, flexShrink: 0, boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
      }}>
        {["Calendar"].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            style={{
              background:"none", border:"none", cursor:"pointer",
              padding:"0 18px", height:48,
              fontWeight: activeTab === tab ? 600 : 400,
              color: activeTab === tab ? "#1d6f42" : "#374151",
              borderBottom: activeTab === tab ? "2px solid #1d6f42" : "2px solid transparent",
              fontSize:13, transition:"all .15s",
            }}>{tab}</button>
        ))}
      </div>

      {/* MAIN */}
      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>

        {/* CONTENT */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>

          {/* TOOLBAR */}
          <div style={{
            display:"flex", alignItems:"center", justifyContent:"space-between",
            padding:"10px 20px", background:"#fff", borderBottom:"1px solid #e5e7eb", flexShrink:0,
          }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <button onClick={goToday} style={{
                background:"#fff", border:"1.5px solid #d1d5db", borderRadius:20,
                padding:"4px 14px", cursor:"pointer", fontWeight:600, color:"#374151", fontSize:13,
              }}>Today</button>
              <button onClick={goBack} style={{ background:"none", border:"none", cursor:"pointer", fontSize:20, color:"#6b7280", padding:"0 2px", lineHeight:1 }}>‹</button>
              <button onClick={goNext} style={{ background:"none", border:"none", cursor:"pointer", fontSize:20, color:"#6b7280", padding:"0 2px", lineHeight:1 }}>›</button>
              <span style={{ fontWeight:600, fontSize:16, color:"#111827" }}>{toolbarLabel()}</span>
            </div>
            <div style={{ display:"flex", background:"#f3f4f6", borderRadius:8, border:"1px solid #e5e7eb" }}>
              {["Month","Week","Day"].map(m => (
                <button key={m} onClick={() => setViewMode(m)}
                  style={{
                    padding:"5px 16px", border:"none", cursor:"pointer",
                    background: viewMode === m ? "#fff" : "transparent",
                    fontWeight: viewMode === m ? 600 : 400,
                    color: viewMode === m ? "#111827" : "#6b7280",
                    boxShadow: viewMode === m ? "0 1px 4px rgba(0,0,0,0.10)" : "none",
                    fontSize:13, borderRadius:6, margin:2, transition:"all .15s",
                  }}>{m}</button>
              ))}
            </div>
          </div>

           <div style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "6px 20px", background: "#fff",
            borderBottom: "1px solid #e5e7eb", flexShrink: 0, flexWrap: "wrap",
          }}>
            <span style={{ fontSize: 11, color: "#9ca3af", fontWeight: 600, marginRight: 4 }}>
              Status:
            </span>
            {[
              { label: "New",            ...STATUS_COLORS["New"]            },
              { label: "Interested",     ...STATUS_COLORS["Interested"]     },
              { label: "Follow Up",      ...STATUS_COLORS["Follow Up"]      },
              { label: "DNP",            ...STATUS_COLORS["DNP"]            },
              { label: "Not Interested", ...STATUS_COLORS["Not Interested"] },
              { label: "Other",          ...STATUS_COLORS.default           },
            ].map(({ label, bg, text, border }) => (
              <span key={label} style={{
                display: "inline-flex", alignItems: "center", gap: 5,
                background: bg, color: text,
                borderLeft: `3px solid ${border}`,
                borderRadius: 4, padding: "2px 8px",
                fontSize: 11, fontWeight: 500,
              }}>
                {label}
              </span>
            ))}
          </div>

          {/* VIEW BODY */}
          <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>
            {viewMode === "Month" && <MonthView />}
            {viewMode === "Week"  && <TimeGrid days={weekDays} />}
            {viewMode === "Day"   && <TimeGrid days={[viewDate]} />}
          </div>
        </div>

        <Sidebar />
      </div>

      {/* TOOLTIP */}
      {tooltip    && <TooltipCard lead={tooltip.lead} x={tooltip.x} y={tooltip.y} />}
      {/* ACTION MENU */}
      {actionMenu && <ActionMenu  x={actionMenu.x}   y={actionMenu.y} date={actionMenu.date} />}
    </div>
  );
}