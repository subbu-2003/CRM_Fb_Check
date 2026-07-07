import dayjs from "dayjs";
import { Table, Typography } from "antd";
import instance from "../../Axios";

const { Text } = Typography;

// ── Shared header row style — matches the dark navy used by Main ──
const darkHeaderRow = () => ({
  style: {
    background: "#1d3557",
  },
});

// ── Day-wise columns (/datewise) ──────────────────────────────
export const purchaseOrderColumns = [
  { title: "S.No",          key: "sno",     fixed:"left",        render: (_, __, i) => i + 1, width: 60 },
  { title: "Purchase No",   dataIndex: "purchaseNumber", key: "purchaseNumber",  render: v => v || "—" },
  { title: "Invoice No",    dataIndex: "invoiceNumber",  key: "invoiceNumber",   render: v => v || "—" },
  { title: "Supplier Name", dataIndex: "name",           key: "name",            render: v => v || "—" },
  { title: "Phone",         dataIndex: "phoneNumber",    key: "phoneNumber",     render: v => v || "—" },
  { title: "Purchase Date", dataIndex: "purchaseDate",   key: "purchaseDate",
    render: v => v ? dayjs(v).format("DD/MM/YYYY") : "—" },
  { title: "Total Items",   dataIndex: "totalItems",     key: "totalItems",      render: v => v ?? "—" },
  { title: "Total Qty",     dataIndex: "totalQty",       key: "totalQty",        render: v => v ?? "—" },
  { title: "Total Amt (₹)", dataIndex: "totalAmount",    key: "totalAmount",     render: v => v ?? "—" },
  { title: "Discount",      dataIndex: "discount",       key: "discount",        render: v => v ?? "—" },
  { title: "GST Amount",    dataIndex: "gstAmount",      key: "gstAmount",       render: v => v ?? "—" },
];

// ── Month-wise columns (/monthwise) ───────────────────────────
export const purchaseMonthColumns = [
  { title: "S.No",               key: "sno",                    render: (_, __, i) => i + 1, width: 60 },
  { title: "Month",              dataIndex: "month",            key: "month",
    render: v => v ? dayjs().month(v - 1).format("MMMM") : "—" },
  { title: "Year",               dataIndex: "year",             key: "year",                  render: v => v ?? "—" },
  { title: "Total Purchases",    dataIndex: "totalPurchases",   key: "totalPurchases",        render: v => v ?? "—" },
  { title: "Total Items",        dataIndex: "totalItems",       key: "totalItems",            render: v => v ?? "—" },
  { title: "Total Qty",          dataIndex: "totalQty",         key: "totalQty",              render: v => v ?? "—" },
  { title: "Purchase Amt (₹)",   dataIndex: "totalAmount",      key: "totalAmount",           render: v => v ?? "—" },
  { title: "Total Discount",     dataIndex: "totalDiscount",    key: "totalDiscount",         render: v => v ?? "—" },
  { title: "Total GST",          dataIndex: "totalGST",         key: "totalGST",              render: v => v ?? "—" },
  { title: "Net Amount (₹)",     dataIndex: "totalNetAmount",   key: "totalNetAmount",        render: v => v ?? "—" },
];

// ── Year-wise columns (/yearwise) ─────────────────────────────
export const purchaseYearColumns = [
  { title: "S.No",               key: "sno",                    render: (_, __, i) => i + 1, width: 60 },
  { title: "Year",               dataIndex: "year",             key: "year",                  render: v => v ?? "—" },
  { title: "Total Purchases",    dataIndex: "totalPurchases",   key: "totalPurchases",        render: v => v ?? "—" },
  { title: "Total Items",        dataIndex: "totalItems",       key: "totalItems",            render: v => v ?? "—" },
  { title: "Total Qty",          dataIndex: "totalQty",         key: "totalQty",              render: v => v ?? "—" },
  { title: "Purchase Amt (₹)",   dataIndex: "totalPurchaseAmount", key: "totalPurchaseAmount", render: v => v ?? "—" },
  { title: "Total Discount",     dataIndex: "totalDiscount",    key: "totalDiscount",         render: v => v ?? "—" },
  { title: "Total GST",          dataIndex: "totalGST",         key: "totalGST",              render: v => v ?? "—" },
  { title: "Net Amount (₹)",     dataIndex: "totalNetAmount",   key: "totalNetAmount",        render: v => v ?? "—" },
];

// ══════════════════════════════════════════════════════════════
// Expanded row renderer — Supplier Summary, Top Products, Daily Trend
// ══════════════════════════════════════════════════════════════
const HEADER_BG    = "#1d2b5f";
const HEADER_COLOR = "#ffffff";

const SubTableHeader = ({ cols }) => (
  <div style={{
    display: "grid",
    gridTemplateColumns: cols.map(() => "1fr").join(" "),
    background: HEADER_BG,
    padding: "9px 18px",
    gap: 8,
  }}>
    {cols.map(h => (
      <span key={h} style={{
        color: HEADER_COLOR, fontSize: 12, fontWeight: 600,
        letterSpacing: "0.04em", textTransform: "uppercase",
      }}>{h}</span>
    ))}
  </div>
);

const cardStyle = {
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  overflow: "hidden",
  boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
  marginBottom: 16,
};

const rowStyle = (idx, cols) => ({
  display: "grid",
  gridTemplateColumns: cols.map(() => "1fr").join(" "),
  padding: "10px 18px",
  gap: 8,
  background: idx % 2 === 0 ? "#ffffff" : "#f8fafc",
  borderBottom: "1px solid #f1f5f9",
  alignItems: "center",
  fontSize: 13,
  color: "#1f2937",
});

const sectionTitle = (icon, label) => (
  <div style={{
    fontWeight: 700, fontSize: 14, color: "#1e3a5f",
    padding: "12px 0 8px 0", display: "flex", alignItems: "center", gap: 6,
  }}>
    <span>{icon}</span> {label}
  </div>
);

export const PurchaseExpandedRow = (record) => {
  const hasSuppliers = Array.isArray(record.supplierSummary) && record.supplierSummary.length > 0;
  const hasProducts  = Array.isArray(record.topProducts)     && record.topProducts.length  > 0;
  const hasTrend     = Array.isArray(record.dailyTrend)      && record.dailyTrend.length   > 0;

  if (!hasSuppliers && !hasProducts && !hasTrend) {
    return (
      <div style={{ padding: "16px 48px", color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>
        No additional details available.
      </div>
    );
  }

  return (
    <div style={{ padding: "0 48px 16px 64px" }}>

      {/* ── Supplier Summary ── */}
      {hasSuppliers && (
        <div>
          {sectionTitle("🏭", "Supplier Summary")}
          <div style={cardStyle}>
            <SubTableHeader cols={["Supplier Name", "Amount (₹)", "GST (₹)"]} />
            {record.supplierSummary.map((s, idx) => (
              <div key={idx} style={{ ...rowStyle(idx, ["1fr", "1fr", "1fr"]) }}>
                <span style={{ fontWeight: 600, color: "#1d4ed8" }}>{s.supplierName || "—"}</span>
                <span style={{ fontWeight: 700, color: "#15803d" }}>
                  {s.totalAmount != null ? `₹${Number(s.totalAmount).toLocaleString("en-IN")}` : "—"}
                </span>
                <span>{s.totalGST != null ? `₹${Number(s.totalGST).toLocaleString("en-IN")}` : "—"}</span>
              </div>
            ))}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr 1fr",
              padding: "9px 18px", background: "#f1f5f9",
              borderTop: "1px solid #e2e8f0", gap: 8,
            }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {record.supplierSummary.length} supplier{record.supplierSummary.length !== 1 ? "s" : ""}
              </span>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#1e40af" }}>
                ₹{record.supplierSummary.reduce((s, r) => s + (r.totalAmount || 0), 0).toLocaleString("en-IN")}
              </span>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#1e40af" }}>
                ₹{record.supplierSummary.reduce((s, r) => s + (r.totalGST || 0), 0).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── Top Products ── */}
      {hasProducts && (
        <div>
          {sectionTitle("Top Products")}
          <div style={cardStyle}>
            <SubTableHeader cols={["Product Name", "Total Qty", "Amount (₹)", "Expiry Date"]} />
            {record.topProducts.map((p, idx) => (
              <div key={idx} style={{ ...rowStyle(idx, ["1fr", "1fr", "1fr", "1fr"]) }}>
                <span style={{ fontWeight: 600 }}>{p.productName || "—"}</span>
                <span style={{  }}>{p.totalQty ?? "—"}</span>
                <span style={{ fontWeight: 700, color: "#15803d" }}>
                  {p.totalAmount != null ? `₹${Number(p.totalAmount).toLocaleString("en-IN")}` : "—"}
                </span>
                <span>{p.expiryDate ? dayjs(p.expiryDate).format("DD/MM/YYYY") : "—"}</span>
              </div>
            ))}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr",
              padding: "9px 18px", background: "#f1f5f9",
              borderTop: "1px solid #e2e8f0", gap: 8,
            }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {record.topProducts.length} product{record.topProducts.length !== 1 ? "s" : ""}
              </span>
              <span />
              <span style={{ fontSize: 13, fontWeight: 800, color: "#1e40af" }}>
                ₹{record.topProducts.reduce((s, p) => s + (p.totalAmount || 0), 0).toLocaleString("en-IN")}
              </span>
              <span />
            </div>
          </div>
        </div>
      )}

      {/* ── Daily Purchase Trend ── */}
      {hasTrend && (
        <div>
          {sectionTitle("📈", "Daily Purchase Trend")}
          <div style={cardStyle}>
            <SubTableHeader cols={["Date", "Amount (₹)"]} />
            {record.dailyTrend.map((d, idx) => (
              <div key={idx} style={{ ...rowStyle(idx, ["1fr", "1fr"]) }}>
                <span>{d.day ? dayjs(d.day).format("DD/MM/YYYY") : "—"}</span>
                <span style={{ fontWeight: 700, color: "#15803d" }}>
                  {d.amount != null ? `₹${Number(d.amount).toLocaleString("en-IN")}` : "—"}
                </span>
              </div>
            ))}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr",
              padding: "9px 18px", background: "#f1f5f9",
              borderTop: "1px solid #e2e8f0", gap: 8,
            }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {record.dailyTrend.length} day{record.dailyTrend.length !== 1 ? "s" : ""}
              </span>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#1e40af" }}>
                ₹{record.dailyTrend.reduce((s, d) => s + (d.amount || 0), 0).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// expandableConfig — auto-expands all rows, hides the +/- toggle
// ══════════════════════════════════════════════════════════════
export const purchaseExpandableConfig = (dataSource) => ({
  expandedRowRender: PurchaseExpandedRow,
  defaultExpandedRowKeys: (dataSource || []).map((_, i) => i),
  expandIcon: () => null,
  expandRowByClick: false,
  showExpandColumn: false,
});

// ══════════════════════════════════════════════════════════════
// Excel download helpers for month-wise and year-wise
// ══════════════════════════════════════════════════════════════
export const downloadPurchaseMonthExcel = async (industryId, fromDate, toDate, label) => {
  const params = new URLSearchParams({ industryId });
  if (fromDate) params.append("fromDate", dayjs(fromDate).startOf("month").format("YYYY/MM/DD"));
  if (toDate)   params.append("toDate",   dayjs(toDate).endOf("month").format("YYYY/MM/DD"));

  const response = await fetch(
    `${instance.defaults.baseURL}/PurchaseReport/download-monthwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Purchase month-wise Excel download failed");

  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "MonthWise_Purchase_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

export const downloadPurchaseYearExcel = async (industryId, fromDate, toDate, label) => {
  const params = new URLSearchParams({ industryId });
  if (fromDate) params.append("fromDate", `${dayjs(fromDate).year()}/01/01`);
  if (toDate)   params.append("toDate",   `${dayjs(toDate).year()}/12/31`);

  const response = await fetch(
    `${instance.defaults.baseURL}/PurchaseReport/download-yearwise-excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Purchase year-wise Excel download failed");

  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "YearWise_Purchase_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// ── Fetch Function ─────────────────────────────────────────────
export const getPurchaseReport = async (
  industryId, reportType, fromDate, toDate, contactType,
  setModalData, setLoading, setShowActions, setTotalCount, setPurchaseSummary,
  setPurchaseColumnType
) => {
  try {
    setLoading(true);
    setShowActions(false);

    const endpointMap = {
      day:   "/PurchaseReport/datewise",
      month: "/PurchaseReport/monthwise",
      year:  "/PurchaseReport/yearwise",
      type:  "/PurchaseReport/datewise",
    };
    const endpoint = endpointMap[reportType];
    if (!endpoint) { console.warn("Unknown reportType:", reportType); return; }

    const params = { industryId };

    if (reportType === "year") {
      if (fromDate) params.fromDate = `${dayjs(fromDate).year()}-01-01`;
      if (toDate)   params.toDate   = `${dayjs(toDate).year()}-12-31`;
    } else if (reportType === "month") {
      if (fromDate) params.fromDate = dayjs(fromDate).startOf("month").format("YYYY-MM-DD");
      if (toDate)   params.toDate   = dayjs(toDate).endOf("month").format("YYYY-MM-DD");
    } else {
      if (fromDate)
        params.fromDate = dayjs(fromDate).format("YYYY-MM-DD");

      if (toDate)
        params.toDate = dayjs(toDate).format("YYYY-MM-DD");
    }

    if (contactType) params.contactType = contactType;

    console.log("Endpoint:", endpoint);
    console.log("Params:", params);

    const res  = await instance.get(endpoint, { params });
    const data = res.data;

    const rows  = Array.isArray(data?.datas) ? data.datas : [];
    const count = data?.count ?? rows.length;

    setModalData(rows);
    setTotalCount(count);
    setPurchaseSummary({ totalAmount: data?.totalAmount ?? 0 });

    if (setPurchaseColumnType) {
      if (reportType === "month") setPurchaseColumnType("month");
      else if (reportType === "year") setPurchaseColumnType("year");
      else setPurchaseColumnType("day");
    }

    setShowActions(true);
  } catch (err) {
    console.error("Purchase report fetch failed:", err);
  } finally {
    setLoading(false);
  }
};