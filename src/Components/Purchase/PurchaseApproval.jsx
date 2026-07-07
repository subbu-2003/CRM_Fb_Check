import React, { useEffect, useState } from "react";
import {
  Table,
  Input,
  Button,
  Tag,
  Card,
  Row,
  Col,
  Typography,
  DatePicker,
  Tabs,
  Tooltip,
} from "antd";
import {
  SearchOutlined,
  PrinterOutlined,
  EyeOutlined,
  CheckOutlined,
  CloseOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import { showWarningToast, showSuccessToast } from "../../utils/toastutils";

const { Title } = Typography;

/* ── Status config ─────────────────────────────────────────────── */
const STATUS_CONFIG = {
  Pending:  { color: "#D97706", bg: "#FFFBEB", label: "Pending" },
  Approved: { color: "#16A34A", bg: "#F0FDF4", label: "Approved" },
  Rejected: { color: "#DC2626", bg: "#FEF2F2", label: "Rejected" },
};

/* ── Normalize status from API ── */
const normalizeStatus = (raw) => {
  if (!raw) return "Pending";
  const s = raw.toString().trim().toLowerCase();
  if (s === "approved" || s === "approval") return "Approved";
  if (s === "rejected" || s === "reject")   return "Rejected";
  return "Pending";
};

/* ── Helpers ── */
const rowKey = (r) => r.purchaseId ?? r.purchaseRaiseId ?? r.poId ?? r.id;

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d    = new Date(dateStr);
  const dd   = String(d.getDate()).padStart(2, "0");
  const mm   = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

/* ═══════════════════════════════════════════════════════════════ */
const PurchaseApproval = () => {
  const IndustryId = localStorage.getItem("industryId") || 1;

  const [poList,        setPoList]        = useState([]);
  const [loading,       setLoading]       = useState(false);
  const [searchText,    setSearchText]    = useState("");
  const [selectedDate,  setSelectedDate]  = useState(null);
  const [activeTab,     setActiveTab]     = useState("Pending");
  const [actionLoading, setActionLoading] = useState({});
  const [printLoading,  setPrintLoading]  = useState({});

  /* ── Fetch ── */
  const fetchPoList = async () => {
    try {
      setLoading(true);
      const res  = await instance.get(`/Purchase/by-industry/${IndustryId}`);
      const raw  = Array.isArray(res.data) ? res.data : res.data?.data || [];
      const data = raw.map((po) => ({
        ...po,
        status: normalizeStatus(po.status),
      }));
      setPoList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPoList(); }, []);

  /* ── Status update ── */
  const updateStatus = async (record, newStatus) => {
    const id = rowKey(record);
    setActionLoading((prev) => ({ ...prev, [id]: newStatus }));
    try {
      await instance.put(`/Purchase/temp-status/${id}`, `${newStatus}`);
      setPoList((prev) =>
        prev.map((po) =>
          rowKey(po) === id ? { ...po, status: newStatus } : po
        )
      );
      showSuccessToast(`Status updated to ${newStatus}`);
    } catch (err) {
      showWarningToast("Failed to update status.");
      console.error(err);
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: null }));
    }
  };

  /* ── Tab counts ── */
  const countByTab = (tabKey) =>
    poList.filter((po) => po.status === tabKey).length;

  /* ── Filter ── */
  const filteredData = poList.filter((po) => {
    if (po.status !== activeTab) return false;

    if (selectedDate) {
      const poDate  = new Date(po.createdAt);
      const selDate = selectedDate.toDate();
      if (
        poDate.getDate()     !== selDate.getDate()    ||
        poDate.getMonth()    !== selDate.getMonth()   ||
        poDate.getFullYear() !== selDate.getFullYear()
      ) return false;
    }

    if (searchText) {
      const q        = searchText.toLowerCase();
      const supplier = (po.contactName || "").toLowerCase();
      const poNumber = (po.poNumber || po.purchaseRaiseId || "").toString().toLowerCase();
      const invoice  = (po.invoiceNo  || po.invoiceNumber  || "").toString().toLowerCase();
      const products = (po.details || [])
        .map((d) => (d.productName || "").toLowerCase())
        .join(" ");
      return (
        supplier.includes(q) ||
        poNumber.includes(q) ||
        invoice.includes(q)  ||
        products.includes(q)
      );
    }

    return true;
  });

  /* ── Columns ── */
  const columns = [
    {
      title:  "PO Number",
      key:    "poNumber",
      render: (_, r) =>
        r.poNumber || `PR${String(rowKey(r)).padStart(3, "0")}`,
    },
    {
      title:  "Invoice No",
      key:    "invoiceNo",
      render: (_, r) =>
        r.invoiceNo || r.invoiceNumber || <span style={{ color: "#bbb" }}>—</span>,
    },
    {
      title:     "Supplier",
      dataIndex: "contactName",
      key:       "contactName",
      render:    (v) => v || <span style={{ color: "#bbb" }}>—</span>,
    },
    {
      title:  "Date",
      key:    "date",
      render: (_, r) => formatDate(r.createdAt),
    },
    {
      title:  "Status",
      key:    "status",
      render: (_, r) => {
        const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.Pending;
        return (
          <Tag
            style={{
              background:   cfg.bg,
              color:        cfg.color,
              border:       "none",
              borderRadius: 20,
              fontWeight:   600,
              fontSize:     12,
              padding:      "2px 14px",
            }}
          >
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title:  "Action",
      key:    "action",
      width:  200,
      render: (_, record) => {
        const id         = rowKey(record);
        const loadingFor = actionLoading[id];
        const isPending  = record.status === "Pending";

        return (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {isPending && (
              <Button
                size="small"
                loading={loadingFor === "Approved"}
                disabled={!!loadingFor}
                onClick={() => updateStatus(record, "Approved")}
                style={{
                  backgroundColor: "#16A34A",
                  borderColor:     "#16A34A",
                  color:           "#fff",
                  fontWeight:      600,
                  borderRadius:    4,
                  fontSize:        12,
                  height:          28,
                }}
              >
                {loadingFor !== "Approved" && <CheckOutlined />} Approve
              </Button>
            )}

            {isPending && (
              <Button
                size="small"
                loading={loadingFor === "Rejected"}
                disabled={!!loadingFor}
                onClick={() => updateStatus(record, "Rejected")}
                style={{
                  backgroundColor: "#fff",
                  borderColor:     "#DC2626",
                  color:           "#DC2626",
                  fontWeight:      600,
                  borderRadius:    4,
                  fontSize:        12,
                  height:          28,
                }}
              >
                {loadingFor !== "Rejected" && <CloseOutlined />} Reject
              </Button>
            )}

            <Tooltip title="View Details">
              <Button
                size="small"
                icon={<EyeOutlined style={{ color: "#2563EB" }} />}
                style={{
                  border:         "1px solid #2563EB",
                  borderRadius:   4,
                  height:         28,
                  width:          28,
                  padding:        0,
                  display:        "flex",
                  alignItems:     "center",
                  justifyContent: "center",
                }}
                onClick={() => console.log("View record:", record)}
              />
            </Tooltip>

            <Tooltip title="Print">
              <Button
                size="small"
                loading={!!printLoading[id]}
                icon={<PrinterOutlined style={{ color: "#555" }} />}
                style={{
                  border:         "1px solid #d9d9d9",
                  borderRadius:   4,
                  height:         28,
                  width:          28,
                  padding:        0,
                  display:        "flex",
                  alignItems:     "center",
                  justifyContent: "center",
                }}
                onClick={async () => {
                  setPrintLoading((p) => ({ ...p, [id]: true }));
                  try {
                    console.log("Print:", record);
                  } finally {
                    setPrintLoading((p) => ({ ...p, [id]: false }));
                  }
                }}
              />
            </Tooltip>
          </div>
        );
      },
    },
  ];

  /* ── Tab items ── */
  const tabItems = ["Pending", "Approved", "Rejected"].map((t) => ({
    key:   t,
    label: (
      <span>
        {t}
        {countByTab(t) > 0 && (
          <Tag
            style={{
              marginLeft:   6,
              borderRadius: 10,
              fontSize:     10,
              padding:      "0 6px",
              lineHeight:   "16px",
              height:       16,
              background:   activeTab === t ? "#0d4f4f" : "#f0f0f0",
              color:        activeTab === t ? "#fff"    : "#555",
              border:       "none",
            }}
          >
            {countByTab(t)}
          </Tag>
        )}
      </span>
    ),
  }));

  /* ── Render ── */
  return (
    <div style={{ padding: 24, background: "#f9fafb", minHeight: "100vh" }}>
      <Card
        bodyStyle={{ padding: 24 }}
        style={{ borderRadius: 12, boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}
      >
        {/* Header */}
        <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
          <Col>
            <Title level={3} style={{ margin: 0, fontWeight: 800, color: "#0b1d3a" }}>
              Purchase Approval
            </Title>
          </Col>
          <Col>
            <Row gutter={10} align="middle">
              <Col>
                <Input
                  placeholder="Search"
                  prefix={<SearchOutlined style={{ color: "#bbb" }} />}
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 200, borderRadius: 8 }}
                  allowClear
                />
              </Col>
              <Col>
                <DatePicker
                  placeholder="Select date"
                  style={{ borderRadius: 8 }}
                  value={selectedDate}
                  onChange={(date) => setSelectedDate(date)}
                />
              </Col>
            </Row>
          </Col>
        </Row>

        {/* Tabs */}
        <Tabs
          activeKey={activeTab}
          items={tabItems}
          onChange={setActiveTab}
          style={{ marginBottom: 0 }}
        />

        {/* Table — columns prop is explicitly passed here */}
        <Table
          bordered
          columns={columns}
          dataSource={filteredData}
          rowKey={rowKey}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          locale={{ emptyText: `No ${activeTab} POs found` }}
          style={{ marginTop: 8 }}
          className="purchase-approval-table" 
        />
      </Card>
    </div>
  );
};

export default PurchaseApproval;