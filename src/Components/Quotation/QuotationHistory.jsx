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
  Dropdown,
  Select,
} from "antd";
import {
  EyeOutlined,
  MoreOutlined,
  EditOutlined,
  PrinterOutlined,
  DeleteOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
  SwapOutlined,
  FileOutlined,
  EllipsisOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import instance from "../../Axios";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastutils";
import { printQuotationInvoice } from "../../utils/printquotationinvoice";
import dayjs from "dayjs";
import { SearchInput, DateFilter } from "../../utils/SearchInput";
import Main from "../../layout/Main";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";
import RefreshButton from "../button/RefreshButton";

// ── Maps API fieldName → column key ──────────────────────────────────────────
const QUOTATION_FIELD_NAME_TO_COLUMN_KEY = {
  QuotationNumber:   "quotationNumber",
  QuotationDate:     "quotationDate",
  ValidTill:         "validTill",
  TotalItems:        "totalItems",
  QtyUnit:           "qtyUnit",           // not in API — will use fallback
  Total:             "total",
  QuotationStatusId: "quotationStatusId", // in API but no allColumnsMap entry
  SubTotal:          "subTotal",
  Discount:          "discount",
  DiscountType:      "discountType",
  GST:               "gst",
  ContactId:         "customerName",         // maps to customerName column
  IndustryId:        "industryId",
};

const QUOTATION_STATIC_MIDDLE_KEYS = [
  "quotationNumber",
  "customerName",       // ← add (ContactId maps here via fallback)
  "quotationDate",
  "validTill",
  "totalItems",
  "qtyUnit",            // ← not in API, needs fallback append
  "total",
  "quotationStatusId",
];

const STATIC_COLUMNS = [
  { key: "sno",               label: "S.No",          alwaysVisible: true  },
  { key: "quotationNumber",   label: "Proposal No.",   alwaysVisible: false },
  { key: "customerName",      label: "Customer",       alwaysVisible: false }, // ← add
  { key: "quotationDate",     label: "Proposal Date",  alwaysVisible: false },
  { key: "validTill",         label: "Valid Till",     alwaysVisible: false },
  { key: "totalItems",        label: "Total Items",    alwaysVisible: false },
  { key: "qtyUnit",           label: "Qty & Unit",     alwaysVisible: false },
  { key: "total",             label: "Total Amount",   alwaysVisible: false },
  { key: "quotationStatusId", label: "Status",         alwaysVisible: false },
  { key: "actions",           label: "Actions",        alwaysVisible: true  },
];

// ── Explicit display names for API fieldNames ────────────────────────────────
// Overrides auto-humanisation: "ContactId" → "Contact", "IndustryId" → "Industry"
const FIELD_DISPLAY_NAMES = {
  IndustryId:        "Industry",
  ContactId:         "Contact",
  QuotationStatusId: "Status",
  QuotationNumber:   "Proposal No.",
  QuotationDate:     "Proposal Date",
  ValidTill:         "Valid Till",
  TotalItems:        "Total Items",
  Total:             "Total Amount",
  SubTotal:          "Sub Total",
  Discount:          "Discount",
  DiscountType:      "Discount Type",
  GST:               "GST",
  QtyUnit:           "Qty & Unit",
};

// ── Helper: convert raw API fieldName to a readable label ────────────────────
// Priority: 1) explicit FIELD_DISPLAY_NAMES  2) STATIC_COLUMNS label  3) auto-humanise
const formatFieldLabel = (fieldName = "") => {
  // 1. Explicit override — handles "ContactId" → "Contact", "IndustryId" → "Industry"
  if (FIELD_DISPLAY_NAMES[fieldName]) return FIELD_DISPLAY_NAMES[fieldName];

  // 2. Known static column label via field→key map
  const columnKey = QUOTATION_FIELD_NAME_TO_COLUMN_KEY[fieldName];
  if (columnKey) {
    const staticCol = STATIC_COLUMNS.find((c) => c.key === columnKey);
    if (staticCol) return staticCol.label;
  }

  // 3. Auto-humanise fallback: "field1" → "Field 1", "SubTotal" → "Sub Total"
  return fieldName
    .replace(/([A-Z])/g, " $1")
    .replace(/(\d+)/g, " $1")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
};

const QuotationHistory = () => {
  const [quotationHistory, setQuotationHistory]     = useState([]);
  const [loading, setLoading]                       = useState(false);
  const [searchText, setSearchText]                 = useState("");
  const [selectedDate, setSelectedDate]             = useState(null);
  const [viewQuotation, setViewQuotation]           = useState(null);
  const [isViewModalOpen, setIsViewModalOpen]       = useState(false);
  const [pagination, setPagination]                 = useState({ current: 1, pageSize: 10, total: 0 });
  const [statusList, setStatusList]                 = useState([]);
  const [updatingQuotationId, setUpdatingQuotationId]     = useState(null);
  const [convertingQuotationId, setConvertingQuotationId] = useState(null);
  const [batchPerUnitCache, setBatchPerUnitCache]   = useState({});
  

  // ── Column visibility states ──────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const navigate     = useNavigate();
  const industryId   = Number(localStorage.getItem("industryId")) || 1;
  const industryType = localStorage.getItem("industryType") || "";
  const proposalLabel = industryType?.toLowerCase() === "service" ? "Proposal" : "Quotation";

  /* ================= FETCH QUOTATIONS ================= */
  const fetchQuotations = async (page = 1, pageSize = 10, search = "") => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
  industryId,
  pageNumber: page,
  pageSize
});

if (search.trim()) query.append("keyword", search.trim());

const response = await instance.get(`/Quotation/paged?${query.toString()}`);
      console.log("API Response ",response.data)
      const data = Array.isArray(response.data) ? response.data : response.data?.data || [];
      const total = response.data?.totalCount ?? data.length;

      setQuotationHistory(data);
      setPagination({ current: page, pageSize, total });

      const allItems         = data.flatMap((q) => q.items || []);
      const uniqueProductIds = [...new Set(allItems.map((i) => i.productId).filter(Boolean))];
      const cache = {};
      await Promise.all(
        uniqueProductIds.map(async (productId) => {
          try {
            const { data: stockData } = await instance.get(`/Productbatch/product-stock/${productId}`);
            const summaryList = stockData?.stockSummary || [];
            const batchList   = stockData?.batchList    || [];
            batchList.forEach((batch, idx) => {
              const summary = summaryList[idx];
              if (batch.batchNumber && summary?.perUnitQuantity != null)
                cache[batch.batchNumber] = parseFloat(summary.perUnitQuantity) || 0;
            });
          } catch (_) {}
        })
      );
      setBatchPerUnitCache((prev) => ({ ...prev, ...cache }));
    } catch (error) {
      console.log(error.response);
    } finally {
      setLoading(false);
    }
  };

  const getDisplayQty = (item) => {
  const unitName = (item.unitName || "").toLowerCase().trim();
  const perUnit  = parseFloat(item.perUnitQuantity || 0);
  const rawQty   = parseFloat(item.quantity || 0);
  const isPiece  = ["piece", "pieces", "pcs"].includes(unitName) || perUnit === 0;
  return isPiece ? rawQty : Math.floor(rawQty / perUnit);
};

  const fetchStatuses = async () => {
    try {
      const { data } = await instance.get(`/QuotationStatus/getbyindustryid/${industryId}`);
      setStatusList(data || []);
    } catch {
      // showErrorToast("Failed to load statuses");
    }
  };

  useEffect(() => {
    fetchQuotations();
    fetchStatuses();
    fetchColumnOrder(); // from useColumnOrder hook
  }, []);

  const handleResetLayout = async () => {
  await resetLayout({
    industryId,
    moduleName: "quotation",
    onSuccess: async () => {
      setVisibleColumns(STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}));
      setDynamicVisibleColumns({});
      await fetchColumnOrder();
      showSuccessToast("Layout reset to default");
    },
    onError: () => showErrorToast("Failed to reset layout"),
  });
};

  /* ================= FILTERED QUOTATIONS ================= */
  const filteredQuotations = quotationHistory.filter((item) => {
    // AFTER
    const searchMatch =
      !searchText ||
      item.quotationNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.contactName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.contact?.name?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.customerName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.quotationStatusName?.toLowerCase().includes(searchText.toLowerCase());
    const dateMatch = !selectedDate || dayjs(item.quotationDate).isSame(selectedDate, "day");
    return searchMatch && dateMatch;
  });

  /* ================= HANDLERS ================= */
  const handleView = async (quotationId) => {
    try {
      setLoading(true);
      const { data } = await instance.get(`/Quotation/getbyid/${quotationId}`);
      setViewQuotation(data);
      setIsViewModalOpen(true);
    } catch { showWarningToast("Failed to load quotation."); }
    finally   { setLoading(false); }
  };

  const handleStatusChange = async (quotationId, newStatusId) => {
    try {
      setUpdatingQuotationId(quotationId);
      await instance.put(`/Quotation/UpdateStatus/${quotationId}?quotationStatusId=${newStatusId}`);
      showSuccessToast("Quotation status updated successfully");
      fetchQuotations(pagination.current, pagination.pageSize, searchText);
    } catch { showErrorToast("Failed to update status"); }
    finally   { setUpdatingQuotationId(null); }
  };

  const handleEdit = (record) => {
    if (!record?.quotationId) { showErrorToast("No Quotation ID found"); return; }
    navigate("/app/sales/proposal", { state: { mode: "edit", quotationId: record.quotationId } });
  };

  const handlePrint = async (record) => {
    try {
      setLoading(true);
      const { data } = await instance.get(`/Quotation/getbyid/${record.quotationId}`);
      const quotation  = Array.isArray(data) ? data[0] : data;
      const itemsArray = quotation.items || quotation.quotationItems || [];
      const hasGST     = itemsArray.some((item) => Number(item.cgst) > 0 || Number(item.sgst) > 0);
      const savedDiscount = parseFloat(quotation.discount  || 0);
      const savedRoundOff = parseFloat(quotation.roundOff  || 0);
      const discType      = quotation.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount";

      const uniqueProductIds = [...new Set(itemsArray.map((i) => i.productId).filter(Boolean))];
      const batchPerUnitMap  = {};
      await Promise.all(
        uniqueProductIds.map(async (productId) => {
          try {
            const { data: stockData } = await instance.get(`/Productbatch/product-stock/${productId}`);
            const summaryList = stockData?.stockSummary || [];
            const batchList   = stockData?.batchList    || [];
            batchList.forEach((batch, idx) => {
              const summary = summaryList[idx];
              if (batch.batchNumber && summary?.perUnitQuantity != null)
                batchPerUnitMap[batch.batchNumber] = parseFloat(summary.perUnitQuantity) || 0;
            });
          } catch (_) {}
        })
      );

      const remappedItems = itemsArray.map((item) => {
        const perUnit    = batchPerUnitMap[item.batchNumber] ?? parseFloat(item.perUnitQuantity || 0);
        const rawQty     = parseFloat(item.quantity || 0);
        const unitName   = (item.unitName || "").toLowerCase().trim();
        const isPiece    = ["piece", "pieces", "pcs"].includes(unitName) || perUnit === 0;
        const displayQty = isPiece ? rawQty : Math.floor(rawQty / perUnit);
        return { ...item, quantity: displayQty, displayQuantity: displayQty };
      });

      const subtotal       = remappedItems.reduce((acc, item) => acc + parseFloat(item.quantity) * Number(item.amount || 0), 0);
      const discountAmount = discType === "percentage" ? (subtotal * savedDiscount) / 100 : savedDiscount;
      const discountedSub  = subtotal - discountAmount;
      const cgstTotal      = hasGST ? remappedItems.reduce((acc, item) => {
        const base  = parseFloat(item.quantity) * Number(item.amount || 0);
        const ratio = subtotal > 0 ? base / subtotal : 0;
        return acc + (discountedSub * ratio * Number(item.cgst || 0)) / 100;
      }, 0) : 0;
      const sgstTotal = hasGST ? remappedItems.reduce((acc, item) => {
        const base  = parseFloat(item.quantity) * Number(item.amount || 0);
        const ratio = subtotal > 0 ? base / subtotal : 0;
        return acc + (discountedSub * ratio * Number(item.sgst || 0)) / 100;
      }, 0) : 0;
      const rawGrandTotal  = subtotal - discountAmount + cgstTotal + sgstTotal;
      const roundOffAmount = Math.abs(savedRoundOff) > 0 ? Math.round(rawGrandTotal) - rawGrandTotal : 0;

      printQuotationInvoice({
        quotation: { ...quotation, items: remappedItems, quotationItems: remappedItems },
        applyGST: hasGST, applyDiscount: savedDiscount > 0, applyRoundOff: Math.abs(savedRoundOff) > 0,
        discount: savedDiscount, discountType: discType,
        totals: { subtotal, cgstTotal, sgstTotal, totalTax: cgstTotal + sgstTotal, discount: discountAmount, roundOffAmount, grandTotal: rawGrandTotal + roundOffAmount },
      });
    } catch { showErrorToast("Failed to print quotation"); }
    finally   { setLoading(false); }
  };

  const handleDelete = async (quotationId) => {
    try {
      await instance.delete(`/Quotation/delete/${quotationId}`);
      showSuccessToast("Quotation deleted successfully");
      fetchQuotations(pagination.current, pagination.pageSize, searchText);
    } catch { showErrorToast("Failed to delete quotation"); }
  };

  const handleConvertToSalesOrder = async (record) => {
    if (!record?.quotationId) { showErrorToast("No quotation ID found!"); return; }
    setConvertingQuotationId(record.quotationId);
    try {
      const response      = await instance.get(`/Quotation/getbyid/${record.quotationId}`);
      const quotationData = response.data;
      if (!quotationData) { showErrorToast("Failed to load quotation details!"); return; }
      console.log(quotationData);
      const items = quotationData?.quotationItems || quotationData?.items || [];
      if (!items.length) { showErrorToast("No items found in this quotation!"); return; }
      navigate("/app/sales/sales-orders", {
        state: { mode: "create", quotationData: { ...quotationData, quotationItems: items }, quotationId: record.quotationId },
      });
      showSuccessToast(`Converting Quotation ${record.quotationNumber} to Sales Order!`);
    } catch (error) {
      showErrorToast("Failed to convert: " + (error.response?.data?.message || error.message));
    } finally { setConvertingQuotationId(null); }
  };

  const handleConvertToPurchaseOrder = (record) => {
    const items = record.items || record.quotationItems || [];
    if (!items.length) { showErrorToast("No items found!"); return; }
    showSuccessToast(`Converting Quotation ${record.quotationNumber} to Purchase Order!`);
    navigate("/purchase-order/form", { state: { mode: "create", quotationData: record } });
  };

  const handleConvertToInvoice = async (record) => {
  try {
    setLoading(true);
    // Fetch full quotation details so items are guaranteed to be populated
    const { data } = await instance.get(`/Quotation/getbyid/${record.quotationId}`);
    const quotation = Array.isArray(data) ? data[0] : data;

    const items = quotation?.quotationItems || quotation?.items || [];
    if (!items.length) {
      showErrorToast("No items found in this quotation!");
      return;
    }

    // Navigate to the invoice form — must match your actual route
    navigate("/app/sales/sales-invoices", {
      state: {
        currentMode: "create",
        quotationData: { ...quotation, quotationItems: items },
      },
    });

    showSuccessToast(`Quotation ${record.quotationNumber} loaded into Invoice form`);
  } catch (error) {
    showErrorToast("Failed to load quotation: " + (error.response?.data?.message || error.message));
  } finally {
    setLoading(false);
  }
};

  const getStatusColor = (status) => {
    const map = { draft: "default", pending: "processing", sent: "processing", accepted: "success", rejected: "error", expired: "warning" };
    return map[status?.toLowerCase()] || "default";
  };

  /* ================= allColumnsMap for useColumnOrder ================= */
  const allColumnsMap = {
    sno: {
      key: "sno", title: "S.No", width: 40, align: "center", fixed:"left",
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    customerName: {
  key: "customerName", title: "Customer", dataIndex: "contact",
  render: (contact, record) => 
    contact?.name || 
    record.contactName || 
    record.customerName || 
    "-",
},
    quotationNumber: {
      key: "quotationNumber", title: "Proposal No.", dataIndex: "quotationNumber", width: 160,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8 }}>
          <Input placeholder="Search Quotation No" value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()} style={{ marginBottom: 8, display: "block" }} />
          <Space>
            <AntdButton type="primary" size="small" onClick={() => confirm()}
              style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>Search</AntdButton>
            <AntdButton size="small" onClick={() => { clearFilters(); confirm(); }}>Reset</AntdButton>
          </Space>
        </div>
      ),
      filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
      onFilter: (value, record) => record.quotationNumber?.toString().toLowerCase().includes(value.toLowerCase()),
    },
    quotationDate: {
      key: "quotationDate", title: "Proposal Date", dataIndex: "quotationDate", width: 140,
      render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
      filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
        const [filterType, setFilterType] = useState("all");
        const [customDate, setCustomDate] = useState(null);
        useEffect(() => {
          if (filterType === "today")           setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
          else if (filterType === "yesterday")  setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
          else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
          else setSelectedKeys([]);
        }, [filterType, customDate]);
        return (
          <div style={{ padding: 12, width: 220 }}>
            <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Radio value="all">All</Radio><Radio value="today">Today</Radio>
              <Radio value="yesterday">Yesterday</Radio><Radio value="custom">Custom</Radio>
            </Radio.Group>
            {filterType === "custom" && (
              <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD" style={{ width: "100%", marginTop: 8 }} />
            )}
            <Divider style={{ margin: "12px 0" }} />
            <Space>
              <AntdButton type="primary" size="small" onClick={() => confirm()}
                style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>Apply</AntdButton>
              <AntdButton size="small" onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>Reset</AntdButton>
            </Space>
          </div>
        );
      },
      onFilter: (value, record) => !value || dayjs(record.quotationDate).format("YYYY-MM-DD") === value,
    },
    validTill: {
      key: "validTill", title: "Valid Till", dataIndex: "validTill", width: 140,
      render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
      filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
        const [filterType, setFilterType] = useState("all");
        const [customDate, setCustomDate] = useState(null);
        useEffect(() => {
          if (filterType === "today")           setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
          else if (filterType === "yesterday")  setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
          else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
          else setSelectedKeys([]);
        }, [filterType, customDate]);
        return (
          <div style={{ padding: 12, width: 220 }}>
            <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Radio value="all">All</Radio><Radio value="today">Today</Radio>
              <Radio value="yesterday">Yesterday</Radio><Radio value="custom">Custom</Radio>
            </Radio.Group>
            {filterType === "custom" && (
              <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD" style={{ width: "100%", marginTop: 8 }} />
            )}
            <Divider style={{ margin: "12px 0" }} />
            <Space>
              <AntdButton type="primary" size="small" onClick={() => confirm()}
                style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>Apply</AntdButton>
              <AntdButton size="small" onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>Reset</AntdButton>
            </Space>
          </div>
        );
      },
      onFilter: (value, record) => !value || dayjs(record.validTill).format("YYYY-MM-DD") === value,
    },
    totalItems: {
      key: "totalItems", title: "Total Items", dataIndex: "totalItems", width: 120, align: "center",
    },
    qtyUnit: {
  key: "qtyUnit", title: "Qty & Unit",
  render: (_, record) => {
    const items = record.items || record.quotationItems || [];
    if (items.length > 0) {
      return (
        <Space direction="vertical" size={0}>
          {items.map((item, idx) => (
            <span key={idx} style={{ fontSize: 12 }}>
              {getDisplayQty(item)} {item.unitName || ""}
            </span>
          ))}
        </Space>
      );
    }
    return "-";
  },
},
    total: {
      key: "total", title: "Total Amount", dataIndex: "total", width: 150,
      render: (amount) => `₹${parseFloat(amount || 0).toFixed(2)}`,
    },
    quotationStatusId: {
  key: "quotationStatusId",
  title: "Status",
  dataIndex: "quotationStatusId",
  width: 160,
  render: (_, record) => {
    const status = statusList.find(
      (s) => s.quotationStatusId === record.quotationStatusId
    );
    return (
      <Tag color={getStatusColor(status?.statusName)}>
        {status?.statusName || "N/A"}
      </Tag>
    );
  },
},
    // quotationStatusId: {
    //   key: "quotationStatusId", title: "Status", dataIndex: "quotationStatusId", width: 160,
    //   render: (_, record) => (
    //     <Select
    //       value={record.quotationStatusId}
    //       style={{ width: "100%" }}
    //       loading={updatingQuotationId === record.quotationId}
    //       disabled={updatingQuotationId === record.quotationId}
    //       onChange={(value) => handleStatusChange(record.quotationId, value)}
    //     >
    //       {statusList.map((status) => (
    //         <Select.Option key={status.quotationStatusId} value={status.quotationStatusId}>
    //           {status.statusName}
    //         </Select.Option>
    //       ))}
    //     </Select>
    //   ),
    // },
//     quotationStatusId: {
//   key: "quotationStatusId",
//   title: "Status",
//   dataIndex: "quotationStatusId",
//   width: 160,
//   render: (_, record) => {
//     const status = statusList.find(
//       (s) => s.quotationStatusId === record.quotationStatusId
//     );

//     return (
//       <Tag color={getStatusColor(status?.statusName)}>
//         {status?.statusName || "N/A"}
//       </Tag>
//     );
//   },
// },
    actions: {
  key: "actions",
   title: (
    <span>
      <EllipsisOutlined style={{ marginRight: 6 }} />    </span>
  ),
  fixed: "right",
  render: (_, record) => {
    const isConverting = convertingQuotationId === record.quotationId;

    const items = [
      {
        key: "convertSO",
        icon: <SwapOutlined />,
        label: "Convert to Sales Order",
        onClick: () => handleConvertToSalesOrder(record),
        disabled: isConverting,
      },
      {
        key: "convertInvoice",
        icon: <SwapOutlined />,
        label: "Convert to Invoice",
        onClick: () => handleConvertToInvoice(record),
        disabled: isConverting,
      },
      {
        key: "print",
        icon: <PrinterOutlined />,
        label: "Print Quotation",
        onClick: () => handlePrint(record),
        disabled: isConverting,
      },
      {
        key: "edit",
        icon: <EditOutlined />,
        label: "Edit Quotation",
        onClick: () => handleEdit(record),
        disabled: isConverting,
      },
      // {
      //   type: "divider",
      // },
      // {
      //   key: "delete",
      //   icon: <DeleteOutlined />,
      //   label: (
      //     <Popconfirm
      //       title="Are you sure you want to delete this quotation?"
      //       onConfirm={() => handleDelete(record.quotationId)}
      //       okText="Yes"
      //       cancelText="No"
      //     >
      //       <span style={{ color: "red" }}>Delete</span>
      //     </Popconfirm>
      //   ),
      //   danger: true,
      //   disabled: isConverting,
      // },
    ];

    return (
      <Dropdown menu={{ items }} trigger={["click"]}>
        <AntdButton type="text" icon={<MoreOutlined />} />
      </Dropdown>
    );
  }
}
  };

  // ── No dynamic fields for quotations ─────────────────────────────────────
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
    moduleName:           "quotation",
    fieldNameToColumnKey: QUOTATION_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys:     QUOTATION_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields:        [],
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint:   "/QuotationFieldLayout/visibility",
       moveEndpoint: "/QuotationFieldLayout/move",
    // ── FIX: pass the label formatter so unknown fieldNames get readable labels ──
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
        title={`${proposalLabel} History`}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => {
          setSearchText(value);
          fetchQuotations(1, pagination.pageSize, value);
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
          // ── FIX: pass formatter so the popover renders readable labels ──
          labelFormatter={formatFieldLabel}
          onResetLayout={handleResetLayout}
        />
        <RefreshButton onRefresh={() => fetchQuotations(1, pagination.pageSize, searchText)} />

        </>
        }
        columns={columns}
        dataSource={filteredQuotations}
        loading={loading}
        rowKey="quotationId"
        pagination={{
          current:         pagination.current,
          pageSize:        pagination.pageSize,
          total:           pagination.total,
          pageSizeOptions: ["10", "20", "50", "100"],
          showSizeChanger: true,
          showTotal:       (total, range) => `${range[0]}–${range[1]} of ${total} ${proposalLabel.toLowerCase()}s`,
          onChange:        (page, pageSize) => fetchQuotations(page, pageSize, searchText),
          onShowSizeChange: (current, pageSize) => fetchQuotations(1, pageSize, searchText),
        }}
      />

      {/* =================== VIEW MODAL =================== */}
      <Modal
        title="Quotation Details"
        open={isViewModalOpen}
        onCancel={() => setIsViewModalOpen(false)}
        width={900}
        styles={{ body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" } }}
        footer={[
          <AntdButton key="close" onClick={() => setIsViewModalOpen(false)}>Close</AntdButton>,
          <AntdButton key="sales-order"
            style={{ backgroundColor: "#52c41a", borderColor: "#52c41a", color: "#fff" }}
            icon={<ShoppingCartOutlined />}
            onClick={() => { handleConvertToSalesOrder(viewQuotation); setIsViewModalOpen(false); }}
            loading={convertingQuotationId === viewQuotation?.quotationId}>
            Convert to Sales Order
          </AntdButton>,
          <AntdButton key="purchase-order"
            style={{ backgroundColor: "#0D5C63", borderColor: "#0D5C63", color: "#fff" }}
            onClick={() => { handleConvertToPurchaseOrder(viewQuotation); setIsViewModalOpen(false); }}>
            Convert to Purchase Order
          </AntdButton>,
          <AntdButton key="invoice" type="primary"
            onClick={() => { handleConvertToInvoice(viewQuotation); setIsViewModalOpen(false); }}>
            Convert to Invoice
          </AntdButton>,
        ]}
      >
        {viewQuotation && (
          <div>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Quotation Number">{viewQuotation.quotationNumber}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={getStatusColor(viewQuotation.quotationStatusName)}>
                  {viewQuotation.quotationStatusName || "Draft"}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Customer">{viewQuotation.contactName}</Descriptions.Item>
              <Descriptions.Item label="Quotation Date">{dayjs(viewQuotation.quotationDate).format("DD-MM-YYYY")}</Descriptions.Item>
              <Descriptions.Item label="Valid Till">
                {viewQuotation.validTill ? dayjs(viewQuotation.validTill).format("DD-MM-YYYY") : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Total Items">{viewQuotation.totalItems}</Descriptions.Item>
            </Descriptions>

            <Divider />
            <h4>Items</h4>
            <Table
              dataSource={viewQuotation.items || viewQuotation.quotationItems || []}
              pagination={false} bordered size="small"
              rowKey={(r) => r.quotationItemId || r.productId}
              columns={[
                { title: "Product",  dataIndex: "productName", key: "productName" },
                { title: "Quantity", dataIndex: "quantity",    key: "quantity",   align: "center" },
                { title: "Amount",   dataIndex: "amount",      key: "amount",     render: (amt) => `₹${parseFloat(amt || 0).toFixed(2)}` },
                { title: "CGST (%)", dataIndex: "cgst",        key: "cgst",       align: "center" },
                { title: "SGST (%)", dataIndex: "sgst",        key: "sgst",       align: "center" },
                {
                  title: "Total", key: "total",
                  render: (_, r) => {
                    const base = parseFloat(r.quantity || 0) * parseFloat(r.amount || 0);
                    const tax  = (base * (parseFloat(r.cgst || 0) + parseFloat(r.sgst || 0))) / 100;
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
                  <Descriptions.Item label="Sub Total">₹{parseFloat(viewQuotation.subTotal || 0).toFixed(2)}</Descriptions.Item>
                  <Descriptions.Item label="Discount">
                    {viewQuotation.discountType === "Percentage"
                      ? `${viewQuotation.discount}%`
                      : `₹${parseFloat(viewQuotation.discount || 0).toFixed(2)}`}
                  </Descriptions.Item>
                  <Descriptions.Item label="Tax (GST)">₹{parseFloat(viewQuotation.gst || 0).toFixed(2)}</Descriptions.Item>
                  <Descriptions.Item label="Grand Total">
                    <strong>₹{parseFloat(viewQuotation.total || 0).toFixed(2)}</strong>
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

export default QuotationHistory;