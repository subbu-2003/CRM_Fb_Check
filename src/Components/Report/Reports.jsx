import React, { useState, useEffect } from "react";
import {
  Card, Row, Col, Modal, Button, Space, DatePicker, Select, Typography, Dropdown,
  Table, Tag, Statistic,
} from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Main from "../../layout/Main";
import instance from "../../Axios";
import EmployeeSelect from "../leads/EmployeeSelect";

import {
  leadColumns, leadMonthColumns, leadYearColumns, leadStatusColumns,
  getLeadReport, getLeadStatuses, getLeadSources,
} from "./LeadReport";
import {
  contactColumns, contactMonthColumns, contactYearColumns,
  getContactReport, getContactTypes,
  downloadContactMonthExcel, downloadContactYearExcel,
} from "./ContactReport";
import {
  salesOrderColumns, salesOrderMonthColumns, salesOrderYearColumns,
  getSalesOrderReport,
  SalesOrderExpandedRow, salesOrderExpandableConfig,
  downloadSalesOrderMonthExcel, downloadSalesOrderYearExcel,
} from "./SalesorderReport";
import {
  purchaseOrderColumns, purchaseMonthColumns, purchaseYearColumns,
  getPurchaseReport, PurchaseExpandedRow, purchaseExpandableConfig,
  downloadPurchaseMonthExcel, downloadPurchaseYearExcel,
} from "./PurchaseReport";
import {
  invoiceColumns, invoiceMonthColumns, invoiceYearColumns,
  getInvoiceReport,
  InvoiceExpandedRow, invoiceExpandableConfig,
  downloadInvoiceMonthExcel, downloadInvoiceYearExcel,
} from "./InvoiceReport";
import {
  quotationColumns, quotationMonthColumns, quotationYearColumns,
  getQuotationReport,
  QuotationExpandedRow, quotationExpandableConfig,
  downloadQuotationMonthExcel, downloadQuotationYearExcel,
} from "./QuotationReport";
import {
  expenseColumns, expenseMonthColumns, expenseYearColumns,
  getExpenseDayReport, getExpenseMonthReport, getExpenseYearReport,
  downloadExpenseMonthExcel, downloadExpenseYearExcel,
} from "./ExpenseReport";
import { employeeColumns, getEmployeeReport } from "./EmployeeReport";
import {
  taskColumns, taskMonthColumns, taskYearColumns,
  getTaskReport, getTaskMonthReport, getTaskYearReport,
  getTaskStatuses, getTaskPriorities,
  TaskExpandedRow,
  downloadTaskMonthExcel,
  downloadTaskYearExcel,
} from "./TaskReport";
import {
  projectColumns, projectMonthColumns, projectYearColumns,
  getProjectReport, getProjectMonthReport, getProjectYearReport,
  ProjectExpandedRow,
  downloadProjectMonthExcel, downloadProjectYearExcel,
} from "./ProjectReport";

const { Text } = Typography;
const { Option } = Select;

// const industryType = localStorage.getItem("industryType");

// const contactLabel =
//   industryType?.toLowerCase() === "goods"
//     ? "Customer"
//     : "Client";

// ── Sections config ────────────────────────────────────────────
const sections = [
  {
    title: "Lead Reports",
    reportCategory: "lead",
    screenName: "Leads", 
    items: [
      { label: "Date Wise Leads", reportType: "day" },
      { label: "Month Wise Leads", reportType: "month" },
      { label: "Year Wise Leads", reportType: "year" },
    ],
  },
  // {
  //   title: `${contactLabel} Reports`,
  //   reportCategory: "contact",
  //   items: [
  //     { label: `Date Wise ${contactLabel}s`, reportType: "day" },
  //     { label: `Month Wise ${contactLabel}s`, reportType: "month" },
  //     { label: `Year Wise ${contactLabel}s`, reportType: "year" },
  //     { label: `Type Wise ${contactLabel}s`, reportType: "type" },
  //   ],
  // },

  {
    title: "Contact Reports",
    reportCategory: "contact",
    screenName: "Contacts",
    items: [{ label: "Date Wise Contacts", reportType: "day" },
    { label: "Month Wise Contacts", reportType: "month" },
    { label: "Year Wise Contacts", reportType: "year" },

    ],
  },
  {
    title: "Sales Order Reports",
    reportCategory: "salesOrder",
     screenName: "Sales",
    items: [
      { label: "Date Wise Sales Orders", reportType: "day" },
      { label: "Month Wise Sales Orders", reportType: "month" },
      { label: "Year Wise Sales Orders", reportType: "year" },
    ],
  },
  {
    title: "Purchase Reports",
    reportCategory: "purchase",
    screenName: "Sales",
    items: [
      { label: "Date Wise Purchases", reportType: "day" },
      { label: "Month Wise Purchases", reportType: "month" },
      { label: "Year Wise Purchases", reportType: "year" },
    ],
  },
  {
    title: "Invoice Reports",
    reportCategory: "invoice",
    screenName: "Sales",
    items: [
      { label: "Date Wise Invoices", reportType: "day" },
      { label: "Month Wise Invoices", reportType: "month" },
      { label: "Year Wise Invoices", reportType: "year" },
      { label: "Status Wise Invoices", reportType: "status" },
    ],
  },
  {
    title: "Quotation Reports",
    reportCategory: "quotation",
    screenName: "Sales",
    items: [
      { label: "Date Wise Quotations", reportType: "day" },
      { label: "Month Wise Quotations", reportType: "month" },
      { label: "Year Wise Quotations", reportType: "year" },
    ],
  },
  {
    title: "Expense Reports",
    reportCategory: "expense",
    screenName: "Expenses",
    items: [
      { label: "Date Wise Expenses", reportType: "day" },
      { label: "Month Wise Expenses", reportType: "month" },
      { label: "Year Wise Expenses", reportType: "year" },
    ],
  },
  {
    title: "Employee Reports",
    reportCategory: "employee",
    screenName: "Employee",
    items: [
      { label: "All Employees", reportType: "all" },
      { label: "Role Wise Employee", reportType: "role" },
    ],
  },
  {
    title: "Project Reports",
    reportCategory: "project",
    screenName: "Projects",
    items: [
      { label: "Date Wise Project", reportType: "day" },
      { label: "Month Wise Project", reportType: "month" },
      { label: "Year Wise Project", reportType: "year" },
    ],
  },
  {
    title: "Task Reports",
    reportCategory: "task",
    screenName: "Task",
    items: [
      { label: "Date Wise Tasks", reportType: "day" },
      { label: "Month Wise Tasks", reportType: "month" },
      { label: "Year Wise Tasks", reportType: "year" },
    ],
  },
];

// ── Picker helpers ─────────────────────────────────────────────
const getPickerType = (t) => t === "month" ? "month" : t === "year" ? "year" : "date";
const getDateFormat = (t) => t === "month" ? "MM/YYYY" : t === "year" ? "YYYY" : "DD/MM/YYYY";

// ── Status color map ───────────────────────────────────────────
const STATUS_COLOR_MAP = {
  NEW: "#1677ff",
  New: "#1677ff",
  Interested: "#52c41a",
  "Not Interested": "#ff4d4f",
  "Follow Up": "#fa8c16",
  Converted: "#722ed1",
  DNP: "#eb2f96",
};

// ── Payment mode colors ────────────────────────────────────────
const PM_BG_COLORS = { Cash: "#f0fdf4", UPI: "#eff6ff", Card: "#faf5ff", "Bank Transfer": "#fff7ed" };
const PM_TXT_COLORS = { Cash: "#15803d", UPI: "#1d4ed8", Card: "#7e22ce", "Bank Transfer": "#c2410c" };
const PM_BDR_COLORS = { Cash: "#bbf7d0", UPI: "#bfdbfe", Card: "#e9d5ff", "Bank Transfer": "#fed7aa" };



// ══════════════════════════════════════════════════════════════
// PurchaseMonthYearTable
// ══════════════════════════════════════════════════════════════
const PurchaseMonthYearTable = ({
  columns, dataSource, totalCount, downloadMenu, loading, modalSearchText, setModalSearchText,
}) => {
  const filtered = (dataSource || []).filter((row) => {
    const rowValues = Object.values(row).filter((v) => typeof v !== "object").map((v) => String(v ?? "")).join(" ");
    return rowValues.toLowerCase().includes(modalSearchText.toLowerCase());
  });
  const keyedData = filtered.map((r, i) => ({ ...r, key: i }));
  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", background: "#fff", borderBottom: "1px solid #e5e7eb", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: "#1f2937" }}>
          Report{" "}
          {totalCount > 0 && (
            <span style={{ fontSize: 14, fontWeight: 400, color: "#6b7280" }}>
              — Total: <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span>
            </span>
          )}
        </span>
        <Space wrap>
          {/* <input placeholder="Search..." value={modalSearchText} onChange={(e) => setModalSearchText(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, width: 220, outline: "none" }} />
           */}
          {downloadMenu}
        </Space>
      </div>
      <Table
        columns={columns.map(col => ({
          ...col,
          onHeaderCell: () => ({ style: { background: "#1d2b5f", color: "#ffffff", fontWeight: 600 } }),
        }))}
        dataSource={keyedData}
        loading={loading}
        size="middle"
        bordered={false}
        sticky
        scroll={{ x: "max-content", y: 600 }}
        pagination={false}
        // pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "25", "50", "100"], getPopupContainer: (trigger) => trigger.parentNode, showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` }}
        expandable={{
          expandedRowRender: PurchaseExpandedRow,
          defaultExpandedRowKeys: keyedData.map((r) => r.key),
          showExpandColumn: false, expandIcon: () => null, expandRowByClick: false,
          rowExpandable: (record) =>
            (Array.isArray(record.supplierSummary) && record.supplierSummary.length > 0) ||
            (Array.isArray(record.topProducts) && record.topProducts.length > 0) ||
            (Array.isArray(record.dailyTrend) && record.dailyTrend.length > 0),
        }}
      />
    </div>
  );
};

const ProjectMonthYearTable = ({
  columns, dataSource, totalCount, downloadMenu, loading, modalSearchText, setModalSearchText,
}) => {
  const filtered = (dataSource || []).filter((row) => {
    const vals = [row.monthName, row.year, row.totalProjects, row.projectsCompleted, row.projectsPending, row.totalBudget]
      .map((v) => String(v ?? "")).join(" ").toLowerCase();
    return vals.includes((modalSearchText || "").toLowerCase());
  });
  const keyedData = filtered.map((r, i) => ({ ...r, key: r.key ?? i }));

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", background: "#fff" }}>
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "16px 20px", background: "#fff",
        borderBottom: "1px solid #e5e7eb", flexWrap: "wrap", gap: 12,
      }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: "#1f2937" }}>
          Report{" "}
          {totalCount > 0 && (
            <span style={{ fontSize: 14, fontWeight: 400, color: "#6b7280" }}>
              — Total: <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span>
            </span>
          )}
        </span>
        <Space wrap>
          {/* <input
            placeholder="Search..."
            value={modalSearchText}
            onChange={(e) => setModalSearchText(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, width: 220, outline: "none" }}
          /> */}
          {downloadMenu}
        </Space>
      </div>

      <div
        style={{
          maxHeight: "600px",
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        <Table
          columns={columns.map((col) => ({
            ...col,
            onHeaderCell: () => ({
              style: {
                background: "#1d2b5f",
                color: "#ffffff",
                fontWeight: 600,
              },
            }),
          }))}
          dataSource={keyedData}
          loading={loading}
          size="middle"
          bordered={false}
          sticky
          scroll={{ x: "max-content" }}
          pagination={false}
          // pagination={{
          //   pageSize: 10,
          //   showSizeChanger: true,
          //   pageSizeOptions: ["10", "25", "50", "100"],
          //   showTotal: (total, range) =>
          //     `${range[0]}–${range[1]} of ${total}`,
          // }}
          expandable={{
            expandedRowRender: ProjectExpandedRow,
            defaultExpandedRowKeys: keyedData.map((r) => r.key),
            showExpandColumn: false,
            expandIcon: () => null,
            expandRowByClick: false,
            rowExpandable: (record) =>
              (record.statusDistribution || []).length > 0 ||
              (record.topProjects || []).length > 0 ||
              !!record.timelineMetrics ||
              !!record.resourceMetrics,
          }}
        />
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// ExpenseExpandedRow
// ══════════════════════════════════════════════════════════════
const ExpenseExpandedRow = (record) => {
  const entries = record.expenseDatas || [];
  if (!entries.length)
    return (
      <div style={{ padding: "16px 48px", color: "#9ca3af", fontStyle: "italic", fontSize: 13 }}>
        No expense entries found.
      </div>
    );

  const total = entries.reduce((s, e) => s + (e.amount || 0), 0);

  return (
    <div style={{ padding: "0 48px 16px 64px" }}>
      <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", isolation: "isolate" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", background: "#1d2b5f", padding: "9px 18px", gap: 8, position: "sticky", top: 0, zIndex: 10 }}>
          {["Employee", "Payment Mode", "Amount (₹)"].map((h) => (
            <span key={h} style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>{h}</span>
          ))}
        </div>
        {entries.map((entry, idx) => {
          const pm = entry.paymentMode || "";
          const bg = PM_BG_COLORS[pm] || "#f9fafb";
          const txt = PM_TXT_COLORS[pm] || "#374151";
          const bdr = PM_BDR_COLORS[pm] || "#e5e7eb";
          return (
            <div key={entry.expenseId ?? idx} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", padding: "10px 18px", gap: 8, background: "#ffffff", borderBottom: "1px solid #f1f5f9", alignItems: "center", transition: "background 0.15s" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {entry.employeeName ? (
                  <>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                      {entry.employeeName.charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontSize: 13, color: "#1f2937", fontWeight: 500 }}>{entry.employeeName}</span>
                  </>
                ) : (
                  <span style={{ fontSize: 13, color: "#9ca3af", fontStyle: "italic" }}>— Unassigned</span>
                )}
              </div>
              <div>
                <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: bg, color: txt, border: `1px solid ${bdr}`, letterSpacing: "0.02em" }}>
                  {pm}
                </span>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>
                ₹{Number(entry.amount || 0).toLocaleString("en-IN")}
              </div>
            </div>
          );
        })}
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", padding: "9px 18px", background: "#f1f5f9", borderTop: "1px solid #e2e8f0", gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            {entries.length} {entries.length === 1 ? "count" : "counts"}
          </span>
          <span />
          <span style={{ fontSize: 14, fontWeight: 800, color: "#1e40af" }}>
            ₹{total.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// ExpenseMonthYearTable
// ══════════════════════════════════════════════════════════════
const ExpenseMonthYearTable = ({
  columns, dataSource, totalCount, downloadMenu, loading, modalSearchText, setModalSearchText,
}) => {
  const filtered = (dataSource || []).filter((row) => {
    const topLevel = [row.monthName, row.year, row.categoryName, row.totalAmount, row.count]
      .map((v) => String(v ?? "")).join(" ");
    const nested = (row.expenseDatas || [])
      .map(e => [e.employeeName, e.paymentMode, e.amount].map(v => String(v ?? "")).join(" "))
      .join(" ");
    return (topLevel + " " + nested).toLowerCase().includes((modalSearchText || "").toLowerCase());
  });

  const enhancedColumns = columns.map((col) => {
    if (col.dataIndex === "totalAmount") {
      return { ...col, render: (v) => <span style={{ fontWeight: 700, color: "#1e40af" }}>{v != null ? `₹${Number(v).toLocaleString("en-IN")}` : "—"}</span> };
    }
    if (col.dataIndex === "expenseCategoryName") {
      return { ...col, render: (v) => <span style={{ display: "inline-block", padding: "2px 10px", borderRadius: 6, background: "#eff6ff", color: "#1d4ed8", fontWeight: 600, fontSize: 13 }}>{v}</span> };
    }
    if (["cashCount", "upiCount", "cardCount"].includes(col.dataIndex)) {
      const colorMap = { cashCount: "#15803d", upiCount: "#1d4ed8", cardCount: "#7e22ce" };
      return { ...col, align: "center", render: (v) => <span style={{ fontWeight: 600, color: v > 0 ? colorMap[col.dataIndex] : "#9ca3af" }}>{v ?? 0}</span> };
    }
    return col;
  });

  return (
    <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", background: "#fff", borderBottom: "1px solid #e5e7eb", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: "#1f2937" }}>
          Report{" "}
          {totalCount > 0 && (
            <span style={{ fontSize: 14, fontWeight: 400, color: "#6b7280" }}>
              — Total: <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span>
            </span>
          )}
        </span>
        <Space wrap>
          {/* <input placeholder="Search..." value={modalSearchText} onChange={(e) => setModalSearchText(e.target.value)}
            style={{ padding: "7px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, width: 210, outline: "none", background: "#f9fafb" }} />
           */}
          {downloadMenu}
        </Space>
      </div>
      <Table
        columns={enhancedColumns}
        scroll={{ x: "max-content", y: 500 }}
        dataSource={filtered.map((r, i) => ({ ...r, key: r.key ?? i }))}
        loading={loading}
        size="middle"
        bordered={false}
        sticky
        pagination={false}
        // pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "25", "50", "100"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}`, style: { padding: "12px 20px" } }}
        rowClassName={() => "expense-main-row"}
        expandable={{
          expandedRowRender: (record) => <div style={{ background: "#ffffff", margin: 0, padding: 0 }}><ExpenseExpandedRow {...record} /></div>,
          rowExpandable: (record) => (record.expenseDatas || []).length > 0,
          defaultExpandAllRows: true,
        }}
        style={{ background: "#fff" }}
      />
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// TaskMonthYearTable
// ══════════════════════════════════════════════════════════════
const TaskMonthYearTable = ({
  columns, dataSource, totalCount, downloadMenu, loading, modalSearchText, setModalSearchText,
}) => {
  const filtered = (dataSource || []).filter((row) => {
    const vals = [row.month, row.year, row.totalTasks, row.completedTasks, row.pendingTasks, row.overdueTasks]
      .map((v) => String(v ?? "")).join(" ").toLowerCase();
    return vals.includes((modalSearchText || "").toLowerCase());
  });
  const keyedData = filtered.map((r, i) => ({ ...r, key: r.key ?? i }));

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", background: "#fff", borderBottom: "1px solid #e5e7eb", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: "#1f2937" }}>
          Report{" "}
          {totalCount > 0 && (
            <span style={{ fontSize: 14, fontWeight: 400, color: "#6b7280" }}>
              — Total: <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span>
            </span>
          )}
        </span>
        <Space wrap>
          {/* <input placeholder="Search..." value={modalSearchText} onChange={(e) => setModalSearchText(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, width: 220, outline: "none" }} />
           */}
          {downloadMenu}
        </Space>
      </div>
      <Table
        columns={columns.map((col) => ({ ...col, onHeaderCell: () => ({ style: { background: "#1d2b5f", color: "#ffffff", fontWeight: 600 } }) }))}
        dataSource={keyedData}
        loading={loading}
        size="middle"
        bordered={false}
        sticky
        scroll={{ x: "max-content", y: 600 }}
        pagination={false}
        // pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "25", "50", "100"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` }}
        expandable={{
          expandedRowRender: TaskExpandedRow,
          defaultExpandedRowKeys: keyedData.map((r) => r.key),
          showExpandColumn: false,
          expandIcon: () => null,
          expandRowByClick: false,
          rowExpandable: (record) =>
            (record.pendingTaskList || []).length > 0 ||
            (record.completedTaskList || []).length > 0 ||
            (record.topPendingTasks || []).length > 0 ||
            (record.overdueTasksList || []).length > 0 ||
            (record.highPriorityTasks || []).length > 0,
        }}
      />
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// QuotationMonthYearTable
// ══════════════════════════════════════════════════════════════
const QuotationMonthYearTable = ({
  columns, dataSource, totalCount, downloadMenu, loading, modalSearchText, setModalSearchText,
}) => {
  const filtered = (dataSource || []).filter((row) => {
    const rowValues = Object.values(row).filter((v) => typeof v !== "object").map((v) => String(v ?? "")).join(" ");
    return rowValues.toLowerCase().includes(modalSearchText.toLowerCase());
  });
  const keyedData = filtered.map((r, i) => ({ ...r, key: i }));

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", background: "#fff", borderBottom: "1px solid #e5e7eb", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: "#1f2937" }}>
          Report{" "}
          {totalCount > 0 && (
            <span style={{ fontSize: 14, fontWeight: 400, color: "#6b7280" }}>
              — Total: <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span>
            </span>
          )}
        </span>
        <Space wrap>
          {/* <input placeholder="Search..." value={modalSearchText} onChange={(e) => setModalSearchText(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, width: 220, outline: "none" }} />
           */}
          {downloadMenu}
        </Space>
      </div>
      <Table
        columns={columns.map(col => ({ ...col, onHeaderCell: () => ({ style: { background: "#1d2b5f", color: "#ffffff", fontWeight: 600 } }) }))}
        dataSource={keyedData}
        loading={loading}
        size="middle"
        sticky
        scroll={{ x: "max-content", y: 600 }}
        pagination={false}
        // pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "25", "50", "100"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` }}
        expandable={{
          expandedRowRender: QuotationExpandedRow,
          defaultExpandedRowKeys: keyedData.map((r) => r.key),
          showExpandColumn: false,
          expandIcon: () => null,
          expandRowByClick: false,
          rowExpandable: (record) =>
            (Array.isArray(record.quotationStatusCounts) && record.quotationStatusCounts.length > 0) ||
            (Array.isArray(record.topProducts) && record.topProducts.length > 0),
        }}
      />
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// LeadMonthYearDisplay
// ══════════════════════════════════════════════════════════════
const LeadMonthYearDisplay = ({
  data = [], reportType, totalCount, leadSummary, downloadMenu, loading,
}) => {
  const flatRows = data;
  const statusTotals = {};
  flatRows.forEach((r) => { if (r.status) statusTotals[r.status] = (statusTotals[r.status] || 0) + 1; });

  const kpiCardStyle = (bg) => ({ minWidth: 110, background: bg, border: "none", borderRadius: 10 });
  const kpiBodyStyle = { padding: "10px 18px" };
  const kpiTitleStyle = (color) => ({ color, fontSize: 12 });
  const kpiValueStyle = { color: "#fff", fontWeight: 700, fontSize: 22 };

  const columns = [
    {
      title: "Period", dataIndex: "period", key: "period", width: 110,
      filters: [...new Set(flatRows.map((r) => r.period))].map((p) => ({ text: p, value: p })),
      onFilter: (val, row) => row.period === val,
      sorter: (a, b) => a.period.localeCompare(b.period)
    },
    {
      title: "Status", dataIndex: "status", key: "status", width: 140,
      filters: [...new Set(flatRows.map((r) => r.status))].map((s) => ({ text: s, value: s })),
      onFilter: (val, row) => row.status === val,
      render: (v) => v ? <Tag color={STATUS_COLOR_MAP[v] || "default"} style={{ fontWeight: 600 }}>{v}</Tag> : "—"
    },
    {
      title: "Source", dataIndex: "source", key: "source", width: 150,
      filters: [...new Set(flatRows.map((r) => r.source))].map((s) => ({ text: s, value: s })),
      onFilter: (val, row) => row.source === val,
      render: (v) => v || "—"
    },
    { title: "Lead Name", dataIndex: "leadName", key: "leadName", width: 180, render: (v) => v || "—" },
    { title: "Requirement", dataIndex: "leadRequirement", key: "leadRequirement", width: 150, render: (v) => v || "—" },
    {
      title: "Next Follow-up", dataIndex: "nextFollowupDate", key: "nextFollowupDate", width: 150,
      sorter: (a, b) => new Date(a.nextFollowupDate || 0) - new Date(b.nextFollowupDate || 0),
      render: (v) => v ? dayjs(v).format("DD/MM/YYYY") : "—"
    },
    { title: "Notes", dataIndex: "notes", key: "notes", render: (v) => v || "—" },
  ];

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 24, marginBottom: 20, padding: "12px 16px", background: "#fafafa", borderRadius: 8, border: "1px solid #f0f0f0" }}>
        <span style={{ fontSize: 14, color: "#595959" }}>
          Total Leads:{" "}
          <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span>
        </span>

        {leadSummary?.nextFollowupCount !== undefined && (
          <span style={{ fontSize: 14, color: "#595959" }}>
            Next Follow-ups:{" "}
            <span style={{ fontWeight: 700, color: "#1677ff" }}>{leadSummary.nextFollowupCount}</span>
          </span>
        )}

        {Object.entries(statusTotals).map(([status, count]) => (
          <span key={status} style={{ fontSize: 14, color: "#595959" }}>
            {status}:{" "}
            <span style={{ fontWeight: 700, color: "#1677ff" }}>{count}</span>
          </span>
        ))}
      </div>

      <Main
        showSearch={false}
        title={totalCount > 0
          ? <span>Report{" "}<span style={{ fontSize: 14, fontWeight: 400, color: "#555" }}>— Total:{" "}<span style={{ fontWeight: "bold", color: "#1677ff" }}>{totalCount}</span></span></span>
          : "Report"}
        columns={columns}
        dataSource={flatRows}
        rowKey="key"
        extraActions={downloadMenu}
        pagination={false}
        // pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "15", "25", "50", "100"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` }}
        loading={loading}
      />
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// Reports
// ══════════════════════════════════════════════════════════════
const Reports = () => {
  const industryId = localStorage.getItem("industryId");

  const screenAccesses = (() => {
    try { return JSON.parse(localStorage.getItem("screenAccesses") || "[]"); }
    catch { return []; }
  })();
  const hasScreen = (screenName) =>
    screenAccesses.some((s) => s.screenName.toLowerCase() === screenName.toLowerCase());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchText, setSearchText] = useState("");

  const [dateRange, setDateRange] = useState(null);
  const [dateRangeError, setDateRangeError] = useState(false);
  const [leadStatusName, setLeadStatusName] = useState(null);
  const [leadSourceName, setLeadSourceName] = useState(null);
  const [leadAssignedEmployeeId, setLeadAssignedEmployeeId] = useState(null);
  const [typeName, setTypeName] = useState(null);
  const [contactType, setContactType] = useState(null);
  const [invoiceFilter, setInvoiceFilter] = useState(null);
  const [quotationStatus, setQuotationStatus] = useState(null);
  const [quotationActive, setQuotationActive] = useState(null);
  const [quotationSearch, setQuotationSearch] = useState(null);
  const [expensePaymentMode, setExpensePaymentMode] = useState(null);
  const [expenseCategoryName, setExpenseCategoryName] = useState(null);
  const [expenseCategoryId, setExpenseCategoryId] = useState(null);
  const [isContactNested, setIsContactNested] = useState(false);


  const [totalExpenseAmount, setTotalExpenseAmount] = useState(0);

  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [employeePeriod, setEmployeePeriod] = useState(null);
  const [employeeActive, setEmployeeActive] = useState(null);

  const [taskEmployeeId, setTaskEmployeeId] = useState(null);
  const [taskStatusId, setTaskStatusId] = useState(null);
  const [taskPriorityId, setTaskPriorityId] = useState(null);
  const [taskColumnType, setTaskColumnType] = useState("day");

  const [projectColumnType, setProjectColumnType] = useState("day");
  const [projectSummary, setProjectSummary] = useState(null);
  const [projectEmployeeId, setProjectEmployeeId] = useState(null);
  const [projectStatusId, setProjectStatusId] = useState(null);
  const [projectPriorityId, setProjectPriorityId] = useState(null);

  const [leadColumnType, setLeadColumnType] = useState("day");
  const [contactColumnType, setContactColumnType] = useState("day");
  const [invoiceColumnType, setInvoiceColumnType] = useState("day");
  const [salesOrderColumnType, setSalesOrderColumnType] = useState("day");
  const [purchaseColumnType, setPurchaseColumnType] = useState("day");
  const [expenseColumnType, setExpenseColumnType] = useState("day");
  const [quotationColumnType, setQuotationColumnType] = useState("day");

  const [contactServerPagination, setContactServerPagination] = useState({ total: 0, pageNumber: 1, pageSize: 100 });
  const [salesOrderServerPagination, setSalesOrderServerPagination] = useState({ total: 0, pageNumber: 1, pageSize: 100 });

  const [leadStatuses, setLeadStatuses] = useState([]);
  const [leadSources, setLeadSources] = useState([]);
  const [contactTypes, setContactTypes] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [invoiceStatuses, setInvoiceStatuses] = useState([]);
  const [quotationStatuses, setQuotationStatuses] = useState([]);
  const [roles, setRoles] = useState([]);
  const [taskStatuses, setTaskStatuses] = useState([]);
  const [taskPriorities, setTaskPriorities] = useState([]);

  const [loading, setLoading] = useState(false);
  const [modalData, setModalData] = useState([]);
  const [showActions, setShowActions] = useState(false);
  const [modalSearchText, setModalSearchText] = useState("");
  const [downloading, setDownloading] = useState(false);

  const [totalCount, setTotalCount] = useState(0);
  const [leadSummary, setLeadSummary] = useState(null);
  const [contactSummary, setContactSummary] = useState(null);
  const [salesSummary, setSalesSummary] = useState(null);
  const [purchaseSummary, setPurchaseSummary] = useState(null);
  const [invoiceSummary, setInvoiceSummary] = useState(null);
  const [quotationSummary, setQuotationSummary] = useState(null);
  const [expenseSummary, setExpenseSummary] = useState(null);
  const [employeeSummary, setEmployeeSummary] = useState(null);
  const [taskSummary, setTaskSummary] = useState(null);
  const [statusCount, setStatusCount] = useState(0);

  // const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });

  useEffect(() => {
    if (!industryId) return;
    getLeadStatuses(industryId, setLeadStatuses);
    getLeadSources(setLeadSources);
    getContactTypes(industryId, setContactTypes);
    getTaskStatuses(industryId, setTaskStatuses);
    getTaskPriorities(industryId, setTaskPriorities);
    instance.get(`/ExpenseCategory/by-industry/${industryId}`).then(r => setExpenseCategories(r.data || [])).catch(() => { });
    instance.get(`/InvoiceStatus/GetByIndustryId/${industryId}`).then(r => setInvoiceStatuses(r.data || [])).catch(() => { });
    instance.get(`/QuotationStatus/getbyindustryid/${industryId}`).then(r => setQuotationStatuses(r.data || [])).catch(() => { });
    instance.get(`/Role/by-industry/${industryId}`).then(r => setRoles(r.data || [])).catch(() => { });
  }, [industryId]);

  useEffect(() => {
    setTotalExpenseAmount(0);
    setSalesSummary({});
    setPurchaseSummary({});
    setInvoiceSummary({});
    setQuotationSummary({});
  }, [selectedItem]);

  // useEffect(() => {
  //   setPagination({ current: 1, pageSize: 10 });
  // }, [modalData]);

  // useEffect(() => {
  //   setPagination(prev => ({ ...prev, current: 1 }));
  // }, [modalSearchText]);

  const resetFilters = () => {
    setDateRange(null); setDateRangeError(false);
    setLeadStatusName(null); setLeadSourceName(null); setLeadAssignedEmployeeId(null);
    setTypeName(null); setContactType(null); setInvoiceFilter(null);
    setQuotationStatus(null); setQuotationActive(null); setQuotationSearch(null);
    setExpensePaymentMode(null); setExpenseCategoryName(null); setExpenseCategoryId(null);
    setSelectedRoleId(null); setEmployeePeriod(null); setEmployeeActive(null);
    setTaskEmployeeId(null); setTaskStatusId(null); setTaskPriorityId(null); setTaskColumnType("day");
    setProjectColumnType("day");
    setProjectSummary(null);
    setProjectEmployeeId(null);
    setProjectStatusId(null);
    setProjectPriorityId(null);
    setModalData([]); setShowActions(false); setModalSearchText("");
    setTotalCount(0); setStatusCount(0);
    setLeadSummary(null); setContactSummary(null); setSalesSummary(null);
    setPurchaseSummary(null); setInvoiceSummary(null); setQuotationSummary(null);
    setExpenseSummary(null); setEmployeeSummary(null); setTaskSummary(null);
    setLeadColumnType("day"); setContactColumnType("day");
    setExpenseColumnType("day"); setInvoiceColumnType("day");
    setSalesOrderColumnType("day"); setPurchaseColumnType("day"); setQuotationColumnType("day");
    setIsContactNested(false);
    setContactServerPagination({ total: 0, pageNumber: 1, pageSize: 100 });
    setSalesOrderServerPagination({ total: 0, pageNumber: 1, pageSize: 100 });
    // setPagination({ current: 1, pageSize: 10 }); // ← add this line
  };

  const flattenLeadRow = (row) => {
    const flat = { ...row };
    delete flat.fields;
    (row.fields || []).forEach(f => { flat[f.fieldName] = f.fieldValue; });
    return flat;
  };

  const getExportData = () => {
    const cat = selectedItem?.reportCategory;
    const type = selectedItem?.reportType;
    if (cat === "lead") {
      if (type === "month" || type === "year" || leadColumnType === "month" || leadColumnType === "year") {
        return (modalData || []).map(row => ({
          Period: row.period, Status: row.status, Source: row.source,
          "Lead Name": row.leadName, Requirement: row.leadRequirement,
          "Next Follow-up": row.nextFollowupDate, Notes: row.notes,
        }));
      }
      return (modalData || []).map(flattenLeadRow);
    }
    if (cat === "contact" && (contactColumnType === "month" || contactColumnType === "year")) {
      return (modalData || []).map(row => ({
        Period: row.period, Source: row.source, "Contact Type": row.typeName,
        "Contact Name": row.name, Phone: row.phoneNumber,
        City: row.cityName, State: row.stateName, Country: row.countryName,
      }));
    }
    if (cat === "expense" && (expenseColumnType === "month" || expenseColumnType === "year")) {
      return (modalData || []).flatMap(row =>
        (row.expenseDatas || []).map(entry => ({
          Month: row.monthName || "", Year: row.year,
          Category: row.expenseCategoryName,
          "Expense ID": entry.expenseId,
          Employee: entry.employeeName || "—",
          "Payment Mode": entry.paymentMode,
          "Amount (₹)": entry.amount,
        }))
      );
    }
    return modalData || [];
  };

  const getExportColumns = () => {
    const cat = selectedItem?.reportCategory;
    if (cat === "lead") {
      const exportData = getExportData();
      if (exportData.length === 0) return getActiveColumns().filter(c => c.dataIndex);
      if (leadColumnType === "month" || leadColumnType === "year")
        return Object.keys(exportData[0]).map(k => ({ title: k, dataIndex: k }));
      const baseColumns = getActiveColumns().filter(c => c.dataIndex);
      const fieldKeys = new Set();
      exportData.forEach(row => { Object.keys(row).forEach(k => { if (!baseColumns.find(c => c.dataIndex === k)) fieldKeys.add(k); }); });
      const skipKeys = new Set(["leadId", "industryId", "assignedToEmployeeId", "leadStatusId", "leadSourceId", "date", "month", "year", "key"]);
      const extraCols = [...fieldKeys].filter(k => !skipKeys.has(k)).map(k => ({ title: k.charAt(0).toUpperCase() + k.slice(1), dataIndex: k }));
      return [...baseColumns, ...extraCols];
    }
    if (cat === "contact" && (contactColumnType === "month" || contactColumnType === "year")) {
      const exportData = getExportData();
      if (exportData.length === 0) return getActiveColumns().filter(c => c.dataIndex);
      return Object.keys(exportData[0]).map(k => ({ title: k, dataIndex: k }));
    }
    if (cat === "expense" && (expenseColumnType === "month" || expenseColumnType === "year")) {
      const exportData = getExportData();
      if (exportData.length === 0) return [];
      return Object.keys(exportData[0]).map(k => ({ title: k, dataIndex: k }));
    }
    return getActiveColumns().filter(c => c.dataIndex);
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
      const pageW = doc.internal.pageSize.getWidth();

      const addPageHeader = (title, total) => {
        doc.setFontSize(14);
        doc.setTextColor(29, 43, 95);
        doc.setFont(undefined, "bold");
        doc.text(`Report — ${title}`, 14, 14);
        doc.setFontSize(9);
        doc.setFont(undefined, "normal");
        doc.setTextColor(100);
        doc.text(`Total Records: ${total}   |   Generated: ${dayjs().format("DD/MM/YYYY HH:mm")}`, 14, 21);
      };

      const addSectionBand = (y, label, bgColor = [29, 43, 95], textColor = [255, 255, 255]) => {
        doc.setFillColor(...bgColor);
        doc.roundedRect(14, y, pageW - 28, 9, 2, 2, "F");
        doc.setFontSize(9);
        doc.setFont(undefined, "bold");
        doc.setTextColor(...textColor);
        doc.text(label, 18, y + 6);
        return y + 12;
      };

      const addSubBand = (y, label, bgColor = [240, 244, 255], textColor = [29, 43, 95]) => {
        doc.setFillColor(...bgColor);
        doc.rect(14, y, pageW - 28, 7, "F");
        doc.setFontSize(8);
        doc.setFont(undefined, "bold");
        doc.setTextColor(...textColor);
        doc.text(label, 18, y + 5);
        return y + 9;
      };

      const addSummaryStats = (y, stats) => {
        let sx = 80;
        stats.forEach(({ label, val }) => {
          doc.setFontSize(7);
          doc.setFont(undefined, "normal");
          doc.setTextColor(180, 210, 255);
          doc.text(label, sx, y - 8);
          doc.setFont(undefined, "bold");
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(8);
          doc.text(String(val ?? "—"), sx, y - 3);
          sx += 36;
        });
      };

      const addSubTable = (startY, head, body, headColor = [29, 43, 95], altColor = [248, 250, 255]) => {
        autoTable(doc, {
          startY,
          head: [head],
          body,
          theme: "grid",
          styles: { fontSize: 7, cellPadding: 1.8, halign: "center", valign: "middle", overflow: "linebreak" },
          headStyles: { fillColor: headColor, textColor: 255, fontStyle: "bold", fontSize: 7 },
          bodyStyles: { textColor: 30 },
          alternateRowStyles: { fillColor: altColor },
          margin: { left: 18, right: 14 },
        });
        return doc.lastAutoTable.finalY + 4;
      };

      const addFooterBand = (y, label) => {
        doc.setFillColor(241, 245, 249);
        doc.rect(18, y, pageW - 32, 6, "F");
        doc.setFontSize(7.5);
        doc.setFont(undefined, "bold");
        doc.setTextColor(71, 85, 105);
        doc.text(label, 22, y + 4.2);
        return y + 9;
      };

      const checkPage = (y, threshold = 170) => {
        if (y > threshold) { doc.addPage(); return 14; }
        return y;
      };

      const rs = (v) => v != null ? `Rs.${Number(v).toLocaleString("en-IN")}` : "—";
      const sv = (v) => (v === null || v === undefined) ? "—" : String(v);
      const sd = (v) => v ? dayjs(v).format("DD/MM/YYYY") : "—";

      const cat = selectedItem?.reportCategory;
      const label = selectedItem?.label || "Report";

      // ════════════════════════════════════════════
      // INVOICE Month / Year
      // ════════════════════════════════════════════
      if (isInvoiceExpandable) {
        addPageHeader(label, modalData.length);
        let y = 28;
        modalData.forEach((row, ri) => {
          y = checkPage(y);
          const summaryLabel = `${row.monthName || ""} ${row.year || ""}`.trim();
          doc.setFillColor(29, 43, 95);
          doc.roundedRect(14, y, pageW - 28, 10, 2, 2, "F");
          doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.setTextColor(255, 255, 255);
          doc.text(summaryLabel, 18, y + 6.5);
          addSummaryStats(y + 10, [
            { label: "Total Invoices", val: sv(row.totalInvoices ?? row.count) },
            { label: "Total Items", val: sv(row.totalItems) },
            { label: "Sub Total", val: rs(row.subTotal) },
            { label: "Discount", val: rs(row.discount) },
            { label: "GST", val: rs(row.gst) },
            { label: "Net Amount", val: rs(row.netAmount) },
          ]);
          y += 14;

          (row.invoiceStatusCounts || []).forEach((group) => {
            y = checkPage(y);
            const statusName = group.statusName || group.invoiceStatusName || "—";
            const invoices = group.invoices || group.invoiceDatas || [];
            y = addSubBand(y, `Invoice Status: ${statusName} (${group.count ?? invoices.length})`);
            if (invoices.length > 0) {
              y = addSubTable(y,
                ["Invoice No", "Contact", "Phone", "Invoice Date", "Items", "Sub Total", "Discount", "GST"],
                invoices.map(inv => [
                  sv(inv.invoiceNo || inv.invoiceNumber),
                  sv(inv.contactName || inv.contact),
                  sv(inv.phoneNumber || inv.phone),
                  sd(inv.invoiceDate),
                  sv(inv.totalItems ?? inv.items),
                  rs(inv.subTotal), rs(inv.discount), rs(inv.gst),
                ])
              );
              y = addFooterBand(y, `${invoices.length} ${invoices.length === 1 ? "INVOICE" : "INVOICES"}`);
            }
          });

          const topProducts = row.topSelledProducts || row.topProducts || [];
          if (topProducts.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Top Sold Products", [255, 247, 237], [194, 65, 12]);
            y = addSubTable(y,
              ["Product Name", "Product Code", "Total Qty", "Total Invoices", "Sub Total", "Discount", "GST", "Net Amount"],
              topProducts.map(p => [
                sv(p.productName), sv(p.productCode),
                sv(p.totalQty ?? p.quantity), sv(p.totalInvoices ?? p.invoiceCount),
                rs(p.subTotal), rs(p.discount), rs(p.gst), rs(p.netAmount),
              ]),
              [194, 65, 12], [255, 251, 245]
            );
          }

          const topBrands = row.topSelledBrands || [];
          if (topBrands.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Top Sold Brands", [240, 253, 244], [21, 128, 61]);
            y = addSubTable(y,
              ["Brand Name", "Total Qty", "Total Invoices", "Sub Total", "Discount", "GST", "Net Amount"],
              topBrands.map(b => [
                sv(b.brandName), sv(b.totalQty), sv(b.totalInvoices),
                rs(b.subTotal), rs(b.discount), rs(b.gst), rs(b.netAmount),
              ]),
              [21, 128, 61], [240, 253, 244]
            );
          }

          if (ri < modalData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(14, y, pageW - 14, y);
            y += 6;
          }
        });
      }

      // ════════════════════════════════════════════
      // PURCHASE Month / Year
      // ════════════════════════════════════════════
      else if (isPurchaseExpandable) {
        addPageHeader(label, modalData.length);
        let y = 28;
        modalData.forEach((row, ri) => {
          y = checkPage(y);
          const periodLabel = `${row.monthName || ""} ${row.year || ""}`.trim();
          doc.setFillColor(29, 43, 95);
          doc.roundedRect(14, y, pageW - 28, 10, 2, 2, "F");
          doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.setTextColor(255, 255, 255);
          doc.text(periodLabel, 18, y + 6.5);
          addSummaryStats(y + 10, [
            { label: "Total Orders", val: sv(row.totalOrders ?? row.count) },
            { label: "Total Amount", val: rs(row.totalAmount) },
            { label: "Total Tax", val: rs(row.totalTax) },
          ]);
          y += 14;

          const suppliers = row.supplierSummary || [];
          if (suppliers.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Supplier Summary", [240, 244, 255], [29, 43, 95]);
            y = addSubTable(y,
              ["Supplier Name", "Total Orders", "Total Amount", "Total Tax"],
              suppliers.map(s => [
                sv(s.supplierName || s.contactName),
                sv(s.totalOrders ?? s.count),
                rs(s.totalAmount), rs(s.totalTax),
              ])
            );
          }

          const topProducts = row.topProducts || [];
          if (topProducts.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Top Products", [255, 247, 237], [194, 65, 12]);
            y = addSubTable(y,
              ["Product Name", "Product Code", "Total Qty", "Total Orders", "Total Amount"],
              topProducts.map(p => [
                sv(p.productName), sv(p.productCode),
                sv(p.totalQty ?? p.quantity),
                sv(p.totalOrders ?? p.orderCount),
                rs(p.totalAmount),
              ]),
              [194, 65, 12], [255, 251, 245]
            );
          }

          const dailyTrend = row.dailyTrend || [];
          if (dailyTrend.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Daily Trend", [240, 253, 244], [21, 128, 61]);
            y = addSubTable(y,
              ["Date", "Total Orders", "Total Amount"],
              dailyTrend.map(d => [sd(d.date), sv(d.totalOrders ?? d.count), rs(d.totalAmount)]),
              [21, 128, 61], [240, 253, 244]
            );
          }

          if (ri < modalData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(14, y, pageW - 14, y);
            y += 6;
          }
        });
      }

      // ════════════════════════════════════════════
      // SALES ORDER Month / Year
      // ════════════════════════════════════════════
      else if (isSalesOrderExpandable) {
        addPageHeader(label, modalData.length);
        let y = 28;
        modalData.forEach((row, ri) => {
          y = checkPage(y);
          const periodLabel = `${row.monthName || ""} ${row.year || ""}`.trim();
          doc.setFillColor(29, 43, 95);
          doc.roundedRect(14, y, pageW - 28, 10, 2, 2, "F");
          doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.setTextColor(255, 255, 255);
          doc.text(periodLabel, 18, y + 6.5);
          addSummaryStats(y + 10, [
            { label: "Total Orders", val: sv(row.totalOrders ?? row.count) },
            { label: "Total Amount", val: rs(row.totalAmount) },
            { label: "Total Tax", val: rs(row.totalTax) },
          ]);
          y += 14;

          const customers = row.customerSummary || row.contactSummary || [];
          if (customers.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Customer Summary");
            y = addSubTable(y,
              ["Customer Name", "Total Orders", "Total Amount", "Total Tax"],
              customers.map(c => [
                sv(c.customerName || c.contactName),
                sv(c.totalOrders ?? c.count),
                rs(c.totalAmount), rs(c.totalTax),
              ])
            );
          }

          const topProducts = row.topProducts || [];
          if (topProducts.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Top Products", [255, 247, 237], [194, 65, 12]);
            y = addSubTable(y,
              ["Product Name", "Product Code", "Total Qty", "Total Orders", "Sub Total", "Discount", "GST", "Net Amount"],
              topProducts.map(p => [
                sv(p.productName), sv(p.productCode),
                sv(p.totalQty ?? p.quantity),
                sv(p.totalOrders ?? p.orderCount),
                rs(p.subTotal), rs(p.discount), rs(p.gst), rs(p.netAmount),
              ]),
              [194, 65, 12], [255, 251, 245]
            );
          }

          if (ri < modalData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(14, y, pageW - 14, y);
            y += 6;
          }
        });
      }

      // ════════════════════════════════════════════
      // QUOTATION Month / Year
      // ════════════════════════════════════════════
      else if (isQuotationExpandable) {
        addPageHeader(label, modalData.length);
        let y = 28;
        modalData.forEach((row, ri) => {
          y = checkPage(y);
          const periodLabel = `${row.monthName || ""} ${row.year || ""}`.trim();
          doc.setFillColor(29, 43, 95);
          doc.roundedRect(14, y, pageW - 28, 10, 2, 2, "F");
          doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.setTextColor(255, 255, 255);
          doc.text(periodLabel, 18, y + 6.5);
          addSummaryStats(y + 10, [
            { label: "Total Quotations", val: sv(row.totalQuotations ?? row.count) },
            { label: "Total Amount", val: rs(row.totalAmount) },
          ]);
          y += 14;

          const statusCounts = row.quotationStatusCounts || [];
          if (statusCounts.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Status Summary");
            y = addSubTable(y,
              ["Status", "Count", "Total Amount"],
              statusCounts.map(s => [
                sv(s.statusName), sv(s.count), rs(s.totalAmount),
              ])
            );
          }

          const topProducts = row.topProducts || [];
          if (topProducts.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Top Products", [255, 247, 237], [194, 65, 12]);
            y = addSubTable(y,
              ["Product Name", "Product Code", "Total Qty", "Total Quotations", "Total Amount"],
              topProducts.map(p => [
                sv(p.productName), sv(p.productCode),
                sv(p.totalQty ?? p.quantity),
                sv(p.totalQuotations ?? p.quotationCount),
                rs(p.totalAmount),
              ]),
              [194, 65, 12], [255, 251, 245]
            );
          }

          if (ri < modalData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(14, y, pageW - 14, y);
            y += 6;
          }
        });
      }

      // ════════════════════════════════════════════
      // EXPENSE Month / Year
      // ════════════════════════════════════════════
      else if (isExpenseExpandable) {
        addPageHeader(label, modalData.length);
        let y = 28;
        modalData.forEach((row, ri) => {
          y = checkPage(y);
          const periodLabel = `${row.monthName || ""} ${row.year || ""}`.trim();
          doc.setFillColor(29, 43, 95);
          doc.roundedRect(14, y, pageW - 28, 10, 2, 2, "F");
          doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.setTextColor(255, 255, 255);
          doc.text(`${periodLabel} — ${sv(row.expenseCategoryName)}`, 18, y + 6.5);
          addSummaryStats(y + 10, [
            { label: "Total Amount", val: rs(row.totalAmount) },
            { label: "Count", val: sv(row.count) },
            { label: "Cash", val: sv(row.cashCount) },
            { label: "UPI", val: sv(row.upiCount) },
            { label: "Card", val: sv(row.cardCount) },
          ]);
          y += 14;

          const entries = row.expenseDatas || [];
          if (entries.length > 0) {
            y = checkPage(y);
            y = addSubTable(y,
              ["Employee", "Payment Mode", "Amount (Rs.)"],
              entries.map(e => [
                sv(e.employeeName || "Unassigned"),
                sv(e.paymentMode),
                rs(e.amount),
              ])
            );
            y = addFooterBand(y, `${entries.length} ${entries.length === 1 ? "COUNT" : "COUNTS"}   |   Total: Rs.${entries.reduce((s, e) => s + (e.amount || 0), 0).toLocaleString("en-IN")}`);
          }

          if (ri < modalData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(14, y, pageW - 14, y);
            y += 6;
          }
        });
      }

      // ════════════════════════════════════════════
      // TASK Month / Year
      // ════════════════════════════════════════════
      else if (isTaskExpandable) {
        addPageHeader(label, modalData.length);
        let y = 28;
        modalData.forEach((row, ri) => {
          y = checkPage(y);
          const periodLabel = `${row.monthName || row.month || ""} ${row.year || ""}`.trim();
          doc.setFillColor(29, 43, 95);
          doc.roundedRect(14, y, pageW - 28, 10, 2, 2, "F");
          doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.setTextColor(255, 255, 255);
          doc.text(periodLabel, 18, y + 6.5);
          addSummaryStats(y + 10, [
            { label: "Total Tasks", val: sv(row.totalTasks) },
            { label: "Completed", val: sv(row.completedTasks) },
            { label: "Pending", val: sv(row.pendingTasks) },
            { label: "Overdue", val: sv(row.overdueTasks) },
          ]);
          y += 14;

          const taskTableCols = ["Task Name", "Assigned To", "Due Date", "Priority", "Status"];
          const taskRowMapper = t => [
            sv(t.taskName || t.title),
            sv(t.assignedToName || t.employeeName),
            sd(t.dueDate),
            sv(t.priorityName || t.priority),
            sv(t.statusName || t.status),
          ];

          const pending = row.pendingTaskList || row.topPendingTasks || [];
          if (pending.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, `Pending Tasks (${pending.length})`, [255, 247, 237], [194, 65, 12]);
            y = addSubTable(y, taskTableCols, pending.map(taskRowMapper), [194, 65, 12], [255, 251, 245]);
          }

          const overdue = row.overdueTasksList || [];
          if (overdue.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, `Overdue Tasks (${overdue.length})`, [254, 242, 242], [153, 27, 27]);
            y = addSubTable(y, taskTableCols, overdue.map(taskRowMapper), [153, 27, 27], [254, 242, 242]);
          }

          const completed = row.completedTaskList || [];
          if (completed.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, `Completed Tasks (${completed.length})`, [240, 253, 244], [21, 128, 61]);
            y = addSubTable(y, taskTableCols, completed.map(taskRowMapper), [21, 128, 61], [240, 253, 244]);
          }

          const highPriority = row.highPriorityTasks || [];
          if (highPriority.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, `High Priority Tasks (${highPriority.length})`, [240, 244, 255], [29, 43, 95]);
            y = addSubTable(y, taskTableCols, highPriority.map(taskRowMapper));
          }

          if (ri < modalData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(14, y, pageW - 14, y);
            y += 6;
          }
        });
      }

      // ════════════════════════════════════════════
      // PROJECT Month / Year
      // ════════════════════════════════════════════
      else if (isProjectExpandable) {
        addPageHeader(label, modalData.length);
        let y = 28;
        modalData.forEach((row, ri) => {
          y = checkPage(y);
          const periodLabel = `${row.monthName || ""} ${row.year || ""}`.trim();
          doc.setFillColor(29, 43, 95);
          doc.roundedRect(14, y, pageW - 28, 10, 2, 2, "F");
          doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.setTextColor(255, 255, 255);
          doc.text(periodLabel, 18, y + 6.5);
          addSummaryStats(y + 10, [
            { label: "Total Projects", val: sv(row.totalProjects) },
            { label: "Completed", val: sv(row.projectsCompleted) },
            { label: "Pending", val: sv(row.projectsPending) },
            { label: "Total Budget", val: rs(row.totalBudget) },
          ]);
          y += 14;

          const statusDist = row.statusDistribution || [];
          if (statusDist.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Status Distribution");
            y = addSubTable(y,
              ["Status", "Count", "Budget"],
              statusDist.map(s => [sv(s.statusName || s.status), sv(s.count), rs(s.budget)])
            );
          }

          const topProjects = row.topProjects || [];
          if (topProjects.length > 0) {
            y = checkPage(y);
            y = addSubBand(y, "Top Projects", [255, 247, 237], [194, 65, 12]);
            y = addSubTable(y,
              ["Project Name", "Status", "Start Date", "End Date", "Budget", "Manager"],
              topProjects.map(p => [
                sv(p.projectName || p.name),
                sv(p.statusName || p.status),
                sd(p.startDate), sd(p.endDate),
                rs(p.budget),
                sv(p.managerName || p.assignedTo),
              ]),
              [194, 65, 12], [255, 251, 245]
            );
          }

          if (row.timelineMetrics) {
            const tm = row.timelineMetrics;
            y = checkPage(y);
            y = addSubBand(y, "Timeline Metrics", [240, 253, 244], [21, 128, 61]);
            y = addSubTable(y,
              ["On Time", "Delayed", "Avg Duration (days)", "Completion Rate"],
              [[
                sv(tm.onTime), sv(tm.delayed),
                sv(tm.avgDurationDays ?? tm.avgDuration),
                sv(tm.completionRate != null ? `${tm.completionRate}%` : null),
              ]],
              [21, 128, 61], [240, 253, 244]
            );
          }

          if (row.resourceMetrics) {
            const rm = row.resourceMetrics;
            y = checkPage(y);
            y = addSubBand(y, "Resource Metrics", [240, 244, 255], [29, 43, 95]);
            y = addSubTable(y,
              ["Total Members", "Avg Members/Project", "Total Budget Used", "Avg Budget/Project"],
              [[
                sv(rm.totalMembers), sv(rm.avgMembersPerProject),
                rs(rm.totalBudgetUsed), rs(rm.avgBudgetPerProject),
              ]]
            );
          }

          if (ri < modalData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(14, y, pageW - 14, y);
            y += 6;
          }
        });
      }

      // ════════════════════════════════════════════
      // ALL OTHER REPORTS (flat table)
      // ════════════════════════════════════════════
      else {
        const exportData = getExportData();
        const allCols = getExportColumns();
        const skipInPDF = new Set([
          "leadId", "industryId", "assignedToEmployeeId", "leadStatusId", "leadSourceId",
          "date", "month", "year", "key", "fields",
          "expenseId", "contactId", "salesOrderId", "purchaseId", "invoiceId", "quotationId", "taskId", "projectId"
        ]);
        const cols = allCols.filter(c => c.dataIndex && !skipInPDF.has(c.dataIndex));

        addPageHeader(label, exportData.length);

        const body = exportData.map(row =>
          cols.map(c => {
            const val = row[c.dataIndex];
            if (val === null || val === undefined || val === "") return "—";
            if (typeof val === "string" && val.match(/^\d{4}-\d{2}-\d{2}T/)) return dayjs(val).format("DD/MM/YYYY");
            return String(val);
          })
        );

        autoTable(doc, {
          startY: 26,
          head: [cols.map(c => c.title)],
          body,
          theme: "grid",
          tableWidth: "auto",
          styles: { fontSize: 6.5, halign: "center", valign: "middle", cellPadding: 1.5, overflow: "linebreak", minCellWidth: 12 },
          headStyles: { fillColor: [29, 43, 95], textColor: 255, fontStyle: "bold", fontSize: 6.5 },
          bodyStyles: { textColor: 30 },
          alternateRowStyles: { fillColor: [248, 250, 255] },
          columnStyles: cols.reduce((acc, c, i) => {
            const wide = ["leadName", "companyName", "email", "notes", "leadRequirement", "Lead Name", "Notes", "Requirement", "name", "Contact Name", "Category", "Employee"];
            const medium = ["phoneNumber", "nextFollowupDate", "createdAt", "employeeName", "leadSourceName", "leadStatusName", "Next Follow-up", "Source", "Status", "Period", "typeName", "Contact Type", "cityName", "stateName", "Payment Mode"];
            if (wide.includes(c.dataIndex) || wide.includes(c.title)) acc[i] = { cellWidth: 28 };
            else if (medium.includes(c.dataIndex) || medium.includes(c.title)) acc[i] = { cellWidth: 20 };
            else acc[i] = { cellWidth: 14 };
            return acc;
          }, {}),
          margin: { left: 8, right: 8 },
        });
      }

      // ── Page numbers on all pages ──
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(150);
        doc.text(`Page ${i} of ${pageCount}`, pageW - 25, doc.internal.pageSize.getHeight() - 5);
      }

      doc.save(`${label}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadExcel = async () => {
    setDownloading(true);
    try {
      const cat = selectedItem?.reportCategory;
      const type = selectedItem?.reportType;
      const [from, to] = dateRange || [];
      if (cat === "lead" && type === "month") {
        const params = new URLSearchParams({ IndustryId: industryId });
        if (from) params.append("FromDate", dayjs(from).format("YYYY/MM/DD"));
        if (to) params.append("ToDate", dayjs(to).format("YYYY/MM/DD"));
        const response = await fetch(`${instance.defaults.baseURL}/LeadReport/download-monthwise-excel?${params}`, { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } });
        if (!response.ok) throw new Error("Month-wise download failed");
        const blob = await response.blob();
        const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${selectedItem?.label || "MonthWise_Lead_Report"}.xlsx`; link.click(); URL.revokeObjectURL(link.href);
        return;
      }
      if (cat === "lead" && type === "year") {
        const params = new URLSearchParams({ IndustryId: industryId });
        if (from) params.append("FromDate", dayjs(from).format("YYYY/MM/DD"));
        if (to) params.append("ToDate", dayjs(to).format("YYYY/MM/DD"));
        const response = await fetch(`${instance.defaults.baseURL}/LeadReport/download-yearwise-excel?${params}`, { headers: { Authorization: instance.defaults.headers.common["Authorization"] || "" } });
        if (!response.ok) throw new Error("Year-wise download failed");
        const blob = await response.blob();
        const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${selectedItem?.label || "YearWise_Lead_Report"}.xlsx`; link.click(); URL.revokeObjectURL(link.href);
        return;
      }
      if (cat === "contact" && type === "month") { await downloadContactMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "contact" && type === "year") { await downloadContactYearExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "salesOrder" && type === "month") { await downloadSalesOrderMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "salesOrder" && type === "year") { await downloadSalesOrderYearExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "purchase" && type === "month") { await downloadPurchaseMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "purchase" && type === "year") { await downloadPurchaseYearExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "expense" && type === "month") { await downloadExpenseMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "expense" && type === "year") { await downloadExpenseYearExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "quotation" && type === "month") { await downloadQuotationMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "quotation" && type === "year") { await downloadQuotationYearExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "invoice" && type === "month") { await downloadInvoiceMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "invoice" && type === "year") { await downloadInvoiceYearExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "task" && type === "month") { await downloadTaskMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "task" && type === "year") { await downloadTaskYearExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "project" && type === "month") { await downloadProjectMonthExcel(industryId, from, to, selectedItem?.label); return; }
      if (cat === "project" && type === "year") { await downloadProjectYearExcel(industryId, from, to, selectedItem?.label); return; }

      const exportData = getExportData();
      const cols = getExportColumns();
      const sheetData = exportData.map((row) => {
        const out = {};
        cols.forEach((c) => {
          const val = row[c.dataIndex];
          if (val === null || val === undefined) { out[c.title] = "—"; }
          else if (typeof val === "string" && val.match(/^\d{4}-\d{2}-\d{2}T/)) { out[c.title] = dayjs(val).format("DD/MM/YYYY"); }
          else { out[c.title] = val; }
        });
        return out;
      });
      const ws = XLSX.utils.json_to_sheet(sheetData);
      ws["!cols"] = cols.map((c) => ({ wch: Math.max(c.title.length, ...sheetData.map((r) => String(r[c.title] ?? "").length)) + 2 }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Report");
      XLSX.writeFile(wb, `${selectedItem?.label || "Report"}.xlsx`);
    } catch (err) { console.error("Excel download failed:", err); }
    finally { setDownloading(false); }
  };

  const handlePrint = async () => {
    setDownloading(true);
    try {
      const exportData = getExportData();
      const cols = getExportColumns();
      const htmlContent = `<html><head><title>${selectedItem?.label}</title>
        <style>@media print{@page{margin:.5cm;size:landscape}body{margin:.5cm}}
        body{font-family:Arial,sans-serif;font-size:10px;padding:10px}
        h3{text-align:center;margin-bottom:8px;font-size:14px}
        .meta{text-align:right;font-size:10px;margin-bottom:8px;color:#555}
        table{border-collapse:collapse;width:100%;margin-top:6px}
        th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;font-size:9px}
        th{background-color:#0066cc;color:#fff;font-weight:bold}
        tr:nth-child(even){background-color:#f9f9f9}
        .footer{margin-top:20px;font-size:10px;text-align:right}</style></head><body>
        <h3>${selectedItem?.label}</h3>
        <div class="meta">Generated: ${dayjs().format("DD/MM/YYYY HH:mm")}</div>
        <table><thead><tr>${cols.map(c => `<th>${c.title}</th>`).join("")}</tr></thead>
        <tbody>${exportData.map(row => `<tr>${cols.map(c => {
        const val = row[c.dataIndex];
        if (val === null || val === undefined) return "<td>—</td>";
        if (typeof val === "string" && val.match(/^\d{4}-\d{2}-\d{2}T/)) return `<td>${dayjs(val).format("DD/MM/YYYY")}</td>`;
        return `<td>${val}</td>`;
      }).join("")}</tr>`).join("")}</tbody></table>
        <div class="footer">Total Records: <strong>${exportData.length}</strong></div>
        <script>window.onload=function(){setTimeout(()=>{window.print();window.close();},500);};</script>
        </body></html>`;
      const iframe = document.createElement("iframe"); iframe.style.display = "none"; document.body.appendChild(iframe);
      iframe.contentDocument.open(); iframe.contentDocument.write(htmlContent); iframe.contentDocument.close();
    } finally { setTimeout(() => setDownloading(false), 800); }
  };

  // ── hideDatePicker: categories that manage their own date picker ──
  const hideDatePicker =
    (selectedItem?.reportType === "status" && selectedItem?.reportCategory === "lead") ||
    (selectedItem?.reportType === "type" && selectedItem?.reportCategory === "contact") ||
    (selectedItem?.reportType === "type" && selectedItem?.reportCategory === "purchase") ||
    selectedItem?.reportCategory === "employee" ||
    selectedItem?.reportCategory === "task" ||
    selectedItem?.reportCategory === "project";

  const handleItemClick = (item, category) => { setSelectedItem({ ...item, reportCategory: category }); setIsModalOpen(true); resetFilters(); };
  const handleClose = () => { setIsModalOpen(false); setSelectedItem(null); resetFilters(); };

  const fetchContactReport = (pageNumber = 1, pageSize = 100) => {
    if (!selectedItem || selectedItem.reportCategory !== "contact") return;
    const [from, to] = dateRange || [];
    getContactReport(industryId, selectedItem.reportType,
      from ? dayjs(from).format("YYYY-MM-DD") : undefined,
      to ? dayjs(to).add(1, "day").format("YYYY-MM-DD") : undefined,
      typeName,
      null, setModalData, setLoading, setShowActions, setTotalCount,
      setContactSummary, setIsContactNested, setContactColumnType,
      pageNumber, pageSize, setContactServerPagination);
  };

  const fetchSalesOrderReport = (pageNumber = 1, pageSize = 100) => {
    if (!selectedItem || selectedItem.reportCategory !== "salesOrder") return;
    const [from, to] = dateRange || [];
    getSalesOrderReport(industryId, selectedItem.reportType,
      from ? dayjs(from).format("YYYY-MM-DD") : undefined,
      to ? dayjs(to).format("YYYY-MM-DD") : undefined,
      setModalData, setLoading, setShowActions, setTotalCount,
      setSalesSummary, setSalesOrderColumnType,
      pageNumber, pageSize, setSalesOrderServerPagination);
  };

  const getActiveColumns = () => {
    const cat = selectedItem?.reportCategory;
    if (cat === "lead") {
      const rtype = selectedItem?.reportType;
      if (leadColumnType === "month" || rtype === "month") return leadMonthColumns;
      if (leadColumnType === "year" || rtype === "year") return leadYearColumns;
      if (leadColumnType === "status") return leadStatusColumns;
      return leadColumns;
    }
    if (cat === "contact") {
      if (contactColumnType === "month" || selectedItem?.reportType === "month") return contactMonthColumns;
      if (contactColumnType === "year" || selectedItem?.reportType === "year") return contactYearColumns;
      if (isContactNested) return [{ title: "Name", dataIndex: "month" }, { title: "Count", dataIndex: "total" }];
      return contactColumns;
    }
    if (cat === "salesOrder") {
      if (salesOrderColumnType === "month" || selectedItem?.reportType === "month") return salesOrderMonthColumns;
      if (salesOrderColumnType === "year" || selectedItem?.reportType === "year") return salesOrderYearColumns;
      return salesOrderColumns;
    }
    if (cat === "purchase") {
      if (purchaseColumnType === "month") return purchaseMonthColumns;
      if (purchaseColumnType === "year") return purchaseYearColumns;
      return purchaseOrderColumns;
    }
    if (cat === "invoice") {
      if (invoiceColumnType === "month") return invoiceMonthColumns;
      if (invoiceColumnType === "year") return invoiceYearColumns;
      return invoiceColumns;
    }
    if (cat === "quotation") {
      if (quotationColumnType === "month") return quotationMonthColumns;
      if (quotationColumnType === "year") return quotationYearColumns;
      return quotationColumns;
    }
    if (cat === "expense") {
      if (expenseColumnType === "month") return expenseMonthColumns;
      if (expenseColumnType === "year") return expenseYearColumns;
      return expenseColumns;
    }
    if (cat === "employee") return employeeColumns;
    if (cat === "task") {
      if (taskColumnType === "month") return taskMonthColumns;
      if (taskColumnType === "year") return taskYearColumns;
      return taskColumns;
    }
    if (cat === "project") {
      if (projectColumnType === "month") return projectMonthColumns;
      if (projectColumnType === "year") return projectYearColumns;
      return projectColumns;
    }
    return leadColumns;
  };

  const isContactDayServerPaged = selectedItem?.reportCategory === "contact" && contactColumnType === "day";
  const isSalesOrderDayServerPaged = selectedItem?.reportCategory === "salesOrder" && salesOrderColumnType === "day";

  const isExpenseExpandable = selectedItem?.reportCategory === "expense" && (expenseColumnType === "month" || expenseColumnType === "year");
  const isPurchaseExpandable = selectedItem?.reportCategory === "purchase" && (purchaseColumnType === "month" || purchaseColumnType === "year");
  const isSalesOrderExpandable = selectedItem?.reportCategory === "salesOrder" && (salesOrderColumnType === "month" || salesOrderColumnType === "year");
  const isQuotationExpandable = selectedItem?.reportCategory === "quotation" && (quotationColumnType === "month" || quotationColumnType === "year");
  const isInvoiceExpandable = selectedItem?.reportCategory === "invoice" && (invoiceColumnType === "month" || invoiceColumnType === "year");
  const isTaskExpandable = selectedItem?.reportCategory === "task" && (taskColumnType === "month" || taskColumnType === "year");
  const isProjectExpandable = selectedItem?.reportCategory === "project" && (projectColumnType === "month" || projectColumnType === "year");

  const filteredTableData = (() => {
    if (isContactDayServerPaged) return modalData || [];
    if (isSalesOrderDayServerPaged) return modalData || [];
    if (isExpenseExpandable) return modalData || [];
    const isNested = selectedItem?.reportCategory === "contact" && isContactNested;
    if (isNested) return modalData;
    return (modalData || []).filter(row => {
      const flatFields = (row.fields || []).map(f => f.fieldValue ?? "").join(" ");
      const rowValues = Object.values(row).filter(v => typeof v !== "object").map(v => String(v ?? "")).join(" ");
      return (rowValues + " " + flatFields).toLowerCase().includes(modalSearchText.toLowerCase());
    });
  })();

  const filteredSections = sections
    .filter((s) => hasScreen(s.screenName))
    .map((s) => ({
      ...s,
      items: s.items.filter((i) =>
        i.label.toLowerCase().includes(searchText.toLowerCase())
      ),
    }))
    .filter((s) => s.items.length > 0);

  const downloadMenu = showActions && modalData.length > 0 ? (
    <Dropdown disabled={downloading}
      menu={{
        items: [
          { key: "excel", label: downloading ? "Preparing..." : "Download Excel", disabled: downloading },
          { key: "pdf", label: downloading ? "Preparing..." : "Download PDF", disabled: downloading },
          { key: "print", label: downloading ? "Preparing..." : "Print", disabled: downloading },
        ],
        onClick: ({ key }) => {
          if (downloading) return;
          if (key === "excel") handleDownloadExcel();
          if (key === "pdf") handleDownloadPDF();
          if (key === "print") handlePrint();
        },
      }} placement="bottomRight" arrow>
      <Button className="custom-btn" type="primary" loading={downloading}>
        {downloading ? "Preparing..." : "Download"} {!downloading && <DownloadOutlined />}
      </Button>
    </Dropdown>
  ) : null;

  // const contactDayPagination = isContactDayServerPaged
  //   ? { current: contactServerPagination.pageNumber, pageSize: contactServerPagination.pageSize, total: contactServerPagination.total || totalCount, showSizeChanger: true, pageSizeOptions: ["25", "50", "100", "200"], getPopupContainer: (trigger) => trigger.parentNode, showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}`, onChange: (page, size) => { setContactServerPagination(prev => ({ ...prev, pageNumber: page, pageSize: size })); fetchContactReport(page, size); } }
  //   : { pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "25", "50", "100"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` };

  // const salesOrderDayPagination = isSalesOrderDayServerPaged
  //   ? { current: salesOrderServerPagination.pageNumber, pageSize: salesOrderServerPagination.pageSize, total: salesOrderServerPagination.total || totalCount, showSizeChanger: true, pageSizeOptions: ["25", "50", "100", "200"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}`, onChange: (page, size) => { setSalesOrderServerPagination(prev => ({ ...prev, pageNumber: page, pageSize: size })); fetchSalesOrderReport(page, size); } }
  //   : { pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "25", "50", "100"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` };

  // const getActivePagination = () => {
  //   if (isContactDayServerPaged) return contactDayPagination;
  //   if (isSalesOrderDayServerPaged) return salesOrderDayPagination;
  //   return {
  //     current: pagination.current,
  //     pageSize: pagination.pageSize,
  //     total: totalCount || filteredTableData.length,
  //     showSizeChanger: true,
  //     pageSizeOptions: ["10", "25", "50", "100"],
  //     showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}`,
  //     getPopupContainer: (trigger) => trigger.parentNode,  // ← add this
  //     // onChange: (page, pageSize) => {
  //     //   setPagination({ current: page, pageSize });
  //     // },
  //   };
  // };

  const handleShowReport = () => {
    // setPagination({ current: 1, pageSize: 10 });
    if (!selectedItem) return;
    // task and project both require date range
    if (
      selectedItem.reportCategory === "task" ||
      selectedItem.reportCategory === "project"
    ) {
      if (!dateRange || !dateRange[0] || !dateRange[1]) { setDateRangeError(true); return; }
    } else if (!hideDatePicker && (!dateRange || !dateRange[0] || !dateRange[1])) {
      setDateRangeError(true); return;
    }
    setDateRangeError(false);
    const [from, to] = dateRange || [];
    const fromStr = from ? dayjs(from).format("YYYY-MM-DD") : undefined;
    const toStr = to ? dayjs(to).format("YYYY-MM-DD") : undefined;
    const { reportCategory, reportType } = selectedItem;

    if (reportCategory === "lead") {
      const toDateStr = reportType === "month"
        ? dayjs(dateRange[1]).endOf("month").add(1, "day").format("YYYY-MM-DD")
        : reportType === "year"
          ? dayjs(dateRange[1]).endOf("year").add(1, "day").format("YYYY-MM-DD")
          : dayjs(dateRange[1]).add(1, "day").format("YYYY-MM-DD");

      getLeadReport(
        industryId, reportType, fromStr,
        toDateStr,   // ✅ replaces the hardcoded add(1,"day")
        leadStatusName, leadSourceName, leadAssignedEmployeeId,
        setModalData, setLoading, setShowActions,
        setTotalCount, setLeadSummary, setLeadColumnType
      );
    } else if (reportCategory === "contact") {
      setContactServerPagination({ total: 0, pageNumber: 1, pageSize: 100 });

      const toDateStr = reportType === "month"
        ? dayjs(dateRange[1]).endOf("month").add(1, "day").format("YYYY-MM-DD")  // ✅ last day of month + 1
        : reportType === "year"
          ? dayjs(dateRange[1]).endOf("year").add(1, "day").format("YYYY-MM-DD")   // ✅ last day of year + 1
          : dayjs(dateRange[1]).add(1, "day").format("YYYY-MM-DD");                // ✅ day + 1

      getContactReport(industryId, reportType, fromStr,
        toDateStr,
        typeName, null, setModalData, setLoading, setShowActions, setTotalCount,
        setContactSummary, setIsContactNested, setContactColumnType,
        1, 100, setContactServerPagination);
    } else if (reportCategory === "salesOrder") {
      setSalesOrderServerPagination({ total: 0, pageNumber: 1, pageSize: 100 });
      getSalesOrderReport(industryId, reportType, fromStr, toStr, setModalData, setLoading, setShowActions, setTotalCount, setSalesSummary, setSalesOrderColumnType, 1, 100, setSalesOrderServerPagination);
    } else if (reportCategory === "purchase") {
      getPurchaseReport(industryId, reportType, fromStr, toStr, contactType, setModalData, setLoading, setShowActions, setTotalCount, setPurchaseSummary, setPurchaseColumnType);
    } else if (reportCategory === "invoice") {
      getInvoiceReport(industryId, reportType, fromStr, toStr, invoiceFilter, setModalData, setLoading, setShowActions, setTotalCount, setStatusCount, setInvoiceSummary, setInvoiceColumnType);
    } else if (reportCategory === "quotation") {
      getQuotationReport(industryId, fromStr, toStr, reportType, quotationStatus, quotationActive, quotationSearch, setModalData, setLoading, setShowActions, setTotalCount, setQuotationSummary, setQuotationColumnType);
    } else if (reportCategory === "expense") {
      if (reportType === "month") {
        getExpenseMonthReport(industryId, fromStr, toStr, expenseCategoryId, setModalData, setLoading, setShowActions, setTotalCount, setExpenseSummary, setExpenseColumnType);
      } else if (reportType === "year") {
        getExpenseYearReport(industryId, fromStr, toStr, expenseCategoryId, setModalData, setLoading, setShowActions, setTotalCount, setExpenseSummary, setExpenseColumnType);
      } else {
        getExpenseDayReport(industryId, fromStr, toStr, expenseCategoryId, setModalData, setLoading, setShowActions, setTotalCount, setExpenseSummary, setExpenseColumnType, setTotalExpenseAmount);
      }
    } else if (reportCategory === "employee") {
      getEmployeeReport(industryId, selectedRoleId, employeePeriod, employeeActive, setModalData, setLoading, setShowActions, setTotalCount, setEmployeeSummary);
    } else if (reportCategory === "task") {
      if (reportType === "month") {
        setTaskColumnType("month");
        getTaskMonthReport(industryId, fromStr, toStr, setModalData, setLoading, setShowActions, setTotalCount, setTaskSummary, setTaskColumnType);
      } else if (reportType === "year") {
        setTaskColumnType("year");
        getTaskYearReport(industryId, fromStr, toStr, setModalData, setLoading, setShowActions, setTotalCount, setTaskSummary, setTaskColumnType);
      } else {
        setTaskColumnType("day");
        getTaskReport(industryId, fromStr, toStr, taskEmployeeId, taskStatusId, taskPriorityId, setModalData, setLoading, setShowActions, setTotalCount, setTaskSummary);
      }
    } else if (reportCategory === "project") {
      if (reportType === "month") {
        getProjectMonthReport(industryId, fromStr, toStr, setModalData, setLoading, setShowActions, setTotalCount, setProjectSummary, setProjectColumnType);
      } else if (reportType === "year") {
        getProjectYearReport(industryId, fromStr, toStr, setModalData, setLoading, setShowActions, setTotalCount, setProjectSummary, setProjectColumnType);
      } else {
        getProjectReport(industryId, fromStr, toStr, projectEmployeeId, projectStatusId, projectPriorityId, setModalData, setLoading, setShowActions, setTotalCount, setProjectSummary);
      }
    }
  };

  const getNestedContactData = () =>
    (modalData || []).map((item) => ({
      key: `root-${item.year}-${item.month || "year"}`,
      month: item.month ? dayjs(`${item.year}-${item.month}-01`).format("MMM YYYY") : `Year ${item.year}`,
      total: "",
      children: (item.totalConvertedLeads || []).map((source) => ({
        key: `source-${source.leadSourceName}`,
        month: source.leadSourceName,
        total: source.totalCount,
        children: (source.contactTypes || []).map((type) => ({
          key: `type-${type.typeName}`,
          month: type.typeName,
          total: type.count,
          children: (type.datas || []).map((c) => ({
            key: `contact-${c.contactId}`, month: c.name, total: "", ...c,
          })),
        })),
      })),
    }));

  // ── Shared date picker block ───────────────────────────────
  const DateRangePicker = ({ extraStyle = {} }) => (
    <div style={{ width: 220, ...extraStyle }}>
      <DatePicker.RangePicker
        picker={getPickerType(selectedItem?.reportType)}
        format={getDateFormat(selectedItem?.reportType)}
        value={dateRange}
        status={dateRangeError ? "error" : ""}
        style={{ width: "100%", marginTop: 4 }}
        getPopupContainer={(trigger) => trigger.parentNode}
        onChange={dates => { setDateRange(dates); if (dates && dates[0] && dates[1]) setDateRangeError(false); }}
      />
      {dateRangeError && <div style={{ color: "#ff4d4f", fontSize: 12, marginTop: 4 }}>Please select a date range</div>}
    </div>
  );

  return (
    <div style={{ background: "#fff", padding: "24px", margin: "24px auto", borderRadius: "8px", width: "97%", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", marginLeft: 15 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontWeight: "bold", fontSize: 30 }}>Reports</h2>
        <div style={{ position: "relative" }}>
          <input
            placeholder="Search report..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{
              padding: "6px 32px 6px 12px",
              border: "1px solid #d9d9d9",
              borderRadius: 6,
              width: 220,
              fontSize: 14,
            }}
          />

          {searchText && (
            <span
              onClick={() => setSearchText("")}
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                cursor: "pointer",
                color: "#999",
                fontSize: 16,
                fontWeight: "bold",
              }}
            >
              ×
            </span>
          )}
        </div>
      </div>

      <Row gutter={[16, 16]}>
        {filteredSections.map((section, si) => (
          <Col xs={24} sm={12} md={8} lg={6} key={si}>
            <Card title={section.title} bordered hoverable className="report-card"
              style={{ height: "100%", display: "flex", flexDirection: "column", backgroundColor: "#FCFAFA" }}
              bodyStyle={{ flex: 1, display: "flex", flexDirection: "column", padding: "12px 16px" }}>
              <ul style={{ paddingLeft: 16, margin: 0 }}>
                {section.items.map((item, ii) => (
                  <li key={ii} style={{ listStyle: "none", marginBottom: 6 }}>
                    <span onClick={() => handleItemClick(item, section.reportCategory)}
                      style={{ color: "#1677ff", cursor: "pointer" }}
                      onMouseEnter={e => (e.target.style.color = "#0056b3")}
                      onMouseLeave={e => (e.target.style.color = "#1677ff")}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal title={selectedItem?.label} open={isModalOpen} onCancel={handleClose} footer={null} width={1100}>
        <Space style={{ marginBottom: 16, flexWrap: "wrap" }} size="large" align="end">

          {/* ── Lead filters ── */}
          {selectedItem?.reportCategory === "lead" && <DateRangePicker />}
          {selectedItem?.reportCategory === "lead" && (
            <div style={{ width: 200 }}>
              <Text strong>Lead Status</Text>
              <Select
                placeholder="All Statuses"
                style={{ width: "100%", marginTop: 4 }}
                allowClear
                showSearch                        // ✅ add this
                optionFilterProp="children"       // ✅ add this
                onChange={val => setLeadStatusName(val)}
                value={leadStatusName}
              >
                {leadStatuses.map(s => <Option key={s.leadStatusId} value={s.leadStatusName}>{s.leadStatusName}</Option>)}
              </Select>
            </div>
          )}
          {selectedItem?.reportCategory === "lead" && (
            <div style={{ width: 200 }}>
              <Text strong>Lead Source</Text>
              <Select
                placeholder="All Sources"
                style={{ width: "100%", marginTop: 4 }}
                allowClear
                showSearch                        // ✅ add this
                optionFilterProp="children"       // ✅ add this
                onChange={val => setLeadSourceName(val)}
                value={leadSourceName}
              >
                {leadSources.map(s => <Option key={s.leadSourceId} value={s.leadSourceName}>{s.leadSourceName}</Option>)}
              </Select>
            </div>
          )}

          {/* ── Contact type filter ── */}
          {/* ── Contact type filter ── */}
          {selectedItem?.reportCategory === "contact" &&
            selectedItem?.reportType === "day" && (
              <div style={{ width: 200 }}>
                <Text strong>Contact Type</Text>
                <Select placeholder="Select Type" style={{ width: "100%", marginTop: 4 }} allowClear showSearch
                  optionFilterProp="children" onChange={val => setTypeName(val)} value={typeName}>
                  {contactTypes.map(ct => <Option key={ct.contactTypeId} value={ct.typeName}>{ct.typeName}</Option>)}
                </Select>
              </div>
            )}

          {/* ── Purchase contact type filter ── */}
          {selectedItem?.reportCategory === "purchase" && selectedItem?.reportType === "type" && (
            <div style={{ width: 200 }}>
              <Text strong>Contact Type</Text>
              <Select placeholder="Select Contact Type" style={{ width: "100%", marginTop: 4 }} allowClear onChange={val => setContactType(val)} value={contactType}>
                {contactTypes.map(ct => <Option key={ct.contactTypeId} value={ct.typeName}>{ct.typeName}</Option>)}
              </Select>
            </div>
          )}

          {/* ── Invoice status filter ── */}
          {selectedItem?.reportCategory === "invoice" && selectedItem?.reportType === "status" && (
            <div style={{ width: 200 }}>
              <Text strong>Invoice Status</Text>
              <Select
                placeholder="Select Status"
                style={{ width: "100%", marginTop: 4 }}
                allowClear
                showSearch                   // ✅ add this
                optionFilterProp="children"  // ✅ add this
                onChange={val => setInvoiceFilter(val)}
                value={invoiceFilter}
              >
                {invoiceStatuses.map(s => <Option key={s.invoiceStatusId ?? s.id ?? s.statusName} value={s.statusName}>{s.statusName}</Option>)}
              </Select>
            </div>
          )}

          {/* ── Quotation status filter ── */}
          {/* {selectedItem?.reportCategory === "quotation" && (selectedItem?.reportType === "status" || selectedItem?.reportType === "day") && (
            <div style={{ width: 200 }}>
              <Text strong>Quotation Status{selectedItem?.reportType === "status" && <span style={{ color: "#888", fontWeight: 400, fontSize: 12 }}> (optional)</span>}</Text>
              <Select placeholder="All Statuses" style={{ width: "100%", marginTop: 4 }} allowClear onChange={val => setQuotationStatus(val)} value={quotationStatus}>
                {quotationStatuses.map(s => <Option key={s.quotationStatusId ?? s.id ?? s.statusName} value={s.statusName}>{s.statusName}</Option>)}
              </Select>
            </div>
          )} */}

          {/* ── Employee role filter ── */}
          {selectedItem?.reportCategory === "employee" && selectedItem?.reportType === "role" && (
            <div style={{ width: 200 }}>
              <Text strong>Role</Text>
              <Select
                placeholder="Select Role"
                style={{ width: "100%", marginTop: 4 }}
                allowClear
                showSearch
                optionFilterProp="children"
                onChange={val => setSelectedRoleId(val)}
                value={selectedRoleId}
              >
                {roles.map(r => <Option key={r.roleId} value={r.roleId}>{r.roleName}</Option>)}
              </Select>
            </div>
          )}

          {/* ── Task filters ── */}
          {selectedItem?.reportCategory === "task" && <DateRangePicker />}
          {selectedItem?.reportCategory === "task" && selectedItem?.reportType === "day" && (
            <>
              <div style={{ width: 220 }}>
                <Text strong>Assigned By</Text>
                <div style={{ marginTop: 4 }}>
                  <EmployeeSelect value={taskEmployeeId} onChange={(val) => setTaskEmployeeId(val ?? null)} industryId={Number(industryId)} />
                </div>
              </div>
              <div style={{ width: 170 }}>
                <Text strong>Status</Text>
                <Select
                  placeholder="All Statuses"
                  style={{ width: "100%", marginTop: 4 }}
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  value={taskStatusId}
                  onChange={(val) => setTaskStatusId(val ?? null)}
                >
                  {taskStatuses.map(s => <Option key={s.statusId} value={s.statusId}>{s.statusName}</Option>)}
                </Select>
              </div>
              <div style={{ width: 170 }}>
                <Text strong>Priority</Text>
                <Select
                  placeholder="All Priorities"
                  style={{ width: "100%", marginTop: 4 }}
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  value={taskPriorityId}
                  onChange={(val) => setTaskPriorityId(val ?? null)}
                >
                  {taskPriorities.map(p => <Option key={p.priorityId} value={p.priorityId}>{p.priorityName}</Option>)}
                </Select>
              </div>
            </>
          )}

          {/* ── Project filters ── */}
          {selectedItem?.reportCategory === "project" && <DateRangePicker />}
          {selectedItem?.reportCategory === "project" && selectedItem?.reportType === "day" && (
            <div style={{ width: 220 }}>
              <Text strong>Assigned Employee</Text>
              <div style={{ marginTop: 4 }}>
                <EmployeeSelect

                  value={projectEmployeeId}
                  onChange={(val) => setProjectEmployeeId(val ?? null)}
                  industryId={Number(industryId)}
                  placeholder="Search members"
                />
              </div>
            </div>
          )}

          {/* ── Generic date picker (all others except lead / task / project / employee) ── */}
          {!hideDatePicker && selectedItem?.reportCategory !== "lead" && selectedItem?.reportCategory !== "task" && selectedItem?.reportCategory !== "project" && (
            <DateRangePicker />
          )}

          {/* ── Expense category filter ── */}
          {selectedItem?.reportCategory === "expense" && (
            <div style={{ width: 200 }}>
              <Text strong>Category</Text>
              <Select
                placeholder="All Categories"
                style={{ width: "100%", marginTop: 4 }}
                allowClear
                showSearch
                optionFilterProp="children"
                value={expenseCategoryName}
                onChange={(val) => {
                  const found = expenseCategories.find(c => c.expenseCategoryName === val);
                  setExpenseCategoryName(val ?? null);
                  setExpenseCategoryId(found?.expenseCategoryId ?? null);
                }}
              >
                {expenseCategories.map(c => (
                  <Option key={c.expenseCategoryId ?? c.expenseCategoryName} value={c.expenseCategoryName}>
                    {c.expenseCategoryName}
                  </Option>
                ))}
              </Select>
            </div>
          )}

          <Button type="primary" loading={loading} onClick={handleShowReport} className="custom-btn" style={{ marginTop: 22 }}>
            Show Report
          </Button>
        </Space>

        {loading && !showActions && (
          <div style={{ textAlign: "center", padding: 40, color: "#1677ff" }}>Loading...</div>
        )}

        {/* ── Month / Year Leads ── */}
        {showActions && selectedItem?.reportCategory === "lead" &&
          (selectedItem?.reportType === "month" || selectedItem?.reportType === "year") && (
            <LeadMonthYearDisplay data={modalData} reportType={selectedItem?.reportType}
              totalCount={totalCount} leadSummary={leadSummary} downloadMenu={downloadMenu} loading={loading} />
          )}

        {/* ── Purchase Month / Year ── */}
        {showActions && isPurchaseExpandable && (
          <PurchaseMonthYearTable columns={getActiveColumns()} dataSource={filteredTableData}
            totalCount={totalCount} downloadMenu={downloadMenu} loading={loading}
            modalSearchText={modalSearchText} setModalSearchText={setModalSearchText} />
        )}

        {/* ── Quotation Month / Year ── */}
        {showActions && isQuotationExpandable && (
          <QuotationMonthYearTable
            columns={getActiveColumns()} dataSource={modalData}
            totalCount={totalCount} downloadMenu={downloadMenu} loading={loading}
            modalSearchText={modalSearchText} setModalSearchText={setModalSearchText}
          />
        )}

        {/* ── Invoice Month / Year ── */}
        {showActions && isInvoiceExpandable && (
          <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", background: "#fff", borderBottom: "1px solid #e5e7eb", flexWrap: "wrap", gap: 12 }}>
              <span style={{ fontWeight: 700, fontSize: 18, color: "#1f2937" }}>
                Report{" "}
                {totalCount > 0 && <span style={{ fontSize: 14, fontWeight: 400, color: "#6b7280" }}>— Total: <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span></span>}
              </span>
              <Space wrap>
                {/* <input placeholder="Search..." value={modalSearchText} onChange={(e) => setModalSearchText(e.target.value)}
                  style={{ padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, width: 220, outline: "none" }} />
                */}
                {downloadMenu}
              </Space>
            </div>
            <Table
              columns={getActiveColumns().map(col => ({ ...col, onHeaderCell: () => ({ style: { background: "#1d2b5f", color: "#ffffff", fontWeight: 600 } }) }))}
              dataSource={(modalData || []).filter(row => {
                const vals = Object.values(row).filter(v => typeof v !== "object").map(v => String(v ?? "")).join(" ");
                return vals.toLowerCase().includes(modalSearchText.toLowerCase());
              }).map((r, i) => ({ ...r, key: r.key ?? i }))}
              loading={loading} size="middle" bordered={false} sticky scroll={{ x: "max-content", y: 600 }}
              // pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ["10", "25", "50", "100"], showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` }}
              pagination={false}
              expandable={{
                expandedRowRender: InvoiceExpandedRow,
                defaultExpandedRowKeys: (modalData || []).map((_, i) => i),
                showExpandColumn: false, expandIcon: () => null, expandRowByClick: false,
                rowExpandable: (record) =>
                  (Array.isArray(record.invoiceStatusCounts) && record.invoiceStatusCounts.length > 0) ||
                  (Array.isArray(record.topSelledProducts) && record.topSelledProducts.length > 0) ||
                  (Array.isArray(record.topSelledBrands) && record.topSelledBrands.length > 0),
              }}
            />
          </div>
        )}

        {/* ── Expense Month / Year ── */}
        {showActions && isExpenseExpandable && (
          <ExpenseMonthYearTable columns={getActiveColumns()} dataSource={modalData}
            totalCount={totalCount} downloadMenu={downloadMenu} loading={loading}
            modalSearchText={modalSearchText} setModalSearchText={setModalSearchText} />
        )}

        {/* ── Task Month / Year ── */}
        {showActions && isTaskExpandable && (
          <TaskMonthYearTable
            columns={getActiveColumns()} dataSource={modalData}
            totalCount={totalCount} downloadMenu={downloadMenu} loading={loading}
            modalSearchText={modalSearchText} setModalSearchText={setModalSearchText}
          />
        )}

        {showActions && isProjectExpandable && (
          <ProjectMonthYearTable
            columns={getActiveColumns()}
            dataSource={modalData}
            totalCount={totalCount}
            downloadMenu={downloadMenu}
            loading={loading}
            modalSearchText={modalSearchText}
            setModalSearchText={setModalSearchText}
          />
        )}



        {/* ── Sales Order Month / Year ── */}
        {showActions && isSalesOrderExpandable && (() => {
          const salesFilter = (row) => {
            const monthName = row.month ? dayjs().month(row.month - 1).format("MMMM") : "";
            const topLevel = [
              monthName, row.year, row.totalSalesOrders, row.totalSubTotal,
              row.totalDiscount, row.totalGST, row.totalAmount, row.averageAmount, row.totalNetAmount,
            ].map(v => String(v ?? "")).join(" ");
            const nested = (row.salesOrderDetails || []).flatMap(group =>
              (group.datas || []).map(order =>
                [order.salesOrderNumber, order.contactName].map(v => String(v ?? "")).join(" ")
              )
            ).join(" ");
            return (topLevel + " " + nested).toLowerCase().includes((modalSearchText || "").toLowerCase());
          };
          const filteredSalesData = (modalData || []).filter(salesFilter).map((r, i) => ({ ...r, key: r.key ?? i }));

          return (
            <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", background: "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", background: "#fff", borderBottom: "1px solid #e5e7eb", flexWrap: "wrap", gap: 12 }}>
                <span style={{ fontWeight: 700, fontSize: 18, color: "#1f2937" }}>
                  Report{" "}
                  {totalCount > 0 && (
                    <span style={{ fontSize: 14, fontWeight: 400, color: "#6b7280" }}>
                      — Total Count:{" "}
                      <span style={{ fontWeight: 700, color: "#1677ff" }}>{totalCount}</span>
                      {salesSummary?.totalAmount > 0 && (
                        <>
                          <span style={{ margin: "0 6px", color: "#ccc" }}>|</span>
                          Total Amount:{" "}
                          <span style={{ fontWeight: 700, color: "#1677ff" }}>₹{salesSummary.totalAmount}</span>
                        </>
                      )}
                    </span>
                  )}
                </span>
                <Space wrap>
                  {/* <input placeholder="Search..." value={modalSearchText} onChange={(e) => setModalSearchText(e.target.value)}
                    style={{ padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, width: 220, outline: "none" }} />
                   */}
                  {downloadMenu}
                </Space>
              </div>
              <Table
                columns={getActiveColumns().map(col => ({ ...col, onHeaderCell: () => ({ style: { background: "#1d2b5f", color: "#ffffff", fontWeight: 600 } }) }))}
                dataSource={filteredSalesData}
                loading={loading}
                size="middle"
                bordered={false}
                sticky
                scroll={{ x: "max-content", y: 600 }}
                pagination={false}
                // pagination={{
                //   current: pagination.current,
                //   pageSize: pagination.pageSize,
                //   total: totalCount || filteredSalesData.length,
                //   showSizeChanger: true,
                //   pageSizeOptions: ["10", "25", "50", "100"],
                //   showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}`,
                //   onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
                // }}
                expandable={{ ...salesOrderExpandableConfig, defaultExpandedRowKeys: filteredSalesData.map((r) => r.key) }}
              />
            </div>
          );
        })()}


        {/* ── All other reports (day-wise, etc.) ── */}
        {showActions &&
          !(selectedItem?.reportCategory === "lead" && (selectedItem?.reportType === "month" || selectedItem?.reportType === "year")) &&
          !isPurchaseExpandable && !isExpenseExpandable && !isQuotationExpandable &&
          !isInvoiceExpandable && !isTaskExpandable && !isSalesOrderExpandable && !isProjectExpandable && (
            <Main
              showSearch={false}
              title={
                expenseColumnType === "day" && totalExpenseAmount > 0
                  ? <span>Report{" "}
                    <span style={{ fontSize: 14, fontWeight: 400, color: "#555" }}>
                      Total Count:{" "}
                      <span style={{ fontWeight: "bold", color: "#1677ff" }}>{totalCount}</span>
                      {" "}| Total Amount:{" "}
                      <span style={{ fontWeight: "bold", color: "#1677ff" }}>₹{totalExpenseAmount}</span>
                    </span>
                  </span>
                  : salesOrderColumnType === "day" && salesSummary?.totalAmount > 0
                    ? <span>Report{" "}
                      <span style={{ fontSize: 14, fontWeight: 400, color: "#555" }}>
                        Total Count:{" "}
                        <span style={{ fontWeight: "bold", color: "#1677ff" }}>{totalCount}</span>
                        {" "}| Total Amount:{" "}
                        <span style={{ fontWeight: "bold", color: "#1677ff" }}>₹{salesSummary.totalAmount}</span>
                      </span>
                    </span>
                    : purchaseColumnType === "day" && purchaseSummary?.totalAmount > 0    // ✅ NEW
                      ? <span>Report{" "}
                        <span style={{ fontSize: 14, fontWeight: 400, color: "#555" }}>
                          Total Count:{" "}
                          <span style={{ fontWeight: "bold", color: "#1677ff" }}>{totalCount}</span>
                          {" "}| Total Amount:{" "}
                          <span style={{ fontWeight: "bold", color: "#1677ff" }}>₹{purchaseSummary.totalAmount}</span>
                        </span>
                      </span>
                      : invoiceColumnType === "day" && invoiceSummary?.totalAmount > 0
                        ? <span>Report{" "}
                          <span style={{ fontSize: 14, fontWeight: 400, color: "#555" }}>
                            Total Count:{" "}
                            <span style={{ fontWeight: "bold", color: "#1677ff" }}>{totalCount}</span>
                            {" "}| Total Amount:{" "}
                            <span style={{ fontWeight: "bold", color: "#1677ff" }}>₹{invoiceSummary.totalAmount}</span>
                          </span>
                        </span>
                        : quotationColumnType === "day" && quotationSummary?.totalAmount > 0
                          ? <span>Report{" "}
                            <span style={{ fontSize: 14, fontWeight: 400, color: "#555" }}>
                              Total Count:{" "}
                              <span style={{ fontWeight: "bold", color: "#1677ff" }}>{totalCount}</span>
                              {" "}| Total Amount:{" "}
                              <span style={{ fontWeight: "bold", color: "#1677ff" }}>₹{quotationSummary.totalAmount}</span>
                            </span>
                          </span>
                          : totalCount > 0
                            ? <span>Report{" "}
                              <span style={{ fontSize: 14, fontWeight: 400, color: "#555" }}>
                                — Total Count:{" "}
                                <span style={{ fontWeight: "bold", color: "#1677ff" }}>{totalCount}</span>
                              </span>
                            </span>
                            : "Report"
              }


              columns={getActiveColumns()}
              dataSource={selectedItem?.reportCategory === "contact" && isContactNested ? getNestedContactData() : filteredTableData}
              rowKey={(row, i) => row.key ?? row.salesOrderId ?? row.contactId ?? row.leadId ?? row.taskId ?? row.projectId ?? i}
              // showSearch={!isContactDayServerPaged && !isSalesOrderDayServerPaged && modalData.length > 0}
              // searchValue={modalSearchText} onSearchChange={setModalSearchText}
              // extraActions={downloadMenu} pagination={getActivePagination()} loading={loading}
              extraActions={downloadMenu}
              pagination={false}
              loading={loading}
            />
          )}

        {/* ── No data ── */}
        {showActions && modalData.length === 0 && !loading &&
          !(selectedItem?.reportCategory === "lead" && (selectedItem?.reportType === "month" || selectedItem?.reportType === "year")) &&
          !isExpenseExpandable && !isInvoiceExpandable && !isTaskExpandable && !isProjectExpandable && isQuotationExpandable && (
            <div style={{ textAlign: "center", padding: 24, color: "rgba(0,0,0,0.45)", fontWeight: 500 }}>

            </div>
          )}
      </Modal>
    </div>
  );
};

export default Reports;