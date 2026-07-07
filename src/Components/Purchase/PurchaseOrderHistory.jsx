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
  Col,
  Button as AntdButton,
  Input,
  Radio,
  DatePicker,
  Form,
  Dropdown,
  Select,
  InputNumber,
  Spin,
} from "antd";
import {
  EditOutlined,
  PrinterOutlined,
  EllipsisOutlined,
  DeleteOutlined,
  SearchOutlined,
  RollbackOutlined,
  PlusOutlined,
  MoreOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import instance from "../../Axios";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../utils/toastutils";
import dayjs from "dayjs";
import { SearchInput, DateFilter } from "../../utils/SearchInput";
import { PrintPurchaseOrder } from "../../utils/PrintPurchaseorder";
import Main from "../../layout/Main";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";
import RefreshButton from "../button/RefreshButton";

// ── Maps API fieldName → column key ──────────────────────────────────────────
const PURCHASE_FIELD_NAME_TO_COLUMN_KEY = {
  PurchaseNumber: "purchaseNumber",
  InvoiceNumber:  "invoiceNumber",
  ContactId:      "supplier",       // ← ContactId maps to supplier column
  PurchaseDate:   "purchaseDate",
  DueDate:        "dueDate",
  TotalQty:       "qtyUnit",        // ← TotalQty maps to qtyUnit column
  TotalUnit:      "qtyUnit",        // ← TotalUnit also maps to qtyUnit (same column)
  TotalItems:     "totalItems",
  TotalAmount:    "totalAmount",
  SubTotal:       "subTotal",
  Discount:       "discount",
  DiscountType:   "discountType",
  GSTAmount:      "gstAmount",      // ← was GstAmount (wrong case)
  IndustryId:     "industryId",
};

const PURCHASE_STATIC_MIDDLE_KEYS = [
  "purchaseNumber", "invoiceNumber", "supplier", "purchaseDate",
  "dueDate", "qtyUnit", "totalItems", "totalAmount",
];

const STATIC_COLUMNS = [
  { key: "sno",            label: "S.No",           alwaysVisible: true  },
  { key: "purchaseNumber", label: "Purchase No.",    alwaysVisible: false  },
  { key: "invoiceNumber",  label: "Invoice No.",     alwaysVisible: false },
  { key: "supplier",       label: "Supplier",        alwaysVisible: false },
  { key: "purchaseDate",   label: "Purchase Date",   alwaysVisible: false },
  { key: "dueDate",        label: "Due Date",        alwaysVisible: false },
  { key: "qtyUnit",        label: "Qty & Unit",      alwaysVisible: false },
  { key: "totalItems",     label: "Total Items",     alwaysVisible: false },
  { key: "totalAmount",    label: "Total Amount",    alwaysVisible: false },
  { key: "actions",        label: "Actions",         alwaysVisible: true  },
];

// ── Explicit display names for API fieldNames ────────────────────────────────
const FIELD_DISPLAY_NAMES = {
  IndustryId:     "Industry",
  ContactId:      "Supplier",       // ← was "Contact"
  PurchaseNumber: "Purchase No.",
  InvoiceNumber:  "Invoice No.",
  PurchaseDate:   "Purchase Date",
  DueDate:        "Due Date",
  TotalQty:       "Qty & Unit",     // ← add
  TotalUnit:      "Qty & Unit",     // ← add
  TotalItems:     "Total Items",
  TotalAmount:    "Total Amount",
  SubTotal:       "Sub Total",
  Discount:       "Discount",
  DiscountType:   "Discount Type",
  GSTAmount:      "GST Amount",     // ← fixed case
};

// ── Helper: convert raw API fieldName to a readable label ────────────────────
const formatFieldLabel = (fieldName = "") => {
  if (FIELD_DISPLAY_NAMES[fieldName]) return FIELD_DISPLAY_NAMES[fieldName];

  const columnKey = PURCHASE_FIELD_NAME_TO_COLUMN_KEY[fieldName];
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

// // ── ADD DateFilterDropdown HERE, before the main component ──
// const DateFilterDropdown = ({ setSelectedKeys, confirm, clearFilters }) => {
//   const [filterType, setFilterType] = useState("all");
//   const [customDate, setCustomDate] = useState(null);

//   useEffect(() => {
//     if (filterType === "today") setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
//     else if (filterType === "yesterday") setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
//     else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
//     else if (filterType === "all") setSelectedKeys([]);
//   }, [filterType, customDate]);

//   return (
//     <div style={{ padding: 12, width: 220 }}>
//       <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}
//         style={{ display: "flex", flexDirection: "column", gap: 6 }}>
//         <Radio value="all">All</Radio>
//         <Radio value="today">Today</Radio>
//         <Radio value="yesterday">Yesterday</Radio>
//         <Radio value="custom">Custom</Radio>
//       </Radio.Group>
//       {filterType === "custom" && (
//         <div style={{ marginTop: 8 }}>
//           <DatePicker value={customDate} onChange={(date) => setCustomDate(date)}
//             format="YYYY-MM-DD" style={{ width: "100%" }} placeholder="Select date" />
//         </div>
//       )}
//       <Divider style={{ margin: "12px 0" }} />
//       <Space>
//         <AntdButton type="primary" size="small" onClick={() => confirm()}
//           style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>
//           Apply
//         </AntdButton>
//         <AntdButton size="small"
//           onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>
//           Reset
//         </AntdButton>
//       </Space>
//     </div>
//   );
// };

const PurchaseOrdersHistory = () => {
  const [purchaseHistory, setPurchaseHistory]   = useState([]);
  const [loading, setLoading]                   = useState(false);
  const [searchText, setSearchText]             = useState("");
  const [selectedDate, setSelectedDate]         = useState(null);
  const [viewPurchase, setViewPurchase]         = useState(null);
  const [isViewModalOpen, setIsViewModalOpen]   = useState(false);
  const [pagination, setPagination]             = useState({ current: 1, pageSize: 10, total: 0 });

  const [isReturnModalOpen, setIsReturnModalOpen]       = useState(false);
  const [returnRecord, setReturnRecord]                 = useState(null);
  const [returnLoading, setReturnLoading]               = useState(false);
  const [returnDetailsLoading, setReturnDetailsLoading] = useState(false);
  const [returnForm] = Form.useForm();

  // ── Column visibility states ──────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const navigate   = useNavigate();
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const createdBy  = Number(localStorage.getItem("employeeId")) || 0;

  /* ================= FETCH PURCHASES ================= */
  const fetchPurchases = async (page = 1, pageSize = 10, search = "") => {
    setLoading(true);
    try {
      const response = await instance.get(`/Purchase/industry/${industryId}/paged`);
      const data  = Array.isArray(response.data) ? response.data : response.data?.data || [];
      const total =
        search.trim() !== "" ? data.length : response.data?.totalCount || data.length;

      setPurchaseHistory(data);
      setPagination({ current: page, pageSize, total });
    } catch (error) {
      // showErrorToast("Failed to fetch Purchase History");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
    fetchColumnOrder(); // from useColumnOrder hook
  }, []);

  /* ================= FILTERED PURCHASES ================= */
  const filteredPurchases = purchaseHistory.filter((item) => {
    const searchMatch =
      !searchText ||
      item.purchaseNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.invoiceNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.contact?.name?.toLowerCase().includes(searchText.toLowerCase()) || 
      item.contactName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.vendorName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.phoneNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.city?.toLowerCase().includes(searchText.toLowerCase());

    const dateMatch =
      !selectedDate || dayjs(item.purchaseDate).isSame(selectedDate, "day");

    return searchMatch && dateMatch;
  });

  /* ================= VIEW PURCHASE ================= */
  const handleView = async (purchaseId) => {
    try {
      setLoading(true);
      const { data } = await instance.get(`/Purchase/${purchaseId}`);
      setViewPurchase(Array.isArray(data) ? data[0] : data);
      setIsViewModalOpen(true);
    } catch {
      showWarningToast("Failed to load purchase.");
    } finally {
      setLoading(false);
    }
  };

  /* ================= EDIT PURCHASE ================= */
  const handleEdit = (record) => {
    if (!record?.purchaseId) { showErrorToast("No Purchase ID found"); return; }
    navigate("/app/sales/sales-purchase-order", {
      state: { currentMode: "edit", purchaseId: record.purchaseId },
    });
  };

  const handleResetLayout = async () => {
  await resetLayout({
    industryId,
    moduleName: "purchase",
    onSuccess: async () => {
      setVisibleColumns(STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}));
      setDynamicVisibleColumns({});
      await fetchColumnOrder();
      showSuccessToast("Layout reset to default");
    },
    onError: () => showErrorToast("Failed to reset layout"),
  });
};
  /* ================= PRINT PURCHASE ================= */
  const handlePrint = async (record) => {
    try {
      if (!record) { showWarningToast("No purchase selected"); return; }
      const id = record.purchaseId || record.id;
      if (!id) { showErrorToast("Purchase ID not found"); return; }
      setLoading(true);
      const { data }   = await instance.get(`/Purchase/${id}`);
      const purchase   = Array.isArray(data) ? data[0] : data;
      const hasGST     = (purchase.purchaseDetails || []).some(
        (item) => parseFloat(item.cgst || 0) > 0 || parseFloat(item.sgst || 0) > 0
      );
      const savedDiscount = parseFloat(purchase.discount || 0);
      const savedTotal    = parseFloat(purchase.totalAmount || 0);
      const isRounded     = savedTotal > 0 && savedTotal === Math.round(savedTotal);
      const subtotal      = (purchase.purchaseDetails || []).reduce(
        (acc, item) => acc + parseFloat(item.quantity || 0) * parseFloat(item.purchasePrice || 0), 0
      );
      const totalTax = hasGST
        ? (purchase.purchaseDetails || []).reduce((acc, item) => {
            const base = parseFloat(item.quantity || 0) * parseFloat(item.purchasePrice || 0);
            return acc + (base * (parseFloat(item.cgst || 0) + parseFloat(item.sgst || 0))) / 100;
          }, 0)
        : 0;
      const rawGrandTotal  = subtotal + totalTax - savedDiscount;
      const roundOffAmount = isRounded ? Math.round(rawGrandTotal) - rawGrandTotal : 0;
      await PrintPurchaseOrder({
        purchase,
        applyGST:      hasGST,
        applyDiscount: savedDiscount > 0,
        roundOff:      isRounded,
        discount:      savedDiscount,
        discountType:  "amount",
        totals: {
          subtotal, totalTax, totalQty: purchase.totalQty || 0,
          discount: savedDiscount, roundOffAmount,
          grandTotal: rawGrandTotal + roundOffAmount,
        },
      });
    } catch {
      showErrorToast("Failed to print purchase");
    } finally {
      setLoading(false);
    }
  };

  /* ================= DELETE PURCHASE ================= */
  const handleDelete = async (purchaseId) => {
    try {
      await instance.delete(`/Purchase/${purchaseId}`);
      showSuccessToast("Purchase deleted successfully");
      fetchPurchases(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Failed to delete purchase");
    }
  };

  /* ================= OPEN RETURN MODAL ================= */
  const handleOpenReturn = async (record) => {
    setReturnRecord(null);
    setReturnDetailsLoading(true);
    setIsReturnModalOpen(true);
    try {
      const { data }   = await instance.get(`/Purchase/${record.purchaseId}`);
      const fullRecord = Array.isArray(data) ? data[0] : data;
      setReturnRecord(fullRecord);
      returnForm.setFieldsValue({ productBatchId: fullRecord.contactId || 0 });
    } catch {
      showErrorToast("Failed to load purchase details for return");
      setIsReturnModalOpen(false);
    } finally {
      setReturnDetailsLoading(false);
    }
  };

  /* ================= SUBMIT RETURN ================= */
  const handleReturnSubmit = async (values) => {
    try {
      setReturnLoading(true);
      const requests = values.items.map((item) => {
        const matchedDetail = returnRecord.purchaseDetails.find(
          (detail) => detail.productId === item.productId
        );
        const unitPerQty    = parseFloat(matchedDetail?.unitPerQty || 1);
        const pieceQuantity = item.quantity * unitPerQty;
        const payload = {
          returnId:       0,
          productId:      item.productId,
          industryId,
          quantity:       pieceQuantity,
          returnType:     "PurchaseReturn",
          relatedId:      matchedDetail?.purchaseDetailId || 0,
          reason:         item.reason,
          createdBy,
          createdAt:      new Date().toISOString(),
          productBatchId: item.productBatchId || 0,
        };
        console.log(payload);
        return instance.post("/damageorreturnstock", payload);
      });
      await Promise.all(requests);
      showSuccessToast("Purchase return submitted successfully");
      setIsReturnModalOpen(false);
      returnForm.resetFields();
    } catch {
      showErrorToast("Failed to submit purchase return");
    } finally {
      setReturnLoading(false);
    }
  };

  /* ================= CLOSE RETURN MODAL ================= */
  const handleCloseReturnModal = () => {
    setIsReturnModalOpen(false);
    setReturnRecord(null);
    returnForm.resetFields();
  };

  /* ================= DATE FILTER DROPDOWN (reusable) ================= */
  // const DateFilterDropdown = ({ setSelectedKeys, confirm, clearFilters, dataIndex }) => {
  //   const [filterType, setFilterType] = useState("all");
  //   const [customDate, setCustomDate] = useState(null);

  //   useEffect(() => {
  //     if (filterType === "today")          setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
  //     else if (filterType === "yesterday") setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
  //     else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
  //     else if (filterType === "all")       setSelectedKeys([]);
  //   }, [filterType, customDate]);

  //   return (
  //     <div style={{ padding: 12, width: 220 }}>
  //       <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}
  //         style={{ display: "flex", flexDirection: "column", gap: 6 }}>
  //         <Radio value="all">All</Radio>
  //         <Radio value="today">Today</Radio>
  //         <Radio value="yesterday">Yesterday</Radio>
  //         <Radio value="custom">Custom</Radio>
  //       </Radio.Group>
  //       {filterType === "custom" && (
  //         <div style={{ marginTop: 8 }}>
  //           <DatePicker value={customDate} onChange={(date) => setCustomDate(date)}
  //             format="YYYY-MM-DD" style={{ width: "100%" }} placeholder="Select date" />
  //         </div>
  //       )}
  //       <Divider style={{ margin: "12px 0" }} />
  //       <Space>
  //         <AntdButton type="primary" size="small" onClick={() => confirm()}
  //           style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>
  //           Apply
  //         </AntdButton>
  //         <AntdButton size="small"
  //           onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>
  //           Reset
  //         </AntdButton>
  //       </Space>
  //     </div>
  //   );
  // };

  /* ================= allColumnsMap for useColumnOrder ================= */
  const allColumnsMap = {
    sno: {
      key: "sno", title: "S.No", width: 40, align: "center",fixed:"left",
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    purchaseNumber: {
      key: "purchaseNumber", title: "Purchase No.", dataIndex: "purchaseNumber", width: 140,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8 }}>
          <Input placeholder="Search Purchase No" value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            style={{ marginBottom: 8, display: "block" }} />
          <Space>
            <AntdButton type="primary" onClick={() => confirm()} size="small"
              style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>
              Search
            </AntdButton>
            <AntdButton onClick={() => { clearFilters(); confirm(); }} size="small">Reset</AntdButton>
          </Space>
        </div>
      ),
      filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
      onFilter: (value, record) =>
        record.purchaseNumber?.toString().toLowerCase().includes(value.toLowerCase()),
    },
    invoiceNumber: {
      key: "invoiceNumber", title: "Invoice No.", dataIndex: "invoiceNumber",
      filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
      onFilter: (value, record) =>
        record.invoiceNumber?.toString().toLowerCase().includes(value.toLowerCase()),
    },
    supplier: {
      key: "supplier", title: "Supplier",
      render: (_, record) =>
        record.contact?.name || record.contactName || record.vendorName || "-",
    },
    purchaseDate: {
      key: "purchaseDate", title: "Purchase Date", dataIndex: "purchaseDate", width: 140,
      render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
      filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
        const [filterType, setFilterType] = useState("all");
        const [customDate, setCustomDate] = useState(null);
        useEffect(() => {
          if (filterType === "today") setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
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
              <AntdButton size="small"
                onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>
                Reset
              </AntdButton>
            </Space>
          </div>
        );
      },
      onFilter: (value, record) =>
        !value || dayjs(record.purchaseDate).format("YYYY-MM-DD") === value,
    },
    dueDate: {
      key: "dueDate", title: "Due Date", dataIndex: "dueDate", width: 140,
      render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
      filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
        const [filterType, setFilterType] = useState("all");
        const [customDate, setCustomDate] = useState(null);
        useEffect(() => {
          if (filterType === "today") setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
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
              <AntdButton size="small"
                onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>
                Reset
              </AntdButton>
            </Space>
          </div>
        );
      },
      onFilter: (value, record) =>
        !value || dayjs(record.dueDate).format("YYYY-MM-DD") === value,
    },
    qtyUnit: {
      key: "qtyUnit", title: "Qty & Unit",
      render: (_, record) => {
        if (record.purchaseDetails?.length > 0) {
          const grouped = record.purchaseDetails.reduce((acc, item) => {
            const unit = item.names?.unitName || item.unitName || "—";
            acc[unit]  = (acc[unit] || 0) + (item.quantity ?? 0);
            return acc;
          }, {});
          return (
            <Space orientation="vertical" size={0}>
              {Object.entries(grouped).map(([unit, qty]) => (
                <span key={unit} style={{ fontSize: 12 }}>
                  {qty} <span style={{ color: "#888" }}>{unit}</span>
                </span>
              ))}
            </Space>
          );
        }
        return record.totalQty != null ? `${record.totalQty}` : "-";
      },
    },
    totalItems: {
      key: "totalItems", title: "Total Items", dataIndex: "totalItems", width: 110, align: "center",
    },
    totalAmount: {
      key: "totalAmount", title: "Total Amount", dataIndex: "totalAmount", width: 140,
      render: (amount) => `₹${parseFloat(amount || 0).toFixed(2)}`,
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
        label: "Print Purchase",
        onClick: () => handlePrint(record),
      },
      {
        key: "edit",
        icon: <EditOutlined />,
        label: "Edit Purchase",
        onClick: () => handleEdit(record),
      },
      {
        key: "return",
        icon: <RollbackOutlined />,
        label: "Damage and Return",
        onClick: () => handleOpenReturn(record),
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
      //       title="Are you sure you want to delete this purchase?"
      //       onConfirm={() => handleDelete(record.purchaseId)}
      //       okText="Yes"
      //       cancelText="No"
      //     >
      //       <span style={{ color: "red" }}>Delete</span>
      //     </Popconfirm>
      //   ),
      // },
    ];

    return (
      <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
        <AntdButton
          type="text"
          icon={<MoreOutlined />}
          title="Actions"
        />
      </Dropdown>
    );
  },
},
  };

  // ── No dynamic fields for purchases ─────────────────────────────────────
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
    moduleName:           "purchase",
    fieldNameToColumnKey: PURCHASE_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys:     PURCHASE_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields:        [],
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint:   "/PurchaseFieldLayout/visibility",
     moveEndpoint: "/PurchaseFieldLayout/move",
    labelFormatter:       formatFieldLabel,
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
        title="Purchase History"
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => {
          setSearchText(value);
          // fetchPurchases(1, pagination.pageSize, value);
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
          dynamicVisibleColumns={dynamicVisibleColumns}
          onVisibilityChange={(key, checked, isDynamic) => {
            if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
            else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
          }}
          dragItem={dragItem}
          dragOver={dragOver}
          onMoveColumn={moveColumn}
          labelFormatter={formatFieldLabel}
          onResetLayout={handleResetLayout}
        />

        <RefreshButton onRefresh={() => fetchPurchases(1, pagination.pageSize, searchText)} />


          </>
        }
        columns={columns}
        dataSource={filteredPurchases}
        loading={loading}
        rowKey="purchaseId"
        scroll={{ x: 1200 }}
        pagination={{
          current:         pagination.current,
          pageSize:        pagination.pageSize,
          total: filteredPurchases.length,
          pageSizeOptions: ["10", "20", "50", "100"],
          showSizeChanger: true,
          showTotal:       (total, range) => `${range[0]}–${range[1]} of ${total} purchases`,
          onChange:        (page, pageSize) => fetchPurchases(page, pageSize, searchText),
        }}
      />

      {/* =================== VIEW MODAL =================== */}
      <Modal
        title="Purchase Details"
        open={isViewModalOpen}
        onCancel={() => setIsViewModalOpen(false)}
        width={900}
        styles={{ body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" } }}
        footer={[
          <AntdButton key="close" onClick={() => setIsViewModalOpen(false)}>Close</AntdButton>,
          <AntdButton key="print" type="primary" onClick={() => handlePrint(viewPurchase)}>
            Print Purchase
          </AntdButton>,
        ]}
      >
        {viewPurchase && (
          <div>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Purchase Number">{viewPurchase.purchaseNumber}</Descriptions.Item>
              <Descriptions.Item label="Supplier Invoice No.">{viewPurchase.invoiceNumber || "-"}</Descriptions.Item>
              <Descriptions.Item label="Vendor">
                {viewPurchase.contact?.name || viewPurchase.contactName || viewPurchase.vendorName || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Purchase Date">
                {viewPurchase.purchaseDate ? dayjs(viewPurchase.purchaseDate).format("DD-MM-YYYY") : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Due Date">
                {viewPurchase.dueDate ? dayjs(viewPurchase.dueDate).format("DD-MM-YYYY") : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Total Items">{viewPurchase.totalItems}</Descriptions.Item>
              <Descriptions.Item label="Total Qty">{viewPurchase.totalQty}</Descriptions.Item>
              <Descriptions.Item label="Phone">{viewPurchase.phoneNumber || "-"}</Descriptions.Item>
            </Descriptions>

            <Divider />
            <h4>Purchase Items</h4>
            <Table
              dataSource={viewPurchase.purchaseDetails || []}
              pagination={false} bordered size="small" scroll={{ x: 900 }}
              rowKey={(record) => record.purchaseDetailId || record.productId}
              columns={[
                { title: "Product", key: "productName", width: 150,
                  render: (_, record) => record.names?.productName || record.productName || "-" },
                { title: "Brand", key: "brandName", width: 100,
                  render: (_, record) => record.names?.brandName || record.brandName || "-" },
                { title: "Unit", key: "unitName", width: 80,
                  render: (_, record) => record.names?.unitName || record.unitName || "-" },
                { title: "Qty", dataIndex: "quantity", key: "quantity", align: "center", width: 70 },
                { title: "Unit/Qty", dataIndex: "unitPerQty", key: "unitPerQty", align: "center", width: 80 },
                { title: "Unit Amt", dataIndex: "unitPerAmt", key: "unitPerAmt", width: 90,
                  render: (v) => `₹${parseFloat(v || 0).toFixed(2)}` },
                { title: "Purchase Price", dataIndex: "purchasePrice", key: "purchasePrice", width: 120,
                  render: (v) => `₹${parseFloat(v || 0).toFixed(2)}` },
                { title: "MRP", dataIndex: "mrp", key: "mrp", width: 90,
                  render: (v) => `₹${parseFloat(v || 0).toFixed(2)}` },
                { title: "CGST (%)", dataIndex: "cgst", key: "cgst", align: "center", width: 80 },
                { title: "SGST (%)", dataIndex: "sgst", key: "sgst", align: "center", width: 80 },
                { title: "Batch No.", dataIndex: "batchNumber", key: "batchNumber", width: 100 },
                { title: "Expiry", dataIndex: "expiryDate", key: "expiryDate", width: 100,
                  render: (v) => (v ? dayjs(v).format("DD/MM/YYYY") : "-") },
                { title: "Total", key: "total", width: 110,
                  render: (_, record) => {
                    const base = parseFloat(record.quantity || 0) * parseFloat(record.purchasePrice || 0);
                    const tax  = (base * (parseFloat(record.cgst || 0) + parseFloat(record.sgst || 0))) / 100;
                    return `₹${(base + tax).toFixed(2)}`;
                  },
                },
              ]}
              locale={{ emptyText: "No Items" }}
            />

            <Divider />
            <Row justify="end">
              <Col span={10}>
                <Descriptions bordered column={1} size="small">
                  <Descriptions.Item label="Sub Total">
                    ₹{parseFloat(viewPurchase.subTotal || viewPurchase.totalAmount || 0).toFixed(2)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Discount">
                    ₹{parseFloat(viewPurchase.discount || 0).toFixed(2)}
                  </Descriptions.Item>
                  <Descriptions.Item label="GST Amount">
                    ₹{parseFloat(viewPurchase.gstAmount || 0).toFixed(2)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Grand Total">
                    <strong>₹{parseFloat(viewPurchase.totalAmount || 0).toFixed(2)}</strong>
                  </Descriptions.Item>
                </Descriptions>
              </Col>
            </Row>
          </div>
        )}
      </Modal>

      {/* =================== PURCHASE RETURN MODAL =================== */}
      <Modal
        title={
          <Space>
            <span>Purchase Damage and Return</span>
            {returnRecord && <Tag color="blue">{returnRecord.purchaseNumber}</Tag>}
          </Space>
        }
        open={isReturnModalOpen}
        onCancel={handleCloseReturnModal}
        width={820}
        footer={null}
        destroyOnClose
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 4 } }}
      >
        {returnDetailsLoading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Spin size="large" />
            <p style={{ marginTop: 12 }}>Loading purchase details...</p>
          </div>
        ) : returnRecord ? (
          <div>
            <div style={{ display: "flex", gap: "20px", marginBottom: 8 }}>
              <span>
                <strong>Purchase Date:</strong>{" "}
                {dayjs(returnRecord.purchaseDate).format("DD/MM/YYYY")}
              </span>
              <span>
                <strong>Supplier Name:</strong>{" "}
                {returnRecord.contact?.name || "N/A"}
              </span>
            </div>

            <h4 style={{ marginTop: 10 }}>Items</h4>
            <Table
              dataSource={returnRecord.purchaseDetails}
              rowKey="purchaseDetailId"
              className="custom-table"
              pagination={false}
              size="small"
              columns={[
                { title: "Item Name", key: "productName",
                  render: (_, record) => record.names?.productName || record.productName || "-" },
                { title: "Qty - Unit", key: "qtyUnit",
                  render: (_, record) => {
                    const unit = record.names?.unitName || record.unitName || "";
                    const qty  = record.quantity ?? "-";
                    return `${qty}${unit ? ` - ${unit}` : ""}`;
                  },
                },
                { title: "Batch No", dataIndex: "batchNumber" },
                ...(returnRecord?.purchaseDetails?.some((item) => item.expiryDate)
                  ? [{ title: "Expiry Date", dataIndex: "expiryDate",
                      render: (text) => (text ? dayjs(text).format("DD/MM/YYYY") : "-") }]
                  : []),
                { title: "Purchase Price", dataIndex: "purchasePrice",
                  render: (v) => `₹${parseFloat(v || 0).toFixed(2)}` },
                { title: "MRP", dataIndex: "mrp",
                  render: (v) => `₹${parseFloat(v || 0).toFixed(2)}` },
              ]}
            />

            <Form
              form={returnForm}
              layout="vertical"
              style={{ marginTop: 20 }}
              onFinish={handleReturnSubmit}
            >
              <Form.List name="items">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...restField }, index) => (
                      <Row gutter={16} key={key} align="middle">
                        <Col span={7}>
                          <Form.Item {...restField} name={[name, "productId"]} label="Item"
                            rules={[{ required: true, message: "Please select an item" }]}>
                            <Select
                              placeholder="Select Item"
                              style={{ width: "100%" }}
                              showSearch optionFilterProp="label" allowClear
                              onChange={async (val) => {
                                const detail = returnRecord.purchaseDetails.find(
                                  (d) => d.productId === val
                                );
                                if (detail?.batchNumber) {
                                  try {
                                    const { data } = await instance.get(
                                      `/Productbatch/batch/${detail.batchNumber}`
                                    );
                                    const batchId = Array.isArray(data)
                                      ? data[0]?.productBatchId
                                      : data?.productBatchId;
                                    const items = returnForm.getFieldValue("items") || [];
                                    items[name] = { ...items[name], productBatchId: batchId || 0 };
                                    returnForm.setFieldsValue({ items });
                                  } catch {
                                    showErrorToast("Failed to fetch batch info");
                                  }
                                }
                              }}
                              options={returnRecord.purchaseDetails
                                .filter((detail) => {
                                  const otherSelectedIds = fields
                                    .filter((_, i) => i !== index)
                                    .map((f) => returnForm.getFieldValue(["items", f.name, "productId"]));
                                  const currentValue = returnForm.getFieldValue(["items", name, "productId"]);
                                  return !otherSelectedIds.includes(detail.productId) || detail.productId === currentValue;
                                })
                                .map((detail) => ({
                                  value: detail.productId,
                                  label: detail.names?.productName || detail.productName || `Product #${detail.productId}`,
                                }))}
                            />
                          </Form.Item>
                        </Col>

                        <Form.Item name={[name, "productBatchId"]} hidden>
                          <InputNumber />
                        </Form.Item>

                        <Col span={6}>
                          <Form.Item shouldUpdate noStyle>
                            {() => {
                              const selectedId = returnForm.getFieldValue(["items", name, "productId"]);
                              const matched    = returnRecord?.purchaseDetails?.find(
                                (d) => d.productId === selectedId
                              );
                              const unitName   = matched?.names?.unitName || matched?.unitName || "";
                              const unitPerQty = parseFloat(matched?.unitPerQty || 1);
                              const maxBoxes   = matched ? parseFloat(matched.quantity || 0) : Infinity;
                              return (
                                <Form.Item {...restField} name={[name, "quantity"]} label="Qty"
                                  rules={[
                                    { required: true, message: "Required" },
                                    { validator(_, value) {
                                        if (!value || !matched || value <= maxBoxes) return Promise.resolve();
                                        return Promise.reject(new Error(`Max ${maxBoxes} ${unitName || "units"} allowed`));
                                      },
                                    },
                                  ]}>
                                  <Space.Compact style={{ width: "100%" }}>
                                    <InputNumber style={{ width: "100%" }} min={1} placeholder="Qty" />
                                    <Select value={unitName || "unit"} disabled style={{ width: 90 }}
                                      options={[{ value: unitName || "unit", label: unitName || "unit" }]} />
                                  </Space.Compact>
                                </Form.Item>
                              );
                            }}
                          </Form.Item>
                        </Col>

                        <Col span={7}>
                          <Form.Item {...restField} name={[name, "reason"]} label="Reason"
                            rules={[{ required: true, message: "Reason is required" }]}>
                            <Input.TextArea rows={1} />
                          </Form.Item>
                        </Col>

                        <Col span={4}>
                          <Form.Item label=" ">
                            <div style={{ display: "flex", gap: 8 }}>
                              <AntdButton type="dashed" onClick={() => remove(name)}
                                icon={<DeleteOutlined />}
                                style={{ border: "1px solid red", color: "red" }} />
                              {index === fields.length - 1 && (
                                <AntdButton type="dashed" onClick={() => add()}
                                  icon={<PlusCircleOutlined />}
                                  style={{ border: "1px solid green", color: "green" }} />
                              )}
                            </div>
                          </Form.Item>
                        </Col>
                      </Row>
                    ))}

                    {fields.length === 0 && (
                      <Form.Item>
                        <AntdButton onClick={() => add()} icon={<PlusCircleOutlined />}
                          className="custom-btn" type="primary">
                          Return Item
                        </AntdButton>
                      </Form.Item>
                    )}
                  </>
                )}
              </Form.List>

              <Form.Item style={{ textAlign: "right", marginBottom: 0 }}>
                <Space>
                  <AntdButton onClick={handleCloseReturnModal}>Cancel</AntdButton>
                  <AntdButton type="primary" htmlType="submit" loading={returnLoading} className="custom-btn">
                    Submit Return
                  </AntdButton>
                </Space>
              </Form.Item>
            </Form>
          </div>
        ) : (
          <p>Loading...</p>
        )}
      </Modal>
    </>
  );
};

export default PurchaseOrdersHistory;