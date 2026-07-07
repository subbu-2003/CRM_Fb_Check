import dayjs from "dayjs";
import { Tag } from "antd";
import instance from "../../Axios";

// ── Color helpers ─────────────────────────────────────────────
const priorityColor = (v) => {
  if (!v) return "default";
  const lv = v.toLowerCase();
  if (lv.includes("high"))   return "red";
  if (lv.includes("low"))    return "blue";
  if (lv.includes("medium")) return "orange";
  return "default";
};

const statusColor = (v) => {
  if (!v) return "default";
  const lv = v.toLowerCase();
  if (lv.includes("complete")) return "green";
  if (lv.includes("pending"))  return "orange";
  if (lv.includes("hold"))     return "red";
  if (lv.includes("progress")) return "blue";
  if (lv.includes("cancel"))   return "red";
  return "default";
};

// ── Safe date format (handles 0001-01-01 invalid dates) ───────
const safeDate = (v) => {
  if (!v) return "—";
  const d = dayjs(v);
  if (!d.isValid() || d.year() < 2000) return "—";
  return d.format("DD/MM/YYYY");
};

// ── Date Wise Columns ─────────────────────────────────────────
// API: flat array of project objects with date/month/year fields
export const projectColumns = [
  { title: "S.No", key: "sno",fixed:"left", width: 60, render: (_, __, i) => i + 1 },
  {
    title: "Date", key: "date",
    render: (_, row) =>
      row.date
        ? `${String(row.date).padStart(2, "0")}/${String(row.month).padStart(2, "0")}/${row.year}`
        : "—",
  },
  { title: "Project Name", dataIndex: "projectName", key: "projectName", render: (v) => v || "—" },
  { title: "Project Code", dataIndex: "projectCode", key: "projectCode", render: (v) => v || "—" },
  { title: "Client",       dataIndex: "clientName",  key: "clientName",  render: (v) => v || "—" },
  {
    title: "Status", dataIndex: "statusName", key: "statusName",
    render: (v) => v ? <Tag color={statusColor(v)}>{v}</Tag> : "—",
  },
  {
    title: "Team Size", dataIndex: "teamSize", key: "teamSize",
    render: (v) => v ?? "—",
  },
  {
    title: "Members", dataIndex: "members", key: "members",
    render: (members) => {
      if (!members || !members.length) return "—";
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {members.map((m, i) => (
            <Tag key={i} color="geekblue" style={{ fontSize: 11, margin: 0 }}>
              {m.employeeName}
            </Tag>
          ))}
        </div>
      );
    },
  },
  {
    title: "Start Date", dataIndex: "startDate", key: "startDate",
    render: (v) => safeDate(v),
  },
  {
    title: "End Date", dataIndex: "endDate", key: "endDate",
    render: (v) => safeDate(v),
  },
  {
    title: "Budget (₹)", dataIndex: "budget", key: "budget",
    render: (v) => v ? `₹${Number(v).toLocaleString("en-IN")}` : "—",
  },
];

// ── Month Wise Summary Columns ────────────────────────────────
// API: projectMetrics + budgetMetrics + statusDistribution + topProjects
export const projectMonthColumns = [
  { title: "S.No", key: "sno", width: 60, render: (_, __, i) => i + 1 },
  {
    title: "Month / Year", key: "period",
    render: (_, row) =>
      row.month && row.year
        ? `${row.monthName} ${row.year}`
        : "—",
  },
  {
    title: "Total Projects", dataIndex: "totalProjects", key: "totalProjects",
    render: (v) => <span style={{ fontWeight: 700, color: "#1d2b5f" }}>{v ?? 0}</span>,
  },
  {
    title: "Completed", dataIndex: "projectsCompleted", key: "projectsCompleted",
    render: (v) => <Tag color="green" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "In Progress", dataIndex: "ongoingProjects", key: "ongoingProjects",
    render: (v) => <Tag color="blue" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "Pending", dataIndex: "projectsPending", key: "projectsPending",
    render: (v) => <Tag color="orange" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "New Started", dataIndex: "newProjectsStarted", key: "newProjectsStarted",
    render: (v) => <Tag color="cyan" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "Total Budget (₹)", dataIndex: "totalBudget", key: "totalBudget",
    render: (v) => v
      ? <span style={{ fontWeight: 700, color: "#1e40af" }}>₹{Number(v).toLocaleString("en-IN")}</span>
      : "—",
  },
];

// ── Year Wise Summary Columns ─────────────────────────────────
// API: projectMetrics + budgetMetrics + timelineMetrics + resourceMetrics + topProjects
export const projectYearColumns = [
  { title: "S.No", key: "sno", width: 60, render: (_, __, i) => i + 1 },
  { title: "Year", dataIndex: "year", key: "year", render: (v) => v || "—" },
  {
    title: "Total Projects", dataIndex: "totalProjects", key: "totalProjects",
    render: (v) => <span style={{ fontWeight: 700, color: "#1d2b5f" }}>{v ?? 0}</span>,
  },
  {
    title: "Completed", dataIndex: "projectsCompleted", key: "projectsCompleted",
    render: (v) => <Tag color="green" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "In Progress", dataIndex: "projectsInProgress", key: "projectsInProgress",
    render: (v) => <Tag color="blue" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "Pending", dataIndex: "projectsPending", key: "projectsPending",
    render: (v) => <Tag color="orange" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "On Hold", dataIndex: "projectsOnHold", key: "projectsOnHold",
    render: (v) => <Tag color="red" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "Completion %", dataIndex: "completionRate", key: "completionRate",
    render: (v) => v != null
      ? <span style={{ fontWeight: 700, color: v >= 75 ? "#16a34a" : v >= 40 ? "#ea580c" : "#dc2626" }}>{v}%</span>
      : "—",
  },
  {
    title: "Total Budget (₹)", dataIndex: "totalBudget", key: "totalBudget",
    render: (v) => v
      ? <span style={{ fontWeight: 700, color: "#1e40af" }}>₹{Number(v).toLocaleString("en-IN")}</span>
      : "—",
  },
  {
    title: "Avg Team Size", dataIndex: "avgTeamSize", key: "avgTeamSize",
    render: (v) => v != null ? Number(v).toFixed(1) : "—",
  },
];

// ── Expanded Row: Month Wise ───────────────────────────────────
// Shows statusDistribution + topProjects from real API
export const ProjectExpandedRow = (record) => {
  const statusDist = record.statusDistribution || [];
  const topProjects = record.topProjects || [];

  // Year-wise extra metrics
  const timelineMetrics  = record.timelineMetrics  || null;
  const resourceMetrics  = record.resourceMetrics  || null;
  const topMonths        = record.topPerformingMonths || [];

  const hasMonthData = statusDist.length > 0 || topProjects.length > 0;
  const hasYearExtra = timelineMetrics || resourceMetrics || topMonths.length;

  if (!hasMonthData && !hasYearExtra) {
    return (
      <div style={{ padding: "16px 48px", color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>
        No project details found.
      </div>
    );
  }

  return (
    <div style={{ padding: "0 24px 16px 48px", display: "flex", flexDirection: "column", gap: 14 }}>

      {/* ── Status Distribution ── */}
      {/* {statusDist.length > 0 && (
        <div style={{
          border: "1px solid #e2e8f0", borderRadius: 10,
          overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}>
          <div style={{
            background: "#1d2b5f", padding: "9px 18px",
            display: "flex", gap: 32, alignItems: "center",
          }}>
            <span style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              📊 Status Distribution
            </span>
          </div>
          <div style={{ display: "flex", gap: 0, flexWrap: "wrap" }}>
            {statusDist.map((s, idx) => (
              <div key={idx} style={{
                flex: 1, minWidth: 120, padding: "12px 18px",
                borderRight: idx < statusDist.length - 1 ? "1px solid #f1f5f9" : "none",
                textAlign: "center",
              }}>
                <Tag color={statusColor(s.statusName)} style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                  {s.statusName}
                </Tag>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#1d2b5f" }}>{s.count}</div>
              </div>
            ))}
          </div>
        </div>
      )} */}

      {/* ── Year Wise Extra: Timeline + Resource + Top Months ── */}
      {hasYearExtra && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {timelineMetrics && (
            <div style={{
              flex: 1, minWidth: 200,
              border: "1px solid #e2e8f0", borderRadius: 10,
              overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}>
              <div style={{ background: "#1d2b5f", padding: "9px 18px" }}>
                <span style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  ⏱ Timeline
                </span>
              </div>
              <div style={{ padding: "10px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
                {[
                  ["Avg Duration",    `${timelineMetrics.avgProjectDurationDays ?? 0} days`],
                  ["Longest Project", `${timelineMetrics.longestProjectDays ?? 0} days`],
                  ["Shortest Project",`${timelineMetrics.shortestProjectDays ?? 0} days`],
                ].map(([label, val]) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "#6b7280" }}>{label}</span>
                    <span style={{ fontWeight: 700, color: "#1d2b5f" }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {resourceMetrics && (
            <div style={{
              flex: 1, minWidth: 200,
              border: "1px solid #e2e8f0", borderRadius: 10,
              overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}>
              <div style={{ background: "#1d2b5f", padding: "9px 18px" }}>
                <span style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  👥 Resources
                </span>
              </div>
              <div style={{ padding: "10px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
                {[
                  ["Employees Involved", resourceMetrics.totalEmployeesInvolved ?? 0],
                  ["Members Assigned",   resourceMetrics.totalProjectMembersAssigned ?? 0],
                  ["Avg Team Size",      Number(resourceMetrics.avgTeamSize ?? 0).toFixed(2)],
                ].map(([label, val]) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "#6b7280" }}>{label}</span>
                    <span style={{ fontWeight: 700, color: "#1d2b5f" }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {topMonths.length > 0 && (
            <div style={{
              flex: 1, minWidth: 200,
              border: "1px solid #e2e8f0", borderRadius: 10,
              overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}>
              <div style={{ background: "#1d2b5f", padding: "9px 18px" }}>
                <span style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  🏆 Top Months
                </span>
              </div>
              <div style={{ padding: "10px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
                {topMonths.map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "#6b7280" }}>{m.month}</span>
                    <span style={{ fontWeight: 700, color: "#16a34a" }}>{m.projectsCompleted} completed</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Top Projects sub-table ── */}
      {topProjects.length > 0 && (
        <div style={{
          border: "1px solid #e2e8f0", borderRadius: 10,
          overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}>
          {/* Sub-header */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "2.5fr 1fr 1.5fr 1.2fr 1.2fr",
            background: "#1d2b5f",
            padding: "9px 18px",
            gap: 8,
          }}>
            {["🗂 Project Name", "Status", "Budget (₹)", "Start Date", "End Date"].map((h) => (
              <span key={h} style={{
                color: "#e2e8f0", fontSize: 12, fontWeight: 600,
                letterSpacing: "0.04em", textTransform: "uppercase",
              }}>
                {h}
              </span>
            ))}
          </div>

          {topProjects.map((p, idx) => (
            <div key={p.projectId ?? idx} style={{
              display: "grid",
              gridTemplateColumns: "2.5fr 1fr 1.5fr 1.2fr 1.2fr",
              padding: "10px 18px",
              gap: 8,
              background: "#ffffff",
              borderBottom: idx < topProjects.length - 1 ? "1px solid #f1f5f9" : "none",
              alignItems: "center",
            }}>
              <div>
                <div style={{ fontSize: 13, color: "#1f2937", fontWeight: 600 }}>
                  {p.projectName || "—"}
                </div>
                {p.projectCode && (
                  <div style={{ fontSize: 11, color: "#9ca3af" }}>{p.projectCode}</div>
                )}
              </div>

              <span>
                <Tag
                  color={statusColor(p.projectStatusName || "")}
                  style={{ fontWeight: 600, fontSize: 12, margin: 0 }}
                >
                  {p.projectStatusName || "—"}
                </Tag>
              </span>

              <span style={{ fontSize: 13, fontWeight: 700, color: "#1e40af" }}>
                {p.budget ? `₹${Number(p.budget).toLocaleString("en-IN")}` : "—"}
              </span>

              <span style={{ fontSize: 13, color: "#374151" }}>{safeDate(p.startDate)}</span>
              <span style={{ fontSize: 13, color: "#374151" }}>{safeDate(p.endDate)}</span>
            </div>
          ))}

          {/* Footer */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "2.5fr 1fr 1.5fr 1.2fr 1.2fr",
            padding: "9px 18px",
            background: "#f1f5f9",
            borderTop: "1px solid #e2e8f0",
            gap: 8,
          }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {topProjects.length} {topProjects.length === 1 ? "project" : "projects"}
            </span>
            <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 600 }}>
              ✓ {topProjects.filter(p => (p.projectStatusName || "").toLowerCase().includes("complete")).length} done
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#1e40af" }}>
              ₹{topProjects.reduce((s, p) => s + (p.budget || 0), 0).toLocaleString("en-IN")}
            </span>
            <span /><span />
          </div>
        </div>
      )}
    </div>
  );
};

// ── Flatten: Date Wise ─────────────────────────────────────────
// Real API: flat array of project objects directly in datas[]
const flattenDateWise = (datas = []) =>
  datas.map((project, i) => ({
    key:         `proj-${project.projectId ?? i}`,
    date:        project.date,
    month:       project.month,
    year:        project.year,
    projectId:   project.projectId,
    projectName: project.projectName,
    projectCode: project.projectCode,
    clientName:  project.clientName || "—",
    statusName:  project.projectStatusName,
    teamSize:    project.teamSize,
    members:     project.projectMembers || [],
    startDate:   project.startDate,
    endDate:     project.endDate,
    budget:      project.budget,
    description: project.description,
  }));

// ── Flatten: Month Wise ───────────────────────────────────────
// Real API: datas[].month + monthName + projectMetrics{} + budgetMetrics{} + statusDistribution[] + topProjects[]
const flattenMonthWise = (datas = [], year) =>
  datas.map((entry, i) => ({
    key:                `month-${year}-${entry.month}-${i}`,
    year:               year,
    month:              entry.month,
    monthName:          entry.monthName,
    // projectMetrics flattened
    totalProjects:      entry.projectMetrics?.totalProjects      ?? 0,
    newProjectsStarted: entry.projectMetrics?.newProjectsStarted ?? 0,
    projectsCompleted:  entry.projectMetrics?.projectsCompleted  ?? 0,
    ongoingProjects:    entry.projectMetrics?.ongoingProjects     ?? 0,
    projectsPending:    entry.projectMetrics?.projectsPending     ?? 0,
    // budgetMetrics flattened
    totalBudget:        entry.budgetMetrics?.totalBudget          ?? 0,
    avgProjectBudget:   entry.budgetMetrics?.avgProjectBudget     ?? 0,
    highestBudget:      entry.budgetMetrics?.highestBudgetProject ?? 0,
    // for expander
    statusDistribution: entry.statusDistribution || [],
    topProjects:        entry.topProjects        || [],
  }));

// ── Flatten: Year Wise ────────────────────────────────────────
// Real API: datas[].year + projectMetrics{} + budgetMetrics{} + timelineMetrics{} + resourceMetrics{} + topProjects[]
const flattenYearWise = (datas = []) =>
  datas.map((entry, i) => ({
    key:                  `year-${entry.year}-${i}`,
    year:                 entry.year,
    // projectMetrics flattened
    totalProjects:        entry.projectMetrics?.totalProjects       ?? 0,
    projectsCompleted:    entry.projectMetrics?.projectsCompleted   ?? 0,
    projectsPending:      entry.projectMetrics?.projectsPending     ?? 0,
    projectsInProgress:   entry.projectMetrics?.projectsInProgress  ?? 0,
    projectsOnHold:       entry.projectMetrics?.projectsOnHold      ?? 0,
    projectsCancelled:    entry.projectMetrics?.projectsCancelled   ?? 0,
    completionRate:       entry.projectMetrics?.completionRate       ?? 0,
    // budgetMetrics flattened
    totalBudget:          entry.budgetMetrics?.totalBudget           ?? 0,
    avgProjectBudget:     entry.budgetMetrics?.avgProjectBudget      ?? 0,
    highestBudget:        entry.budgetMetrics?.highestBudgetProject  ?? 0,
    lowestBudget:         entry.budgetMetrics?.lowestBudgetProject   ?? 0,
    // for expander
    timelineMetrics:      entry.timelineMetrics     || null,
    resourceMetrics:      entry.resourceMetrics     || null,
    topPerformingMonths:  entry.topPerformingMonths || [],
    topProjects:          entry.topProjects         || [],
    statusDistribution:   [],  // not present in year response
    avgTeamSize:          entry.resourceMetrics?.avgTeamSize ?? 0,
  }));

// ── Fetch: Date Wise ──────────────────────────────────────────
// Note: API uses StartDate / EndDate (not FromDate / ToDate)
export const getProjectReport = async (
  industryId, fromDate, toDate,
  employeeId, statusId, priorityId,
  setModalData, setLoading, setShowActions,
  setTotalCount, setProjectSummary
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const params = {
      IndustryId: industryId,
      StartDate:  fromDate   || undefined,
      EndDate:    toDate     || undefined,
      EmployeeId: employeeId || undefined,
      StatusId:   statusId   || undefined,
      PriorityId: priorityId || undefined,
    };

    const res   = await instance.get("/ProjectReport/datewise", { params });
    const datas = res.data?.data?.datas || res.data?.datas || [];
    const rows  = flattenDateWise(datas);

    setModalData(rows);
    setTotalCount(rows.length);
    setProjectSummary({
      pendingCount:   rows.filter(r => (r.statusName || "").toLowerCase().includes("pending")).length,
      completedCount: rows.filter(r => (r.statusName || "").toLowerCase().includes("complete")).length,
      holdCount:      rows.filter(r => (r.statusName || "").toLowerCase().includes("hold")).length,
    });
    setShowActions(true);
  } catch (err) {
    console.error("Project report (datewise) failed:", err);
    setModalData([]);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};

// ── Fetch: Month Wise ─────────────────────────────────────────
export const getProjectMonthReport = async (
  industryId, fromDate, toDate,
  setModalData, setLoading, setShowActions,
  setTotalCount, setProjectSummary, setProjectColumnType
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const formattedFrom = fromDate ? dayjs(fromDate).startOf("month").format("YYYY/MM/DD") : undefined;
    const formattedTo   = toDate   ? dayjs(toDate).endOf("month").format("YYYY/MM/DD")     : undefined;

    const params = { IndustryId: industryId, StartDate: formattedFrom, EndDate: formattedTo };
    const res    = await instance.get("/ProjectReport/monthwise", { params });

    const payload = res.data?.data || res.data || {};
    const year    = payload.year;
    const datas   = payload.datas || [];
    const rows    = flattenMonthWise(datas, year);

    const totalProjects     = datas.reduce((s, d) => s + (d.projectMetrics?.totalProjects     ?? 0), 0);
    const completedProjects = datas.reduce((s, d) => s + (d.projectMetrics?.projectsCompleted ?? 0), 0);
    const pendingProjects   = datas.reduce((s, d) => s + (d.projectMetrics?.projectsPending   ?? 0), 0);

    setModalData(rows);
    setTotalCount(totalProjects);
    setProjectColumnType("month");
    setProjectSummary({ pendingCount: pendingProjects, completedCount: completedProjects, holdCount: 0 });
    setShowActions(true);
  } catch (err) {
    console.error("Project report (monthwise) failed:", err);
    setModalData([]);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};

// ── Fetch: Year Wise ──────────────────────────────────────────
export const getProjectYearReport = async (
  industryId, fromDate, toDate,
  setModalData, setLoading, setShowActions,
  setTotalCount, setProjectSummary, setProjectColumnType
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const formattedFrom = fromDate ? `${dayjs(fromDate).year()}/01/01` : undefined;
    const formattedTo   = toDate   ? `${dayjs(toDate).year()}/12/31`   : undefined;

    const params = { IndustryId: industryId, StartDate: formattedFrom, EndDate: formattedTo };
    const res    = await instance.get("/ProjectReport/yearwise", { params });

    const payload = res.data?.data || res.data || {};
    const datas   = payload.datas || [];
    const rows    = flattenYearWise(datas);

    const totalProjects     = datas.reduce((s, d) => s + (d.projectMetrics?.totalProjects     ?? 0), 0);
    const completedProjects = datas.reduce((s, d) => s + (d.projectMetrics?.projectsCompleted ?? 0), 0);
    const pendingProjects   = datas.reduce((s, d) => s + (d.projectMetrics?.projectsPending   ?? 0), 0);
    const overdueProjects   = datas.reduce((s, d) => s + (d.projectMetrics?.projectsOnHold    ?? 0), 0);

    setModalData(rows);
    setTotalCount(totalProjects);
    setProjectColumnType("year");
    setProjectSummary({ pendingCount: pendingProjects, completedCount: completedProjects, holdCount: overdueProjects });
    setShowActions(true);
  } catch (err) {
    console.error("Project report (yearwise) failed:", err);
    setModalData([]);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};

// ── Excel Download: Month Wise ────────────────────────────────
export const downloadProjectMonthExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("StartDate", dayjs(from).format("YYYY/MM/DD"));
  if (to)   params.append("EndDate",   dayjs(to).format("YYYY/MM/DD"));
  const response = await fetch(
    `${instance.defaults.baseURL}/ProjectReport/download-monthwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Project month-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href     = URL.createObjectURL(blob);
  link.download = `${label || "MonthWise_Project_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// ── Excel Download: Year Wise ─────────────────────────────────
export const downloadProjectYearExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("StartDate", dayjs(from).format("YYYY/MM/DD"));
  if (to)   params.append("EndDate",   dayjs(to).format("YYYY/MM/DD"));
  const response = await fetch(
    `${instance.defaults.baseURL}/ProjectReport/download-yearwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Project year-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href     = URL.createObjectURL(blob);
  link.download = `${label || "YearWise_Project_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};