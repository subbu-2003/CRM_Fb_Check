// ============================================================
//  IndustryBilling.jsx
// ============================================================

import React, { useState, useMemo, useEffect, useCallback } from "react";

import {
  Tag,
  message,
  Modal,
  Form,
  Input,
  Button,
  Row,
  Col,
  Select,
  DatePicker,
  Divider,
  Space,
  Tooltip,
} from "antd";

import {
  FileTextOutlined,
  EyeOutlined,
  PlusOutlined,
  DeleteOutlined,
  PrinterOutlined,
  FileDoneOutlined,
  PlusCircleOutlined,
  FilterOutlined,
  FileTextFilled,
  DollarCircleOutlined,
  AppstoreOutlined,
  SyncOutlined,
  SearchOutlined,
} from "@ant-design/icons";

import { ConfigProvider } from "antd";
import dayjs from "dayjs";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
import AdminMain from "../AdminLayout/AdminMain";
import instance from "../../../Axios";
import CustomButton from "../../button/button";

// ============================================================
//  SECTION 1: CONSTANTS & STYLES
// ============================================================

const BRAND_COLOR = "#1a237e";
const FONT_FAMILY =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
const FIELD_MARGIN = { marginBottom: 18 };

const INPUT_STYLE = {
  height: 38,
  borderRadius: 6,
  border: "1px solid #e5e7eb",
  boxShadow: "none",
  fontSize: 13,
  fontFamily: FONT_FAMILY,
  background: "#fff",
  color: "#111827",
};

const COL_3 = { xs: 24, sm: 12, md: 8 };
const COL_4 = { xs: 24, sm: 12, md: 6 };

const ANT_THEME = {
  token: {
    fontFamily: FONT_FAMILY,
    borderRadius: 6,
    colorBorder: "#e5e7eb",
    controlHeight: 38,
    fontSize: 13,
    colorPrimary: BRAND_COLOR,
  },
  components: {
    Input: { activeShadow: "none", activeBorderColor: BRAND_COLOR },
    Select: { optionSelectedBg: "#e8eaf6" },
    DatePicker: { activeShadow: "none", activeBorderColor: BRAND_COLOR },
    Modal: { contentBg: "#fff", headerBg: "#fff", borderRadiusLG: 10 },
  },
};

// ============================================================
//  SECTION 2: SMALL REUSABLE COMPONENTS
// ============================================================

const FormLabel = ({ text, required }) => (
  <span style={{ fontSize: 14, color: "#111827", fontFamily: FONT_FAMILY }}>
    {required && <span style={{ color: "#e53935", marginRight: 2 }}>*</span>}
    {text}
  </span>
);

const FormField = ({ label, name, required, rules = [], children }) => (
  <Form.Item
    name={name}
    rules={rules}
    colon={false}
    style={FIELD_MARGIN}
    label={<FormLabel text={label} required={required} />}
  >
    {children}
  </Form.Item>
);

const InfoRow = ({ label, value }) => (
  <div style={{ marginBottom: 12 }}>
    <span
      style={{ fontWeight: 600, fontFamily: FONT_FAMILY, color: "#111827" }}
    >
      {label}:{" "}
    </span>
    <span style={{ color: "#374151", fontFamily: FONT_FAMILY }}>
      {value != null && value !== "" ? value : "—"}
    </span>
  </div>
);

const billingTypeColor = (type) => {
  switch ((type ?? "").toUpperCase()) {
    case "NEW":
      return "blue";
    case "RENEWAL":
      return "green";
    case "UPGRADE":
      return "purple";
    default:
      return "default";
  }
};

const createEmptyDetailRow = () => ({
  key: Date.now() + Math.random(),
  item: "",
  qty: 1,
  amount: 0,
});

const FeatureTags = ({ features, max }) => {
  if (!Array.isArray(features) || features.length === 0) {
    return <span style={{ color: "#9ca3af", fontSize: 12 }}>—</span>;
  }
  const visible = max ? features.slice(0, max) : features;
  const remaining = max ? features.length - max : 0;
  return (
    <Space size={[4, 4]} wrap>
      {visible.map((f) => (
        <Tag
          key={f.featureId ?? f.featureName}
          style={{
            margin: 0,
            fontSize: 11,
            fontWeight: 600,
            background: "#e8eaf6",
            color: BRAND_COLOR,
            border: "none",
            borderRadius: 4,
          }}
        >
          {f.featureName}
        </Tag>
      ))}
      {remaining > 0 && (
        <Tag
          style={{
            margin: 0,
            fontSize: 11,
            background: "#f3f4f6",
            color: "#6b7280",
            border: "none",
          }}
        >
          +{remaining}
        </Tag>
      )}
    </Space>
  );
};

// ============================================================
//  SECTION 3A: SIMPLE INVOICE PRINT FUNCTION
// ============================================================

const printBillingRecord = (record, industry) => {
  if (!record) return;

  const fmt = (val) =>
    `&#8377; ${Number(val ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
  const fmtDate = (val) => (val ? dayjs(val).format("DD MMM YYYY") : "—");

  const discountDisplay =
    record.discountType === "PERCENTAGE"
      ? `${record.discount ?? 0}%`
      : fmt(record.discount ?? 0);

  const detailRows =
    Array.isArray(record.details) && record.details.length > 0
      ? record.details
          .map(
            (d, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${d.item ?? "—"}</td>
            <td>${d.qty}</td>
            <td>${fmt(d.amount)}</td>
          </tr>`,
          )
          .join("")
      : `<tr><td colspan="4" style="text-align:center;color:#9ca3af;">No item details</td></tr>`;

  const featuresHtml =
    Array.isArray(record.features) && record.features.length > 0
      ? record.features.map((f) => f.featureName).join(", ")
      : "—";

  const logoHtml = industry?.logoUrl
    ? `<img src="${(instance.defaults.baseURL || "") + industry.logoUrl}"
           alt="logo"
           style="width:48px;height:48px;object-fit:contain;border:1px solid #e5e7eb;border-radius:6px;margin-right:14px;"
           onerror="this.style.display='none'" />`
    : "";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice &#8211; ${record.invoiceNumber ?? record.industryBillingId}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; font-size: 13px; color: #111827; padding: 36px 48px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; padding-bottom: 20px; border-bottom: 2px solid #1a237e; }
    .header-left { display: flex; align-items: center; }
    .company-name { font-size: 20px; font-weight: 700; color: #1a237e; }
    .company-code { font-size: 11px; color: #9ca3af; margin-top: 2px; }
    .invoice-badge { background: #e8eaf6; color: #1a237e; padding: 6px 14px; border-radius: 6px; font-weight: 700; font-size: 14px; }
    .section-title { font-size: 10px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.6px; margin: 22px 0 10px; padding-bottom: 4px; border-bottom: 1px solid #e5e7eb; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; }
    .info-row { display: flex; gap: 6px; }
    .info-label { font-weight: 600; color: #374151; min-width: 110px; }
    .info-value { color: #374151; }
    .type-pill { display: inline-block; padding: 2px 10px; border-radius: 12px; font-weight: 700; font-size: 11px; background: #dbeafe; color: #1e40af; }
    .type-pill.RENEWAL { background: #dcfce7; color: #166534; }
    .type-pill.UPGRADE { background: #f3e8ff; color: #7e22ce; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; }
    thead tr { background: #1a237e; color: #fff; }
    thead th { padding: 8px 10px; text-align: left; font-weight: 600; }
    tbody tr:nth-child(even) { background: #f9fafb; }
    tbody td { padding: 7px 10px; border-bottom: 1px solid #e5e7eb; }
    .totals-box { margin-top: 18px; background: #f3f4f6; border-radius: 8px; padding: 12px 16px; display: flex; gap: 32px; flex-wrap: wrap; }
    .footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; text-align: center; }
    @media print { body { padding: 24px 32px; } @page { margin: 0.5in; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      ${logoHtml}
      <div>
        <div class="company-name">${industry?.industryName ?? `Industry #${record.industryId}`}</div>
        ${industry?.industryCode ? `<div class="company-code">${industry.industryCode}</div>` : ""}
      </div>
    </div>
    <div>
      <div style="font-size:11px;color:#9ca3af;text-align:right;margin-bottom:4px;">INVOICE NUMBER</div>
      <div class="invoice-badge">${record.invoiceNumber ?? "—"}</div>
    </div>
  </div>
  <div class="section-title">Billing Information</div>
  <div class="info-grid">
    <div class="info-row"><span class="info-label">Billing ID:</span><span class="info-value">${record.industryBillingId}</span></div>
    <div class="info-row"><span class="info-label">Subscription ID:</span><span class="info-value">${record.industrySubscriptionId ?? "—"}</span></div>
    <div class="info-row"><span class="info-label">Billing Type:</span><span class="info-value"><span class="type-pill ${(record.billingType ?? "").toUpperCase()}">${(record.billingType ?? "—").toUpperCase()}</span></span></div>
    <div class="info-row"><span class="info-label">Features:</span><span class="info-value">${featuresHtml}</span></div>
    <div class="info-row"><span class="info-label">Bill Date:</span><span class="info-value">${fmtDate(record.billDate)}</span></div>
    <div class="info-row"><span class="info-label">Start Date:</span><span class="info-value">${fmtDate(record.startDate)}</span></div>
    <div class="info-row"><span class="info-label">End Date:</span><span class="info-value">${fmtDate(record.endDate)}</span></div>
    <div class="info-row"><span class="info-label">Created By:</span><span class="info-value">${record.createdBy ?? "—"}</span></div>
  </div>
  <div class="section-title">Item Details</div>
  <table>
    <thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Amount</th></tr></thead>
    <tbody>${detailRows}</tbody>
  </table>
  <div class="totals-box">
    <span><b>Total Items:</b> ${record.totalItems ?? 0}</span>
    <span><b>Total Qty:</b> ${record.totalQty ?? 0}</span>
    <span><b>Total Amount:</b> ${fmt(record.totalAmount)}</span>
    <span><b>GST:</b> ${record.gst ?? 0}%</span>
    <span><b>Discount:</b> ${discountDisplay}</span>
    <span><b>Round Off:</b> ${record.roundOff ?? 0}</span>
  </div>
  <div class="footer">Generated on ${dayjs().format("DD MMM YYYY, hh:mm A")} &nbsp;|&nbsp; Industry Billing System</div>
</body>
</html>`;

  const existingFrame = document.getElementById("__billing_print_frame__");
  if (existingFrame) existingFrame.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "__billing_print_frame__";
  iframe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;border:none;visibility:hidden;";
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    console.error("Could not access iframe document");
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error("Print failed:", err);
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1000);
    }
  };
};

// ============================================================
//  SECTION 3B: PROFESSIONAL PURCHASE-ORDER PRINT FUNCTION
// ============================================================

const printProfessionalInvoice = (record, industry) => {
  if (!record) return;

  const fmt = (val) =>
    `&#8377; ${Number(val ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
  const fmtDate = (val) => (val ? dayjs(val).format("DD/MM/YYYY") : "—");

  const subtotal = Number(record.totalAmount ?? 0);
  const gstRate = Number(record.gst ?? 0);
  const discountVal = Number(record.discount ?? 0);
  const discountIsPercent = record.discountType === "PERCENTAGE";
  const discountAmount = discountIsPercent
    ? (subtotal * discountVal) / 100
    : discountVal;
  const taxableAmount = subtotal - discountAmount;
  const cgstRate = gstRate / 2;
  const sgstRate = gstRate / 2;
  const cgstAmount = (taxableAmount * cgstRate) / 100;
  const sgstAmount = (taxableAmount * sgstRate) / 100;
  const grandTotal =
    taxableAmount + cgstAmount + sgstAmount + Number(record.roundOff ?? 0);

  const logoHtml = industry?.logoUrl
    ? `<img src="${(instance.defaults.baseURL || "") + industry.logoUrl}" alt="logo" style="width:56px;height:56px;object-fit:contain;margin-right:18px;border-radius:4px;" onerror="this.style.display='none'" />`
    : `<div style="width:56px;height:56px;background:#e8eaf6;border-radius:6px;display:flex;align-items:center;justify-content:center;margin-right:18px;font-size:18px;font-weight:700;color:#1a237e;">${(industry?.industryName ?? "I")[0]}</div>`;

  const productRows =
    Array.isArray(record.details) && record.details.length > 0
      ? record.details
          .map(
            (d, i) => `
          <tr>
            <td class="td-center">${i + 1}</td>
            <td>${d.item ?? "—"}</td>
            <td class="td-center">${d.qty}</td>
            <td class="td-center">—</td>
            <td class="td-right">${fmt(d.amount ?? 0)}</td>
            <td class="td-center">${cgstRate > 0 ? cgstRate + "%" : "0%"}</td>
            <td class="td-center">${sgstRate > 0 ? sgstRate + "%" : "0%"}</td>
            <td class="td-right">${fmt(d.amount ?? 0)}</td>
          </tr>`,
          )
          .join("")
      : `<tr><td colspan="8" style="text-align:center;color:#9ca3af;padding:18px;">No item details available</td></tr>`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Purchase Order &#8211; ${record.invoiceNumber ?? record.industryBillingId}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', -apple-system, sans-serif; font-size: 12.5px; color: #1f2937; background: #fff; }
    .page-wrapper { max-width: 860px; margin: 0 auto; padding: 40px 48px; }
    .header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 2.5px solid #1a237e; }
    .header-left { display: flex; align-items: center; }
    .company-name { font-size: 22px; font-weight: 700; color: #1a237e; }
    .company-address { margin-top: 4px; font-size: 11.5px; color: #6b7280; line-height: 1.6; }
    .doc-title-text { font-size: 13px; font-weight: 700; color: #1a237e; text-transform: uppercase; letter-spacing: 2px; border: 2px solid #1a237e; padding: 6px 16px; display: inline-block; border-radius: 4px; margin-bottom: 8px; }
    .billing-type-badge { display: block; text-align: right; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #fff; background: #1a237e; padding: 3px 10px; border-radius: 4px; }
    .ref-grid { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #d1d5db; border-radius: 6px; margin-bottom: 16px; overflow: hidden; }
    .ref-cell { padding: 8px 14px; border-right: 1px solid #d1d5db; border-bottom: 1px solid #d1d5db; font-size: 12px; }
    .ref-cell:nth-child(2n) { border-right: none; }
    .ref-cell:nth-last-child(-n+2) { border-bottom: none; }
    .ref-label { color: #6b7280; font-size: 10.5px; font-weight: 600; text-transform: uppercase; }
    .ref-value { color: #111827; font-weight: 600; margin-top: 2px; }
    .address-grid { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #d1d5db; border-radius: 6px; overflow: hidden; margin-bottom: 20px; }
    .address-box { padding: 14px 16px; }
    .address-box:first-child { border-right: 1px solid #d1d5db; }
    .address-title { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #6b7280; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid #e5e7eb; }
    .address-name { font-size: 13px; font-weight: 700; color: #111827; margin-bottom: 4px; }
    .address-detail { font-size: 12px; color: #374151; line-height: 1.6; }
    .section-header { background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 4px 4px 0 0; padding: 7px 12px; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #374151; margin-top: 20px; }
    .product-table-wrap { border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 6px 6px; overflow: hidden; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    thead tr { background: #1a237e; color: #fff; }
    thead th { padding: 9px 10px; font-weight: 600; font-size: 11px; }
    .td-center { text-align: center; }
    .td-right  { text-align: right; }
    tbody tr:nth-child(even) { background: #f9fafb; }
    tbody td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; color: #1f2937; }
    tbody tr:last-child td { border-bottom: none; }
    .subtotal-row { background: #f9fafb; border-top: 2px solid #e5e7eb; }
    .subtotal-row td { font-weight: 600; }
    .totals-container { display: flex; justify-content: flex-end; margin-top: 16px; margin-bottom: 20px; }
    .totals-table { width: 320px; border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden; }
    .totals-row { display: flex; justify-content: space-between; padding: 7px 14px; border-bottom: 1px solid #e5e7eb; font-size: 12px; }
    .totals-row:last-child { border-bottom: none; }
    .totals-label { color: #6b7280; }
    .totals-value { font-weight: 600; color: #111827; }
    .totals-grand { background: #1a237e; color: #fff; border-radius: 0 0 6px 6px; }
    .totals-grand .totals-label, .totals-grand .totals-value { color: #fff; font-size: 13px; font-weight: 700; }
    .terms-footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 24px; padding-top: 18px; border-top: 1px solid #e5e7eb; }
    .terms-title { font-size: 10.5px; font-weight: 700; color: #374151; margin-bottom: 6px; text-transform: uppercase; }
    .terms-list { list-style: disc; padding-left: 14px; color: #6b7280; font-size: 11px; line-height: 1.8; }
    .sig-line { width: 160px; border-bottom: 1.5px solid #374151; margin-bottom: 6px; margin-left: auto; }
    .sig-label { font-size: 11px; font-weight: 700; color: #374151; text-align: right; }
    .sig-sublabel { font-size: 11px; color: #6b7280; text-align: right; }
    .page-footer { margin-top: 20px; padding-top: 10px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 10.5px; color: #9ca3af; }
    @media print { .page-wrapper { padding: 24px 32px; } @page { margin: 0.4in; size: A4; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
<div class="page-wrapper">
  <div class="header">
    <div class="header-left">
      ${logoHtml}
      <div>
        <div class="company-name">${industry?.industryName ?? `Industry #${record.industryId}`}</div>
        <div class="company-address">
          ${industry?.address ? `${industry.address}<br>` : ""}
          ${industry?.city ? `${industry.city}${industry?.pinCode ? " - " + industry.pinCode : ""}${industry?.state ? ", " + industry.state : ""}<br>` : ""}
          ${industry?.phone ? `Ph: ${industry.phone}` : ""}${industry?.email ? `${industry?.phone ? " | " : ""}Email: ${industry.email}` : ""}
        </div>
      </div>
    </div>
    <div>
      <div class="doc-title-text">Purchase Order</div>
      <span class="billing-type-badge">${(record.billingType ?? "NEW").toUpperCase()}</span>
    </div>
  </div>

  <div class="ref-grid">
    <div class="ref-cell"><div class="ref-label">PO No</div><div class="ref-value">${record.invoiceNumber ?? record.industryBillingId}</div></div>
    <div class="ref-cell"><div class="ref-label">PO Date</div><div class="ref-value">${fmtDate(record.billDate)}</div></div>
    <div class="ref-cell"><div class="ref-label">Due Date</div><div class="ref-value">${fmtDate(record.endDate)}</div></div>
    <div class="ref-cell"><div class="ref-label">Subscription ID</div><div class="ref-value">${record.industrySubscriptionId ?? "—"}</div></div>
  </div>

  <div class="address-grid">
    <div class="address-box">
      <div class="address-title">Purchase From</div>
      <div class="address-name">${industry?.industryName ?? `Industry #${record.industryId}`}</div>
      <div class="address-detail">
        ${industry?.address ? `${industry.address}<br>` : ""}
        ${industry?.city ? `${industry.city}${industry?.pinCode ? " - " + industry.pinCode : ""}<br>` : ""}
        ${industry?.phone ? `Ph: ${industry.phone}` : ""}
      </div>
    </div>
    <div class="address-box">
      <div class="address-title">Purchase To</div>
      <div class="address-name">${record.createdBy ?? "—"}</div>
      <div class="address-detail">
        Features: ${Array.isArray(record.features) && record.features.length > 0 ? record.features.map((f) => f.featureName).join(", ") : "—"}<br>
        Start: ${fmtDate(record.startDate)}<br>
        End: ${fmtDate(record.endDate)}
      </div>
    </div>
  </div>

  <div class="section-header">Product Details</div>
  <div class="product-table-wrap">
    <table>
      <thead>
        <tr>
          <th class="td-center" style="width:46px;">S.No</th>
          <th>ItemName</th>
          <th class="td-center" style="width:60px;">QTY</th>
          <th class="td-center" style="width:60px;">Size</th>
          <th class="td-right"  style="width:100px;">Price</th>
          <th class="td-center" style="width:70px;">CGST</th>
          <th class="td-center" style="width:70px;">SGST</th>
          <th class="td-right"  style="width:100px;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${productRows}
        <tr class="subtotal-row">
          <td colspan="7" class="td-right" style="padding-right:12px;">Sub Total:</td>
          <td class="td-right">${fmt(subtotal)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="totals-container">
    <div class="totals-table">
      ${
        discountAmount > 0
          ? `
        <div class="totals-row">
          <span class="totals-label">Discount${discountIsPercent ? ` (${discountVal}%)` : ""}:</span>
          <span class="totals-value">- ${fmt(discountAmount)}</span>
        </div>
        <div class="totals-row">
          <span class="totals-label">Taxable Amount:</span>
          <span class="totals-value">${fmt(taxableAmount)}</span>
        </div>`
          : ""
      }
      ${
        cgstRate > 0
          ? `
        <div class="totals-row"><span class="totals-label">CGST (${cgstRate}%):</span><span class="totals-value">${fmt(cgstAmount)}</span></div>
        <div class="totals-row"><span class="totals-label">SGST (${sgstRate}%):</span><span class="totals-value">${fmt(sgstAmount)}</span></div>`
          : `
        <div class="totals-row"><span class="totals-label">GST (${gstRate}%):</span><span class="totals-value">${fmt(cgstAmount + sgstAmount)}</span></div>`
      }
      ${
        Number(record.roundOff ?? 0) !== 0
          ? `
        <div class="totals-row">
          <span class="totals-label">Round Off:</span>
          <span class="totals-value">${Number(record.roundOff ?? 0) >= 0 ? "+" : ""}${record.roundOff}</span>
        </div>`
          : ""
      }
      <div class="totals-row totals-grand">
        <span class="totals-label">Total Amount:</span>
        <span class="totals-value">${fmt(grandTotal)}</span>
      </div>
    </div>
  </div>

  <div class="terms-footer">
    <div>
      <div class="terms-title">Terms &amp; Conditions:</div>
      <ul class="terms-list">
        <li>Delivery as per agreed schedule</li>
        <li>Goods once delivered will be inspected</li>
        <li>All disputes subject to jurisdiction only</li>
        <li>Payment due within 30 days of invoice date</li>
      </ul>
    </div>
    <div>
      <div class="sig-line"></div>
      <div class="sig-label">Authorized Signatory</div>
      <div class="sig-sublabel">${industry?.industryName ?? ""}</div>
    </div>
  </div>

  <div class="page-footer">
    <span>${record.invoiceNumber ?? record.industryBillingId} &nbsp;|&nbsp; ${industry?.industryName ?? ""} &nbsp;|&nbsp; ${fmtDate(record.billDate)}</span>
    <span>Generated on ${dayjs().format("DD MMM YYYY, hh:mm A")}</span>
  </div>
</div>
</body>
</html>`;

  const existingFrame = document.getElementById("__billing_po_print_frame__");
  if (existingFrame) existingFrame.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "__billing_po_print_frame__";
  iframe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;border:none;visibility:hidden;";
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    console.error("Could not access iframe document");
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error("Print failed:", err);
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1000);
    }
  };
};

// ============================================================
//  SECTION 4: SINGLE COMBINED SUMMARY CARD
// ============================================================

const SummaryCards = ({ data }) => {
  const totalRecords = data.length;
  const totalRevenue = data.reduce(
    (sum, r) => sum + (Number(r.totalAmount) || 0),
    0,
  );
  const newCount = data.filter(
    (r) => (r.billingType ?? "").toUpperCase() === "NEW",
  ).length;
  const renewalCount = data.filter(
    (r) => (r.billingType ?? "").toUpperCase() === "RENEWAL",
  ).length;

  const stats = [
    {
      icon: <FileTextFilled />,
      label: "Total Records",
      value: totalRecords,
      iconBg: "#e8eaf6",
      iconColor: BRAND_COLOR,
      borderColor: "#c5cae9",
    },
    {
      icon: <DollarCircleOutlined />,
      label: "Total Revenue",
      value: `₹${totalRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`,
      iconBg: "#e7f7ee",
      iconColor: "#15803d",
      borderColor: "#bbf7d0",
    },
    {
      icon: <AppstoreOutlined />,
      label: "New",
      value: newCount,
      iconBg: "#f1edfb",
      iconColor: "#6d28d9",
      borderColor: "#ddd6fe",
      dot: "#7c3aed",
    },
    {
      icon: <SyncOutlined />,
      label: "Renewals",
      value: renewalCount,
      iconBg: "#eaf1fc",
      iconColor: "#1d4ed8",
      borderColor: "#bfdbfe",
      dot: "#2563eb",
    },
  ];

  return (
    <div
      style={{
        display: "flex",
        gap: 0,
        marginBottom: 20,
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 10,
        overflow: "hidden",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      }}
    >
      {stats.map((s, i) => (
        <div
          key={s.label}
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "16px 20px",
            borderRight: i < stats.length - 1 ? "1px solid #e5e7eb" : "none",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: s.iconBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
              color: s.iconColor,
              flexShrink: 0,
            }}
          >
            {s.icon}
          </div>
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "#9ca3af",
                textTransform: "uppercase",
                letterSpacing: 0.4,
                display: "flex",
                alignItems: "center",
                gap: 5,
                marginBottom: 2,
              }}
            >
              {s.dot && (
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: s.dot,
                    display: "inline-block",
                  }}
                />
              )}
              {s.label}
            </div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "#111827",
                fontFamily: FONT_FAMILY,
              }}
            >
              {s.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ============================================================
//  SECTION 5: FILTER BAR
// ============================================================

const FilterBar = ({
  billingTypeFilter,
  onBillingTypeChange,
  dateRange,
  onDateRangeChange,
  searchText,
  onSearchChange,
  onAddClick,
}) => (
  <div
    style={{
      display: "flex",
      gap: 12,
      marginBottom: 18,
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
    }}
  >
    <div
      style={{
        display: "flex",
        gap: 12,
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >
      <Select
        value={billingTypeFilter}
        onChange={onBillingTypeChange}
        style={{ width: 180 }}
        suffixIcon={<FilterOutlined />}
        placeholder="Billing Type"
      >
        <Select.Option value="ALL">All Billing Types</Select.Option>
        <Select.Option value="NEW">New</Select.Option>
        <Select.Option value="RENEWAL">Renewal</Select.Option>
        <Select.Option value="UPGRADE">Upgrade</Select.Option>
      </Select>
      <DatePicker.RangePicker
        value={dateRange}
        onChange={onDateRangeChange}
        style={{ ...INPUT_STYLE, width: 260 }}
        format="DD MMM YYYY"
        placeholder={["From Date", "To Date"]}
        allowClear
      />
    </div>
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <Input
        prefix={<SearchOutlined style={{ color: "#9ca3af" }} />}
        placeholder="Search"
        value={searchText}
        onChange={(e) => onSearchChange(e.target.value)}
        allowClear
        style={{ ...INPUT_STYLE, width: 240 }}
      />
      <CustomButton
        text="Billing"
        icon={<PlusCircleOutlined />}
        className="custom-btn p-4 fw-semibold"
        onClick={onAddClick}
      />
    </div>
  </div>
);

// ============================================================
//  SECTION 6: VIEW DETAILS MODAL SUB-COMPONENTS
// ============================================================

const IndustryHeader = ({ industry }) => {
  if (!industry) return null;
  return (
    <>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 16,
        }}
      >
        {industry.logoUrl && (
          <img
            src={(instance.defaults.baseURL || "") + industry.logoUrl}
            alt=""
            style={{
              width: 36,
              height: 36,
              objectFit: "contain",
              borderRadius: 6,
              border: "1px solid #e5e7eb",
            }}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        )}
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#111827" }}>
            {industry.industryName}
          </div>
          {industry.industryCode && (
            <div style={{ fontSize: 11, color: "#9ca3af" }}>
              {industry.industryCode}
            </div>
          )}
        </div>
      </div>
      <Divider style={{ margin: "0 0 14px" }} />
    </>
  );
};

const BasicBillingInfo = ({ record, industry }) => (
  <>
    <div style={{ marginBottom: 14 }}>
      <span
        style={{
          display: "inline-block",
          background: "#e8eaf6",
          color: BRAND_COLOR,
          borderRadius: 6,
          padding: "3px 10px",
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        {record.invoiceNumber ?? "—"}
      </span>
    </div>

    <InfoRow label="Billing ID" value={record.industryBillingId} />
    <InfoRow label="Industry ID" value={record.industryId} />
    {industry && (
      <InfoRow label="Industry Name" value={industry.industryName} />
    )}
    <InfoRow label="Subscription ID" value={record.industrySubscriptionId} />

    <div style={{ marginBottom: 12 }}>
      <span style={{ fontWeight: 600, color: "#111827" }}>Features: </span>
      <span style={{ display: "inline-block", marginTop: 4 }}>
        <FeatureTags features={record.features} />
      </span>
    </div>

    <div style={{ marginBottom: 12 }}>
      <span style={{ fontWeight: 600, color: "#111827" }}>Billing Type: </span>
      <Tag
        color={billingTypeColor(record.billingType)}
        style={{ fontWeight: 600 }}
      >
        {(record.billingType ?? "—").toUpperCase()}
      </Tag>
    </div>

    <InfoRow
      label="Bill Date"
      value={
        record.billDate ? dayjs(record.billDate).format("DD MMM YYYY") : null
      }
    />
    <InfoRow
      label="End Date"
      value={
        record.endDate ? dayjs(record.endDate).format("DD MMM YYYY") : null
      }
    />
  </>
);

const FinancialsSection = ({ record }) => (
  <>
    <div
      style={{
        fontSize: 11,
        fontWeight: 600,
        color: "#9ca3af",
        textTransform: "uppercase",
        marginBottom: 10,
        letterSpacing: 0.5,
      }}
    >
      Financials
    </div>
    {/* <InfoRow label="Total Items"  value={record.totalItems} /> */}
    {/* <InfoRow label="Total Qty"    value={record.totalQty} /> */}
    <InfoRow
      label="Total Amount"
      value={`₹ ${Number(record.totalAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
    />
    {/* <InfoRow label="GST"          value={`${record.gst ?? 0}%`} />
    <InfoRow
      label="Discount"
      value={
        record.discountType === "PERCENTAGE"
          ? `${record.discount ?? 0}%`
          : `₹ ${Number(record.discount ?? 0).toFixed(2)}`
      }
    />
    <InfoRow label="Discount Type" value={record.discountType} />
    <InfoRow label="Round Off"     value={record.roundOff} />
    <InfoRow label="Created By"    value={record.createdBy} />
    <InfoRow label="Created At"    value={record.createdAt ? dayjs(record.createdAt).format("DD MMM YYYY, hh:mm A") : null} />
    <InfoRow label="Modified By"   value={record.modifiedBy} />
    <InfoRow label="Modified At"   value={record.modifiedAt ? dayjs(record.modifiedAt).format("DD MMM YYYY, hh:mm A") : null} /> */}
  </>
);

const ItemDetailsTable = ({ details }) => {
  if (!Array.isArray(details) || details.length === 0) return null;
  return (
    <>
      <Divider style={{ margin: "10px 0 14px" }} />
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: "#9ca3af",
          textTransform: "uppercase",
          marginBottom: 10,
          letterSpacing: 0.5,
        }}
      >
        Item Details
      </div>
      <table
        style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}
      >
        <thead>
          <tr style={{ background: "#f3f4f6" }}>
            {["#", "Item", "Qty", "Amount"].map((header) => (
              <th
                key={header}
                style={{
                  padding: "6px 10px",
                  textAlign: "left",
                  fontWeight: 600,
                  color: "#374151",
                  border: "1px solid #e5e7eb",
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {details.map((detail, index) => (
            <tr
              key={detail.industryBillDetailId ?? index}
              style={{ background: index % 2 === 0 ? "#fff" : "#f9fafb" }}
            >
              <td
                style={{
                  padding: "6px 10px",
                  border: "1px solid #e5e7eb",
                  color: "#6b7280",
                }}
              >
                {index + 1}
              </td>
              <td
                style={{
                  padding: "6px 10px",
                  border: "1px solid #e5e7eb",
                  fontWeight: 500,
                }}
              >
                {detail.item}
              </td>
              <td style={{ padding: "6px 10px", border: "1px solid #e5e7eb" }}>
                {detail.qty}
              </td>
              <td style={{ padding: "6px 10px", border: "1px solid #e5e7eb" }}>
                ₹{" "}
                {Number(detail.amount ?? 0).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
};

const ShowMoreButton = ({ expanded, onToggle }) => (
  <div
    role="button"
    tabIndex={0}
    onClick={onToggle}
    onKeyDown={(e) => {
      if (e.key === "Enter" || e.key === " ") onToggle();
    }}
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 7,
      cursor: "pointer",
      userSelect: "none",
      marginTop: 16,
      marginBottom: expanded ? 14 : 4,
      padding: "4px 10px 4px 6px",
      borderRadius: 20,
      border: `1px solid ${expanded ? BRAND_COLOR : "#d1d5db"}`,
      background: expanded ? "#e8eaf6" : "#f9fafb",
      transition: "all 0.2s",
    }}
  >
    <div
      style={{
        width: 15,
        height: 15,
        borderRadius: 3,
        border: `1.5px solid ${expanded ? BRAND_COLOR : "#9ca3af"}`,
        background: expanded ? BRAND_COLOR : "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "all 0.2s",
      }}
    >
      {expanded && (
        <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
          <path
            d="M1.5 4.5L3.5 6.5L7.5 2"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
    <span
      style={{
        fontSize: 12,
        fontWeight: 600,
        color: expanded ? BRAND_COLOR : "#6b7280",
      }}
    >
      {expanded ? "Show Less" : "Show More"}
    </span>
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      style={{
        transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform 0.25s",
      }}
    >
      <path
        d="M2 3.5L5 6.5L8 3.5"
        stroke={expanded ? BRAND_COLOR : "#9ca3af"}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

// ============================================================
//  SECTION 7: MAIN COMPONENT
// ============================================================
const IndustryBilling = () => {
  const [searchText, setSearchText] = useState("");
  const [billingTypeFilter, setBillingTypeFilter] = useState("ALL");
  const [dateRange, setDateRange] = useState(null);
  const [billingData, setBillingData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [industryMap, setIndustryMap] = useState({});
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showMore, setShowMore] = useState(false);
  const [detailRows, setDetailRows] = useState([createEmptyDetailRow()]);

  const [form] = Form.useForm();

  const fetchBillings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await instance.get("/IndustryBilling/GetAllData");
      setBillingData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch billings error:", err);
      message.error("Failed to fetch billing records");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchIndustries = useCallback(async () => {
    try {
      const res = await instance.get("/Industry");
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data?.result)
            ? res.data.result
            : [];
      const map = {};
      list.forEach((ind) => {
        map[ind.industryId] = ind;
      });
      setIndustryMap(map);
    } catch (err) {
      console.error("Fetch industries error:", err);
    }
  }, []);

  useEffect(() => {
  const loadAll = async () => {
    setLoading(true);
    await Promise.all([fetchBillings(), fetchIndustries()]);
    setLoading(false);
  };
  loadAll();
}, []);

  const addDetailRow = useCallback(
    () => setDetailRows((prev) => [...prev, createEmptyDetailRow()]),
    [],
  );
  const removeDetailRow = useCallback(
    (key) => setDetailRows((prev) => prev.filter((row) => row.key !== key)),
    [],
  );
  const updateDetailRow = useCallback(
    (key, field, value) =>
      setDetailRows((prev) =>
        prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
      ),
    [],
  );

  const totalItems = detailRows.length;
  const totalQty = detailRows.reduce(
    (sum, row) => sum + (Number(row.qty) || 0),
    0,
  );
  const totalAmount = detailRows.reduce(
    (sum, row) => sum + (Number(row.amount) || 0),
    0,
  );

  const handleViewRecord = useCallback((record) => {
    setSelectedRecord(record);
    setShowMore(false);
    setIsViewModalOpen(true);
  }, []);
  const handlePrintRecord = useCallback(
    (record) => {
      if (!record) return;
      printBillingRecord(record, industryMap[record.industryId] ?? null);
    },
    [industryMap],
  );
  const handlePrintPO = useCallback(
    (record) => {
      if (!record) return;
      printProfessionalInvoice(record, industryMap[record.industryId] ?? null);
    },
    [industryMap],
  );

  const handleCloseAddModal = useCallback(() => {
    setIsAddModalOpen(false);
    form.resetFields();
    setDetailRows([createEmptyDetailRow()]);
  }, [form]);

  const handleFormSubmit = useCallback(
    async (formValues) => {
      const validRows = detailRows.filter((row) => row.item.trim() !== "");
      if (validRows.length === 0) {
        message.warning("Please add at least one billing detail item.");
        return;
      }
      setLoading(true);
      try {
        const payload = {
          industryBillingId: 0,
          industryId: Number(formValues.industryId),
          planId: Number(formValues.planId),
          planName: formValues.planName ?? "",
          invoiceNumber: formValues.invoiceNumber ?? "",
          billDate:
            formValues.billDate?.toISOString() ?? new Date().toISOString(),
          startDate:
            formValues.startDate?.toISOString() ?? new Date().toISOString(),
          endDate:
            formValues.endDate?.toISOString() ?? new Date().toISOString(),
          totalItems: validRows.length,
          totalQty: validRows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
          totalAmount: validRows.reduce(
            (s, r) => s + (Number(r.amount) || 0),
            0,
          ),
          gst: parseFloat(formValues.gst) || 0,
          discount: parseFloat(formValues.discount) || 0,
          discountType: formValues.discountType ?? "AMOUNT",
          billingType: formValues.billingType ?? "NEW",
          roundOff: parseFloat(formValues.roundOff) || 0,
          createdBy: formValues.createdBy ?? "",
          details: validRows.map(({ item, qty, amount }) => ({
            industryBillDetailId: 0,
            item,
            qty: Number(qty) || 0,
            amount: Number(amount) || 0,
          })),
        };
        await instance.post("/IndustryBilling/Create", payload);
        message.success("Billing record created successfully");
        handleCloseAddModal();
        fetchBillings();
      } catch (err) {
        message.error("Failed to create billing record");
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [detailRows, handleCloseAddModal, fetchBillings],
  );

  // ── TABLE COLUMNS (removed: Billing ID, Industry ID, Subscription ID,
  //   Start Date, Discount Type, Round Off, Created By, Created At,
  //   Modified By, Modified At)
  const columns = useMemo(
    () => [
      {
        title: "S.No",
        key: "sno",
        width: 56,
        fixed: "left",
        render: (_, __, index) => index + 1,
      },
      {
        title: "Invoice No.",
        dataIndex: "invoiceNumber",
        key: "invoiceNumber",
        width: 170,
        fixed: "left",
        render: (val) => (
          <span style={{ fontWeight: 600, color: BRAND_COLOR, fontSize: 12 }}>
            {val ?? "—"}
          </span>
        ),
      },
      {
        title: "Industry Name",
        key: "industryName",
        width: 190,
        render: (_, record) => {
          const industry = industryMap[record.industryId];
          return (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {industry?.logoUrl && (
                <img
                  src={(instance.defaults.baseURL || "") + industry.logoUrl}
                  alt=""
                  style={{
                    width: 24,
                    height: 24,
                    objectFit: "contain",
                    borderRadius: 4,
                    border: "1px solid #e5e7eb",
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
              <div>
                <span
                  style={{ fontWeight: 600, fontSize: 12, color: "#111827" }}
                >
                  {industry?.industryName ?? `Industry #${record.industryId}`}
                </span>
                {industry?.industryCode && (
                  <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>
                    {industry.industryCode}
                  </div>
                )}
              </div>
            </div>
          );
        },
      },
      {
        title: "Features",
        dataIndex: "features",
        key: "features",
        width: 220,
        render: (features) => <FeatureTags features={features} max={2} />,
      },
      {
        title: "Bill Date",
        dataIndex: "billDate",
        key: "billDate",
        width: 130,
        render: (val) => (val ? dayjs(val).format("DD MMM YYYY") : "—"),
        sorter: (a, b) =>
          dayjs(a.billDate).valueOf() - dayjs(b.billDate).valueOf(),
      },
      {
        title: "End Date",
        dataIndex: "endDate",
        key: "endDate",
        width: 120,
        render: (val) => (val ? dayjs(val).format("DD MMM YYYY") : "—"),
      },
      {
        title: "Type",
        dataIndex: "billingType",
        key: "billingType",
        width: 100,
        render: (val) => (
          <Tag
            color={billingTypeColor(val)}
            style={{ fontWeight: 600, margin: 0 }}
          >
            {(val ?? "—").toUpperCase()}
          </Tag>
        ),
        filters: [
          { text: "New", value: "NEW" },
          { text: "Renewal", value: "RENEWAL" },
          { text: "Upgrade", value: "UPGRADE" },
        ],
        onFilter: (value, record) =>
          (record.billingType ?? "").toUpperCase() === value,
      },
      // {
      //   title: "Total Items",
      //   dataIndex: "totalItems",
      //   key: "totalItems",
      //   width: 95,
      //   align: "right",
      // },
      // {
      //   title: "Total Qty",
      //   dataIndex: "totalQty",
      //   key: "totalQty",
      //   width: 90,
      //   align: "right",
      // },
      {
        title: "Total Amount",
        dataIndex: "totalAmount",
        key: "totalAmount",
        width: 130,
        align: "right",
        render: (val) => (
          <span style={{ fontWeight: 600 }}>
            ₹{" "}
            {Number(val ?? 0).toLocaleString("en-IN", {
              minimumFractionDigits: 2,
            })}
          </span>
        ),
        sorter: (a, b) =>
          (Number(a.totalAmount) || 0) - (Number(b.totalAmount) || 0),
      },
      // {
      //   title: "GST",
      //   dataIndex: "gst",
      //   key: "gst",
      //   width: 70,
      //   align: "right",
      //   render: (val) => `${val ?? 0}%`,
      // },
      // {
      //   title: "Discount",
      //   key: "discount",
      //   width: 110,
      //   align: "right",
      //   render: (_, record) =>
      //     record.discountType === "PERCENTAGE"
      //       ? `${record.discount ?? 0}%`
      //       : `₹ ${Number(record.discount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      // },
      {
        title: "Actions",
        key: "action",
        width: 140,
        align: "center",
        fixed: "right",
        render: (_, record) => (
          <Space>
            <Tooltip title="View Details">
              <Button
                icon={<EyeOutlined />}
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewRecord(record);
                }}
              />
            </Tooltip>
            <Tooltip title="Print Invoice">
              <Button
                icon={<PrinterOutlined />}
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrintRecord(record);
                }}
              />
            </Tooltip>
            <Tooltip title="Print Purchase Order">
              <Button
                icon={<FileDoneOutlined />}
                size="small"
                style={{ color: BRAND_COLOR, borderColor: BRAND_COLOR }}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrintPO(record);
                }}
              />
            </Tooltip>
          </Space>
        ),
      },
    ],
    [industryMap, handleViewRecord, handlePrintRecord, handlePrintPO],
  );

  const filteredData = useMemo(() => {
  const query = searchText.toLowerCase();
  const [from, to] = dateRange ?? [null, null];
  return billingData.filter((item) => {
    const industryName = (
      industryMap[item.industryId]?.industryName ?? ""
    ).toLowerCase();

    const featureMatch = Array.isArray(item.features)
      ? item.features.some((f) =>
          (f.featureName ?? "").toLowerCase().includes(query)
        )
      : false;

    const matchesSearch =
      (item.invoiceNumber ?? "").toLowerCase().includes(query) ||
      (item.planName ?? "").toLowerCase().includes(query) ||
      (item.billingType ?? "").toLowerCase().includes(query) ||
      industryName.includes(query) ||
      featureMatch ||
      String(item.industryId ?? "").includes(searchText) ||
      String(item.industryBillingId ?? "").includes(searchText) ||
      String(item.industrySubscriptionId ?? "").includes(searchText);

    const matchesType =
      billingTypeFilter === "ALL" ||
      (item.billingType ?? "").toUpperCase() === billingTypeFilter;
    const billDate = item.billDate ? dayjs(item.billDate) : null;
    const matchesDate =
      !from || !to || !billDate
        ? true
        : billDate.isSameOrAfter(from, "day") &&
          billDate.isSameOrBefore(to, "day");
    return matchesSearch && matchesType && matchesDate;
  });
}, [searchText, billingTypeFilter, dateRange, billingData, industryMap]);

  const viewIndustry = selectedRecord
    ? (industryMap[selectedRecord.industryId] ?? null)
    : null;

  return (
    <ConfigProvider theme={ANT_THEME}>
      <div style={{ background: "#fff", borderRadius: 12, padding: 24 }}>
        {/* PAGE HEADER */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FileTextOutlined style={{ fontSize: 26 }} />
            <span style={{ fontSize: 26, fontWeight: 700, color: "#111827" }}>
              Industry Billing
            </span>
          </div>
          {/* <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 2 }}>
            All billing records across industries
          </div> */}
        </div>

        {/* SUMMARY CARDS */}
        <SummaryCards data={filteredData} />

        {/* FILTER BAR — includes search + add button */}
        <FilterBar
          billingTypeFilter={billingTypeFilter}
          onBillingTypeChange={setBillingTypeFilter}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          searchText={searchText}
          onSearchChange={setSearchText}
          onAddClick={() => setIsAddModalOpen(true)}
        />

        {/* MAIN TABLE — no separate card, seamless */}
        {/* MAIN TABLE — fully flat, no inner card */}
        <style>{`
          .billing-table-wrap .ant-card {
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          .billing-table-wrap .ant-card-body {
            padding: 0 !important;
          }
        `}</style>
        <div className="billing-table-wrap">
          <AdminMain
            title=""
            showHeader={false}
            addButtonTitle="Billing"
            columns={columns}
            dataSource={filteredData}
            loading={loading}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 1400 }}
            rowKey="industryBillingId"
            bordered={false}
            showSearch={false}
          />
        </div>
      </div>

      {/* VIEW DETAILS MODAL */}
      <Modal
        title="Billing Details"
        open={isViewModalOpen}
        onCancel={() => {
          setIsViewModalOpen(false);
          setShowMore(false);
        }}
        width={560}
        destroyOnClose
        footer={
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Space>
              <Button
                icon={<PrinterOutlined />}
                onClick={() => handlePrintRecord(selectedRecord)}
                style={{ color: BRAND_COLOR, borderColor: BRAND_COLOR }}
              >
                Invoice
              </Button>
              <Button
                icon={<FileDoneOutlined />}
                onClick={() => handlePrintPO(selectedRecord)}
                style={{ color: BRAND_COLOR, borderColor: BRAND_COLOR }}
              >
                Purchase Order
              </Button>
            </Space>
            <Button onClick={() => setIsViewModalOpen(false)}>Close</Button>
          </div>
        }
        styles={{
          header: { padding: "20px 24px 12px", borderBottom: "none" },
          body: {
            padding: "4px 24px 24px",
            maxHeight: "65vh",
            overflowY: "auto",
          },
          content: {
            borderRadius: 10,
            boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
          },
          footer: { padding: "8px 20px 10px", borderTop: "1px solid #f0f0f0" },
        }}
        style={{ top: 40 }}
      >
        {selectedRecord && (
          <div style={{ padding: "8px 4px" }}>
            <IndustryHeader industry={viewIndustry} />
            <BasicBillingInfo record={selectedRecord} industry={viewIndustry} />
            <ShowMoreButton
              expanded={showMore}
              onToggle={() => setShowMore((prev) => !prev)}
            />
            {showMore && (
              <>
                <Divider style={{ margin: "4px 0 14px" }} />
                <FinancialsSection record={selectedRecord} />
                <ItemDetailsTable details={selectedRecord.details} />
              </>
            )}
          </div>
        )}
      </Modal>

      {/* ADD BILLING MODAL */}
      <Modal
        open={isAddModalOpen}
        onCancel={handleCloseAddModal}
        footer={null}
        width={820}
        destroyOnClose
        maskClosable={false}
        centered={false}
        style={{ top: 0, margin: "6vh auto", paddingBottom: 0 }}
        title={
          <span style={{ fontSize: 16, fontWeight: 600, color: "#111827" }}>
            Add New Billing Record
          </span>
        }
        styles={{
          header: {
            padding: "20px 24px 12px",
            borderBottom: "none",
            background: "#fff",
          },
          body: {
            padding: "4px 24px 24px",
            overflowY: "auto",
            maxHeight: "78vh",
            background: "#fff",
          },
          content: {
            padding: 0,
            borderRadius: 10,
            boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
            background: "#fff",
          },
          mask: { backgroundColor: "rgba(0,0,0,0.45)" },
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFormSubmit}
          requiredMark={false}
          initialValues={{
            gst: 0,
            discount: 0,
            discountType: "AMOUNT",
            billingType: "NEW",
            roundOff: 0,
          }}
        >
          <Row gutter={[16, 0]}>
            <Col {...COL_3}>
              <FormField
                label="Industry ID"
                name="industryId"
                required
                rules={[{ required: true, message: "Required" }]}
              >
                <Input
                  placeholder="Enter industry ID"
                  style={INPUT_STYLE}
                  type="number"
                  min={1}
                />
              </FormField>
            </Col>
            <Col {...COL_3}>
              <FormField
                label="Plan ID"
                name="planId"
                required
                rules={[{ required: true, message: "Required" }]}
              >
                <Input
                  placeholder="Enter plan ID"
                  style={INPUT_STYLE}
                  type="number"
                  min={1}
                />
              </FormField>
            </Col>
            <Col {...COL_3}>
              <FormField
                label="Plan Name"
                name="planName"
                required
                rules={[{ required: true, message: "Required" }]}
              >
                <Input
                  placeholder="e.g. Basic / Standard"
                  style={INPUT_STYLE}
                />
              </FormField>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col {...COL_3}>
              <FormField label="Invoice Number" name="invoiceNumber">
                <Input
                  placeholder="Auto-generated if blank"
                  style={INPUT_STYLE}
                />
              </FormField>
            </Col>
            <Col {...COL_3}>
              <FormField
                label="Billing Type"
                name="billingType"
                required
                rules={[{ required: true, message: "Required" }]}
              >
                <Select style={{ width: "100%" }} placeholder="Select type">
                  <Select.Option value="NEW">New</Select.Option>
                  <Select.Option value="RENEWAL">Renewal</Select.Option>
                  <Select.Option value="UPGRADE">Upgrade</Select.Option>
                </Select>
              </FormField>
            </Col>
            <Col {...COL_3}>
              <FormField
                label="Bill Date"
                name="billDate"
                required
                rules={[{ required: true, message: "Required" }]}
              >
                <DatePicker
                  style={{ ...INPUT_STYLE, width: "100%" }}
                  format="DD-MM-YYYY"
                  placeholder="Select date"
                />
              </FormField>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col xs={24} sm={12}>
              <FormField
                label="Start Date"
                name="startDate"
                required
                rules={[{ required: true, message: "Required" }]}
              >
                <DatePicker
                  style={{ ...INPUT_STYLE, width: "100%" }}
                  format="DD-MM-YYYY"
                  placeholder="Select start date"
                />
              </FormField>
            </Col>
            <Col xs={24} sm={12}>
              <FormField
                label="End Date"
                name="endDate"
                required
                rules={[{ required: true, message: "Required" }]}
              >
                <DatePicker
                  style={{ ...INPUT_STYLE, width: "100%" }}
                  format="DD-MM-YYYY"
                  placeholder="Select end date"
                />
              </FormField>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col {...COL_4}>
              <FormField label="GST (%)" name="gst">
                <Input
                  placeholder="0"
                  style={INPUT_STYLE}
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                />
              </FormField>
            </Col>
            <Col {...COL_4}>
              <FormField label="Discount" name="discount">
                <Input
                  placeholder="0"
                  style={INPUT_STYLE}
                  type="number"
                  min={0}
                  step="0.01"
                />
              </FormField>
            </Col>
            <Col {...COL_4}>
              <FormField label="Discount Type" name="discountType">
                <Select style={{ width: "100%" }}>
                  <Select.Option value="AMOUNT">Amount (&#8377;)</Select.Option>
                  <Select.Option value="PERCENTAGE">
                    Percentage (%)
                  </Select.Option>
                </Select>
              </FormField>
            </Col>
            <Col {...COL_4}>
              <FormField label="Round Off" name="roundOff">
                <Input
                  placeholder="0"
                  style={INPUT_STYLE}
                  type="number"
                  step="0.01"
                />
              </FormField>
            </Col>
          </Row>

          <Divider style={{ margin: "4px 0 16px" }} />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <span style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>
              Bill Detail Items
            </span>
            <Button
              type="dashed"
              icon={<PlusCircleOutlined />}
              size="small"
              onClick={addDetailRow}
              style={{
                borderColor: BRAND_COLOR,
                color: BRAND_COLOR,
                fontSize: 13,
              }}
            >
              Item
            </Button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 100px 120px 36px",
              gap: 8,
              marginBottom: 6,
              padding: "0 4px",
            }}
          >
            {["Item Name", "Qty", "Amount (₹)", ""].map((header) => (
              <span
                key={header}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#9ca3af",
                  textTransform: "uppercase",
                }}
              >
                {header}
              </span>
            ))}
          </div>

          {detailRows.map((row, index) => (
            <div
              key={row.key}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 100px 120px 36px",
                gap: 8,
                marginBottom: 8,
                alignItems: "center",
              }}
            >
              <Input
                placeholder={`Item ${index + 1}`}
                value={row.item}
                onChange={(e) =>
                  updateDetailRow(row.key, "item", e.target.value)
                }
                style={INPUT_STYLE}
              />
              <Input
                type="number"
                min={1}
                placeholder="1"
                value={row.qty}
                onChange={(e) =>
                  updateDetailRow(row.key, "qty", e.target.value)
                }
                style={INPUT_STYLE}
              />
              <Input
                type="number"
                min={0}
                step="0.01"
                placeholder="0.00"
                value={row.amount}
                onChange={(e) =>
                  updateDetailRow(row.key, "amount", e.target.value)
                }
                style={INPUT_STYLE}
              />
              <Button
                danger
                type="text"
                icon={<DeleteOutlined />}
                size="small"
                disabled={detailRows.length === 1}
                onClick={() => removeDetailRow(row.key)}
                style={{ height: 38, width: 36, padding: 0 }}
              />
            </div>
          ))}

          <div
            style={{
              display: "flex",
              gap: 20,
              marginTop: 10,
              marginBottom: 20,
              padding: "10px 14px",
              background: "#f3f4f6",
              borderRadius: 6,
              fontSize: 13,
            }}
          >
            <span>
              <b>Items:</b> {totalItems}
            </span>
            <span>
              <b>Total Qty:</b> {totalQty}
            </span>
            <span>
              <b>Total Amount:</b> ₹{" "}
              {totalAmount.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              paddingTop: 16,
              borderTop: "1px solid #f0f0f0",
            }}
          >
            <Button
              onClick={handleCloseAddModal}
              style={{
                minWidth: 90,
                height: 36,
                borderRadius: 6,
                fontWeight: 500,
                fontSize: 13,
              }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              style={{
                minWidth: 150,
                height: 36,
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 13,
                background: BRAND_COLOR,
                borderColor: BRAND_COLOR,
                boxShadow: "0 2px 6px rgba(26,35,126,0.3)",
              }}
            >
              Create Billing Record
            </Button>
          </div>
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default IndustryBilling;
