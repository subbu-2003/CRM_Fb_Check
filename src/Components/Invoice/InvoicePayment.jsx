import React, { useEffect, useState } from "react";
import {
  Row, Col, Button, Input, Select, Form, InputNumber, DatePicker,
  Divider, Table, Tag, Descriptions, Spin, Card, Typography,
  Space, Empty, Tooltip, Layout, Dropdown
} from "antd";
import {
  EditOutlined, PrinterOutlined, ArrowLeftOutlined,
  SearchOutlined, CheckCircleOutlined, ClockCircleOutlined,
  ExclamationCircleOutlined, FileTextOutlined, UserOutlined,
  DownOutlined, FilePdfOutlined,
  PlusCircleOutlined
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import instance from "../../Axios";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastutils";
import { printPaymentInvoice } from "../../utils/PrintPaymentInvoice";
import dayjs from "dayjs";
import { convertAmountToWords } from "../../utils/numberToWords";

const { Sider, Content } = Layout;
const { Title, Text }    = Typography;

const getDisplayQty = (item, resolvedPerUnit = null) => {
  const unitName = (item.unitName || "").toLowerCase().trim();
  const perUnit  = resolvedPerUnit !== null
    ? parseFloat(resolvedPerUnit || 0)
    : parseFloat(item.perUnitQuantity || 0);
  const rawQty   = parseFloat(item.quantity || 0);
  const isPiece  =
    unitName === "piece" || unitName === "pieces" || unitName === "pcs" || perUnit === 0;
  return isPiece ? rawQty : Math.floor(rawQty / perUnit);
};

// Add near the top of InvoicePayment, after getDisplayQty
const isSubUnitByIdOrName = (unitId, units) => {
  const byId = units.some(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(unitId)
  );
  if (byId) return true;
  const selectedUnit = units.find(u => Number(u.unitId) === Number(unitId));
  if (!selectedUnit) return false;
  return units.some(
    (u) => u.subUnitName?.trim().toLowerCase() === selectedUnit.unitName?.trim().toLowerCase()
  );
};

/* ═══════════════════════ PAYMENT PANEL ═══════════════════════ */
const PaymentPanel = ({
  selectedInvoice, paymentSummary, paymentLoading, onSubmit, onCancel,
  contactCredits, useCredit, setUseCredit, creditAmountToUse, setCreditAmountToUse
}) => {
  const [form] = Form.useForm();
  const totalPaid       = paymentSummary?.totalPaidAmount ?? 0;
  const balanceAmount   = Math.max(parseFloat(selectedInvoice?.total ?? 0) - totalPaid, 0);
  const industryType    = localStorage.getItem("industryType")?.toLowerCase();
  const customerLabel   = industryType === "service" ? "Client Name" : "Customer Name";

  const totalCredit       = contactCredits.reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const appliedCredit     = useCredit ? Math.min(creditAmountToUse || totalCredit, totalCredit, balanceAmount) : 0;
  const amountAfterCredit = Math.max(0, balanceAmount - appliedCredit);

  useEffect(() => {
    form.setFieldsValue({
      customerName: selectedInvoice?.customerName,
      paidAmount:   amountAfterCredit > 0 ? amountAfterCredit : balanceAmount,
      paymentDate:  dayjs(),
      paymentMode:  "Cash",
    });
  }, []);

  useEffect(() => {
    if (useCredit) {
      form.setFieldsValue({ paidAmount: amountAfterCredit > 0 ? amountAfterCredit : 0 });
    } else {
      form.setFieldsValue({ paidAmount: balanceAmount });
    }
  }, [amountAfterCredit, useCredit]);

  const inputStyle = { width: "100%", fontSize: 13, color: "#222" };
  const labelStyle = { fontSize: 13, color: "#555", fontWeight: 500 };

  return (
    <div style={{ flex: 1, overflowY: "auto", background: "#f5f6fa" }}>
      {/* Header */}
      <Card
        bodyStyle={{ padding: "12px 24px" }}
        style={{ borderRadius: 0, border: "none", borderBottom: "1px solid #f0f0f0", position: "sticky", top: 0, zIndex: 10 }}
      >
        <Row justify="space-between" align="middle">
          <Title level={4} style={{ margin: 0, color: "#222" }}>
            Payment for {selectedInvoice?.invoiceNumber}
          </Title>
          <Text strong style={{ fontSize: 14, color: "#222" }}>
            Balance Due:{" "}
            <span style={{ color: "#0D5C63", fontSize: 15 }}>
              ₹{parseFloat(balanceAmount || 0).toFixed(2)}
            </span>
          </Text>
        </Row>
      </Card>

      <Card style={{ margin: "24px 32px", borderRadius: 8 }} bodyStyle={{ padding: "28px 32px" }}>

        {/* ── Credit Section ── */}
        {contactCredits.length > 0 && (
          <div style={{
            background: "#f6ffed", border: "1px solid #b7eb8f",
            borderRadius: 8, padding: "10px 14px", marginBottom: 16,
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  onClick={() => {
                    const next = !useCredit;
                    setUseCredit(next);
                    if (!next) setCreditAmountToUse(0);
                    else setCreditAmountToUse(Math.min(totalCredit, balanceAmount));
                  }}
                  style={{
                    display: "inline-flex", alignItems: "center",
                    justifyContent: useCredit ? "flex-end" : "flex-start",
                    width: 32, height: 18, borderRadius: 99, padding: 2,
                    background: useCredit ? "#52c41a" : "#d9d9d9",
                    cursor: "pointer", flexShrink: 0, transition: "all 0.2s",
                    boxSizing: "border-box",
                  }}
                >
                  <span style={{ width: 13, height: 13, borderRadius: "50%", background: "#fff", display: "block" }} />
                </span>
                <span style={{ fontSize: 13, color: "#389e0d", fontWeight: 500 }}>Apply credit</span>
                <Tag color="success" style={{ margin: 0, fontSize: 12 }}>
                  ₹{totalCredit.toFixed(2)} available
                </Tag>
              </div>
              {useCredit && (
                <span style={{ fontSize: 12, color: "#389e0d", fontWeight: 500 }}>
                  Balance after: ₹{amountAfterCredit.toFixed(2)}
                </span>
              )}
            </div>

            {useCredit && (
              <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                {contactCredits.map((c) => (
                  <div key={c.creditId} style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "4px 8px", background: "#fff", borderRadius: 6,
                    border: "1px solid #d9f7be", fontSize: 12,
                  }}>
                    <span style={{ color: "#555" }}>{c.returnType}{c.reason ? ` — ${c.reason}` : ""}</span>
                    <Tag color="success" style={{ margin: 0, fontSize: 11 }}>₹{Number(c.amount).toFixed(2)}</Tag>
                  </div>
                ))}
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                  <span style={{ fontSize: 12, color: "#555", whiteSpace: "nowrap" }}>Apply:</span>
                  <Input
                    type="number" min={0} max={Math.min(totalCredit, balanceAmount)}
                    value={creditAmountToUse} size="small"
                    prefix={<span style={{ color: "#52c41a", fontSize: 12 }}>₹</span>}
                    style={{ flex: 1, maxWidth: 120 }}
                    onChange={(e) => {
                      let v = parseFloat(e.target.value) || 0;
                      v = Math.min(v, totalCredit, balanceAmount);
                      setCreditAmountToUse(v);
                    }}
                  />
                  <span style={{ fontSize: 12, color: "#888" }}>of ₹{totalCredit.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Fully covered by credit ── */}
        {useCredit && amountAfterCredit <= 0 ? (
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "10px 14px", borderRadius: 8, marginBottom: 16,
            background: "#f6ffed", border: "1px solid #b7eb8f",
          }}>
            <CheckCircleOutlined style={{ color: "#52c41a", fontSize: 16 }} />
            <div>
              <span style={{ fontWeight: 600, color: "#389e0d", fontSize: 13 }}>Fully covered by credit — </span>
              <span style={{ fontSize: 12, color: "#555" }}>₹{appliedCredit.toFixed(2)} applied, no cash needed</span>
            </div>
          </div>
        ) : (
          /* ── Normal payment form ── */
          <Form form={form} layout="vertical" onFinish={(values) => onSubmit(selectedInvoice.invoiceId, values, appliedCredit)}>
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item label={<span style={labelStyle}>{customerLabel}</span>} name="customerName">
                  <Input prefix={<UserOutlined style={{ color: "#bbb" }} />} readOnly style={{ ...inputStyle, background: "#fafafa" }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  label={<span style={labelStyle}>Amount Received (INR)</span>}
                  name="paidAmount"
                  rules={[
                    { required: true, message: "Please enter amount" },
                    {
                      validator: (_, value) => {
                        if (!value || value <= 0) return Promise.reject("Amount must be greater than 0");
                        if (value > amountAfterCredit) return Promise.reject(`Amount cannot exceed ₹${amountAfterCredit.toFixed(2)}`);
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <InputNumber
                    style={inputStyle} min={0.01} max={amountAfterCredit} precision={2}
                    placeholder="0.00"
                    onChange={(val) => form.setFieldValue("paidAmount", val)}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={labelStyle}>Payment Date</span>} name="paymentDate" rules={[{ required: true, message: "Required" }]}>
                  <DatePicker style={inputStyle} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
            </Row>

            <Divider style={{ margin: "4px 0 20px" }} />

            <Row gutter={16}>
              <Col span={8}>
                <Form.Item label={<span style={labelStyle}>Reference</span>} name="referenceNumber">
                  <Input placeholder="Reference number" style={inputStyle} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={labelStyle}>Payment Mode</span>} name="paymentMode">
                  <Select style={{ width: "100%", color: "#222" }}>
                    {["Cash", "Bank Transfer", "Cheque", "UPI", "Credit Card", "Debit Card"].map(m => (
                      <Select.Option key={m} value={m}>{m}</Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={labelStyle}>Notes</span>} name="notes">
                  <Input placeholder="Add notes" style={inputStyle} />
                </Form.Item>
              </Col>
            </Row>

            <Divider style={{ margin: "4px 0 20px" }} />
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Space>
                <Button onClick={onCancel}>Cancel</Button>
                <Button type="primary" htmlType="submit" loading={paymentLoading} className="custom-btn">
                  Save Payment
                </Button>
              </Space>
            </div>
          </Form>
        )}

        {/* Save button when fully covered by credit */}
        {useCredit && amountAfterCredit <= 0 && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
            <Space>
              <Button onClick={onCancel}>Cancel</Button>
              <Button
                type="primary" loading={paymentLoading} className="custom-btn"
                onClick={() => onSubmit(selectedInvoice.invoiceId, { paidAmount: 0 }, appliedCredit)}
              >
                Save Payment
              </Button>
            </Space>
          </div>
        )}
      </Card>
    </div>
  );
};

/* ═══════════════════════ MAIN COMPONENT ═══════════════════════ */
const InvoicePayment = () => {
  const [invoices, setInvoices]               = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [view, setView]                       = useState("invoice");
  const [loading, setLoading]                 = useState(false);
  const [detailLoading, setDetailLoading]     = useState(false);
  const [paymentLoading, setPaymentLoading]   = useState(false);
  const [paymentSummary, setPaymentSummary]   = useState(null);
  const [paymentStatuses, setPaymentStatuses] = useState([]);
  const [searchText, setSearchText]           = useState("");
  const [paymentHistory, setPaymentHistory]   = useState([]);
  const [pdfLoading, setPdfLoading]           = useState(false); // ← new

  const [contactCredits, setContactCredits]       = useState([]);
  const [useCredit, setUseCredit]                 = useState(false);
  const [creditAmountToUse, setCreditAmountToUse] = useState(0);
  const [units, setUnits] = useState([]);


  const navigate   = useNavigate();
  const location   = useLocation();
  const industryId = Number(localStorage.getItem("industryId")) || 1;

  /* ─── fetch contact credits ─── */
  const fetchContactCredits = async (contactId) => {
    if (!contactId) { setContactCredits([]); setUseCredit(false); setCreditAmountToUse(0); return; }
    try {
      const res = await instance.get(`/CustomerCredit/contact/${contactId}`);
      const credits = Array.isArray(res.data) ? res.data : [];
      const pending = credits.filter((c) => c.status === "Pending");
      setContactCredits(pending);
      if (!pending.length) { setUseCredit(false); setCreditAmountToUse(0); }
    } catch {
      setContactCredits([]);
    }
  };

  /* ─── fetch invoice list ─── */
  const fetchInvoices = async (autoSelect = true) => {
    setLoading(true);
    try {
      const response = await instance.get(`/Invoice/by-industry/${industryId}?pageNumber=1&pageSize=100`);
      const data = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setInvoices(data);

      if (autoSelect) {
        const targetId = location.state?.invoiceId;
        if (targetId)         fetchInvoiceDetail(targetId);
        else if (data.length) fetchInvoiceDetail(data[0].invoiceId);
      }
    } catch {
      // showErrorToast("Failed to fetch invoices");
    } finally {
      setLoading(false);
    }
  };

  const fetchUnits = async () => {
  try {
    const { data } = await instance.get(`/Unit/GetAll`);
    setUnits(Array.isArray(data) ? data : []);
  } catch { /* silent */ }
};

  /* ─── fetch payment summary ─── */
  const fetchPaymentSummary = async (invoiceId) => {
    try {
      const { data } = await instance.get(`/PaymentDetails/invoice/${invoiceId}`);
      setPaymentSummary(data.data);
      setPaymentHistory(data.data?.paymentDetails || data.data?.payments || []);
    } catch {
      setPaymentSummary(null);
      setPaymentHistory([]);
    }
  };

  /* ─── fetch invoice detail ─── */
  const fetchInvoiceDetail = async (invoiceId) => {
    setDetailLoading(true);
    try {
      const { data } = await instance.get(`/Invoice/${invoiceId}`);
      setSelectedInvoice(data);
      setView("invoice");
      setContactCredits([]);
      setUseCredit(false);
      setCreditAmountToUse(0);
      await fetchPaymentSummary(invoiceId);
      if (data?.contactId) fetchContactCredits(data.contactId);
    } catch {
      showWarningToast("Failed to load invoice");
    } finally {
      setDetailLoading(false);
    }
  };

  /* ─── fetch payment statuses ─── */
  const fetchPaymentStatuses = async () => {
    try {
      const { data } = await instance.get(`/PaymentStatus/industry/${industryId}`);
      setPaymentStatuses(data?.data || []);
    } catch {
      console.error("Failed to fetch payment statuses");
    }
  };

  useEffect(() => {
    fetchInvoices(true);
    fetchPaymentStatuses();
    fetchUnits();
  }, []);

  /* ─── submit payment ─── */
  const handlePaymentSubmit = async (invoiceId, values, appliedCredit = 0) => {
    try {
      setPaymentLoading(true);

      const paidAmount    = parseFloat(values?.paidAmount ?? 0);
      const paymentAmount = paidAmount + appliedCredit;
      const invoiceTotal  = parseFloat(selectedInvoice?.total ?? 0);

      const paidStatusId = paymentStatuses.find(
        s => s.statusName?.toLowerCase() === "paid"
      )?.paymentStatusId;

      const unpaidStatusId = paymentStatuses.find(
        s => s.statusName?.toLowerCase() === "unpaid"
      )?.paymentStatusId;

      const partialStatusId = paymentStatuses.find(
        s => s.statusName?.toLowerCase().includes("partial")
      )?.paymentStatusId;
      
      let paymentStatusId = unpaidStatusId;
      if (paymentAmount >= invoiceTotal) {
        paymentStatusId = paidStatusId;
      } else if (paymentAmount > 0 && paymentAmount < invoiceTotal) {
        paymentStatusId = partialStatusId;
      }

      /* ---------- CREDIT ---------- */
      if (appliedCredit > 0) {
        await instance.post(
          `/CustomerCredit/use?contactId=${selectedInvoice?.contactId}&amount=${appliedCredit}`
        );
        const payload = {
          invoiceId,
          industryId,
          paymentMode: "Credit",
          paidAmount: appliedCredit,
          paymentStatusId,
          createdBy: Number(localStorage.getItem("employeeId")),
        };

        console.log("📤 PaymentDetails Payload:", payload);
        await instance.post("/PaymentDetails", payload);
      }

      /* ---------- CASH ---------- */
      if (paidAmount > 0) {
        await instance.post("/PaymentDetails", {
          invoiceId,
          industryId,
          paymentMode: values.paymentMode || "Cash",
          referenceNumber: values.referenceNumber || null,
          paidAmount,
          paymentStatusId,
          notes: values.notes || null,
          createdBy: Number(localStorage.getItem("employeeId")),
        });
      }

      showSuccessToast("Payment recorded successfully!");

      await fetchPaymentSummary(invoiceId);
      const { data: freshInvoice } = await instance.get(`/Invoice/${invoiceId}`);
      setSelectedInvoice(freshInvoice);
      await fetchInvoices(false);
      setView("invoice");
    } catch (err) {
      console.error("PAYMENT ERROR:", err.response);
      showErrorToast("Failed to record payment");
    } finally {
      setPaymentLoading(false);
    }
  };

  /* ─── print / pdf ─── */
  const handlePrint = async () => {
    try {
      const { data } = await instance.get(`/Invoice/${selectedInvoice.invoiceId}`);
      printPaymentInvoice({ invoice: data, mode: "print" });
    } catch { showErrorToast("Failed to print invoice"); }
  };

  const handleDownloadPdf = async () => {
    setPdfLoading(true);                                        // ← set loading
    try {
      const { data } = await instance.get(`/Invoice/${selectedInvoice.invoiceId}`);
      await printPaymentInvoice({ invoice: data, mode: "pdf" });
    } catch {
      showErrorToast("Failed to download PDF");
    } finally {
      setPdfLoading(false);                                     // ← clear loading
    }
  };

  /* ─── status helpers ─── */
  const getStatusColor = (statusName) => {
    const map = {
      paid:           "success",
      partial:        "warning",
      unpaid:         "error",
      draft:          "default",
      "partial paid": "warning",
      overdue:        "error",
      pending:        "warning",
      failed:         "error",
    };
    return map[statusName?.toLowerCase()] || "default";
  };

  const getStatusIcon = (statusName) => {
    const map = {
      paid:      <CheckCircleOutlined />,
      partial:   <ClockCircleOutlined />,
      unpaid:    <ExclamationCircleOutlined />,
      completed: <CheckCircleOutlined />,
      pending:   <ClockCircleOutlined />,
      overdue:   <ExclamationCircleOutlined />,
      failed:    <ExclamationCircleOutlined />,
      draft:     <FileTextOutlined />,
    };
    return map[statusName?.toLowerCase()] || <FileTextOutlined />;
  };

  const getRibbonConfig = (statusName) => {
    const colorMap = {
      paid:    { label: "Paid",    bg: "#28a745" },
      partial: { label: "Partial", bg: "#fd7e14" },
      unpaid:  { label: "Unpaid",  bg: "#dc3545" },
    };
    return colorMap[statusName?.toLowerCase()] || null;
  };

  const isFullyPaid = () => {
  const totalPaid   = paymentSummary?.totalPaidAmount ?? 0;
  const totalAmount = parseFloat(selectedInvoice?.total ?? 0);
  if (totalAmount === 0) return true; // ← fully discounted = paid
  return totalPaid >= totalAmount;
};

 const hasPayment = () => {
  const totalAmount = parseFloat(selectedInvoice?.total ?? 0);
  if (totalAmount === 0) return true; // ← allow PDF/Print for fully discounted
  return (
    (paymentSummary?.totalPaidAmount ?? 0) > 0 ||
    (selectedInvoice?.paymentDetails?.length ?? 0) > 0
  );
};

  const filteredInvoices = React.useMemo(() => {
    if (!searchText) return invoices;
    const words = searchText.toLowerCase().trim().split(/\s+/);
    return invoices.filter(inv =>
      words.every(word =>
        inv.invoiceNumber?.toLowerCase().includes(word) ||
        inv.customerName?.toLowerCase().includes(word) ||
        inv.phoneNumber?.toLowerCase().includes(word)
      )
    );
  }, [invoices, searchText]);

  /* ═══════════════════════ INVOICE VIEW ═══════════════════════ */
  const InvoiceView = () => {
    const totalPaid       = paymentSummary?.totalPaidAmount ?? 0;
    const totalAmount     = parseFloat(selectedInvoice?.total ?? 0);
    const balanceDue      = Math.max(totalAmount - totalPaid, 0);
    const fullyPaid       = isFullyPaid();
    const pdfPrintEnabled = hasPayment();

    const derivedStatus =
  totalAmount === 0
    ? "Paid"                          // ← fully discounted
    : totalPaid >= totalAmount
    ? "Paid"
    : totalPaid > 0
    ? "Partial"
    : "Unpaid";

    // ── PDF/Print menu — loading state on Download PDF item ──
    const pdfPrintMenuItems = [
      {
        key: "pdf",
        icon: pdfLoading
          ? <Spin size="small" style={{ marginRight: 4 }} />
          : <FilePdfOutlined />,
        label: pdfLoading ? "Generating…" : "Download PDF",
        disabled: pdfLoading,
        onClick: handleDownloadPdf,
      },
      {
        key: "print",
        icon: <PrinterOutlined />,
        label: "Print",
        onClick: handlePrint,
      },
    ];

    const itemColumns = [
  {
    title: <span>S.No</span>,
    render: (_, __, i) => <span style={{ color: "#222" }}>{i + 1}</span>,
    width: 55, align: "center",
  },
  {
    title: <span>Item &amp; Description</span>,
    dataIndex: "productName", key: "productName", width: 160,
    render: (v, record) => (
      <div>
        <span style={{ color: "#222" }}>{v}</span>
        {record.description && (
          <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{record.description}</div>
        )}
      </div>
    ),
  },
  {
    title: <span>Qty</span>,
    dataIndex: "quantity", key: "quantity", width: 100,
    render: (_, record) => {
      const isSub = isSubUnitByIdOrName(record.unitId, units);
      // Sub-unit: the stored quantity IS the sub-unit count (e.g. 500 grams)
      // Primary unit: divide stored quantity by perUnitQuantity to get display qty (e.g. 500g / 1000 = 0.5 kg)
      const perUnit = parseFloat(record.perUnitQuantity || 0);
      const rawQty  = parseFloat(record.quantity || 0);
      let displayQty;
      if (record.displayQuantity != null) {
        displayQty = parseFloat(record.displayQuantity);
      } else if (isSub) {
        displayQty = rawQty;           // 500 grams shown as 500
      } else if (perUnit > 1) {
        displayQty = Math.floor(rawQty / perUnit); // 3000g / 1000 = 3 kg
      } else {
        displayQty = rawQty;
      }
      return (
        <span style={{ color: "#222" }}>
          {displayQty}{" "}
          <span style={{ fontSize: 11, color: "#888" }}>{record.unitName || "pcs"}</span>
        </span>
      );
    },
  },
  {
    title: <span>Rate</span>,
    dataIndex: "amount", key: "amount", width: 110,
    render: (amt, record) => {
      const isSub  = isSubUnitByIdOrName(record.unitId, units);
      const perUnit = parseFloat(record.perUnitQuantity || 0);
      // For sub-unit rows, `amount` in the DB is the parent-unit MRP (e.g. ₹60/L).
      // Show that as the rate so the user sees a recognisable price.
      // For primary units, amount is already the correct rate.
      const displayRate = isSub && perUnit > 1
        ? parseFloat(amt || 0)               // DB already stores parent-unit MRP as amount
        : parseFloat(amt || 0);
      return (
        <span style={{ color: "#222" }}>
          ₹{displayRate.toFixed(2)}
          {isSub && (
            <span style={{ fontSize: 10, color: "#888", marginLeft: 4 }}>
              /{record.unitName}
            </span>
          )}
        </span>
      );
    },
  },
  {
    title: <span>Amount</span>,
    key: "lineTotal", width: 100,
    render: (_, record) => {
      const isSub  = isSubUnitByIdOrName(record.unitId, units);
      const perUnit = parseFloat(record.perUnitQuantity || 0);
      const rawQty  = parseFloat(record.quantity || 0);
      const amt     = parseFloat(record.amount || 0);

      let displayQty;
      if (record.displayQuantity != null) {
        displayQty = parseFloat(record.displayQuantity);
      } else if (isSub) {
        displayQty = rawQty;
      } else if (perUnit > 1) {
        displayQty = Math.floor(rawQty / perUnit);
      } else {
        displayQty = rawQty;
      }

      // Line total: for sub-units, amt is the parent-unit price (e.g. ₹60/L),
      // so total = displayQty (e.g. 500 ml) * (amt / perUnit) = 500 * 0.06 = ₹30
      // For primary units: displayQty * amt directly
      const lineTotal = isSub && perUnit > 1
        ? displayQty * (amt / perUnit)
        : displayQty * amt;

      return <span style={{ color: "#222" }}>₹{lineTotal.toFixed(2)}</span>;
    },
  },
];

    const paymentColumns = [
      {
        title: "Record No",
        dataIndex: "paymentRecordNumber",
        render: v => <span>{v || "—"}</span>
      },
      { title: "Date",      dataIndex: "createdAt",       render: d => dayjs(d).format("DD-MM-YYYY") },
      { title: "Mode",      dataIndex: "paymentMode" },
      { title: "Reference", dataIndex: "referenceNumber",  render: v => v || "—" },
      { title: "Amount",    dataIndex: "paidAmount",        render: a => `₹${parseFloat(a || 0).toFixed(2)}` },
      {
        title: "Status",
        dataIndex: "statusName",
        render: s => (
          <Tag color={getStatusColor(s)} icon={getStatusIcon(s)}>
            {s || "—"}
          </Tag>
        ),
      },
    ];

    return (
      <div style={{ flex: 1, overflowY: "auto" }}>
        {/* ── Action Bar ── */}
        <div style={{
          padding: "10px 24px", borderBottom: "1px solid #f0f0f0", background: "#fff",
          position: "sticky", top: 0, zIndex: 10,
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <Title level={5} style={{ margin: 0, flex: 1, color: "#222" }}>
            {selectedInvoice?.invoiceNumber}
          </Title>

          {!isFullyPaid() && (
            <Button
              size="small"
              icon={<EditOutlined />}
              className="btn-edit"
              onClick={() =>
                navigate("/app/sales/sales-invoices", {
                  state: { currentMode: "edit", invoiceId: selectedInvoice?.invoiceId },
                })
              }
            />
          )}

          <Tooltip title={!pdfPrintEnabled ? "Record a payment first to enable PDF / Print" : ""}>
            <Dropdown
              menu={{ items: pdfPrintMenuItems }}
              trigger={["click"]}
              disabled={!pdfPrintEnabled || pdfLoading}
            >
              <Button
                size="small"
                icon={pdfLoading ? <Spin size="small" /> : <PrinterOutlined />}
                className="btn-view"
                disabled={!pdfPrintEnabled || pdfLoading}
                loading={pdfLoading}
              >
                {pdfLoading ? "Generating…" : "PDF / Print"}{" "}
                {!pdfLoading && <DownOutlined style={{ fontSize: 10 }} />}
              </Button>
            </Dropdown>
          </Tooltip>

          {!fullyPaid && (
            <Button type="primary" className="custom-btn"
              onClick={() => setView("payment")} icon={<PlusCircleOutlined />}>
              Record Payment
            </Button>
          )}
        </div>

        {/* ── Invoice Document ── */}
        <Card
          style={{ margin: "16px 24px 24px", borderRadius: 8 }}
          bodyStyle={{ padding: 32, position: "relative", overflow: "hidden" }}
        >
          {(() => {
            const config = getRibbonConfig(derivedStatus);
            if (!config) return null;
            return (
              <div style={{
                position: "absolute", top: 0, right: 0,
                width: 130, height: 130, overflow: "hidden",
                pointerEvents: "none", zIndex: 1,
              }}>
                <div style={{
                  position: "absolute", top: 32, right: -36, width: 160,
                  textAlign: "center", background: config.bg, color: "#fff",
                  fontSize: 11, fontWeight: "bold", padding: "5px 0",
                  transform: "rotate(45deg)", letterSpacing: 1.5,
                  textTransform: "uppercase", boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
                }}>
                  {config.label}
                </div>
              </div>
            );
          })()}

          {/* Company Header */}
          <Row justify="space-between" align="top" style={{ marginBottom: 20 }}>
            <Col>
              <Title level={5} style={{ margin: 0, color: "#222" }}>{localStorage.getItem("industryName") || "Organization"}</Title>
              <Text style={{ display: "block", fontSize: 13, color: "#555" }}>Tamil Nadu, India</Text>
              <Text style={{ fontSize: 13, color: "#555" }}>{localStorage.getItem("email") || ""}</Text>
            </Col>
            <Col>
              <Title level={2} style={{ margin: 0, color: "#222", letterSpacing: 2, paddingRight: 90 }}>TAX INVOICE</Title>
            </Col>
          </Row>

          <Divider style={{ margin: "12px 0" }} />

          {/* Meta + Bill To */}
          <Row gutter={24} style={{ marginBottom: 20 }}>
            <Col span={12}>
              <Descriptions column={1} size="small" bordered>
                <Descriptions.Item label={<span style={{ color: "#555" }}>Invoice Number</span>}>
                  <span style={{ color: "#222" }}>{selectedInvoice?.invoiceNumber}</span>
                </Descriptions.Item>
                <Descriptions.Item label={<span style={{ color: "#555" }}>Invoice Date</span>}>
                  <span style={{ color: "#222" }}>{dayjs(selectedInvoice?.invoiceDate).format("DD/MM/YYYY")}</span>
                </Descriptions.Item>
                <Descriptions.Item label={<span style={{ color: "#555" }}>Due Date</span>}>
                  {selectedInvoice?.validTill ? (() => {
                    const due       = dayjs(selectedInvoice.validTill);
                    const today     = dayjs();
                    const diff      = today.diff(due, "day");
                    const isOverdue = diff > 0;
                    return (
                      <span style={{ color: isOverdue ? "#c0392b" : "#222", fontWeight: isOverdue ? 600 : 400 }}>
                        {due.format("DD/MM/YYYY")}
                        {isOverdue && (
                          <Tag color="error" style={{ marginLeft: 8, fontSize: 11, padding: "0 6px" }}>
                            {diff} day{diff > 1 ? "s" : ""} overdue
                          </Tag>
                        )}
                      </span>
                    );
                  })() : <span style={{ color: "#222" }}>-</span>}
                </Descriptions.Item>
              </Descriptions>
            </Col>
            <Col span={12}>
              <Card size="small" style={{ background: "#fafafa", height: "100%" }}>
                <Text style={{ fontSize: 12, color: "#888" }}>Bill To</Text>
                <div style={{ marginTop: 6 }}>
                  <Text strong style={{ color: "#0D5C63", fontSize: 14, display: "block" }}>{selectedInvoice?.customerName}</Text>
                  <Text style={{ fontSize: 12, color: "#555", display: "block" }}>{selectedInvoice?.phoneNumber}</Text>
                  <Text style={{ fontSize: 12, color: "#555" }}>{selectedInvoice?.cityName}</Text>
                </div>
              </Card>
            </Col>
          </Row>

          {/* Items Table */}
          <Table
            dataSource={selectedInvoice?.invoiceItems || []}
            columns={itemColumns}
            pagination={false}
            bordered
            size="small"
            className="payment-history-table"
            rowKey={r => r.invoiceItemId || r.productId}
            style={{ marginBottom: 20 }}
            locale={{ emptyText: <Empty description="No items" /> }}
          />

          {/* Footer Totals */}
          <Row gutter={24}>
            <Col span={12}>
              <Text style={{ fontSize: 12, color: "#888" }}>Amount In Words</Text>
              <div>
                <Text italic strong style={{ fontSize: 13, color: "#222" }}>
                  {convertAmountToWords(selectedInvoice?.total)}
                </Text>
              </div>
            </Col>
            <Col span={12}>
              <Descriptions bordered column={1} size="small">
                <Descriptions.Item label={<span style={{ color: "#555" }}>Sub Total</span>}>
                  <span style={{ color: "#222" }}>₹{parseFloat(selectedInvoice?.subTotal || 0).toFixed(2)}</span>
                </Descriptions.Item>
                {selectedInvoice?.gst > 0 && (
                  <Descriptions.Item label={<span style={{ color: "#555" }}>Tax (GST)</span>}>
                    <span style={{ color: "#222" }}>₹{parseFloat(selectedInvoice?.gst || 0).toFixed(2)}</span>
                  </Descriptions.Item>
                )}
                <Descriptions.Item label={<Text strong style={{ color: "#222" }}>Total</Text>}>
                  <Text strong style={{ color: "#222" }}>₹{parseFloat(selectedInvoice?.total || 0).toFixed(2)}</Text>
                </Descriptions.Item>
                <Descriptions.Item label={<Text strong style={{ color: "#222" }}>Payment Made</Text>}>
                  <Text strong style={{ color: "#28a745" }}>₹{parseFloat(totalPaid).toFixed(2)}</Text>
                </Descriptions.Item>
                <Descriptions.Item label={<Text strong style={{ color: "#222" }}>Balance Due</Text>}>
                  <Text strong style={{ color: balanceDue === 0 ? "#28a745" : "#c0392b", fontSize: 15 }}>
                    ₹{balanceDue.toFixed(2)}
                  </Text>
                </Descriptions.Item>
              </Descriptions>
            </Col>
          </Row>

          {/* Payment History */}
          {paymentHistory.length > 0 && (
            <>
              <Divider />
              <Text strong style={{ fontSize: 14, display: "block", marginBottom: 10, color: "#222" }}>Payment History</Text>
              <Table
                dataSource={paymentHistory}
                columns={paymentColumns}
                pagination={false}
                bordered
                size="small"
                rowKey="paymentDetailId"
                className="payment-history-table"
              />
            </>
          )}
        </Card>
      </div>
    );
  };

  /* ═══════════════════════ RENDER ═══════════════════════ */
  return (
    <Layout style={{
      height: "calc(100vh - 120px)",
      overflow: "hidden",
      background: "#fff",
      borderRadius: 12,
      border: "1px solid #e8e8e8",
      display: "flex",
    }}>
      {/* Sidebar */}
      <Sider
        width={300}
        theme="light"
        className="invoice-payment-sidebar"
        style={{
          height: "100%",
          flexShrink: 0,
          borderRight: "1px solid #f0f0f0",
          overflow: "hidden",
          background: "#fff",
          borderRadius: "12px 0 0 12px",
          position: "sticky",
          top: 0,
          alignSelf: "flex-start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>

          {/* Header */}
          <div style={{ flexShrink: 0, padding: "12px 16px", borderBottom: "1px solid #f0f0f0" }}>
            <Row justify="space-between" align="middle">
              <Space>
                <Tooltip title="Go Back">
                  <Button type="text" icon={<ArrowLeftOutlined />} size="small" onClick={() => navigate(-1)} />
                </Tooltip>
                <Text strong style={{ fontSize: 15, color: "#222" }}>All Invoices</Text>
              </Space>
            </Row>
          </div>

          {/* Search */}
          <div style={{ flexShrink: 0, padding: "10px 12px", borderBottom: "1px solid #f0f0f0" }}>
            <Input
              prefix={<SearchOutlined style={{ color: "#bbb" }} />}
              placeholder="Search invoices..."
              size="small"
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              allowClear
            />
          </div>

          {/* Invoice list */}
          <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
            {loading ? (
              <div style={{ textAlign: "center", padding: 40 }}><Spin tip="Loading..." /></div>
            ) : filteredInvoices.length === 0 ? (
              <Empty description="No invoices found" style={{ marginTop: 40 }} />
            ) : (
              filteredInvoices.map(inv => (
                <div
                  key={inv.invoiceId}
                  onClick={() => fetchInvoiceDetail(inv.invoiceId)}
                  style={{
                    padding: "12px 16px", borderBottom: "1px solid #f5f5f5",
                    cursor: "pointer",
                    background: selectedInvoice?.invoiceId === inv.invoiceId ? "#f0f9f9" : "#fff",
                    borderLeft: `3px solid ${selectedInvoice?.invoiceId === inv.invoiceId ? "#0D5C63" : "transparent"}`,
                    transition: "all 0.15s",
                  }}
                >
                  <Row justify="space-between">
                    <Text strong style={{ fontSize: 13, color: "#222" }}>{inv.customerName} - {inv.phoneNumber}</Text>
                    <Text strong style={{ fontSize: 13, color: "#222" }}>₹{parseFloat(inv.total || 0).toFixed(2)}</Text>
                  </Row>
                  <div style={{ marginTop: 3 }}>
                    <Text style={{ fontSize: 11, color: "#888" }}>
                      {inv.invoiceNumber} • {dayjs(inv.invoiceDate).format("DD/MM/YYYY")}
                    </Text>
                  </div>
                  <div style={{ marginTop: 5 }}>
                    <Tag
                      color={getStatusColor(inv.paymentStatusName || "Unpaid")}
                      icon={getStatusIcon(inv.paymentStatusName || "Unpaid")}
                      style={{ fontSize: 10, padding: "0 5px", textTransform: "uppercase" }}
                    >
                      {inv.paymentStatusName || "Unpaid"}
                    </Tag>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Sider>

      {/* Right content */}
      <Content
        style={{
          height: "100%",
          overflowY: "auto",
          overflowX: "hidden",
          display: "flex",
          flexDirection: "column",
          background: "#f5f6fa",
          borderRadius: "0 12px 12px 0",
        }}
      >
        {detailLoading ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f6fa" }}>
            <Spin size="large" tip="Loading invoice..." />
          </div>
        ) : selectedInvoice ? (
          view === "invoice"
            ? <InvoiceView />
            : <PaymentPanel
                selectedInvoice={selectedInvoice}
                paymentSummary={paymentSummary}
                paymentStatuses={paymentStatuses}
                paymentLoading={paymentLoading}
                onSubmit={handlePaymentSubmit}
                onCancel={() => setView("invoice")}
                contactCredits={contactCredits}
                useCredit={useCredit}
                setUseCredit={setUseCredit}
                creditAmountToUse={creditAmountToUse}
                setCreditAmountToUse={setCreditAmountToUse}
              />
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f6fa" }}>
            <Empty description={<Text style={{ color: "#888" }}>Select an invoice to view</Text>} />
          </div>
        )}
      </Content>
    </Layout>
  );
};

export default InvoicePayment;