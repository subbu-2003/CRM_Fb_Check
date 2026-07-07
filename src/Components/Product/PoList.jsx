import React, { useEffect, useState } from "react";
import {
  Table, Input, Button, Tag, Card, Row, Col, Typography, Checkbox,Select,
} from "antd";
import { SearchOutlined, PrinterOutlined, DownOutlined
 } from "@ant-design/icons";
import instance from "../../Axios";
import { showWarningToast } from "../../utils/toastutils";
import { PrintPoRaise } from "../../utils/Printporaise";
import RefreshButton from "../button/RefreshButton";

const { Text } = Typography;

const PoList = () => {
  const [poList, setPoList]           = useState([]);
  const [loading, setLoading]         = useState(false);
  const [searchText, setSearchText]   = useState("");
  const [selectedKeys, setSelectedKeys] = useState([]);   // checked row keys
  const [printLoading, setPrintLoading] = useState(false);
  const [poListPagination, setPoListPagination] = useState({ current: 1, pageSize: 10 });

 const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";
const [statusLoading, setStatusLoading] = useState({});

  const IndustryId = localStorage.getItem("industryId") || 1;

  /* ================= FETCH ================= */
  const fetchPoList = async () => {
    try {
      setLoading(true);
      const res  = await instance.get(`/Purchase/purchaseraise-getbyindustry/${IndustryId}`);
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setPoList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPoList(); }, []);

  /* ================= SEARCH ================= */
  const filteredData = poList.filter((po) => {
    if (!searchText) return true;
    const q = searchText.toLowerCase();
    const contactName  = (po.contactName  || "").toLowerCase();
    const status       = (po.status       || "").toLowerCase();
    const productNames = (po.details || [])
      .map((d) => (d.productName || "").toLowerCase())
      .join(" ");
    return contactName.includes(q) || status.includes(q) || productNames.includes(q);
  });

  const handleStatusChange = async (purchaseRaiseId, newStatus) => {
  setStatusLoading((prev) => ({ ...prev, [purchaseRaiseId]: true }));
  try {
    await instance.get(
      `/Purchase/purchaseraise-status-update?PurchaseRaiseId=${purchaseRaiseId}&Status=${newStatus}`
    );
    setPoList((prev) =>
      prev.map((po) =>
        rowKey(po) === purchaseRaiseId ? { ...po, status: newStatus } : po
      )
    );
  } catch (err) {
    showWarningToast("Failed to update status.");
    console.error(err);
  } finally {
    setStatusLoading((prev) => ({ ...prev, [purchaseRaiseId]: false }));
  }
};

  /* ================= SELECTION HELPERS ================= */
  const rowKey = (record) => record.purchaseRaiseId ?? record.poId ?? record.id;

  const allVisibleKeys  = filteredData.map(rowKey);
  const allChecked      = allVisibleKeys.length > 0 && allVisibleKeys.every((k) => selectedKeys.includes(k));
  const someChecked     = allVisibleKeys.some((k) => selectedKeys.includes(k)) && !allChecked;

  const toggleAll = () => {
    if (allChecked) {
      setSelectedKeys((prev) => prev.filter((k) => !allVisibleKeys.includes(k)));
    } else {
      setSelectedKeys((prev) => [...new Set([...prev, ...allVisibleKeys])]);
    }
  };

  const toggleRow = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  /* ================= PRINT ================= */
  const handlePrint = async () => {
    if (selectedKeys.length === 0) {
      showWarningToast("Please select at least one PO to print.");
      return;
    }
    setPrintLoading(true);
    try {
      const selected = poList.filter((po) => selectedKeys.includes(rowKey(po)));
      await PrintPoRaise(selected);
    } finally {
      setPrintLoading(false);
    }
  };

  /* ================= COLUMNS ================= */
  const columns = [
    // ── Checkbox column ──────────────────────────────────────────
    {
      title: (
        <Checkbox
          checked={allChecked}
          indeterminate={someChecked}
          onChange={toggleAll}
           style={{ transform: "scale(0.8)", transformOrigin: "center" }}
        />
      ),
      key:   "checkbox",
      width: 50,
      align: "center",
      render: (_, record) => (
        <Checkbox
          checked={selectedKeys.includes(rowKey(record))}
          onChange={() => toggleRow(rowKey(record))}
           style={{ transform: "scale(0.8)", transformOrigin: "center" }}
        />
      ),
    },

    // ── S.No ─────────────────────────────────────────────────────
    {
      title:  "S.No",
      key:    "sno",
      width:  70,
      align:  "center",
      render: (_, __, index) => index + 1,
    },

    // ── Product Names ─────────────────────────────────────────────
    {
      title:  "Product Name",
      key:    "productName",
      render: (_, record) => {
        const names = (record.details || []).map((d) => d.productName).filter(Boolean);
        if (!names.length) return <span style={{ color: "#bbb" }}>—</span>;
        return (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {names.map((name, i) => (
              <Tag key={i} style={{ margin: 0 }}>{name}</Tag>
            ))}
          </div>
        );
      },
    },

    // ── Supplier ─────────────────────────────────────────────────
    {
      title:     "Supplier",
      dataIndex: "contactName",
      key:       "contactName",
      render:    (v) => v || <span style={{ color: "#bbb" }}>—</span>,
    },

    // ── Total Items ───────────────────────────────────────────────
    {
      title:  "Total Items",
      key:    "totalItems",
      width:  110,
      align:  "center",
      render: (_, record) => record.details?.length || 0,
    },

    // ── Total Qty ─────────────────────────────────────────────────
    {
      title:  "Total Qty",
      key:    "totalQty",
      width:  110,
      align:  "center",
      render: (_, record) =>
        (record.details || []).reduce((s, d) => s + Number(d.quantity || 0), 0),
    },

    // ── Created Date ──────────────────────────────────────────────
    {
      title:     "Created Date",
      dataIndex: "createdAt",
      key:       "createdAt",
      width:     160,
      render:    (date) => (date ? new Date(date).toLocaleString() : "—"),
    },

    // ── Status ────────────────────────────────────────────────────
   {
  title: "Status",
  dataIndex: "status",
  key: "status",
  width: 160,
  align: "center",
  render: (status, record) => {
    const id = rowKey(record);
    const isUpdating = !!statusLoading[id];

    const STATUS_PALETTE = {
      pending:  { bg: "#FFFBEB", color: "#D97706" },
      approval: { bg: "#F0FDF4", color: "#16A34A" },
      rejected: { bg: "#FEF2F2", color: "#DC2626" },
    };

    const getStatusTheme = (label = "") => {
      if (!label) return { bg: "#F5F5F5", color: "#595959" };
      const lower = label.toLowerCase();
      return STATUS_PALETTE[lower] || { bg: "#F5F5F5", color: "#595959" };
    };

    const theme = getStatusTheme(status);
    const cls = `status-select-${id}`;

    // Read only for non-admin
    if (!isAdmin) {
      return (
        <>
          <style>{`
            .${cls}-tag {
              background-color: ${theme.bg};
              color: ${theme.color};
              border: none;
              border-radius: 20px;
              font-weight: 600;
              font-size: 12px;
              padding: 2px 12px;
              display: inline-block;
            }
          `}</style>
          <span className={`${cls}-tag`}>{status || "—"}</span>
        </>
      );
    }

    return (
      <>
        <style>{`
          .${cls} .ant-select-selector {
            border: none !important;
            box-shadow: none !important;
            background-color: transparent !important;
            padding: 0 8px !important;
          }

          .${cls}:hover .ant-select-selector,
          .${cls}.ant-select-focused .ant-select-selector {
            border: none !important;
            box-shadow: none !important;
          }

          .${cls} .ant-select-selection-item {
            color: ${theme.color} !important;
            font-weight: 600 !important;
            font-size: 12px !important;
            line-height: 24px !important;
          }
        `}</style>

        <Select
          className={cls}
          value={status || "Pending"}
          loading={isUpdating}
          disabled={isUpdating}
          bordered={false}
          options={[
            { value: "Pending", label: "Pending" },
            { value: "Approval", label: "Approval" },
            { value: "Rejected", label: "Rejected" },
          ]}
          onChange={(val) => handleStatusChange(id, val)}
          onClick={(e) => e.stopPropagation()}
          suffixIcon={
            isUpdating ? undefined : (
              <DownOutlined style={{ fontSize: 10, color: theme.color }} />
            )
          }
          style={{
            minWidth: 110,
            backgroundColor: theme.bg,
            borderRadius: 20,
            fontWeight: 600,
            fontSize: 12,
            height: 26,
          }}
        />
      </>
    );
  },
}
  ];

  /* ================= RENDER ================= */
  return (
    <div style={{ padding: 16 }}>
      <Card bodyStyle={{ padding: 20 }}>

        {/* ── Toolbar ── */}
        <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
          <Col>
            <Text style={{ fontSize: 20, fontWeight: 700, color: "#0b1d3a" }}>
              PO Raise List
            </Text>
            {/* {selectedKeys.length > 0 && (
              <Text
                type="secondary"
                style={{ marginLeft: 12, fontSize: 13 }}
              >
                {selectedKeys.length} selected
              </Text>
            )} */}
          </Col>

          <Col>
            <Row gutter={10} align="middle">
              <Col>
                <Input
                  placeholder="Search supplier / product / status"
                  prefix={<SearchOutlined style={{ color: "#bbb" }} />}
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 280 }}
                  allowClear
                />
              </Col>
              <Col>
                <RefreshButton onRefresh={fetchPoList} />
              </Col>
              <Col>
                <Button
                  type="primary"
                  icon={<PrinterOutlined />}
                  loading={printLoading}
                  onClick={handlePrint}
                  style={{ backgroundColor: "#0b1d3a", borderColor: "#0b1d3a" }}
                >
                  Print{selectedKeys.length > 0 ? ` (${selectedKeys.length})` : ""}
                </Button>
              </Col>
            </Row>
          </Col>
        </Row>

        {/* ── Table ── */}
        <Table
          bordered
          dataSource={filteredData}
          columns={columns}
          rowKey={rowKey}
          loading={loading}
          pagination={{
            current: poListPagination.current,
            pageSize: poListPagination.pageSize,
            total: filteredData.length,
            showSizeChanger: true,
            pageSizeOptions: ["10", "20", "50", "100"],
            onChange: (page, pageSize) => setPoListPagination({ current: page, pageSize }),
            onShowSizeChange: (current, pageSize) => setPoListPagination({ current: 1, pageSize }),
          }}
          className="custom-table"
          locale={{ emptyText: "No PO Raises found" }}
          rowClassName={(record) =>
            selectedKeys.includes(rowKey(record)) ? "selected-row" : ""
          }
        />

      </Card>

      {/* Highlight selected rows */}
      <style>{`
        .selected-row td { background: #eff6ff !important; }
      `}</style>
    </div>
  );
};

export default PoList;