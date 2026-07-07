import dayjs from "dayjs";
import { Tag } from "antd";
import instance from "../../Axios";

// ── Columns ────────────────────────────────────────────────────
export const contactColumns = [
  { title: "S.No", key: "sno", width: 60, fixed:"left",render: (_, __, i) => i + 1 },
  { title: "Contact Name", dataIndex: "name", key: "name", render: v => v || "—" },
  { title: "Company", dataIndex: "companyName", key: "companyName", render: v => v || "—" },
  { title: "Phone", dataIndex: "phoneNumber", key: "phoneNumber", render: v => v || "—" },
  { title: "Email", dataIndex: "email", key: "email", render: v => v || "—" },
  { title: "Type", dataIndex: "typeName", key: "typeName", render: v => v ? <Tag color="green">{v}</Tag> : "—" },
  { title: "Area", dataIndex: "area", key: "area", render: v => v || "—" },
  { title: "City", dataIndex: "cityName", key: "cityName", render: v => v || "—" },
  { title: "State", dataIndex: "stateName", key: "stateName", render: v => v || "—" },
  { title: "Country", dataIndex: "countryName", key: "countryName", render: v => v || "—" },
  { title: "Pincode", dataIndex: "pincode", key: "pincode", render: v => v || "—" },
  { title: "Source", dataIndex: "leadSourceName", key: "leadSourceName", render: v => v || "—" },
  { title: "Created Date", dataIndex: "createdAt", key: "createdAt", render: v => v ? dayjs(v).format("DD/MM/YYYY") : "—" },
];

// ── Month/Year columns ─────────────────────────────────────────
export const contactMonthColumns = [
  { title: "Period", dataIndex: "period", key: "period", width: 110 },
  { title: "Source", dataIndex: "source", key: "source", width: 160, render: v => v || "—" },
  { title: "Contact Type", dataIndex: "typeName", key: "typeName", width: 140, render: v => v ? <Tag color="green">{v}</Tag> : "—" },
  { title: "Contact Name", dataIndex: "name", key: "name", width: 180, render: v => v || "—" },
  { title: "Phone", dataIndex: "phoneNumber", key: "phoneNumber", width: 130, render: v => v || "—" },
  { title: "City", dataIndex: "cityName", key: "cityName", width: 120, render: v => v || "—" },
  { title: "State", dataIndex: "stateName", key: "stateName", width: 130, render: v => v || "—" },
  { title: "Country", dataIndex: "countryName", key: "countryName", width: 120, render: v => v || "—" },
];

export const contactYearColumns = contactMonthColumns;

// ── Fetch Contact Types (for dropdown) ─────────────────────────
export const getContactTypes = async (industryId, setContactTypes) => {
  try {
    const res = await instance.get(`/ContactType/by-industry/${industryId}`);
    const data = Array.isArray(res.data) ? res.data : [];
    setContactTypes(data);
  } catch (err) {
    console.error("Failed to fetch contact types:", err);
    setContactTypes([]);
  }
};

// ── Flatten nested month/year API response → flat rows ─────────
const flattenNestedContacts = (datas) => {
  const rows = [];
  (datas || []).forEach((periodObj) => {
    const periodLabel = periodObj.month
      ? dayjs(`${periodObj.year}-${String(periodObj.month).padStart(2, "0")}-01`).format("MMM YYYY")
      : `${periodObj.year}`;

    // support both totalContacts and totalConvertedLeads keys
    const sourceGroups = periodObj.totalContacts || periodObj.totalConvertedLeads || [];

    sourceGroups.forEach((sourceGroup) => {
      (sourceGroup.contactTypes || []).forEach((typeGroup) => {
        (typeGroup.datas || []).forEach((contact) => {
          rows.push({
            key: `${contact.contactId}-${periodLabel}-${sourceGroup.leadSourceName}-${typeGroup.typeName}`,
            period: periodLabel,
            source: sourceGroup.leadSourceName,
            typeName: typeGroup.typeName,
            contactId: contact.contactId,
            name: contact.name,
            phoneNumber: contact.phoneNumber,
            cityName: contact.cityName,
            stateName: contact.stateName,
            countryName: contact.countryName,
            leadSourceName: sourceGroup.leadSourceName,
            _year: periodObj.year,
            _month: periodObj.month ?? null,
          });
        });
      });
    });
  });
  return rows;
};

// ── Excel download helpers (month & year) ──────────────────────
export const downloadContactMonthExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("FromDate", dayjs(from).format("YYYY/MM/DD"));
  if (to) params.append("ToDate", dayjs(to).format("YYYY/MM/DD"));

  const response = await fetch(
    `${instance.defaults.baseURL}/ContactReport/download-monthwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Contact month-wise Excel download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "MonthWise_Contact_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

export const downloadContactYearExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("FromDate", dayjs(from).format("YYYY/MM/DD"));
  if (to) params.append("ToDate", dayjs(to).format("YYYY/MM/DD"));

  const response = await fetch(
    `${instance.defaults.baseURL}/ContactReport/download-yearwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Contact year-wise Excel download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "YearWise_Contact_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// ══════════════════════════════════════════════════════════════
// ── PUBLIC EXPORT: getContactReport
// ══════════════════════════════════════════════════════════════
export const getContactReport = async (
  industryId,
  reportType,
  fromDate,
  toDate,
  typeName,
  contactFilter,
  setModalData,
  setLoading,
  setShowActions,
  setTotalCount,
  setContactSummary,
  setIsNested,
  setContactColumnType,     // new — mirrors setLeadColumnType
  // server-side pagination params (datewise only)
  pageNumber = 1,
  pageSize = 100,
  setServerPagination       // new — setter for { total, pageNumber, pageSize }
) => {
  try {
    setLoading(true);
    setShowActions(false);

    let formattedFrom = fromDate || undefined;
    let formattedTo = toDate || undefined;

    if (reportType === "year") {
      if (fromDate) formattedFrom = `${dayjs(fromDate).year()}-01-01`;
      if (toDate) formattedTo = `${dayjs(toDate).year()}-12-31`;
    }
    if (reportType === "month") {
      if (fromDate) formattedFrom = dayjs(fromDate).startOf("month").format("YYYY-MM-DD");
      if (toDate) formattedTo = dayjs(toDate).endOf("month").format("YYYY-MM-DD");
    }

    let rows = [];
    let total = 0;
    let nested = false;

    // ── Day-wise — server-side paginated ──────────────────────
    if (reportType === "day") {
      const res = await instance.get("/ContactReport/datewise-pagination", {
        params: {
          IndustryId: industryId,
          FromDate: formattedFrom ? dayjs(formattedFrom).format("YYYY/MM/DD") : undefined,
          ToDate: formattedTo ? dayjs(formattedTo).format("YYYY/MM/DD") : undefined,
          ContactTypeName: typeName || undefined,
          PageNumber: pageNumber,
          PageSize: pageSize,
        },
      });
      const data = res.data;
      rows = data?.datas || [];

      // ✅ Temporary client-side filter until backend is fixed
      if (typeName) {
        rows = rows.filter(r => r.typeName === typeName);
      }

      total = rows.length;

      if (setServerPagination) {
        setServerPagination({ total, pageNumber, pageSize });
      }

      setContactSummary({ totalContacts: total });
    }

    // ── Month-wise ────────────────────────────────────────────
    else if (reportType === "month") {
      console.log("Month API Params:", {
        IndustryId: industryId,
        FromDate: formattedFrom,
        ToDate: formattedTo,
      });
      const res = await instance.get("/ContactReport/monthwise", {
        params: {
          IndustryId: industryId,
          FromDate: formattedFrom ? dayjs(formattedFrom).format("YYYY-MM-DD") : undefined, // ✅
          ToDate: formattedTo ? dayjs(formattedTo).format("YYYY-MM-DD") : undefined, // ✅
          typeName: typeName || undefined,
        },
      });
      const data = res.data;
      const rawPeriods = data?.datas || [];
      rows = flattenNestedContacts(rawPeriods);
      total = rows.length;
      setContactSummary({ totalContacts: total });
    }

    // ── Year-wise ─────────────────────────────────────────────
    else if (reportType === "year") {
      const res = await instance.get("/ContactReport/yearwise", {
        params: {
          IndustryId: industryId,
          FromDate: formattedFrom ? dayjs(formattedFrom).format("YYYY/MM/DD") : undefined,
          ToDate: formattedTo ? dayjs(formattedTo).format("YYYY/MM/DD") : undefined,
          typeName: typeName || undefined,
        },
      });
      const data = res.data;
      const rawPeriods = data?.datas || [];
      rows = flattenNestedContacts(rawPeriods);
      total = rows.length;

      setContactSummary({ totalContacts: total });
    }

    // ── Type / filter-wise ────────────────────────────────────
    else if (reportType === "type") {
      const res = await instance.get("/ContactReport/filterwise", {
        params: {
          IndustryId: industryId,
          ContactTypeName: typeName || undefined,
        },
      });
      const data = res.data;

      // Check if response is nested (has totalConvertedLeads / totalContacts with contactTypes)
      if (Array.isArray(data?.datas) && data.datas[0]?.totalConvertedLeads) {
        rows = data.datas;
        nested = true;
      } else {
        rows = data?.datas || [];
      }
      total = data?.count || 0;

      setContactSummary({
        totalContacts: total,
        totalSupplierCount: rows.filter(r => r.typeName === "Supplier").length,
        totalClientCount: rows.filter(r => r.typeName === "Client").length,
      });
    }

    setModalData(rows);
    setTotalCount(total);
    setIsNested(nested);
    if (setContactColumnType) setContactColumnType(reportType);
    setShowActions(true);

  } catch (err) {
    console.error("Contact report fetch failed:", err);
    setModalData([]);
    setTotalCount(0);
    setIsNested(false);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};