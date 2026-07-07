import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Row,Col,Input,Card,Table, Typography,Select,Form,DatePicker,Popconfirm,Modal,Divider,Descriptions,Button as Antdbutton,Spin,Tag,Radio,
} from "antd";
import {
  PlusOutlined,
  DeleteOutlined,
  CloudDownloadOutlined,
  PrinterOutlined,
  PlusCircleOutlined,
  SettingFilled,
  SettingOutlined,
  LoadingOutlined,
  MailOutlined
} from "@ant-design/icons";
import instance from "../../Axios";
import {
  showSuccessToast,
  showErrorToast,
  showWarningToast,
} from "../../utils/toastutils";
import dayjs from "dayjs";
import { useLocation, useNavigate } from "react-router-dom";
import ContactSelect from "../../utils/ContactSelect";
import { printInvoice } from "../../utils/Printinvoice";
import AddEditContactModal from "../Modal/AddEditContactModal";
import { useIndustry } from "../../Context/IndustryContext";
import ItemSelect,{clearStockCache} from "../../utils/ItemSelect";
import { getIndustryTypeLabel } from "../../utils/constant";
import InvoiceNumberConfigModal from "./Invoicenumberconfigmodal";
import SendInvoiceMailModal from "../../utils/SendInvoiceMailModal";
import { isSubUnitOf } from "../../utils/unitHelpers";
import RefreshButton from "../button/RefreshButton";

const { Text } = Typography;
const { Option } = Select;

const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card", "Other"];

// ── Make a fresh empty row ──────────────────────────────────────────
const makeEmptyRow = () => ({
  key: Date.now().toString(),
  productId: null,
  productName: "",
  hsnCode: "",
  unitId: null,
  unitName: "",
  quantity: 1,
  unitPerQty: 1,
  perUnitQuantity: 1,
  price: 0,
  unitPrice: 0,
  mrp: 0,
  total: 0,
  cgst: 0,
  sgst: 0,
  batchId: null,
  batchNumber: "",
  description: "",
  dynamicFields: {},
});

// ── Payment status badge helper ─────────────────────────────────────
const PaymentStatusBadge = ({ status }) => {
  if (!status) return <Tag color="error">Unpaid</Tag>;
  const s = status.toLowerCase();
  if (s === "paid") return <Tag color="success">Paid</Tag>;
  if (s === "partial") return <Tag color="warning">Partial</Tag>;
  return <Tag color="error">Unpaid</Tag>;
};

const InvoiceForm = () => {
  const [form] = Form.useForm();
  const [rowForm] = Form.useForm();
  const [contactForm] = Form.useForm();
  const [paymentForm] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();

  const [contacts, setContacts] = useState([]);
  const [products, setProducts] = useState([]);
  const [tableData, setTableData] = useState([]);
  const [editingKey, setEditingKey] = useState("");
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("amount");
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [lastBilledAmount, setLastBilledAmount] = useState(0);
  const [contactRefreshKey, setContactRefreshKey] = useState(0);
  const [contactCredits, setContactCredits] = useState([]);
  const [useCredit, setUseCredit] = useState(false);
  const [creditAmountToUse, setCreditAmountToUse] = useState(0);

  const [batchData, setBatchData] = useState({});
  const [showBatch, setShowBatch] = useState(false);
  const [invoiceNumberLoading, setInvoiceNumberLoading] = useState(false);
  const [sendMailModalVisible, setSendMailModalVisible] = useState(false);
  const [savedInvoiceIdForMail, setSavedInvoiceIdForMail] = useState(null);
  const [mailContactName, setMailContactName] = useState("");
  const [mailContactEmail, setMailContactEmail] = useState("");
  const [saveAndSendLoading, setSaveAndSendLoading] = useState(false);
  const [stockRefreshKey, setStockRefreshKey] = useState(0);
  const [watchedUnitId, setWatchedUnitId] = useState(null);
  

  // ── Payment status state ────────────────────────────────────────
  const [currentPaymentStatus, setCurrentPaymentStatus] = useState("Unpaid");

  // ── Edit-mode payment state ─────────────────────────────────────
  const [loadedPaymentStatus, setLoadedPaymentStatus] = useState(null); // "Paid" | "Partial" | "Unpaid" | null
  const [balanceAmount, setBalanceAmount] = useState(0);
  const [paymentDetails, setPaymentDetails] = useState([]);

  const productsRef = useRef([]);
  const [units, setUnits] = useState([]);
  const unitsRef = useRef([]);
  const tableRef = useRef(null);

  const industryId = Number(localStorage.getItem("industryId"));
  const [applyGST, setApplyGST] = useState(true);
  const [applyRoundOff, setApplyRoundOff] = useState(true);
  const [applyDiscount, setApplyDiscount] = useState(false);

  const [collectPayment, setCollectPayment] = useState(false);
  const [paymentStatuses, setPaymentStatuses] = useState([]);
  const [paymentAction, setPaymentAction] = useState(null);

  const [selectedContactId, setSelectedContactId] = useState(null);
  const [selectedContactTypeCode, setSelectedContactTypeCode] = useState(null);

  const [editingContactId, setEditingContactId] = useState(null);
  const [invoiceFields, setInvoiceFields] = useState([]);

  const [loading, setLoading] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

const { invoiceId, currentMode: mode, quotationData, prefillContact } = location.state || {};
  const [currentMode, setCurrentMode] = useState(mode || "create");
  const [invoiceStatuses, setInvoiceStatuses] = useState([]);
  const [saveLoading, setSaveLoading] = useState(false);
  const [printBtnLoading, setPrintBtnLoading] = useState(false);
  const { industryDetails, loading: industryLoading } = useIndustry();
  const industryType = localStorage.getItem("industryType");
  const industryTypeLabel = getIndustryTypeLabel(industryType);
  const contactType = industryType === "Service" ? "client" : "customer";

  const isServiceIndustry = industryType === "Service";

  const user = JSON.parse(localStorage.getItem("user"));
  const industryCode = user?.industryCode;

  const [numberConfigVisible, setNumberConfigVisible] = useState(false);
  const [invoicePrefix, setInvoicePrefix] = useState("INV-");
  const [invoiceNextNumber, setInvoiceNextNumber] = useState("00001");
  const [invoiceNumberMode, setInvoiceNumberMode] = useState("auto");


  const getUnitType = (unitName = "") => {
    const u = unitName.toLowerCase().trim();
    if (u === "box" || u === "boxes") return "box";
    if (u === "piece" || u === "pcs" || u === "pieces") return "piece";
    if (u === "units" || u === "unit") return "unit";
    return "other";
  };
  const isSubUnit = (selectedUnitId, productUnitId, units) => {
  const primaryUnit = units.find(u => u.unitId === productUnitId);
  return primaryUnit?.subUnitId === selectedUnitId;
};

 // REPLACE computePrice:
const computePrice = (unitName, unitPrice, mrp, isSub = false, perUnit = 1) => {
  const uType = getUnitType(unitName || "");
  if (uType === "piece") return parseFloat(unitPrice || 0);
  if (isSub && perUnit > 1) return parseFloat((mrp / perUnit).toFixed(4));
  return parseFloat(mrp || 0);
};

   const isContactModalOpenRef = useRef(false);
   const findParentUnit = (unitId) =>
  unitsRef.current.find(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(unitId)
  ) ||
  (() => {
    const selectedUnit = unitsRef.current.find(u => Number(u.unitId) === Number(unitId));
    return unitsRef.current.find(
      u => u.subUnitName?.trim().toLowerCase() === selectedUnit?.unitName?.trim().toLowerCase()
    ) ? { isFallback: true } : null;
    // returns truthy if this unit is someone's subUnitName
  })();
  const isSubUnitByIdOrName = (unitId) => {
  const byId = unitsRef.current.some(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(unitId)
  );
  if (byId) return true;
  const selectedUnit = unitsRef.current.find(u => Number(u.unitId) === Number(unitId));
  if (!selectedUnit) return false;
  return unitsRef.current.some(
    (u) => u.subUnitName?.trim().toLowerCase() === selectedUnit.unitName?.trim().toLowerCase()
  );
};

  useEffect(() => { productsRef.current = products; }, [products]);
  useEffect(() => { unitsRef.current = units; }, [units]);
  useEffect(() => {
    isContactModalOpenRef.current = isContactModalOpen;
  }, [isContactModalOpen]);

  // ── Click-outside → auto-save editing row ────────────────────────
// ── Click-outside → auto-save editing row ────────────────────────
useEffect(() => {
  const handleClickOutside = (e) => {
    if (isContactModalOpenRef.current) return;

    // Don't save if clicking inside an AntD dropdown portal or popup
    const isInsidePopup = e.target.closest(
      '.ant-select-dropdown, .ant-picker-dropdown, .ant-popover, .ant-tooltip, .ant-modal, .ant-dropdown'
    );
    if (isInsidePopup) return;

    if (editingKey && tableRef.current && !tableRef.current.contains(e.target)) {
      save(editingKey);
    }
  };
  document.addEventListener("mousedown", handleClickOutside);
  return () => document.removeEventListener("mousedown", handleClickOutside);
}, [editingKey, tableData, applyGST]);
  // ── Derive payment status from collectPayment + payment form ─────
  useEffect(() => {
    if (!collectPayment) {
      // In edit mode, keep the loaded status when unchecking payment
      if (currentMode === "edit" && loadedPaymentStatus) {
        setCurrentPaymentStatus(loadedPaymentStatus);
      } else {
        setCurrentPaymentStatus("Unpaid");
      }
      return;
    }
    const paidRaw = parseFloat(paymentForm.getFieldValue("paidAmount") || 0);
    const paid = paidRaw + (useCredit ? (creditAmountToUse || 0) : 0);
    const grand = totals?.grandTotal || 0;
    if (paid <= 0) setCurrentPaymentStatus("Unpaid");
    else if (paid >= grand) setCurrentPaymentStatus("Paid");
    else setCurrentPaymentStatus("Partial");
  }, [collectPayment]); // eslint-disable-line react-hooks/exhaustive-deps

  const getStockForRow = (rowKey, batchId) => {
    const rowBatch = batchData[rowKey] || {};
    if (rowBatch.noBatch && rowBatch.stockSummary?.length > 0) return rowBatch.stockSummary[0];
    if (!batchId || !rowBatch.batchList?.length) return null;
    const idx = rowBatch.batchList.findIndex((b) => b.productBatchId === batchId);
    if (idx === -1) return null;
    return rowBatch.stockSummary?.[idx] || null;
  };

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

  const fetchContactEmail = async (contactId) => {
    if (!contactId) return "";
    try {
      const res = await instance.get(`/Contact/${contactId}`);
      const contact = Array.isArray(res.data) ? res.data[0] : res.data;
      setMailContactName(contact?.contactName || contact?.name || "");
      setMailContactEmail(contact?.email || "");
      return contact?.email || "";
    } catch {
      return "";
    }
  };

  const fetchBatchFeature = async () => {
    try {
      const res = await instance.get(`/PurchaseBatchFeature`);
      const data = Array.isArray(res.data) ? res.data : [res.data];
      const record = data.find((r) => r.industryId == industryId);
      if (record) setShowBatch(record.isBatchEnabled);
    } catch (err) {
      console.error("Failed to fetch batch feature", err);
    }
  };

  const fetchPaymentStatuses = async () => {
    try {
      const res = await instance.get(`/PaymentStatus/industry/${industryId}`);
      setPaymentStatuses(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch payment statuses", err);
    }
  };

  const fetchServiceProducts = async () => {
    try {
      const res = await instance.get(`/Product/by-industry/${industryId}`);
      const data = Array.isArray(res.data) ? res.data : [];
      setProducts(data);
      productsRef.current = data;
    } catch {
    //   showErrorToast("Failed to load products");
    }
  };

  const fetchContactType = async (contactId) => {
    if (!contactId) return null;
    try {
      const res = await instance.get(`/Contact/${contactId}`);
      const contact = Array.isArray(res.data) ? res.data[0] : res.data;
      const typeCode =
        contact?.typeCode || contact?.contactTypeCode || contact?.contactTypeName ||
        contact?.contactType?.typeCode || contact?.contactType?.typeName || null;
      const upper = typeCode?.toUpperCase() || null;
      setSelectedContactTypeCode(upper);
      return upper;
    } catch {
      return null;
    }
  };

  const upgradeLeadContactIfNeeded = async (contactId) => {
    if (!contactId || selectedContactTypeCode !== "LEAD") return;
    try {
      const res = await instance.get(`/ContactType/by-industry/${industryId}`);
      const contactTypes = Array.isArray(res.data) ? res.data : [];
      const targetCode = isServiceIndustry ? "CLIENT" : "CUSTOMER";
      const targetType = contactTypes.find((t) => t.typeCode?.toUpperCase() === targetCode);
      if (!targetType) { console.warn(`Contact type "${targetCode}" not found`); return; }
      await instance.put(`/ContactDynamic/update-contact-type/${contactId}?contactTypeId=${targetType.contactTypeId}`);
      showSuccessToast(`Contact upgraded to ${targetType.typeName}`);
      setSelectedContactTypeCode(targetCode);
    } catch {
      console.warn("Failed to upgrade contact type");
    }
  };

  useEffect(() => {
  const handleWheel = (e) => {
    if (document.activeElement.type === "number") {
      document.activeElement.blur();
    }
  };
  document.addEventListener("wheel", handleWheel, { passive: false });
  return () => document.removeEventListener("wheel", handleWheel);
}, []);

  useEffect(() => {
    const init = async () => {
      clearStockCache(industryId);
      const [fetchedUnits] = await Promise.all([
        fetchUnits(),
        fetchContacts(),
        fetchInvoiceStatuses(),
        fetchInvoiceFields(),
        fetchBatchFeature(),
        fetchPaymentStatuses(),
        isServiceIndustry ? fetchServiceProducts() : Promise.resolve(),
      ]);

      const fetchedProducts = productsRef.current || [];

      if (quotationData) {
        populateFromQuotation(quotationData, fetchedProducts);
      } else if (currentMode === "edit" && invoiceId) {
        setEditLoading(true);
        try {
          await fetchInvoiceDetails(invoiceId, fetchedProducts, fetchedUnits || []);
        } finally {
          setEditLoading(false);
        }
      } else {
        fetchNextInvoiceNumber();
        const defaultRow = makeEmptyRow();
        setTableData([defaultRow]);
        rowForm.setFieldsValue(defaultRow);
        setEditingKey(defaultRow.key);
        setCurrentPaymentStatus("Unpaid");

       if (prefillContact?.contactId) {
  setLoading(true); // 👈 start loading

  showSuccessToast("Converted to invoice successfully");

  form.setFieldsValue({ contactId: prefillContact.contactId });
  setSelectedContactId(prefillContact.contactId);

  await fetchContactType(prefillContact.contactId);
  await fetchContactCredits(prefillContact.contactId);
  await fetchContactEmail(prefillContact.contactId);

  setLoading(false); // 👈 stop loading
}
        
      }
    };
    init();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const populateFromQuotation = (quotation, productsList) => {
    const safeProductsList = Array.isArray(productsList) ? productsList : [];
    form.setFieldsValue({
      contactId: quotation.contactId,
      invoiceDate: dayjs(),
      validTill: quotation.validTill ? dayjs(quotation.validTill) : null,
    });
    setSelectedContactId(quotation.contactId);
    if (quotation.contactId) fetchContactType(quotation.contactId);
    setDiscount(quotation.discount || 0);
    const discType = quotation.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount";
    setDiscountType(discType);
    const itemsArray = quotation.quotationItems || quotation.items || [];
    const formattedItems = itemsArray.map((item, index) => {
      const pid = item.productId;
      const matchedProduct =
        safeProductsList.find((p) => p.productId === pid) ||
        safeProductsList.find((p) => p.productId === Number(pid));
      const key = `${Date.now() + index}`;
      const unitName = item.unitName || "";
      const uType = getUnitType(unitName);
      const isPiece = uType === "piece";
      const actualPieces = parseFloat(item.quantity || 0);
      const perUnitQuantity = parseFloat(item.perUnitQuantity ?? matchedProduct?.perUnitQuantity ?? 1);
      let quantity, unitPerQty;
      if (item.displayQuantity) {
        const dq = parseFloat(item.displayQuantity);
        quantity = isPiece ? 1 : dq;
        unitPerQty = isPiece ? dq : 1;
      } else if (isPiece) {
        quantity = 1;
        unitPerQty = actualPieces;
      } else {
        quantity = perUnitQuantity > 0 ? Math.floor(actualPieces / perUnitQuantity) : actualPieces;
        unitPerQty = 1;
      }
      if (pid && !isServiceIndustry) fetchBatchStock(pid, key);
      return {
        key,
        productId: item.productId,
        productName: matchedProduct?.productName || item.productName || "Unknown Product",
        hsnCode: item.hsnCode || matchedProduct?.hsnCode || "",
        unitId: item.unitId ?? matchedProduct?.unitId ?? null,
        unitName, quantity, unitPerQty, perUnitQuantity,
        price: item.amount || 0,
        unitPrice: matchedProduct?.unitPrice || 0,
        mrp: matchedProduct?.mrp || 0,
        cgst: item.cgst || 0,
        sgst: item.sgst || 0,
        total: calculateItemTotal({ quantity, amount: item.amount || 0, cgst: item.cgst || 0, sgst: item.sgst || 0 }),
        batchId: null, batchNumber: "",
        description: item.description || "",
        dynamicFields: {},
      };
    });
    setTableData(formattedItems);
    setEditingKey("");
    setCurrentPaymentStatus("Unpaid");
    fetchNextInvoiceNumber();
    showSuccessToast("Quotation data loaded successfully");
  };

  const fetchBatchStock = async (itemId, rowKey, existingBatchId = null) => {
    setBatchData((prev) => ({
      ...prev,
      [rowKey]: { stockSummary: [], batchList: [], loading: true, selectedBatchId: existingBatchId, noBatch: false },
    }));
    try {
      const res = await instance.get(`/Productbatch/product-stock/${itemId}`, { params: { industryId } });
      const stockSummary = res.data?.stockSummary || [];
      const batchList = res.data?.batchList || [];
      const noBatch = batchList.length === 0;
      setBatchData((prev) => ({
        ...prev,
        [rowKey]: { stockSummary, batchList, loading: false, selectedBatchId: existingBatchId, noBatch },
      }));
      if (noBatch && stockSummary[0]) {
        const stockInfo = stockSummary[0];
        const unitPrice = stockInfo.unitPrice || 0;
        const mrp = stockInfo.mrp || 0;
        setTableData((prev) =>
          prev.map((row) => {
            if (row.key !== rowKey) return row;
            const rowIsSub = isSubUnitByIdOrName(row.unitId);
            const rowPerUnit = parseFloat(row.perUnitQuantity || stockInfo.perUnitQuantity || 1);
            const newPrice = rowIsSub && rowPerUnit > 1
              ? parseFloat((mrp / rowPerUnit).toFixed(4))
              : computePrice(row.unitName || "", unitPrice, mrp);
            return { ...row, unitPrice, mrp, price: newPrice };
          })
        );
        const currentUnitIdForPrice = rowForm.getFieldValue("unitId");
        const currentPerUnit = parseFloat(rowForm.getFieldValue("perUnitQuantity") || stockInfo.perUnitQuantity || 1);
        const currentIsSub = isSubUnitByIdOrName(currentUnitIdForPrice);
        rowForm.setFieldsValue({
          unitPrice, mrp,
          price: currentIsSub && currentPerUnit > 1
            ? parseFloat((mrp / currentPerUnit).toFixed(4))
            : computePrice(rowForm.getFieldValue("unitName") || "", unitPrice, mrp),
        });
      }
      if (!noBatch && existingBatchId) {
        const batchIdx = batchList.findIndex((b) => b.productBatchId === existingBatchId);
        if (batchIdx >= 0) {
          const stockInfo = stockSummary[batchIdx] || {};
          setTableData((prev) =>
            prev.map((row) => {
              if (row.key !== rowKey) return row;
              return { ...row, unitPrice: stockInfo.unitPrice || row.unitPrice || 0, mrp: stockInfo.mrp || row.mrp || 0 };
            })
          );
        }
      }
    } catch {
      setBatchData((prev) => ({
        ...prev,
        [rowKey]: { stockSummary: [], batchList: [], loading: false, selectedBatchId: existingBatchId, noBatch: false },
      }));
    //   showErrorToast("Failed to load batch stock");
    }
  };

  // ── Helper: resolve payment status from invoice data ────────────
  // Backend sometimes returns null at top-level paymentStatusName but has
  // the real status inside paymentDetails[].statusName — this handles both.
  const resolveInvoicePaymentStatus = (invoiceData) => {
  const normalizeStatus = (raw) => {
    if (!raw || raw.toLowerCase() === "null") return null;
    const lower = raw.toLowerCase();
    if (lower === "paid") return "Paid";
    if (lower.includes("partial")) return "Partial";
    if (lower === "unpaid" || lower === "pending") return "Unpaid";
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  };

  const topLevel =
    invoiceData.paymentStatusName ||
    invoiceData.paymentStatus?.statusName ||
    (typeof invoiceData.paymentStatus === "string" ? invoiceData.paymentStatus : null);

  const normalized = normalizeStatus(topLevel);
  if (normalized) return normalized;

  const details = invoiceData.paymentDetails || [];
  if (details.length > 0) {
    const sorted = [...details].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const latestStatus = sorted[0]?.statusName;
    const normalizedLatest = normalizeStatus(latestStatus);
    if (normalizedLatest) return normalizedLatest;
  }

  const balance = Number(invoiceData.balanceAmount ?? 0);
  const total = Number(invoiceData.total ?? 0);
  if (total > 0 && balance <= 0) return "Paid";
  if (total > 0 && balance > 0 && balance < total) return "Partial";

  return "Unpaid";
};
  const fetchInvoiceDetails = async (id, productsList, unitsList) => {
    const safeProductsList = Array.isArray(productsList) ? productsList : [];
    const safeUnitsList = Array.isArray(unitsList) ? unitsList : [];
    try {
      setLoading(true);
      const response = await instance.get(`/Invoice/${id}`);
      const invoice = response.data;
      const invoiceData = Array.isArray(invoice) ? invoice[0] : invoice;
      if (!invoiceData) { showErrorToast("No invoice data found"); return; }

      form.setFieldsValue({
        contactId: invoiceData.contactId,
        invoiceNumber: invoiceData.invoiceNumber,
        invoiceDate: invoiceData.invoiceDate ? dayjs(invoiceData.invoiceDate) : null,
        validTill: invoiceData.validTill ? dayjs(invoiceData.validTill) : null,
        invoiceStatusId: invoiceData.invoiceStatusId,
      });
      setSelectedContactId(invoiceData.contactId);
      setDiscount(invoiceData.discount || 0);
      const discType = invoiceData.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount";
      setDiscountType(discType);
      setApplyDiscount(!!(invoiceData.discount && invoiceData.discount > 0));
      const savedRoundOff = Number(invoiceData.roundOff);
      setApplyRoundOff(!isNaN(savedRoundOff) && savedRoundOff !== 0);
      const itemsArray = invoiceData.items || invoiceData.invoiceItems || [];
      setApplyGST(itemsArray.some((item) => Number(item.cgst) > 0 || Number(item.sgst) > 0));

      // ── Resolve payment status (handles null top-level, falls back to paymentDetails) ──
      const normalizedStatus = resolveInvoicePaymentStatus(invoiceData);
      setCurrentPaymentStatus(normalizedStatus);
      setLoadedPaymentStatus(normalizedStatus);

      // ── Load balance and payment details ───────────────────────
      const balance = Number(invoiceData.balanceAmount ?? 0);
      setBalanceAmount(balance);
      setPaymentDetails(invoiceData.paymentDetails || []);

      // ── Auto-configure collect payment panel ───────────────────
      if (normalizedStatus === "Paid") {
        setCollectPayment(false);
      } else if (normalizedStatus === "Partial") {
        setCollectPayment(true);
        setTimeout(() => {
          paymentForm.setFieldsValue({ paidAmount: balance > 0 ? balance : "" });
        }, 0);
      } else {
        setCollectPayment(false);
      }

      const dynamicFieldMap = {};
      (invoiceData.invoiceFieldValues || []).forEach((field) => {
        dynamicFieldMap[field.invoiceFieldId] = field.fieldValue;
      });
      if (itemsArray.length === 0) { showWarningToast("No items found in this invoice"); return; }
      const formattedItems = itemsArray.map((item, index) => {
        const pid = item.productId;
        const matchedProduct =
          safeProductsList.find((p) => p.productId === pid) ||
          safeProductsList.find((p) => p.productId === Number(pid));
        const unitId = item.unitId ?? matchedProduct?.unitId ?? null;
        const matchedUnit = safeUnitsList.find((u) => Number(u.unitId) === Number(unitId));
        const unitName = item.unitName || matchedUnit?.unitName || matchedProduct?.unitName || "";
        const hsnCode = item.hsnCode != null && item.hsnCode !== "" ? item.hsnCode : matchedProduct?.hsnCode || "";
        const uType = getUnitType(unitName);
        const isPiece = uType === "piece";
        const isBox = uType === "box";
        const actualPieces = parseFloat(item.quantity || 0);
        const perUnitQuantity = matchedProduct?.perUnitQuantity ?? item.perUnitQuantity ?? 1;
        const unitPrice = isPiece ? item.amount ?? matchedProduct?.unitPrice ?? 0 : matchedProduct?.unitPrice || item.unitPrice || 0;
        const mrp = isPiece ? matchedProduct?.mrp ?? item.mrp ?? 0 : matchedProduct?.mrp || item.mrp || item.amount || 0;
        const itemIsSubUnit = safeUnitsList.some(
  (u) => u.subUnitId != null && Number(u.subUnitId) === Number(unitId)
);
        // DB stores Amount as the parent-unit price (e.g. \u20b960/Liter).
        // The row's `price` must be the per-sub-unit price (e.g. \u20b90.06/ml)
        // so that totals (unitPerQty * price) and buildPayload (Amount) are correct.
        const rawAmount = parseFloat(item.amount || 0);
        const resolvedPerUnit = parseFloat(item.perUnitQuantity || matchedProduct?.perUnitQuantity || 1);
        const price = itemIsSubUnit && resolvedPerUnit > 1
          ? parseFloat((rawAmount / resolvedPerUnit).toFixed(4))
          : rawAmount;

let quantity, unitPerQty;
if (item.displayQuantity) {
  const dq = parseFloat(item.displayQuantity);
  if (itemIsSubUnit) {
    // Sub-unit sale: displayQty is the gram/ml count, goes into unitPerQty
    quantity = 1;
    unitPerQty = dq;
  } else {
    quantity = dq;
    unitPerQty = 1;
  }
} else if (itemIsSubUnit) {
  // Sub-unit: actualPieces IS already the sub-unit count (e.g. 500 grams)
  quantity = 1;
  unitPerQty = actualPieces;
} else if (perUnitQuantity > 1) {
  // Primary unit with sub-units (e.g. Kg with perUnit=1000)
  quantity = Math.floor(actualPieces / perUnitQuantity) || actualPieces;
  unitPerQty = 1;
} else {
  // Simple unit (no sub-unit relationship)
  quantity = actualPieces;
  unitPerQty = 1;
}
        const rowKey = `${item.invoiceItemId || Date.now() + index}`;
        const existingBatchId = item.productBatchId || null;
        if (pid && !isServiceIndustry) fetchBatchStock(pid, rowKey, existingBatchId);
        return {
          key: rowKey,
          invoiceItemId: item.invoiceItemId,
          productId: item.productId,
          productName: matchedProduct?.productName || item.productName || "Unknown Product",
          hsnCode, unitId, unitName, unitPrice, mrp, perUnitQuantity, quantity, unitPerQty,
          price, amount: price,
          cgst: item.cgst || 0,
          sgst: item.sgst || 0,
          total: (itemIsSubUnit || isPiece) ? unitPerQty * price : quantity * price,
          batchId: existingBatchId,
          batchNumber: item.batchNumber || "",
          description: item.description || "",
          dynamicFields: dynamicFieldMap,
        };
      });
      setTableData(formattedItems);
      setEditingKey("");
      showSuccessToast("Invoice loaded successfully");
    } catch (error) {
      showErrorToast("Failed to load invoice details: " + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchUnits = async () => {
    try {
      const res = await instance.get(`/Unit/GetAll`);
      const data = res.data || [];
      setUnits(data);
      unitsRef.current = data;
      return data;
    } catch {
    //   showErrorToast("Failed to load units");
      return [];
    }
  };

  const fetchInvoiceFields = async () => {
    try {
      const res = await instance.get(`/InvoiceField/by-industry/${industryId}`);
      const activeFields = (res.data || []).filter((f) => f.isActive);
      setInvoiceFields(activeFields);
    } catch (err) {
      console.error("Failed to fetch invoice fields", err);
    }
  };

  const calculateItemTotal = (item) => {
    const quantity = parseFloat(item.quantity || 0);
    const amount = parseFloat(item.amount || 0);
    const cgst = parseFloat(item.cgst || 0);
    const sgst = parseFloat(item.sgst || 0);
    const baseAmount = quantity * amount;
    return baseAmount + (baseAmount * cgst) / 100 + (baseAmount * sgst) / 100;
  };

  const getStatusIdByCode = (code) => {
    return invoiceStatuses.find(
      (s) => s.statusName?.toLowerCase() === code.toLowerCase() || s.statusCode?.toLowerCase() === code.toLowerCase()
    )?.invoiceStatusId;
  };

  const fetchInvoiceStatuses = async () => {
    try {
      const res = await instance.get(`/InvoiceStatus/GetByIndustryId/${industryId}`);
      const statuses = res.data || [];
      setInvoiceStatuses(statuses);
      if (currentMode !== "edit") {
        const unpaidStatus = statuses.find(
          (s) => s.statusName?.toLowerCase() === "unpaid" || s.statusCode?.toLowerCase() === "unpaid"
        );
        if (unpaidStatus) form.setFieldsValue({ invoiceStatusId: unpaidStatus.invoiceStatusId });
      }
    } catch (err) {
      console.error("Status fetch error:", err);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await instance.get(`/Contact/by-industry/${industryId}`);
      setContacts(res.data);
    } catch {
    //   showErrorToast("Failed to load contacts");
    }
  };

  const resolvePaymentStatusId = (statusName) => {
  const lower = statusName.toLowerCase();
  const match = paymentStatuses.find((s) => {
    const sName = s.statusName?.toLowerCase() || "";
    if (lower === "paid") return sName === "paid";
    if (lower === "partial") return sName.includes("partial");
    return sName === lower || sName === "pending";
  });
  return match?.paymentStatusId || null;
};

  const handleSaveAndSend = async (values) => {
  setSaveAndSendLoading(true);
  try {
    const { payload, validRows } = buildPayload(values);
    if (!validRows.length) {
      showWarningToast("Please add at least one product");
      return;
    }
    if (quotationData && values.contactId)
      await upgradeLeadContactIfNeeded(values.contactId);

    let response;
    if (currentMode === "edit") {
      response = await instance.put(`/Invoice/${invoiceId}`, payload);
    } else {
      response = await instance.post("/Invoice", payload);
    }

    if (response.status >= 200 && response.status < 300) {
      const savedId =
        response.data?.InvoiceId ||
        response.data?.invoiceId ||
        response.data?.id ||
        invoiceId;

      if (!savedId) {
        showErrorToast("Saved but invoice ID not returned from backend");
        return;
      }

      if (collectPayment && savedId) {
        setPaymentAction("send");
        try {
          const paymentValues =
            useCredit && amountAfterCredit <= 0
              ? { paidAmount: 0 }
              : await paymentForm.validateFields();
          await handlePaymentSubmit(savedId, paymentValues, appliedCredit);
        } finally {
          setPaymentAction(null);
        }
      }

      showSuccessToast(
        currentMode === "edit"
          ? "Invoice updated successfully!"
          : "Invoice created successfully!"
      );

      setSavedInvoiceIdForMail(savedId);
      setSendMailModalVisible(true);
    }
  } catch (error) {
    const message =
      error?.response?.data?.message ||
      error?.response?.data ||
      error?.message ||
      "Failed to save invoice";
    showErrorToast(
      typeof message === "string" ? message : JSON.stringify(message)
    );
  } finally {
    setSaveAndSendLoading(false);
  }
};

  const totals = useMemo(() => {
    const subtotal = tableData.reduce((acc, item) => {

    const qty = isSubUnitByIdOrName(item.unitId)
    ? parseFloat(item.unitPerQty || 0)
    : parseFloat(item.quantity || 0);
  return acc + qty * parseFloat(item.price || 0);
}, 0);

    const rawDiscountVal = parseFloat(discount || 0);
const cappedDiscount = discountType === "percentage"
  ? Math.min(rawDiscountVal, 100)
  : Math.min(rawDiscountVal, subtotal);

const discountAmount = applyDiscount
  ? discountType === "percentage"
    ? (subtotal * cappedDiscount) / 100
    : cappedDiscount
  : 0;

    const discountedSubtotal = subtotal - discountAmount;

    const cgstTotal = applyGST
  ? tableData.reduce((acc, item) => {
    const qty = isSubUnitByIdOrName(item.unitId)
  ? parseFloat(item.unitPerQty || 0)
  : parseFloat(item.quantity || 0);
    const itemBase = qty * parseFloat(item.price || 0);
    const itemRatio = subtotal > 0 ? itemBase / subtotal : 0;
    return acc + (discountedSubtotal * itemRatio * parseFloat(item.cgst || 0)) / 100;
  }, 0)
  : 0;

const sgstTotal = applyGST
  ? tableData.reduce((acc, item) => {
    const qty = isSubUnitByIdOrName(item.unitId)
  ? parseFloat(item.unitPerQty || 0)
  : parseFloat(item.quantity || 0);
    const itemBase = qty * parseFloat(item.price || 0);
    const itemRatio = subtotal > 0 ? itemBase / subtotal : 0;
    return acc + (discountedSubtotal * itemRatio * parseFloat(item.sgst || 0)) / 100;
  }, 0)
  : 0;

    const totalTax = cgstTotal + sgstTotal;
    const rawGrandTotal = discountedSubtotal + totalTax;
    const roundOffAmount = applyRoundOff ? Math.round(rawGrandTotal) - rawGrandTotal : 0;

    return { subtotal, cgstTotal, sgstTotal, totalTax, discount: discountAmount, roundOffAmount, grandTotal: rawGrandTotal + roundOffAmount };
  }, [tableData, discount, discountType, applyGST, applyRoundOff, applyDiscount]);

  const totalCredit = contactCredits.reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const appliedCredit = useCredit ? Math.min(creditAmountToUse || totalCredit, totalCredit, totals.grandTotal) : 0;
  const amountAfterCredit = Math.max(0, totals.grandTotal - appliedCredit);

  useEffect(() => {
    const currentPaid = parseFloat(paymentForm.getFieldValue("paidAmount") || 0);
    if (currentPaid > amountAfterCredit) {
      paymentForm.setFieldsValue({ paidAmount: amountAfterCredit > 0 ? amountAfterCredit : "" });
    }
  }, [amountAfterCredit]);

  const handlePaymentSubmit = async (invoiceId, values, appliedCredit = 0) => {
  try {
    // REMOVE: setPaymentLoading(true);  ← delete this line

    const paidAmount = parseFloat(values?.paidAmount ?? 0);
    const paymentAmount = paidAmount + appliedCredit;

    const invoiceTotal =
      currentMode === "edit" && loadedPaymentStatus === "Partial"
        ? balanceAmount
        : totals.grandTotal;

    const paidStatusId = paymentStatuses.find(s => s.statusName?.toLowerCase() === "paid")?.paymentStatusId;
    const pendingStatusId = paymentStatuses.find(s => s.statusName?.toLowerCase() === "pending" || s.statusName?.toLowerCase() === "unpaid")?.paymentStatusId;
   const partialStatusId = paymentStatuses.find(s => s.statusName?.toLowerCase().includes("partial"))?.paymentStatusId;

    let paymentStatusId = pendingStatusId;
    let newPaymentStatusName = "Unpaid";

    if (paymentAmount >= invoiceTotal) {
      paymentStatusId = paidStatusId;
      newPaymentStatusName = "Paid";
    } else if (paymentAmount > 0 && paymentAmount < invoiceTotal) {
      paymentStatusId = partialStatusId;
      newPaymentStatusName = "Partial";
    }

    setCurrentPaymentStatus(newPaymentStatusName);

    if (appliedCredit > 0) {
      await instance.post(
        `/CustomerCredit/use?contactId=${selectedContactId}&amount=${appliedCredit}`
      );
      await instance.post("/PaymentDetails", {
        invoiceId,
        industryId,
        paymentMode: "Credit",
        paidAmount: appliedCredit,
        paymentStatusId,
        createdBy: Number(localStorage.getItem("employeeId")),
      });
    }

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

    if (paymentStatusId) {
      try {
        await instance.patch(`/Invoice/${invoiceId}/payment-status`, {
          PaymentStatusId: paymentStatusId,
        });
      } catch (patchErr) {
        console.warn("Could not patch invoice payment status:", patchErr);
      }
    }

    showSuccessToast("Payment recorded successfully!");
  } catch (err) {
    console.error("PAYMENT ERROR:", err);
    showErrorToast("Failed to record payment");
  } finally {
    // REMOVE: setPaymentLoading(false);  ← delete this line
    // caller clears its own loading state
  }
};

  const isEditing = (record) => record.key === editingKey;

  const handleCellClick = async (record) => {
    if (editingKey === record.key) return;
    if (editingKey) {
      try { await save(editingKey); } catch { return; }
    }
    rowForm.setFieldsValue({
      ...record,
      dynamicFields: record.dynamicFields || {},
      mrp: record.mrp || 0,
      unitPrice: record.unitPrice || 0,
      batchId: record.batchId || null,
      description: record.description || "",
    });
    // Sync watchedUnitId so qtyFieldName is correct from the start of editing
    setWatchedUnitId(record.unitId ?? null);
    setEditingKey(record.key);
  };

  const save = async (key) => {
    try {
      const values = await rowForm.validateFields();
      const newData = [...tableData];
      const index = newData.findIndex((item) => key === item.key);
      if (index > -1) {
        const item = newData[index];
        const savedUnitId = values.unitId || item.unitId;
const isSub = isSubUnitByIdOrName(savedUnitId);
// Guard: if user typed qty while qtyFieldName was stale, pick whichever field has a value
const rawUnitPerQty = parseFloat(values.unitPerQty) || 0;
const rawQuantity = parseFloat(values.quantity) || 0;
const qty = isSub
  ? (rawUnitPerQty > 0 ? rawUnitPerQty : rawQuantity)   // prefer unitPerQty, fallback quantity
  : (rawQuantity > 0 ? rawQuantity : rawUnitPerQty);     // prefer quantity, fallback unitPerQty
        const price = parseFloat(values.price) || 0;
        const cgst = parseFloat(values.cgst) || 0;
        const sgst = parseFloat(values.sgst) || 0;
        const base = qty * price;
        const total = applyGST ? base + (base * cgst) / 100 + (base * sgst) / 100 : base;
        const rowBatch = batchData[key] || {};
        const selectedBatch = rowBatch.batchList?.find((b) => b.productBatchId === values.batchId);
        newData.splice(index, 1, {
          ...item, ...values,
          productId: Number(values.productId),
          productName: values.productName || item.productName,
          hsnCode: values.hsnCode || item.hsnCode || "",
          dynamicFields: values.dynamicFields || {},
          quantity: isSub ? item.quantity || 1 : qty,
unitPerQty: isSub ? qty : item.unitPerQty || 1,
          batchId: values.batchId || item.batchId || null,
          batchNumber: selectedBatch?.batchNumber || item.batchNumber || "",
          description: values.description || "",
          total,
        });
        setTableData(newData);
        setEditingKey("");
      }
    } catch { }
  };

 const handleAddProduct = async () => {
  if (editingKey) {
    try {
      await rowForm.validateFields();
      await save(editingKey);
    } catch {
      showWarningToast("Please fill all required fields before adding a new product.");
      rowForm.validateFields();
      return;
    }
  }
  const newRow = makeEmptyRow();

  // Build an explicit reset for every dynamic field key
  const dynamicFieldReset = {};
  invoiceFields.forEach((f) => {
    dynamicFieldReset[f.invoiceFieldId] = undefined;
  });

  setTableData((prev) => [...prev, newRow]);
  rowForm.resetFields();                          // ← clear ALL form state first
  rowForm.setFieldsValue({
    ...newRow,
    dynamicFields: dynamicFieldReset,            // ← explicitly zero each key
  });
  setEditingKey(newRow.key);
};

  const handleDelete = (key) => {
    if (tableData.length === 1) {
      const freshRow = { ...makeEmptyRow(), key };
      setTableData([freshRow]);
      rowForm.setFieldsValue(freshRow);
      setEditingKey(key);
      // ✅ Clear batch/stock data so "Available" badge disappears
      setBatchData((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
  }

  const buildPayload = (values) => {
  // ← ADD THIS: flush the active editing row into tableData first
  const liveFormValues = editingKey ? rowForm.getFieldsValue() : null;

  const userId = Number(localStorage.getItem("employeeId")) || 0;
  const validRows = tableData.filter((row) => {
    // ← Use live form values for the editing row
    const r = (editingKey && row.key === editingKey && liveFormValues) 
      ? { ...row, ...liveFormValues } 
      : row;

    if (!r.productId || Number(r.price) <= 0) return false;
    const isSubInFilter = isSubUnitByIdOrName(r.unitId);
const qty = isSubInFilter ? Number(r.unitPerQty || 0) : Number(r.quantity || 0);
    return qty > 0;
  });

  const InvoiceItems = validRows.map((item) => {
    // ← Same merge here
    const r = (editingKey && item.key === editingKey && liveFormValues)
      ? { ...item, ...liveFormValues }
      : item;

    const currentPrimaryUnit = unitsRef.current.find(
  (u) => Number(u.unitId) === Number(r.unitId)
);
// Check if the saved unitId is the sub-unit of the product's original unit
// by looking at whether any primary unit's subUnitId points to r.unitId
const isSub = isSubUnitByIdOrName(r.unitId);
const perUnitQty = isSub
  ? 1                                    // sub-unit (Gram): 1 gram = 1 unit, no multiplication
  : Number(r.perUnitQuantity || 1);      // primary unit (Kg): multiply by 1000
const displayQty = isSub
  ? parseFloat(r.unitPerQty || 1)        // Gram: user entered gram count
  : parseFloat(r.quantity || 1);         // Kg: user entered kg count
const actualQuantity = Math.round(isSub ? displayQty : displayQty * perUnitQty);
// Example: selling 500g → actualQuantity = 500 (correct, 500 grams deducted from stock)
// Example: selling 3kg → actualQuantity = 3 * 1000 = 3000 (correct, 3000 grams deducted)

    return {
      InvoiceItemId: r.invoiceItemId || 0,
      InvoiceId: currentMode === "edit" ? invoiceId : 0,
       IndustryId: Number(industryId),    
      ProductId: Number(r.productId),
      ...(r.batchId ? { ProductBatchId: Number(r.batchId) } : {}),
      UnitId: r.unitId ? Number(r.unitId) : 0,
      Quantity: actualQuantity,
      DisplayQuantity: displayQty,
      Amount: Number(r.price),
      CGST: applyGST ? Number(r.cgst || 0) : 0,
      SGST: applyGST ? Number(r.sgst || 0) : 0,
      Description: r.description || "",
      CreatedBy: userId,
    };
  });
   // BEFORE (wrong — merges all rows into one map, bleeds into new rows)
// AFTER (correct — per-row, deduped by taking the last non-empty value)
const fieldValueMap = {};
validRows.forEach((item) => {
  Object.entries(item.dynamicFields || {}).forEach(([invoiceFieldId, value]) => {
    if (value !== undefined && value !== null && value !== "")
      fieldValueMap[invoiceFieldId] = String(value);
  });
});
const InvoiceFieldValues = Object.entries(fieldValueMap).map(([id, val]) => ({
  InvoiceFieldId: Number(id), FieldValue: val,
}));
      // ── Resolve InvoiceStatusId dynamically ──────────────────────────
  const unpaidInvoiceStatus = invoiceStatuses.find(
    (s) =>
      s.statusCode?.toLowerCase() === "unpaid" ||
      s.statusName?.toLowerCase() === "unpaid"
  );
  const resolvedInvoiceStatusId =
    values.invoiceStatusId || unpaidInvoiceStatus?.invoiceStatusId || null;

  // ── Resolve PaymentStatusId dynamically ──────────────────────────
  const unpaidPaymentStatus = paymentStatuses.find(
    (s) =>
      s.statusName?.toLowerCase() === "unpaid" ||
      s.statusName?.toLowerCase() === "pending"
  );
  const unpaidPaymentStatusId = unpaidPaymentStatus?.paymentStatusId || null;

  const rawDiscount = applyDiscount ? Number(discount) : 0;
const safeDiscount = discountType === "percentage"
  ? Math.min(rawDiscount, 100)       // cap at 100%
  : Math.min(rawDiscount, Number(totals.subtotal.toFixed(2)));  // cap at subtotal

// Recompute a safe total in case the memoized totals were stale
const safeDiscountAmount = discountType === "percentage"
  ? (Number(totals.subtotal.toFixed(2)) * safeDiscount) / 100
  : safeDiscount;
const safeTax = applyGST ? Number(totals.totalTax.toFixed(2)) : 0;
const safeGrandTotal = Math.max(0, Number(totals.subtotal.toFixed(2)) - safeDiscountAmount + safeTax + totals.roundOffAmount);

    const payload = {
      InvoiceId: currentMode === "edit" ? invoiceId : 0,
      IndustryId: Number(industryId),
     InvoiceStatusId: resolvedInvoiceStatusId,
    PaymentStatusId: currentMode === "edit" ? undefined : unpaidPaymentStatusId,
      ContactId: Number(values.contactId),
      InvoiceNumber: values.invoiceNumber,
     InvoiceDate: values.invoiceDate ? values.invoiceDate.format("YYYY-MM-DDTHH:mm:ss") : null,
      ValidTill: values.validTill ? values.validTill.toISOString() : null,
      SubTotal: Number(totals.subtotal.toFixed(2)),
      DiscountType: discountType === "percentage" ? "percentage" : "amount",
      Discount: safeDiscount,
      GST: applyGST ? Number(totals.totalTax.toFixed(2)) : 0,
      RoundOff: Number(totals.roundOffAmount.toFixed(2)),   // ✅ ADD THIS
  IsRoundOff: applyRoundOff,                            // ✅ ADD THIS
      Total: Number(totals.grandTotal.toFixed(2)),
      TotalItems: InvoiceItems.length,
      IsActive: true,
      CreatedBy: userId,
      InvoiceItems,
      InvoiceFieldValues: InvoiceFieldValues.length > 0 ? InvoiceFieldValues : null,
    };
    console.log(payload);
    return { payload, validRows };
  };

 const resetAfterSubmit = () => {
  form.resetFields();
  paymentForm.resetFields();
  rowForm.resetFields(); // ← ADD THIS: clears dynamic field inputs in the row form
  setSelectedContactId(null);
  setSelectedContactTypeCode(null);
  fetchInvoiceFields();
  setDiscount(0);
  setApplyDiscount(false);
  setApplyRoundOff(false);
  setApplyGST(true);
  setCollectPayment(false);
  setBatchData({});
  setStockRefreshKey((prev) => prev + 1);
  fetchContacts();
  setContactCredits([]);
  setUseCredit(false);
  setCreditAmountToUse(0);
  setCurrentPaymentStatus("Unpaid");
  setLoadedPaymentStatus(null);
  setBalanceAmount(0);
  setPaymentDetails([]);
  const defaultRow = makeEmptyRow();
  setTableData([]);
  setTimeout(() => {
    setTableData([defaultRow]);
    rowForm.setFieldsValue({ // ← ADD THIS: explicitly zero-out all fields including dynamicFields
      ...defaultRow,
      dynamicFields: {},
    });
    setEditingKey(defaultRow.key);
  }, 0);
  fetchNextInvoiceNumber();
};



  const handleSubmit = async (values, statusCode = "create", actionType) => {
  if (actionType === "save") setSaveLoading(true);
  try {
    const { payload, validRows } = buildPayload(values);
    if (!validRows.length) { showWarningToast("Please add at least one product"); return; }
    if (quotationData && values.contactId) await upgradeLeadContactIfNeeded(values.contactId);

    let savedInvoiceId = null;
    if (currentMode === "edit") {
      await instance.put(`/Invoice/${invoiceId}`, payload);
      savedInvoiceId = invoiceId;
      showSuccessToast("Invoice updated successfully!");
    } else {
      console.log(payload)
      const res = await instance.post("/Invoice", payload);
      savedInvoiceId = res.data?.invoiceId || res.data?.InvoiceId || res.data?.id;
      showSuccessToast("Invoice created successfully!");
    }

    if (collectPayment && savedInvoiceId) {
      setPaymentAction("save");
      try {
        const paymentValues = await paymentForm.validateFields();
        await handlePaymentSubmit(savedInvoiceId, paymentValues, appliedCredit);
      } finally {
        setPaymentAction(null);
      }
    } else {
      if (currentMode !== "edit") setCurrentPaymentStatus("Unpaid");
    }

    if (currentMode === "edit") {
      navigate("/app/sales/sales-invoices-history");
    } else {
      resetAfterSubmit();
    }
  } catch (error) {
    const message = error?.response?.data?.message || error?.response?.data || error?.message || "Failed to save invoice";
    showErrorToast(typeof message === "string" ? message : JSON.stringify(message));
    console.log(message);
  } finally {
    if (actionType === "save") setSaveLoading(false);
  }
};

  const handleSaveAndPrint = async (values) => {
  setPrintBtnLoading(true);
  try {
    const { payload, validRows } = buildPayload(values);
    if (!validRows.length) { showWarningToast("Please add at least one product"); return; }
    if (quotationData && values.contactId) await upgradeLeadContactIfNeeded(values.contactId);

    let response;
    if (currentMode === "edit") {
      response = await instance.put(`/Invoice/${invoiceId}`, payload);
    } else {
      response = await instance.post("/Invoice", payload);
    }

    if (response.status >= 200 && response.status < 300) {
      const savedId = response.data?.InvoiceId || response.data?.invoiceId || response.data?.id || payload.InvoiceId || invoiceId;
      if (!savedId) { showErrorToast("Saved but ID not returned from backend"); return; }

      if (collectPayment && savedId) {
        setPaymentAction("print");
        try {
          const paymentValues = (useCredit && amountAfterCredit <= 0)
            ? { paidAmount: 0 }
            : await paymentForm.validateFields();
          await handlePaymentSubmit(savedId, paymentValues, appliedCredit);
        } finally {
          setPaymentAction(null);
        }
      } else {
        if (currentMode !== "edit") setCurrentPaymentStatus("Unpaid");
      }

      const printSnapshot = { applyGST, applyDiscount, applyRoundOff, discount, discountType, totals: { ...totals } };
      const { data } = await instance.get(`/Invoice/${savedId}`);
      const invoiceData = Array.isArray(data) ? data[0] : data;
      const itemsArray = invoiceData.items || invoiceData.invoiceItems || [];
      const remappedItems = itemsArray.map((item) => {
  const isSubInPrint = unitsRef.current.some(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(item.unitId)
  );
  const perUnit = parseFloat(item.perUnitQuantity || 0);
  const rawQty = parseFloat(item.quantity || 0);
  // Sub-unit (Gram): rawQty IS already the gram count — show as-is
  // Primary unit (Kg): divide rawQty by perUnit to get display qty
  const displayQty = isSubInPrint || perUnit <= 1 ? rawQty : Math.floor(rawQty / perUnit);
  return { ...item, quantity: displayQty, displayQuantity: displayQty };
});
      showSuccessToast(currentMode === "edit" ? "Invoice updated successfully!" : "Invoice created successfully!");
      printInvoice({ invoice: { ...invoiceData, items: remappedItems, invoiceItems: remappedItems }, ...printSnapshot });
      navigate("/app/sales/sales-invoices-history");
    }
  } catch (error) {
    const message = error?.response?.data?.message || error?.response?.data || error?.message || "Failed to save or print invoice";
    showErrorToast(typeof message === "string" ? message : JSON.stringify(message));
  } finally {
    setPrintBtnLoading(false);
  }
};

  const fetchNextInvoiceNumber = async () => {
  try {
    setInvoiceNumberLoading(true);
    const res = await instance.get(`/Invoice/last-invoice-info/${industryId}`);

    if (res.data?.success && res.data?.data?.InvoiceNumber) {
      const lastNumber = res.data.data.InvoiceNumber;
      const match = lastNumber.match(/(.*?)(\d+)$/);
      if (match) {
        const detectedPrefix = match[1];
        const nextSeq = String(parseInt(match[2], 10) + 1).padStart(match[2].length, "0");
        setInvoicePrefix(detectedPrefix);
        form.setFieldsValue({ invoiceNumber: detectedPrefix + nextSeq });
        setLastBilledAmount(Number(res.data.data.Amount || 0));
      } else {
        const user = JSON.parse(localStorage.getItem("user"));
        const industryCode = user?.industryCode || String(industryId).padStart(3, "0");
        const defaultPrefix = `INV-${industryCode}-`;
        setInvoicePrefix(defaultPrefix);
        form.setFieldsValue({ invoiceNumber: `${defaultPrefix}1001` });
        setLastBilledAmount(0);
      }
    } else {
      const user = JSON.parse(localStorage.getItem("user"));
      const industryCode = user?.industryCode || String(industryId).padStart(3, "0");
      const defaultPrefix = `INV-${industryCode}-`;
      setInvoicePrefix(defaultPrefix);
      form.setFieldsValue({ invoiceNumber: `${defaultPrefix}1001` });
      setLastBilledAmount(0);
    }
  } catch {
    const user = JSON.parse(localStorage.getItem("user"));
    const industryCode = user?.industryCode || String(industryId).padStart(3, "0");
    const defaultPrefix = `INV-${industryCode}-`;
    setInvoicePrefix(defaultPrefix);
    form.setFieldsValue({ invoiceNumber: `${defaultPrefix}1001` });
    setLastBilledAmount(0);
  } finally {
    setInvoiceNumberLoading(false);
  }
};

  /* ================= TABLE COLUMNS ================= */
  const dynamicColumns = invoiceFields.map((field) => ({
    isDynamic: true,
    title: field.fieldName + (field.isRequired ? " " : ""),
    dataIndex: ["dynamicFields", String(field.invoiceFieldId)],
    width: 200,
    render: (_, record) => <span>{record.dynamicFields?.[field.invoiceFieldId] || "—"}</span>,
    onCell: (record) => ({
      record,
      editing: isEditing(record),
      isDynamic: true,
      dynamicField: field,
      onClick: () => handleCellClick(record),
    }),
  }));

  const columns = [
    ...dynamicColumns,
    {
  title: "Item",
  dataIndex: "productId",
  editable: true,
  width: 200,
  render: (_, record) => (
    <span>
      {record.productName && record.productName !== "Unknown Product" 
        ? record.productName   // ← show name, never the ID
        : record.productId 
          ? "Loading..." 
          : "—"}
    </span>
  ),
},
    {
      title: "Description",
      dataIndex: "description",
      editable: true,
      width: 220,
      render: (_, record) => (
        <span style={{ color: record.description ? "inherit" : "#bbb" }}>
          {record.description || "—"}
        </span>
      ),
    },
    ...(showBatch && !isServiceIndustry
      ? [{
        title: "Batch",
        dataIndex: "batchId",
        width: 190,
        render: (_, record) => {
          const rowBatch = batchData[record.key] || {};
          if (rowBatch.noBatch && rowBatch.stockSummary?.[0]) {
            const s = rowBatch.stockSummary[0];
            return (
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                {s.totalBoxQty > 0 && <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>{s.totalBoxQty} box</Tag>}
                <Tag color={s.totalQuantity > 0 ? "green" : "red"} style={{ margin: 0, fontSize: 11 }}>{s.totalQuantity} pcs</Tag>
              </div>
            );
          }
          return record.batchNumber
            ? <Tag color="blue" style={{ fontSize: 12 }}>{record.batchNumber}</Tag>
            : <span style={{ color: "#bbb" }}>—</span>;
        },
        onCell: (record) => ({
          record,
          dataIndex: "batchId",
          title: "Batch",
          editing: isEditing(record),
          onClick: () => handleCellClick(record),
        }),
      }]
      : []),
    {
      title: "Unit / Qty",
      dataIndex: "qtyUnit",
      width: 180,
      render: (_, record) => {
  const isEditingRow = record.key === editingKey;
  const tableRow = tableData.find((item) => item.key === record.key);
  const productUnitId = isEditingRow
    ? (watchedUnitId ?? rowForm.getFieldValue("unitId") ?? tableRow?.unitId ?? record?.unitId)
    : (tableRow?.unitId ?? record?.unitId);
  const liveUnitName = isEditingRow
    ? (rowForm.getFieldValue("unitName") ?? tableRow?.unitName ?? record?.unitName ?? "")
    : (tableRow?.unitName ?? record?.unitName ?? "");

  const primaryUnit = unitsRef.current.find(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(productUnitId)
  ) || unitsRef.current.find(
    (u) => Number(u.unitId) === Number(productUnitId)
  );
  const isSub = isSubUnitByIdOrName(productUnitId);
  const qty = isSub ? record.unitPerQty : record.quantity;
  const stock = getStockForRow(record.key, record.batchId);

  let subUnit = primaryUnit?.subUnitId
    ? unitsRef.current.find((u) => Number(u.unitId) === Number(primaryUnit.subUnitId))
    : null;
  if (!subUnit && primaryUnit?.subUnitName) {
    subUnit = unitsRef.current.find(
      (u) => u.unitName?.trim().toLowerCase() === primaryUnit.subUnitName?.trim().toLowerCase()
    );
  }
  const primaryLabel = primaryUnit?.unitName || "";
  const subLabel = subUnit?.unitName || primaryUnit?.subUnitName || "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span>{qty ?? "—"} {liveUnitName}</span>
      {stock && !isServiceIndustry && (
        <span style={{ fontSize: 11, color: "#52c41a" }}>
          {isSub
            ? `Stock: ${stock.totalQuantity} ${subLabel || primaryLabel}`
            : getUnitType(liveUnitName) === "piece"
              ? `Stock: ${stock.totalBoxQty} Box`
              : `Stock: ${stock.totalBoxQty} ${primaryLabel} · ${stock.totalQuantity} ${subLabel}`
          }
        </span>
      )}
    </div>
  );
},
      onCell: (record) => ({
        record,
        dataIndex: "qtyUnit",
        title: "Qty / Unit",
        editing: isEditing(record),
        onClick: () => handleCellClick(record),
      }),
    },
    {
      title: "Unit Price",
      dataIndex: "price",
      width: 100,
      render: (_, record) => {
        // Sub-unit items store price as per-piece (e.g. ₹0.06/ml).
        // Show parent-unit MRP (e.g. ₹60/L) so users see the familiar rate.
        const isSub = isSubUnitByIdOrName(record.unitId);
        const displayPrice = isSub
          ? parseFloat(record.mrp || record.unitPrice || record.price || 0)
          : parseFloat(record.price || 0);
        return `₹${displayPrice.toFixed(2)}`;
      },
    },
     {
      title: "Piece Price",
      dataIndex: "unitPrice",
      width: 90,
      render: (_, record) => {
        // For sub-unit items, the actual piece price is record.price (e.g. ₹0.06/ml)
        const isSub = isSubUnitByIdOrName(record.unitId);
        const piecePrice = isSub
          ? parseFloat(record.price || 0)
          : parseFloat(record.unitPrice || 0);
        return (
          <span style={{ color: "#888", fontStyle: "italic" }}>
            ₹{piecePrice.toFixed(2)}
          </span>
        );
      },
    },
    ...(applyGST
      ? [
        {
          title: "CGST(%)", dataIndex: "cgst", editable: true, width: 80,
          onCell: (record) => ({
            record, dataIndex: "cgst", title: "CGST (%)",
            editing: isEditing(record),
            onClick: () => handleCellClick(record),
          }),
        },
        {
          title: "SGST(%)", dataIndex: "sgst", editable: true, width: 80,
          onCell: (record) => ({
            record, dataIndex: "sgst", title: "SGST (%)",
            editing: isEditing(record),
            onClick: () => handleCellClick(record),
          }),
        },
      ]
      : []),
    {
  title: "Total",
  dataIndex: "total",
  width: 90,
  render: (_, record) => {
    const qty = isSubUnitByIdOrName(record.unitId)
  ? parseFloat(record.unitPerQty || 0)
  : parseFloat(record.quantity || 0);
    return `₹${(qty * parseFloat(record.price || 0)).toFixed(2)}`;
  },
},
    {
      title: "Actions",
      dataIndex: "actions",
      fixed: "right", 
      width: 90,
      render: (_, record) => {
        const isLastRow = tableData[tableData.length - 1]?.key === record.key;
        return (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <Popconfirm
              title={tableData.length === 1 ? "Clear this row?" : "Delete this product?"}
              onConfirm={() => handleDelete(record.key)}
              okText="Yes"
              cancelText="No"
            >
              <Antdbutton danger size="small" icon={<DeleteOutlined />} title="Delete" />
            </Popconfirm>
            {isLastRow && (
              <Antdbutton
                size="small"
                title="Add Item"
                icon={<PlusCircleOutlined />}
                onClick={handleAddProduct}
                style={{
                  background: "#1a1464",
                  color: "#fff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 12,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
              </Antdbutton>
            )}
          </div>
        );
      },
    },
  ];

  const mergedColumns = columns.map((col) => {
    if (!col.editable) return col;
    return {
      ...col,
      onCell: (record) => ({
        record,
        dataIndex: col.dataIndex,
        title: col.title,
        editing: isEditing(record),
        onClick: () => handleCellClick(record),
      }),
    };
  });

  /* ================= EDITABLE CELL ================= */
  const EditableCell = ({ editing, dataIndex, title, record, children, onClick, ...restProps }) => {

    if (restProps.isDynamic && restProps.dynamicField) {
      const field = restProps.dynamicField;
      return (
        <td {...restProps} onClick={!editing ? onClick : undefined} style={{ cursor: !editing ? "pointer" : "default" }}>
          {editing ? (
            <Form.Item
              name={["dynamicFields", field.invoiceFieldId]}
              style={{ margin: 0 }}
              rules={field.isRequired ? [{ required: true, message: `Enter ${field.fieldName}` }] : []}
            >
              <Input />
            </Form.Item>
          ) : (
            <span>{record?.dynamicFields?.[field.invoiceFieldId] || "—"}</span>
          )}
        </td>
      );
    }

    if (dataIndex === "batchId" && !isServiceIndustry) {
      const rowBatch = batchData[record.key] || {};
      const isLoading = rowBatch.loading === true;
      const hasFetched = rowBatch.loading === false;
      const noBatch = rowBatch.noBatch === true;
      const hasBatches = hasFetched && !noBatch && rowBatch.batchList?.length > 0;
      const hasProduct = !!(record.productId || rowForm.getFieldValue("productId"));
      return (
        <td {...restProps} onClick={!editing ? onClick : undefined} style={{ cursor: !editing ? "pointer" : "default" }}>
          {editing ? (
            <Form.Item name="batchId" style={{ margin: 0 }}>
              {!hasProduct ? (
                <span style={{ color: "#bbb", fontSize: 12 }}>Select item first</span>
              ) : isLoading ? (
                <Spin size="small" />
              ) : noBatch ? (
                hasFetched && rowBatch.stockSummary?.[0] ? (
                  <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
                    {rowBatch.stockSummary[0].totalBoxQty > 0 && (
                      <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>{rowBatch.stockSummary[0].totalBoxQty} box</Tag>
                    )}
                    <Tag color={rowBatch.stockSummary[0].totalQuantity > 0 ? "green" : "red"} style={{ margin: 0, fontSize: 11 }}>
                      {rowBatch.stockSummary[0].totalQuantity} pcs
                    </Tag>
                    <span style={{ fontSize: 11, color: "#888" }}>₹{rowBatch.stockSummary[0].mrp}</span>
                  </div>
                ) : <span style={{ color: "#bbb", fontSize: 12 }}>No stock info</span>
              ) : !hasBatches ? (
                <span style={{ color: "#bbb", fontSize: 12 }}>No batches</span>
              ) : (
                <Select
                  placeholder="Select Batch"
                  loading={isLoading}
                  allowClear={!isLoading}
                  style={{ width: "100%" }}
                  optionLabelProp="label"
                  notFoundContent={isLoading ? <Spin size="small" /> : "No batches found"}
                  onChange={(batchId) => {
                    const batchIndex = rowBatch.batchList?.findIndex((b) => b.productBatchId === batchId);
                    const stockInfo = rowBatch.stockSummary?.[batchIndex] || {};
                    const selectedBatch = rowBatch.batchList?.[batchIndex];
                    const mrp = stockInfo.mrp || record.mrp || 0;
                    const unitPrice = stockInfo.unitPrice || record.unitPrice || 0;
                    const unitName = rowForm.getFieldValue("unitName") || record.unitName || "";
                    const batchUnitId = rowForm.getFieldValue("unitId") || record.unitId;
                    const batchPerUnit = parseFloat(rowForm.getFieldValue("perUnitQuantity") || stockInfo.perUnitQuantity || 1);
                    const batchIsSub = isSubUnitByIdOrName(batchUnitId);
                    const newPrice = batchIsSub && batchPerUnit > 1
                      ? parseFloat((mrp / batchPerUnit).toFixed(4))
                      : computePrice(unitName, unitPrice, mrp);
                    rowForm.setFieldsValue({ batchId, mrp, unitPrice, price: newPrice });
                    setTableData((prev) =>
                      prev.map((item) =>
                        item.key === record.key
                          ? { ...item, batchId, batchNumber: selectedBatch?.batchNumber || "", mrp, unitPrice, price: newPrice }
                          : item
                      )
                    );
                  }}
                >
                  {rowBatch.batchList?.map((batch, idx) => {
                    const stock = rowBatch.stockSummary?.[idx] || {};
                    return (
                      <Option key={batch.productBatchId} value={batch.productBatchId} label={batch.batchNumber}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                            {(stock.totalBoxQty ?? 0) > 0 && <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>{stock.totalBoxQty} box</Tag>}
                            <Tag color={(stock.totalQuantity ?? 0) > 0 ? "green" : "red"} style={{ margin: 0, fontSize: 11 }}>{stock.totalQuantity} pcs</Tag>
                            {stock.mrp != null && <span style={{ color: "#888", fontSize: 11 }}>₹{stock.mrp}</span>}
                          </div>
                        </div>
                      </Option>
                    );
                  })}
                </Select>
              )}
            </Form.Item>
          ) : children}
        </td>
      );
    }

    if (dataIndex === "qtyUnit") {
  // watchedUnitId triggers re-render when unit dropdown changes, keeping qtyFieldName in sync
  const currentUnitId = (editing && watchedUnitId != null ? watchedUnitId : null)
    || rowForm.getFieldValue("unitId") || record?.unitId;
  const currentUnitName = rowForm.getFieldValue("unitName") || record?.unitName || "";
  const tableRow = tableData.find((item) => item.key === record.key);
  const productUnitId = tableRow?.unitId ?? record?.unitId;

  // When the item's unit IS a sub-unit (e.g. Milliliter), finding primaryUnit by
  // unitId === productUnitId returns the sub-unit itself (which has no subUnitId),
  // making currentIsSub always false. We must first try to find the PARENT unit
  // (the one whose subUnitId points to productUnitId), and fall back to the direct
  // lookup only when no parent exists (i.e. the unit really is a primary unit).
  const primaryUnit = unitsRef.current.find(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(productUnitId)
  ) || unitsRef.current.find(
    (u) => Number(u.unitId) === Number(productUnitId)
  );

  // Is the currently selected unit the sub-unit of this product's primary unit?
  const currentIsSub = (primaryUnit?.subUnitId != null &&
  Number(currentUnitId) === Number(primaryUnit.subUnitId)) ||
  (() => {
    const selectedUnit = unitsRef.current.find(u => Number(u.unitId) === Number(currentUnitId));
    return !!(primaryUnit?.subUnitName &&
      selectedUnit?.unitName?.trim().toLowerCase() === primaryUnit.subUnitName.trim().toLowerCase());
  })();
  const qtyFieldName = currentIsSub ? "unitPerQty" : "quantity";
  const selectedBatchId = rowForm.getFieldValue("batchId") || record.batchId;
  const stockInfo = getStockForRow(record.key, selectedBatchId);
  // Sub-unit stock = totalQuantity (pieces/grams/ml etc)
  // Primary unit stock = totalBoxQty (boxes/kg/liters etc)
  const currentUnitType = getUnitType(currentUnitName);
  const isPieceUnit = currentUnitType === "piece";

  const selectedIsSub = !isPieceUnit && (isSubUnitOf(currentUnitId, unitsRef.current) ||
  (() => {
    // Fallback: check if selected unit's name matches any primaryUnit's subUnitName
    const selectedUnit = unitsRef.current.find(u => Number(u.unitId) === Number(currentUnitId));
    return unitsRef.current.some(
      u => u.subUnitName?.trim().toLowerCase() === selectedUnit?.unitName?.trim().toLowerCase()
    );
  })());
const maxQty = stockInfo && !isServiceIndustry
  ? isPieceUnit
    ? stockInfo.totalQuantity   // piece items: max = piece count
    : selectedIsSub
      ? stockInfo.totalQuantity   // e.g. selecting Gram → max is total grams
      : stockInfo.totalBoxQty     // e.g. selecting Kg → max is total kg boxes
  : null;

  // For stock badge labels
  let subUnit = primaryUnit?.subUnitId
  ? unitsRef.current.find((u) => Number(u.unitId) === Number(primaryUnit.subUnitId))
  : null;
if (!subUnit && primaryUnit?.subUnitName) {
  subUnit = unitsRef.current.find(
    (u) => u.unitName?.trim().toLowerCase() === primaryUnit.subUnitName?.trim().toLowerCase()
  );
}
const primaryLabel = primaryUnit?.unitName || "";
const subLabel = subUnit?.unitName || primaryUnit?.subUnitName || "";
      return (
        <td {...restProps} onClick={!editing ? onClick : undefined} style={{ cursor: !editing ? "pointer" : "default" }}>
          {editing ? (
            <>
              <div style={{ display: "flex", alignItems: "flex-start", width: "100%" }}>
                <Form.Item name="unitId" style={{ margin: 0 }} rules={[{ required: true, message: "Unit required" }]}>
                  <Select
  placeholder="Select Unit"
  allowClear
  disabled={(() => {
    const tableRow = tableData.find((item) => item.key === record.key);
    const origUnitId = tableRow?.productUnitId ?? tableRow?.unitId ?? record?.unitId;
    const origUnit = unitsRef.current.find((u) => Number(u.unitId) === Number(origUnitId));
    return getUnitType(origUnit?.unitName || "") === "piece";
  })()}
                    style={{ width: 115, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }}
                    dropdownMatchSelectWidth={false}
                    dropdownStyle={{ minWidth: 120 }}
                    className="qty-unit-select"
                    onChange={(val) => {
  const matchedUnit = unitsRef.current.find((u) => String(u.unitId) === String(val));
  const unitName = matchedUnit?.unitName || "";
  const tableRow = tableData.find((item) => item.key === record.key);
  const mrp = parseFloat(tableRow?.mrp || record?.mrp || 0);
  const unitPrice = parseFloat(tableRow?.unitPrice || record?.unitPrice || 0);
  const matchedProduct = productsRef.current.find((p) => p.productId === (tableRow?.productId || record?.productId));
  const resolvedMrp = mrp || matchedProduct?.mrp || unitPrice || 0;
  const resolvedUnitPrice = unitPrice || matchedProduct?.unitPrice || 0;
  // const newPrice = computePrice(unitName, resolvedUnitPrice, resolvedMrp);
  const isSelectedSub = unitsRef.current.some(
  (u) => u.subUnitId != null && Number(u.subUnitId) === Number(val)
) || unitsRef.current.some(
  (u) => u.subUnitName?.trim().toLowerCase() === matchedUnit?.unitName?.trim().toLowerCase()
);

  // ── Determine perUnitQuantity for the selected unit ──────────────
  // If switching to sub-unit (Gram), perUnitQuantity = 1 (gram is atomic)
  // If switching back to primary (Kg), perUnitQuantity = stockInfo.perUnitQuantity (1000)
  // const selectedIsSub = unitsRef.current.some(
  //   (u) => u.subUnitId != null && Number(u.subUnitId) === Number(val)
  // );
  const stockInfo = getStockForRow(record.key, tableRow?.batchId || record?.batchId);
const resolvedPerUnit = stockInfo?.perUnitQuantity || tableRow?.perUnitQuantity || 1000;
const newPrice = isSelectedSub
  ? parseFloat((resolvedMrp / resolvedPerUnit).toFixed(4))
  : computePrice(unitName, resolvedUnitPrice, resolvedMrp);
  const newPerUnitQuantity = selectedIsSub
    ? 1                                              // gram/ml/cm sells as 1 unit
    : (stockInfo?.perUnitQuantity || tableRow?.perUnitQuantity || 1);  // kg → 1000

 rowForm.setFieldsValue({
  unitId: val, unitName, price: newPrice,   // ← now correct for sub-unit
  mrp: resolvedMrp, unitPrice: resolvedUnitPrice,
  perUnitQuantity: isSelectedSub ? 1 : resolvedPerUnit,
});
setTableData((prev) =>
  prev.map((item) =>
    item.key === record.key
      ? {
          ...item, unitId: val, unitName, price: newPrice,
          mrp: resolvedMrp, unitPrice: resolvedUnitPrice,
          perUnitQuantity: isSelectedSub ? 1 : resolvedPerUnit,
        }
      : item
  )
);
}}
                  >
          {(() => {
  const tableRow = tableData.find((item) => item.key === record.key);
  
  // Try productUnitId first, then fall back to current unitId
  const productOriginalUnitId = 
    tableRow?.productUnitId ?? 
    rowForm.getFieldValue("productUnitId") ??
    tableRow?.unitId ?? 
    record?.unitId;

  // Find the primary unit — it's the one that has a subUnitId (meaning it has a child)
  // OR it's the unit directly matching productOriginalUnitId
  let primaryUnit = unitsRef.current.find(
    (u) => Number(u.unitId) === Number(productOriginalUnitId)
  );

  // If the currently stored unitId IS a sub-unit, find its parent instead
  if (primaryUnit && !primaryUnit.subUnitId && !primaryUnit.subUnitName) {
    // This unit has no sub-unit — check if it IS someone else's sub-unit
    const parentUnit = unitsRef.current.find(
      (u) => u.subUnitId != null && Number(u.subUnitId) === Number(productOriginalUnitId)
    ) || unitsRef.current.find(
      (u) => u.subUnitName?.trim().toLowerCase() === primaryUnit?.unitName?.trim().toLowerCase()
    );
    if (parentUnit) primaryUnit = parentUnit;
  }

  if (!primaryUnit) {
    return unitsRef.current.map((u) => (
      <Option key={u.unitId} value={u.unitId}>{u.unitName}</Option>
    ));
  }

  // Resolve sub-unit
  let subUnit = primaryUnit.subUnitId
    ? unitsRef.current.find((u) => Number(u.unitId) === Number(primaryUnit.subUnitId))
    : null;

  if (!subUnit && primaryUnit.subUnitName) {
    subUnit = unitsRef.current.find(
      (u) => u.unitName?.trim().toLowerCase() === primaryUnit.subUnitName?.trim().toLowerCase()
    );
  }

  return [primaryUnit, subUnit].filter(Boolean).map((u) => (
    <Option key={u.unitId} value={u.unitId}>{u.unitName}</Option>
  ));
})()}
                  </Select>
                </Form.Item>
                <Form.Item
                  name={qtyFieldName}
                  style={{ margin: 0, flex: 1 }}
                  rules={[{
                    validator(_, value) {
                      const qty = parseFloat(value) || 0;
                      if (!qty || qty <= 0) return Promise.reject(new Error("Must be > 0"));
                      if (maxQty !== null && qty > maxQty) return Promise.reject(new Error(`Max available: ${maxQty}`));
                      return Promise.resolve();
                    },
                  }]}
                >
                  <Input
                  type="number"
                  min={1}
                  max={maxQty ?? undefined}
                  placeholder="Qty"
                  style={{ width: "80%", borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
                  onKeyDown={(e) => {
                    if (["-", "+", "e", "E", ".", ","].includes(e.key)) e.preventDefault();
                    if (!/^\d$/.test(e.key) && !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9]/g, "");
                    let qty = parseInt(raw, 10) || 0;
                    if (qty < 0) qty = 0;
                    if (maxQty !== null && qty > maxQty) qty = maxQty;
                    rowForm.setFieldsValue({ [qtyFieldName]: qty || "" });
                    const price = parseFloat(rowForm.getFieldValue("price")) || 0;
                    rowForm.setFieldsValue({ total: qty * price });
                  }}
                />
                </Form.Item>
              </div>
              {stockInfo && !isServiceIndustry && (() => {
                const enteredQty = parseFloat(rowForm.getFieldValue(qtyFieldName) || 0);
                const isOverLimit = maxQty !== null && enteredQty > maxQty;
                return (
                  <div style={{
                    display: "flex", gap: 6, alignItems: "center", marginTop: 4,
                    padding: "3px 6px",
                    background: isOverLimit ? "#fff1f0" : "#f6ffed",
                    border: `1px solid ${isOverLimit ? "#ffa39e" : "#b7eb8f"}`,
                    borderRadius: 4,
                  }}>
                    <span style={{ fontSize: 11, color: isOverLimit ? "#cf1322" : "#389e0d", fontWeight: 500 }}>
                      {isOverLimit ? "⚠ Exceeds stock:" : "Available:"}
                    </span>
                    {/* When subunit is selected, show only subunit stock with correct label */}
                    {isPieceUnit ? (
                      <Tag color={stockInfo.totalQuantity > 0 ? "green" : "red"}
                        style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                        {stockInfo.totalQuantity} {currentUnitName || "Piece"}
                      </Tag>
                    ) : selectedIsSub ? (
                      <Tag color={stockInfo.totalQuantity > 0 ? "green" : "red"}
                        style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                        {stockInfo.totalQuantity} {subLabel || primaryLabel}
                      </Tag>
                    ) : (
                      <>
                        {stockInfo.totalBoxQty > 0 && (
                          <Tag color="blue" style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                            {stockInfo.totalBoxQty} {primaryLabel}
                          </Tag>
                        )}
                        <Tag color={stockInfo.totalQuantity > 0 ? "green" : "red"}
                          style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                          {stockInfo.totalQuantity} {subLabel}
                        </Tag>
                      </>
                    )}
                    {/* {maxQty !== null && <span style={{ fontSize: 11, color: "#888" }}>(max {maxQty})</span>} */}
                  </div>
                );
              })()}
            </>
          ) : children}
        </td>
      );
    }

    if (dataIndex === "description") {
      return (
        <td {...restProps} onClick={!editing ? onClick : undefined} style={{ cursor: !editing ? "pointer" : "default" }}>
          {editing ? (
            <Form.Item name="description" style={{ margin: 0 }}>
              <Input.TextArea
                rows={2}
                placeholder="Enter description"
                style={{ minWidth: 180, resize: "vertical" }}
              />
            </Form.Item>
          ) : (
            children
          )}
        </td>
      );
    }

    let inputNode;
    if (dataIndex === "productId") {
      inputNode = isServiceIndustry ? (
        <Select
          showSearch
          placeholder="Select Item"
          style={{ width: "100%" }}
          optionFilterProp="children"
          filterOption={(input, option) => (option?.children ?? "").toLowerCase().includes(input.toLowerCase())}
          onChange={(val) => {
            const selected = productsRef.current.find((p) => p.productId === val);
            const unitName = selected?.unitName || "";
            const price = selected?.price || 0;
            rowForm.setFieldsValue({
              productId: val,
              productUnitId: selected?.unit ? Number(selected.unit) : null,
              productName: selected?.productName || "",
              price, unitPrice: price, mrp: price,
              hsnCode: selected?.hsnCode || "",
              unitId: selected?.unitId ? Number(selected.unitId) : null,
              unitName, perUnitQuantity: 1, batchId: null,
              description: selected?.descriptions || "",
            });
            setTableData((prev) =>
              prev.map((item) =>
                item.key === record.key
                  ? {
                    ...item, productUnitId: selected?.unit ? Number(selected.unit) : null, productId: val, productName: selected?.productName || "",
                    price, unitPrice: price, mrp: price,
                    hsnCode: selected?.hsnCode || "", unitId: selected?.unitId ? Number(selected.unitId) : null,
                    unitName, perUnitQuantity: 1, batchId: null, batchNumber: "",
                    description: selected?.descriptions || "",
                  }
                  : item
              )
            );
          }}
        >
          {productsRef.current.map((p) => <Option key={p.productId} value={p.productId}>{p.productName}</Option>)}
        </Select>
      ) : (
        <ItemSelect
        key={stockRefreshKey} 
  value={rowForm.getFieldValue("productId") || record?.productId}
  industryId={industryId}
  // excludeIds={tableData
  //   .filter((row) => row.key !== record.key && row.productId)
  //   .map((row) => row.productId)}
  onChange={(val, selected) => {
            const matchedUnit = unitsRef.current.find((u) => String(u.unitId) === String(selected?.unit));
            const unitName = matchedUnit?.unitName || "";
            const mrp = selected?.mrp || selected?.price || 0;
            const unitPrice = selected?.unitPrice || 0;
            const perUnitQuantity = selected?.perUnitQuantity || 1;
            // If the product's default unit is already a sub-unit (e.g. Milliliter),
            // price must be mrp/perUnitQuantity (per-ml), NOT mrp (per-liter).
            const defaultUnitIsSub = selected?.unit
              ? isSubUnitByIdOrName(Number(selected.unit))
              : false;
            const initialPrice = defaultUnitIsSub && perUnitQuantity > 1
              ? parseFloat((mrp / perUnitQuantity).toFixed(4))
              : computePrice(unitName, unitPrice, mrp);
            const description = selected?.description || "";
              const halfGst = selected?.gst ? selected.gst / 2 : 0; // ✅ split GST into CGST + SGST

            rowForm.setFieldsValue({
              productId: val,
              productUnitId: selected?.unit ? Number(selected.unit) : null,
              productName: selected?.productName || "",
              price: initialPrice, unitPrice, mrp,
              hsnCode: selected?.hsnCode || "",
              unitId: selected?.unit ? Number(selected.unit) : null,
              unitName, perUnitQuantity, batchId: null,
              description,
               cgst: halfGst,   // ✅ ADD THIS
               sgst: halfGst,   // ✅ ADD THIS
            });
            setTableData((prev) =>
              prev.map((item) =>
                item.key === record.key
                  ? {
                    ...item, productUnitId: selected?.unit ? Number(selected.unit) : null, productId: val, productName: selected?.productName || "",
                    price: initialPrice, unitPrice, mrp,
                    hsnCode: selected?.hsnCode || "", unitId: selected?.unit ? Number(selected.unit) : null,
                    unitName, perUnitQuantity, batchId: null, batchNumber: "",
                    description,
                     cgst: halfGst,   // ✅ ADD THIS
                     sgst: halfGst,   // ✅ ADD THIS
                  }
                  : item
              )
            );
            if (halfGst > 0) setApplyGST(true);
            if (val) fetchBatchStock(val, record.key);
          }}
        />
      );
    } else if (dataIndex === "price") {
  inputNode = (
    <Input
      type="number"
      min={0}
      placeholder="0.00"
      onKeyDown={(e) => {
        const val = rowForm.getFieldValue("price")?.toString() || "";
        if (e.key === "." && val.includes(".")) { e.preventDefault(); return; }
        if (["-", "+", "e", "E", ","].includes(e.key)) { e.preventDefault(); return; }
        if (!/^\d$/.test(e.key) && e.key !== "." && !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) {
          e.preventDefault();
        }
      }}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^0-9.]/g, "").replace(/^(\d*\.?\d*).*$/, "$1");
        const numeric = parseFloat(raw);
        if (!isNaN(numeric) && numeric < 0) { rowForm.setFieldsValue({ price: "" }); return; }
        rowForm.setFieldsValue({ price: raw });
      }}
    />
  );
} else if (["cgst", "sgst"].includes(dataIndex)) {
  inputNode = (
    <Input
      type="number"
      min={0}
      onKeyDown={(e) => {
        const val = rowForm.getFieldValue(dataIndex)?.toString() || "";
        if (e.key === "." && val.includes(".")) { e.preventDefault(); return; }
        if (["-", "+", "e", "E", ","].includes(e.key)) { e.preventDefault(); return; }
        if (!/^\d$/.test(e.key) && e.key !== "." && !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) {
          e.preventDefault();
        }
      }}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^0-9.]/g, "").replace(/^(\d*\.?\d*).*$/, "$1");
        rowForm.setFieldsValue({ [dataIndex]: raw });
      }}
    />
  );
} else {
  inputNode = <Input />;
}

    return (
      <td
        {...restProps}
        onClick={!editing ? onClick : undefined}
        style={{ ...restProps.style, cursor: !editing ? "pointer" : "default" }}
      >
        {editing ? (
          <Form.Item
            name={dataIndex}
            style={{ margin: 0 }}
            rules={[{ required: dataIndex !== "cgst" && dataIndex !== "sgst", message: `Please input ${title}` }]}
          >
            {inputNode}
          </Form.Item>
        ) : children}
      </td>
    );
  };

  // ─── Render ──────────────────────────────────────────────────────
  return (
    <div style={{ padding: "10px 0", width: "100%" }}>
      <style>{`
        .qty-unit-select .ant-select-selector {
          border-top-left-radius: 0 !important;
          border-bottom-left-radius: 0 !important;
        }
        .payment-collector-card {
          border: 1.5px solid #1677ff33;
          border-radius: 10px;
          background: #f0f7ff;
          margin-top: 12px;
        }
        .payment-collector-card .ant-card-head {
          background: #e6f0ff;
          border-radius: 10px 10px 0 0;
          min-height: 40px;
          padding: 0 16px;
        }
        .invoice-header-row { display: flex !important; align-items: stretch !important; }
        .invoice-header-row > .ant-col { display: flex; flex-direction: column; }
        .invoice-header-row > .ant-col > .ant-card { flex: 1; display: flex; flex-direction: column; }
        .invoice-header-row > .ant-col > .ant-card > .ant-card-body { flex: 1; }
        .bottom-cards-row { display: flex !important; align-items: stretch !important; }
        .bottom-cards-row > .ant-col { display: flex; flex-direction: column; }
        .bottom-cards-row > .ant-col > .ant-card { flex: 1; display: flex; flex-direction: column; }
        .bottom-cards-row > .ant-col > .ant-card > .ant-card-body { flex: 1; }
      `}</style>

      {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 5, fontSize: 16, fontWeight: 500, color: "#ffffff" }}>
      
        
      </div> */}

     <Card style={{ maxWidth: "100%", margin: 0, padding: 4 }}>
        <Spin spinning={editLoading} tip="Loading invoice details...">
           <p style={{ textAlign: "right", marginBottom: 4 }}>
      <span style={{ fontWeight: 700 }}>
        Last Billed Amount:
      </span>

      <span
        style={{
          marginLeft: 6,
          fontWeight: 700,
          color: "#000",
        }}
      >
        ₹{lastBilledAmount.toFixed(2)}
      </span>
            {/* {currentMode === "edit" && ( */}
              {/* <RefreshButton
                style={{ marginLeft: 12 }}
                onRefresh={async () => {
                  if (invoiceId) {
                    setEditLoading(true);
                    await fetchInvoiceDetails(invoiceId, productsRef.current, unitsRef.current);
                    setEditLoading(false);
                  }
                }}
              /> */}
            {/* )} */}
    </p>

          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            initialValues={{ invoiceDate: dayjs(), validTill: dayjs().add(10, "day") }}
          >
            {/* ── Header Row ── */}
            <Row gutter={16} className="invoice-header-row">
              <Col span={12}>
                <Card title="Billed By" size="small" style={{ background: "#fff", borderRadius: 8 }}>
                  <Spin spinning={industryLoading}>
                    <div style={{ fontSize: 16, lineHeight: 1.6 }}>
                      <div><strong>{industryDetails?.industryName || "-"}</strong></div>
                      <div>{industryDetails?.addressLine1 || ""}</div>
                      <div>{industryDetails?.addressLine2 || ""}</div>
                      <div>
                        {industryDetails?.city || ""}
                        {industryDetails?.postalCode ? ` - ${industryDetails.postalCode}` : ""}
                        {industryDetails?.stateOrProvince ? `, ${industryDetails.stateOrProvince}` : ""}
                      </div>
                      <div>Ph: {industryDetails?.phoneNumber || "-"}</div>
                      <div>Email: {industryDetails?.email || "-"}</div>
                    </div>
                  </Spin>
                </Card>
              </Col>

              <Col span={12}>
                <Card title={`${industryTypeLabel} Details`} size="small" style={{ background: "#fff", borderRadius: 8 }}>
                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item label="Contact" required>
                        <Input.Group compact style={{ display: "flex" }}>
                          <Form.Item name="contactId" noStyle rules={[{ required: true, message: "Please select a contact" }]}>
                            <ContactSelect
                              industryId={industryId}
                              refreshKey={contactRefreshKey}
                              useContactTypeName={true}
                              style={{ flex: 1 }}
                              onChange={(val) => {
                                form.setFieldsValue({ contactId: val });
                                setSelectedContactId(val);
                                fetchContactType(val);
                                fetchContactCredits(val);
                                fetchContactEmail(val);
                              }}
                            />
                          </Form.Item>
                          <Antdbutton type="primary" icon={<PlusCircleOutlined />} className="custom-btn" onClick={() => setIsContactModalOpen(true)} />
                        </Input.Group>
                      </Form.Item>
                    </Col>

                    <Col span={12}>
                      <Form.Item
                        label={
                          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            Invoice Number
                            {currentMode !== "edit" && (
                              <Antdbutton
                                type="text"
                                size="small"
                                icon={<SettingOutlined style={{ fontSize: 14, color: "#1677ff" }} />}
                                onClick={() => setNumberConfigVisible(true)}
                                style={{ padding: "0 4px", height: "auto", lineHeight: 1, display: "inline-flex", alignItems: "center" }}
                                title="Invoice number settings"
                              />
                            )}
                          </span>
                        }
                        name="invoiceNumber"
                      >
                        <Input
                          disabled={invoiceNumberLoading}
                          placeholder={invoiceNumberLoading ? "Generating..." : "Invoice Number"}
                          suffix={invoiceNumberLoading ? <LoadingOutlined spin /> : null}
                        />
                      </Form.Item>
                    </Col>

                    <Col span={12}>
                      <Form.Item label="Invoice Date" name="invoiceDate" rules={[{ required: true }]}>
                        <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item label="Valid Till" name="validTill">
                        <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />
                      </Form.Item>
                    </Col>
                  </Row>
                </Card>
              </Col>
            </Row>

            {/* ── Items Table ── */}
            <Form form={rowForm} component={false}>
              <div ref={tableRef}>
                <Table
                  style={{ paddingTop: "20px" }}
                  components={{ body: { cell: EditableCell } }}
                  bordered
                  dataSource={tableData}
                  columns={mergedColumns}
                  rowClassName="editable-row"
                  pagination={false}
                  className="custom-table"
                  scroll={{ x: "max-content" }}
                  locale={{ emptyText: "No items loaded" }}
                />
              </div>
            </Form>

            <Divider />

            {/* ── Bottom Row: Payment Summary + Record Payment ── */}
            <Row gutter={32} className="bottom-cards-row" align="top">
              <Col xs={24} md={11}>
                <Card title="Payment Summary" style={{ height: "100%" }}>
                  <Row justify="end" style={{ marginBottom: 10 }}>
                    <Col>
                      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                          <input type="checkbox" checked={applyGST} onChange={(e) => setApplyGST(e.target.checked)} />
                          Apply GST
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                          <input type="checkbox" checked={applyDiscount}
                            onChange={(e) => { setApplyDiscount(e.target.checked); if (!e.target.checked) setDiscount(0); }} />
                          Apply Discount
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                          <input type="checkbox" checked={applyRoundOff} onChange={(e) => setApplyRoundOff(e.target.checked)} />
                          Round Off
                        </label>
                      </div>
                    </Col>
                  </Row>

                  <Descriptions column={1} bordered size="small">
                    <Descriptions.Item label="Sub Total">₹{totals.subtotal}</Descriptions.Item>
                     {applyDiscount && (
                        <Descriptions.Item label="Discount">
                            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <Input.Group compact style={{ display: "flex", alignItems: "center" }}>
                                <Input
                                type="number" min={0} value={discount}
                                onChange={(e) => {
                                    const v = e.target.value;
                                    if (/^\d*\.?\d{0,2}$/.test(v)) {
                                    if (discountType === "percentage") {
                                        const num = parseFloat(v);
                                        if (!isNaN(num) && num > 100) return;
                                    }
                                    setDiscount(v);
                                    }
                                }}
                                onBlur={() => setDiscount(parseFloat(discount) || 0)}
                                style={{ width: 80 }} placeholder="0"
                                />
                                <Select value={discountType} onChange={(val) => setDiscountType(val)} style={{ width: 60 }}>
                                <Option value="amount">₹</Option>
                                <Option value="percentage">%</Option>
                                </Select>
                                {discountType === "percentage" && parseFloat(discount) > 0 && (
                                <span style={{
                                    marginLeft: 8,
                                    fontSize: 12,
                                    color: "#ff4d4f",
                                    fontWeight: 500,
                                    whiteSpace: "nowrap"
                                }}>
                                    − ₹{totals.discount.toFixed(2)}
                                </span>
                                )}
                            </Input.Group>
                            </div>
                        </Descriptions.Item>
                        )}
                    {applyGST && (
                      <>
                        <Descriptions.Item label="CGST | SGST">
                          ₹{totals.cgstTotal.toFixed(2)} | ₹{totals.sgstTotal.toFixed(2)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Total Tax">₹{totals.totalTax.toFixed(2)}</Descriptions.Item>
                      </>
                    )}
                    {applyRoundOff && (
                      <Descriptions.Item label="Round Off">
                        <span style={{ color: totals.roundOffAmount >= 0 ? "#52c41a" : "#ff4d4f" }}>
                          {totals.roundOffAmount >= 0 ? "+" : ""}₹{totals.roundOffAmount.toFixed(2)}
                        </span>
                      </Descriptions.Item>
                    )}
                    <Descriptions.Item label="Grand Total">
                      <Text strong>₹{totals.grandTotal.toFixed(2)}</Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              {/* ── Record Payment Card ── */}
              <Col xs={24} md={11} offset={2}>
                <Card
                  title={
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span>Record Payment</span>
                      {/* <PaymentStatusBadge status={currentPaymentStatus} /> */}
                    </div>
                  }
                  style={{ height: "100%" }}
                >

                  {/* ══ CASE 1: EDIT + PAID — show history only, no form ══ */}
                  {currentMode === "edit" && loadedPaymentStatus === "Paid" ? (
                    <div style={{
                      display: "flex", flexDirection: "column", alignItems: "center",
                      justifyContent: "center", padding: "24px 16px", gap: 10,
                      background: "#f6ffed", border: "1px solid #b7eb8f", borderRadius: 8,
                    }}>
                      <span style={{ fontSize: 32 }}>✅</span>
                      <div style={{ fontWeight: 700, color: "#389e0d", fontSize: 16 }}>Invoice Fully Paid</div>
                      <div style={{ fontSize: 13, color: "#555", textAlign: "center" }}>
                        Total paid: ₹{totals.grandTotal.toFixed(2)}
                      </div>
                      {paymentDetails.length > 0 && (
                        <div style={{ width: "100%", marginTop: 8 }}>
                          {paymentDetails.map((pd) => (
                            <div key={pd.paymentDetailId} style={{
                              display: "flex", justifyContent: "space-between",
                              padding: "5px 10px", background: "#fff",
                              borderRadius: 6, marginBottom: 4,
                              border: "1px solid #d9f7be", fontSize: 12,
                            }}>
                              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>{pd.paymentMode}</Tag>
                                <span style={{ color: "#888" }}>{new Date(pd.createdAt).toLocaleDateString("en-IN")}</span>
                              </div>
                              <span style={{ fontWeight: 600, color: "#389e0d" }}>₹{Number(pd.paidAmount).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  ) : currentMode === "edit" && loadedPaymentStatus === "Partial" ? (
                    /* ══ CASE 2: EDIT + PARTIAL — show history + collect remaining ══ */
                    <div>
                        {paymentDetails.length > 0 && (
                          <div style={{ marginBottom: 8 }}>
                            <div
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#666",
                                marginBottom: 4,
                              }}
                            >
                              Payment History
                            </div>

                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                fontSize: 11,
                                padding: "4px 6px",
                                border: "1px solid #f0f0f0",
                                borderRadius: 4,
                                background: "#fafafa",
                              }}
                            >
                              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                {paymentDetails.map((pd, index) => (
                                  <span key={pd.paymentDetailId}>
                                    {pd.paymentMode} ₹{Number(pd.paidAmount).toFixed(0)}
                                    {index !== paymentDetails.length - 1 && " | "}
                                  </span>
                                ))}
                              </div>

                              <span style={{ fontWeight: 600, color: "#d46b08" }}>
                                Bal ₹{balanceAmount.toFixed(0)}
                              </span>
                            </div>
                          </div>
                        )}

                      <label style={{
                        display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
                        color: collectPayment ? "#1677ff" : "inherit",
                        fontWeight: collectPayment ? 600 : 400,
                        marginBottom: 12,
                      }}>
                        <input type="checkbox" checked={collectPayment} onChange={(e) => {
                          const checked = e.target.checked;
                          setCollectPayment(checked);
                          if (!checked) {
                            setUseCredit(false);
                            setCreditAmountToUse(0);
                            setCurrentPaymentStatus(loadedPaymentStatus);
                          }
                        }} />
                        Collect remaining ₹{balanceAmount.toFixed(2)}
                      </label>

                      {collectPayment && (
                        <Card size="small" className="payment-collector-card">
                          {/* Credit section for partial */}
                          {contactCredits.length > 0 && (
                            <div style={{
                              background: "#EAF3DE", border: "1px solid #C0DD97",
                              borderRadius: 8, padding: "12px 14px", marginBottom: 14,
                            }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                                  <span
                                    onClick={() => {
                                      const next = !useCredit;
                                      setUseCredit(next);
                                      if (!next) { setCreditAmountToUse(0); setCurrentPaymentStatus(loadedPaymentStatus); }
                                      else {
                                        const applied = Math.min(totalCredit, balanceAmount);
                                        setCreditAmountToUse(applied);
                                        if (applied >= balanceAmount) setCurrentPaymentStatus("Paid");
                                        else setCurrentPaymentStatus("Partial");
                                      }
                                    }}
                                    style={{
                                      display: "inline-block", width: 36, height: 20, borderRadius: 99,
                                      background: useCredit ? "#1D9E75" : "#D3D1C7",
                                      position: "relative", cursor: "pointer", flexShrink: 0, transition: "background 0.2s",
                                    }}
                                  >
                                    <span style={{
                                      position: "absolute", width: 14, height: 14, borderRadius: "50%",
                                      background: "#fff", top: 3, left: useCredit ? 19 : 3, transition: "left 0.2s",
                                    }} />
                                  </span>
                                  <div>
                                    <div style={{ fontSize: 13, fontWeight: 500, color: "#3B6D11" }}>Use available credit</div>
                                  </div>
                                </label>
                                <Tag color="success" style={{ fontWeight: 600, fontSize: 13 }}>₹{totalCredit.toFixed(2)}</Tag>
                              </div>
                            </div>
                          )}

                          {/* Payment form — max capped at balanceAmount */}
                          {!(useCredit && Math.max(0, balanceAmount - appliedCredit) <= 0) ? (
                            <Form form={paymentForm} layout="vertical" size="small">
                              <Row gutter={12}>
                                <Col span={12}>
                                  <Form.Item label="Payment Mode" name="paymentMode" rules={[{ required: true, message: "Select mode" }]}>
                                    <Select placeholder="Select mode" allowClear>
                                      {PAYMENT_MODES.map((m) => <Option key={m} value={m}>{m}</Option>)}
                                    </Select>
                                  </Form.Item>
                                </Col>
                                <Col span={12}>
                                  <Form.Item
                                    label="Amount Paid" name="paidAmount"
                                    rules={[
                                      { required: true, message: "Enter amount" },
                                      {
                                        validator(_, value) {
                                          const v = parseFloat(value);
                                          const maxAllowed = Math.max(0, balanceAmount - (useCredit ? appliedCredit : 0));
                                          if (!v || v <= 0) return Promise.reject(new Error("Must be > 0"));
                                          if (v > maxAllowed) return Promise.reject(new Error(`Max: ₹${maxAllowed.toFixed(2)}`));
                                          return Promise.resolve();
                                        }
                                      },
                                    ]}
                                  >
                                    <Input
                                      type="number" min={0}
                                      placeholder={`Max ₹${balanceAmount.toFixed(2)}`} prefix="₹"
                                      onChange={(e) => {
                                        const v = parseFloat(e.target.value) || 0;
                                        const creditPart = useCredit ? (creditAmountToUse || 0) : 0;
                                        const total = v + creditPart;
                                        if (total >= balanceAmount) setCurrentPaymentStatus("Paid");
                                        else if (total > 0) setCurrentPaymentStatus("Partial");
                                        else setCurrentPaymentStatus(loadedPaymentStatus);
                                      }}
                                    />
                                  </Form.Item>
                                </Col>
                              </Row>
                              <Form.Item noStyle shouldUpdate>
                                {() => {
                                  const paid = parseFloat(paymentForm.getFieldValue("paidAmount") || 0);
                                  const creditPart = useCredit ? (creditAmountToUse || 0) : 0;
                                  const totalPaid = paid + creditPart;
                                  const remaining = Math.max(0, balanceAmount - totalPaid).toFixed(2);
                                  const pct = balanceAmount > 0 ? (totalPaid / balanceAmount) * 100 : 0;
                                  return (
                                    <div style={{
                                      display: "flex", alignItems: "center", justifyContent: "space-between",
                                      padding: "8px 12px", borderRadius: 8,
                                      background: pct >= 100 ? "#f6ffed" : pct > 0 ? "#fffbe6" : "#fff1f0",
                                      border: `1px solid ${pct >= 100 ? "#b7eb8f" : pct > 0 ? "#ffe58f" : "#ffa39e"}`,
                                    }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <Tag color={pct >= 100 ? "success" : pct > 0 ? "warning" : "error"} style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>
                                          {pct >= 100 ? "Full Payment" : pct > 0 ? "Partial Payment" : "No Payment"}
                                        </Tag>
                                        {pct > 0 && pct < 100 && (
                                          <span style={{ fontSize: 12, color: "#888" }}>Still owed: ₹{remaining}</span>
                                        )}
                                      </div>
                                      <span style={{ fontSize: 12, fontWeight: 600, color: pct >= 100 ? "#52c41a" : pct > 0 ? "#faad14" : "#ff4d4f" }}>
                                        {pct.toFixed(0)}% of balance
                                      </span>
                                    </div>
                                  );
                                }}
                              </Form.Item>
                            </Form>
                          ) : (
                            <div style={{
                              display: "flex", alignItems: "center", gap: 10, padding: "12px 14px",
                              borderRadius: 8, background: "#f6ffed", border: "1px solid #b7eb8f",
                            }}>
                              <span style={{ fontSize: 20 }}>✓</span>
                              <div>
                                <div style={{ fontWeight: 600, color: "#389e0d", fontSize: 14 }}>Fully covered by credit</div>
                                <div style={{ fontSize: 12, color: "#555" }}>₹{appliedCredit.toFixed(2)} credit — no cash needed</div>
                              </div>
                            </div>
                          )}
                        </Card>
                      )}
                    </div>

                  ) : (
                    /* ══ CASE 3: CREATE or UNPAID EDIT — full payment UI ══ */
                    <>
                      <label style={{
                        display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
                        color: collectPayment ? "#1677ff" : "inherit",
                        fontWeight: collectPayment ? 600 : 400,
                        marginBottom: 12,
                      }}>
                        <input type="checkbox" checked={collectPayment} onChange={(e) => {
                          const checked = e.target.checked;
                          setCollectPayment(checked);
                          if (!checked) {
                            setUseCredit(false);
                            setCreditAmountToUse(0);
                            setCurrentPaymentStatus("Unpaid");
                          }
                        }} />
                        Payment
                      </label>

                      {collectPayment && (
                        <Card size="small" className="payment-collector-card">
                          {/* Credit Section */}
                          {contactCredits.length > 0 && (
                            <div style={{
                              background: "#EAF3DE", border: "1px solid #C0DD97",
                              borderRadius: 8, padding: "12px 14px", marginBottom: 14,
                            }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                                  <span
                                    onClick={() => {
                                      const next = !useCredit;
                                      setUseCredit(next);
                                      if (!next) {
                                        setCreditAmountToUse(0);
                                        setCurrentPaymentStatus("Unpaid");
                                      } else {
                                        const applied = Math.min(totalCredit, totals.grandTotal);
                                        setCreditAmountToUse(applied);
                                        const paid = parseFloat(paymentForm.getFieldValue("paidAmount") || 0);
                                        const total = paid + applied;
                                        if (total >= totals.grandTotal) setCurrentPaymentStatus("Paid");
                                        else if (total > 0) setCurrentPaymentStatus("Partial");
                                        else setCurrentPaymentStatus("Unpaid");
                                      }
                                    }}
                                    style={{
                                      display: "inline-block", width: 36, height: 20, borderRadius: 99,
                                      background: useCredit ? "#1D9E75" : "#D3D1C7",
                                      position: "relative", cursor: "pointer", flexShrink: 0, transition: "background 0.2s",
                                    }}
                                  >
                                    <span style={{
                                      position: "absolute", width: 14, height: 14, borderRadius: "50%",
                                      background: "#fff", top: 3, left: useCredit ? 19 : 3, transition: "left 0.2s",
                                    }} />
                                  </span>
                                  <div>
                                    <div style={{ fontSize: 13, fontWeight: 500, color: "#3B6D11" }}>Use available credit</div>
                                    <div style={{ fontSize: 11, color: "#639922", marginTop: 1 }}>
                                      {useCredit ? "Credit will be applied at checkout" : "Tap to apply toward this invoice"}
                                    </div>
                                  </div>
                                </label>
                                <Tag color="success" style={{ fontWeight: 600, fontSize: 13, marginLeft: 8 }}>
                                  ₹{totalCredit.toFixed(2)}
                                </Tag>
                              </div>

                              {useCredit && (
                                <>
                                  <Divider style={{ borderColor: "#C0DD97", margin: "10px 0 8px" }} />
                                  <div style={{ fontSize: 11, color: "#3B6D11", fontWeight: 500, marginBottom: 6 }}>Credit breakdown</div>
                                  {contactCredits.map((c) => (
                                    <div key={c.creditId} style={{
                                      display: "flex", justifyContent: "space-between", alignItems: "center",
                                      padding: "5px 0", borderBottom: "0.5px solid #C0DD97",
                                    }}>
                                      <div>
                                        <div style={{ fontSize: 12 }}>{c.returnType}</div>
                                        <div style={{ fontSize: 11, color: "#639922" }}>{c.reason}</div>
                                      </div>
                                      <Tag color="success" style={{ fontSize: 12, margin: 0 }}>₹{Number(c.amount).toFixed(2)}</Tag>
                                    </div>
                                  ))}
                                  <Divider style={{ borderColor: "#C0DD97", margin: "8px 0" }} />
                                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <span style={{ fontSize: 12, color: "#3B6D11", whiteSpace: "nowrap", minWidth: 76 }}>Apply amount</span>
                                    <Input
                                      type="number" min={0} max={Math.min(totalCredit, totals.grandTotal)}
                                      value={creditAmountToUse} prefix="₹" size="small" style={{ flex: 1 }}
                                      onChange={(e) => {
                                        let v = parseFloat(e.target.value) || 0;
                                        v = Math.min(v, totalCredit, totals.grandTotal);
                                        setCreditAmountToUse(v);
                                        const paid = parseFloat(paymentForm.getFieldValue("paidAmount") || 0);
                                        const total = paid + v;
                                        if (total >= totals.grandTotal) setCurrentPaymentStatus("Paid");
                                        else if (total > 0) setCurrentPaymentStatus("Partial");
                                        else setCurrentPaymentStatus("Unpaid");
                                      }}
                                    />
                                    <span style={{ fontSize: 12, color: "#3B6D11", fontWeight: 500, whiteSpace: "nowrap" }}>
                                      Balance: ₹{amountAfterCredit.toFixed(2)}
                                    </span>
                                  </div>
                                </>
                              )}
                            </div>
                          )}

                          {useCredit && amountAfterCredit <= 0 ? (
                            <div style={{
                              display: "flex", alignItems: "center", gap: 10, padding: "12px 14px",
                              borderRadius: 8, background: "#f6ffed", border: "1px solid #b7eb8f",
                            }}>
                              <span style={{ fontSize: 20 }}>✓</span>
                              <div>
                                <div style={{ fontWeight: 600, color: "#389e0d", fontSize: 14 }}>Fully covered by credit</div>
                                <div style={{ fontSize: 12, color: "#555" }}>
                                  ₹{appliedCredit.toFixed(2)} credit applied — no cash payment needed
                                </div>
                              </div>
                            </div>
                          ) : (
                            <Form form={paymentForm} layout="vertical" size="small">
                              <Row gutter={12}>
                                <Col span={12}>
                                  <Form.Item label="Payment Mode" name="paymentMode" rules={[{ required: true, message: "Select mode" }]}>
                                    <Select placeholder="Select mode">
                                      {PAYMENT_MODES.map((m) => <Option key={m} value={m}>{m}</Option>)}
                                    </Select>
                                  </Form.Item>
                                </Col>
                                <Col span={12}>
                                  <Form.Item
                                    label="Amount Paid" name="paidAmount"
                                    rules={[
                                      { required: true, message: "Enter amount" },
                                      {
                                        validator(_, value) {
                                          const v = parseFloat(value);
                                          if (!v || v <= 0) return Promise.reject(new Error("Must be > 0"));
                                          if (v > amountAfterCredit) return Promise.reject(new Error(`Cannot exceed ₹${amountAfterCredit.toFixed(2)}`));
                                          return Promise.resolve();
                                        }
                                      },
                                    ]}
                                  >
                                    <Input
                                      type="number" min={0} max={amountAfterCredit}
                                      placeholder={`Max ₹${amountAfterCredit.toFixed(2)}`} prefix="₹"
                                      onChange={(e) => {
                                        let v = parseFloat(e.target.value) || 0;
                                        if (v > amountAfterCredit) v = amountAfterCredit;
                                        paymentForm.setFieldsValue({ paidAmount: v || "" });
                                        const creditPart = useCredit ? (creditAmountToUse || 0) : 0;
                                        const total = v + creditPart;
                                        if (total <= 0) setCurrentPaymentStatus("Unpaid");
                                        else if (total >= totals.grandTotal) setCurrentPaymentStatus("Paid");
                                        else setCurrentPaymentStatus("Partial");
                                      }}
                                    />
                                  </Form.Item>
                                </Col>
                              </Row>

                              <Form.Item noStyle shouldUpdate>
                                {() => {
                                  const paid = parseFloat(paymentForm.getFieldValue("paidAmount") || 0);
                                  const grand = amountAfterCredit;
                                  const pct = grand > 0 ? (paid / grand) * 100 : paid > 0 ? 100 : 0;
                                  const remaining = Math.max(0, grand - paid).toFixed(2);
                                  let statusColor = "#faad14";
                                  let statusLabel = "Partial Payment";
                                  if (pct <= 0) { statusColor = "#ff4d4f"; statusLabel = "No Payment"; }
                                  else if (pct >= 100) { statusColor = "#52c41a"; statusLabel = "Full Payment"; }
                                  return (
                                    <div style={{
                                      display: "flex", alignItems: "center", justifyContent: "space-between",
                                      padding: "8px 12px", borderRadius: 8,
                                      background: pct >= 100 ? "#f6ffed" : pct > 0 ? "#fffbe6" : "#fff1f0",
                                      border: `1px solid ${pct >= 100 ? "#b7eb8f" : pct > 0 ? "#ffe58f" : "#ffa39e"}`,
                                    }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <Tag color={pct >= 100 ? "success" : pct > 0 ? "warning" : "error"} style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>
                                          {statusLabel}
                                        </Tag>
                                        {pct > 0 && pct < 100 && (
                                          <span style={{ fontSize: 12, color: "#888" }}>Balance: ₹{remaining}</span>
                                        )}
                                      </div>
                                      <span style={{ fontSize: 12, color: statusColor, fontWeight: 600 }}>{pct.toFixed(0)}% paid</span>
                                    </div>
                                  );
                                }}
                              </Form.Item>
                            </Form>
                          )}
                        </Card>
                      )}
                    </>
                  )}
                </Card>
              </Col>
            </Row>

            {/* ── Action Buttons ── */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: 20 }}>
                        <Antdbutton
              type="primary"
              onClick={() => form.validateFields().then((values) => handleSubmit(values, "create", "save"))}
              loading={saveLoading || paymentAction === "save"}
              disabled={tableData.length === 0}
              className="custom-btn"
              icon={<CloudDownloadOutlined />}
            >
              {currentMode === "edit" ? "Update Invoice" : "Save Invoice"}
            </Antdbutton>

            <Antdbutton
              onClick={() => form.validateFields().then((values) => handleSaveAndPrint(values))}
              loading={printBtnLoading || paymentAction === "print"}
              disabled={tableData.length === 0}
              className="custom-btn"
              icon={<PrinterOutlined />}
              type="primary"
            >
              {currentMode === "edit" ? "Update & Print" : "Save & Print"}
            </Antdbutton>

            <Antdbutton
              onClick={() => form.validateFields().then((values) => handleSaveAndSend(values))}
              loading={saveAndSendLoading || paymentAction === "send"}
              disabled={tableData.length === 0}
              className="custom-btn"
              icon={<MailOutlined />}
              type="primary"
            >
              {currentMode === "edit" ? "Update & Send" : "Save & Send"}
            </Antdbutton>
                        </div>
          </Form>
        </Spin>

        {/* ── Add/Edit Contact Modal ── */}
        <AddEditContactModal
          visible={isContactModalOpen}
          onCancel={() => setIsContactModalOpen(false)}
          industryId={industryId}
          lockContactType={industryType === "goods" ? "customer" : "client"}
          onSuccess={(savedContact) => {
            setContactRefreshKey((prev) => prev + 1);
            if (savedContact?.contactId) form.setFieldsValue({ contactId: savedContact.contactId });
            setIsContactModalOpen(false);
          }}
        />

        {/* ── Invoice Number Config Modal ── */}
        <InvoiceNumberConfigModal
          visible={numberConfigVisible}
          onCancel={() => setNumberConfigVisible(false)}
          industryId={industryId}
          currentPrefix={invoicePrefix}
          currentNumber={invoiceNextNumber}
          onSave={({ prefix, nextNumber, isManual, manualNumber }) => {
            setInvoicePrefix(prefix);
            setInvoiceNextNumber(nextNumber);
            if (isManual) {
              form.setFieldsValue({ invoiceNumber: manualNumber });
            } else {
              form.setFieldsValue({ invoiceNumber: `${prefix}${nextNumber}` });
            }
            setNumberConfigVisible(false);
          }}
        />

        <SendInvoiceMailModal
          visible={sendMailModalVisible}
          onCancel={() => {
            setSendMailModalVisible(false);
            navigate("/app/sales/sales-invoices-history");
          }}
          invoiceId={savedInvoiceIdForMail}
          invoiceNumber={form.getFieldValue("invoiceNumber")}
          contactName={mailContactName}
          contactEmail={mailContactEmail}
          industryName={industryDetails?.industryName || ""}
          industryEmail={industryDetails?.email || ""}
          industryPhone={industryDetails?.phoneNumber || ""}
          senderName={user?.employeeName || ""}
        />
      </Card>
    </div>
  );
};

export default InvoiceForm;