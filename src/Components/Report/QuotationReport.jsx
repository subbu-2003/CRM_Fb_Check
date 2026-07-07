import dayjs from "dayjs";
import { Tag } from "antd";
import instance from "../../Axios";

// ── Status pill colors ─────────────────────────────────────────
const STATUS_BG  = { pending: "#fff7ed", completed: "#f0fdf4", cancelled: "#fef2f2", approved: "#eff6ff" };
const STATUS_TXT = { pending: "#c2410c", completed: "#15803d", cancelled: "#dc2626", approved: "#1d4ed8" };
const STATUS_BDR = { pending: "#fed7aa", completed: "#bbf7d0", cancelled: "#fecaca", approved: "#bfdbfe" };

// ── Day / Status Columns ───────────────────────────────────────
export const quotationColumns = [
  { title: "S.No",           key: "sno",    fixed:"left",          width: 60, render: (_, __, i) => i + 1 },
  { title: "Quotation No",   dataIndex: "quotationNumber", key: "quotationNumber",  render: v => v || "—" },
  { title: "Name",           dataIndex: "name",            key: "name",             render: v => v || "—" },
  { title: "Phone",          dataIndex: "phoneNumber",     key: "phoneNumber",      render: v => v || "—" },
  { title: "Status",         dataIndex: "statusName",      key: "statusName",       render: v => v ? <Tag color="blue">{v}</Tag> : "—" },
  { title: "Quotation Date", dataIndex: "quotationDate",   key: "quotationDate",    render: v => v ? dayjs(v).format("DD/MM/YYYY") : "—" },
  { title: "Valid Till",     dataIndex: "validTill",       key: "validTill",        render: v => v ? dayjs(v).format("DD/MM/YYYY") : "—" },
  { title: "Sub Total",      dataIndex: "subTotal",        key: "subTotal",         render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Discount",       dataIndex: "discount",        key: "discount",         render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "GST",            dataIndex: "gst",             key: "gst",              render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Total",          dataIndex: "totalAmount",     key: "totalAmount",      render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Items",          dataIndex: "totalItems",      key: "totalItems",       render: v => v ?? "—" },
  { title: "Active",         dataIndex: "isActive",        key: "isActive",         render: v => v ? <Tag color="green">Active</Tag> : <Tag color="red">Inactive</Tag> },
];

// ── Month Columns ──────────────────────────────────────────────
export const quotationMonthColumns = [
  { title: "S.No",              key: "sno",                        width: 60, render: (_, __, i) => i + 1 },
  { title: "Year",              dataIndex: "year",                 key: "year",                 render: v => v ?? "—" },
  { title: "Month",             dataIndex: "month",                key: "month",                render: v => v ? dayjs().month(v - 1).format("MMMM") : "—" },
  { title: "Total Quotations",  dataIndex: "totalQuotations",      key: "totalQuotations",      render: v => v ?? 0 },
  { title: "Total Items",       dataIndex: "totalItems",           key: "totalItems",           render: v => v ?? 0 },
  { title: "Sub Total",         dataIndex: "totalSubTotal",        key: "totalSubTotal",        render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Total Amount",      dataIndex: "totalAmount",          key: "totalAmount",          render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Discount",          dataIndex: "totalDiscount",        key: "totalDiscount",        render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "GST",               dataIndex: "totalGst",             key: "totalGst",             render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Avg Amount",        dataIndex: "averageAmount",        key: "averageAmount",        render: v => v != null ? `₹${Number(v).toFixed(2)}` : "—" },
];

// ── Year Columns ───────────────────────────────────────────────
export const quotationYearColumns = [
  { title: "S.No",              key: "sno",                        width: 60, render: (_, __, i) => i + 1 },
  { title: "Year",              dataIndex: "year",                 key: "year",                 render: v => v ?? "—" },
  { title: "Total Quotations",  dataIndex: "totalQuotations",      key: "totalQuotations",      render: v => v ?? 0 },
  { title: "Total Items",       dataIndex: "totalItems",           key: "totalItems",           render: v => v ?? 0 },
  { title: "Sub Total",         dataIndex: "totalSubTotal",        key: "totalSubTotal",        render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Total Amount",      dataIndex: "totalAmount",          key: "totalAmount",          render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Discount",          dataIndex: "totalDiscount",        key: "totalDiscount",        render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "GST",               dataIndex: "totalGst",             key: "totalGst",             render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Net Amount",        dataIndex: "totalNetAmount",       key: "totalNetAmount",       render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
];

// ══════════════════════════════════════════════════════════════
// QuotationExpandedRow
// Shows: Status Counts (with nested quotation list) + Top Products
// ══════════════════════════════════════════════════════════════
export const QuotationExpandedRow = (record) => {
  const statusCounts = record.quotationStatusCounts || [];
  const topProducts  = record.topProducts           || [];

  const headerStyle = {
    background: "#1d2b5f",
    color: "#fff",
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    padding: "9px 16px",
  };

  const subHeaderStyle = {
    background: "#1d2b5f",
    color: "#e2e8f0",
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    padding: "7px 16px",
  };

  return (
    <div style={{ padding: "0 48px 20px 64px" }}>

      {/* ── Status Counts Section ── */}
      {statusCounts.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>📋</span>
            <span style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>Status Summary</span>
          </div>

          {statusCounts.map((statusGroup, sgi) => {
            const key = statusGroup.statusName?.toLowerCase() || "unknown";
            const bg  = STATUS_BG[key]  || "#f8fafc";
            const txt = STATUS_TXT[key] || "#374151";
            const bdr = STATUS_BDR[key] || "#e2e8f0";

            return (
              <div key={sgi} style={{
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                overflow: "hidden",
                marginBottom: 12,
                boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
              }}>
                {/* Status group header */}
                {/* <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 16px",
                  background: "#1d2b5f",
                  borderBottom: "1px solid #e2e8f0",
                }}>
                  <span style={{
                    display: "inline-block",
                    padding: "3px 12px",
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 700,
                    background: bg,
                    color: txt,
                    border: `1px solid ${bdr}`,
                    textTransform: "capitalize",
                    letterSpacing: "0.03em",
                  }}>
                    {statusGroup.statusName}
                  </span>
                  <span style={{ fontSize: 12, color: "#cbd5e1" }}>
                    {statusGroup.count} quotation{statusGroup.count !== 1 ? "s" : ""}
                  </span>
                </div> */}

                {/* Quotation rows */}
                {(statusGroup.datas || []).length > 0 && (
                  <>
                    {/* Sub-table header */}
                    <div style={{
                      display: "grid",
                      gridTemplateColumns: "2fr 1.5fr 1fr 1fr 1fr 1fr",
                      gap: 8,
                      ...subHeaderStyle,
                    }}>
                      {["Quotation No", "Contact", "Sub Total", "Discount", "GST", "Total"].map(h => (
                        <span key={h}>{h}</span>
                      ))}
                    </div>

                    {(statusGroup.datas || []).map((q, qi) => (
                      <div key={q.quotationId ?? qi} style={{
                        display: "grid",
                        gridTemplateColumns: "2fr 1.5fr 1fr 1fr 1fr 1fr",
                        gap: 8,
                        padding: "9px 16px",
                        background: qi % 2 === 0 ? "#ffffff" : "#f8fafc",
                        borderBottom: "1px solid #f1f5f9",
                        alignItems: "center",
                        fontSize: 13,
                      }}>
                        <span style={{ fontWeight: 600, color: "#1e40af" }}>
                          {q.quotationNumber || "—"}
                        </span>
                        <span style={{ color: "#374151" }}>
                          {q.contactName || <span style={{ color: "#9ca3af", fontStyle: "italic" }}>—</span>}
                        </span>
                        <span style={{ color: "#374151" }}>
                          {q.subTotal != null ? `₹${Number(q.subTotal).toLocaleString("en-IN")}` : "—"}
                        </span>
                        <span style={{ color: "#374151" }}>
                          {q.discount != null ? `₹${Number(q.discount).toLocaleString("en-IN")}` : "—"}
                        </span>
                        <span style={{ color: "#374151" }}>
                          {q.gst != null ? `₹${Number(q.gst).toLocaleString("en-IN")}` : "—"}
                        </span>
                        <span style={{ fontWeight: 700, color: "#15803d" }}>
                          {q.totalAmount != null ? `₹${Number(q.totalAmount).toLocaleString("en-IN")}` : "—"}
                        </span>
                      </div>
                    ))}

                    {/* Group total footer */}
                    <div style={{
                      display: "grid",
                      gridTemplateColumns: "2fr 1.5fr 1fr 1fr 1fr 1fr",
                      gap: 8,
                      padding: "9px 16px",
                      background: "#f1f5f9",
                      borderTop: "1px solid #e2e8f0",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#475569",
                    }}>
                      <span style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
                        {statusGroup.count} {statusGroup.count === 1 ? "record" : "records"}
                      </span>
                      <span />
                      <span style={{ color: "#1e40af" }}>
                        ₹{(statusGroup.datas || []).reduce((s, q) => s + (q.subTotal || 0), 0).toLocaleString("en-IN")}
                      </span>
                      <span style={{ color: "#1e40af" }}>
                        ₹{(statusGroup.datas || []).reduce((s, q) => s + (q.discount || 0), 0).toLocaleString("en-IN")}
                      </span>
                      <span style={{ color: "#1e40af" }}>
                        ₹{(statusGroup.datas || []).reduce((s, q) => s + (q.gst || 0), 0).toLocaleString("en-IN")}
                      </span>
                      <span style={{ fontSize: 14, color: "#1e40af" }}>
                        ₹{(statusGroup.datas || []).reduce((s, q) => s + (q.totalAmount || 0), 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Top Products Section ── */}
      {topProducts.length > 0 && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>📦</span>
            <span style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>Top Products</span>
          </div>

          <div style={{
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            overflow: "hidden",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}>
            {/* Header */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "3fr 1fr 1fr 1fr",
              gap: 8,
              ...headerStyle,
            }}>
              {["Product Name", "Total Quotations", "Total Qty", "Amount (₹)"].map(h => (
                <span key={h}>{h}</span>
              ))}
            </div>

            {topProducts.map((p, pi) => (
              <div key={p.productId ?? pi} style={{
                display: "grid",
                gridTemplateColumns: "3fr 1fr 1fr 1fr",
                gap: 8,
                padding: "10px 16px",
                background: pi % 2 === 0 ? "#ffffff" : "#f8fafc",
                borderBottom: "1px solid #f1f5f9",
                alignItems: "center",
                fontSize: 13,
              }}>
                <span style={{ fontWeight: 500, color: "#1f2937" }}>
                  {p.productName || <span style={{ color: "#9ca3af", fontStyle: "italic" }}>—</span>}
                </span>
                <span style={{ color: "#374151", textAlign: "center" }}>
                  {p.totalQuotations ?? "—"}
                </span>
                <span style={{ color: "#374151", textAlign: "center" }}>
                  {p.totalQuantity != null ? Number(p.totalQuantity).toLocaleString("en-IN") : "—"}
                </span>
                <span style={{ fontWeight: 700, color: "#111827" }}>
                  {p.totalAmount != null ? `₹${Number(p.totalAmount).toLocaleString("en-IN")}` : "—"}
                </span>
              </div>
            ))}

            {/* Footer */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "3fr 1fr 1fr 1fr",
              gap: 8,
              padding: "9px 16px",
              background: "#f1f5f9",
              borderTop: "1px solid #e2e8f0",
              fontSize: 12,
              fontWeight: 700,
              color: "#475569",
            }}>
              <span style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {topProducts.length} product{topProducts.length !== 1 ? "s" : ""}
              </span>
              <span style={{ color: "#1e40af", textAlign: "center" }}>
                {topProducts.reduce((s, p) => s + (p.totalQuotations || 0), 0)}
              </span>
              <span style={{ color: "#1e40af", textAlign: "center" }}>
                {topProducts.reduce((s, p) => s + (p.totalQuantity || 0), 0).toLocaleString("en-IN")}
              </span>
              <span style={{ fontSize: 14, color: "#1e40af" }}>
                ₹{topProducts.reduce((s, p) => s + (p.totalAmount || 0), 0).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Expandable config (mirrors purchaseExpandableConfig) ───────
export const quotationExpandableConfig = {
  expandedRowRender: QuotationExpandedRow,
  showExpandColumn: false,
  expandIcon: () => null,
  expandRowByClick: false,
  rowExpandable: (record) =>
    (Array.isArray(record.quotationStatusCounts) && record.quotationStatusCounts.length > 0) ||
    (Array.isArray(record.topProducts)           && record.topProducts.length > 0),
};

// ── Excel download helpers ─────────────────────────────────────
export const downloadQuotationMonthExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("FromDate", from instanceof Object ? from.format("YYYY/MM/DD") : from);
  if (to)   params.append("ToDate",   to   instanceof Object ? to.format("YYYY/MM/DD")   : to);
  const response = await fetch(
    `${instance.defaults.baseURL}/reports/quotations/monthwise/excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Quotation month-wise Excel download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href     = URL.createObjectURL(blob);
  link.download = `${label || "MonthWise_Quotation_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

export const downloadQuotationYearExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ IndustryId: industryId });
  if (from) params.append("FromDate", from instanceof Object ? from.format("YYYY/MM/DD") : from);
  if (to)   params.append("ToDate",   to   instanceof Object ? to.format("YYYY/MM/DD")   : to);
  const response = await fetch(
    `${instance.defaults.baseURL}/reports/quotations/yearwise/excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Quotation year-wise Excel download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href     = URL.createObjectURL(blob);
  link.download = `${label || "YearWise_Quotation_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// ── Fetch Function ─────────────────────────────────────────────
export const getQuotationReport = async (
  industryId, fromDate, toDate, period, statusName,
  activeFilter, search,
  setModalData, setLoading, setShowActions, setTotalCount, setQuotationSummary,
  setQuotationColumnType
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const params = {
      industryId: industryId || undefined,
      fromDate:   fromDate   || undefined,
      toDate:     toDate     || undefined,
    };

    let url = "";

    if (period === "month") {
      url = `/reports/quotations/monthwise`;
    } else if (period === "year") {
      url = `/reports/quotations/yearwise`;
    } else {
      url = `/reports/quotations/datewise`;
      if (statusName)           params.statusName = statusName;
      if (activeFilter != null) params.isActive   = activeFilter;
      if (search)               params.search     = search;
    }

    const res  = await instance.get(url, { params });
    const data = res.data;

    // For month/year: keep full objects (with quotationStatusCounts + topProducts)
    // For day: use datas array as-is
    setModalData(data.datas || []);
    setTotalCount(data.count || 0);

    // ── Column type switch ──
    if (setQuotationColumnType) {
      if (period === "month")     setQuotationColumnType("month");
      else if (period === "year") setQuotationColumnType("year");
      else                        setQuotationColumnType("day");
    }

    // ── Summary ──

    
    if (period === "month") {
      const totals = (data.datas || []).reduce(
        (acc, row) => ({
          totalAmount:   acc.totalAmount   + (row.totalAmount   || 0),
          totalItems:    acc.totalItems    + (row.totalItems    || 0),
          totalDiscount: acc.totalDiscount + (row.totalDiscount || 0),
          totalGst:      acc.totalGst      + (row.totalGst      || 0),
        }),
        { totalAmount: 0, totalItems: 0, totalDiscount: 0, totalGst: 0 }
      );
      setQuotationSummary({
        "Total Amt":   totals.totalAmount,
        "Total Items": totals.totalItems,
        "Discount":    totals.totalDiscount,
        "GST":         totals.totalGst,
      });
    } else if (period === "year") {
      const totals = (data.datas || []).reduce(
        (acc, row) => ({
          totalAmount:    acc.totalAmount    + (row.totalAmount    || 0),
          totalItems:     acc.totalItems     + (row.totalItems     || 0),
          totalDiscount:  acc.totalDiscount  + (row.totalDiscount  || 0),
          totalNetAmount: acc.totalNetAmount + (row.totalNetAmount || 0),
        }),
        { totalAmount: 0, totalItems: 0, totalDiscount: 0, totalNetAmount: 0 }
      );
      setQuotationSummary({
        "Net Amt":     totals.totalNetAmount,
        "Total Amt":   totals.totalAmount,
        "Total Items": totals.totalItems,
        "Discount":    totals.totalDiscount,
      });
    }  else if (period === "day") {
      // ✅ only one place sets day summary — no overwrite
      setQuotationSummary({ totalAmount: data.totalAmount ?? 0 });
    }

    setShowActions(true);
  } catch (err) {
    console.error("Quotation report fetch failed:", err);
    setShowActions(true);
  } finally {
    setLoading(false);
  }
};