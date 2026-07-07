import React, { useState, useEffect, useMemo } from "react";
import {
  Modal,
  Form,
  Select,
  Input,
  InputNumber,
  Radio,
  Table,
  Tag,
  Divider,
  Row,
  Col,
  Descriptions,
  Spin,
  Alert,
  Steps,
} from "antd";
import {
  RollbackOutlined,
  DollarOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  GiftOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const { Option } = Select;
const { TextArea } = Input;
const { Step } = Steps;

/**
 * InvoiceDamageReturnModal
 *
 * Props:
 *  - visible        : boolean
 *  - onCancel       : () => void
 *  - onSuccess      : () => void
 *  - invoice        : { invoiceId, invoiceNumber, contactId, contactName, items[], total }
 *  - industryId     : number
 */
const InvoiceDamageReturnModal = ({ visible, onCancel, onSuccess, invoice, industryId }) => {
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [existingCredits, setExistingCredits] = useState([]);
  const [creditsLoading, setCreditsLoading] = useState(false);

  // Step 1 — Return/Damage details
  const [returnType, setReturnType] = useState("Return"); // Return | Damage
  const [selectedItems, setSelectedItems] = useState([]);
  const [reason, setReason] = useState("");

  // Step 2 — Settlement
  const [creditType, setCreditType] = useState("StoreCredit"); // StoreCredit | Cash
  const [returnAmount, setReturnAmount] = useState(0);

  // ── Fetch existing pending credits for this contact ──────────────
  useEffect(() => {
    if (visible && invoice?.contactId) {
      fetchExistingCredits(invoice.contactId);
    }
  }, [visible, invoice?.contactId]);

  useEffect(() => {
    if (!visible) {
      resetAll();
    }
  }, [visible]);

  const fetchExistingCredits = async (contactId) => {
    setCreditsLoading(true);
    try {
      const res = await instance.get(`/CustomerCredit/contact/${contactId}`);
      setExistingCredits(res.data || []);
    } catch {
      setExistingCredits([]);
    } finally {
      setCreditsLoading(false);
    }
  };

  const resetAll = () => {
    form.resetFields();
    setCurrentStep(0);
    setReturnType("Return");
    setSelectedItems([]);
    setReason("");
    setCreditType("StoreCredit");
    setReturnAmount(0);
    setExistingCredits([]);
  };

  // ── Derived totals ───────────────────────────────────────────────
  const totalPendingCredit = useMemo(
    () => existingCredits.reduce((sum, c) => sum + parseFloat(c.amount || 0), 0),
    [existingCredits]
  );

  const invoiceItems = invoice?.items || invoice?.invoiceItems || [];

  // ── Item selection rows (from invoice) ──────────────────────────
  const itemColumns = [
    {
      title: "Product",
      dataIndex: "productName",
      render: (text) => <span style={{ fontWeight: 500 }}>{text || "—"}</span>,
    },
    {
      title: "Qty Billed",
      dataIndex: "quantity",
      width: 100,
      align: "center",
    },
    {
      title: "Unit Price",
      dataIndex: "amount",
      width: 110,
      render: (v) => `₹${parseFloat(v || 0).toFixed(2)}`,
    },
    {
      title: "Return Qty",
      dataIndex: "returnQty",
      width: 120,
      render: (_, record) => (
        <InputNumber
          min={0}
          max={record.quantity}
          defaultValue={0}
          size="small"
          style={{ width: 80 }}
          onChange={(val) => handleReturnQtyChange(record, val || 0)}
        />
      ),
    },
    {
      title: "Return Amount",
      dataIndex: "returnAmt",
      width: 130,
      render: (_, record) => {
        const item = selectedItems.find((i) => i.invoiceItemId === record.invoiceItemId);
        const amt = item ? item.returnQty * parseFloat(record.amount || 0) : 0;
        return (
          <span style={{ color: amt > 0 ? "#d46b08" : "#bbb", fontWeight: amt > 0 ? 600 : 400 }}>
            ₹{amt.toFixed(2)}
          </span>
        );
      },
    },
  ];

  const handleReturnQtyChange = (record, qty) => {
    setSelectedItems((prev) => {
      const filtered = prev.filter((i) => i.invoiceItemId !== record.invoiceItemId);
      if (qty > 0) {
        return [
          ...filtered,
          {
            invoiceItemId: record.invoiceItemId,
            productId: record.productId,
            productName: record.productName,
            returnQty: qty,
            unitPrice: parseFloat(record.amount || 0),
            returnAmount: qty * parseFloat(record.amount || 0),
          },
        ];
      }
      return filtered;
    });
  };

  const computedReturnTotal = useMemo(
    () => selectedItems.reduce((sum, i) => sum + i.returnAmount, 0),
    [selectedItems]
  );

  // Sync return amount with computed total from items (can be overridden for damage)
  useEffect(() => {
    if (returnType === "Return") {
      setReturnAmount(computedReturnTotal);
      form.setFieldsValue({ returnAmount: computedReturnTotal });
    }
  }, [computedReturnTotal, returnType]);

  // ── Step navigation ──────────────────────────────────────────────
  const handleNext = async () => {
    try {
      if (currentStep === 0) {
        await form.validateFields(["returnType", "reason"]);
        if (returnType === "Return" && selectedItems.length === 0) {
          showErrorToast("Please select at least one item to return.");
          return;
        }
        if (returnType === "Damage") {
          await form.validateFields(["damageAmount"]);
          setReturnAmount(parseFloat(form.getFieldValue("damageAmount") || 0));
        }
        setCurrentStep(1);
      }
    } catch {
      // validation will show inline
    }
  };

  const handleBack = () => setCurrentStep(0);

  // ── Submit ───────────────────────────────────────────────────────
  const handleSubmit = async () => {
    try {
      await form.validateFields();
    } catch {
      return;
    }

    if (returnAmount <= 0) {
      showErrorToast("Return/damage amount must be greater than 0.");
      return;
    }

    setLoading(true);
    try {
      const userId = Number(localStorage.getItem("employeeId")) || 0;

      // 1️⃣  Create the CustomerCredit record
      const creditPayload = {
        industryId: Number(industryId),
        contactId: Number(invoice.contactId),
        invoiceId: Number(invoice.invoiceId),
        amount: returnAmount,
        creditType: creditType, // "StoreCredit" | "Cash"
        returnType: returnType, // "Return" | "Damage"
        reason: reason || form.getFieldValue("reason") || "",
        status: creditType === "Cash" ? "Settled" : "Pending",
        createdBy: userId,
      };

      const res = await instance.post("/CustomerCredit", creditPayload);
      const newCreditId = res.data?.creditId;

      // 2️⃣  If Cash settlement chosen, immediately settle it
      if (creditType === "Cash" && newCreditId) {
        await instance.put(`/CustomerCredit/settle/${newCreditId}`);
      }

      showSuccessToast(
        creditType === "Cash"
          ? `₹${returnAmount.toFixed(2)} cash refund recorded & settled.`
          : `₹${returnAmount.toFixed(2)} store credit added for ${invoice.contactName || "customer"}.`
      );

      onSuccess?.();
      onCancel?.();
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.response?.data || err?.message || "Failed to process return";
      showErrorToast(typeof msg === "string" ? msg : JSON.stringify(msg));
    } finally {
      setLoading(false);
    }
  };

  // ── Step content ─────────────────────────────────────────────────
  const renderStep0 = () => (
    <div>
      {/* Return type toggle */}
      <Form.Item
        name="returnType"
        label="Type"
        initialValue="Return"
        rules={[{ required: true }]}
      >
        <Radio.Group
          onChange={(e) => {
            setReturnType(e.target.value);
            setSelectedItems([]);
            form.setFieldsValue({ damageAmount: undefined });
          }}
          style={{ display: "flex", gap: 12 }}
        >
          <Radio.Button
            value="Return"
            style={{
              flex: 1,
              textAlign: "center",
              borderRadius: 8,
              height: 44,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              fontWeight: 600,
            }}
          >
            <RollbackOutlined /> Product Return
          </Radio.Button>
          <Radio.Button
            value="Damage"
            style={{
              flex: 1,
              textAlign: "center",
              borderRadius: 8,
              height: 44,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              fontWeight: 600,
            }}
          >
            <ExclamationCircleOutlined /> Damage Claim
          </Radio.Button>
        </Radio.Group>
      </Form.Item>

      {/* Return: item picker */}
      {returnType === "Return" && (
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "#555",
              marginBottom: 8,
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span>Select items to return</span>
            {computedReturnTotal > 0 && (
              <Tag color="orange" style={{ fontWeight: 700, fontSize: 13 }}>
                Return Total: ₹{computedReturnTotal.toFixed(2)}
              </Tag>
            )}
          </div>
          <Table
            dataSource={invoiceItems.map((item) => ({
              ...item,
              key: item.invoiceItemId || item.productId,
            }))}
            columns={itemColumns}
            pagination={false}
            size="small"
            bordered
            scroll={{ x: "max-content" }}
            locale={{ emptyText: "No items on this invoice" }}
          />
        </div>
      )}

      {/* Damage: manual amount */}
      {returnType === "Damage" && (
        <Form.Item
          name="damageAmount"
          label="Damage Amount (₹)"
          rules={[
            { required: true, message: "Enter the damage amount" },
            {
              validator(_, value) {
                if (!value || value <= 0) return Promise.reject(new Error("Must be > 0"));
                if (value > parseFloat(invoice?.total || 0))
                  return Promise.reject(new Error(`Cannot exceed invoice total ₹${parseFloat(invoice?.total || 0).toFixed(2)}`));
                return Promise.resolve();
              },
            },
          ]}
        >
          <InputNumber
            prefix="₹"
            min={0.01}
            max={parseFloat(invoice?.total || 99999)}
            step={0.01}
            precision={2}
            style={{ width: "100%" }}
            placeholder="Enter damage claim amount"
            size="large"
          />
        </Form.Item>
      )}

      {/* Reason */}
      <Form.Item
        name="reason"
        label="Reason"
        rules={[{ required: true, message: "Please provide a reason" }]}
      >
        <TextArea
          rows={3}
          placeholder={
            returnType === "Return"
              ? "e.g. Wrong item delivered, customer changed mind…"
              : "e.g. Item arrived broken, packaging damaged in transit…"
          }
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          showCount
        />
      </Form.Item>
    </div>
  );

  const renderStep1 = () => (
    <div>
      {/* Summary banner */}
      <div
        style={{
          background: "linear-gradient(135deg, #fff7e6 0%, #fff3cd 100%)",
          border: "1.5px solid #ffc069",
          borderRadius: 10,
          padding: "14px 18px",
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 12, color: "#888", marginBottom: 2 }}>
            {returnType} · Invoice #{invoice?.invoiceNumber}
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#d46b08" }}>
            ₹{returnAmount.toFixed(2)}
          </div>
          {reason && (
            <div style={{ fontSize: 12, color: "#777", marginTop: 3, maxWidth: 280 }}>
              "{reason}"
            </div>
          )}
        </div>
        <div
          style={{
            background: "#fa8c16",
            borderRadius: "50%",
            width: 48,
            height: 48,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {returnType === "Return" ? (
            <RollbackOutlined style={{ color: "#fff", fontSize: 22 }} />
          ) : (
            <ExclamationCircleOutlined style={{ color: "#fff", fontSize: 22 }} />
          )}
        </div>
      </div>

      {/* Existing credits notice */}
      {creditsLoading ? (
        <Spin size="small" />
      ) : totalPendingCredit > 0 ? (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16, borderRadius: 8 }}
          message={
            <span>
              This customer has{" "}
              <strong>₹{totalPendingCredit.toFixed(2)}</strong> in existing store
              credit ({existingCredits.length} pending{" "}
              {existingCredits.length === 1 ? "entry" : "entries"}).
            </span>
          }
        />
      ) : null}

      {/* Settlement mode */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#333", marginBottom: 10 }}>
          How would you like to settle this?
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {/* Store Credit card */}
          <div
            onClick={() => setCreditType("StoreCredit")}
            style={{
              flex: 1,
              padding: "16px 14px",
              borderRadius: 10,
              border: `2px solid ${creditType === "StoreCredit" ? "#1677ff" : "#e0e0e0"}`,
              background: creditType === "StoreCredit" ? "#f0f7ff" : "#fafafa",
              cursor: "pointer",
              transition: "all 0.2s",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                background: creditType === "StoreCredit" ? "#1677ff" : "#d9d9d9",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background 0.2s",
              }}
            >
              <GiftOutlined style={{ color: "#fff", fontSize: 20 }} />
            </div>
            <div style={{ fontWeight: 700, fontSize: 14, color: creditType === "StoreCredit" ? "#1677ff" : "#333" }}>
              Store Credit
            </div>
            <div style={{ fontSize: 11, color: "#888", textAlign: "center", lineHeight: 1.4 }}>
              Add to customer's credit wallet. Can be used on future invoices.
            </div>
            {creditType === "StoreCredit" && (
              <Tag color="blue" style={{ marginTop: 4 }}>
                <CheckCircleOutlined /> Selected
              </Tag>
            )}
          </div>

          {/* Cash Refund card */}
          <div
            onClick={() => setCreditType("Cash")}
            style={{
              flex: 1,
              padding: "16px 14px",
              borderRadius: 10,
              border: `2px solid ${creditType === "Cash" ? "#52c41a" : "#e0e0e0"}`,
              background: creditType === "Cash" ? "#f6ffed" : "#fafafa",
              cursor: "pointer",
              transition: "all 0.2s",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                background: creditType === "Cash" ? "#52c41a" : "#d9d9d9",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background 0.2s",
              }}
            >
              <WalletOutlined style={{ color: "#fff", fontSize: 20 }} />
            </div>
            <div style={{ fontWeight: 700, fontSize: 14, color: creditType === "Cash" ? "#52c41a" : "#333" }}>
              Cash Refund
            </div>
            <div style={{ fontSize: 11, color: "#888", textAlign: "center", lineHeight: 1.4 }}>
              Record a cash payout to the customer. Marked as settled immediately.
            </div>
            {creditType === "Cash" && (
              <Tag color="success" style={{ marginTop: 4 }}>
                <CheckCircleOutlined /> Selected
              </Tag>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation summary */}
      <Descriptions
        column={1}
        bordered
        size="small"
        style={{ marginTop: 12 }}
      >
        <Descriptions.Item label="Customer">{invoice?.contactName || "—"}</Descriptions.Item>
        <Descriptions.Item label="Invoice #">{invoice?.invoiceNumber || "—"}</Descriptions.Item>
        <Descriptions.Item label="Return Type">
          <Tag color={returnType === "Damage" ? "red" : "orange"}>{returnType}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Settlement">
          <Tag color={creditType === "Cash" ? "green" : "blue"}>
            {creditType === "Cash" ? "Cash Refund (Settled)" : "Store Credit (Pending)"}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Amount">
          <strong style={{ fontSize: 15, color: "#d46b08" }}>₹{returnAmount.toFixed(2)}</strong>
        </Descriptions.Item>
        {returnType === "Return" && selectedItems.length > 0 && (
          <Descriptions.Item label="Items Returned">
            {selectedItems.map((i) => (
              <div key={i.invoiceItemId} style={{ fontSize: 12 }}>
                {i.productName} × {i.returnQty} = ₹{i.returnAmount.toFixed(2)}
              </div>
            ))}
          </Descriptions.Item>
        )}
      </Descriptions>
    </div>
  );

  // ── Modal footer buttons ─────────────────────────────────────────
  const footerButtons = () => {
    if (currentStep === 0) {
      return [
        { label: "Cancel", onClick: onCancel, type: "default" },
        {
          label: "Next: Settlement →",
          onClick: handleNext,
          type: "primary",
          style: { background: "#1a1464", borderColor: "#1a1464" },
        },
      ];
    }
    return [
      { label: "← Back", onClick: handleBack, type: "default" },
      {
        label:
          creditType === "Cash"
            ? `Confirm Cash Refund ₹${returnAmount.toFixed(2)}`
            : `Add Store Credit ₹${returnAmount.toFixed(2)}`,
        onClick: handleSubmit,
        type: "primary",
        loading,
        style: {
          background: creditType === "Cash" ? "#52c41a" : "#1a1464",
          borderColor: creditType === "Cash" ? "#52c41a" : "#1a1464",
        },
      },
    ];
  };

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: "linear-gradient(135deg, #1a1464, #4a3fd4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <RollbackOutlined style={{ color: "#fff", fontSize: 16 }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.2 }}>
              Invoice Return / Damage
            </div>
            <div style={{ fontSize: 12, color: "#888", fontWeight: 400 }}>
              {invoice?.invoiceNumber ? `#${invoice.invoiceNumber}` : ""}
              {invoice?.contactName ? ` · ${invoice.contactName}` : ""}
            </div>
          </div>
        </div>
      }
      footer={
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          {footerButtons().map((btn, i) => (
            <button
              key={i}
              onClick={btn.onClick}
              disabled={btn.loading}
              style={{
                padding: "7px 20px",
                borderRadius: 7,
                border: `1.5px solid ${btn.type === "primary" ? "transparent" : "#d9d9d9"}`,
                background: btn.type === "primary" ? (btn.style?.background || "#1677ff") : "#fff",
                color: btn.type === "primary" ? "#fff" : "#333",
                fontWeight: 600,
                fontSize: 13,
                cursor: btn.loading ? "not-allowed" : "pointer",
                opacity: btn.loading ? 0.7 : 1,
                transition: "all 0.2s",
                ...(btn.style || {}),
                ...(btn.type === "primary" ? { color: "#fff" } : {}),
              }}
            >
              {btn.loading ? <Spin size="small" style={{ marginRight: 6 }} /> : null}
              {btn.label}
            </button>
          ))}
        </div>
      }
      width={680}
      destroyOnClose
      style={{ top: 40 }}
    >
      <div style={{ padding: "4px 0" }}>
        {/* Progress steps */}
        <Steps
          current={currentStep}
          size="small"
          style={{ marginBottom: 24 }}
          items={[
            {
              title: "Return Details",
              icon: <RollbackOutlined />,
            },
            {
              title: "Settlement",
              icon: <DollarOutlined />,
            },
          ]}
        />

        <Form form={form} layout="vertical" size="middle">
          {currentStep === 0 ? renderStep0() : renderStep1()}
        </Form>
      </div>
    </Modal>
  );
};

export default InvoiceDamageReturnModal;