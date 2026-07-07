import dayjs from "dayjs";
import { Tag, Image, Avatar } from "antd";
import instance, { BASE_URL } from "../../Axios";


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
  return "default";
};

// ── Date Wise Columns ─────────────────────────────────────────
export const taskColumns = [
  { title: "S.No", key: "sno", fixed:"left", width: 60, render: (_, __, i) => i + 1 },
  {
    title: "Date", key: "date",
    render: (_, row) => row.date
      ? `${String(row.date).padStart(2, "0")}/${String(row.month).padStart(2, "0")}/${row.year}`
      : "—",
  },
  { title: "Employee", dataIndex: "employeeName", key: "employeeName", render: (v) => v || "—" },
  { title: "Task Title", dataIndex: "title", key: "title", render: (v) => v || "—" },
  {
    title: "Priority", dataIndex: "priorityName", key: "priorityName",
    render: (v) => v ? <Tag color={priorityColor(v)}>{v}</Tag> : "—",
  },
  {
    title: "Status", dataIndex: "statusName", key: "statusName",
    render: (v) => v ? <Tag color={statusColor(v)}>{v}</Tag> : "—",
  },
  { title: "Due Date", dataIndex: "dueDate", key: "dueDate", render: (v) => v || "—" },
  {
    title: "Attachments", dataIndex: "attachments", key: "attachments",
    render: (attachments) => {
      if (!attachments || attachments.length === 0) return "—";
      return (
        <Image.PreviewGroup>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {attachments.map((att, idx) => (
              <Image
                key={idx}
                src={`${BASE_URL}${att.filePath}`}
                width={48} height={48}
                style={{ objectFit: "cover", borderRadius: 6, border: "1px solid #e0e0e0" }}
                fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAAAAABVxyezAAAAH0lEQVR42mNk+A9AAzADIAAA//8BAAAA//8EAABVAwABBgABJgAAAABJRU5ErkJggg=="
              />
            ))}
          </div>
        </Image.PreviewGroup>
      );
    },
  },
  {
    title: "Assigned To", dataIndex: "assignments", key: "assignments",
    render: (assignments) => {
      if (!assignments || assignments.length === 0) return "—";
      return (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {assignments.map((a, idx) => (
            <div key={idx} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <Avatar size={24} style={{ background: "linear-gradient(135deg, #1d2b5f 0%, #4a6cf7 100%)", fontSize: 11, flexShrink: 0 }}>
                {a.employeeName?.charAt(0)?.toUpperCase()}
              </Avatar>
              <span style={{ fontSize: 13 }}>{a.employeeName}</span>
            </div>
          ))}
        </div>
      );
    },
  },
];

// ── Month Wise Summary Columns (one row per month) ────────────
export const taskMonthColumns = [
  { title: "S.No", key: "sno", width: 60, render: (_, __, i) => i + 1 },
  {
    title: "Month / Year", key: "period",
    render: (_, row) =>
      row.month && row.year
        ? dayjs(`${row.year}-${String(row.month).padStart(2, "0")}-01`).format("MMM YYYY")
        : "—",
  },
  {
    title: "Total Tasks", dataIndex: "totalTasks", key: "totalTasks",
    render: (v) => <span style={{ fontWeight: 700, color: "#1d2b5f" }}>{v ?? 0}</span>,
  },
  {
    title: "Completed", dataIndex: "completedTasks", key: "completedTasks",
    render: (v) => <Tag color="green" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "Pending", dataIndex: "pendingTasks", key: "pendingTasks",
    render: (v) => <Tag color="orange" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
];

// ── Year Wise Summary Columns (one row per year) ──────────────
export const taskYearColumns = [
  { title: "S.No", key: "sno", width: 60, render: (_, __, i) => i + 1 },
  { title: "Year", dataIndex: "year", key: "year", render: (v) => v || "—" },
  {
    title: "Total Tasks", dataIndex: "totalTasks", key: "totalTasks",
    render: (v) => <span style={{ fontWeight: 700, color: "#1d2b5f" }}>{v ?? 0}</span>,
  },
  {
    title: "Completed", dataIndex: "completedTasks", key: "completedTasks",
    render: (v) => <Tag color="green" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "Pending", dataIndex: "pendingTasks", key: "pendingTasks",
    render: (v) => <Tag color="orange" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
  {
    title: "Overdue", dataIndex: "overdueTasks", key: "overdueTasks",
    render: (v) => <Tag color="red" style={{ fontWeight: 600 }}>{v ?? 0}</Tag>,
  },
];

// ── Expanded Row: task detail sub-table ───────────────────────
export const TaskExpandedRow = (record) => {
  // Month-wise: pendingTaskList + completedTaskList
  const pendingList   = record.pendingTaskList   || [];
  const completedList = record.completedTaskList || [];

  // Year-wise: topPendingTasks + overdueTasksList + highPriorityTasks (deduplicated)
  const yearPending = record.topPendingTasks    || [];
  const yearOverdue = record.overdueTasksList   || [];
  const yearHigh    = record.highPriorityTasks  || [];

  let allTasks;
  if (pendingList.length || completedList.length) {
    allTasks = [...pendingList, ...completedList];
  } else {
    const seen = new Set();
    allTasks = [...yearPending, ...yearOverdue, ...yearHigh].filter((t) => {
      if (seen.has(t.taskId)) return false;
      seen.add(t.taskId);
      return true;
    });
  }

  if (!allTasks.length) {
    return (
      <div style={{ padding: "16px 48px", color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>
        No task details found.
      </div>
    );
  }

  const GRID = "2.5fr 1fr 1fr 1.2fr 1.5fr";

  const completedCount = allTasks.filter((t) =>
    (t.statusName || "").toLowerCase().includes("complete")
  ).length;
  const pendingCount = allTasks.filter((t) =>
    (t.statusName || "").toLowerCase().includes("pending")
  ).length;

  return (
    <div style={{ padding: "0 24px 16px 48px" }}>
      <div style={{
        border: "1px solid #e2e8f0",
        borderRadius: 10,
        overflow: "hidden",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      }}>
        {/* Sub-header */}
        <div style={{
          display: "grid",
          gridTemplateColumns: GRID,
          background: "#1d2b5f",
          padding: "9px 18px",
          gap: 8,
        }}>
          {["Task Name", "Status", "Priority", "Due Date", "Employee"].map((h) => (
            <span key={h} style={{
              color: "#e2e8f0", fontSize: 12, fontWeight: 600,
              letterSpacing: "0.04em", textTransform: "uppercase",
            }}>
              {h}
            </span>
          ))}
        </div>

        {/* Task rows */}
        {allTasks.map((task, idx) => {
          const name     = task.taskName || task.title || "—";
          const status   = task.statusName   || "—";
          const priority = task.priorityName || "—";
          const due      = task.dueDate ? dayjs(task.dueDate).format("DD/MM/YYYY") : "—";
          const emp      = task.employeeName || null;

          return (
            <div key={task.taskId ?? idx} style={{
              display: "grid",
              gridTemplateColumns: GRID,
              padding: "10px 18px",
              gap: 8,
              background: "#ffffff",
              borderBottom: idx < allTasks.length - 1 ? "1px solid #f1f5f9" : "none",
              alignItems: "center",
            }}>
              <span style={{ fontSize: 13, color: "#1f2937", fontWeight: 500 }}>{name}</span>

              <span>
                <Tag color={statusColor(status)} style={{ fontWeight: 600, fontSize: 12, margin: 0 }}>
                  {status}
                </Tag>
              </span>

              <span>
                <Tag color={priorityColor(priority)} style={{ fontWeight: 600, fontSize: 12, margin: 0 }}>
                  {priority}
                </Tag>
              </span>

              <span style={{ fontSize: 13, color: "#374151" }}>{due}</span>

              {emp ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: "50%",
                    background: "linear-gradient(135deg, #1d2b5f 0%, #4a6cf7 100%)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#fff", fontSize: 11, fontWeight: 700, flexShrink: 0,
                  }}>
                    {emp.charAt(0).toUpperCase()}
                  </div>
                  <span style={{ fontSize: 13, color: "#1f2937" }}>{emp}</span>
                </div>
              ) : (
                <span style={{ fontSize: 13, color: "#9ca3af", fontStyle: "italic" }}>— Unassigned</span>
              )}
            </div>
          );
        })}

        {/* Footer summary */}
        <div style={{
          display: "grid",
          gridTemplateColumns: GRID,
          padding: "9px 18px",
          background: "#f1f5f9",
          borderTop: "1px solid #e2e8f0",
          gap: 8,
        }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            {allTasks.length} {allTasks.length === 1 ? "task" : "tasks"}
          </span>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 600 }}>
            ✓ {completedCount} done
          </span>
          <span style={{ fontSize: 12, color: "#ea580c", fontWeight: 600 }}>
            ⏳ {pendingCount} pending
          </span>
          <span /><span />
        </div>
      </div>
    </div>
  );
};

// ── Flatten: Date Wise ────────────────────────────────────────
const flattenDateWise = (datas = []) => {
  const rows = [];
  datas.forEach(({ year, month, date, employees }) => {
    (employees || []).forEach((emp) => {
      const allTasks = [
        ...(emp.pendingTasks   || []),
        ...(emp.completedTasks || []),
      ];
      allTasks.forEach((task) => {
        rows.push({
          year, month, date,
          employeeName: emp.employeeName,
          taskId:       task.taskId,
          title:        task.title,
          statusName:   task.statusName,
          priorityName: task.priorityName,
          dueDate:      task.dueDate ? dayjs(task.dueDate).format("DD/MM/YYYY") : "—",
          attachments:  task.attachments || [],
          assignments:  task.assignments || [],
        });
      });
    });
  });
  return rows;
};

// ── Flatten: Month Wise — ONE ROW PER MONTH ───────────────────
const flattenMonthWise = (datas = []) =>
  datas.map((entry, i) => ({
    key:               `month-${entry.year}-${entry.month}-${i}`,
    year:              entry.year,
    month:             entry.month,
    totalTasks:        entry.totalTasks        ?? 0,
    completedTasks:    entry.completedTasks    ?? 0,
    pendingTasks:      entry.pendingTasks      ?? 0,
    pendingTaskList:   entry.pendingTaskList   || [],
    completedTaskList: entry.completedTaskList || [],
  }));

// ── Flatten: Year Wise — ONE ROW PER YEAR ────────────────────
const flattenYearWise = (datas = []) =>
  datas.map((entry, i) => ({
    key:               `year-${entry.year}-${i}`,
    year:              entry.year,
    totalTasks:        entry.totalTasks        ?? 0,
    completedTasks:    entry.completedTasks    ?? 0,
    pendingTasks:      entry.pendingTasks      ?? 0,
    overdueTasks:      entry.overdueTasks      ?? 0,
    topPendingTasks:   entry.topPendingTasks   || [],
    overdueTasksList:  entry.overdueTasksList  || [],
    highPriorityTasks: entry.highPriorityTasks || [],
  }));

// ── Fetch Task Statuses ───────────────────────────────────────
export const getTaskStatuses = async (industryId, setTaskStatuses) => {
  try {
    const res = await instance.get(`/TasksStatus/GetByIndustryId/${industryId}`);
    setTaskStatuses(Array.isArray(res.data) ? res.data : []);
  } catch (err) {
    console.error("Failed to fetch task statuses:", err);
    setTaskStatuses([]);
  }
};

// ── Fetch Task Priorities ─────────────────────────────────────
export const getTaskPriorities = async (industryId, setTaskPriorities) => {
  try {
    const res = await instance.get(`/TasksPriority/GetByIndustryId/${industryId}`);
    setTaskPriorities(Array.isArray(res.data) ? res.data : []);
  } catch (err) {
    console.error("Failed to fetch task priorities:", err);
    setTaskPriorities([]);
  }
};

// ── Fetch Task Report — Date Wise ─────────────────────────────
export const getTaskReport = async (
  industryId, fromDate, toDate,
  employeeId, statusId, priorityId,
  setModalData, setLoading, setShowActions,
  setTotalCount, setTaskSummary
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const params = {
      IndustryId: industryId,
      FromDate: fromDate ? dayjs(fromDate).format("YYYY-MM-DD") : undefined,
      ToDate: toDate ? dayjs(toDate).format("YYYY-MM-DD") : undefined,
      EmployeeId: employeeId || undefined,
      StatusId: statusId || undefined,
      PriorityId: priorityId || undefined,
    };

    // ✅ ADD THESE LOGS
    console.log("=== getTaskReport called ===");
    console.log("Raw inputs:", { industryId, fromDate, toDate, employeeId, statusId, priorityId });
    console.log("Final params sent to API:", params);

    const res = await instance.get("/TaskReport/datewise", { params });

    console.log("Full API response:", JSON.stringify(res.data, null, 2));
    console.log("datas:", res.data?.datas);
    console.log("datas length:", res.data?.datas?.length);

    // ✅ ADD THESE LOGS
    console.log("API response status:", res.status);
    console.log("API response data:", res.data);
    console.log("datas array:", res.data?.datas);

    const datas = res.data?.datas || [];
    const rows = flattenDateWise(datas);

    // ✅ ADD THESE LOGS
    console.log("flattenDateWise result (rows):", rows);

    setModalData(rows);
    setTotalCount(rows.length);
    setTaskSummary({
      pendingCount: rows.filter(r => (r.statusName || "").toLowerCase().includes("pending")).length,
      completedCount: rows.filter(r => (r.statusName || "").toLowerCase().includes("complete")).length,
      holdCount: rows.filter(r => (r.statusName || "").toLowerCase().includes("hold")).length,
    });
    setShowActions(true);
  } catch (err) {
    // ✅ ADD THIS LOG
    console.error("Task report (datewise) FULL ERROR:", err);
    console.error("Error response:", err?.response?.data);
    console.error("Error status:", err?.response?.status);
    setModalData([]);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};

// ── Fetch Task Report — Month Wise ────────────────────────────
export const getTaskMonthReport = async (
  industryId, fromDate, toDate,
  setModalData, setLoading, setShowActions,
  setTotalCount, setTaskSummary, setTaskColumnType
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const formattedFrom = fromDate
      ? dayjs(fromDate).startOf("month").subtract(1, "day").format("YYYY-MM-DD")
      : undefined;
    const formattedTo = toDate
      ? dayjs(toDate).endOf("month").add(1, "day").format("YYYY-MM-DD")
      : undefined;



    const params = { IndustryId: industryId, FromDate: formattedFrom, ToDate: formattedTo };
    const res    = await instance.get("/TaskReport/monthwise", { params });
    const datas  = res.data?.datas || [];
    const rows   = flattenMonthWise(datas);

    const totalTasks     = datas.reduce((s, d) => s + (d.totalTasks     ?? 0), 0);
    const completedTasks = datas.reduce((s, d) => s + (d.completedTasks ?? 0), 0);
    const pendingTasks   = datas.reduce((s, d) => s + (d.pendingTasks   ?? 0), 0);

    setModalData(rows);
    setTotalCount(totalTasks);
    setTaskColumnType("month");
    setTaskSummary({ pendingCount: pendingTasks, completedCount: completedTasks, holdCount: 0 });
    setShowActions(true);
  } catch (err) {
    console.error("Task report (monthwise) failed:", err);
    setModalData([]);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};

// ── Fetch Task Report — Year Wise ─────────────────────────────
export const getTaskYearReport = async (
  industryId, fromDate, toDate,
  setModalData, setLoading, setShowActions,
  setTotalCount, setTaskSummary, setTaskColumnType
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const formattedFrom = fromDate ? `${dayjs(fromDate).year()}-01-01` : undefined;
    const formattedTo   = toDate   ? `${dayjs(toDate).year()}-12-31`   : undefined;

    const params = { IndustryId: industryId, FromDate: formattedFrom, ToDate: formattedTo };
    const res    = await instance.get("/TaskReport/yearwise", { params });
    const datas  = res.data?.datas || [];
    const rows   = flattenYearWise(datas);

    const totalTasks     = datas.reduce((s, d) => s + (d.totalTasks     ?? 0), 0);
    const completedTasks = datas.reduce((s, d) => s + (d.completedTasks ?? 0), 0);
    const pendingTasks   = datas.reduce((s, d) => s + (d.pendingTasks   ?? 0), 0);
    const overdueTasks   = datas.reduce((s, d) => s + (d.overdueTasks   ?? 0), 0);

    setModalData(rows);
    setTotalCount(totalTasks);
    setTaskColumnType("year");
    setTaskSummary({ pendingCount: pendingTasks, completedCount: completedTasks, holdCount: overdueTasks });
    setShowActions(true);
  } catch (err) {
    console.error("Task report (yearwise) failed:", err);
    setModalData([]);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};

// ── Excel Download: Month Wise ────────────────────────────────
export const downloadTaskMonthExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("FromDate", dayjs(from).format("YYYY/MM/DD"));
  if (to)   params.append("ToDate",   dayjs(to).format("YYYY/MM/DD"));
  const response = await fetch(
    `${instance.defaults.baseURL}/TaskReport/download-monthwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Task month-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href     = URL.createObjectURL(blob);
  link.download = `${label || "MonthWise_Task_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// ── Excel Download: Year Wise ─────────────────────────────────
export const downloadTaskYearExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("FromDate", dayjs(from).format("YYYY/MM/DD"));
  if (to)   params.append("ToDate",   dayjs(to).format("YYYY/MM/DD"));
  const response = await fetch(
    `${instance.defaults.baseURL}/TaskReport/download-yearwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Task year-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href     = URL.createObjectURL(blob);
  link.download = `${label || "YearWise_Task_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};