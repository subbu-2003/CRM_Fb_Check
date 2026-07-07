import dayjs from "dayjs";
import { Tag } from "antd";
import instance from "../../Axios";

// ── STATUS COLOR MAP ───────────────────────────────────────────
const statusColor = (status) => {
  const map = {
    NEW: "blue",
    New: "blue",
    Interested: "green",
    "Not Interested": "red",
    "Follow Up": "orange",
    Converted: "purple",
    DNP: "volcano",
  };
  return map[status] || "default";
};

// ══════════════════════════════════════════════════════════════
// ── DAY-WISE COLUMNS  (flat lead records)
// ══════════════════════════════════════════════════════════════
export const leadColumns = [
  {
    title: "S.No",
    key: "sno",
    fixed:"left",
    width: 60,
    render: (_, __, i) => i + 1,
  },
  {
    title: "Date",
    dataIndex: "createdAt",
    key: "createdAt",
    render: (v) => (v ? dayjs(v).format("DD/MM/YYYY") : "—"),
  },
  {
    title: "Lead Name",
    dataIndex: "leadName",
    key: "leadName",
    render: (v) => v || "—",
  },
  {
    title: "Company",
    dataIndex: "companyName",
    key: "companyName",
    render: (v) => v || "—",
  },
  {
    title: "Phone",
    dataIndex: "phoneNumber",
    key: "phoneNumber",
    render: (v) => v || "—",
  },
  {
    title: "Email",
    dataIndex: "email",
    key: "email",
    render: (v) => v || "—",
  },
  {
    title: "Status",
    dataIndex: "leadStatusName",
    key: "leadStatusName",
    render: (v) => v ? <Tag color={statusColor(v)}>{v}</Tag> : "—",
  },
  {
    title: "Source",
    dataIndex: "leadSourceName",
    key: "leadSourceName",
    render: (v) => v || "—",
  },
  {
    title: "Assigned To",
    dataIndex: "employeeName",
    key: "employeeName",
    render: (v) => v || "—",
  },
  {
    title: "Next Follow-up",
    dataIndex: "nextFollowupDate",
    key: "nextFollowupDate",
    render: (v) => (v ? dayjs(v).format("DD/MM/YYYY") : "—"),
  },
  {
    title: "Requirement",
    dataIndex: "leadRequirement",
    key: "leadRequirement",
    render: (v) => v || "—",
  },
  {
    title: "Notes",
    dataIndex: "notes",
    key: "notes",
    render: (v) => v || "—",
  },
];

// ══════════════════════════════════════════════════════════════
// ── MONTH/YEAR COLUMNS
// These are static column definitions (no dynamic filters —
// filters are applied inside LeadMonthYearDisplay using live data)
// ══════════════════════════════════════════════════════════════
export const leadMonthColumns = [
  {
    title: "Period",
    dataIndex: "period",
    key: "period",
    width: 110,
  },
  {
    title: "Status",
    dataIndex: "status",
    key: "status",
    width: 140,
    render: (v) => v ? (
      <Tag color={statusColor(v)} style={{ fontWeight: 600 }}>{v}</Tag>
    ) : "—",
  },
  {
    title: "Source",
    dataIndex: "source",
    key: "source",
    width: 150,
    render: (v) => v || "—",
  },
  {
    title: "Lead Name",
    dataIndex: "leadName",
    key: "leadName",
    width: 180,
    render: (v) => v || "—",
  },
  {
    title: "Requirement",
    dataIndex: "leadRequirement",
    key: "leadRequirement",
    width: 150,
    render: (v) => v || "—",
  },
  {
    title: "Next Follow-up",
    dataIndex: "nextFollowupDate",
    key: "nextFollowupDate",
    width: 150,
    render: (v) => (v ? dayjs(v).format("DD/MM/YYYY") : "—"),
  },
  {
    title: "Notes",
    dataIndex: "notes",
    key: "notes",
    render: (v) => v || "—",
  },
];

export const leadYearColumns = leadMonthColumns;

// ══════════════════════════════════════════════════════════════
// ── STATUS-WISE COLUMNS
// ══════════════════════════════════════════════════════════════
export const leadStatusColumns = leadColumns;

// ══════════════════════════════════════════════════════════════
// ── HELPER: flatten nested month/year API response → flat rows
// ══════════════════════════════════════════════════════════════
const flattenNestedLeads = (datas, reportType) => {
  const rows = [];
  (datas || []).forEach((periodObj) => {
    const periodLabel = periodObj.month
      ? dayjs(`${periodObj.year}-${String(periodObj.month).padStart(2, "0")}-01`).format("MMM YYYY")
      : `${periodObj.year}`;

    (periodObj.leadStatusCounts || []).forEach((statusGroup) => {
      // ── collect all leadIds already present in sources ──
      const seenLeadIds = new Set();

      (statusGroup.sources || []).forEach((sourceGroup) => {
        (sourceGroup.leads || []).forEach((lead) => {
          seenLeadIds.add(lead.leadId);
          rows.push({
            key: `${lead.leadId}-${periodLabel}-${statusGroup.leadStatusName}-${sourceGroup.leadSourceName}`,
            period: periodLabel,
            status: statusGroup.leadStatusName,
            source: sourceGroup.leadSourceName || null,
            leadId: lead.leadId,
            leadName: lead.leadName,
            leadStatusId: lead.leadStatusId,
            leadSourceId: lead.leadSourceId,
            leadRequirement: lead.leadRequirement,
            nextFollowupDate: lead.nextFollowupDate,
            notes: lead.notes,
            _year: periodObj.year,
            _month: periodObj.month ?? null,
          });
        });
      });

      // ── patch: pick up leads directly on statusGroup (no source) ──
      (statusGroup.leads || []).forEach((lead) => {
        if (seenLeadIds.has(lead.leadId)) return;
        seenLeadIds.add(lead.leadId);
        rows.push({
          key: `${lead.leadId}-${periodLabel}-${statusGroup.leadStatusName}-nosource`,
          period: periodLabel,
          status: statusGroup.leadStatusName,
          source: null,
          leadId: lead.leadId,
          leadName: lead.leadName,
          leadStatusId: lead.leadStatusId,
          leadSourceId: null,
          leadRequirement: lead.leadRequirement,
          nextFollowupDate: lead.nextFollowupDate,
          notes: lead.notes,
          _year: periodObj.year,
          _month: periodObj.month ?? null,
        });
      });
    });
  });
  return rows;
};

// ══════════════════════════════════════════════════════════════
// ── API fetch helpers
// ══════════════════════════════════════════════════════════════
const fetchDayWise = (industryId, fromDate, toDate, leadStatusName, leadSourceName, assignedToEmployeeId) =>
  instance.get("/LeadReport/datewise", {
    params: {
      industryId,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      leadStatusName: leadStatusName || undefined,
      leadSourceName: leadSourceName || undefined,
      assignedToEmployeeId: assignedToEmployeeId || undefined,
    },
  });

const fetchMonthWise = (industryId, fromDate, toDate, leadStatusName, leadSourceName) =>
  instance.get("/LeadReport/monthwise", {
    params: {
      industryId,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      leadStatusName: leadStatusName || undefined,
      leadSourceName: leadSourceName || undefined,
    },
  });

const fetchYearWise = (industryId, fromDate, toDate, leadStatusName, leadSourceName) =>
  instance.get("/LeadReport/yearwise", {
    params: {
      industryId,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      leadStatusName: leadStatusName || undefined,
      leadSourceName: leadSourceName || undefined,
    },
  });

const fetchStatusWise = (industryId, leadStatusName, leadSourceName, assignedToEmployeeId) =>
  instance.get("/LeadReport/datewise", {
    params: {
      industryId,
      leadStatusName: leadStatusName || undefined,
      leadSourceName: leadSourceName || undefined,
      assignedToEmployeeId: assignedToEmployeeId || undefined,
    },
  });

// ══════════════════════════════════════════════════════════════
// ── PUBLIC EXPORT: getLeadReport
// ══════════════════════════════════════════════════════════════
export const getLeadReport = async (
  industryId,
  reportType,
  fromDate,
  toDate,
  leadStatusName,
  leadSourceName,
  assignedToEmployeeId,
  setModalData,
  setLoading,
  setShowActions,
  setTotalCount,
  setLeadSummary,
  setLeadColumnType
) => {
  try {
    setLoading(true);
    setShowActions(false);
    setModalData([]);

    let res;

    if (reportType === "month") {
      res = await fetchMonthWise(industryId, fromDate, toDate, leadStatusName, leadSourceName);
      console.log("RAW monthwise response:", JSON.stringify(res.data?.datas, null, 2));
    } else if (reportType === "year") {
      res = await fetchYearWise(industryId, fromDate, toDate, leadStatusName, leadSourceName);
    } else if (reportType === "status") {
      res = await fetchStatusWise(industryId, leadStatusName, leadSourceName, assignedToEmployeeId);
    } else {
      res = await fetchDayWise(industryId, fromDate, toDate, leadStatusName, leadSourceName, assignedToEmployeeId);
    }

    let rows = [];
    let total = 0;
    let summary = {};
    if (reportType === "month" || reportType === "year") {
      const rawPeriods = res.data?.datas || [];

      // ── get all leadIds present in nested structure ──
      const nestedLeadIds = new Set();
      rawPeriods.forEach(p =>
        (p.leadStatusCounts || []).forEach(sg =>
          (sg.sources || []).forEach(src =>
            (src.leads || []).forEach(l => nestedLeadIds.add(l.leadId))
          )
        )
      );

      // ── fetch flat day-wise to find missing sourceless leads ──
      // ── fetch flat day-wise to find missing sourceless leads ──
      let flatRes;
      try {
        const adjustedFromDate = fromDate
          ? dayjs(fromDate).subtract(1, "day").format("YYYY-MM-DD")
          : fromDate;
        flatRes = await fetchDayWise(industryId, adjustedFromDate, toDate, leadStatusName, leadSourceName, undefined);
      } catch { flatRes = null; }

      const flatLeads = flatRes?.data?.datas || [];
      const missingLeads = flatLeads.filter(l => !nestedLeadIds.has(l.leadId));

      rows = flattenNestedLeads(rawPeriods, reportType);

      // ── append missing sourceless leads as flat rows ──
      missingLeads.forEach((lead, i) => {
        const periodLabel = lead.createdAt
          ? dayjs(lead.createdAt).format("MMM YYYY")
          : `${rawPeriods[0]?.year ?? ""}`;
        rows.push({
          key: `missing-${lead.leadId}-${i}`,
          period: periodLabel,
          status: lead.leadStatusName || null,
          source: null,
          leadId: lead.leadId,
          leadName: lead.leadName,
          leadStatusId: lead.leadStatusId,
          leadSourceId: null,
          leadRequirement: lead.leadRequirement,
          nextFollowupDate: lead.nextFollowupDate,
          notes: lead.notes,
          _year: dayjs(lead.createdAt).year(),
          _month: dayjs(lead.createdAt).month() + 1,
        });
      });
      total = rows.length;
      summary = {
        nextFollowupCount: rawPeriods.reduce((sum, item) => sum + (item.nextFollowupCount || 0), 0),
        _rawPeriods: rawPeriods,
      };
    } else {
      rows = res.data?.datas || [];
      total = res.data?.count || rows.length;
      summary = {};
    }

    setModalData(rows);
    setTotalCount(total);
    setLeadSummary(summary);
    if (setLeadColumnType) setLeadColumnType(reportType);
    setShowActions(true);

  } catch (err) {
    console.error("Lead report fetch failed:", err);
    setModalData([]);
    setTotalCount(0);
    setLeadSummary({});
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};

// ══════════════════════════════════════════════════════════════
// ── HELPER: fetch lead statuses
// ══════════════════════════════════════════════════════════════
export const getLeadStatuses = async (industryId, setLeadStatuses) => {
  try {
    const res = await instance.get(`/LeadStatus/industry/${industryId}`);
    setLeadStatuses(Array.isArray(res.data) ? res.data : []);
  } catch {
    setLeadStatuses([]);
  }
};

// ══════════════════════════════════════════════════════════════
// ── HELPER: fetch lead sources
// ══════════════════════════════════════════════════════════════
export const getLeadSources = async (setLeadSources) => {
  try {
    const industryId = localStorage.getItem("industryId");
    const res = await instance.get("/LeadSource", { params: { industryId } });
    setLeadSources(Array.isArray(res.data) ? res.data : []);
  } catch {
    setLeadSources([]);
  }
};