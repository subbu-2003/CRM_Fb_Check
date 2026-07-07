// import React, { useEffect, useState } from "react";
// import {
//   Space,
//   Popconfirm,
//   Modal,
//   Table,
//   Descriptions,
//   Divider,
//   Tag,
//   Row,
//   Col,
//   Button as AntdButton,
//   Input,
//   Radio,
//   DatePicker,
//   Menu,
//   Dropdown,
//   Select,
//   Form,
//   InputNumber,
//   Spin,
// } from "antd";
// import {
//   EyeOutlined,
//   EditOutlined,
//   PrinterOutlined,
//   DeleteOutlined,
//   FileTextOutlined,
//   SearchOutlined,
//   EllipsisOutlined,
//   DollarOutlined,
//   RollbackOutlined,
//   PlusOutlined,
//   MoreOutlined,
//   PlusCircleOutlined,
// } from "@ant-design/icons";
// import { useNavigate } from "react-router-dom";
// import instance from "../../Axios";
// import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastutils";
// import { printInvoice } from "../../utils/Printinvoice";
// import dayjs from "dayjs";
// import { SearchInput, DateFilter } from "../../utils/SearchInput";
// import useInvoiceStatusManager from "./useInvoiceStatusManager";
// import Main from "../../layout/Main";
// import useColumnOrder from "../SwapColumn/Usecolumnorder";
// import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";

// // ── Maps API fieldName → column key ──────────────────────────────────────────
// const INVOICE_FIELD_NAME_TO_COLUMN_KEY = {
//   InvoiceNumber:   "invoiceNumber",
//   InvoiceDate:     "invoiceDate",
//   ValidTill:       "validTill",
//   TotalItems:      "totalItems",
//   balanceAmount:   "balanceAmount",
//   paymentStatusName : "paymentStatusName",
//   QtyUnit:         "qtyUnit",
//   Total:           "total",
//   CustomerName:    "customerName",
//   SubTotal:        "subTotal",
//   Discount:        "discount",
//   DiscountType:    "discountType",
//   GST:             "gst",
//   ContactId:       "contactId",
//   IndustryId:      "industryId",
// };

// const INVOICE_STATIC_MIDDLE_KEYS = [
//   "invoiceNumber",
//   "customerName",
//   "invoiceDate",
//   "validTill",
//   "total",        // Total Amount
//    "balanceAmount", // Balance Amount — now last
//    "paymentStatusName",
//   "totalItems",   // Total Items
//   "qtyUnit",
// ];

// const STATIC_COLUMNS = [
//   { key: "sno",           label: "S.No",           alwaysVisible: true  },
//   { key: "invoiceNumber", label: "Invoice No.",     alwaysVisible: false },
//   { key: "customerName",  label: "Customer",        alwaysVisible: false },
//   { key: "invoiceDate",   label: "Invoice Date",    alwaysVisible: false },
//   { key: "validTill",     label: "Due Date",        alwaysVisible: false },
//   { key: "total",         label: "Total Amount",    alwaysVisible: false },
//   { key: "balanceAmount", label: "Balance Amount",  alwaysVisible: false },
//   { key: "paymentStatusName", label:"Payment Status", alwaysVisible: false},
//   { key: "totalItems",    label: "Total Items",     alwaysVisible: false },
//   { key: "qtyUnit",       label: "Qty & Unit",      alwaysVisible: false },
//   { key: "actions",       label: "Actions",         alwaysVisible: true  },
// ];

// const FIELD_DISPLAY_NAMES = {
//   IndustryId:    "Industry",
//   ContactId:     "Contact",
//   InvoiceNumber: "Invoice No.",
//   InvoiceDate:   "Invoice Date",
//   ValidTill:     "Due Date",
//   Balance :      "Balance Amount",
//   TotalItems:    "Total Items",
//   Total:         "Total Amount",
//   SubTotal:      "Sub Total",
//   Discount:      "Discount",
//   DiscountType:  "Discount Type",
//   GST:           "GST",
//   QtyUnit:       "Qty & Unit",
//   CustomerName:  "Customer",
// };

// const formatFieldLabel = (fieldName = "") => {
//   if (FIELD_DISPLAY_NAMES[fieldName]) return FIELD_DISPLAY_NAMES[fieldName];
//   const columnKey = INVOICE_FIELD_NAME_TO_COLUMN_KEY[fieldName];
//   if (columnKey) {
//     const staticCol = STATIC_COLUMNS.find((c) => c.key === columnKey);
//     if (staticCol) return staticCol.label;
//   }
//   return fieldName
//     .replace(/([A-Z])/g, " $1")
//     .replace(/(\d+)/g, " $1")
//     .trim()
//     .replace(/^./, (c) => c.toUpperCase());
// };

// const getDisplayQty = (item, resolvedPerUnit = null) => {
//   const unitName = (item.unitName || "").toLowerCase().trim();
//   const perUnit  = resolvedPerUnit !== null
//     ? parseFloat(resolvedPerUnit || 0)
//     : parseFloat(item.perUnitQuantity || 0);
//   const rawQty   = parseFloat(item.quantity || 0);
//   const isPiece  =
//     unitName === "piece" || unitName === "pieces" || unitName === "pcs" || perUnit === 0;
//   return isPiece ? rawQty : Math.floor(rawQty / perUnit);
// };

// const InvoiceHistory = () => {
//   const [invoiceHistory, setInvoiceHistory]   = useState([]);
//   const [loading, setLoading]                 = useState(false);
//   const [searchText, setSearchText]           = useState("");
//   const [selectedDate, setSelectedDate]       = useState(null);
//   const [viewInvoice, setViewInvoice]         = useState(null);
//   const [isViewModalOpen, setIsViewModalOpen] = useState(false);
//   const [pagination, setPagination]           = useState({ current: 1, pageSize: 10, total: 0 });

//   // ── Damage & Return state ────────────────────────────────────────
//   const [isReturnModalOpen, setIsReturnModalOpen]       = useState(false);
//   const [returnRecord, setReturnRecord]                 = useState(null);
//   const [returnLoading, setReturnLoading]               = useState(false);
//   const [returnDetailsLoading, setReturnDetailsLoading] = useState(false);
//   const [returnForm] = Form.useForm();

//   // ── Credit / Cash Settlement state ──────────────────────────────
//   const [settlementType, setSettlementType]     = useState("credit"); // "credit" | "cash"
//   const [settlementAmount, setSettlementAmount] = useState(0);

//   // ── Column visibility states ──────────────────────────────────────────────
//   const [visibleColumns, setVisibleColumns] = useState(
//     STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
//   );
//   const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

//   const navigate   = useNavigate();
//   const industryId = Number(localStorage.getItem("industryId")) || 1;
//   const createdBy  = Number(localStorage.getItem("employeeId")) || 0;

//   const { invoiceStatuses, updatingId, updateInvoiceStatus } =
//     useInvoiceStatusManager(industryId);

//   /* ================= FETCH INVOICES ================= */
//   const fetchInvoices = async (page = 1, pageSize = 10, search = "") => {
//   setLoading(true);
//   try {
//     const query = new URLSearchParams({ pageNumber: page, pageSize });
//     if (search.trim()) query.append("keyword", search.trim());

//     const response = await instance.get(
//       `/Invoice/paged?industryId=${industryId}&${query.toString()}`
//     );

//     const data = response.data?.data || [];
//     const total = response.data?.totalCount || data.length;

//     setInvoiceHistory(data);
//     setPagination({ current: page, pageSize, total });

//   } catch (error) {
//     // showErrorToast("Failed to fetch Invoice History");
//   } finally {
//     setLoading(false);
//   }
// };
//   useEffect(() => {
//     fetchInvoices();
//     fetchColumnOrder();
//   }, []);

//   /* ================= FILTERED INVOICES ================= */
//   const filteredInvoices = invoiceHistory.filter((item) => {
//     const searchMatch =
//       !searchText ||
//       item.invoiceNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.customerName?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.statusName?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.phoneNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.city?.toLowerCase().includes(searchText.toLowerCase());

//     const dateMatch =
//       !selectedDate || dayjs(item.invoiceDate).isSame(selectedDate, "day");

//     return searchMatch && dateMatch;
//   });

//   /* ================= VIEW INVOICE ================= */
//   const handleView = async (invoiceId) => {
//     try {
//       setLoading(true);
//       const { data } = await instance.get(`/Invoice/${invoiceId}`);
//       setViewInvoice(data);
//       setIsViewModalOpen(true);
//     } catch {
//       showWarningToast("Failed to load invoice.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   /* ================= EDIT INVOICE ================= */
//   const handleEdit = (record) => {
//     if (!record?.invoiceId) { showErrorToast("No Invoice ID found"); return; }
//     navigate("/app/sales/sales-invoices", {
//       state: { currentMode: "edit", invoiceId: record.invoiceId },
//     });
//   };

//   /* ================= PRINT INVOICE ================= */
//   const handlePrint = async (record) => {
//     try {
//       setLoading(true);
//       const { data }  = await instance.get(`/Invoice/${record.invoiceId}`);
//       const invoice   = Array.isArray(data) ? data[0] : data;
//       const invoiceItems = invoice.invoiceItems || invoice.items || [];
//       const hasGST       = invoiceItems.some(
//         (item) => Number(item.cgst) > 0 || Number(item.sgst) > 0
//       );
//       const hasDiscount   = !!(invoice.discount && invoice.discount > 0);
//       const savedRoundOff = Number(invoice.roundOff ?? 0);
//       const hasRoundOff   = !isNaN(savedRoundOff) && savedRoundOff !== 0;

//       const resolvedItems = await Promise.all(
//         invoiceItems.map(async (item) => {
//           const unitName = (item.unitName || "").toLowerCase().trim();
//           const isPiece  =
//             unitName === "piece" || unitName === "pieces" || unitName === "pcs";
//           if (isPiece) return { ...item, _resolvedPerUnit: 0 };
//           if (item.productId && item.batchNumber) {
//             try {
//               const { data: stockData } = await instance.get(
//                 `/Productbatch/product-stock/${item.productId}`
//               );
//               const summary    = stockData?.stockSummary || [];
//               const batchList  = stockData?.batchList    || [];
//               const batchIndex = batchList.findIndex(
//                 (b) => b.batchNumber === item.batchNumber
//               );
//               if (batchIndex !== -1 && summary[batchIndex]?.perUnitQuantity > 0) {
//                 return { ...item, _resolvedPerUnit: summary[batchIndex].perUnitQuantity };
//               }
//             } catch (_) {}
//           }
//           return { ...item, _resolvedPerUnit: parseFloat(item.perUnitQuantity || 0) };
//         })
//       );

//       const remappedItems = resolvedItems.map((item) => ({
//         ...item,
//         quantity: getDisplayQty(item, item._resolvedPerUnit),
//       }));

//       const subtotal           = Number(invoice.subTotal || 0);
//       const discountAmount     = hasDiscount ? Number(invoice.discount || 0) : 0;
//       const discountedSubtotal = subtotal - discountAmount;
//       const remappedBase       = remappedItems.reduce(
//         (acc, item) => acc + parseFloat(item.quantity) * parseFloat(item.amount || 0),
//         0
//       );
//       const cgstTotal = hasGST
//         ? remappedItems.reduce((acc, item) => {
//             const base  = parseFloat(item.quantity) * parseFloat(item.amount || 0);
//             const ratio = remappedBase > 0 ? base / remappedBase : 0;
//             return acc + (discountedSubtotal * ratio * parseFloat(item.cgst || 0)) / 100;
//           }, 0)
//         : 0;
//       const sgstTotal = hasGST
//         ? remappedItems.reduce((acc, item) => {
//             const base  = parseFloat(item.quantity) * parseFloat(item.amount || 0);
//             const ratio = remappedBase > 0 ? base / remappedBase : 0;
//             return acc + (discountedSubtotal * ratio * parseFloat(item.sgst || 0)) / 100;
//           }, 0)
//         : 0;
//       const totalTax       = cgstTotal + sgstTotal;
//       const rawGrandTotal  = discountedSubtotal + totalTax;
//       const roundOffAmount = hasRoundOff ? Math.round(rawGrandTotal) - rawGrandTotal : 0;
//       const grandTotal     = Number(invoice.total || rawGrandTotal + roundOffAmount);

//       printInvoice({
//         invoice: { ...invoice, invoiceItems: remappedItems },
//         applyGST:      hasGST,
//         applyDiscount: hasDiscount,
//         applyRoundOff: hasRoundOff,
//         discount:      invoice.discount || 0,
//         discountType:  invoice.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount",
//         totals: { subtotal, cgstTotal, sgstTotal, totalTax, discount: discountAmount, roundOffAmount, grandTotal },
//       });
//     } catch {
//       showErrorToast("Failed to print invoice");
//     } finally {
//       setLoading(false);
//     }
//   };

//   /* ================= DELETE INVOICE ================= */
//   const handleDelete = async (invoiceId) => {
//     try {
//       await instance.delete(`/Invoice/${invoiceId}`);
//       showSuccessToast("Invoice deleted successfully");
//       fetchInvoices(pagination.current, pagination.pageSize, searchText);
//     } catch {
//       showErrorToast("Failed to delete invoice");
//     }
//   };

//   /* ================= RECORD PAYMENT ================= */
//   const handleRecordPayment = (record) => {
//     showSuccessToast(`Recording payment for Invoice ${record.invoiceNumber}`);
//   };

//   /* ================= OPEN RETURN MODAL ================= */
//   const handleOpenReturn = async (record) => {
//     setReturnRecord(null);
//     setReturnDetailsLoading(true);
//     setIsReturnModalOpen(true);
//     setSettlementType("credit");
//     setSettlementAmount(0);
//     try {
//       const { data }   = await instance.get(`/Invoice/${record.invoiceId}`);
//       const fullRecord = Array.isArray(data) ? data[0] : data;
//       setReturnRecord(fullRecord);
//     } catch {
//       showErrorToast("Failed to load invoice details for return");
//       setIsReturnModalOpen(false);
//     } finally {
//       setReturnDetailsLoading(false);
//     }
//   };

//   /* ================= SUBMIT RETURN ================= */
//   const handleReturnSubmit = async (values) => {
//     try {
//       setReturnLoading(true);
//       const orderItems = returnRecord.invoiceItems || returnRecord.items || [];

//       // ── existing return stock requests ──────────────────────────────────
//       const requests = values.items.map((item) => {
//         const matchedDetail = orderItems.find((d) => d.productId === item.productId);
//         const unitPerQty    = parseFloat(matchedDetail?.unitPerQty || matchedDetail?.perUnitQuantity || 0);
//         const matchedUnit   = (matchedDetail?.unitName || "").toLowerCase().trim();
//         const isPiece       =
//           matchedUnit === "piece" || matchedUnit === "pieces" || matchedUnit === "pcs" || unitPerQty === 0;
//         const pieceQuantity = isPiece ? item.quantity : item.quantity * unitPerQty;
//         const payload = {
//           returnId:       0,
//           productId:      item.productId,
//           industryId,
//           quantity:       pieceQuantity,
//           returnType:     "SalesReturn",
//           relatedId:      matchedDetail?.invoiceItemId || matchedDetail?.id || 0,
//           reason:         item.reason,
//           createdBy,
//           createdAt:      new Date().toISOString(),
//           productBatchId: item.productBatchId || 0,
//         };
//         return instance.post("/damageorreturnstock", payload);
//       });
//       await Promise.all(requests);

//       // ── NEW: post credit / cash settlement ──────────────────────────────
//       const creditPayload = {
//         industryId,
//         contactId:  returnRecord.contactId || 0,
//         invoiceId:  returnRecord.invoiceId,
//         amount:     parseFloat(settlementAmount) || 0,
//         creditType: settlementType === "cash" ? "Cash" : "Credit",
//         returnType: "SalesReturn",
//         reason:     (values.items || []).map((i) => i.reason).filter(Boolean).join("; "),
//         status:     "",   // service sets this from CreditType
//         createdBy,
//       };
//       await instance.post("/CustomerCredit", creditPayload);

//       showSuccessToast(
//         settlementType === "cash"
//           ? "Sales return submitted & cash refund recorded"
//           : "Sales return submitted & credit note created"
//       );
//       setIsReturnModalOpen(false);
//       returnForm.resetFields();
//       setSettlementType("credit");
//       setSettlementAmount(0);
//     } catch(error){
//       showErrorToast("Failed to submit sales return");
//       console.log(error.response);
//     } finally {
//       setReturnLoading(false);
//     }
//   };

//   /* ================= CLOSE RETURN MODAL ================= */
//   const handleCloseReturnModal = () => {
//     setIsReturnModalOpen(false);
//     setReturnRecord(null);
//     returnForm.resetFields();
//     setSettlementType("credit");
//     setSettlementAmount(0);
//   };

//   /* ================= STATUS COLOR ================= */
//   const getStatusColor = (status) => {
//     const statusMap = {
//       draft: "default", sent: "processing", paid: "success",
//       partial: "warning", overdue: "error", cancelled: "default",
//     };
//     return statusMap[status?.toLowerCase()] || "default";
//   };

//   /* ================= allColumnsMap for useColumnOrder ================= */
//   const allColumnsMap = {
//     sno: {
//       key: "sno", title: "S.No", width: 40, align: "center",
//       render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
//     },
//     invoiceNumber: {
//       key: "invoiceNumber", title: "Invoice No.", dataIndex: "invoiceNumber",
//       filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
//         <div style={{ padding: 8 }}>
//           <Input
//             placeholder="Search Invoice No"
//             value={selectedKeys[0]}
//             onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
//             onPressEnter={() => confirm()}
//             style={{ marginBottom: 8, display: "block" }}
//           />
//           <Space>
//             <AntdButton type="primary" size="small" onClick={() => confirm()}
//               style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>
//               Search
//             </AntdButton>
//             <AntdButton size="small" onClick={() => { clearFilters(); confirm(); }}>Reset</AntdButton>
//           </Space>
//         </div>
//       ),
//       filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
//       onFilter: (value, record) =>
//         record.invoiceNumber?.toString().toLowerCase().includes(value.toLowerCase()),
//     },
//     customerName: {
//       key: "customerName", title: "Customer", dataIndex: "customerName",
//       filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
//       onFilter: (value, record) =>
//         record.customerName?.toString().toLowerCase().includes(value.toLowerCase()),
//     },
//     invoiceDate: {
//       key: "invoiceDate", title: "Invoice Date", dataIndex: "invoiceDate",
//       render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
//       filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
//         const [filterType, setFilterType] = useState("all");
//         const [customDate, setCustomDate] = useState(null);
//         useEffect(() => {
//           if (filterType === "today")          setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
//           else if (filterType === "yesterday") setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
//           else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
//           else setSelectedKeys([]);
//         }, [filterType, customDate]);
//         return (
//           <div style={{ padding: 12, width: 220 }}>
//             <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}
//               style={{ display: "flex", flexDirection: "column", gap: 6 }}>
//               <Radio value="all">All</Radio>
//               <Radio value="today">Today</Radio>
//               <Radio value="yesterday">Yesterday</Radio>
//               <Radio value="custom">Custom</Radio>
//             </Radio.Group>
//             {filterType === "custom" && (
//               <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD"
//                 style={{ width: "100%", marginTop: 8 }} />
//             )}
//             <Divider style={{ margin: "12px 0" }} />
//             <Space>
//               <AntdButton type="primary" size="small" onClick={() => confirm()}
//                 style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>Apply</AntdButton>
//               <AntdButton size="small" onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>Reset</AntdButton>
//             </Space>
//           </div>
//         );
//       },
//       onFilter: (value, record) => !value || dayjs(record.invoiceDate).format("YYYY-MM-DD") === value,
//     },
//     validTill: {
//       key: "validTill", title: "Due Date", dataIndex: "validTill",
//       render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
//       filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
//         const [filterType, setFilterType] = useState("all");
//         const [customDate, setCustomDate] = useState(null);
//         useEffect(() => {
//           if (filterType === "today")          setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
//           else if (filterType === "yesterday") setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
//           else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
//           else setSelectedKeys([]);
//         }, [filterType, customDate]);
//         return (
//           <div style={{ padding: 12, width: 220 }}>
//             <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}
//               style={{ display: "flex", flexDirection: "column", gap: 6 }}>
//               <Radio value="all">All</Radio>
//               <Radio value="today">Today</Radio>
//               <Radio value="yesterday">Yesterday</Radio>
//               <Radio value="custom">Custom</Radio>
//             </Radio.Group>
//             {filterType === "custom" && (
//               <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD"
//                 style={{ width: "100%", marginTop: 8 }} />
//             )}
//             <Divider style={{ margin: "12px 0" }} />
//             <Space>
//               <AntdButton type="primary" size="small" onClick={() => confirm()}
//                 style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>Apply</AntdButton>
//               <AntdButton size="small" onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>Reset</AntdButton>
//             </Space>
//           </div>
//         );
//       },
//       onFilter: (value, record) => !value || dayjs(record.validTill).format("YYYY-MM-DD") === value,
//     },
//     totalItems: {
//       key: "totalItems", title: "Total Items", dataIndex: "totalItems", align: "center",
//     },

//     qtyUnit: {
//       key: "qtyUnit", title: "Qty & Unit",
//       render: (_, record) => {
//         const items = record.invoiceItems || record.items || [];
//         if (items.length > 0) {
//           return (
//             <Space direction="vertical" size={0}>
//               {items.map((item, idx) => (
//                 <span key={idx} style={{ fontSize: 12 }}>
//                   {getDisplayQty(item)} {item.unitName || ""}
//                 </span>
//               ))}
//             </Space>
//           );
//         }
//         return "-";
//       },
//     },
//     total: {
//       key: "total", title: "Total Amt", dataIndex: "total", 
//       render: (amount) => `₹${parseFloat(amount || 0).toFixed(2)}`,
//     },
//       balanceAmount: {
//   key: "balanceAmount", 
//   title: "Balance Due", 
//   dataIndex: "balanceAmount", 
//   align: "center",
//   render: (amount) => {
//     const val = parseFloat(amount || 0);
//     return (
//       <span style={{ 
//         color: val > 0 ? "#cf1322" : "#389e0d", 
//         fontWeight: val > 0 ? 600 : 400 
//       }}>
//         ₹{val.toFixed(2)}
//       </span>
//     );
//   },
// },

// paymentStatusName: {
//   key: "paymentStatusName",
//   title: "Payment Status",
//   dataIndex: "paymentStatusName",
//   align: "center",
//   render: (status) => {
//     let color = "#595959";

//     if (!status) return "-";

//     switch (status.toLowerCase()) {
//       case "paid":
//         color = "#389e0d"; // green
//         break;
//       case "pending":
//         color = "#cf1322"; // red
//         break;
//       case "partial paid":
//         color = "#fa8c16"; // orange
//         break;
//       case "overdue":
//         color = "#d4380d"; // dark red
//         break;
//       default:
//         color = "#595959";
//     }

//     return (
//       <span style={{ color, fontWeight: 600 }}>
//         {status}
//       </span>
//     );
//   },
// },
//     actions: {
//       key: "actions",
//       title: (
//         <span>
//           <EllipsisOutlined style={{ marginRight: 6 }} />
//         </span>
//       ),
//       fixed: "right",
//       render: (_, record) => {
//         const items = [
//           {
//             key: "print",
//             icon: <PrinterOutlined />,
//             label: "Print Invoice",
//             onClick: () => handlePrint(record),
//           },
//           ...(record.paymentStatusName?.toLowerCase() !== "paid"
//           ? [
//               {
//                 key: "edit",
//                 icon: <EditOutlined />,
//                 label: "Edit Invoice",
//                 onClick: () => handleEdit(record),
//               },
//             ]
//           : []),
//             ...(record.paymentStatusName?.toLowerCase() === "paid"
//     ? [
//         {
//           key: "return",
//           icon: <RollbackOutlined />,
//           label: "Damage and Return",
//           onClick: () => handleOpenReturn(record),
//         },
//       ]
//     : []),
//         // { type: "divider" },
//         ];

//         return (
//           <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
//             <AntdButton type="text" icon={<MoreOutlined />} title="Actions" />
//           </Dropdown>
//         );
//       },
//     },
//   };

//   const dynamicColumnsMap = {};

//   /* ================= useColumnOrder hook ================= */
//   const {
//     fetchColumnOrder,
//     moveColumn,
//     dragItem,
//     dragOver,
//     buildOrderedColumns,
//     buildDraggableItems,
//     updateVisibility,
//   } = useColumnOrder({
//     industryId,
//     moduleName:           "invoice",
//     fieldNameToColumnKey: INVOICE_FIELD_NAME_TO_COLUMN_KEY,
//     staticMiddleKeys:     INVOICE_STATIC_MIDDLE_KEYS,
//     allColumnsMap,
//     dynamicColumnsMap,
//     dynamicFields:        [],
//     visibleColumns,
//     dynamicVisibleColumns,
//     setVisibleColumns,
//     setDynamicVisibleColumns,
//     visibilityEndpoint:   "/InvoiceFieldLayout/visibility",
//     moveEndpoint:         "/InvoiceFieldLayout/move",
//     labelFormatter:       formatFieldLabel,
//   });

//   const draggableItems = buildDraggableItems(STATIC_COLUMNS);
//   const columns        = buildOrderedColumns();

//   /* ================= RENDER ================= */
//   return (
//     <>
//       {/* ── Column settings gear ── */}
//       {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>

//       </div> */}

//       <Main
//         title="Invoice History"
//         showSearch
//         searchValue={searchText}
//         onSearchChange={(value) => {
//           setSearchText(value);
//           fetchInvoices(1, pagination.pageSize, value);
//         }}
//         extraActions={
//           <>
//           <DateFilter
//             value={selectedDate}
//             allowClear
//             onChange={(date) => {
//               setSelectedDate(date);
//               setPagination((p) => ({ ...p, current: 1 }));
//             }}
//             style={{ width: 150 }}
//             format="DD-MM-YYYY"
//           />

//            <ColumnSettingsPopover
//           draggableItems={draggableItems}
//           staticColumns={STATIC_COLUMNS}
//           visibleColumns={visibleColumns}
//           onVisibilityApiCall={updateVisibility}
//           dynamicVisibleColumns={dynamicVisibleColumns}
//           onVisibilityChange={(key, checked, isDynamic) => {
//             if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
//             else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
//           }}
//           dragItem={dragItem}
//           dragOver={dragOver}
//           onMoveColumn={moveColumn}
//           labelFormatter={formatFieldLabel}
//         />

//           </>
//         }
//         columns={columns}
//         dataSource={filteredInvoices}
//         loading={loading}
//         rowKey="invoiceId"
//         pagination={{
//           current:         pagination.current,
//           pageSize:        pagination.pageSize,
//           total:           pagination.total,
//           pageSizeOptions: ["10", "20", "50", "100"],
//           showSizeChanger: true,
//           showTotal:       (total, range) => `${range[0]}–${range[1]} of ${total} invoices`,
//           onChange:        (page, pageSize) => fetchInvoices(page, pageSize, searchText),
//         }}
//       />

//       {/* =================== VIEW MODAL =================== */}
//       <Modal
//         title="Invoice Details"
//         open={isViewModalOpen}
//         onCancel={() => setIsViewModalOpen(false)}
//         width={900}
//         footer={[
//           <AntdButton key="close" onClick={() => setIsViewModalOpen(false)}>Close</AntdButton>,
//           <AntdButton key="payment"
//             style={{ backgroundColor: "#0D5C63", borderColor: "#0D5C63", color: "#fff" }}
//             onClick={() => { handleRecordPayment(viewInvoice); setIsViewModalOpen(false); }}>
//             Record Payment
//           </AntdButton>,
//           <AntdButton key="print" type="primary" onClick={() => handlePrint(viewInvoice)}>
//             Print Invoice
//           </AntdButton>,
//         ]}
//       >
//         {viewInvoice && (
//           <div>
//             <Descriptions bordered column={2} size="small">
//               <Descriptions.Item label="Invoice Number">{viewInvoice.invoiceNumber}</Descriptions.Item>
//               <Descriptions.Item label="Status">
//                 <Tag color={getStatusColor(viewInvoice.invoiceStatusName)}>
//                   {viewInvoice.invoiceStatusName || "Draft"}
//                 </Tag>
//               </Descriptions.Item>
//               <Descriptions.Item label="Customer">{viewInvoice.contactName}</Descriptions.Item>
//               <Descriptions.Item label="Invoice Date">
//                 {dayjs(viewInvoice.invoiceDate).format("DD-MM-YYYY")}
//               </Descriptions.Item>
//               <Descriptions.Item label="Due Date">
//                 {viewInvoice.dueDate ? dayjs(viewInvoice.dueDate).format("DD-MM-YYYY") : "-"}
//               </Descriptions.Item>
//               <Descriptions.Item label="Total Items">{viewInvoice.totalItems}</Descriptions.Item>
//             </Descriptions>

//             <Divider />
//             <h4>Items</h4>
//             <Table
//               dataSource={viewInvoice.invoiceItems || viewInvoice.items || []}
//               pagination={false} bordered size="small"
//               rowKey={(record) => record.invoiceItemId || record.productId}
//               columns={[
//                 { title: "Product",  dataIndex: "productName", key: "productName" },
//                 { title: "Quantity", key: "quantity", align: "center",
//                   render: (_, record) => `${getDisplayQty(record)} ${record.unitName || ""}` },
//                 { title: "Amount",   dataIndex: "amount", key: "amount",
//                   render: (amt) => `₹${parseFloat(amt || 0).toFixed(2)}` },
//                 { title: "CGST (%)", dataIndex: "cgst", key: "cgst", align: "center" },
//                 { title: "SGST (%)", dataIndex: "sgst", key: "sgst", align: "center" },
//                 { title: "Total", key: "total",
//                   render: (_, record) => {
//                     const qty  = getDisplayQty(record);
//                     const amt  = parseFloat(record.amount || 0);
//                     const base = qty * amt;
//                     const tax  = (base * (parseFloat(record.cgst || 0) + parseFloat(record.sgst || 0))) / 100;
//                     return `₹${(base + tax).toFixed(2)}`;
//                   },
//                 },
//               ]}
//               locale={{ emptyText: "No Items" }}
//             />

//             <Divider />
//             <Row justify="end">
//               <Col span={10}>
//                 <Descriptions bordered column={1} size="small">
//                   <Descriptions.Item label="Sub Total">₹{parseFloat(viewInvoice.subTotal || 0).toFixed(2)}</Descriptions.Item>
//                   <Descriptions.Item label="Discount">
//                     {viewInvoice.discountType === "Percentage"
//                       ? `${viewInvoice.discount}%`
//                       : `₹${parseFloat(viewInvoice.discount || 0).toFixed(2)}`}
//                   </Descriptions.Item>
//                   <Descriptions.Item label="Tax (GST)">₹{parseFloat(viewInvoice.gst || 0).toFixed(2)}</Descriptions.Item>
//                   <Descriptions.Item label="Grand Total">
//                     <strong>₹{parseFloat(viewInvoice.total || 0).toFixed(2)}</strong>
//                   </Descriptions.Item>
//                 </Descriptions>
//               </Col>
//             </Row>
//           </div>
//         )}
//       </Modal>

//       {/* =================== INVOICE DAMAGE & RETURN MODAL =================== */}
//       <Modal
//         title={
//           <Space>
//             <span>Invoice Damage and Return</span>
//             {returnRecord && <Tag color="blue">{returnRecord.invoiceNumber}</Tag>}
//           </Space>
//         }
//         open={isReturnModalOpen}
//         onCancel={handleCloseReturnModal}
//         width={860}
//         footer={null}
//         destroyOnClose
//       >
//         {returnDetailsLoading ? (
//           <div style={{ textAlign: "center", padding: "40px" }}>
//             <Spin size="large" />
//             <p style={{ marginTop: 12 }}>Loading invoice details...</p>
//           </div>
//         ) : returnRecord ? (
//           <div>
//             {/* ── Invoice meta ── */}
//             <div style={{ display: "flex", gap: "20px", marginBottom: 8 }}>
//               <span>
//                 <strong>Invoice Date:</strong>{" "}
//                 {dayjs(returnRecord.invoiceDate).format("DD/MM/YYYY")}
//               </span>
//               <span>
//                 <strong>Customer:</strong>{" "}
//                 {returnRecord.contactName || returnRecord.customerName || "N/A"}
//               </span>
//             </div>

//             {/* ── Items table ── */}
//             <h4 style={{ marginTop: 10 }}>Items</h4>
//             <Table
//               dataSource={returnRecord.invoiceItems || returnRecord.items || []}
//               rowKey={(r) => r.invoiceItemId || r.productId}
//               className="custom-table"
//               pagination={false}
//               size="small"
//               columns={[
//                 { title: "Item Name", key: "productName",
//                   render: (_, record) => record.productName || record.names?.productName || "-" },
//                 { title: "Unit", key: "unitName",
//                   render: (_, record) => record.unitName || record.names?.unitName || "-" },
//                 { title: "Quantity", dataIndex: "quantity",
//                   render: (_, record) => getDisplayQty(record) },
//                 // { title: "Batch No", dataIndex: "batchNumber", render: (v) => v || "-" },
//                 { title: "Unit Price",   dataIndex: "amount",
//                   render: (v) => `₹${parseFloat(v || 0).toFixed(2)}` },

//                    {
//                     title: "Total Amount",
//                     key: "totalAmount",
//                     align: "right",
//                     render: (_, record) => {
//                       const qty = getDisplayQty(record);
//                       const unitPrice = parseFloat(record.amount || 0);
//                       const total = qty * unitPrice;
//                       return (
//                         <strong style={{ color: "#0D5C63" }}>
//                           ₹{total.toFixed(2)}
//                         </strong>
//                       );
//                     },
//                   },
//               ]}
//             />

//             {/* ── Return form ── */}
//               <Form
//               form={returnForm}
//               layout="vertical"
//               style={{ marginTop: 20 }}
//               onFinish={handleReturnSubmit}
//               onValuesChange={() => {
//                 const formItems  = returnForm.getFieldValue("items") || [];
//                 const orderItems = returnRecord?.invoiceItems || returnRecord?.items || [];
//                 const total = formItems.reduce((sum, item) => {
//                   if (!item?.productId || !item?.quantity) return sum;
//                   const matched = orderItems.find((d) => d.productId === item.productId);
//                   return sum + (parseFloat(matched?.amount || 0) * parseFloat(item.quantity || 0));
//                 }, 0);
//                 setSettlementAmount(parseFloat(total.toFixed(2)));
//               }}
// >
//               <Form.List name="items">
//                 {(fields, { add, remove }) => (
//                   <>
//                     {fields.map(({ key, name, ...restField }, index) => {
//                       const orderItems = returnRecord.invoiceItems || returnRecord.items || [];
//                       return (
//                         <Row gutter={16} key={key} align="middle">
//                           <Col span={7}>
//                             <Form.Item {...restField} name={[name, "productId"]} label="Item"
//                               rules={[{ required: true, message: "Please select an item" }]}>
//                               <Select
//                                 placeholder="Select Item"
//                                 style={{ width: "100%" }}
//                                 showSearch optionFilterProp="label" allowClear
//                                 onChange={async (val) => {
//                                   const detail = orderItems.find((d) => d.productId === val);
//                                   if (detail?.batchNumber) {
//                                     try {
//                                       const { data } = await instance.get(
//                                         `/Productbatch/batch/${detail.batchNumber}`
//                                       );
//                                       const batchId = Array.isArray(data)
//                                         ? data[0]?.productBatchId
//                                         : data?.productBatchId;
//                                       const items = returnForm.getFieldValue("items") || [];
//                                       items[name] = { ...items[name], productBatchId: batchId || 0 };
//                                       returnForm.setFieldsValue({ items });
//                                     } catch {
//                                       // silent
//                                     }
//                                   }
//                                 }}
//                                 options={orderItems
//                                   .filter((detail) => {
//                                     const otherSelectedIds = fields
//                                       .filter((_, i) => i !== index)
//                                       .map((f) => returnForm.getFieldValue(["items", f.name, "productId"]));
//                                     const currentValue = returnForm.getFieldValue(["items", name, "productId"]);
//                                     return !otherSelectedIds.includes(detail.productId) || detail.productId === currentValue;
//                                   })
//                                   .map((detail) => ({
//                                     value: detail.productId,
//                                     label: detail.productName || detail.names?.productName || `Product #${detail.productId}`,
//                                   }))}
//                               />
//                             </Form.Item>
//                           </Col>

//                           <Form.Item name={[name, "productBatchId"]} hidden>
//                             <InputNumber />
//                           </Form.Item>

//                           <Col span={6}>
//                             <Form.Item shouldUpdate noStyle>
//                               {() => {
//                                 const selectedId = returnForm.getFieldValue(["items", name, "productId"]);
//                                 const matched    = orderItems.find((d) => d.productId === selectedId);
//                                 const unitName   = matched?.unitName || matched?.names?.unitName || "";
//                                 const unitPerQty = parseFloat(matched?.unitPerQty || matched?.perUnitQuantity || 0);
//                                 const matchedUnitLower = unitName.toLowerCase().trim();
//                                 const isPiece =
//                                   matchedUnitLower === "piece" || matchedUnitLower === "pieces" ||
//                                   matchedUnitLower === "pcs"   || unitPerQty === 0;
//                                 const maxQty = matched
//                                   ? isPiece
//                                     ? parseFloat(matched.quantity || 0)
//                                     : Math.floor(parseFloat(matched.quantity || 0) / unitPerQty)
//                                   : Infinity;
//                                 return (
//                                   <Form.Item {...restField} name={[name, "quantity"]} label="Qty"
//                                     rules={[
//                                       { required: true, message: "Required" },
//                                       {
//                                         validator(_, value) {
//                                           if (!value || !matched || value <= maxQty) return Promise.resolve();
//                                           return Promise.reject(new Error(`Max ${maxQty} ${unitName || "units"}`));
//                                         },
//                                       },
//                                     ]}>
//                                     <Space.Compact style={{ width: "100%" }}>
//                                       <InputNumber style={{ width: "100%" }} min={1} placeholder="Qty" />
//                                       <Select value={unitName || "unit"} disabled style={{ width: 90 }}
//                                         options={[{ value: unitName || "unit", label: unitName || "unit" }]} />
//                                     </Space.Compact>
//                                   </Form.Item>
//                                 );
//                               }}
//                             </Form.Item>
//                           </Col>

//                           <Col span={7}>
//                             <Form.Item {...restField} name={[name, "reason"]} label="Reason"
//                               rules={[{ required: true, message: "Reason is required" }]}>
//                               <Input.TextArea rows={1} />
//                             </Form.Item>
//                           </Col>

//                           <Col span={4}>
//                             <Form.Item label=" ">
//                               <div style={{ display: "flex", gap: 8 }}>
//                                 <AntdButton type="dashed" onClick={() => remove(name)}
//                                   icon={<DeleteOutlined />}
//                                   style={{ border: "1px solid red", color: "red" }} />
//                                 {index === fields.length - 1 && (
//                                   <AntdButton type="dashed" onClick={() => add()}
//                                     icon={<PlusCircleOutlined />}
//                                     style={{ border: "1px solid green", color: "green" }} />
//                                 )}
//                               </div>
//                             </Form.Item>
//                           </Col>
//                         </Row>
//                       );
//                     })}

//                     {fields.length === 0 && (
//                       <Form.Item>
//                         <AntdButton onClick={() => add()} icon={<PlusCircleOutlined />}
//                           className="custom-btn" type="primary">
//                           Return Item
//                         </AntdButton>
//                       </Form.Item>
//                     )}
//                   </>
//                 )}
//               </Form.List>

//               {/* =================== CREDIT / CASH SETTLEMENT =================== */}
//               <Divider style={{ margin: "16px 0 12px" }}>
//                 <span style={{ fontSize: 13, color: "#888" }}>Settlement</span>
//               </Divider>

//               <Row gutter={16} align="middle">
//                 {/* Refund method toggle */}
//                 <Col span={10}>
//                   <Form.Item label="Refund method" style={{ marginBottom: 0 }}>
//                     <Radio.Group
//                       value={settlementType}
//                       onChange={(e) => setSettlementType(e.target.value)}
//                       optionType="button"
//                       buttonStyle="solid"
//                       size="small"
//                       options={[
//                         { label: "Credit note", value: "credit" },
//                         { label: "Cash refund",  value: "cash"   },
//                       ]}
//                     />
//                   </Form.Item>
//                 </Col>

//                 {/* Amount field */}
//                 <Col span={7}>
//                   <Form.Item label="Amount (₹)" style={{ marginBottom: 0 }}>
//                     <InputNumber
//                       style={{ width: "100%" }}
//                       min={0}
//                       precision={2}
//                       value={settlementAmount}
//                       onChange={(v) => setSettlementAmount(v || 0)}
//                       placeholder="0.00"
//                       prefix="₹"
//                     />
//                   </Form.Item>
//                 </Col>

//                 {/* Auto-fill helper */}


// <Col span={7}>
//   <Form.Item label=" " style={{ marginBottom: 0 }}>
//     <AntdButton
//       size="small"
//       type="dashed"
//       style={{ fontSize: 12 }}
//       onClick={() => {
//         const formItems  = returnForm.getFieldValue("items") || [];
//         const orderItems = returnRecord?.invoiceItems || returnRecord?.items || [];
//         const total = formItems.reduce((sum, item) => {
//           if (!item?.productId || !item?.quantity) return sum;
//           const matched = orderItems.find((d) => d.productId === item.productId);
//           return sum + (parseFloat(matched?.amount || 0) * parseFloat(item.quantity || 0));
//         }, 0);
//         setSettlementAmount(parseFloat(total.toFixed(2)));
//       }}
//     >
//       Auto-fill from items
//     </AntdButton>
//   </Form.Item>
// </Col>
//               </Row>

//               {/* Contextual hint banner */}
//               {settlementType === "credit" && (
//                 <div style={{
//                   marginTop: 10,
//                   padding: "8px 12px",
//                   background: "#e6f4ff",
//                   borderRadius: 6,
//                   fontSize: 12,
//                   color: "#0958d9",
//                   border: "1px solid #91caff",
//                 }}>
//                   A credit note of{" "}
//                   <strong>₹{parseFloat(settlementAmount || 0).toFixed(2)}</strong>{" "}
//                   will be added to this customer's account (status:{" "}
//                   <em>Pending</em> — can be used against future invoices).
//                 </div>
//               )}
//               {settlementType === "cash" && (
//                 <div style={{
//                   marginTop: 10,
//                   padding: "8px 12px",
//                   background: "#f6ffed",
//                   borderRadius: 6,
//                   fontSize: 12,
//                   color: "#389e0d",
//                   border: "1px solid #b7eb8f",
//                 }}>
//                   A cash refund of{" "}
//                   <strong>₹{parseFloat(settlementAmount || 0).toFixed(2)}</strong>{" "}
//                   will be recorded and marked <em>Settled</em> immediately.
//                 </div>
//               )}
//               {/* =================== END SETTLEMENT =================== */}

//               {/* Submit row */}
//               <Form.Item style={{ textAlign: "right", marginBottom: 0, marginTop: 16 }}>
//                 <Space>
//                   <AntdButton onClick={handleCloseReturnModal}>Cancel</AntdButton>
//                   <AntdButton type="primary" htmlType="submit" loading={returnLoading} className="custom-btn">
//                     Submit Return
//                   </AntdButton>
//                 </Space>
//               </Form.Item>
//             </Form>
//           </div>
//         ) : (
//           <p>Loading...</p>
//         )}
//       </Modal>
//     </>
//   );
// };

// export default InvoiceHistory;


// import React, { useEffect, useState } from "react";
// import {
//   Space,
//   Popconfirm,
//   Modal,
//   Table,
//   Descriptions,
//   Divider,
//   Tag,
//   Row,
//   Col,
//   Button as AntdButton,
//   Input,
//   Radio,
//   DatePicker,
//   Menu,
//   Dropdown,
//   Select,
//   Form,
//   InputNumber,
//   Spin,
// } from "antd";
// import {
//   EyeOutlined,
//   EditOutlined,
//   PrinterOutlined,
//   DeleteOutlined,
//   FileTextOutlined,
//   SearchOutlined,
//   EllipsisOutlined,
//   DollarOutlined,
//   RollbackOutlined,
//   PlusOutlined,
//   MoreOutlined,
//   PlusCircleOutlined,
// } from "@ant-design/icons";
// import { useNavigate } from "react-router-dom";
// import instance from "../../Axios";
// import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastutils";
// import { printInvoice } from "../../utils/Printinvoice";
// import dayjs from "dayjs";
// import { SearchInput, DateFilter } from "../../utils/SearchInput";
// import useInvoiceStatusManager from "./useInvoiceStatusManager";
// import Main from "../../layout/Main";
// import useColumnOrder from "../SwapColumn/Usecolumnorder";
// import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";

// // ── Maps API fieldName → column key ──────────────────────────────────────────
// const INVOICE_FIELD_NAME_TO_COLUMN_KEY = {
//   InvoiceNumber:   "invoiceNumber",
//   InvoiceDate:     "invoiceDate",
//   ValidTill:       "validTill",
//   TotalItems:      "totalItems",
//   balanceAmount:   "balanceAmount",
//   paymentStatusName : "paymentStatusName",
//   QtyUnit:         "qtyUnit",
//   Total:           "total",
//   CustomerName:    "customerName",
//   SubTotal:        "subTotal",
//   Discount:        "discount",
//   DiscountType:    "discountType",
//   GST:             "gst",
//   ContactId:       "contactId",
//   IndustryId:      "industryId",
// };

// const INVOICE_STATIC_MIDDLE_KEYS = [
//   "invoiceNumber",
//   "customerName",
//   "invoiceDate",
//   "validTill",
//   "total",        // Total Amount
//    "balanceAmount", // Balance Amount — now last
//    "paymentStatusName",
//   "totalItems",   // Total Items
//   "qtyUnit",
// ];

// const STATIC_COLUMNS = [
//   { key: "sno",           label: "S.No",           alwaysVisible: true  },
//   { key: "invoiceNumber", label: "Invoice No.",     alwaysVisible: false },
//   { key: "customerName",  label: "Customer",        alwaysVisible: false },
//   { key: "invoiceDate",   label: "Invoice Date",    alwaysVisible: false },
//   { key: "validTill",     label: "Due Date",        alwaysVisible: false },
//   { key: "total",         label: "Total Amount",    alwaysVisible: false },
//   { key: "balanceAmount", label: "Balance Amount",  alwaysVisible: false },
//   { key: "paymentStatusName", label:"Payment Status", alwaysVisible: false},
//   { key: "totalItems",    label: "Total Items",     alwaysVisible: false },
//   { key: "qtyUnit",       label: "Qty & Unit",      alwaysVisible: false },
//   { key: "actions",       label: "Actions",         alwaysVisible: true  },
// ];

// const FIELD_DISPLAY_NAMES = {
//   IndustryId:    "Industry",
//   ContactId:     "Contact",
//   InvoiceNumber: "Invoice No.",
//   InvoiceDate:   "Invoice Date",
//   ValidTill:     "Due Date",
//   Balance :      "Balance Amount",
//   TotalItems:    "Total Items",
//   Total:         "Total Amount",
//   SubTotal:      "Sub Total",
//   Discount:      "Discount",
//   DiscountType:  "Discount Type",
//   GST:           "GST",
//   QtyUnit:       "Qty & Unit",
//   CustomerName:  "Customer",
// };

// const formatFieldLabel = (fieldName = "") => {
//   if (FIELD_DISPLAY_NAMES[fieldName]) return FIELD_DISPLAY_NAMES[fieldName];
//   const columnKey = INVOICE_FIELD_NAME_TO_COLUMN_KEY[fieldName];
//   if (columnKey) {
//     const staticCol = STATIC_COLUMNS.find((c) => c.key === columnKey);
//     if (staticCol) return staticCol.label;
//   }
//   return fieldName
//     .replace(/([A-Z])/g, " $1")
//     .replace(/(\d+)/g, " $1")
//     .trim()
//     .replace(/^./, (c) => c.toUpperCase());
// };

// const getDisplayQty = (item, resolvedPerUnit = null) => {
//   const unitName = (item.unitName || "").toLowerCase().trim();
//   const perUnit  = resolvedPerUnit !== null
//     ? parseFloat(resolvedPerUnit || 0)
//     : parseFloat(item.perUnitQuantity || 0);
//   const rawQty   = parseFloat(item.quantity || 0);
//   const isPiece  =
//     unitName === "piece" || unitName === "pieces" || unitName === "pcs" || perUnit === 0;
//   return isPiece ? rawQty : Math.floor(rawQty / perUnit);
// };

// const InvoiceHistory = () => {
//   const [invoiceHistory, setInvoiceHistory]   = useState([]);
//   const [loading, setLoading]                 = useState(false);
//   const [searchText, setSearchText]           = useState("");
//   const [selectedDate, setSelectedDate]       = useState(null);
//   const [viewInvoice, setViewInvoice]         = useState(null);
//   const [isViewModalOpen, setIsViewModalOpen] = useState(false);
//   const [pagination, setPagination]           = useState({ current: 1, pageSize: 10, total: 0 });

//   // ── Damage & Return state ────────────────────────────────────────
//   const [isReturnModalOpen, setIsReturnModalOpen]       = useState(false);
//   const [returnRecord, setReturnRecord]                 = useState(null);
//   const [returnLoading, setReturnLoading]               = useState(false);
//   const [returnDetailsLoading, setReturnDetailsLoading] = useState(false);
//   const [returnForm] = Form.useForm();

//   // ── Credit / Cash Settlement state ──────────────────────────────
//   const [settlementType, setSettlementType]     = useState("credit"); // "credit" | "cash"
//   const [settlementAmount, setSettlementAmount] = useState(0);

//   // ── Column visibility states ──────────────────────────────────────────────
//   const [visibleColumns, setVisibleColumns] = useState(
//     STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
//   );
//   const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

//   const navigate   = useNavigate();
//   const industryId = Number(localStorage.getItem("industryId")) || 1;
//   const createdBy  = Number(localStorage.getItem("employeeId")) || 0;

//   const { invoiceStatuses, updatingId, updateInvoiceStatus } =
//     useInvoiceStatusManager(industryId);

//   /* ================= FETCH INVOICES ================= */
//   const fetchInvoices = async (page = 1, pageSize = 10, search = "") => {
//   setLoading(true);
//   try {
//     const query = new URLSearchParams({ pageNumber: page, pageSize });
//     if (search.trim()) query.append("keyword", search.trim());

//     const response = await instance.get(
//       `/Invoice/paged?industryId=${industryId}&${query.toString()}`
//     );

//     const data = response.data?.data || [];
//     const total = response.data?.totalCount || data.length;

//     setInvoiceHistory(data);
//     setPagination({ current: page, pageSize, total });

//   } catch (error) {
//     // showErrorToast("Failed to fetch Invoice History");
//   } finally {
//     setLoading(false);
//   }
// };
//   useEffect(() => {
//     fetchInvoices();
//     fetchColumnOrder();
//   }, []);

//   /* ================= FILTERED INVOICES ================= */
//   const filteredInvoices = invoiceHistory.filter((item) => {
//     const searchMatch =
//       !searchText ||
//       item.invoiceNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.customerName?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.statusName?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.phoneNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
//       item.city?.toLowerCase().includes(searchText.toLowerCase());

//     const dateMatch =
//       !selectedDate || dayjs(item.invoiceDate).isSame(selectedDate, "day");

//     return searchMatch && dateMatch;
//   });

//   /* ================= VIEW INVOICE ================= */
//   const handleView = async (invoiceId) => {
//     try {
//       setLoading(true);
//       const { data } = await instance.get(`/Invoice/${invoiceId}`);
//       setViewInvoice(data);
//       setIsViewModalOpen(true);
//     } catch {
//       showWarningToast("Failed to load invoice.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   /* ================= EDIT INVOICE ================= */
//   const handleEdit = (record) => {
//     if (!record?.invoiceId) { showErrorToast("No Invoice ID found"); return; }
//     navigate("/app/sales/sales-invoices", {
//       state: { currentMode: "edit", invoiceId: record.invoiceId },
//     });
//   };

//   /* ================= PRINT INVOICE ================= */
//   const handlePrint = async (record) => {
//     try {
//       setLoading(true);
//       const { data }  = await instance.get(`/Invoice/${record.invoiceId}`);
//       const invoice   = Array.isArray(data) ? data[0] : data;
//       const invoiceItems = invoice.invoiceItems || invoice.items || [];
//       const hasGST       = invoiceItems.some(
//         (item) => Number(item.cgst) > 0 || Number(item.sgst) > 0
//       );
//       const hasDiscount   = !!(invoice.discount && invoice.discount > 0);
//       const savedRoundOff = Number(invoice.roundOff ?? 0);
//       const hasRoundOff   = !isNaN(savedRoundOff) && savedRoundOff !== 0;

//       const resolvedItems = await Promise.all(
//         invoiceItems.map(async (item) => {
//           const unitName = (item.unitName || "").toLowerCase().trim();
//           const isPiece  =
//             unitName === "piece" || unitName === "pieces" || unitName === "pcs";
//           if (isPiece) return { ...item, _resolvedPerUnit: 0 };
//           if (item.productId && item.batchNumber) {
//             try {
//               const { data: stockData } = await instance.get(
//                 `/Productbatch/product-stock/${item.productId}`
//               );
//               const summary    = stockData?.stockSummary || [];
//               const batchList  = stockData?.batchList    || [];
//               const batchIndex = batchList.findIndex(
//                 (b) => b.batchNumber === item.batchNumber
//               );
//               if (batchIndex !== -1 && summary[batchIndex]?.perUnitQuantity > 0) {
//                 return { ...item, _resolvedPerUnit: summary[batchIndex].perUnitQuantity };
//               }
//             } catch (_) {}
//           }
//           return { ...item, _resolvedPerUnit: parseFloat(item.perUnitQuantity || 0) };
//         })
//       );

//       const remappedItems = resolvedItems.map((item) => ({
//         ...item,
//         quantity: getDisplayQty(item, item._resolvedPerUnit),
//       }));

//       const subtotal           = Number(invoice.subTotal || 0);
//       const discountAmount     = hasDiscount ? Number(invoice.discount || 0) : 0;
//       const discountedSubtotal = subtotal - discountAmount;
//       const remappedBase       = remappedItems.reduce(
//         (acc, item) => acc + parseFloat(item.quantity) * parseFloat(item.amount || 0),
//         0
//       );
//       const cgstTotal = hasGST
//         ? remappedItems.reduce((acc, item) => {
//             const base  = parseFloat(item.quantity) * parseFloat(item.amount || 0);
//             const ratio = remappedBase > 0 ? base / remappedBase : 0;
//             return acc + (discountedSubtotal * ratio * parseFloat(item.cgst || 0)) / 100;
//           }, 0)
//         : 0;
//       const sgstTotal = hasGST
//         ? remappedItems.reduce((acc, item) => {
//             const base  = parseFloat(item.quantity) * parseFloat(item.amount || 0);
//             const ratio = remappedBase > 0 ? base / remappedBase : 0;
//             return acc + (discountedSubtotal * ratio * parseFloat(item.sgst || 0)) / 100;
//           }, 0)
//         : 0;
//       const totalTax       = cgstTotal + sgstTotal;
//       const rawGrandTotal  = discountedSubtotal + totalTax;
//       const roundOffAmount = hasRoundOff ? Math.round(rawGrandTotal) - rawGrandTotal : 0;
//       const grandTotal     = Number(invoice.total || rawGrandTotal + roundOffAmount);

//       printInvoice({
//         invoice: { ...invoice, invoiceItems: remappedItems },
//         applyGST:      hasGST,
//         applyDiscount: hasDiscount,
//         applyRoundOff: hasRoundOff,
//         discount:      invoice.discount || 0,
//         discountType:  invoice.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount",
//         totals: { subtotal, cgstTotal, sgstTotal, totalTax, discount: discountAmount, roundOffAmount, grandTotal },
//       });
//     } catch {
//       showErrorToast("Failed to print invoice");
//     } finally {
//       setLoading(false);
//     }
//   };

//   /* ================= DELETE INVOICE ================= */
//   const handleDelete = async (invoiceId) => {
//     try {
//       await instance.delete(`/Invoice/${invoiceId}`);
//       showSuccessToast("Invoice deleted successfully");
//       fetchInvoices(pagination.current, pagination.pageSize, searchText);
//     } catch {
//       showErrorToast("Failed to delete invoice");
//     }
//   };

//   /* ================= RECORD PAYMENT ================= */
//   const handleRecordPayment = (record) => {
//     showSuccessToast(`Recording payment for Invoice ${record.invoiceNumber}`);
//   };

//   /* ================= OPEN RETURN MODAL ================= */
//   const handleOpenReturn = async (record) => {
//     setReturnRecord(null);
//     setReturnDetailsLoading(true);
//     setIsReturnModalOpen(true);
//     setSettlementType("credit");
//     setSettlementAmount(0);
//     try {
//       const { data }   = await instance.get(`/Invoice/${record.invoiceId}`);
//       const fullRecord = Array.isArray(data) ? data[0] : data;
//       setReturnRecord(fullRecord);
//     } catch {
//       showErrorToast("Failed to load invoice details for return");
//       setIsReturnModalOpen(false);
//     } finally {
//       setReturnDetailsLoading(false);
//     }
//   };

//   /* ================= SUBMIT RETURN ================= */
//   const handleReturnSubmit = async (values) => {
//     try {
//       setReturnLoading(true);
//       const orderItems = returnRecord.invoiceItems || returnRecord.items || [];

//       // ── existing return stock requests ──────────────────────────────────
//       const requests = values.items.map((item) => {
//         const matchedDetail = orderItems.find((d) => d.productId === item.productId);
//         const unitPerQty    = parseFloat(matchedDetail?.unitPerQty || matchedDetail?.perUnitQuantity || 0);
//         const matchedUnit   = (matchedDetail?.unitName || "").toLowerCase().trim();
//         const isPiece       =
//           matchedUnit === "piece" || matchedUnit === "pieces" || matchedUnit === "pcs" || unitPerQty === 0;
//         const pieceQuantity = isPiece ? item.quantity : item.quantity * unitPerQty;
//         const payload = {
//           returnId:       0,
//           productId:      item.productId,
//           industryId,
//           quantity:       pieceQuantity,
//           returnType:     "SalesReturn",
//           relatedId:      matchedDetail?.invoiceItemId || matchedDetail?.id || 0,
//           reason:         item.reason,
//           createdBy,
//           createdAt:      new Date().toISOString(),
//           productBatchId: item.productBatchId || 0,
//         };
//         return instance.post("/damageorreturnstock", payload);
//       });
//       await Promise.all(requests);

//       // ── NEW: post credit / cash settlement ──────────────────────────────
//       const creditPayload = {
//         industryId,
//         contactId:  returnRecord.contactId || 0,
//         invoiceId:  returnRecord.invoiceId,
//         amount:     parseFloat(settlementAmount) || 0,
//         creditType: settlementType === "cash" ? "Cash" : "Credit",
//         returnType: "SalesReturn",
//         reason:     (values.items || []).map((i) => i.reason).filter(Boolean).join("; "),
//         status:     "",   // service sets this from CreditType
//         createdBy,
//       };
//       await instance.post("/CustomerCredit", creditPayload);

//       showSuccessToast(
//         settlementType === "cash"
//           ? "Sales return submitted & cash refund recorded"
//           : "Sales return submitted & credit note created"
//       );
//       setIsReturnModalOpen(false);
//       returnForm.resetFields();
//       setSettlementType("credit");
//       setSettlementAmount(0);
//     } catch(error){
//       showErrorToast("Failed to submit sales return");
//       console.log(error.response);
//     } finally {
//       setReturnLoading(false);
//     }
//   };

//   /* ================= CLOSE RETURN MODAL ================= */
//   const handleCloseReturnModal = () => {
//     setIsReturnModalOpen(false);
//     setReturnRecord(null);
//     returnForm.resetFields();
//     setSettlementType("credit");
//     setSettlementAmount(0);
//   };

//   /* ================= STATUS COLOR ================= */
//   const getStatusColor = (status) => {
//     const statusMap = {
//       draft: "default", sent: "processing", paid: "success",
//       partial: "warning", overdue: "error", cancelled: "default",
//     };
//     return statusMap[status?.toLowerCase()] || "default";
//   };

//   /* ================= allColumnsMap for useColumnOrder ================= */
//   const allColumnsMap = {
//     sno: {
//       key: "sno", title: "S.No", width: 40, align: "center",
//       render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
//     },
//     invoiceNumber: {
//       key: "invoiceNumber", title: "Invoice No.", dataIndex: "invoiceNumber",
//       filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
//         <div style={{ padding: 8 }}>
//           <Input
//             placeholder="Search Invoice No"
//             value={selectedKeys[0]}
//             onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
//             onPressEnter={() => confirm()}
//             style={{ marginBottom: 8, display: "block" }}
//           />
//           <Space>
//             <AntdButton type="primary" size="small" onClick={() => confirm()}
//               style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>
//               Search
//             </AntdButton>
//             <AntdButton size="small" onClick={() => { clearFilters(); confirm(); }}>Reset</AntdButton>
//           </Space>
//         </div>
//       ),
//       filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
//       onFilter: (value, record) =>
//         record.invoiceNumber?.toString().toLowerCase().includes(value.toLowerCase()),
//     },
//     customerName: {
//       key: "customerName", title: "Customer", dataIndex: "customerName",
//       filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
//       onFilter: (value, record) =>
//         record.customerName?.toString().toLowerCase().includes(value.toLowerCase()),
//     },
//     invoiceDate: {
//       key: "invoiceDate", title: "Invoice Date", dataIndex: "invoiceDate",
//       render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
//       filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
//         const [filterType, setFilterType] = useState("all");
//         const [customDate, setCustomDate] = useState(null);
//         useEffect(() => {
//           if (filterType === "today")          setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
//           else if (filterType === "yesterday") setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
//           else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
//           else setSelectedKeys([]);
//         }, [filterType, customDate]);
//         return (
//           <div style={{ padding: 12, width: 220 }}>
//             <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}
//               style={{ display: "flex", flexDirection: "column", gap: 6 }}>
//               <Radio value="all">All</Radio>
//               <Radio value="today">Today</Radio>
//               <Radio value="yesterday">Yesterday</Radio>
//               <Radio value="custom">Custom</Radio>
//             </Radio.Group>
//             {filterType === "custom" && (
//               <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD"
//                 style={{ width: "100%", marginTop: 8 }} />
//             )}
//             <Divider style={{ margin: "12px 0" }} />
//             <Space>
//               <AntdButton type="primary" size="small" onClick={() => confirm()}
//                 style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>Apply</AntdButton>
//               <AntdButton size="small" onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>Reset</AntdButton>
//             </Space>
//           </div>
//         );
//       },
//       onFilter: (value, record) => !value || dayjs(record.invoiceDate).format("YYYY-MM-DD") === value,
//     },
//     validTill: {
//       key: "validTill", title: "Due Date", dataIndex: "validTill",
//       render: (date) => (date ? dayjs(date).format("DD-MM-YYYY") : "-"),
//       filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => {
//         const [filterType, setFilterType] = useState("all");
//         const [customDate, setCustomDate] = useState(null);
//         useEffect(() => {
//           if (filterType === "today")          setSelectedKeys([dayjs().format("YYYY-MM-DD")]);
//           else if (filterType === "yesterday") setSelectedKeys([dayjs().subtract(1, "day").format("YYYY-MM-DD")]);
//           else if (filterType === "custom" && customDate) setSelectedKeys([customDate.format("YYYY-MM-DD")]);
//           else setSelectedKeys([]);
//         }, [filterType, customDate]);
//         return (
//           <div style={{ padding: 12, width: 220 }}>
//             <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}
//               style={{ display: "flex", flexDirection: "column", gap: 6 }}>
//               <Radio value="all">All</Radio>
//               <Radio value="today">Today</Radio>
//               <Radio value="yesterday">Yesterday</Radio>
//               <Radio value="custom">Custom</Radio>
//             </Radio.Group>
//             {filterType === "custom" && (
//               <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD"
//                 style={{ width: "100%", marginTop: 8 }} />
//             )}
//             <Divider style={{ margin: "12px 0" }} />
//             <Space>
//               <AntdButton type="primary" size="small" onClick={() => confirm()}
//                 style={{ border: "1px solid #0D5C63", color: "#fff", backgroundColor: "#0D5C63" }}>Apply</AntdButton>
//               <AntdButton size="small" onClick={() => { clearFilters(); setFilterType("all"); setCustomDate(null); }}>Reset</AntdButton>
//             </Space>
//           </div>
//         );
//       },
//       onFilter: (value, record) => !value || dayjs(record.validTill).format("YYYY-MM-DD") === value,
//     },
//     totalItems: {
//       key: "totalItems", title: "Total Items", dataIndex: "totalItems", align: "center",
//     },

//     qtyUnit: {
//       key: "qtyUnit", title: "Qty & Unit",
//       render: (_, record) => {
//         const items = record.invoiceItems || record.items || [];
//         if (items.length > 0) {
//           return (
//             <Space direction="vertical" size={0}>
//               {items.map((item, idx) => (
//                 <span key={idx} style={{ fontSize: 12 }}>
//                   {getDisplayQty(item)} {item.unitName || ""}
//                 </span>
//               ))}
//             </Space>
//           );
//         }
//         return "-";
//       },
//     },
//     total: {
//       key: "total", title: "Total Amt", dataIndex: "total", 
//       render: (amount) => `₹${parseFloat(amount || 0).toFixed(2)}`,
//     },
//       balanceAmount: {
//   key: "balanceAmount", 
//   title: "Balance Due", 
//   dataIndex: "balanceAmount", 
//   align: "center",
//   render: (amount) => {
//     const val = parseFloat(amount || 0);
//     return (
//       <span style={{ 
//         color: val > 0 ? "#cf1322" : "#389e0d", 
//         fontWeight: val > 0 ? 600 : 400 
//       }}>
//         ₹{val.toFixed(2)}
//       </span>
//     );
//   },
// },

// paymentStatusName: {
//   key: "paymentStatusName",
//   title: "Payment Status",
//   dataIndex: "paymentStatusName",
//   align: "center",
//   render: (status) => {
//     let color = "#595959";

//     if (!status) return "-";

//     switch (status.toLowerCase()) {
//       case "paid":
//         color = "#389e0d"; // green
//         break;
//       case "pending":
//         color = "#cf1322"; // red
//         break;
//       case "partial paid":
//         color = "#fa8c16"; // orange
//         break;
//       case "overdue":
//         color = "#d4380d"; // dark red
//         break;
//       default:
//         color = "#595959";
//     }

//     return (
//       <span style={{ color, fontWeight: 600 }}>
//         {status}
//       </span>
//     );
//   },
// },
//     actions: {
//       key: "actions",
//       title: (
//         <span>
//           <EllipsisOutlined style={{ marginRight: 6 }} />
//         </span>
//       ),
//       fixed: "right",
//       render: (_, record) => {
//         const items = [
//           {
//             key: "print",
//             icon: <PrinterOutlined />,
//             label: "Print Invoice",
//             onClick: () => handlePrint(record),
//           },
//           ...(record.paymentStatusName?.toLowerCase() !== "paid"
//           ? [
//               {
//                 key: "edit",
//                 icon: <EditOutlined />,
//                 label: "Edit Invoice",
//                 onClick: () => handleEdit(record),
//               },
//             ]
//           : []),
//             ...(record.paymentStatusName?.toLowerCase() === "paid"
//     ? [
//         {
//           key: "return",
//           icon: <RollbackOutlined />,
//           label: "Damage and Return",
//           onClick: () => handleOpenReturn(record),
//         },
//       ]
//     : []),
//         // { type: "divider" },
//         ];

//         return (
//           <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
//             <AntdButton type="text" icon={<MoreOutlined />} title="Actions" />
//           </Dropdown>
//         );
//       },
//     },
//   };

//   const dynamicColumnsMap = {};

//   /* ================= useColumnOrder hook ================= */
//   const {
//     fetchColumnOrder,
//     moveColumn,
//     dragItem,
//     dragOver,
//     buildOrderedColumns,
//     buildDraggableItems,
//     updateVisibility,
//   } = useColumnOrder({
//     industryId,
//     moduleName:           "invoice",
//     fieldNameToColumnKey: INVOICE_FIELD_NAME_TO_COLUMN_KEY,
//     staticMiddleKeys:     INVOICE_STATIC_MIDDLE_KEYS,
//     allColumnsMap,
//     dynamicColumnsMap,
//     dynamicFields:        [],
//     visibleColumns,
//     dynamicVisibleColumns,
//     setVisibleColumns,
//     setDynamicVisibleColumns,
//     visibilityEndpoint:   "/InvoiceFieldLayout/visibility",
//     moveEndpoint:         "/InvoiceFieldLayout/move",
//     labelFormatter:       formatFieldLabel,
//   });

//   const draggableItems = buildDraggableItems(STATIC_COLUMNS);
//   const columns        = buildOrderedColumns();

//   /* ================= RENDER ================= */
//   return (
//     <>
//       {/* ── Column settings gear ── */}
//       {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>

//       </div> */}

//       <Main
//         title="Invoice History"
//         showSearch
//         searchValue={searchText}
//         onSearchChange={(value) => {
//           setSearchText(value);
//           fetchInvoices(1, pagination.pageSize, value);
//         }}
//         extraActions={
//           <>
//           <DateFilter
//             value={selectedDate}
//             allowClear
//             onChange={(date) => {
//               setSelectedDate(date);
//               setPagination((p) => ({ ...p, current: 1 }));
//             }}
//             style={{ width: 150 }}
//             format="DD-MM-YYYY"
//           />

//            <ColumnSettingsPopover
//           draggableItems={draggableItems}
//           staticColumns={STATIC_COLUMNS}
//           visibleColumns={visibleColumns}
//           onVisibilityApiCall={updateVisibility}
//           dynamicVisibleColumns={dynamicVisibleColumns}
//           onVisibilityChange={(key, checked, isDynamic) => {
//             if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
//             else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
//           }}
//           dragItem={dragItem}
//           dragOver={dragOver}
//           onMoveColumn={moveColumn}
//           labelFormatter={formatFieldLabel}
//         />

//           </>
//         }
//         columns={columns}
//         dataSource={filteredInvoices}
//         loading={loading}
//         rowKey="invoiceId"
//         pagination={{
//           current:         pagination.current,
//           pageSize:        pagination.pageSize,
//           total:           pagination.total,
//           pageSizeOptions: ["10", "20", "50", "100"],
//           showSizeChanger: true,
//           showTotal:       (total, range) => `${range[0]}–${range[1]} of ${total} invoices`,
//           onChange:        (page, pageSize) => fetchInvoices(page, pageSize, searchText),
//         }}
//       />

//       {/* =================== VIEW MODAL =================== */}
//       <Modal
//         title="Invoice Details"
//         open={isViewModalOpen}
//         onCancel={() => setIsViewModalOpen(false)}
//         width={900}
//         footer={[
//           <AntdButton key="close" onClick={() => setIsViewModalOpen(false)}>Close</AntdButton>,
//           <AntdButton key="payment"
//             style={{ backgroundColor: "#0D5C63", borderColor: "#0D5C63", color: "#fff" }}
//             onClick={() => { handleRecordPayment(viewInvoice); setIsViewModalOpen(false); }}>
//             Record Payment
//           </AntdButton>,
//           <AntdButton key="print" type="primary" onClick={() => handlePrint(viewInvoice)}>
//             Print Invoice
//           </AntdButton>,
//         ]}
//       >
//         {viewInvoice && (
//           <div>
//             <Descriptions bordered column={2} size="small">
//               <Descriptions.Item label="Invoice Number">{viewInvoice.invoiceNumber}</Descriptions.Item>
//               <Descriptions.Item label="Status">
//                 <Tag color={getStatusColor(viewInvoice.invoiceStatusName)}>
//                   {viewInvoice.invoiceStatusName || "Draft"}
//                 </Tag>
//               </Descriptions.Item>
//               <Descriptions.Item label="Customer">{viewInvoice.contactName}</Descriptions.Item>
//               <Descriptions.Item label="Invoice Date">
//                 {dayjs(viewInvoice.invoiceDate).format("DD-MM-YYYY")}
//               </Descriptions.Item>
//               <Descriptions.Item label="Due Date">
//                 {viewInvoice.dueDate ? dayjs(viewInvoice.dueDate).format("DD-MM-YYYY") : "-"}
//               </Descriptions.Item>
//               <Descriptions.Item label="Total Items">{viewInvoice.totalItems}</Descriptions.Item>
//             </Descriptions>

//             <Divider />
//             <h4>Items</h4>
//             <Table
//               dataSource={viewInvoice.invoiceItems || viewInvoice.items || []}
//               pagination={false} bordered size="small"
//               rowKey={(record) => record.invoiceItemId || record.productId}
//               columns={[
//                 { title: "Product",  dataIndex: "productName", key: "productName" },
//                 { title: "Quantity", key: "quantity", align: "center",
//                   render: (_, record) => `${getDisplayQty(record)} ${record.unitName || ""}` },
//                 { title: "Amount",   dataIndex: "amount", key: "amount",
//                   render: (amt) => `₹${parseFloat(amt || 0).toFixed(2)}` },
//                 { title: "CGST (%)", dataIndex: "cgst", key: "cgst", align: "center" },
//                 { title: "SGST (%)", dataIndex: "sgst", key: "sgst", align: "center" },
//                 { title: "Total", key: "total",
//                   render: (_, record) => {
//                     const qty  = getDisplayQty(record);
//                     const amt  = parseFloat(record.amount || 0);
//                     const base = qty * amt;
//                     const tax  = (base * (parseFloat(record.cgst || 0) + parseFloat(record.sgst || 0))) / 100;
//                     return `₹${(base + tax).toFixed(2)}`;
//                   },
//                 },
//               ]}
//               locale={{ emptyText: "No Items" }}
//             />

//             <Divider />
//             <Row justify="end">
//               <Col span={10}>
//                 <Descriptions bordered column={1} size="small">
//                   <Descriptions.Item label="Sub Total">₹{parseFloat(viewInvoice.subTotal || 0).toFixed(2)}</Descriptions.Item>
//                   <Descriptions.Item label="Discount">
//                     {viewInvoice.discountType === "Percentage"
//                       ? `${viewInvoice.discount}%`
//                       : `₹${parseFloat(viewInvoice.discount || 0).toFixed(2)}`}
//                   </Descriptions.Item>
//                   <Descriptions.Item label="Tax (GST)">₹{parseFloat(viewInvoice.gst || 0).toFixed(2)}</Descriptions.Item>
//                   <Descriptions.Item label="Grand Total">
//                     <strong>₹{parseFloat(viewInvoice.total || 0).toFixed(2)}</strong>
//                   </Descriptions.Item>
//                 </Descriptions>
//               </Col>
//             </Row>
//           </div>
//         )}
//       </Modal>

//       {/* =================== INVOICE DAMAGE & RETURN MODAL =================== */}
//       <Modal
//         title={
//           <Space>
//             <span>Invoice Damage and Return</span>
//             {returnRecord && <Tag color="blue">{returnRecord.invoiceNumber}</Tag>}
//           </Space>
//         }
//         open={isReturnModalOpen}
//         onCancel={handleCloseReturnModal}
//         width={860}
//         footer={null}
//         destroyOnClose
//       >
//         {returnDetailsLoading ? (
//           <div style={{ textAlign: "center", padding: "40px" }}>
//             <Spin size="large" />
//             <p style={{ marginTop: 12 }}>Loading invoice details...</p>
//           </div>
//         ) : returnRecord ? (
//           <div>
//             {/* ── Invoice meta ── */}
//             <div style={{ display: "flex", gap: "20px", marginBottom: 8 }}>
//               <span>
//                 <strong>Invoice Date:</strong>{" "}
//                 {dayjs(returnRecord.invoiceDate).format("DD/MM/YYYY")}
//               </span>
//               <span>
//                 <strong>Customer:</strong>{" "}
//                 {returnRecord.contactName || returnRecord.customerName || "N/A"}
//               </span>
//             </div>

//             {/* ── Items table ── */}
//             <h4 style={{ marginTop: 10 }}>Items</h4>
//             <Table
//               dataSource={returnRecord.invoiceItems || returnRecord.items || []}
//               rowKey={(r) => r.invoiceItemId || r.productId}
//               className="custom-table"
//               pagination={false}
//               size="small"
//               columns={[
//                 { title: "Item Name", key: "productName",
//                   render: (_, record) => record.productName || record.names?.productName || "-" },
//                 { title: "Unit", key: "unitName",
//                   render: (_, record) => record.unitName || record.names?.unitName || "-" },
//                 { title: "Quantity", dataIndex: "quantity",
//                   render: (_, record) => getDisplayQty(record) },
//                 // { title: "Batch No", dataIndex: "batchNumber", render: (v) => v || "-" },
//                 { title: "Unit Price",   dataIndex: "amount",
//                   render: (v) => `₹${parseFloat(v || 0).toFixed(2)}` },

//                    {
//                     title: "Total Amount",
//                     key: "totalAmount",
//                     align: "right",
//                     render: (_, record) => {
//                       const qty = getDisplayQty(record);
//                       const unitPrice = parseFloat(record.amount || 0);
//                       const total = qty * unitPrice;
//                       return (
//                         <strong style={{ color: "#0D5C63" }}>
//                           ₹{total.toFixed(2)}
//                         </strong>
//                       );
//                     },
//                   },
//               ]}
//             />

//             {/* ── Return form ── */}
//               <Form
//               form={returnForm}
//               layout="vertical"
//               style={{ marginTop: 20 }}
//               onFinish={handleReturnSubmit}
//               onValuesChange={() => {
//                 const formItems  = returnForm.getFieldValue("items") || [];
//                 const orderItems = returnRecord?.invoiceItems || returnRecord?.items || [];
//                 const total = formItems.reduce((sum, item) => {
//                   if (!item?.productId || !item?.quantity) return sum;
//                   const matched = orderItems.find((d) => d.productId === item.productId);
//                   return sum + (parseFloat(matched?.amount || 0) * parseFloat(item.quantity || 0));
//                 }, 0);
//                 setSettlementAmount(parseFloat(total.toFixed(2)));
//               }}
// >
//               <Form.List name="items">
//                 {(fields, { add, remove }) => (
//                   <>
//                     {fields.map(({ key, name, ...restField }, index) => {
//                       const orderItems = returnRecord.invoiceItems || returnRecord.items || [];
//                       return (
//                         <Row gutter={16} key={key} align="middle">
//                           <Col span={7}>
//                             <Form.Item {...restField} name={[name, "productId"]} label="Item"
//                               rules={[{ required: true, message: "Please select an item" }]}>
//                               <Select
//                                 placeholder="Select Item"
//                                 style={{ width: "100%" }}
//                                 showSearch optionFilterProp="label" allowClear
//                                 onChange={async (val) => {
//                                   const detail = orderItems.find((d) => d.productId === val);
//                                   if (detail?.batchNumber) {
//                                     try {
//                                       const { data } = await instance.get(
//                                         `/Productbatch/batch/${detail.batchNumber}`
//                                       );
//                                       const batchId = Array.isArray(data)
//                                         ? data[0]?.productBatchId
//                                         : data?.productBatchId;
//                                       const items = returnForm.getFieldValue("items") || [];
//                                       items[name] = { ...items[name], productBatchId: batchId || 0 };
//                                       returnForm.setFieldsValue({ items });
//                                     } catch {
//                                       // silent
//                                     }
//                                   }
//                                 }}
//                                 options={orderItems
//                                   .filter((detail) => {
//                                     const otherSelectedIds = fields
//                                       .filter((_, i) => i !== index)
//                                       .map((f) => returnForm.getFieldValue(["items", f.name, "productId"]));
//                                     const currentValue = returnForm.getFieldValue(["items", name, "productId"]);
//                                     return !otherSelectedIds.includes(detail.productId) || detail.productId === currentValue;
//                                   })
//                                   .map((detail) => ({
//                                     value: detail.productId,
//                                     label: detail.productName || detail.names?.productName || `Product #${detail.productId}`,
//                                   }))}
//                               />
//                             </Form.Item>
//                           </Col>

//                           <Form.Item name={[name, "productBatchId"]} hidden>
//                             <InputNumber />
//                           </Form.Item>

//                           <Col span={6}>
//                             <Form.Item shouldUpdate noStyle>
//                               {() => {
//                                 const selectedId = returnForm.getFieldValue(["items", name, "productId"]);
//                                 const matched    = orderItems.find((d) => d.productId === selectedId);
//                                 const unitName   = matched?.unitName || matched?.names?.unitName || "";
//                                 const unitPerQty = parseFloat(matched?.unitPerQty || matched?.perUnitQuantity || 0);
//                                 const matchedUnitLower = unitName.toLowerCase().trim();
//                                 const isPiece =
//                                   matchedUnitLower === "piece" || matchedUnitLower === "pieces" ||
//                                   matchedUnitLower === "pcs"   || unitPerQty === 0;
//                                 const maxQty = matched
//                                   ? isPiece
//                                     ? parseFloat(matched.quantity || 0)
//                                     : Math.floor(parseFloat(matched.quantity || 0) / unitPerQty)
//                                   : Infinity;
//                                 return (
//                                   <Form.Item {...restField} name={[name, "quantity"]} label="Qty"
//                                     rules={[
//                                       { required: true, message: "Required" },
//                                       {
//                                         validator(_, value) {
//                                           if (!value || !matched || value <= maxQty) return Promise.resolve();
//                                           return Promise.reject(new Error(`Max ${maxQty} ${unitName || "units"}`));
//                                         },
//                                       },
//                                     ]}>
//                                     <Space.Compact style={{ width: "100%" }}>
//                                       <InputNumber style={{ width: "100%" }} min={1} placeholder="Qty" />
//                                       <Select value={unitName || "unit"} disabled style={{ width: 90 }}
//                                         options={[{ value: unitName || "unit", label: unitName || "unit" }]} />
//                                     </Space.Compact>
//                                   </Form.Item>
//                                 );
//                               }}
//                             </Form.Item>
//                           </Col>

//                           <Col span={7}>
//                             <Form.Item {...restField} name={[name, "reason"]} label="Reason"
//                               rules={[{ required: true, message: "Reason is required" }]}>
//                               <Input.TextArea rows={1} />
//                             </Form.Item>
//                           </Col>

//                           <Col span={4}>
//                             <Form.Item label=" ">
//                               <div style={{ display: "flex", gap: 8 }}>
//                                 <AntdButton type="dashed" onClick={() => remove(name)}
//                                   icon={<DeleteOutlined />}
//                                   style={{ border: "1px solid red", color: "red" }} />
//                                 {index === fields.length - 1 && (
//                                   <AntdButton type="dashed" onClick={() => add()}
//                                     icon={<PlusCircleOutlined />}
//                                     style={{ border: "1px solid green", color: "green" }} />
//                                 )}
//                               </div>
//                             </Form.Item>
//                           </Col>
//                         </Row>
//                       );
//                     })}

//                     {fields.length === 0 && (
//                       <Form.Item>
//                         <AntdButton onClick={() => add()} icon={<PlusCircleOutlined />}
//                           className="custom-btn" type="primary">
//                           Return Item
//                         </AntdButton>
//                       </Form.Item>
//                     )}
//                   </>
//                 )}
//               </Form.List>

//               {/* =================== CREDIT / CASH SETTLEMENT =================== */}
//               <Divider style={{ margin: "16px 0 12px" }}>
//                 <span style={{ fontSize: 13, color: "#888" }}>Settlement</span>
//               </Divider>

//               <Row gutter={16} align="middle">
//                 {/* Refund method toggle */}
//                 <Col span={10}>
//                   <Form.Item label="Refund method" style={{ marginBottom: 0 }}>
//                     <Radio.Group
//                       value={settlementType}
//                       onChange={(e) => setSettlementType(e.target.value)}
//                       optionType="button"
//                       buttonStyle="solid"
//                       size="small"
//                       options={[
//                         { label: "Credit note", value: "credit" },
//                         { label: "Cash refund",  value: "cash"   },
//                       ]}
//                     />
//                   </Form.Item>
//                 </Col>

//                 {/* Amount field */}
//                 <Col span={7}>
//                   <Form.Item label="Amount (₹)" style={{ marginBottom: 0 }}>
//                     <InputNumber
//                       style={{ width: "100%" }}
//                       min={0}
//                       precision={2}
//                       value={settlementAmount}
//                       onChange={(v) => setSettlementAmount(v || 0)}
//                       placeholder="0.00"
//                       prefix="₹"
//                     />
//                   </Form.Item>
//                 </Col>

//                 {/* Auto-fill helper */}


// <Col span={7}>
//   <Form.Item label=" " style={{ marginBottom: 0 }}>
//     <AntdButton
//       size="small"
//       type="dashed"
//       style={{ fontSize: 12 }}
//       onClick={() => {
//         const formItems  = returnForm.getFieldValue("items") || [];
//         const orderItems = returnRecord?.invoiceItems || returnRecord?.items || [];
//         const total = formItems.reduce((sum, item) => {
//           if (!item?.productId || !item?.quantity) return sum;
//           const matched = orderItems.find((d) => d.productId === item.productId);
//           return sum + (parseFloat(matched?.amount || 0) * parseFloat(item.quantity || 0));
//         }, 0);
//         setSettlementAmount(parseFloat(total.toFixed(2)));
//       }}
//     >
//       Auto-fill from items
//     </AntdButton>
//   </Form.Item>
// </Col>
//               </Row>

//               {/* Contextual hint banner */}
//               {settlementType === "credit" && (
//                 <div style={{
//                   marginTop: 10,
//                   padding: "8px 12px",
//                   background: "#e6f4ff",
//                   borderRadius: 6,
//                   fontSize: 12,
//                   color: "#0958d9",
//                   border: "1px solid #91caff",
//                 }}>
//                   A credit note of{" "}
//                   <strong>₹{parseFloat(settlementAmount || 0).toFixed(2)}</strong>{" "}
//                   will be added to this customer's account (status:{" "}
//                   <em>Pending</em> — can be used against future invoices).
//                 </div>
//               )}
//               {settlementType === "cash" && (
//                 <div style={{
//                   marginTop: 10,
//                   padding: "8px 12px",
//                   background: "#f6ffed",
//                   borderRadius: 6,
//                   fontSize: 12,
//                   color: "#389e0d",
//                   border: "1px solid #b7eb8f",
//                 }}>
//                   A cash refund of{" "}
//                   <strong>₹{parseFloat(settlementAmount || 0).toFixed(2)}</strong>{" "}
//                   will be recorded and marked <em>Settled</em> immediately.
//                 </div>
//               )}
//               {/* =================== END SETTLEMENT =================== */}

//               {/* Submit row */}
//               <Form.Item style={{ textAlign: "right", marginBottom: 0, marginTop: 16 }}>
//                 <Space>
//                   <AntdButton onClick={handleCloseReturnModal}>Cancel</AntdButton>
//                   <AntdButton type="primary" htmlType="submit" loading={returnLoading} className="custom-btn">
//                     Submit Return
//                   </AntdButton>
//                 </Space>
//               </Form.Item>
//             </Form>
//           </div>
//         ) : (
//           <p>Loading...</p>
//         )}
//       </Modal>
//     </>
//   );
// };

// export default InvoiceHistory;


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
  Menu,
  Dropdown,
  Select,
  Form,
  InputNumber,
  Spin,
} from "antd";
import {
  EyeOutlined,
  EditOutlined,
  PrinterOutlined,
  DeleteOutlined,
  FileTextOutlined,
  SearchOutlined,
  EllipsisOutlined,
  DollarOutlined,
  RollbackOutlined,
  PlusOutlined,
  MoreOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import instance from "../../Axios";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastutils";
import { printInvoice } from "../../utils/Printinvoice";
import dayjs from "dayjs";
import { SearchInput, DateFilter } from "../../utils/SearchInput";
import useInvoiceStatusManager from "./useInvoiceStatusManager";
import Main from "../../layout/Main";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";
import RefreshButton from "../button/RefreshButton";

// ── Maps API fieldName → column key ──────────────────────────────────────────
const INVOICE_FIELD_NAME_TO_COLUMN_KEY = {
  InvoiceNumber: "invoiceNumber",
  InvoiceDate: "invoiceDate",
  ValidTill: "validTill",
  TotalItems: "totalItems",
  BalanceAmount: "balanceAmount",   // ← capitalize to match API
  PaymentStatusName: "paymentStatusName", // ← capitalize to match API
  QtyUnit: "qtyUnit",
  Total: "total",
  CustomerName: "customerName",
  SubTotal: "subTotal",
  Discount: "discount",
  DiscountType: "discountType",
  GST: "gst",
  ContactId: "contactId",
  IndustryId: "industryId",
};

const INVOICE_STATIC_MIDDLE_KEYS = [
  "invoiceNumber",
  "customerName",
  "invoiceDate",
  "validTill",
  "subTotal",       // ← add
  "discount",       // ← add
  "discountType",   // ← add
  "gst",            // ← add
  "total",
  "balanceAmount",
  "paymentStatusName",
  "totalItems",
  "qtyUnit",
];

const STATIC_COLUMNS = [
  { key: "sno", label: "S.No", alwaysVisible: true },
  { key: "invoiceNumber", label: "Invoice No.", alwaysVisible: false },
  { key: "customerName", label: "Customer", alwaysVisible: false },
  { key: "invoiceDate", label: "Invoice Date", alwaysVisible: false },
  { key: "validTill", label: "Due Date", alwaysVisible: false },
  { key: "subTotal", label: "Sub Total", alwaysVisible: false }, // ← add
  { key: "discount", label: "Discount", alwaysVisible: false }, // ← add
  { key: "discountType", label: "Discount Type", alwaysVisible: false }, // ← add
  { key: "gst", label: "GST", alwaysVisible: false }, // ← add
  { key: "total", label: "Total Amount", alwaysVisible: false },
  { key: "balanceAmount", label: "Balance Amount", alwaysVisible: false },
  { key: "paymentStatusName", label: "Payment Status", alwaysVisible: false },
  { key: "totalItems", label: "Total Items", alwaysVisible: false },
  { key: "qtyUnit", label: "Qty & Unit", alwaysVisible: false },
  { key: "actions", label: "Actions", alwaysVisible: true },
];

const FIELD_DISPLAY_NAMES = {
  IndustryId: "Industry",
  ContactId: "Contact",
  InvoiceNumber: "Invoice No.",
  InvoiceDate: "Invoice Date",
  ValidTill: "Due Date",
  Balance: "Balance Amount",
  TotalItems: "Total Items",
  Total: "Total Amount",
  SubTotal: "Sub Total",
  Discount: "Discount",
  DiscountType: "Discount Type",
  GST: "GST",
  QtyUnit: "Qty & Unit",
  CustomerName: "Customer",
};

const formatFieldLabel = (fieldName = "") => {
  if (FIELD_DISPLAY_NAMES[fieldName]) return FIELD_DISPLAY_NAMES[fieldName];
  const columnKey = INVOICE_FIELD_NAME_TO_COLUMN_KEY[fieldName];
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

// In InvoiceHistory.jsx, REPLACE getDisplayQty:
const getDisplayQty = (item, resolvedPerUnit = null) => {
  const perUnit = resolvedPerUnit !== null
    ? parseFloat(resolvedPerUnit || 0)
    : parseFloat(item.perUnitQuantity || 0);
  const rawQty = parseFloat(item.quantity || 0);
  // Only divide when perUnit > 1 AND rawQty was stored as parent-unit multiples.
  // e.g. 3 kg stored as 3000g: 3000 >= 1000 → divide → shows 3
  // e.g. 500g sub-unit sale stored as 500: 500 < 1000 → don't divide → shows 500
  if (perUnit > 1 && rawQty >= perUnit) return Math.floor(rawQty / perUnit);
  return rawQty;
};

// Converts backend returnedQty (always in base units) to display units,
// using the same rawQty>=perUnit guard as getDisplayQty.
// invoiceItem = the original invoice item (has .quantity and .perUnitQuantity from DB)
const getDisplayReturned = (invoiceItem, returnedQty) => {
  const perUnit = parseFloat(invoiceItem?.perUnitQuantity || 0);
  const origQty = parseFloat(invoiceItem?.quantity || 0);
  const wasParent = perUnit > 1 && origQty >= perUnit;
  return wasParent ? Math.floor(returnedQty / perUnit) : returnedQty;
};

const InvoiceHistory = () => {
  const [invoiceHistory, setInvoiceHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [selectedDate, setSelectedDate] = useState(null);
  const [viewInvoice, setViewInvoice] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  // ── Damage & Return state ────────────────────────────────────────
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [returnRecord, setReturnRecord] = useState(null);
  const [returnLoading, setReturnLoading] = useState(false);
  const [returnDetailsLoading, setReturnDetailsLoading] = useState(false);
  const [returnForm] = Form.useForm();
  const [existingReturns, setExistingReturns] = useState({});


  // ── Credit / Cash Settlement state ──────────────────────────────
  const [settlementType, setSettlementType] = useState("credit"); // "credit" | "cash"
  const [settlementAmount, setSettlementAmount] = useState(0);

  // ── Column visibility states ──────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const navigate = useNavigate();
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const createdBy = Number(localStorage.getItem("employeeId")) || 0;

  const { invoiceStatuses, updatingId, updateInvoiceStatus } =
    useInvoiceStatusManager(industryId);

  /* ================= FETCH INVOICES ================= */
  const fetchInvoices = async (page = 1, pageSize = 10, search = "") => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ pageNumber: page, pageSize });
      if (search.trim()) query.append("keyword", search.trim());

      const response = await instance.get(
        `/Invoice/paged?industryId=${industryId}&${query.toString()}`
      );

      const data = response.data?.data || [];
      const total = response.data?.totalCount || data.length;

      setInvoiceHistory(data);
      setPagination({ current: page, pageSize, total });

    } catch (error) {
      // showErrorToast("Failed to fetch Invoice History");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchInvoices();
    fetchColumnOrder();
  }, []);

  /* ================= FILTERED INVOICES ================= */
  const filteredInvoices = invoiceHistory.filter((item) => {
    const searchMatch =
      !searchText ||
      item.invoiceNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.customerName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.statusName?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.phoneNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.city?.toLowerCase().includes(searchText.toLowerCase());

    const dateMatch =
      !selectedDate || dayjs(item.invoiceDate).isSame(selectedDate, "day");

    return searchMatch && dateMatch;
  });


  const calcItemTotal = (matched, qty, invoiceRecord) => {
    if (!matched || !qty) return 0;
    const unitPrice = parseFloat(matched.amount || 0);
    const base = unitPrice * parseFloat(qty);

    // Apply invoice-level discount proportionally
    const subTotal = parseFloat(invoiceRecord?.subTotal || 0);
    const discountVal = parseFloat(invoiceRecord?.discount || 0);
    const discountType = (invoiceRecord?.discountType || "").toLowerCase();
    let discountRatio = 0;
    if (subTotal > 0 && discountVal > 0) {
      const totalDiscountAmt = discountType === "percentage"
        ? (subTotal * discountVal) / 100
        : discountVal;
      discountRatio = totalDiscountAmt / subTotal;
    }
    const discountedBase = base * (1 - discountRatio);

    const cgst = parseFloat(matched.cgst || 0);
    const sgst = parseFloat(matched.sgst || 0);
    const taxAmt = (discountedBase * (cgst + sgst)) / 100;
    return discountedBase + taxAmt;
  };
  /* ================= VIEW INVOICE ================= */
  const handleView = async (invoiceId) => {
    try {
      setLoading(true);
      const { data } = await instance.get(`/Invoice/${invoiceId}`);
      setViewInvoice(data);
      setIsViewModalOpen(true);
    } catch {
      showWarningToast("Failed to load invoice.");
    } finally {
      setLoading(false);
    }
  };

  /* ================= EDIT INVOICE ================= */
  const handleEdit = (record) => {
    if (!record?.invoiceId) { showErrorToast("No Invoice ID found"); return; }
    navigate("/app/sales/sales-invoices", {
      state: { currentMode: "edit", invoiceId: record.invoiceId },
    });
  };

  /* ================= PRINT INVOICE ================= */
  const handlePrint = async (record) => {
    try {
      setLoading(true);
      const { data } = await instance.get(`/Invoice/${record.invoiceId}`);
      const invoice = Array.isArray(data) ? data[0] : data;
      const invoiceItems = invoice.invoiceItems || invoice.items || [];
      const hasGST = invoiceItems.some(
        (item) => Number(item.cgst) > 0 || Number(item.sgst) > 0
      );
      const hasDiscount = !!(invoice.discount && invoice.discount > 0);
      const savedRoundOff = Number(invoice.roundOff ?? 0);
      const hasRoundOff = !isNaN(savedRoundOff) && savedRoundOff !== 0;

      const resolvedItems = await Promise.all(
        invoiceItems.map(async (item) => {
          const unitName = (item.unitName || "").toLowerCase().trim();
          const isPiece =
            unitName === "piece" || unitName === "pieces" || unitName === "pcs";
          if (isPiece) return { ...item, _resolvedPerUnit: 0 };
          if (item.productId && item.batchNumber) {
            try {
              const { data: stockData } = await instance.get(
                `/Productbatch/product-stock/${item.productId}`
              );
              const summary = stockData?.stockSummary || [];
              const batchList = stockData?.batchList || [];
              const batchIndex = batchList.findIndex(
                (b) => b.batchNumber === item.batchNumber
              );
              if (batchIndex !== -1 && summary[batchIndex]?.perUnitQuantity > 0) {
                return { ...item, _resolvedPerUnit: summary[batchIndex].perUnitQuantity };
              }
            } catch (_) { }
          }
          return { ...item, _resolvedPerUnit: parseFloat(item.perUnitQuantity || 0) };
        })
      );

      const remappedItems = resolvedItems.map((item) => ({
        ...item,
        quantity: getDisplayQty(item, item._resolvedPerUnit),
      }));

      const subtotal = Number(invoice.subTotal || 0);
      const discountAmount = hasDiscount ? Number(invoice.discount || 0) : 0;
      const discountedSubtotal = subtotal - discountAmount;
      const remappedBase = remappedItems.reduce(
        (acc, item) => acc + parseFloat(item.quantity) * parseFloat(item.amount || 0),
        0
      );
      const cgstTotal = hasGST
        ? remappedItems.reduce((acc, item) => {
          const base = parseFloat(item.quantity) * parseFloat(item.amount || 0);
          const ratio = remappedBase > 0 ? base / remappedBase : 0;
          return acc + (discountedSubtotal * ratio * parseFloat(item.cgst || 0)) / 100;
        }, 0)
        : 0;
      const sgstTotal = hasGST
        ? remappedItems.reduce((acc, item) => {
          const base = parseFloat(item.quantity) * parseFloat(item.amount || 0);
          const ratio = remappedBase > 0 ? base / remappedBase : 0;
          return acc + (discountedSubtotal * ratio * parseFloat(item.sgst || 0)) / 100;
        }, 0)
        : 0;
      const totalTax = cgstTotal + sgstTotal;
      const rawGrandTotal = discountedSubtotal + totalTax;
      const roundOffAmount = hasRoundOff ? Math.round(rawGrandTotal) - rawGrandTotal : 0;
      const grandTotal = Number(invoice.total || rawGrandTotal + roundOffAmount);

      printInvoice({
        invoice: { ...invoice, invoiceItems: remappedItems },
        applyGST: hasGST,
        applyDiscount: hasDiscount,
        applyRoundOff: hasRoundOff,
        discount: invoice.discount || 0,
        discountType: invoice.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount",
        totals: { subtotal, cgstTotal, sgstTotal, totalTax, discount: discountAmount, roundOffAmount, grandTotal },
      });
    } catch {
      showErrorToast("Failed to print invoice");
    } finally {
      setLoading(false);
    }
  };


  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "invoice",
      onSuccess: async () => {
        setVisibleColumns(STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}));
        setDynamicVisibleColumns({});
        await fetchColumnOrder();
        showSuccessToast("Layout reset to default");
      },
      onError: () => showErrorToast("Failed to reset layout"),
    });
  };

  /* ================= DELETE INVOICE ================= */
  const handleDelete = async (invoiceId) => {
    try {
      await instance.delete(`/Invoice/${invoiceId}`);
      showSuccessToast("Invoice deleted successfully");
      fetchInvoices(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Failed to delete invoice");
    }
  };

  /* ================= RECORD PAYMENT ================= */
  const handleRecordPayment = (record) => {
    showSuccessToast(`Recording payment for Invoice ${record.invoiceNumber}`);
  };

  /* ================= OPEN RETURN MODAL ================= */
  const handleOpenReturn = async (record) => {
    setReturnRecord(null);
    setExistingReturns({});
    setReturnDetailsLoading(true);
    setIsReturnModalOpen(true);
    setSettlementType("credit");
    setSettlementAmount(0);
    try {
      const { data } = await instance.get(`/Invoice/${record.invoiceId}`);
      const fullRecord = Array.isArray(data) ? data[0] : data;
      setReturnRecord(fullRecord);

      // ── Fetch existing SalesReturn records for each item ──────────
      const orderItems = fullRecord.invoiceItems || fullRecord.items || [];
      const returnsMap = {};

      await Promise.all(
        orderItems.map(async (item) => {
          try {
            // Query by RelatedId (invoiceItemId) and ReturnType
            const { data: returnData } = await instance.get(
              `/damageorreturnstock/damage-return-validation?relatedId=${item.invoiceItemId || item.id}&returnType=SalesReturn&industryId=${industryId}`
            );
            const records = Array.isArray(returnData) ? returnData : returnData?.data || [];
            const totalReturned = records.reduce(
              (sum, r) => sum + parseFloat(r.quantity || 0), 0
            );
            returnsMap[item.productId] = {
              returnedQty: totalReturned,
              invoiceItemId: item.invoiceItemId || item.id,
            };
          } catch {
            returnsMap[item.productId] = { returnedQty: 0, invoiceItemId: item.invoiceItemId || item.id };
          }
        })
      );

      setExistingReturns(returnsMap);
    } catch {
      showErrorToast("Failed to load invoice details for return");
      setIsReturnModalOpen(false);
    } finally {
      setReturnDetailsLoading(false);
    }
  };

  /* ================= SUBMIT RETURN ================= */
  const handleReturnSubmit = async (values) => {
    try {
      setReturnLoading(true);
      const orderItems = returnRecord.invoiceItems || returnRecord.items || [];

      // ── existing return stock requests ──────────────────────────────────
      const requests = values.items.map((item) => {
        const matchedDetail = orderItems.find((d) => d.productId === item.productId);
        const unitPerQty = parseFloat(matchedDetail?.unitPerQty || matchedDetail?.perUnitQuantity || 0);
        // Mirror getDisplayQty: only multiply when the original DB qty was stored as parent units
        // (e.g. 3 kg → 3000g stored, perUnit=1000, 3000>=1000 → user typed 3 → send 3000)
        // Sub-unit sales (e.g. 500 gram stored as 500, perUnit=1000, 500<1000) → send as-is
        const originalQty = parseFloat(matchedDetail?.quantity || 0);
        const wasParentUnit = unitPerQty > 1 && originalQty >= unitPerQty;
        const pieceQuantity = wasParentUnit ? item.quantity * unitPerQty : item.quantity;
        const payload = {
          returnId: 0,
          productId: item.productId,
          industryId,
          quantity: pieceQuantity,
          returnType: "SalesReturn",
          relatedId: matchedDetail?.invoiceItemId || matchedDetail?.id || 0,
          reason: item.reason,
          createdBy,
          createdAt: new Date().toISOString(),
          productBatchId: item.productBatchId || 0,
        };
        return instance.post("/damageorreturnstock", payload);
      });
      await Promise.all(requests);

      // ── NEW: post credit / cash settlement ──────────────────────────────
      const creditPayload = {
        industryId,
        contactId: returnRecord.contactId || 0,
        invoiceId: returnRecord.invoiceId,
        amount: parseFloat(settlementAmount) || 0,
        creditType: settlementType === "cash" ? "Cash" : "Credit",
        returnType: "SalesReturn",
        reason: (values.items || []).map((i) => i.reason).filter(Boolean).join("; "),
        status: "",   // service sets this from CreditType
        createdBy,
      };
      await instance.post("/CustomerCredit", creditPayload);

      showSuccessToast(
        settlementType === "cash"
          ? "Sales return submitted & cash refund recorded"
          : "Sales return submitted & credit note created"
      );
      setIsReturnModalOpen(false);
      returnForm.resetFields();
      setSettlementType("credit");
      setSettlementAmount(0);
    } catch (error) {
      showErrorToast("Failed to submit sales return");
      console.log(error.response);
    } finally {
      setReturnLoading(false);
    }
  };

  /* ================= CLOSE RETURN MODAL ================= */
  const handleCloseReturnModal = () => {
    setIsReturnModalOpen(false);
    setReturnRecord(null);
    returnForm.resetFields();
    setSettlementType("credit");
    setSettlementAmount(0);
  };

  /* ================= STATUS COLOR ================= */
  const getStatusColor = (status) => {
    const statusMap = {
      draft: "default", sent: "processing", paid: "success",
      partial: "warning", overdue: "error", cancelled: "default",
    };
    return statusMap[status?.toLowerCase()] || "default";
  };

  /* ================= allColumnsMap for useColumnOrder ================= */
  const allColumnsMap = {
    sno: {
      key: "sno", title: "S.No", width: 40, align: "center", fixed: "left",
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    invoiceNumber: {
      key: "invoiceNumber", title: "Invoice No.", dataIndex: "invoiceNumber",
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="Search Invoice No"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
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
        record.invoiceNumber?.toString().toLowerCase().includes(value.toLowerCase()),
    },
    customerName: {
      key: "customerName", title: "Customer", dataIndex: "customerName",
      filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? "#1890ff" : undefined }} />,
      onFilter: (value, record) =>
        record.customerName?.toString().toLowerCase().includes(value.toLowerCase()),
    },
    invoiceDate: {
      key: "invoiceDate", title: "Invoice Date", dataIndex: "invoiceDate",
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
              <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD"
                style={{ width: "100%", marginTop: 8 }} />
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
      onFilter: (value, record) => !value || dayjs(record.invoiceDate).format("YYYY-MM-DD") === value,
    },
    validTill: {
      key: "validTill", title: "Due Date", dataIndex: "validTill",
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
              <DatePicker value={customDate} onChange={setCustomDate} format="YYYY-MM-DD"
                style={{ width: "100%", marginTop: 8 }} />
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
      key: "totalItems", title: "Total Items", dataIndex: "totalItems", align: "center",
    },

    qtyUnit: {
      key: "qtyUnit", title: "Qty & Unit",
      render: (_, record) => {
        const items = record.invoiceItems || record.items || [];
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
      key: "total", title: "Total Amt", dataIndex: "total",
      render: (amount) => `${parseFloat(amount || 0).toFixed(2)}`,
    },
    balanceAmount: {
      key: "balanceAmount",
      title: "Balance Due",
      dataIndex: "balanceAmount",
      align: "center",
      render: (amount) => {
        const val = parseFloat(amount || 0);
        return (
          <span style={{
            color: val > 0 ? "#cf1322" : "#389e0d",
            fontWeight: val > 0 ? 600 : 400
          }}>
            {val.toFixed(2)}
          </span>
        );
      },
    },

    paymentStatusName: {
      key: "paymentStatusName",
      title: "Payment Status",
      dataIndex: "paymentStatusName",
      align: "center",
      render: (status) => {
        let color = "#595959";

        if (!status) return "-";

        switch (status.toLowerCase()) {
          case "paid":
            color = "#389e0d"; // green
            break;
          case "pending":
            color = "#cf1322"; // red
            break;
          case "partial paid":
            color = "#fa8c16"; // orange
            break;
          case "overdue":
            color = "#d4380d"; // dark red
            break;
          default:
            color = "#595959";
        }

        return (
          <span style={{ color, fontWeight: 600 }}>
            {status}
          </span>
        );
      },
    },
    subTotal: {
      key: "subTotal", title: "Sub Total", dataIndex: "subTotal",
      render: (amount) => `${parseFloat(amount || 0).toFixed(2)}`,
    },
    discount: {
      key: "discount", title: "Discount", dataIndex: "discount",
      render: (val, record) =>
        record.discountType === "Percentage"
          ? `${val || 0}%`
          : `${parseFloat(val || 0).toFixed(2)}`,
    },
    discountType: {
      key: "discountType", title: "Discount Type", dataIndex: "discountType",
      render: (val) => val || "-",
    },
    gst: {
      key: "gst", title: "GST", dataIndex: "gst",
      render: (amount) => `${parseFloat(amount || 0).toFixed(2)}`,
    },
    actions: {
      key: "actions",
      title: (
        <span>
          <EllipsisOutlined style={{ marginRight: 6 }} />
        </span>
      ),
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key: "print",
            icon: <PrinterOutlined />,
            label: "Print Invoice",
            onClick: () => handlePrint(record),
          },
          ...(record.paymentStatusName?.toLowerCase() !== "paid"
            ? [
              {
                key: "edit",
                icon: <EditOutlined />,
                label: "Edit Invoice",
                onClick: () => handleEdit(record),
              },
            ]
            : []),
          ...(record.paymentStatusName?.toLowerCase() === "paid"
            ? [
              {
                key: "return",
                icon: <RollbackOutlined />,
                label: "Damage and Return",
                onClick: () => handleOpenReturn(record),
              },
            ]
            : []),
          // { type: "divider" },
        ];

        return (
          <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
            <AntdButton type="text" icon={<MoreOutlined />} title="Actions" />
          </Dropdown>
        );
      },
    },
  };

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
    moduleName: "invoice",
    fieldNameToColumnKey: INVOICE_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: INVOICE_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: [],
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/InvoiceFieldLayout/visibility",
    moveEndpoint: "/InvoiceFieldLayout/move",
    labelFormatter: formatFieldLabel,
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns = buildOrderedColumns();


  /* ================= RENDER ================= */
  return (
    <>
      {/* ── Column settings gear ── */}
      {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>
       
      </div> */}



      <Main
        title="Invoice History"
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => {
          setSearchText(value);
          fetchInvoices(1, pagination.pageSize, value);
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

            <RefreshButton onRefresh={() => fetchInvoices(1, pagination.pageSize, searchText)} />

          </>
        }
        columns={columns}
        dataSource={filteredInvoices}
        loading={loading}
        rowKey="invoiceId"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          pageSizeOptions: ["10", "20", "50", "100"],
          showSizeChanger: true,
          showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} invoices`,
          onChange: (page, pageSize) => fetchInvoices(page, pageSize, searchText),
        }}
      />

      {/* =================== VIEW MODAL =================== */}
      <Modal
        title="Invoice Details"
        open={isViewModalOpen}
        onCancel={() => setIsViewModalOpen(false)}
        styles={{ body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" } }}
        width={900}
        footer={[
          <AntdButton key="close" onClick={() => setIsViewModalOpen(false)}>Close</AntdButton>,
          <AntdButton key="payment"
            style={{ backgroundColor: "#0D5C63", borderColor: "#0D5C63", color: "#fff" }}
            onClick={() => { handleRecordPayment(viewInvoice); setIsViewModalOpen(false); }}>
            Record Payment
          </AntdButton>,
          <AntdButton key="print" type="primary" onClick={() => handlePrint(viewInvoice)}>
            Print Invoice
          </AntdButton>,
        ]}
      >
        {viewInvoice && (
          <div>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Invoice Number">{viewInvoice.invoiceNumber}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={getStatusColor(viewInvoice.invoiceStatusName)}>
                  {viewInvoice.invoiceStatusName || "Draft"}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Customer">{viewInvoice.contactName}</Descriptions.Item>
              <Descriptions.Item label="Invoice Date">
                {dayjs(viewInvoice.invoiceDate).format("DD-MM-YYYY")}
              </Descriptions.Item>
              <Descriptions.Item label="Due Date">
                {viewInvoice.dueDate ? dayjs(viewInvoice.dueDate).format("DD-MM-YYYY") : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Total Items">{viewInvoice.totalItems}</Descriptions.Item>
            </Descriptions>

            <Divider />
            <h4>Items</h4>
            <Table
              dataSource={viewInvoice.invoiceItems || viewInvoice.items || []}
              pagination={false} bordered size="small"
              rowKey={(record) => record.invoiceItemId || record.productId}
              columns={[
                { title: "Product", dataIndex: "productName", key: "productName" },
                {
                  title: "Quantity", key: "quantity", align: "center",
                  render: (_, record) => `${getDisplayQty(record)} ${record.unitName || ""}`
                },
                {
                  title: "Amount", dataIndex: "amount", key: "amount",
                  render: (amt) => `${parseFloat(amt || 0).toFixed(2)}`
                },
                { title: "CGST (%)", dataIndex: "cgst", key: "cgst", align: "center" },
                { title: "SGST (%)", dataIndex: "sgst", key: "sgst", align: "center" },
                {
                  title: "Total", key: "total",
                  render: (_, record) => {
                    const qty = getDisplayQty(record);
                    const amt = parseFloat(record.amount || 0);
                    const base = qty * amt;
                    const tax = (base * (parseFloat(record.cgst || 0) + parseFloat(record.sgst || 0))) / 100;
                    return `${(base + tax).toFixed(2)}`;
                  },
                },
              ]}
              locale={{ emptyText: "No Items" }}
            />

            <Divider />
            <Row justify="end">
              <Col span={10}>
                <Descriptions bordered column={1} size="small">
                  <Descriptions.Item label="Sub Total">{parseFloat(viewInvoice.subTotal || 0).toFixed(2)}</Descriptions.Item>
                  <Descriptions.Item label="Discount">
                    {viewInvoice.discountType === "Percentage"
                      ? `${viewInvoice.discount}%`
                      : `${parseFloat(viewInvoice.discount || 0).toFixed(2)}`}
                  </Descriptions.Item>
                  <Descriptions.Item label="Tax (GST)">{parseFloat(viewInvoice.gst || 0).toFixed(2)}</Descriptions.Item>
                  <Descriptions.Item label="Grand Total">
                    <strong>{parseFloat(viewInvoice.total || 0).toFixed(2)}</strong>
                  </Descriptions.Item>
                </Descriptions>
              </Col>
            </Row>
          </div>
        )}
      </Modal>

      {/* =================== INVOICE DAMAGE & RETURN MODAL =================== */}
      <Modal
        title={
          <Space>
            <span>Invoice Damage and Return</span>
            {returnRecord && <Tag color="blue">{returnRecord.invoiceNumber}</Tag>}
          </Space>
        }
        open={isReturnModalOpen}
        onCancel={handleCloseReturnModal}
        width={860}
        footer={null}
        destroyOnClose
        styles={{ body: { maxHeight: '70vh', overflowY: 'auto', overflowX: 'hidden', paddingRight: 4 } }}
      >
        {returnDetailsLoading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <Spin size="large" />
            <p style={{ marginTop: 12 }}>Loading invoice details...</p>
          </div>
        ) : returnRecord ? (
          (() => {
            const orderItems = returnRecord.invoiceItems || returnRecord.items || [];
            const maxRefundable = orderItems.reduce((sum, detail) => {
              return sum + calcItemTotal(detail, getDisplayQty(detail), returnRecord);
            }, 0);

            return (
              <div>
                {/* ── Invoice meta ── */}
                <div style={{ display: "flex", gap: "20px", marginBottom: 8 }}>
                  <span>
                    <strong>Invoice Date:</strong>{" "}
                    {dayjs(returnRecord.invoiceDate).format("DD/MM/YYYY")}
                  </span>
                  <span>
                    <strong>Customer:</strong>{" "}
                    {returnRecord.contactName || returnRecord.customerName || "N/A"}
                  </span>
                </div>

                {/* ── Items table ── */}
                <h4 style={{ marginTop: 10 }}>Items</h4>
                <Table
                  dataSource={returnRecord.invoiceItems || returnRecord.items || []}
                  rowKey={(r) => r.invoiceItemId || r.productId}
                  className="custom-table"
                  pagination={false}
                  size="small"
                  summary={(pageData) => {
                    const grandTotal = pageData.reduce((sum, record) => {
                      return sum + calcItemTotal(record, getDisplayQty(record), returnRecord);
                    }, 0);

                    return (
                      <Table.Summary.Row>
                        <Table.Summary.Cell index={0} colSpan={6}>
                          <strong style={{ float: "right", paddingRight: 8, color: "#333" }}>
                            Grand Total
                          </strong>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={1} align="right">
                          <strong style={{ color: "#0D5C63", fontSize: 15 }}>
                            {grandTotal.toFixed(2)}
                          </strong>
                        </Table.Summary.Cell>
                      </Table.Summary.Row>
                    );
                  }}
                  columns={[
                    {
                      title: "Item Name", key: "productName",
                      render: (_, record) => record.productName || record.names?.productName || "-",
                    },
                    {
                      title: "Unit", key: "unitName",
                      render: (_, record) => record.unitName || record.names?.unitName || "-",
                    },
                    {
                      title: "Invoiced Qty", dataIndex: "quantity",
                      render: (_, record) => getDisplayQty(record),
                    },
                    {
                      title: "Returned Qty", key: "returnedQty",
                      align: "center",
                      render: (_, record) => {
                        const info = existingReturns[record.productId];
                        if (!info || info.returnedQty === 0) return <span style={{ color: "#8c8c8c" }}>—</span>;
                        const displayReturned = getDisplayReturned(record, info.returnedQty);
                        return <span style={{ color: "#fa8c16", fontWeight: 600 }}>{displayReturned} {record.unitName || ""}</span>;
                      },
                    },
                    {
                      title: "Status", key: "returnStatus",
                      align: "center",
                      render: (_, record) => {
                        const info = existingReturns[record.productId];
                        const invoicedQty = getDisplayQty(record);
                        if (!info || info.returnedQty === 0) {
                          return <Tag color="green">No Return</Tag>;
                        }
                        const displayReturned = getDisplayReturned(record, info.returnedQty);
                        if (displayReturned >= invoicedQty) {
                          return <Tag color="red">Fully Returned</Tag>;
                        }
                        return <Tag color="orange">Partially Returned ({displayReturned}/{invoicedQty})</Tag>;
                      },
                    },
                    {
                      title: "Unit Price", dataIndex: "amount",
                      render: (v) => `${parseFloat(v || 0).toFixed(2)}`,
                    },
                    {
                      title: "Total Amount",
                      key: "totalAmount",
                      align: "right",
                      render: (_, record) => {
                        const qty = getDisplayQty(record);
                        const unitPrice = parseFloat(record.amount || 0);
                        const base = qty * unitPrice;

                        const subTotal = parseFloat(returnRecord?.subTotal || 0);
                        const discountVal = parseFloat(returnRecord?.discount || 0);
                        const discountType = (returnRecord?.discountType || "").toLowerCase();
                        let discountRatio = 0;
                        if (subTotal > 0 && discountVal > 0) {
                          const totalDiscountAmt = discountType === "percentage"
                            ? (subTotal * discountVal) / 100
                            : discountVal;
                          discountRatio = totalDiscountAmt / subTotal;
                        }
                        const discountedBase = base * (1 - discountRatio);

                        const cgst = parseFloat(record.cgst || 0);
                        const sgst = parseFloat(record.sgst || 0);
                        const taxAmt = (discountedBase * (cgst + sgst)) / 100;
                        const total = discountedBase + taxAmt;
                        const hasGST = cgst > 0 || sgst > 0;

                        return (
                          <div style={{ textAlign: "right", lineHeight: "1.6" }}>
                            <strong style={{ color: "#0D5C63", fontSize: 14 }}>{total.toFixed(2)}</strong>
                            {hasGST && (
                              <div style={{ fontSize: 11, color: "#8c8c8c", marginTop: 4 }}>
                                <span>Subtotal: {discountedBase.toFixed(2)}</span>
                                <br />
                                <span style={{ color: "#555", fontWeight: 500 }}>
                                  Tax Total: {taxAmt.toFixed(2)}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      },
                    },
                  ]}
                />

                {/* ── Return form ── */}
                <Form
                  form={returnForm}
                  layout="vertical"
                  style={{ marginTop: 20 }}
                  onFinish={handleReturnSubmit}
                  onValuesChange={() => {
                    const formItems = returnForm.getFieldValue("items") || [];
                    const orderItems = returnRecord?.invoiceItems || returnRecord?.items || [];
                    const total = formItems.reduce((sum, item) => {
                      if (!item?.productId || !item?.quantity) return sum;
                      const matched = orderItems.find((d) => d.productId === item.productId);
                      return sum + calcItemTotal(matched, item.quantity, returnRecord);
                    }, 0);
                    setSettlementAmount(parseFloat(total.toFixed(2)));
                  }}
                >
                  {(() => {
                    const hasReturnableItems = orderItems.some((detail) => {
                      const info = existingReturns[detail.productId];
                      const invoicedQty = getDisplayQty(detail);
                      const displayReturned = info ? getDisplayReturned(detail, info.returnedQty) : 0;
                      return displayReturned < invoicedQty;
                    });

                    // ── ALL FULLY RETURNED ──────────────────────────────────────────
                    if (!hasReturnableItems) {
                      return (
                        <>
                          <div style={{
                            textAlign: "center",
                            padding: "16px",
                            background: "#fff1f0",
                            borderRadius: 6,
                            border: "1px solid #ffccc7",
                            color: "#cf1322",
                            fontWeight: 500,
                            fontSize: 13,
                            marginBottom: 16,
                          }}>
                            All items in this invoice have been fully returned. No further returns are possible.
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <AntdButton onClick={handleCloseReturnModal}>Close</AntdButton>
                          </div>
                        </>
                      );
                    }

                    // ── HAS RETURNABLE ITEMS ────────────────────────────────────────
                    return (
                      <>
                        <Form.List name="items">
                          {(fields, { add, remove }) => (
                            <>
                              {fields.map(({ key, name, ...restField }, index) => {
                                return (
                                  <Row gutter={16} key={key} align="middle">
                                    <Col span={7}>
                                      <Form.Item
                                        {...restField}
                                        name={[name, "productId"]}
                                        label="Item"
                                        rules={[{ required: true, message: "Please select an item" }]}
                                      >
                                        <Select
                                          placeholder="Select Item"
                                          style={{ width: "100%" }}
                                          showSearch
                                          optionFilterProp="label"
                                          allowClear
                                          onChange={async (val) => {
                                            const detail = orderItems.find((d) => d.productId === val);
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
                                              } catch { /* silent */ }
                                            }
                                          }}
                                          options={orderItems
                                            .filter((detail) => {
                                              const info = existingReturns[detail.productId];
                                              const invoicedQty = getDisplayQty(detail);
                                              const displayReturned = info ? getDisplayReturned(detail, info.returnedQty) : 0;
                                              if (displayReturned >= invoicedQty) return false;
                                              const otherSelectedIds = fields
                                                .filter((_, i) => i !== index)
                                                .map((f) => returnForm.getFieldValue(["items", f.name, "productId"]));
                                              const currentValue = returnForm.getFieldValue(["items", name, "productId"]);
                                              return !otherSelectedIds.includes(detail.productId) || detail.productId === currentValue;
                                            })
                                            .map((detail) => {
                                              const info = existingReturns[detail.productId];
                                              const displayReturned = info ? getDisplayReturned(detail, info.returnedQty) : 0;
                                              const invoicedQty = getDisplayQty(detail);
                                              const remaining = invoicedQty - displayReturned;
                                              const label = `${detail.productName || `Product #${detail.productId}`}${displayReturned > 0 ? ` (${remaining} remaining)` : ""}`;
                                              return { value: detail.productId, label };
                                            })}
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
                                          const matched = orderItems.find((d) => d.productId === selectedId);
                                          const unitName = matched?.unitName || matched?.names?.unitName || "";
                                          const alreadyReturned = (() => {
                                            const info = existingReturns[selectedId];
                                            if (!info || info.returnedQty === 0) return 0;
                                            return getDisplayReturned(matched, info.returnedQty);
                                          })();
                                          const maxQty = matched
                                            ? getDisplayQty(matched) - alreadyReturned
                                            : Infinity;
                                          return (
                                            <Form.Item
                                              {...restField}
                                              name={[name, "quantity"]}
                                              label="Qty"
                                              rules={[
                                                { required: true, message: "Required" },
                                                {
                                                  validator(_, value) {
                                                    if (!value || !matched || value <= maxQty) return Promise.resolve();
                                                    return Promise.reject(new Error(`Max ${maxQty} ${unitName || "units"}`));
                                                  },
                                                },
                                              ]}
                                            >
                                              <Space.Compact style={{ width: "100%" }}>
                                                <InputNumber style={{ width: "100%" }} min={1} placeholder="Qty" />
                                                <Select
                                                  value={unitName || "unit"}
                                                  disabled
                                                  style={{ minWidth: 90, maxWidth: 140, width: "auto", flexShrink: 0 }}
                                                  options={[{ value: unitName || "unit", label: unitName || "unit" }]}
                                                />
                                              </Space.Compact>
                                            </Form.Item>
                                          );
                                        }}
                                      </Form.Item>
                                    </Col>

                                    <Col span={7}>
                                      <Form.Item
                                        {...restField}
                                        name={[name, "reason"]}
                                        label="Reason"
                                        rules={[{ required: true, message: "Reason is required" }]}
                                      >
                                        <Input.TextArea rows={1} />
                                      </Form.Item>
                                    </Col>

                                    <Col span={4}>
                                      <Form.Item label=" ">
                                        <div style={{ display: "flex", gap: 8 }}>
                                          <AntdButton
                                            type="dashed"
                                            onClick={() => remove(name)}
                                            icon={<DeleteOutlined />}
                                            style={{ border: "1px solid red", color: "red" }}
                                          />
                                          {index === fields.length - 1 && (
                                            <AntdButton
                                              type="dashed"
                                              onClick={() => add()}
                                              icon={<PlusCircleOutlined />}
                                              style={{ border: "1px solid green", color: "green" }}
                                            />
                                          )}
                                        </div>
                                      </Form.Item>
                                    </Col>
                                  </Row>
                                );
                              })}

                              {fields.length === 0 && (
                                <Form.Item>
                                  <AntdButton
                                    onClick={() => add()}
                                    icon={<PlusCircleOutlined />}
                                    className="custom-btn"
                                    type="primary"
                                  >
                                    Return Item
                                  </AntdButton>
                                </Form.Item>
                              )}
                            </>
                          )}
                        </Form.List>

                        {/* ── Settlement ── */}
                        <Divider style={{ margin: "16px 0 12px" }}>
                          <span style={{ fontSize: 13, color: "#888" }}>Settlement</span>
                        </Divider>

                        <Row gutter={16} align="middle">
                          <Col span={10}>
                            <Form.Item label="Refund method" style={{ marginBottom: 0 }}>
                              <Radio.Group
                                value={settlementType}
                                onChange={(e) => setSettlementType(e.target.value)}
                                optionType="button"
                                buttonStyle="solid"
                                size="small"
                                options={[
                                  { label: "Credit note", value: "credit" },
                                  { label: "Cash refund", value: "cash" },
                                ]}
                              />
                            </Form.Item>
                          </Col>

                          <Col span={7}>
                            <Form.Item label="Amount" style={{ marginBottom: 0 }}>
                              <InputNumber
                                style={{ width: "100%" }}
                                min={0}
                                max={parseFloat(maxRefundable.toFixed(2))}
                                precision={2}
                                value={settlementAmount}
                                onChange={(v) => setSettlementAmount(v || 0)}
                                placeholder="0.00"
                              />
                            </Form.Item>
                          </Col>

                          <Col span={7}>
                            <Form.Item label=" " style={{ marginBottom: 0 }}>
                              <AntdButton
                                size="small"
                                type="dashed"
                                style={{ fontSize: 12 }}
                                onClick={() => {
                                  const formItems = returnForm.getFieldValue("items") || [];
                                  const orderItems = returnRecord?.invoiceItems || returnRecord?.items || [];
                                  const total = formItems.reduce((sum, item) => {
                                    if (!item?.productId || !item?.quantity) return sum;
                                    const matched = orderItems.find((d) => d.productId === item.productId);
                                    return sum + calcItemTotal(matched, item.quantity, returnRecord); // ✅ fixed
                                  }, 0);
                                  setSettlementAmount(parseFloat(total.toFixed(2)));
                                }}
                              >
                                Auto-fill from items
                              </AntdButton>
                            </Form.Item>
                          </Col>
                        </Row>

                        {settlementType === "credit" && (
                          <div style={{
                            marginTop: 10, padding: "8px 12px", background: "#e6f4ff",
                            borderRadius: 6, fontSize: 12, color: "#0958d9", border: "1px solid #91caff",
                          }}>
                            A credit note of{" "}
                            <strong>{parseFloat(settlementAmount || 0).toFixed(2)}</strong>{" "}
                            will be added to this customer's account (status:{" "}
                            <em>Pending</em> — can be used against future invoices).
                          </div>
                        )}
                        {settlementType === "cash" && (
                          <div style={{
                            marginTop: 10, padding: "8px 12px", background: "#f6ffed",
                            borderRadius: 6, fontSize: 12, color: "#389e0d", border: "1px solid #b7eb8f",
                          }}>
                            A cash refund of{" "}
                            <strong>{parseFloat(settlementAmount || 0).toFixed(2)}</strong>{" "}
                            will be recorded and marked <em>Settled</em> immediately.
                          </div>
                        )}

                        {/* ── Submit row ── */}
                        <Form.Item style={{ textAlign: "right", marginBottom: 0, marginTop: 16 }}>
                          <Space>
                            <AntdButton onClick={handleCloseReturnModal}>Cancel</AntdButton>
                            <AntdButton type="primary" htmlType="submit" loading={returnLoading} className="custom-btn">
                              Submit Return
                            </AntdButton>
                          </Space>
                        </Form.Item>
                      </>
                    );
                  })()}
                </Form>
              </div>
            );
          })()
        ) : (
          <p>Loading...</p>
        )}
      </Modal>
    </>
  );
};

export default InvoiceHistory;