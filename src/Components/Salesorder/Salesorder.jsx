import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Row, Col, Input, Card, Table, Typography, Select, Form, DatePicker,
  Popconfirm, Modal, Divider, Descriptions, Button as Antdbutton, Spin, Tag,
  Tooltip,
} from "antd";
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  CloudDownloadOutlined, PrinterOutlined, PlusCircleOutlined,
  SettingOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast, showWarningToast } from "../../utils/toastutils";
import dayjs from "dayjs";
import { useLocation, useNavigate } from "react-router-dom";
import ContactSelect from "../../utils/ContactSelect";
import { printSalesOrderInvoice } from "../../utils/Printsalesorderinvoice";
import AddEditContactModal from "../Modal/AddEditContactModal";
import { useIndustry } from "../../Context/IndustryContext";
import ProductSelect from "../../utils/ProductSelect";
import { getIndustryTypeLabel } from "../../utils/constant";
import SalesOrderNumberConfigModal from "../Salesorder/Salesordernumberconfigmodal";
import { isSubUnitOf } from "../../utils/unitHelpers";

const { Text } = Typography;
const { Option } = Select;

const SalesOrderForm = () => {
  const [form] = Form.useForm();
  const [rowForm] = Form.useForm();
  const [contactForm] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();

  const [contacts, setContacts] = useState([]);
  const [tableData, setTableData] = useState([]);
  const [editingKey, setEditingKey] = useState("");
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("amount");
  const [applyRoundOff, setApplyRoundOff] = useState(false);
  const [applyGST, setApplyGST] = useState(true);
  const [applyDiscount, setApplyDiscount] = useState(false);
  const [units, setUnits] = useState([]);
  const unitsRef = useRef([]);
  const productsRef = useRef([]);
  const [contactRefreshKey, setContactRefreshKey] = useState(0);
  const industryId = Number(localStorage.getItem("industryId"));
  const [salesOrderFields, setSalesOrderFields] = useState([]);
  const [addContactVisible, setAddContactVisible] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [editingContactId, setEditingContactId] = useState(null);
  const [lastBilledAmount, setLastBilledAmount] = useState(0);
  const [paymentStatuses, setPaymentStatuses] = useState([]);
  const currentMode = location.state?.mode || "create";
  const [savePendingLoading, setSavePendingLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [salesOrderNumberMode, setSalesOrderNumberMode] = useState("auto");
  const [salesOrderNumberLoading, setSalesOrderNumberLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [batchData, setBatchData] = useState({});
  const [showBatch, setShowBatch] = useState(false);
  const [numberConfigVisible, setNumberConfigVisible] = useState(false);
  const [salesOrderPrefix, setSalesOrderPrefix] = useState("SO-");
  const [salesOrderNextNumber, setSalesOrderNextNumber] = useState("00001");
  // ── NEW: track unit dropdown changes so qtyFieldName stays in sync ──
  // const [watchedUnitId, setWatchedUnitId] = useState(null);
  const [watchedUnitId, setWatchedUnitId] = useState(null);


  const { industryDetails, loading: industryLoading } = useIndustry();
  const user = JSON.parse(localStorage.getItem("user"));
  const industryType = localStorage.getItem("industryType");
  const industryTypeLabel = getIndustryTypeLabel(industryType);
  const contactType = industryType === "Service" ? "client" : "customer";
  const tableRef = useRef(null);

  useEffect(() => { unitsRef.current = units; }, [units]);

  // ── Sub-unit helpers (ported from InvoiceForm) ────────────────────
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

  const makeEmptyRow = () => ({
    key: Date.now().toString(),
    productId: null, productName: "", hsnCode: "",
    unitId: null, unitName: "", unitPrice: 0, mrp: 0, perUnitQuantity: 1,
    quantity: 1, unitPerQty: 1, amount: 0, cgst: 0, sgst: 0, total: 0,
    batchId: null, batchNumber: "",
    descriptions: "",
    productUnitId: null,
    dynamicFields: {},
  });

  const getUnitType = (unitName = "") => {
    const u = unitName.toLowerCase().trim();
    if (u === "box" || u === "boxes") return "box";
    if (u === "piece" || u === "pcs" || u === "pieces") return "piece";
    if (u === "units" || u === "unit") return "unit";
    return "other";
  };

  // ── UPDATED computePrice: handles sub-units ───────────────────────
  const computePrice = (unitName, unitPrice, mrp, isSub = false, perUnit = 1) => {
    const uType = getUnitType(unitName || "");
    if (uType === "piece") return parseFloat(unitPrice || 0);
    if (isSub && perUnit > 1) return parseFloat((mrp / perUnit).toFixed(4));
    return parseFloat(mrp || 0);
  };

  const getStockForRow = (rowKey, batchId) => {
    const rowBatch = batchData[rowKey] || {};
    if (rowBatch.noBatch && rowBatch.stockSummary?.length > 0) return rowBatch.stockSummary[0];
    if (!batchId || !rowBatch.batchList?.length) return null;
    const idx = rowBatch.batchList.findIndex((b) => b.productBatchId === batchId);
    if (idx === -1) return null;
    return rowBatch.stockSummary?.[idx] || null;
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

  const fetchBatchStock = async (itemId, rowKey, existingBatchId = null) => {
    setBatchData((prev) => ({
      ...prev,
      [rowKey]: { stockSummary: [], batchList: [], loading: true, selectedBatchId: existingBatchId, noBatch: false },
    }));
    try {
      const res = await instance.get(`/Productbatch/product-stock/${itemId}`, { params: { industryId } });
      const stockSummary = res.data?.stockSummary || [];
      const batchList = res.data?.batchList || [];
      const noBatch = batchList.length === 0 && !existingBatchId;

      setBatchData((prev) => ({
        ...prev,
        [rowKey]: { stockSummary, batchList, loading: false, selectedBatchId: existingBatchId, noBatch },
      }));

      if (noBatch && stockSummary[0] && !existingBatchId) {
        const stockInfo = stockSummary[0];
        const unitPrice = stockInfo.unitPrice || 0;
        const mrp = stockInfo.mrp || 0;
        setTableData((prev) =>
          prev.map((row) => {
            if (row.key !== rowKey) return row;
            // ── NEW: account for sub-unit when updating price from stock ──
            const rowIsSub = isSubUnitByIdOrName(row.unitId);
            const rowPerUnit = parseFloat(row.perUnitQuantity || stockInfo.perUnitQuantity || 1);
            const newPrice = rowIsSub && rowPerUnit > 1
              ? parseFloat((mrp / rowPerUnit).toFixed(4))
              : computePrice(row.unitName || "", unitPrice, mrp);
            return { ...row, unitPrice, mrp, amount: newPrice };
          })
        );
        const currentUnitId = rowForm.getFieldValue("unitId");
        const currentPerUnit = parseFloat(rowForm.getFieldValue("perUnitQuantity") || stockInfo.perUnitQuantity || 1);
        const currentIsSub = isSubUnitByIdOrName(currentUnitId);
        rowForm.setFieldsValue({
          unitPrice, mrp,
          amount: currentIsSub && currentPerUnit > 1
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
      showErrorToast("Failed to load batch stock");
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        await fetchUnits();
        await fetchProducts();

        await Promise.all([
          fetchContacts(),
          fetchPaymentStatuses(),
          fetchSalesOrderFields(),
          fetchBatchFeature(),
        ]);

        if (location.state?.quotationData && currentMode === "create") {
          await loadQuotationData(location.state.quotationData);
        } else if (location.state?.quotationId && !location.state?.quotationData && currentMode === "create") {
          try {
            const response = await instance.get(`/Quotation/getbyid/${location.state.quotationId}`);
            if (response.data) await loadQuotationData(response.data);
          } catch {
            showErrorToast("Failed to load quotation data");
            initializeEmptyForm();
          }
        } else if (currentMode === "edit" && location.state?.salesOrderId) {
          setEditLoading(true);
          await fetchSalesOrderDetails(location.state.salesOrderId);
          setEditLoading(false);
        } else {
          initializeEmptyForm();
        }
      } catch {
        showErrorToast("Failed to initialize form");
        initializeEmptyForm();
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [location.key]);

  const fetchUnits = async () => {
    try {
      const res = await instance.get(`/Unit/GetAll`);
      const data = res.data || [];
      setUnits(data);
      unitsRef.current = data;
      return data;
    } catch {
      showErrorToast("Failed to load units");
      return [];
    }
  };

  const initializeEmptyForm = () => {
    fetchNextSalesOrderNumber();
    const defaultRow = makeEmptyRow();
    setTableData([defaultRow]);
    rowForm.setFieldsValue(defaultRow);
    setEditingKey(defaultRow.key);
  };

  const loadQuotationData = (quotation) => {
    try {
      if (!quotation) return;
      const unpaidStatus = paymentStatuses.find(
        (s) => s.paymentName?.toLowerCase() === "unpaid" || s.statusName?.toLowerCase() === "unpaid"
      );
      form.setFieldsValue({
        contactId: quotation.contactId,
        salesOrderDate: dayjs(),
        paymentStatus: unpaidStatus?.paymentId ?? paymentStatuses[0]?.paymentId ?? null,
      });

      setSelectedContactId(quotation.contactId);
      setDiscount(parseFloat(quotation.discount) || 0);
      setDiscountType(quotation.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount");

      const itemsArray = quotation.details || quotation.items || quotation.quotationItems || [];
      const rootDynamicValues = {};
      if (quotation.quotationFieldValues?.length) {
        quotation.quotationFieldValues.forEach((field) => {
          rootDynamicValues[field.quotationFieldId] = field.fieldValue;
        });
      }
      if (Number(quotation.discount) > 0) setApplyDiscount(true);
      const savedRoundOff = Number(quotation.roundOff);
      setApplyRoundOff(!isNaN(savedRoundOff) && Math.abs(savedRoundOff) > 0);
      const hasGST = itemsArray.some((item) => Number(item.cgst) > 0 || Number(item.sgst) > 0);
      setApplyGST(hasGST);

      if (!itemsArray.length) { showWarningToast("No items found in quotation."); initializeEmptyForm(); return; }

      const formattedItems = itemsArray.map((item, index) => {
        const unitId = item.unitId ? Number(item.unitId) : null;
        const unitName = item.unitName || "";
        const perUnitQuantity = parseFloat(item.perUnitQuantity || 1);
        const rawMrp = parseFloat(item.mrp || 0);
        const rawUnitPrice = parseFloat(item.unitPrice || 0);
        const rawAmount = parseFloat(item.amount || 0);

        // ── NEW: detect sub-unit ──
        const itemIsSubUnit = unitsRef.current.some(
          (u) => u.subUnitId != null && Number(u.subUnitId) === Number(unitId)
        ) || (() => {
          const u = unitsRef.current.find(u2 => Number(u2.unitId) === Number(unitId));
          return unitsRef.current.some(
            u2 => u2.subUnitName?.trim().toLowerCase() === u?.unitName?.trim().toLowerCase()
          );
        })();

        const mrp = rawMrp > 0 ? rawMrp : rawAmount;
        const unitPrice = rawUnitPrice > 0 ? rawUnitPrice : (perUnitQuantity > 0 ? mrp / perUnitQuantity : mrp);

        // ── NEW: sub-unit price stored as parent price, convert to per-piece ──
        const amount = itemIsSubUnit && perUnitQuantity > 1
          ? parseFloat((rawAmount / perUnitQuantity).toFixed(4))
          : rawAmount;

        const actualPieces = parseFloat(item.quantity || 0);
        let quantity, unitPerQty;
        if (item.displayQuantity) {
          const dq = parseFloat(item.displayQuantity);
          if (itemIsSubUnit) { quantity = 1; unitPerQty = dq; }
          else { quantity = dq; unitPerQty = 1; }
        } else if (itemIsSubUnit) {
          quantity = 1;
          unitPerQty = actualPieces;
        } else {
          quantity = perUnitQuantity > 0 ? Math.floor(actualPieces / perUnitQuantity) : actualPieces;
          unitPerQty = 1;
        }

        const rowKey = `${item.quotationItemId || Date.now() + index}`;
        const batchId = item.productBatchId || null;

        return {
          key: rowKey,
          productId: Number(item.productId),
          productName: item.productName || item.product?.productName || "",
          hsnCode: item.hsnCode || item.product?.hsnCode || "",
          unitId, unitName, unitPrice, mrp, perUnitQuantity, quantity, unitPerQty,
          amount, cgst: item.cgst || 0, sgst: item.sgst || 0,
          total: (itemIsSubUnit ? unitPerQty : quantity) * amount,
          batchId,
          batchNumber: item.batchNumber || "",
          descriptions: item.description || item.descriptions || "",
          dynamicFields: rootDynamicValues,
        };
      });

      setBatchData({});
      formattedItems.forEach((row) => { if (row.productId) fetchBatchStock(row.productId, row.key, row.batchId || null); });
      setTableData(formattedItems);
      setEditingKey("");
      fetchNextSalesOrderNumber();
    } catch {
      showErrorToast("Failed to load quotation");
    }
  };

  const fetchProducts = async () => {
    try {
      const [productRes, stockRes] = await Promise.all([
        instance.get(`/Product/by-industry/${industryId}`),
        instance.get(`/Productbatch/Available-stock/${industryId}`),
      ]);

      const stockMap = {};
      (stockRes.data || []).forEach((s) => { stockMap[String(s.productId)] = s; });

      const formatted = (productRes.data || []).map((item) => {
        const stock = stockMap[String(item.productId)] || null;
        const mrp = stock?.mrp != null ? stock.mrp : (item.mrp ?? item.price ?? 0);
        const unitPrice = stock?.unitPrice != null ? stock.unitPrice : (item.unitPrice ?? item.price ?? 0);
        const unitId = stock?.unitId != null ? Number(stock.unitId) : (item.unitId ? Number(item.unitId) : null);
        const unitName = stock?.unitName || item.unitName || "";
        const perUnitQuantity = stock?.perUnitQuantity ?? item.perUnitQuantity ?? 1;
        return {
          key: item.productId, productId: item.productId, productName: item.productName,
          brandName: item.brandName || "", hsnCode: item.hsnCode || "",
          mrp, unitPrice, unitId, unitName, perUnitQuantity,
          descriptions: item.descriptions || "",
        };
      });

      setProducts(formatted);
      productsRef.current = formatted;
      return formatted;
    } catch {
      // showErrorToast("Failed to fetch products");
      return [];
    }
  };

  const resolveUnitName = (unitId) => {
    if (!unitId) return "";
    const found = unitsRef.current.find((u) => Number(u.unitId) === Number(unitId));
    return found?.unitName || "";
  };

  const fetchSalesOrderDetails = async (id) => {
    try {
      const response = await instance.get(`/salesorder/${id}`);
      const salesOrder = response.data;
      const salesOrderData = Array.isArray(salesOrder) ? salesOrder[0] : salesOrder;

      const rootDynamicValues = {};
      if (salesOrderData.fieldValues?.length) {
        salesOrderData.fieldValues.forEach((field) => {
          rootDynamicValues[field.salesOrderFieldId] = field.fieldValue;
        });
      }
      if (!salesOrderData) { showErrorToast("No sales order data found"); return; }

      form.setFieldsValue({
        contactId: salesOrderData.contactId,
        salesOrderNumber: salesOrderData.salesOrderNumber,
        salesOrderDate: salesOrderData.salesOrderDate ? dayjs(salesOrderData.salesOrderDate) : null,
        deliveryDate: salesOrderData.deliveryDate ? dayjs(salesOrderData.deliveryDate) : null,
        paymentStatus: salesOrderData.paymentId,
      });
      setSelectedContactId(salesOrderData.contactId);
      setDiscount(salesOrderData.discount || 0);
      const discType = salesOrderData.discountType?.toLowerCase() === "percentage" ? "percentage" : "amount";
      setDiscountType(discType);
      if (Number(salesOrderData.discount) > 0) setApplyDiscount(true);
      const savedRoundOff = Number(salesOrderData.roundOff);
      setApplyRoundOff(!isNaN(savedRoundOff) && Math.abs(savedRoundOff) > 0);

      const itemsArray = salesOrderData.details || salesOrderData.items || salesOrderData.salesOrderItems || [];
      const hasGST = itemsArray.some((item) => Number(item.cgst) > 0 || Number(item.sgst) > 0);
      setApplyGST(hasGST);
      if (itemsArray.length === 0) { showWarningToast("No items found in this sales order"); return; }

      const formattedItems = itemsArray.map((item, index) => {
        const unitId = item.unitId ? Number(item.unitId) : null;
        const unitName = item.unitName || "";
        const perUnitQuantity = parseFloat(item.perUnitQuantity ?? 1);
        const actualPieces = parseFloat(item.quantity || 0);
        const rawAmount = parseFloat(item.amount || 0);
        const rawUnitPrice = parseFloat(item.unitPrice || 0);
        const rawMrp = parseFloat(item.mrp || 0);

        // ── NEW: detect sub-unit on load ──
        const itemIsSubUnit = unitsRef.current.some(
          (u) => u.subUnitId != null && Number(u.subUnitId) === Number(unitId)
        ) || (() => {
          const u = unitsRef.current.find(u2 => Number(u2.unitId) === Number(unitId));
          return unitsRef.current.some(
            u2 => u2.subUnitName?.trim().toLowerCase() === u?.unitName?.trim().toLowerCase()
          );
        })();

        const mrp = rawMrp > 0 ? rawMrp : rawAmount;
        const unitPrice = rawUnitPrice > 0 ? rawUnitPrice : (perUnitQuantity > 0 ? mrp / perUnitQuantity : mrp);

        // ── NEW: convert stored parent price to per-piece for sub-unit ──
        const amount = itemIsSubUnit && perUnitQuantity > 1
          ? parseFloat((rawAmount / perUnitQuantity).toFixed(4))
          : rawAmount;

        let quantity, unitPerQty;
        if (item.displayQuantity) {
          const dq = parseFloat(item.displayQuantity);
          if (itemIsSubUnit) { quantity = 1; unitPerQty = dq; }
          else { quantity = dq; unitPerQty = 1; }
        } else if (itemIsSubUnit) {
          quantity = 1;
          unitPerQty = actualPieces;
        } else {
          quantity = perUnitQuantity > 0 ? Math.floor(actualPieces / perUnitQuantity) : actualPieces;
          unitPerQty = 1;
        }

        const rowKey = `${item.salesOrderItemId || Date.now() + index}`;
        return {
          key: rowKey,
          salesOrderItemId: item.salesOrderItemId,
          productId: item.productId,
          productName: item.productName || item.product?.productName || "",
          hsnCode: item.hsnCode || item.product?.hsnCode || "",
          unitId, unitName, unitPrice, mrp, perUnitQuantity, quantity, unitPerQty,
          productUnitId: unitId,
          amount,
          cgst: item.cgst || 0,
          sgst: item.sgst || 0,
          total: (itemIsSubUnit ? unitPerQty : quantity) * amount,
          batchId: item.productBatchId || null,
          batchNumber: item.batchNumber || "",
          descriptions: item.description || item.descriptions || "",
          dynamicFields: rootDynamicValues,
        };
      });

      setBatchData({});
      formattedItems.forEach((row) => { if (row.productId) fetchBatchStock(row.productId, row.key, row.batchId || null); });
      setTableData([]);
      setTimeout(() => { setTableData(formattedItems); }, 0);
    } catch (error) {
      console.error("fetchSalesOrderDetails error:", error);
    }
  };

  const fetchSalesOrderFields = async () => {
    try {
      const res = await instance.get(`/SalesOrderField/industry/${industryId}`);
      setSalesOrderFields((res.data || []).filter((f) => f.isActive));
    } catch { }
  };

  const calculateItemTotal = (item) => {
    const quantity = parseFloat(item.quantity || 0);
    const amount = parseFloat(item.amount || 0);
    const cgst = parseFloat(item.cgst || 0);
    const sgst = parseFloat(item.sgst || 0);
    const baseAmount = quantity * amount;
    return baseAmount + (baseAmount * cgst) / 100 + (baseAmount * sgst) / 100;
  };

  const fetchPaymentStatuses = async () => {
    try {
      const res = await instance.get(`/SalesOrderPaymentStatus/industry/${industryId}`);
      const statuses = res.data || [];
      setPaymentStatuses(statuses);
      if (currentMode !== "edit") {
        const unpaidStatus = statuses.find(
          (s) => s.paymentName?.toLowerCase() === "unpaid" || s.statusName?.toLowerCase() === "unpaid"
        );
        if (unpaidStatus) form.setFieldsValue({ paymentStatus: unpaidStatus.paymentId });
      }
    } catch { }
  };

  const fetchContacts = async () => {
    try {
      const res = await instance.get(`/Contact/by-industry/${industryId}`);
      setContacts(res.data);
    } catch {
      showErrorToast("Failed to load contacts");
    }
  };

  // ── UPDATED totals: use sub-unit qty logic ────────────────────────
  const totals = useMemo(() => {
    const subtotal = tableData.reduce((acc, item) => {
      const qty = isSubUnitByIdOrName(item.unitId)
        ? parseFloat(item.unitPerQty || 0)
        : parseFloat(item.quantity || 0);
      return acc + qty * parseFloat(item.amount || 0);
    }, 0);

    const discountAmount = applyDiscount
      ? discountType === "percentage" ? (subtotal * parseFloat(discount || 0)) / 100 : parseFloat(discount || 0)
      : 0;
    const discountedSubtotal = subtotal - discountAmount;

    const cgstTotal = applyGST
      ? tableData.reduce((acc, item) => {
        const qty = isSubUnitByIdOrName(item.unitId)
          ? parseFloat(item.unitPerQty || 0)
          : parseFloat(item.quantity || 0);
        const itemBase = qty * parseFloat(item.amount || 0);
        const itemRatio = subtotal > 0 ? itemBase / subtotal : 0;
        return acc + (discountedSubtotal * itemRatio * parseFloat(item.cgst || 0)) / 100;
      }, 0)
      : 0;

    const sgstTotal = applyGST
      ? tableData.reduce((acc, item) => {
        const qty = isSubUnitByIdOrName(item.unitId)
          ? parseFloat(item.unitPerQty || 0)
          : parseFloat(item.quantity || 0);
        const itemBase = qty * parseFloat(item.amount || 0);
        const itemRatio = subtotal > 0 ? itemBase / subtotal : 0;
        return acc + (discountedSubtotal * itemRatio * parseFloat(item.sgst || 0)) / 100;
      }, 0)
      : 0;

    const totalTax = cgstTotal + sgstTotal;
    const rawGrandTotal = discountedSubtotal + totalTax;
    const roundOffAmount = applyRoundOff ? Math.round(rawGrandTotal) - rawGrandTotal : 0;

    return { subtotal, cgstTotal, sgstTotal, totalTax, discount: discountAmount, roundOffAmount, grandTotal: rawGrandTotal + roundOffAmount };
  }, [tableData, discount, discountType, applyGST, applyRoundOff, applyDiscount]);

  const handleCellClick = async (record) => {
    if (editingKey === record.key) return;
    if (editingKey) {
      try { await save(editingKey); } catch { return; }
    }
    rowForm.setFieldsValue({
      ...record,
      mrp: parseFloat(record.mrp || 0),
      unitPrice: parseFloat(record.unitPrice || 0),
      perUnitQuantity: parseFloat(record.perUnitQuantity || 1),
      batchId: record.batchId || null,
      descriptions: record.descriptions || "",
      dynamicFields: record.dynamicFields || {},
    });
    setWatchedUnitId(record.unitId ?? null);
    setEditingKey(record.key);
  };

  const isEditing = (record) => record.key === editingKey;

  const edit = (record) => {
    rowForm.setFieldsValue({
      ...record,
      mrp: parseFloat(record.mrp || 0),
      unitPrice: parseFloat(record.unitPrice || 0),
      perUnitQuantity: parseFloat(record.perUnitQuantity || 1),
      batchId: record.batchId || null,
    });
    setEditingKey(record.key);
  };

  // ── UPDATED save: mirrors InvoiceForm sub-unit qty logic ──────────
  const save = async (key) => {
    try {
      const values = await rowForm.validateFields();
      const newData = [...tableData];
      const index = newData.findIndex((item) => key === item.key);

      if (index > -1) {
        const item = newData[index];
        const savedUnitId = values.unitId || item.unitId;
        const isSub = isSubUnitByIdOrName(savedUnitId);

        // ── Guard: pick whichever qty field has a value ──
        const rawUnitPerQty = parseFloat(values.unitPerQty) || 0;
        const rawQuantity = parseFloat(values.quantity) || 0;
        const qty = isSub
          ? (rawUnitPerQty > 0 ? rawUnitPerQty : rawQuantity)
          : (rawQuantity > 0 ? rawQuantity : rawUnitPerQty);

        const amount = parseFloat(values.amount) || 0;
        const cgst = parseFloat(values.cgst) || 0;
        const sgst = parseFloat(values.sgst) || 0;
        const base = qty * amount;
        const total = applyGST ? base + (base * cgst) / 100 + (base * sgst) / 100 : base;

        const savedMrp = parseFloat(values.mrp || item.mrp || 0);
        const savedUnitPrice = parseFloat(values.unitPrice || item.unitPrice || 0);
        const savedPerUnitQty = parseFloat(values.perUnitQuantity || item.perUnitQuantity || 1);

        const rowBatch = batchData[key] || {};
        const selectedBatch = rowBatch.batchList?.find((b) => b.productBatchId === values.batchId);

        newData.splice(index, 1, {
          ...item, ...values,
          mrp: savedMrp,
          unitPrice: savedUnitPrice,
          perUnitQuantity: savedPerUnitQty,
          // ── sub-unit: qty goes into unitPerQty; primary: qty goes into quantity ──
          quantity: isSub ? (item.quantity || 1) : qty,
          unitPerQty: isSub ? qty : (item.unitPerQty || 1),
          batchId: values.batchId || item.batchId || null,
          batchNumber: selectedBatch?.batchNumber || item.batchNumber || "",
          descriptions: values.descriptions || "",
          total,
        });
        setTableData(newData);
        setEditingKey("");
      }
    } catch { }
  };

  const saveRef = useRef(save);
  useEffect(() => { saveRef.current = save; }, [save, tableData, applyGST]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      const isInsidePopup = e.target.closest(
        '.ant-select-dropdown, .ant-picker-dropdown, .ant-popover, .ant-tooltip, .ant-modal, .ant-dropdown'
      );
      if (isInsidePopup) return;
      if (editingKey && tableRef.current && !tableRef.current.contains(e.target)) {
        saveRef.current(editingKey);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [editingKey]);

  const handleProductSelect = (val, selected, record) => {
    const unitId = selected?.unitId ? Number(selected.unitId) : null;
    const unitName = resolveUnitName(unitId) || selected?.unitName || "";
    const mrp = selected?.mrp || 0;
    const unitPrice = selected?.unitPrice || 0;
    const perUnitQuantity = selected?.perUnitQuantity || 1;

    // ── NEW: check if default unit is a sub-unit ──
    const defaultUnitIsSub = unitId ? isSubUnitByIdOrName(unitId) : false;
    const initialPrice = defaultUnitIsSub && perUnitQuantity > 1
      ? parseFloat((mrp / perUnitQuantity).toFixed(4))
      : computePrice(unitName, unitPrice, mrp);

    const description = selected?.descriptions || selected?.description || "";

    rowForm.setFieldsValue({
      productId: val,
      productUnitId: unitId,
      productName: selected?.productName || "",
      amount: initialPrice,
      mrp, unitPrice, hsnCode: selected?.hsnCode || "",
      unitId, unitName, perUnitQuantity,
      batchId: null, descriptions: description,
    });

    setTableData((prev) =>
      prev.map((item) =>
        item.key === record.key
          ? {
            ...item,
            productId: val, productName: selected?.productName || "",
            productUnitId: unitId,
            amount: initialPrice, mrp, unitPrice,
            hsnCode: selected?.hsnCode || "", unitId, unitName, perUnitQuantity,
            batchId: null, batchNumber: "", descriptions: description,
          }
          : item
      )
    );

    if (val) fetchBatchStock(val, record.key);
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
    setTableData((prev) => [...prev, newRow]);
    rowForm.setFieldsValue(newRow);
    setEditingKey(newRow.key);
  };

  const handleDelete = (key) => {
    if (tableData.length === 1) {
      const freshRow = { ...makeEmptyRow(), key };
      setTableData([freshRow]);
      rowForm.setFieldsValue(freshRow);
      setEditingKey(key);
      return;
    }
    setTableData(tableData.filter((item) => item.key !== key));
    if (editingKey === key) setEditingKey("");
  };

  // ── UPDATED buildPayload: sub-unit actual qty ─────────────────────
  const buildPayload = (values) => {
    const userId = Number(localStorage.getItem("employeeId")) || 0;
    const isEdit = currentMode === "edit";
    const salesOrderId = isEdit ? location.state?.salesOrderId : 0;
    const salesOrderNumber = form.getFieldValue("salesOrderNumber") || "";

    const findPaymentStatus = (name) =>
      paymentStatuses.find(
        (s) =>
          s.paymentName?.toLowerCase() === name?.toLowerCase() ||
          s.statusName?.toLowerCase() === name?.toLowerCase()
      );

    const resolvedPaymentId =
      values.paymentStatus ||
      findPaymentStatus("unpaid")?.paymentId ||
      findPaymentStatus("pending")?.paymentId ||
      (paymentStatuses.length > 0 ? paymentStatuses[0].paymentId : null);

    const validRows = tableData.filter((row) => {
      if (!row.productId) return false;
      const isSub = isSubUnitByIdOrName(row.unitId);
      const qty = isSub ? parseFloat(row.unitPerQty || 0) : parseFloat(row.quantity || 0);
      return qty > 0 && Number(row.amount) > 0;
    });

    const details = validRows.map((item) => {
      const isSub = isSubUnitByIdOrName(item.unitId);

      // ── sub-unit: displayQty = piece count; primary: displayQty = box count ──
      const displayQty = isSub
        ? parseFloat(item.unitPerQty || 1)
        : parseFloat(item.quantity || 1);

      // ── actual quantity stored in DB ──
      // sub-unit (Gram): actualQty = gram count (1:1)
      // primary (Kg):    actualQty = boxes * perUnitQuantity
      const perUnitQty = isSub ? 1 : parseFloat(item.perUnitQuantity || 1);
      const actualQuantity = Math.round(isSub ? displayQty : displayQty * perUnitQty);

      return {
        ...(isEdit
          ? { salesOrderItemId: Number(item.salesOrderItemId) || 0, modifiedBy: userId }
          : { salesOrderId: 0, createdBy: userId }),
        productId: Number(item.productId),
        hsnCode: item.hsnCode || "",
        unitId: item.unitId ? Number(item.unitId) : null,
        industryId: Number(industryId),
        quantity: actualQuantity,
        displayQuantity: displayQty,
        amount: Number(item.amount),
        cgst: applyGST ? Number(item.cgst || 0) : 0,
        sgst: applyGST ? Number(item.sgst || 0) : 0,
        productBatchId: item.batchId ? Number(item.batchId) : null,
        description: item.descriptions || "",
        names: { descriptions: item.descriptions || "" },
      };
    });

    const fieldValueMap = {};
    validRows.forEach((item) => {
      Object.entries(item.dynamicFields || {}).forEach(([salesOrderFieldId, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          fieldValueMap[salesOrderFieldId] = String(value);
        }
      });
    });
    const fieldValues = Object.entries(fieldValueMap).map(([salesOrderFieldId, fieldValue]) => ({
      salesOrderFieldId: Number(salesOrderFieldId),
      fieldValue,
    }));

    const payload = {
      industryId: Number(industryId),
      quotationId: location.state?.quotationId ?? null,
      contactId: Number(values.contactId),
      salesOrderDate: values.salesOrderDate.toISOString(),
      discountType: discountType === "percentage" ? "Percentage" : "Amount",
      discount: applyDiscount ? Number(discount) : 0,
      roundOff: applyRoundOff ? Number(totals.roundOffAmount.toFixed(4)) : 0,
      paymentId: Number(resolvedPaymentId),
      notes: "",
      salesOrderNumber,
      ...(isEdit ? { salesOrderId: Number(salesOrderId), modifiedBy: userId } : { createdBy: userId }),
      details,
      fieldValues,
    };

    return { payload, paymentId: resolvedPaymentId, validRows };
  };

  const resetAfterSubmit = () => {
    form.resetFields();
    rowForm.resetFields();
    setSelectedContactId(null);
    setDiscount(0);
    setApplyDiscount(false);
    setApplyRoundOff(false);
    setApplyGST(true);
    setEditingKey("");
    setBatchData({});
    const defaultRow = makeEmptyRow();
    setTableData([]);
    setTimeout(() => {
      setTableData([defaultRow]);
      rowForm.setFieldsValue(defaultRow);
      setEditingKey(defaultRow.key);
    }, 0);
    fetchNextSalesOrderNumber();
  };

  const handleSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      const { payload, paymentId, validRows } = buildPayload(values);
      if (!paymentId) { showWarningToast("No payment status found. Please check your configuration."); return; }
      if (!validRows.length) { showWarningToast("Please add at least one product"); return; }
      if (currentMode === "edit") {
        await instance.put(`/salesorder`, payload);
        showSuccessToast("Sales order updated successfully!");
        navigate("/app/sales/sales-orders-history");
      } else {
        await instance.post("/salesorder", payload);
        if (location.state?.quotationData) {
          showSuccessToast("Quotation converted to Sales Order successfully!");
        } else {
          showSuccessToast("Sales order created successfully!");
        }
        resetAfterSubmit();
      }
    } catch (error) {
      const errorMsg =
        error?.response?.data ||
        error?.response?.data?.message ||
        (currentMode === "edit" ? "Failed to update sales order" : "Failed to create sales order");
      showErrorToast(errorMsg);
      console.log(error.response);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSave = async (values) => {
    setSaveLoading(true);
    try { await handleSubmit(values); } finally { setSaveLoading(false); }
  };

  const handleSaveAndPrint = async (values) => {
    setPrintLoading(true);
    try {
      const { payload, paymentId, validRows } = buildPayload(values);
      if (!paymentId) { showWarningToast("No payment status found. Please check your configuration."); return; }
      if (!validRows.length) { showWarningToast("Please add at least one product"); return; }

      let response, savedSalesOrderId;
      if (currentMode === "edit") {
        response = await instance.put(`/salesorder`, payload);
        savedSalesOrderId = location.state?.salesOrderId;
      } else {
        response = await instance.post("/salesorder", payload);
        savedSalesOrderId = response.data;
      }

      if (response.status === 200 || response.status === 201) {
        if (!savedSalesOrderId) { showErrorToast("Sales order saved but ID not returned"); return; }
        const { data } = await instance.get(`/salesorder/${savedSalesOrderId}`);
        const fullSalesOrder = Array.isArray(data) ? data[0] : data;
        const itemsArray = fullSalesOrder.details || fullSalesOrder.items || [];
        // ── NEW: remap display qty with sub-unit awareness ──
        const remappedItems = itemsArray.map((item) => {
          const itemUnitId = item.unitId ? Number(item.unitId) : null;
          const isSubInPrint = unitsRef.current.some(
            (u) => u.subUnitId != null && Number(u.subUnitId) === Number(itemUnitId)
          );
          const perUnit = parseFloat(item.perUnitQuantity || 0);
          const rawQty = parseFloat(item.quantity || 0);
          // sub-unit: rawQty IS already the piece count — show as-is
          // primary:  divide by perUnit to get display qty
          const displayQty = isSubInPrint || perUnit <= 1 ? rawQty : Math.floor(rawQty / perUnit);
          return { ...item, quantity: displayQty, displayQuantity: displayQty };
        });

        printSalesOrderInvoice({
          salesOrder: { ...fullSalesOrder, details: remappedItems, items: remappedItems },
          applyGST, applyDiscount, applyRoundOff,
          discount, discountType, totals, industryDetails,
          contact: contacts.find((c) => c.contactId === fullSalesOrder.contactId),
        });

        if (currentMode === "edit") {
          showSuccessToast("Sales order updated and printed successfully!");
          navigate("/app/sales/sales-orders-history");
        } else if (location.state?.quotationData) {
          showSuccessToast("Quotation converted to Sales Order successfully!");
          navigate("/app/sales/sales-orders-history");
        } else {
          showSuccessToast("Sales order created successfully!");
          resetAfterSubmit();
        }
      }
    } catch (error) {
      console.error("Save and print error:", error);
      showErrorToast("Failed to save or update and print sales order.");
    } finally {
      setPrintLoading(false);
    }
  };

  const fetchNextSalesOrderNumber = async () => {
    setSalesOrderNumberLoading(true);
    try {
      const res = await instance.get(`/salesorder/GetLatestNumber/${industryId}`);
      if (res.data?.success && res.data?.data?.salesOrderNumber) {
        const lastNumber = res.data.data.salesOrderNumber;
        const match = lastNumber.match(/(.*?)(\d+)$/);
        if (match) {
          const detectedPrefix = match[1];
          const nextNum = String(parseInt(match[2], 10) + 1);
          form.setFieldsValue({ salesOrderNumber: detectedPrefix + nextNum });
          setSalesOrderPrefix(detectedPrefix);
          setSalesOrderNextNumber(nextNum);
        } else {
          form.setFieldsValue({ salesOrderNumber: lastNumber });
        }
        setLastBilledAmount(Number(res.data.data.totalAmount || 0));
      } else {
        const industryCode = user?.industryCode || "000";
        form.setFieldsValue({ salesOrderNumber: `SO-${industryCode}-1001` });
        setSalesOrderPrefix(`SO-${industryCode}-`);
        setSalesOrderNextNumber("1001");
        setLastBilledAmount(0);
      }
    } catch {
      const industryCode = user?.industryCode || "000";
      form.setFieldsValue({ salesOrderNumber: `SO-${industryCode}-1001` });
      setSalesOrderPrefix(`SO-${industryCode}-`);
      setSalesOrderNextNumber("1001");
      setLastBilledAmount(0);
    } finally {
      setSalesOrderNumberLoading(false);
    }
  };

  const dynamicColumns = salesOrderFields.map((field) => ({
    isDynamic: true,
    title: field.fieldName + (field.isRequired ? " " : ""),
    dataIndex: ["dynamicFields", String(field.salesOrderFieldId)],
    width: 200,
    render: (_, record) => <span>{record.dynamicFields?.[field.salesOrderFieldId] || "—"}</span>,
    onCell: (record) => ({ record, editing: isEditing(record), isDynamic: true, dynamicField: field, onClick: () => handleCellClick(record) }),
  }));

  const columns = [
    ...dynamicColumns,
    {
      title: "Item", dataIndex: "productId", editable: true, width: 240,
      render: (_, record) => <span>{record.productName || "—"}</span>,
    },
    {
      title: "Description", dataIndex: "descriptions", editable: true, width: 220,
      render: (v) => v || "—",
    },
    ...(showBatch
      ? [{
        title: "Batch", dataIndex: "batchId", width: 190,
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
        onCell: (record) => ({ record, dataIndex: "batchId", title: "Batch", editing: isEditing(record), onClick: () => handleCellClick(record) }),
      }]
      : []),
    {
      title: "Unit / Qty", dataIndex: "qtyUnit", width: 210,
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
        ) || unitsRef.current.find((u) => Number(u.unitId) === Number(productUnitId));

        const savedUnitId = tableRow?.unitId ?? record?.unitId;
        const isSub = unitsRef.current.some(
          (u) => u.subUnitId != null && Number(u.subUnitId) === Number(savedUnitId)
        );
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
            {stock && (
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
      onCell: (record) => ({ record, dataIndex: "qtyUnit", title: "Qty / Unit", editing: isEditing(record), onClick: () => handleCellClick(record) }),
    },
    {
      // ── UPDATED: show parent-unit MRP for sub-unit rows ──
      title: "Unit Price", dataIndex: "amount", width: 120,
      render: (_, record) => {
        const isSub = isSubUnitByIdOrName(record.unitId);
        const displayPrice = isSub
          ? parseFloat(record.mrp || record.unitPrice || record.amount || 0)
          : parseFloat(record.amount || 0);
        return `₹${displayPrice.toFixed(2)}`;
      },
    },
    ...(applyGST
      ? [
        { title: "CGST(%)", dataIndex: "cgst", editable: true, width: 90 },
        { title: "SGST(%)", dataIndex: "sgst", editable: true, width: 90 },
      ]
      : []),
    {
      // ── UPDATED: use sub-unit qty for total ──
      title: "Total", dataIndex: "total", width: 90,
      render: (_, record) => {
        const qty = isSubUnitByIdOrName(record.unitId)
          ? parseFloat(record.unitPerQty || 0)
          : parseFloat(record.quantity || 0);
        return `₹${(qty * parseFloat(record.amount || 0)).toFixed(2)}`;
      },
    },
    {
      title: "Actions", dataIndex: "actions", fixed: "right", width: 10,
      render: (_, record) => {
        const isLastRow = tableData[tableData.length - 1]?.key === record.key;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "nowrap" }}>
            <Popconfirm
              title={tableData.length === 1 ? "Clear this row?" : "Delete this product?"}
              onConfirm={() => handleDelete(record.key)}
              okText="Yes" cancelText="No"
            >
              <Antdbutton danger size="small" icon={<DeleteOutlined />} title="Delete" />
            </Popconfirm>
            {isLastRow && (
              <Antdbutton
                size="small" icon={<PlusCircleOutlined />} title="Add Item"
                onClick={handleAddProduct}
                style={{ background: "#1a1464", color: "#fff", border: "none", borderRadius: 6, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}
              />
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
      onCell: (record) => ({ record, dataIndex: col.dataIndex, title: col.title, editing: isEditing(record), onClick: () => handleCellClick(record) }),
    };
  });

  const EditableCell = ({ editing, dataIndex, title, record, children, onClick, ...restProps }) => {

    if (restProps.isDynamic && restProps.dynamicField) {
      const field = restProps.dynamicField;
      return (
        <td {...restProps} onClick={!editing ? onClick : undefined} style={{ cursor: !editing ? "pointer" : "default" }}>
          {editing ? (
            <Form.Item name={["dynamicFields", field.salesOrderFieldId]} style={{ margin: 0 }}
              rules={field.isRequired ? [{ required: true, message: `Enter ${field.fieldName}` }] : []}>
              <Input />
            </Form.Item>
          ) : (
            <span>{record?.dynamicFields?.[field.salesOrderFieldId] || "—"}</span>
          )}
        </td>
      );
    }

    if (dataIndex === "batchId") {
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
                  placeholder="Select Batch" loading={isLoading} allowClear={!isLoading}
                  style={{ width: "100%" }} optionLabelProp="label"
                  notFoundContent={isLoading ? <Spin size="small" /> : "No batches found"}
                  onChange={(batchId) => {
                    const batchIndex = rowBatch.batchList?.findIndex((b) => b.productBatchId === batchId);
                    const stockInfo = rowBatch.stockSummary?.[batchIndex] || {};
                    const selectedBatch = rowBatch.batchList?.[batchIndex];
                    const mrp = stockInfo.mrp || record.mrp || 0;
                    const unitPrice = stockInfo.unitPrice || record.unitPrice || 0;
                    const perUnitQuantity = stockInfo.perUnitQuantity || record.perUnitQuantity || 1;
                    const unitName = rowForm.getFieldValue("unitName") || record.unitName || "";
                    // ── NEW: account for sub-unit in batch price ──
                    const batchUnitId = rowForm.getFieldValue("unitId") || record.unitId;
                    const batchPerUnit = parseFloat(rowForm.getFieldValue("perUnitQuantity") || stockInfo.perUnitQuantity || 1);
                    const batchIsSub = isSubUnitByIdOrName(batchUnitId);
                    const newPrice = batchIsSub && batchPerUnit > 1
                      ? parseFloat((mrp / batchPerUnit).toFixed(4))
                      : computePrice(unitName, unitPrice, mrp);
                    rowForm.setFieldsValue({ batchId, mrp, unitPrice, amount: newPrice, perUnitQuantity });
                    setTableData((prev) =>
                      prev.map((item) =>
                        item.key === record.key
                          ? { ...item, batchId, batchNumber: selectedBatch?.batchNumber || "", mrp, unitPrice, amount: newPrice, perUnitQuantity }
                          : item
                      )
                    );
                  }}
                >
                  {rowBatch.batchList?.map((batch, idx) => {
                    const stock = rowBatch.stockSummary?.[idx] || {};
                    const totalBoxQty = stock.totalBoxQty ?? 0;
                    const totalQty = stock.totalQuantity ?? 0;
                    return (
                      <Option key={batch.productBatchId} value={batch.productBatchId} label={batch.batchNumber}>
                        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                          {totalBoxQty > 0 && <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>{totalBoxQty} box</Tag>}
                          <Tag color={totalQty > 0 ? "green" : "red"} style={{ margin: 0, fontSize: 11 }}>{totalQty} pcs</Tag>
                          {stock.mrp != null && <span style={{ color: "#888", fontSize: 11 }}>₹{stock.mrp}</span>}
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

    // ── UPDATED qtyUnit cell: full sub-unit parity ────────────────
    if (dataIndex === "qtyUnit") {
      // watchedUnitId keeps qtyFieldName in sync after unit dropdown changes
      const tableRow = tableData.find((item) => item.key === record.key);

      const formUnitId = rowForm.getFieldValue("unitId");
      // For qtyFieldName: trust watchedUnitId only for THIS editing row
      const stableUnitId = (record.key === editingKey && watchedUnitId != null)
        ? watchedUnitId
        : (tableRow?.unitId ?? record?.unitId ?? null);

      // For Available badge: always use the saved tableRow unit, never stale watchedUnitId from another row
      const badgeUnitId = tableRow?.unitId ?? record?.unitId ?? null;

      const currentUnitId = stableUnitId || formUnitId || record?.unitId;

      const currentUnitName = editing
        ? (rowForm.getFieldValue("unitName") || record?.unitName || "")
        : (record?.unitName || "");

      const productUnitId = editing
        ? (tableRow?.productUnitId ?? rowForm.getFieldValue("productUnitId") ?? tableRow?.unitId ?? record?.unitId)
        : (tableRow?.unitId ?? record?.unitId);

      // Find parent unit (the one whose subUnitId === productUnitId)
      const primaryUnit = unitsRef.current.find(
        (u) => u.subUnitId != null && Number(u.subUnitId) === Number(productUnitId)
      ) || unitsRef.current.find((u) => Number(u.unitId) === Number(productUnitId));

      // Is the currently selected unit the sub-unit of this product's primary unit?
      const currentIsSub = primaryUnit?.subUnitId != null &&
        Number(stableUnitId) === Number(primaryUnit.subUnitId);

      const qtyFieldName = currentIsSub ? "unitPerQty" : "quantity";

      const selectedBatchId = rowForm.getFieldValue("batchId") || record.batchId;
      const rowBatch = batchData[record.key] || {};
      const batchIdx = rowBatch.batchList?.findIndex((b) => b.productBatchId === selectedBatchId) ?? -1;
      const stockInfo = batchIdx >= 0 ? (rowBatch.stockSummary?.[batchIdx] || null) : null;
      const noBatchStockInfo = rowBatch.noBatch && rowBatch.stockSummary?.[0] ? rowBatch.stockSummary[0] : null;
      const effectiveStockInfo = editing ? (stockInfo || noBatchStockInfo) : null;

      // ── sub-unit: max = totalQuantity; primary: max = totalBoxQty ──
      const currentUnitType = getUnitType(currentUnitName);
      const isPieceUnit = currentUnitType === "piece";

      const selectedIsSub = !isPieceUnit && unitsRef.current.some(
        (u) => u.subUnitId != null && Number(u.subUnitId) === Number(badgeUnitId)
      );

      const maxQty = effectiveStockInfo
        ? isPieceUnit
          ? effectiveStockInfo.totalQuantity
          : selectedIsSub ? effectiveStockInfo.totalQuantity : effectiveStockInfo.totalBoxQty
        : null;

      // Labels for stock badge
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
                    style={{ width: 100, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }}
                    placeholder="Select Unit" allowClear
                    dropdownMatchSelectWidth={false} dropdownStyle={{ minWidth: 120 }}
                    className="qty-unit-select"
                    onChange={(val) => {
                      const matchedUnit = unitsRef.current.find((u) => Number(u.unitId) === Number(val));
                      const unitName = matchedUnit?.unitName || "";
                      const tableRow = tableData.find((item) => item.key === record.key);
                      const mrp = parseFloat(tableRow?.mrp || record?.mrp || 0);
                      const unitPrice = parseFloat(tableRow?.unitPrice || record?.unitPrice || 0);
                      const matchedProduct = productsRef.current.find((p) => p.productId === (tableRow?.productId || record?.productId));
                      const resolvedMrp = mrp || matchedProduct?.mrp || unitPrice || 0;
                      const resolvedUnitPrice = unitPrice || matchedProduct?.unitPrice || 0;

                      // ── NEW: compute correct price for sub-unit ──
                      const isSelectedSub = unitsRef.current.some(
                        (u) => u.subUnitId != null && Number(u.subUnitId) === Number(val)
                      ) || unitsRef.current.some(
                        (u) => u.subUnitName?.trim().toLowerCase() === matchedUnit?.unitName?.trim().toLowerCase()
                      );

                      const stockInfoForRow = getStockForRow(record.key, tableRow?.batchId || record?.batchId);
                      const resolvedPerUnit = stockInfoForRow?.perUnitQuantity || tableRow?.perUnitQuantity || 1000;

                      const newPrice = isSelectedSub
                        ? parseFloat((resolvedMrp / resolvedPerUnit).toFixed(4))
                        : computePrice(unitName, resolvedUnitPrice, resolvedMrp);

                      const newPerUnitQuantity = isSelectedSub ? 1 : resolvedPerUnit;

                      // ── NEW: update watchedUnitId so qtyFieldName re-evaluates ──
                      setWatchedUnitId(val ?? null);

                      rowForm.setFieldsValue({
                        unitId: val, unitName, amount: newPrice,
                        mrp: resolvedMrp, unitPrice: resolvedUnitPrice,
                        perUnitQuantity: newPerUnitQuantity,
                      });
                      setTableData((prev) =>
                        prev.map((item) =>
                          item.key === record.key
                            ? { ...item, unitId: val, unitName, amount: newPrice, mrp: resolvedMrp, unitPrice: resolvedUnitPrice, perUnitQuantity: newPerUnitQuantity }
                            : item
                        )
                      );
                    }}
                  >
                    {/* ── Only show primary + sub-unit options for this product ── */}
                    {(() => {
                      const tableRow = tableData.find((item) => item.key === record.key);

                      // Use productUnitId for a stable reference to the original product unit,
                      // regardless of what unit is currently selected in the dropdown.
                      const productOriginalUnitId =
                        tableRow?.productUnitId ??
                        rowForm.getFieldValue("productUnitId") ??
                        tableRow?.unitId ??
                        record?.unitId;

                      let primaryUnit = unitsRef.current.find(
                        (u) => Number(u.unitId) === Number(productOriginalUnitId)
                      );

                      // If the stored unit IS a sub-unit (has no subUnitId/subUnitName of its own),
                      // find its parent instead.
                      if (primaryUnit && !primaryUnit.subUnitId && !primaryUnit.subUnitName) {
                        const parentUnit =
                          unitsRef.current.find(
                            (u) => u.subUnitId != null && Number(u.subUnitId) === Number(productOriginalUnitId)
                          ) ||
                          unitsRef.current.find(
                            (u) =>
                              u.subUnitName?.trim().toLowerCase() ===
                              primaryUnit?.unitName?.trim().toLowerCase()
                          );
                        if (parentUnit) primaryUnit = parentUnit;
                      }

                      if (!primaryUnit) {
                        return unitsRef.current.map((u) => (
                          <Option key={u.unitId} value={u.unitId}>{u.unitName}</Option>
                        ));
                      }

                      let subUnit = primaryUnit.subUnitId
                        ? unitsRef.current.find((u) => Number(u.unitId) === Number(primaryUnit.subUnitId))
                        : null;
                      if (!subUnit && primaryUnit.subUnitName) {
                        subUnit = unitsRef.current.find(
                          (u) =>
                            u.unitName?.trim().toLowerCase() ===
                            primaryUnit.subUnitName?.trim().toLowerCase()
                        );
                      }

                      return [primaryUnit, subUnit].filter(Boolean).map((u) => (
                        <Option key={u.unitId} value={u.unitId}>{u.unitName}</Option>
                      ));
                    })()}
                  </Select>
                </Form.Item>

                <Form.Item
                  name={qtyFieldName} style={{ margin: 0, flex: 1 }}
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
                    type="number" min={1} max={maxQty ?? undefined} placeholder="Qty"
                    style={{ width: "80%", borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
                    onWheel={(e) => e.target.blur()}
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
                      const price = parseFloat(rowForm.getFieldValue("amount")) || 0;
                      rowForm.setFieldsValue({ total: qty * price });
                    }}
                  />
                </Form.Item>

                <Form.Item name="mrp" style={{ display: "none" }}><Input type="hidden" /></Form.Item>
                <Form.Item name="unitPrice" style={{ display: "none" }}><Input type="hidden" /></Form.Item>
                <Form.Item name="perUnitQuantity" style={{ display: "none" }}><Input type="hidden" /></Form.Item>
              </div>

              {effectiveStockInfo && (() => {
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
                    {/* Piece/pcs unit: show only piece count with unit name */}
                    {isPieceUnit ? (
                      <Tag color={effectiveStockInfo.totalQuantity > 0 ? "green" : "red"}
                        style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                        {effectiveStockInfo.totalQuantity} {currentUnitName || "Piece"}
                      </Tag>
                    ) : selectedIsSub ? (
                      /* Sub-unit selected (e.g. Gram): show total sub-unit quantity with sub label */
                      <Tag color={effectiveStockInfo.totalQuantity > 0 ? "green" : "red"}
                        style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                        {effectiveStockInfo.totalQuantity} {subLabel || primaryLabel}
                      </Tag>
                    ) : (
                      /* Primary unit selected (e.g. Kg): show both box count and piece count */
                      <>
                        {effectiveStockInfo.totalBoxQty > 0 && (
                          <Tag color="blue" style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                            {effectiveStockInfo.totalBoxQty} {primaryLabel}
                          </Tag>
                        )}
                        <Tag color={effectiveStockInfo.totalQuantity > 0 ? "green" : "red"}
                          style={{ margin: 0, fontSize: 11, lineHeight: "16px" }}>
                          {effectiveStockInfo.totalQuantity} {subLabel}
                        </Tag>
                      </>
                    )}
                  </div>
                );
              })()}
            </>
          ) : children}
        </td>
      );
    }

    let inputNode;
    if (dataIndex === "productId") {
      inputNode = (
        <ProductSelect
          value={rowForm.getFieldValue("productId") || record?.productId}
          industryId={industryId}
          externalProducts={products}
          onProductAdded={async (newProduct) => {
            const updated = await fetchProducts();
            if (newProduct?.productId) {
              const found = updated.find((p) => String(p.productId) === String(newProduct.productId));
              const selected = found || newProduct;
              rowForm.setFieldsValue({ productId: selected.productId });
              handleProductSelect(selected.productId, selected, record);
            }
          }}
          onChange={(val) => {
            if (!val) {
              rowForm.setFieldsValue({
                productId: null, productName: "", hsnCode: "",
                unitId: null, unitName: "", amount: 0,
                mrp: 0, unitPrice: 0, descriptions: "", batchId: null,
              });
              setTableData((prev) =>
                prev.map((item) =>
                  item.key === record.key
                    ? { ...item, productId: null, productName: "", hsnCode: "", unitId: null, unitName: "", amount: 0, descriptions: "" }
                    : item
                )
              );
              return;
            }
            const selected = products.find((p) => String(p.productId) === String(val));
            if (selected) handleProductSelect(val, selected, record);
          }}
        />
      );
    } else if (dataIndex === "amount") {
      inputNode = (
        <Input
          type="number" min={0} placeholder="0.00"
          onWheel={(e) => e.target.blur()}
          onKeyDown={(e) => {
            const val = rowForm.getFieldValue("amount")?.toString() || "";
            if (e.key === "." && val.includes(".")) { e.preventDefault(); return; }
            if (["-", "+", "e", "E", ","].includes(e.key)) { e.preventDefault(); return; }
            if (!/^\d$/.test(e.key) && e.key !== "." && !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) {
              e.preventDefault();
            }
          }}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9.]/g, "").replace(/^(\d*\.?\d*).*$/, "$1");
            const numeric = parseFloat(raw);
            if (!isNaN(numeric) && numeric < 0) { rowForm.setFieldsValue({ amount: "" }); return; }
            rowForm.setFieldsValue({ amount: raw });
          }}
        />
      );
    } else if (["cgst", "sgst"].includes(dataIndex)) {
      inputNode = (
        <Input
          type="number" min={0}
          onWheel={(e) => e.target.blur()}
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
    } else if (dataIndex === "descriptions") {
      inputNode = (
        <Input.TextArea rows={2} placeholder="Enter description" style={{ minWidth: 180, resize: "vertical" }} />
      );
    } else {
      inputNode = <Input />;
    }

    return (
      <td {...restProps} onClick={!editing ? onClick : undefined}
        style={{ ...restProps.style, cursor: !editing ? "pointer" : "default" }}>
        {editing ? (
          <Form.Item name={dataIndex} style={{ margin: 0 }}
            rules={[{ required: dataIndex !== "cgst" && dataIndex !== "sgst" && dataIndex !== "descriptions", message: `Please input ${title}` }]}>
            {inputNode}
          </Form.Item>
        ) : children}
      </td>
    );
  };

  return (
    <div style={{ padding: "10px 0" }}>
      <style>{`
        .qty-unit-select .ant-select-selector {
          border-top-left-radius: 0 !important;
          border-bottom-left-radius: 0 !important;
        }
        .sales-header-row { display: flex !important; align-items: stretch !important; }
        .sales-header-row > .ant-col { display: flex; flex-direction: column; }
        .sales-header-row > .ant-col > .ant-card { flex: 1; display: flex; flex-direction: column; }
        .sales-header-row > .ant-col > .ant-card > .ant-card-body { flex: 1; }
        .sales-header-row .ant-form-item { margin-bottom: 16px; }
        .sales-header-row .ant-form-item-label { line-height: 2.5; padding-bottom: 4px; }
        .sales-header-row .ant-input,
        .sales-header-row .ant-select-selector,
        .sales-header-row .ant-picker { height: 32px !important; line-height: 32px !important; }
      `}</style>

      <Card
        style={{ maxWidth: "100%", margin: 0, padding: 5 }}
        extra={
          <span style={{ fontSize: 13, fontWeight: 500, color: "#000" }}>
            Last Sales Order: <strong>₹{(lastBilledAmount ?? 0).toFixed(2)}</strong>
          </span>
        }
      >
        <Spin spinning={editLoading} tip="Loading sales order details...">
          <Form form={form} layout="vertical" onFinish={handleSubmit} initialValues={{ salesOrderDate: dayjs() }}>
            <Row gutter={16} className="sales-header-row">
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
                      <Form.Item label="Contact" required style={{ marginBottom: 0 }}>
                        <Input.Group compact style={{ display: "flex", alignItems: "center" }}>
                          <Form.Item name="contactId" noStyle rules={[{ required: true, message: "Please select a contact" }]}>
                            <ContactSelect industryId={industryId} refreshKey={contactRefreshKey} contactType={contactType} style={{ flex: 1 }} />
                          </Form.Item>
                          <Antdbutton type="primary" icon={<PlusCircleOutlined />} className="custom-btn" onClick={() => setIsContactModalOpen(true)} style={{ height: 32 }} />
                        </Input.Group>
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        label={
                          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            Sales Order Number
                            {currentMode !== "edit" && (
                              <Tooltip title="Click here to enable or disable auto-generation of Sales Order Number.">
                                <Antdbutton
                                  type="text" size="small"
                                  icon={<SettingOutlined style={{ fontSize: 14, color: "#1677ff" }} />}
                                  onClick={() => setNumberConfigVisible(true)}
                                  style={{ padding: "0 4px", height: "auto", lineHeight: 1, display: "inline-flex", alignItems: "center" }}
                                />
                              </Tooltip>
                            )}
                          </span>
                        }
                        name="salesOrderNumber"
                        style={{ marginBottom: 0 }}
                      >
                        <Input
                          disabled={salesOrderNumberLoading}
                          placeholder={salesOrderNumberLoading ? "Generating..." : "Sales Order Number"}
                          suffix={salesOrderNumberLoading ? <LoadingOutlined spin /> : null}
                          style={{ height: 32 }}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item label="Payment Status" name="paymentStatus" rules={[{ required: true, message: "Select payment status" }]}>
                        <Select placeholder="Select Payment Status">
                          {paymentStatuses.map((status) => (
                            <Option key={status.paymentId} value={status.paymentId}>{status.paymentName}</Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item label="Sales Order Date" name="salesOrderDate" rules={[{ required: true }]}>
                        <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />
                      </Form.Item>
                    </Col>
                  </Row>
                </Card>
              </Col>
            </Row>

            <Form form={rowForm} component={false}>
              <div ref={tableRef}>
                <Table
                  style={{ paddingTop: "20px" }}
                  components={{ body: { cell: EditableCell } }}
                  bordered dataSource={tableData} columns={mergedColumns}
                  rowClassName="editable-row" pagination={false}
                  className="custom-table" scroll={{ x: "max-content" }}
                  locale={{ emptyText: "No items loaded" }}
                />
              </div>
            </Form>

            <Divider />

            <Row justify="end">
              <Col xs={24} md={10}>
                <Card title="Payment Summary">
                  <Row justify="end" style={{ marginBottom: 10 }}>
                    <Col>
                      <div style={{ display: "flex", gap: 20 }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <input type="checkbox" checked={applyGST} onChange={(e) => setApplyGST(e.target.checked)} />
                          Apply GST
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <input type="checkbox" checked={applyDiscount} onChange={(e) => { setApplyDiscount(e.target.checked); if (!e.target.checked) setDiscount(0); }} />
                          Apply Discount
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <input type="checkbox" checked={applyRoundOff} onChange={(e) => setApplyRoundOff(e.target.checked)} />
                          Round Off
                        </label>
                      </div>
                    </Col>
                  </Row>
                  <Descriptions column={1} bordered size="small">
                    <Descriptions.Item label="Sub Total">₹{totals.subtotal.toFixed(2)}</Descriptions.Item>
                    {applyDiscount && (
                      <Descriptions.Item label="Discount">
                        <Input.Group compact style={{ display: "flex" }}>
                          <Input
                            type="number" min={0} value={discount}
                            onChange={(e) => { const v = e.target.value; if (/^\d*\.?\d{0,2}$/.test(v)) setDiscount(v); }}
                            onBlur={() => setDiscount(parseFloat(discount) || 0)}
                            style={{ width: 80 }} placeholder="0"
                          />
                          <Select value={discountType} onChange={(val) => setDiscountType(val)} style={{ width: 60 }}>
                            <Option value="amount">₹</Option>
                            <Option value="percentage">%</Option>
                          </Select>
                        </Input.Group>
                      </Descriptions.Item>
                    )}
                    {applyGST && (
                      <>
                        <Descriptions.Item label="CGST | SGST">₹{totals.cgstTotal.toFixed(2)} | ₹{totals.sgstTotal.toFixed(2)}</Descriptions.Item>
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
            </Row>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: 20 }}>
              <Antdbutton
                type="primary"
                onClick={() => { form.validateFields().then((values) => handleSave(values)); }}
                loading={saveLoading} disabled={tableData.length === 0}
                className="custom-btn" icon={<CloudDownloadOutlined />}
              >
                {currentMode === "edit" ? "Update Sales Order" : "Save Sales Order"}
              </Antdbutton>
              <Antdbutton
                onClick={() => { form.validateFields().then((values) => handleSaveAndPrint(values)); }}
                loading={printLoading} disabled={tableData.length === 0}
                className="custom-btn" icon={<PrinterOutlined />} type="primary"
              >
                {currentMode === "edit" ? "Update & Print" : "Save & Print"}
              </Antdbutton>
            </div>
          </Form>
        </Spin>

        <AddEditContactModal
          visible={isContactModalOpen}
          onCancel={() => setIsContactModalOpen(false)}
          industryId={industryId}
          lockContactType={industryType === "Service" ? "Client" : "Customer"}
          onSuccess={(savedContact) => {
            setContactRefreshKey((prev) => prev + 1);
            if (savedContact?.contactId) form.setFieldsValue({ contactId: savedContact.contactId });
            setIsContactModalOpen(false);
          }}
        />

        <SalesOrderNumberConfigModal
          visible={numberConfigVisible}
          onCancel={() => setNumberConfigVisible(false)}
          industryId={industryId}
          currentPrefix={salesOrderPrefix}
          currentNumber={salesOrderNextNumber}
          onSave={({ prefix, nextNumber, isManual, manualNumber }) => {
            setSalesOrderPrefix(prefix);
            setSalesOrderNextNumber(nextNumber);
            if (isManual) {
              form.setFieldsValue({ salesOrderNumber: manualNumber });
            } else {
              form.setFieldsValue({ salesOrderNumber: `${prefix}${nextNumber}` });
            }
            setNumberConfigVisible(false);
          }}
        />
      </Card>
    </div>
  );
};

export default SalesOrderForm;