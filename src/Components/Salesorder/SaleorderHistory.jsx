import React, { useEffect, useState } from "react";
import {
  Space,
  Popconfirm,
  Modal,
  Table,
  Descriptions,
  Divider,
  Tag,
  Row,
  Col, Dropdown,
  Button as AntdButton,
  Input,
  Radio,
  DatePicker,
  Select,
  Form,
  InputNumber,
  Spin,
} from "antd";
import {
  EditOutlined,MoreOutlined,
  PrinterOutlined,
  DeleteOutlined,
  SearchOutlined,
  EllipsisOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import instance from "../../Axios";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastutils";
import { printSalesOrderInvoice } from "../../utils/Printsalesorderinvoice";
import dayjs from "dayjs";
import { DateFilter } from "../../utils/SearchInput";
import useUpdateSalesOrderPayment from "./useUpdateSalesOrderPayment";
import Main from "../../layout/Main";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";
import RefreshButton from "../button/RefreshButton";

// ── Maps API fieldName → column key ──────────────────────────────────────────
const SALES_ORDER_FIELD_NAME_TO_COLUMN_KEY = {
  SalesOrderNumber: "salesOrderNumber",
  ContactId:        "customerName",     // ← ContactId maps to customerName column
  SalesOrderDate:   "salesOrderDate",
  Total:            "total",
  PaymentId:        "paymentName",      // ← PaymentId maps to paymentName column
  SubTotal:         "subTotal",
  Discount:         "discount",
  DiscountType:     "discountType",
  GST:              "gst",
  RoundOff:         "roundOff",
  Notes:            "notes",
  IndustryId:       "industryId",
  QuotationId:      "quotationId",
};

const SALES_ORDER_STATIC_MIDDLE_KEYS = [
  "salesOrderNumber",
  "customerName",
  "salesOrderDate",
  "qtyUnit",
  "total",
  "paymentName",
];

const STATIC_COLUMNS = [
  { key: "sno",             label: "S.No",            alwaysVisible: true  },
  { key: "salesOrderNumber",label: "Sales Order No.", alwaysVisible: false  },
  { key: "customerName",    label: "Customer",        alwaysVisible: false },
  { key: "salesOrderDate",  label: "Order Date",      alwaysVisible: false },
  { key: "qtyUnit",         label: "Qty & Unit",      alwaysVisible: false },
  { key: "total",           label: "Total Amount",    alwaysVisible: false },
  { key: "paymentName",     label: "Status",          alwaysVisible: false },
  { key: "actions",         label: "Actions",         alwaysVisible: true  },
];

const FIELD_DISPLAY_NAMES = {
  IndustryId:       "Industry",
  QuotationId:      "Quotation",
  ContactId:        "Customer",
  SalesOrderNumber: "Sales Order No.",
  SalesOrderDate:   "Order Date",
  SubTotal:         "Sub Total",
  Discount:         "Discount",
  DiscountType:     "Discount Type",
  GST:              "GST",
  RoundOff:         "Round Off",
  Total:            "Total Amount",
  PaymentId:        "Status",
  Notes:            "Notes",
};

const formatFieldLabel = (fieldName = "") => {
  if (FIELD_DISPLAY_NAMES[fieldName]) return FIELD_DISPLAY_NAMES[fieldName];
  const columnKey = SALES_ORDER_FIELD_NAME_TO_COLUMN_KEY[fieldName];
  if (columnKey) {
    const staticCol = STATIC_COLUMNS.find((c) => c.key === columnKey);
    if (staticCol) return staticCol.label;
  }
  return fieldName
    .replace(/([A-Z])/g, " $1")
    .replace(/(\d+)/g, " $1")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
};

const SalesOrderHistory = () => {
  const [salesOrderHistory, setSalesOrderHistory] = useState([]);
  const [loading, setLoading]                     = useState(false);
  const [searchText, setSearchText]               = useState("");
  const [selectedDate, setSelectedDate]           = useState(null);
  const [viewSalesOrder, setViewSalesOrder]       = useState(null);
  const [isViewModalOpen, setIsViewModalOpen]     = useState(false);
  const [pagination, setPagination]               = useState({
    current:  1,
    pageSize: 10,
    total:    0,
  });
  const [paymentStatuses, setPaymentStatuses] = useState([]);

  // ── Column visibility states ──────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const navigate   = useNavigate();
  const industryId = Number(localStorage.getItem("industryId")) || 1;

  /* ================= FETCH SALES ORDERS ================= */
  const fetchSalesOrders = async (page = 1, pageSize = 10, search = "") => {
    setLoading(true);
    try {
      const { data } = await instance.get(
        `/salesorder/industry/${industryId}/paged`,
        { params: { PageNumber: page, PageSize: pageSize, Search: search || "" } }
      );
      console.log(data);
      setSalesOrderHistory(data.data || []);
      setPagination({
        current:  data.pageNumber  ?? page,
        pageSize: data.pageSize    ?? pageSize,
        total:    data.totalCount  ?? 0,
      });
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const { updatePaymentStatus } = useUpdateSalesOrderPayment();

  useEffect(() => {
    fetchSalesOrders();
    fetchPaymentStatuses();
    fetchColumnOrder(); // from useColumnOrder hook
  }, []);

  const fetchPaymentStatuses = async () => {
    try {
      const { data } = await instance.get(`/SalesOrderPaymentStatus/industry/${industryId}`);
      setPaymentStatuses(data || []);
    } catch {
      // silent
    }
  };

  const handleResetLayout = async () => {
  await resetLayout({
    industryId,
    moduleName: "salesorder",
    onSuccess: async () => {
      setVisibleColumns(STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}));
      setDynamicVisibleColumns({});
      await fetchColumnOrder();
      showSuccessToast("Layout reset to default");
    },
    onError: () => showErrorToast("Failed to reset layout"),
  });
};

  /* ================= CLIENT-SIDE DATE FILTER ================= */
  const filteredOrders = salesOrderHistory.filter((item) => {
    const q = searchText.toLowerCase();
    const searchMatch = !searchText ||
      item.customerName?.toLowerCase().includes(q) ||
      item.contactName?.toLowerCase().includes(q) ||
      item.salesOrderNumber?.toLowerCase().includes(q);
    const dateMatch = !selectedDate || dayjs(item.salesOrderDate).isSame(selectedDate, "day");
    return searchMatch && dateMatch;
  });

  /* ================= VIEW SALES ORDER ================= */
  const handleView = async (salesOrderId) => {
    try {
      setLoading(true);
      const { data } = await instance.get(`/salesorder/${salesOrderId}`);
      setViewSalesOrder(data);
      setIsViewModalOpen(true);
    } catch {
      showWarningToast("Failed to load sales order.");
    } finally {
      setLoading(false);
    }
  };

  /* ================= EDIT SALES ORDER ================= */
  const handleEdit = (record) => {
    if (!record?.salesOrderId) { showErrorToast("No Sales Order ID found"); return; }
    navigate("/app/sales/sales-orders", {
      state: { mode: "edit", salesOrderId: record.salesOrderId },
    });
  };

  /* ================= PRINT SALES ORDER ================= */
  const handlePrint = async (record) => {
    try {
      const id = record.salesOrderId || record.id;
      setLoading(true);
      const { data }   = await instance.get(`/salesorder/${id}`);
      const salesOrder = Array.isArray(data) ? data[0] : data;

      const itemsArray    = salesOrder.details || salesOrder.items || [];
      const hasGST        = itemsArray.some((item) => Number(item.cgst) > 0 || Number(item.sgst) > 0);
      const savedDiscount = parseFloat(salesOrder.discount || 0);
      const savedRoundOff = parseFloat(salesOrder.roundOff || 0);
      const discType      = salesOrder.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount";

      const subtotal = itemsArray.reduce(
        (acc, item) => acc + Number(item.quantity || 0) * Number(item.amount || 0), 0
      );
      const discountAmount     = discType === "percentage" ? (subtotal * savedDiscount) / 100 : savedDiscount;
      const discountedSubtotal = subtotal - discountAmount;

      const cgstTotal = hasGST
        ? itemsArray.reduce((acc, item) => {
            const base = Number(item.quantity || 0) * Number(item.amount || 0);
            return acc + (base * Number(item.cgst || 0)) / 100;
          }, 0) : 0;
      const sgstTotal = hasGST
        ? itemsArray.reduce((acc, item) => {
            const base = Number(item.quantity || 0) * Number(item.amount || 0);
            return acc + (base * Number(item.sgst || 0)) / 100;
          }, 0) : 0;

      const rawGrandTotal  = discountedSubtotal + cgstTotal + sgstTotal;
      const roundOffAmount = Math.abs(savedRoundOff) > 0 ? Math.round(rawGrandTotal) - rawGrandTotal : 0;

      printSalesOrderInvoice({
        salesOrder,
        applyGST:      hasGST,
        applyDiscount: savedDiscount > 0,
        applyRoundOff: Math.abs(savedRoundOff) > 0,
        discount:      savedDiscount,
        discountType:  discType,
        totals: {
          subtotal,
          cgstTotal,
          sgstTotal,
          totalTax:    cgstTotal + sgstTotal,
          discount:    discountAmount,
          roundOffAmount,
          grandTotal:  rawGrandTotal + roundOffAmount,
        },
      });
    } catch {
      showErrorToast("Failed to print sales order");
    } finally {
      setLoading(false);
    }
  };

  /* ================= DELETE SALES ORDER ================= */
  const handleDelete = async (salesOrderId) => {
    try {
      await instance.delete(`/salesorder/${salesOrderId}`);
      showSuccessToast("Sales order deleted successfully");
      fetchSalesOrders(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Failed to delete sales order");
    }
  };

  /* ================= CONVERT TO INVOICE ================= */
  const handleConvertToInvoice = (record) => {
    const itemsArray = record.items || record.salesOrderItems || [];
    if (!itemsArray.length) { showErrorToast("No items found in this sales order!"); return; }
    showSuccessToast(`Sales Order ${record.salesOrderNumber} converted to Invoice!`);
    navigate("/invoice/form", {
      state: { currentMode: "create", salesOrderData: record },
    });
  };

  /* ================= STATUS COLOR ================= */
  const getStatusColor = (status) => {
    const statusMap = {
      "paid":            "success",
      "not paid":        "error",
      "payment pending": "warning",
      "pending":         "processing",
    };
    return statusMap[status?.toLowerCase()] || "default";
  };

  // Add this helper at the top of the file (same logic as InvoiceHistory)
const getSalesOrderDisplayQty = (item) => {
  const unitName = (item.unitName || "").toLowerCase().trim();
  const perUnit  = parseFloat(item.perUnitQuantity || 0);
  const rawQty   = parseFloat(item.quantity || 0);
  const isPiece  =
    unitName === "piece" || unitName === "pieces" || unitName === "pcs" || perUnit === 0;
  return isPiece ? rawQty : Math.floor(rawQty / perUnit);
};

  /* ================= allColumnsMap for useColumnOrder ================= */
  const allColumnsMap = {
    sno: {
      key:    "sno",
      title:  "S.No",
      width:  60,
      fixed:"left",
      align:  "center",
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    salesOrderNumber: {
      key:       "salesOrderNumber",
      title:     "Sales Order No.",
      dataIndex: "salesOrderNumber",
      width:     170,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="Search Order No"
            value={selectedKeys[0]}
            onChange={(e) => {
              const value = e.target.value;
              setSearchText(value);
              fetchSalesOrders(1, pagination.pageSize, value);
            }}
            onPressEnter={() => confirm()}
            style={{ marginBottom: 8, display: "block" }}
          />
          <Space>
            <AntdButton type="primary" size="small" onClick={() => confirm()}
              style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>
              Search
            </AntdButton>
            <AntdButton size="small" onClick={() => { clearFilters(); confirm(); }}>Reset</AntdButton>
          </Space>
        </div>
      ),
      filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
      onFilter: (value, record) =>
        record.salesOrderNumber?.toString().toLowerCase().includes(value.toLowerCase()),
    },
    customerName: {
      key:       "customerName",
      title:     "Customer",
      dataIndex: "customerName",
      width:     200,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="Search Customer"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            style={{ marginBottom: 8, display: "block" }}
          />
          <Space>
            <AntdButton type="primary" size="small" onClick={() => confirm()}>Search</AntdButton>
            <AntdButton size="small" onClick={() => { clearFilters(); confirm(); }}>Reset</AntdButton>
          </Space>
        </div>
      ),
      filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
      onFilter: (value, record) =>
        record.contactName?.toString().toLowerCase().includes(value.toLowerCase()),
    },
    salesOrderDate: {
      key:       "salesOrderDate",
      title:     "Order Date",
      dataIndex: "salesOrderDate",
      width:     140,
      render:    (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
      filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
        const [filterType, setFilterType] = useState("all");
        const [customDate, setCustomDate] = useState(null);
        useEffect(() => {
          if (filterType === "today")      setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
          else if (filterType === "yesterday") setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
          else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
          else setSelectedKeys([]);
        }, [filterType, customDate]);
        return (
          <div style={{ padding: 12, width: 220 }}>
            <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}
              style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Radio value="all">All</Radio>
              <Radio value="today">Today</Radio>
              <Radio value="yesterday">Yesterday</Radio>
              <Radio value="custom">Custom</Radio>
            </Radio.Group>
            {filterType === "custom" && (
              <DatePicker value={customDate} onChange={setCustomDate}
                format="YYYY-MM-DD" style={{ width: "100%", marginTop: 8 }} />
            )}
            <Divider style={{ margin: "12px 0" }} />
            <Space>
              <AntdButton type="primary" size="small" onClick={() => confirm()}
                style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>
                Apply
              </AntdButton>
              <AntdButton size="small" onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>
                Reset
              </AntdButton>
            </Space>
          </div>
        );
      },
      onFilter: (value, record) =>
        !value || dayjs(record.salesOrderDate).format("YYYY-MM-DD") === value,
    },
    qtyUnit: {
  key:   "qtyUnit",
  title: "Qty & Unit",
  width: 160,
  render: (_, record) => {
    const items = record.details || record.items || [];
    if (items.length > 0) {
      return (
        <Space direction="vertical" size={0}>
          {items.map((item, idx) => (
            <span key={idx} style={{ fontSize: 12 }}>
              {getSalesOrderDisplayQty(item)} {item.unitName || item.unit || ""}
            </span>
          ))}
        </Space>
      );
    }
    if (record.totalQuantity != null) return `${record.totalQuantity} ${record.unitName || ""}`.trim();
    return "-";
  },
},
    total: {
      key:       "total",
      title:     "Total Amount",
      dataIndex: "total",
      width:     150,
      render:    (amount) => `₹${parseFloat(amount || 0).toFixed(2)}`,
    },
    paymentName: {
      key:       "paymentName",
      title:     "Status",
      dataIndex: "paymentName",
      width:     170,
      // render: (_, record) => (
      //   <Select
      //     value={record.paymentId}
      //     style={{ width: "100%" }}
      //     onChange={async (value) => {
      //       const success = await updatePaymentStatus(record.salesOrderId, value);
      //       if (success) fetchSalesOrders(pagination.current, pagination.pageSize, searchText);
      //     }}
      //   >
      //     {paymentStatuses.map((status) => (
      //       <Select.Option key={status.paymentId} value={status.paymentId}>
      //         {status.paymentName}
      //       </Select.Option>
      //     ))}
      //   </Select>
      // ),
    },
  actions: {
  key: "actions", width:10,
 title: (
    <span>
      <EllipsisOutlined style={{ marginRight: 6 }} />    </span>
  ),
  fixed: "right",
  render: (_, record) => {
    const items = [
      {
        key: "print",
        icon: <PrinterOutlined />,
        label: "Print Sales Order",
        onClick: () => handlePrint(record),
      },
      {
        key: "edit",
        icon: <EditOutlined />,
        label: "Edit Sales Order",
        onClick: () => handleEdit(record),
      },
      {
        type: "divider",
      },
      // {
      //   key: "delete",
      //   icon: <DeleteOutlined />,
      //   danger: true,
      //   label: (
      //     <Popconfirm
      //       title="Are you sure you want to delete this sales order?"
      //       onConfirm={() => handleDelete(record.salesOrderId)}
      //       okText="Yes"
      //       cancelText="No"
      //     >
      //       <span style={{ color: "red" }}>Delete</span>
      //     </Popconfirm>
      //   ),
      // },
    ];

    return (
      <Dropdown menu={{ items }} trigger={["click"]}>
        <AntdButton type="text" icon={<MoreOutlined />} />
      </Dropdown>
    );
  },
}
  };

  // ── No dynamic fields for sales orders, empty map ────────────────────────
  const dynamicColumnsMap = {};

  /* ================= useColumnOrder hook ================= */
  const {
    fetchColumnOrder,
    moveColumn,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
    updateVisibility,
  } = useColumnOrder({
    industryId,
    moduleName:           "salesorder",
    fieldNameToColumnKey: SALES_ORDER_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys:     SALES_ORDER_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields:        [],
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint:   "/SalesorderFieldLayout/visibility",
     moveEndpoint: "/SalesOrderFieldLayout/move",
     labelFormatter: formatFieldLabel,

  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns        = buildOrderedColumns();

  /* ================= RENDER ================= */
  return (
    <>
      {/* ── Column settings gear ── */}
      {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>
        
      </div> */}

      <Main
        title="Sales Order History"
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => {
          setSearchText(value);
          fetchSalesOrders(1, pagination.pageSize, value);
        }}
        extraActions={
          <>
          <DateFilter
            value={selectedDate}
            allowClear
            onChange={(date) => {
              setSelectedDate(date);
              setPagination((p) => ({ ...p, current: 1 }));
            }}
            style={{ width: 150 }}
            format="DD-MM-YYYY"
          />
          
          <ColumnSettingsPopover
          draggableItems={draggableItems}
          staticColumns={STATIC_COLUMNS}
          visibleColumns={visibleColumns}
          onVisibilityApiCall={updateVisibility}
          labelFormatter={formatFieldLabel}
          dynamicVisibleColumns={dynamicVisibleColumns}
          onVisibilityChange={(key, checked, isDynamic) => {
            if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
            else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
          }}
          dragItem={dragItem}
          dragOver={dragOver}
          onMoveColumn={moveColumn}
          onResetLayout={handleResetLayout}
        />
        <RefreshButton onRefresh={() => fetchSalesOrders(1, pagination.pageSize, searchText)} />


          </>
        }
        columns={columns}
        dataSource={filteredOrders}
        loading={loading}
        rowKey="salesOrderId"
        pagination={{
          current:         pagination.current,
          pageSize:        pagination.pageSize,
          total:           pagination.total,
          pageSizeOptions: ["10", "20", "50", "100"],
          showSizeChanger: true,
          showTotal:       (total, range) => `${range[0]}–${range[1]} of ${total} orders`,
          onChange:        (page, pageSize) => fetchSalesOrders(page, pageSize, searchText),
        }}
      />

      {/* =================== VIEW MODAL =================== */}
      <Modal
        title="Sales Order Details"
        open={isViewModalOpen}
        onCancel={() => setIsViewModalOpen(false)}
        width={900}
        footer={[
          <AntdButton key="close" onClick={() => setIsViewModalOpen(false)}>Close</AntdButton>,
          <AntdButton key="invoice" type="primary"
            onClick={() => { handleConvertToInvoice(viewSalesOrder); setIsViewModalOpen(false); }}>
            Convert to Invoice
          </AntdButton>,
        ]}
      >
        {viewSalesOrder && (
          <div>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Sales Order Number">{viewSalesOrder.salesOrderNumber}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={getStatusColor(viewSalesOrder.paymentStatusName)}>
                  {viewSalesOrder.paymentStatusName || "Pending"}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Customer">
                {viewSalesOrder.customerName || viewSalesOrder.contactName}
              </Descriptions.Item>
              <Descriptions.Item label="Order Date">
                {dayjs(viewSalesOrder.salesOrderDate).format("DD-MM-YYYY")}
              </Descriptions.Item>
              <Descriptions.Item label="Delivery Date">
                {viewSalesOrder.deliveryDate ? dayjs(viewSalesOrder.deliveryDate).format("DD-MM-YYYY") : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Total Items">{viewSalesOrder.totalItems}</Descriptions.Item>
            </Descriptions>

            <Divider />
            <h4>Items</h4>
            <Table
              dataSource={viewSalesOrder.items || viewSalesOrder.salesOrderItems || []}
              pagination={false} bordered size="small"
              rowKey={(r) => r.salesOrderItemId || r.productId}
              columns={[
                { title: "Product",  dataIndex: "productName", key: "productName" },
                { title: "Quantity", dataIndex: "quantity",    key: "quantity", align: "center" },
                { title: "Amount",   dataIndex: "amount",      key: "amount",
                  render: (amt) => `₹${parseFloat(amt || 0).toFixed(2)}` },
                { title: "CGST (%)", dataIndex: "cgst", key: "cgst", align: "center" },
                { title: "SGST (%)", dataIndex: "sgst", key: "sgst", align: "center" },
                { title: "Total",    key: "total",
                  render: (_, r) => {
                    const qty  = parseFloat(r.quantity || 0);
                    const amt  = parseFloat(r.amount   || 0);
                    const base = qty * amt;
                    const tax  = (base * (parseFloat(r.cgst || 0) + parseFloat(r.sgst || 0))) / 100;
                    return `₹${(base + tax).toFixed(2)}`;
                  }},
              ]}
              locale={{ emptyText: "No Items" }}
            />

            <Divider />
            <Row justify="end">
              <Col span={10}>
                <Descriptions bordered column={1} size="small">
                  <Descriptions.Item label="Sub Total">
                    ₹{parseFloat(viewSalesOrder.subTotal || 0).toFixed(2)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Discount">
                    {viewSalesOrder.discountType === "Percentage"
                      ? `${viewSalesOrder.discount}%`
                      : `₹${parseFloat(viewSalesOrder.discount || 0).toFixed(2)}`}
                  </Descriptions.Item>
                  <Descriptions.Item label="Tax (GST)">
                    ₹{parseFloat(viewSalesOrder.gst || 0).toFixed(2)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Grand Total">
                    <strong>₹{parseFloat(viewSalesOrder.total || 0).toFixed(2)}</strong>
                  </Descriptions.Item>
                </Descriptions>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </>
  );
};

export default SalesOrderHistory;