import dayjs from "dayjs";
import instance from "../../Axios";

// ── Month names ────────────────────────────────────────────────
const MONTH_NAMES = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const expenseColumns = [
  {
    title: "S.No",
    dataIndex: "sno",
    key: "sno",
    fixed:"left",
    render: (v) => v || "-",
  },
  {
    title: "Date",
    dataIndex: "expenseDate",
    key: "expenseDate",
    render: (v) => v || "-",
  },
  {
    title: "Title",
    dataIndex: "expenseTitle",
    key: "expenseTitle",
    render: (v) => v || "-",
  },
  {
    title: "Category",
    dataIndex: "expenseCategoryName",
    key: "expenseCategoryName",
    render: (v) => v || "-",
  },
  {
    title: "Employee",
    dataIndex: "employeeName",
    key: "employeeName",
    render: (v) => v || "-",
  },
  {
    title: "Role",
    dataIndex: "roleName",
    key: "roleName",
    render: (v) => v || "-",
  },
  {
    title: "Payment Mode",
    dataIndex: "paymentName",
    key: "paymentMode",
    render: (v) => v || "-",
  },
  {
    title: "Amount (₹)",
    dataIndex: "amount",
    key: "amount",
    render: (v) => v ?? "-",
  },
];

// ── Month-wise top-level columns ───────────────────────────────
export const expenseMonthColumns = [
  {
    title: "S.No",
    dataIndex: "sno",
    key: "sno",
    width: 60,
    render: (v) => v || "-",
  },
  {
    title: "Month",
    dataIndex: "monthName",
    key: "monthName",
    render: (v) => v || "-",
  },
  {
    title: "Year",
    dataIndex: "year",
    key: "year",
    width: 80,
    render: (v) => v || "-",
  },
  {
    title: "Category",
    dataIndex: "expenseCategoryName",
    key: "expenseCategoryName",
    render: (v) => v || "-",
  },
  {
    title: "No. of Expenses",
    dataIndex: "count",
    key: "count",
    width: 130,
    render: (v) => v ?? "-",
  },
  {
    title: "Category Amt (₹)",
    dataIndex: "totalAmount",
    key: "totalAmount",
    render: (v) => v ?? "-",
  },
  {
    title: "Cash",
    dataIndex: "cashCount",
    key: "cashCount",
    width: 80,
    render: (v) => v ?? "-",
  },
  {
    title: "UPI",
    dataIndex: "upiCount",
    key: "upiCount",
    width: 80,
    render: (v) => v ?? "-",
  },
  {
    title: "Card",
    dataIndex: "cardCount",
    key: "cardCount",
    width: 80,
    render: (v) => v ?? "-",
  },
];

// ── Month-wise expanded (individual expense) columns ───────────
export const expenseMonthExpandedColumns = [
  {
    title: "Employee",
    dataIndex: "employeeName",
    key: "employeeName",
    render: (v) => v || "-",
  },
  {
    title: "Amount (₹)",
    dataIndex: "amount",
    key: "amount",
    render: (v) => v ?? "-",
  },
  {
    title: "Payment Mode",
    dataIndex: "paymentMode",
    key: "paymentMode",
    render: (v) => v || "-",
  },
];

// ── Year-wise columns ──────────────────────────────────────────
export const expenseYearColumns = [
  {
    title: "S.No",
    dataIndex: "sno",
    key: "sno",
    width: 60,
    render: (v) => v || "-",
  },
  {
    title: "Year",
    dataIndex: "year",
    key: "year",
    width: 80,
    render: (v) => v || "-",
  },
  {
    title: "Category",
    dataIndex: "expenseCategoryName",
    key: "expenseCategoryName",
    render: (v) => v || "-",
  },
  {
    title: "No. of Expenses",
    dataIndex: "count",
    key: "count",
    width: 130,
    render: (v) => v ?? "-",
  },
  {
    title: "Category Amt (₹)",
    dataIndex: "totalAmount",
    key: "totalAmount",
    render: (v) => v ?? "-",
  },
  {
    title: "Cash",
    dataIndex: "cashCount",
    key: "cashCount",
    width: 80,
    render: (v) => v ?? "-",
  },
  {
    title: "UPI",
    dataIndex: "upiCount",
    key: "upiCount",
    width: 80,
    render: (v) => v ?? "-",
  },
  {
    title: "Card",
    dataIndex: "cardCount",
    key: "cardCount",
    width: 80,
    render: (v) => v ?? "-",
  },
];

// ── Date boundary helper ───────────────────────────────────────
const buildParams = (industryId, reportType, fromDate, toDate, expenseCategoryId) => {
  const params = { industryId };
  if (reportType === "year") {
    if (fromDate) params.fromDate = `${dayjs(fromDate).year()}-01-01`;
    if (toDate)   params.toDate   = `${dayjs(toDate).year()}-12-31`;
  } else if (reportType === "month") {
    if (fromDate) params.fromDate = dayjs(fromDate).startOf("month").format("YYYY-MM-DD");
    if (toDate)   params.toDate   = dayjs(toDate).endOf("month").format("YYYY-MM-DD");
  } else {
    if (fromDate) params.fromDate = fromDate;
    if (toDate)   params.toDate   = toDate;
  }
  if (expenseCategoryId) params.expenseCategoryId = expenseCategoryId;
  return params;
};

// ── Transform month/year API response → flat expandable rows ──
//
//  API shape:
//  [{ year, month, paymentModeCounts:[{paymentMode,count}], categories:[{
//       expenseCategoryId, expenseCategoryName, count, totalAmount,
//       datas:[{ expenseId, employeeId, employeeName, amount, paymentMode }]
//  }]}]
//
//  Output: one row per (period × category), with .children = individual expenses
//
export const transformExpenseMonthYear = (raw = [], reportType = "month") => {
  let sno = 0;
  const rows = [];

  raw.forEach((period) => {
    const { year, month, paymentModeCounts = [], categories = [] } = period;

    // build payment-mode lookup for this period
    const pmLookup = {};
    paymentModeCounts.forEach(({ paymentMode, count }) => {
      pmLookup[paymentMode] = count;
    });

    const periodLabel =
      reportType === "year"
        ? String(year)
        : `${MONTH_NAMES[month] || month} ${year}`;

    categories.forEach((cat) => {
      sno += 1;

      // count payment modes among this category's own datas
      const catPm = {};
      (cat.datas || []).forEach(({ paymentMode }) => {
        catPm[paymentMode] = (catPm[paymentMode] || 0) + 1;
      });

      const row = {
        key:                 `${year}-${month}-${cat.expenseCategoryId}`,
        sno,
        year,
        month,
        monthName:           reportType === "year" ? undefined : (MONTH_NAMES[month] || month),
        periodLabel,
        expenseCategoryId:   cat.expenseCategoryId,
        expenseCategoryName: cat.expenseCategoryName,
        count:               cat.count,
        totalAmount:         cat.totalAmount,
        cashCount:           catPm["Cash"]  ?? 0,
        upiCount:            catPm["UPI"]   ?? 0,
        cardCount:           catPm["Card"]  ?? 0,
        // individual expense entries for the expanded sub-table
        expenseDatas:        cat.datas || [],
      };

      rows.push(row);
    });
  });

  return rows;
};

// ── Day-wise ───────────────────────────────────────────────────
export const getExpenseDayReport = (
  industryId, fromDate, toDate, expenseCategoryId,
  setModalData, setLoading, setShowActions,
  setTotalCount, setExpenseSummary, setExpenseColumnType, setTotalExpenseAmount
) => {
  setLoading(true);
  setShowActions(false);
  const params = buildParams(industryId, "day", fromDate, toDate, expenseCategoryId);
  instance
    .get("/reports/expense/datewise", { params })
    .then((res) => {
      const raw   = res.data?.datas             ?? [];
      const total = res.data?.totalExpenseAmount ?? 0;
      
      const data  = raw.map((item, idx) => ({
        ...item,
        sno:         idx + 1,
        expenseDate: item.expenseDate ? dayjs(item.expenseDate).format("DD/MM/YYYY") : "",
        
      }));
      setModalData(data);
      setTotalExpenseAmount(total);
      setTotalCount(res.data?.count ?? data.length);
      setExpenseSummary({ "Total Amount": total });
      if (setExpenseColumnType) setExpenseColumnType("day");
      setShowActions(true);
    })
    .catch(() => { setModalData([]); setShowActions(true); })
    .finally(() => setLoading(false));
};

// ── Month-wise ─────────────────────────────────────────────────
export const getExpenseMonthReport = (
  industryId, fromDate, toDate, expenseCategoryId,
  setModalData, setLoading, setShowActions,
  setTotalCount, setExpenseSummary, setExpenseColumnType,
) => {
  setLoading(true);
  setShowActions(false);
  const params = buildParams(industryId, "month", fromDate, toDate, expenseCategoryId);
  instance
    .get("/reports/expense/monthwise", { params })
    .then((res) => {
      const raw  = res.data?.datas ?? [];
      const data = transformExpenseMonthYear(raw, "month");
      const totalAmt = data.reduce((s, r) => s + (r.totalAmount ?? 0), 0);
      setModalData(data);
      const totalExpenses = data.reduce((s, r) => s + (r.count ?? 0), 0);
      setTotalCount(totalExpenses);
      setExpenseSummary({ "Total Amount": totalAmt });
      if (setExpenseColumnType) setExpenseColumnType("month");
      setShowActions(true);
    })
    .catch(() => { setModalData([]); setShowActions(true); })
    .finally(() => setLoading(false));
};

// ── Year-wise ──────────────────────────────────────────────────
export const getExpenseYearReport = (
  industryId, fromDate, toDate, expenseCategoryId,
  setModalData, setLoading, setShowActions,
  setTotalCount, setExpenseSummary, setExpenseColumnType,
) => {
  setLoading(true);
  setShowActions(false);
  const params = buildParams(industryId, "year", fromDate, toDate, expenseCategoryId);
  instance
    .get("/reports/expense/yearwise", { params })
    .then((res) => {
      const raw  = res.data?.datas ?? [];
      const data = transformExpenseMonthYear(raw, "year");
      const totalAmt = data.reduce((s, r) => s + (r.totalAmount ?? 0), 0);
      setModalData(data);
      const totalExpenses = data.reduce((s, r) => s + (r.count ?? 0), 0);
      setTotalCount(totalExpenses);
      setExpenseSummary({ "Total Amount": totalAmt });
      if (setExpenseColumnType) setExpenseColumnType("year");
      setShowActions(true);
    })
    .catch(() => { setModalData([]); setShowActions(true); })
    .finally(() => setLoading(false));
};

// ── Month-wise Excel download ──────────────────────────────────
export const downloadExpenseMonthExcel = async (industryId, fromDate, toDate, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (fromDate) params.append("FromDate", dayjs(fromDate).format("YYYY/MM/DD"));
  if (toDate)   params.append("ToDate",   dayjs(toDate).format("YYYY/MM/DD"));
  const response = await fetch(
    `${instance.defaults.baseURL}/reports/expense/monthwise/download?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Expense month-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "MonthWise_Expense_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// ── Year-wise Excel download ───────────────────────────────────
export const downloadExpenseYearExcel = async (industryId, fromDate, toDate, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (fromDate) params.append("FromDate", dayjs(fromDate).format("YYYY/MM/DD"));
  if (toDate)   params.append("ToDate",   dayjs(toDate).format("YYYY/MM/DD"));
  const response = await fetch(
    `${instance.defaults.baseURL}/reports/expense/yearwise/download?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Expense year-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "YearWise_Expense_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};