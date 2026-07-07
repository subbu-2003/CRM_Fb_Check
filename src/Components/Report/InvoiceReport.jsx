import dayjs from "dayjs";
import { Tag } from "antd";
import instance from "../../Axios";
import * as XLSX from "xlsx";

// ── Status tag color helper ────────────────────────────────────
const statusColor = (status) => {
  if (!status) return "default";
  const s = status.toLowerCase();
  if (s === "paid")         return "green";
  if (s === "draft")        return "default";
  if (s === "partial paid") return "orange";
  if (s === "unpaid")       return "red";
  return "blue";
};

// ── Columns ────────────────────────────────────────────────────
export const invoiceColumns = [
  { title: "S.No",         key: "sno",               width: 60, fixed:"left", render: (_, __, i) => i + 1 },
  { title: "Invoice No",   dataIndex: "invoiceNumber",  key: "invoiceNumber",  render: v => v || "—" },
  { title: "Contact Name", dataIndex: "name",            key: "name",           render: v => v || "—" },
  { title: "Phone",        dataIndex: "phoneNumber",     key: "phoneNumber",    render: v => v || "—" },
  { title: "Invoice Date", dataIndex: "invoiceDate",     key: "invoiceDate",    render: v => v ? dayjs(v).format("DD/MM/YYYY") : "—" },
  { title: "Valid Till",   dataIndex: "validTill",       key: "validTill",      render: v => v ? dayjs(v).format("DD/MM/YYYY") : "—" },
  { title: "Total Items",  dataIndex: "totalItems",      key: "totalItems",     render: v => v ?? "—" },
  { title: "Sub Total",    dataIndex: "subTotal",        key: "subTotal",       render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Discount",     dataIndex: "discount",        key: "discount",       render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "GST",          dataIndex: "gst",             key: "gst",            render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Total",        dataIndex: "total",           key: "total",          render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Status",       dataIndex: "statusName",      key: "statusName",     render: v => v ? <Tag color={statusColor(v)}>{v}</Tag> : "—" },
];

// ── Month-wise columns ─────────────────────────────────────────
export const invoiceMonthColumns = [
  { title: "S.No",           key: "sno",                     width: 60, render: (_, __, i) => i + 1 },
  { title: "Month",          dataIndex: "month",              key: "month",            render: v => v ? dayjs().month(v - 1).format("MMMM") : "—" },
  { title: "Year",           dataIndex: "year",               key: "year",             render: v => v ?? "—" },
  { title: "Total Invoices", dataIndex: "totalInvoices",      key: "totalInvoices",    render: v => v ?? "—" },
  { title: "Total Items",    dataIndex: "totalItems",         key: "totalItems",       render: v => v ?? "—" },
  { title: "Sub Total (₹)",  dataIndex: "totalSubTotal",      key: "totalSubTotal",    render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Discount (₹)",   dataIndex: "totalDiscount",      key: "totalDiscount",    render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "GST (₹)",        dataIndex: "totalGST",           key: "totalGST",         render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Net Amount (₹)", dataIndex: "totalAmount",        key: "totalAmount",      render: v => v != null ? <strong style={{ color: "#1e40af" }}>₹{Number(v).toLocaleString("en-IN")}</strong> : "—" },
  { title: "Avg Amount (₹)", dataIndex: "averageAmount",      key: "averageAmount",    render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
];

// ── Year-wise columns ──────────────────────────────────────────
export const invoiceYearColumns = [
  { title: "S.No", key: "sno", width: 60, render: (_, __, i) => i + 1 },
  { title: "Year", dataIndex: "year", render: v => v ?? "—" },
  { title: "Total Invoices", dataIndex: "totalInvoices", render: v => v ?? "—" },
  { title: "Total Items", dataIndex: "totalItems", render: v => v ?? "—" },
  { title: "Sub Total (₹)", dataIndex: "totalSubTotal", render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Discount (₹)", dataIndex: "totalDiscount", render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "GST (₹)", dataIndex: "totalGST", render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
  { title: "Net Amount (₹)", dataIndex: "totalNetAmount", render: v => v != null ? <strong style={{ color: "#1e40af" }}>₹{Number(v).toLocaleString("en-IN")}</strong> : "—" },
  { title: "Avg Amount (₹)", dataIndex: "averageAmount", render: v => v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—" },
];

// ══════════════════════════════════════════════════════════════
// InvoiceExpandedRow — Status counts → invoices, Top Products, Top Brands
// ══════════════════════════════════════════════════════════════
const HEADER_BG = "#1d2b5f";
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

export const InvoiceExpandedRow = (record) => {
  const statusCounts  = record.invoiceStatusCounts  || [];
  const topProducts   = record.topSelledProducts    || [];
  const topBrands     = record.topSelledBrands      || [];

  const hasAny = statusCounts.length > 0 || topProducts.length > 0 || topBrands.length > 0;
  if (!hasAny) {
    return (
      <div style={{ padding: "16px 48px", color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>
        No detailed data available.
      </div>
    );
  }

  const cardStyle = {
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    overflow: "hidden",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
    marginBottom: 16,
  };

  const rowStyle = (idx) => ({
    display: "grid",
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

  return (
    <div style={{ padding: "0 48px 16px 64px" }}>

      {/* ── Invoice Status Counts ── */}
      {statusCounts.length > 0 && statusCounts.map((statusGroup, gi) => {
        const invoices = statusGroup.datas || [];
        return (
          <div key={`status-${gi}`}>
            {sectionTitle("🧾", `Invoice Status: ${statusGroup.statusName} (${statusGroup.count})`)}
            <div style={cardStyle}>
              <SubTableHeader cols={["Invoice No", "Contact", "Phone", "Invoice Date", "Items", "Sub Total", "Discount", "GST", "Total (₹)"]} />
              {invoices.length === 0 ? (
                <div style={{ padding: "12px 18px", color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>No invoices.</div>
              ) : (
                invoices.map((inv, idx) => (
                  <div key={inv.invoiceId ?? idx} style={{
                    ...rowStyle(idx),
                    gridTemplateColumns: "repeat(9, 1fr)",
                  }}>
                    <span style={{ fontWeight: 600, color: "#1d4ed8" }}>{inv.invoiceNumber || "—"}</span>
                    <span>{inv.name || "—"}</span>
                    <span>{inv.phoneNumber || "—"}</span>
                    <span>{inv.invoiceDate ? dayjs(inv.invoiceDate).format("DD/MM/YYYY") : "—"}</span>
                    <span style={{ textAlign: "center" }}>{inv.totalItems ?? "—"}</span>
                    <span>₹{Number(inv.subTotal || 0).toLocaleString("en-IN")}</span>
                    <span>₹{Number(inv.discount || 0).toLocaleString("en-IN")}</span>
                    <span>₹{Number(inv.gst || 0).toLocaleString("en-IN")}</span>
                    <span style={{ fontWeight: 700, color: "#15803d" }}>
                      ₹{Number(inv.totalAmount || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))
              )}
              {/* Status total footer */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(9, 1fr)",
                padding: "9px 18px",
                background: "#f1f5f9",
                borderTop: "1px solid #e2e8f0",
                gap: 8,
              }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", gridColumn: "1 / 5", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}
                </span>
                <span />
                <span style={{ fontSize: 13, fontWeight: 800, color: "#1e40af", gridColumn: "9" }}>
                  ₹{invoices.reduce((s, i) => s + (i.totalAmount || 0), 0).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        );
      })}

      {/* ── Top Products ── */}
      {topProducts.length > 0 && (
        <div>
          {sectionTitle("📦", "Top Sold Products")}
          <div style={cardStyle}>
            <SubTableHeader cols={["Product Name", "Product Code", "Total Qty", "Total Invoices", "Sub Total", "Discount", "GST", "Net Amount (₹)"]} />
            {topProducts.map((p, idx) => (
              <div key={p.productId ?? idx} style={{
                ...rowStyle(idx),
                gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr",
              }}>
                <span style={{ fontWeight: 600 }}>{p.productName || "—"}</span>
                <span style={{ color: "#6b7280", fontSize: 12 }}>{p.productCode || "—"}</span>
                <span style={{ textAlign: "center" }}>{p.totalQuantitySold ?? "—"}</span>
                <span style={{ textAlign: "center" }}>{p.totalInvoices ?? "—"}</span>
                <span>₹{Number(p.totalSubTotal || 0).toLocaleString("en-IN")}</span>
                <span>₹{Number(p.totalDiscount || 0).toLocaleString("en-IN")}</span>
                <span>₹{Number(p.totalGST || 0).toLocaleString("en-IN")}</span>
                <span style={{ fontWeight: 700, color: "#15803d" }}>
                  ₹{Number(p.totalAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Top Brands ── */}
      {topBrands.length > 0 && (
        <div>
          {sectionTitle("🏷️", "Top Sold Brands")}
          <div style={cardStyle}>
            <SubTableHeader cols={["Brand Name", "Brand Code", "Total Qty", "Total Invoices", "Sub Total", "Discount", "GST", "Net Amount (₹)"]} />
            {topBrands.map((b, idx) => (
              <div key={b.brandId ?? idx} style={{
                ...rowStyle(idx),
                gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr",
              }}>
                <span style={{ fontWeight: 600 }}>{b.brandName || "—"}</span>
                <span style={{ color: "#6b7280", fontSize: 12 }}>{b.brandCode || "—"}</span>
                <span style={{ textAlign: "center" }}>{b.totalQuantitySold ?? "—"}</span>
                <span style={{ textAlign: "center" }}>{b.totalInvoices ?? "—"}</span>
                <span>₹{Number(b.totalSubTotal || 0).toLocaleString("en-IN")}</span>
                <span>₹{Number(b.totalDiscount || 0).toLocaleString("en-IN")}</span>
                <span>₹{Number(b.totalGST || 0).toLocaleString("en-IN")}</span>
                <span style={{ fontWeight: 700, color: "#15803d" }}>
                  ₹{Number(b.totalAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ── expandable config (same pattern as purchase) ───────────────
export const invoiceExpandableConfig = {
  expandedRowRender: InvoiceExpandedRow,
  showExpandColumn: false,
  expandIcon: () => null,
  expandRowByClick: false,
  rowExpandable: (record) =>
    (Array.isArray(record.invoiceStatusCounts) && record.invoiceStatusCounts.length > 0) ||
    (Array.isArray(record.topSelledProducts)   && record.topSelledProducts.length > 0)   ||
    (Array.isArray(record.topSelledBrands)     && record.topSelledBrands.length > 0),
};

// ── Excel download helpers ─────────────────────────────────────
export const downloadInvoiceMonthExcel = async (industryId, fromDate, toDate, label) => {
  try {
    const response = await fetch(
      `${instance.defaults.baseURL}/InvoiceReport/monthwise/excel?IndustryId=${industryId}` +
      `${fromDate ? `&FromDate=${dayjs(fromDate).format("YYYY/MM/DD")}` : ""}` +
      `${toDate   ? `&ToDate=${dayjs(toDate).format("YYYY/MM/DD")}`     : ""}`,
      { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
    );
    if (!response.ok) throw new Error("Month-wise invoice download failed");
    const blob = await response.blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${label || "MonthWise_Invoice_Report"}.xlsx`;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (err) {
    console.error("Invoice month Excel download failed:", err);
  }
};

export const downloadInvoiceYearExcel = async (industryId, fromDate, toDate, label) => {
  try {
    const response = await fetch(
      `${instance.defaults.baseURL}/InvoiceReport/yearwise/excel?IndustryId=${industryId}` +
      `${fromDate ? `&FromDate=${dayjs(fromDate).format("YYYY/MM/DD")}` : ""}` +
      `${toDate   ? `&ToDate=${dayjs(toDate).format("YYYY/MM/DD")}`     : ""}`,
      { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
    );
    if (!response.ok) throw new Error("Year-wise invoice download failed");
    const blob = await response.blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${label || "YearWise_Invoice_Report"}.xlsx`;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (err) {
    console.error("Invoice year Excel download failed:", err);
  }
};

// ── Fetch Function ─────────────────────────────────────────────
export const getInvoiceReport = async (
  industryId, reportType, fromDate, toDate, invoiceFilter,
  setModalData, setLoading, setShowActions,
  setTotalCount, setStatusCount, setInvoiceSummary,
  setInvoiceColumnType,
) => {
  try {
    setLoading(true);
    setShowActions(false);

    if (reportType === "day" || reportType === "status") {
      const params = {
        industryId,
        fromDate:      fromDate      || undefined,
        toDate:        toDate        || undefined,
        invoiceFilter: invoiceFilter || undefined,
        ...(reportType === "status" ? { statusName: invoiceFilter || undefined } : {}),
      };
      const res  = await instance.get(`/InvoiceReport/datewise`, { params });
      const data = res.data || {};
      setModalData((data.datas || []).map((r, i) => ({ ...r, key: i })));
      setTotalCount(data.count ?? 0);
      setStatusCount(0);
      setInvoiceSummary({ totalAmount: data.totalAmount ?? 0 });
      if (setInvoiceColumnType) setInvoiceColumnType(reportType === "status" ? "day" : "day");

    } else if (reportType === "month") {
      const params = { industryId, fromDate: fromDate || undefined, toDate: toDate || undefined };
      const res   = await instance.get(`/InvoiceReport/monthwise`, { params });
      const data  = res.data || {};
      const datas = (data.datas || []).map((r, i) => ({ ...r, key: i }));
      setModalData(datas);
      setTotalCount(data.count ?? datas.length);
      setStatusCount(0);
      setInvoiceSummary({ totalAmount: data.totalAmount ?? datas.reduce((s, r) => s + (r.totalAmount || 0), 0) });
      if (setInvoiceColumnType) setInvoiceColumnType("month");

    
    } else if (reportType === "year") {
      const params = { industryId, fromDate: fromDate || undefined, toDate: toDate || undefined };
      const res = await instance.get(`/InvoiceReport/yearwise`, { params });
      const data = res.data || {};
      const datas = (data.datas || []).map((r, i) => {
        const calculatedTotalInvoices = (r.invoiceStatusCounts || []).reduce((sum, s) => sum + (s.count || 0), 0);
        return {
          ...r,
          totalInvoices: calculatedTotalInvoices || r.totalInvoices,
          totalItems: calculatedTotalInvoices || r.totalItems,
          key: i,
        };
      });

      setModalData(datas);
      setTotalCount(data.count ?? datas.length);
      setStatusCount(0);
      setInvoiceSummary({ totalAmount: data.totalAmount ?? datas.reduce((s, r) => s + (r.totalNetAmount || 0), 0) });
      if (setInvoiceColumnType) setInvoiceColumnType("year");
    }

    setShowActions(true);
  } catch (err) {
    console.error("Invoice report fetch failed:", err);
  } finally {
    setLoading(false);
  }
};