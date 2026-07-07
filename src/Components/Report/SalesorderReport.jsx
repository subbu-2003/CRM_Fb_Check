import dayjs from "dayjs";
import { Tag } from "antd";
import instance from "../../Axios";

// ── Day-wise columns (/datewise) ──────────────────────────────
export const salesOrderColumns = [
  { title: "S.No",           key: "sno",   fixed:"left",             render: (_, __, i) => i + 1, width: 60 },
  { title: "Order No",       dataIndex: "salesOrderNumber", key: "salesOrderNumber", render: v => v || "—" },
  { title: "Customer Name",  dataIndex: "name",             key: "name",             render: v => v || "—" },
  { title: "Phone",          dataIndex: "phoneNumber",      key: "phoneNumber",      render: v => v || "—" },
  { title: "Order Date",     dataIndex: "salesOrderDate",   key: "salesOrderDate",
    render: v => v ? dayjs(v).format("DD/MM/YYYY") : "—" },
  { title: "Sub Total (₹)",  dataIndex: "subTotal",         key: "subTotal",         render: v => v ?? "—" },
  { title: "Discount (%)",   dataIndex: "discount",         key: "discount",         render: v => v ?? "—" },
  { title: "GST (%)",        dataIndex: "gst",              key: "gst",              render: v => v ?? "—" },
  { title: "Round Off",      dataIndex: "roundOff",         key: "roundOff",         render: v => v ?? "—" },
  { title: "Total Amt (₹)",  dataIndex: "totalAmount",      key: "totalAmount",      render: v => v ?? "—" },
  { title: "Payment Status", dataIndex: "paymentName",      key: "paymentName",
    render: v => v ? <Tag color="purple">{v}</Tag> : "—" },
];

// ── Month-wise columns (/monthwise) ───────────────────────────
export const salesOrderMonthColumns = [
  { title: "S.No",               key: "sno",                         render: (_, __, i) => i + 1, width: 60 },
  { title: "Month",              dataIndex: "month",                 key: "month",
    render: v => v ? dayjs().month(v - 1).format("MMMM") : "—" },
  { title: "Year",               dataIndex: "year",                  key: "year",                  render: v => v ?? "—" },
  { title: "Total Orders",       dataIndex: "totalSalesOrders",      key: "totalSalesOrders",      render: v => v ?? "—" },
  { title: "Sub Total (₹)",      dataIndex: "totalSubTotal",         key: "totalSubTotal",         render: v => v ?? "—" },
  { title: "Total Discount",     dataIndex: "totalDiscount",         key: "totalDiscount",         render: v => v ?? "—" },
  { title: "Total GST",          dataIndex: "totalGST",              key: "totalGST",              render: v => v ?? "—" },
  { title: "Order Amt (₹)",      dataIndex: "totalAmount",           key: "totalAmount",           render: v => v ?? "—" },
  { title: "Avg Amount (₹)",     dataIndex: "averageAmount",         key: "averageAmount",         render: v => v ?? "—" },
];

export const salesOrderYearColumns = [
  { title: "S.No",               key: "sno",                         render: (_, __, i) => i + 1, width: 60 },
  { title: "Year",               dataIndex: "year",                  key: "year",                  render: v => v ?? "—" },
  { title: "Total Orders",       dataIndex: "totalSalesOrders",      key: "totalSalesOrders",      render: v => v ?? "—" },
  { title: "Sub Total (₹)",      dataIndex: "totalSubTotal",         key: "totalSubTotal",         render: v => v ?? "—" },
  { title: "Total Discount",     dataIndex: "totalDiscount",         key: "totalDiscount",         render: v => v ?? "—" },
  { title: "Total GST",          dataIndex: "totalGST",              key: "totalGST",              render: v => v ?? "—" },
  { title: "Net Amount (₹)",     dataIndex: "totalNetAmount",        key: "totalNetAmount",        render: v => v ?? "—" },
  { title: "Avg Amount (₹)",     dataIndex: "averageAmount",         key: "averageAmount",         render: v => v ?? "—" },
];

// ── Excel download helpers (month / year) ─────────────────────
export const downloadSalesOrderMonthExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ industryId });
  if (from) params.append("fromDate", dayjs(from).startOf("month").format("YYYY/MM/DD"));
  if (to)   params.append("toDate",   dayjs(to).endOf("month").format("YYYY/MM/DD"));
  const response = await fetch(
    `${instance.defaults.baseURL}/SalesOrderReport/monthwise/excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Sales Order month-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "MonthWise_SalesOrder_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};

export const downloadSalesOrderYearExcel = async (industryId, from, to, label) => {
  const params = new URLSearchParams({ industryId });
  if (from) params.append("fromDate", `${dayjs(from).year()}/01/01`);
  if (to)   params.append("toDate",   `${dayjs(to).year()}/12/31`);
  const response = await fetch(
    `${instance.defaults.baseURL}/SalesOrderReport/yearwise/excel?${params}`,
    { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } }
  );
  if (!response.ok) throw new Error("Sales Order year-wise download failed");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${label || "YearWise_SalesOrder_Report"}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
};



// ── Fetch Function ─────────────────────────────────────────────
// Day-wise uses server-side pagination (PageNumber / PageSize).
// Month/Year use their own endpoints (no pagination).
export const getSalesOrderReport = async (
  industryId,
  reportType,
  fromDate,
  toDate,
  setModalData,
  setLoading,
  setShowActions,
  setTotalCount,
  setSalesSummary,
  setSalesOrderColumnType,      // switches column set in Reports.jsx
  pageNumber = 1,               // server-side pagination (day only)
  pageSize   = 100,
  setSalesOrderServerPagination // optional — updates pagination state in Reports.jsx
) => {
  try {
    setLoading(true);
    setShowActions(false);

    if (reportType === "day") {
      // ── Server-side paginated datewise ────────────────────────
      const params = {
        industryId,
        PageNumber: pageNumber,
        PageSize:   pageSize,
      };
      if (fromDate) params.fromDate = fromDate;
      if (toDate)   params.toDate   = toDate;

      const res  = await instance.get("/SalesOrderReport/datewise", { params });
      const data = res.data;

      const rows       = Array.isArray(data?.datas) ? data.datas : [];
      const totalItems = data?.count ?? data?.totalCount ?? rows.length;

      console.log("sales data", data);  // ← add this
      console.log("totalAmount", data?.totalAmount);  

      setModalData(rows);
      setTotalCount(totalItems);
      if (setSalesOrderServerPagination) {
        setSalesOrderServerPagination({ total: totalItems, pageNumber, pageSize });
      }
      setSalesSummary?.({ totalAmount: data?.totalAmount ?? 0 });

    } else if (reportType === "month") {
      // ── Month-wise ────────────────────────────────────────────
      const params = { industryId };
      if (fromDate) params.fromDate = dayjs(fromDate).startOf("month").format("YYYY-MM-DD");
      if (toDate)   params.toDate   = dayjs(toDate).endOf("month").format("YYYY-MM-DD");

      const res  = await instance.get("/SalesOrderReport/monthwise", { params });
      const data = res.data;

      const rows  = Array.isArray(data?.datas) ? data.datas : [];
      const count = data?.count ?? rows.length;

      const totalOrders = rows.reduce((sum, row) => sum + (row.totalSalesOrders ?? 0), 0);

      setModalData(rows);
      setTotalCount(totalOrders);
      setSalesSummary?.({ totalAmount: data?.totalAmount ?? 0 });

    } else if (reportType === "year") {
      // ── Year-wise ─────────────────────────────────────────────
      const params = { industryId };
      if (fromDate) params.fromDate = `${dayjs(fromDate).year()}-01-01`;
      if (toDate)   params.toDate   = `${dayjs(toDate).year()}-12-31`;

      const res  = await instance.get("/SalesOrderReport/yearwise", { params });
      const data = res.data;

      const rows  = Array.isArray(data?.datas) ? data.datas : [];
      const totalOrders = rows.reduce((sum, row) => sum + (row.totalSalesOrders ?? 0), 0);

      setModalData(rows);
      setTotalCount(totalOrders);
      setSalesSummary?.({ totalAmount: data?.totalAmount ?? 0 });

    } else {
      console.warn("Unknown reportType:", reportType);
      return;
    }

    if (setSalesOrderColumnType) setSalesOrderColumnType(reportType);
    setShowActions(true);
  } catch (err) {
    console.error("Sales order report fetch failed:", err);
  } finally {
    setLoading(false);
  }
};


// ── Expanded row for month/year (shows salesOrderDetails) ─────
// ── Expanded row for month/year (shows salesOrderDetails) ─────
export const SalesOrderExpandedRow = (record) => {
  const details = record.salesOrderDetails || [];

  if (!details.length)
    return (
      <div
        style={{
          padding: "16px 48px",
          color: "#9ca3af",
          fontStyle: "italic",
          fontSize: 13,
        }}
      >
        No order details found.
      </div>
    );

  return (
    <div style={{ padding: "0 48px 16px 64px" }}>
      {details.map((group, gi) => {
        const orders = group.datas || [];

        const totalAmt = orders.reduce(
          (s, o) => s + (o.totalAmount || 0),
          0
        );

        return (
          <div
            key={gi}
            style={{ marginBottom: gi < details.length - 1 ? 16 : 0 }}
          >
            {/* Group label */}
            {group.paymentName && (
              <div
                style={{
                  marginBottom: 6,
                  fontWeight: 600,
                  fontSize: 13,
                  color: "#4b5563",
                }}
              >
                Payment:{" "}
                <span
                  style={{
                    display: "inline-block",
                    padding: "2px 10px",
                    borderRadius: 20,
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    border: "1px solid #bfdbfe",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {group.paymentName}
                </span>

                <span
                  style={{
                    marginLeft: 8,
                    fontSize: 12,
                    color: "#6b7280",
                  }}
                >
                  ({group.count} orders)
                </span>
              </div>
            )}

            {/* Table */}
            <div
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                overflow: "hidden",
                boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                isolation: "isolate",
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "2fr 1fr 1fr 1fr 1fr 1fr",
                  background: "#1d2b5f",
                  padding: "9px 18px",
                  gap: 8,
                }}
              >
                {[
                  "Sales Order No",
                  "Contact Name",
                  "Subtotal",
                  "GST",
                  "Discount",
                  "Total Amount",
                ].map((h) => (
                  <span
                    key={h}
                    style={{
                      color: "#e2e8f0",
                      fontSize: 12,
                      fontWeight: 600,
                      letterSpacing: "0.04em",
                      textTransform: "uppercase",
                    }}
                  >
                    {h}
                  </span>
                ))}
              </div>

              {/* Rows */}
              {orders.map((order, idx) => (
                <div
                  key={order.salesOrderId ?? idx}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "2fr 1fr 1fr 1fr 1fr 1fr",
                    padding: "10px 18px",
                    gap: 8,
                    background: "#ffffff",
                    borderBottom: "1px solid #f1f5f9",
                    alignItems: "center",
                  }}
                >
                  {/* Sales Order No */}
                  <span style={{ fontWeight: 600, color: "#1d4ed8", fontSize: 13 }}>
                    {order.salesOrderNumber || "—"}
                  </span>

                  {/* Contact Name */}
                  <div
                    style={{
                      fontSize: 13,
                      color: "#374151",
                    }}
                  >
                    {order.contactName ?? "—"}
                  </div>

                  {/* Subtotal */}
                  <div
                    style={{
                      fontSize: 13,
                      color: "#111827",
                      fontWeight: 600,
                    }}
                  >
                    ₹{Number(order.subTotal || 0).toLocaleString("en-IN")}
                  </div>

                  {/* GST */}
                  <div
                    style={{
                      fontSize: 13,
                      color: "#1f2937",
                      fontWeight: 600,
                    }}
                  >
                    ₹{Number(order.gst || 0).toLocaleString("en-IN")}
                  </div>

                  {/* Discount */}
                  <div
                    style={{
                      fontSize: 13,
                      color: "#1f2937",
                      fontWeight: 600,
                    }}
                  >
                    ₹{Number(order.discount || 0).toLocaleString("en-IN")}
                  </div>

                  {/* Total Amount */}
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#15803d",
                    }}
                  >
                    ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                  </div>
                </div>
              ))}

              {/* Footer */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "2fr 1fr 1fr 1fr 1fr 1fr",
                  padding: "9px 18px",
                  background: "#f1f5f9",
                  borderTop: "1px solid #e2e8f0",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  {orders.length}{" "}
                  {orders.length === 1 ? "order" : "orders"}
                </span>

                <span />
                <span />
                <span />
                <span />

                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    color: "#1e40af",
                  }}
                >
                  ₹{totalAmt.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const salesOrderExpandableConfig = {
  expandedRowRender: SalesOrderExpandedRow,
  showExpandColumn: false,
  expandIcon: () => null,
  expandRowByClick: false,
  rowExpandable: (record) =>
    Array.isArray(record.salesOrderDetails) && record.salesOrderDetails.length > 0,
};