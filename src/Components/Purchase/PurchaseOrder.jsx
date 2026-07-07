import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Row, Col, Input, Card, Table, Typography, Select, Form, DatePicker,
  Popconfirm, Modal, Divider, Descriptions,
  Button as Antdbutton, Spin, Tooltip,
  Button,
} from "antd";
import {
  PlusOutlined, DeleteOutlined,
  CloudDownloadOutlined, PrinterOutlined, PlusCircleOutlined, UploadOutlined,
  SettingOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import BulkUploadModal from "../../utils/BulkUploadModal";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast, showWarningToast } from "../../utils/toastutils";
import dayjs from "dayjs";
import { useLocation, useNavigate } from "react-router-dom";
import ProductSelect from "../../utils/ProductSelect";
import AddEditContactModal from "../Modal/AddEditContactModal";
import UnitSelect from "../../utils/UnitSelect";
import { PrintPurchaseOrder } from "../../utils/PrintPurchaseorder";
import { useIndustry } from "../../Context/IndustryContext";
import SupplierSelect from "../../utils/SupplierSelect";
import PurchaseNumberConfigModal from "./Purchasenumberconfigmodal";
import { isMetricUnit, isDozenUnit } from "../../utils/unitHelpers";

const { Text } = Typography;
const { Option } = Select;

const DATA_TYPE_MAP = {
  1: "text",
  2: "text",
  3: "text",
  4: "number",
  5: "email",
  6: "tel",
  7: "url",
  8: "textarea",
  9: "text",
  10: "number",
  11: "dropdown",
  12: "date",
  13: "number",
};

const isPieceUnit = (unitId, unitsList) => {
  if (!unitId || !unitsList?.length) return false;
  const unit = unitsList.find((u) => Number(u.unitId) === Number(unitId));
  return unit?.unitName?.trim().toLowerCase() === "piece";
};

const splitGST = (gst) => {
  const total = parseFloat(gst || 0);
  const half = parseFloat((total / 2).toFixed(2));
  return { cgst: half, sgst: half };
};

const makeEmptyRow = () => ({
  key: Date.now().toString(),
  productId: null,
  brandId: null,
  unitId: null,
  quantity: 1,
  unitPerQty: 1,
  unitPerAmt: 0,
  purchasePrice: "",
  mrp: 0,
  cgst: 0,
  sgst: 0,
  batchNumber: "",
  descriptions: "",
  expiryDate: null,
  total: 0,
  dynamicFields: {},
});

const PurchaseOrder = () => {
  const [form] = Form.useForm();
  const [rowForm] = Form.useForm();
  const [contactForm] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [tableData, setTableData] = useState([]);
  const [editingKey, setEditingKey] = useState("");
  const [editingUnitId, setEditingUnitId] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("amount");
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [lastBilledAmount, setLastBilledAmount] = useState(0);
  const [contactRefreshKey, setContactRefreshKey] = useState(0);
  const [applyGST, setApplyGST] = useState(true);
  const [showBatch, setShowBatch] = useState(false);
  const [roundOff, setRoundOff] = useState(false);
  const [applyDiscount, setApplyDiscount] = useState(false);
  const [purchaseFields, setPurchaseFields] = useState([]);
  const [units, setUnits] = useState([]);

  // ── Purchase Number Config state ─────────────────────────────────
  const [numberConfigVisible, setNumberConfigVisible] = useState(false);
  const [purchasePrefix, setPurchasePrefix] = useState("PR-");
  const [purchaseNextNumber, setPurchaseNextNumber] = useState("1001");
  const [purchaseNumberMode, setPurchaseNumberMode] = useState("auto");

  const productsRef = useRef([]);
  const unitsRef = useRef([]);
  const tableRef = useRef(null);
  const tableDataRef = useRef([]);

  const { industryDetails, loading: industryLoading } = useIndustry();
  const industryId = Number(localStorage.getItem("industryId"));

  const [addContactVisible, setAddContactVisible] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [editingContactId, setEditingContactId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [printBtnLoading, setPrintBtnLoading] = useState(false);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  const { purchaseId, currentMode: mode } = location.state || {};
  const [currentMode, setCurrentMode] = useState(mode || "create");
  const [purchaseNumberLoading, setPurchaseNumberLoading] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));
  const industryCode = user?.industryCode;

  // ── Sync refs ────────────────────────────────────────────────────
  useEffect(() => { productsRef.current = products; }, [products]);
  useEffect(() => { unitsRef.current = units; }, [units]);
  useEffect(() => { tableDataRef.current = tableData; }, [tableData]);

  const handleUnitsChange = useCallback((data) => {
    setUnits(data);
    unitsRef.current = data;
  }, []);

  /* ================= FETCH BATCH FEATURE ================= */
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

  /* ================= FETCH LATEST PURCHASE NUMBER ================= */
 const fetchNextPurchaseNumber = async () => {
  try {
    setPurchaseNumberLoading(true);
    const res = await instance.get(`/Purchase/last-purchase-info`, {
      params: { industryId },
    });

    if (res.data?.success && res.data?.data?.purchaseNumber) {
      const latest = res.data.data.purchaseNumber;
      const lastTotal = Number(res.data.data.amount || 0);
      setLastBilledAmount(lastTotal);

      const match = latest.match(/(.*?)(\d+)$/);
      if (match) {
        const detectedPrefix = match[1];
        const nextNum = String(parseInt(match[2], 10) + 1);
        form.setFieldsValue({ purchaseNumber: detectedPrefix + nextNum });
        setPurchasePrefix(detectedPrefix);
        setPurchaseNextNumber(nextNum);
      } else {
        const user = JSON.parse(localStorage.getItem("user"));
        const industryCode = user?.industryCode || String(industryId).padStart(3, "0");
        form.setFieldsValue({ purchaseNumber: `PO-${industryCode}-1001` });
        setPurchasePrefix(`PO-${industryCode}-`);
        setPurchaseNextNumber("1001");
      }
    } else {
      const user = JSON.parse(localStorage.getItem("user"));
      const industryCode = user?.industryCode || String(industryId).padStart(3, "0");
      form.setFieldsValue({ purchaseNumber: `PO-${industryCode}-1001` });
      setPurchasePrefix(`PO-${industryCode}-`);
      setPurchaseNextNumber("1001");
      setLastBilledAmount(0);
    }
  } catch (error) {
    console.error("Failed to fetch latest purchase", error);
    const user = JSON.parse(localStorage.getItem("user"));
    const industryCode = user?.industryCode || String(industryId).padStart(3, "0");
    form.setFieldsValue({ purchaseNumber: `PO-${industryCode}-1001` });
    setPurchasePrefix(`PO-${industryCode}-`);
    setPurchaseNextNumber("1001");
    setLastBilledAmount(0);
  } finally {
    setPurchaseNumberLoading(false);
  }
};

  /* ================= FETCH PRODUCTS ================= */
  const fetchProducts = async () => {
    try {
      const response = await instance.get(`/Product/by-industry/${industryId}?productTypeId=1`);
      const formatted = response.data.map((item) => {
        const { cgst, sgst } = splitGST(item.gst);
        return {
          key: item.productId,
          productId: item.productId,
          productName: item.productName,
          brandId: item.brandId || null,
          brandName: item.brandName || "",
          unitId: item.unitId || null,
          unitName: item.unitName || "",
          descriptions: item.descriptions || "",
          price: item.price || 0,
          gst: item.gst || 0,
          cgst,
          sgst,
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

  /* ================= FETCH UNITS ================= */
  const fetchUnits = async () => {
    try {
      const res = await instance.get(`/Unit/getall/`);
      const formatted = (res.data || []).map((u) => ({
        unitId: u.unitId,
        unitName: u.unitName,
      }));
      setUnits(formatted);
      unitsRef.current = formatted;
      return formatted;
    } catch (err) {
      console.error("Failed to fetch units", err);
      return [];
    }
  };

  /* ================= FETCH CONTACTS ================= */
  const fetchContacts = async () => {
    try {
      await instance.get(`/Contact/by-industry/${industryId}`);
    } catch {
      showErrorToast("Failed to load contacts");
    }
  };

  /* ================= FETCH PURCHASE FIELDS ================= */
  const fetchPurchaseFields = async () => {
    try {
      const res = await instance.get(`/PurchaseField/industry/${industryId}`);
      const active = (res.data || []).filter((f) => f.isActive);
      setPurchaseFields(active);
      return active;
    } catch (err) {
      console.error("Failed to fetch purchase fields", err);
      return [];
    }
  };

  /* ================= RESET AFTER SUBMIT ================= */
  const resetAfterSubmit = async () => {
    form.resetFields();
    rowForm.resetFields();
    setSelectedContactId(null);
    setDiscount(0);
    setDiscountType("amount");
    setApplyGST(true);
    setRoundOff(false);
    setEditingKey("");
    setEditingUnitId(null);

    await Promise.all([fetchProducts(), fetchUnits()]);

    const defaultRow = makeEmptyRow();
    setTableData([]);
    setTimeout(() => {
      setTableData([defaultRow]);
      rowForm.setFieldsValue(defaultRow);
      setEditingKey(defaultRow.key);
    }, 0);
    fetchNextPurchaseNumber();
  };

  /* ================= INIT ================= */


useEffect(() => {
    const init = async () => {
      const [fetchedProducts, , , , fetchedUnits] = await Promise.all([
        fetchProducts(),
        fetchContacts(),
        fetchPurchaseFields(),
        fetchBatchFeature(),
        fetchUnits(),
      ]);


      if (currentMode === "edit" && purchaseId) {
        setEditLoading(true);
        try {
          await fetchPurchaseDetails(purchaseId, fetchedProducts, fetchedUnits);
        } finally {
          setEditLoading(false);
        }
      } else {
        const defaultRow = makeEmptyRow();
        setTableData([defaultRow]);
        rowForm.setFieldsValue(defaultRow);
        setEditingKey(defaultRow.key);
        setEditingUnitId(null);
        await fetchNextPurchaseNumber();
      }
    };
    init();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ================= FETCH PURCHASE DETAILS (edit mode) ================= */
  const fetchPurchaseDetails = async (id, productsList, unitsList) => {
    try {
      setLoading(true);
      const response = await instance.get(`/Purchase/${id}`);
      const purchase = response.data;
      const purchaseData = Array.isArray(purchase) ? purchase[0] : purchase;

      if (!purchaseData) { showErrorToast("No purchase data found"); return; }

      form.setFieldsValue({
        contactId: purchaseData.contactId,
        purchaseNumber: purchaseData.purchaseNumber,
        invoiceNumber: purchaseData.invoiceNumber,
        purchaseDate: purchaseData.purchaseDate ? dayjs(purchaseData.purchaseDate) : null,
        dueDate: purchaseData.dueDate ? dayjs(purchaseData.dueDate) : null,
      });

      setSelectedContactId(purchaseData.contactId);
      setDiscount(purchaseData.discount || 0);

      const hasGST = (purchaseData.purchaseDetails || []).some(
        (item) => parseFloat(item.cgst || 0) > 0 || parseFloat(item.sgst || 0) > 0
      );
      setApplyGST(hasGST);

      const storedTotal = parseFloat(purchaseData.totalAmount || 0);
      const isRounded = storedTotal > 0 && storedTotal === Math.round(storedTotal);
      setRoundOff(isRounded);

      const itemsArray = purchaseData.purchaseDetails || [];
      if (itemsArray.length === 0) { showWarningToast("No items found in this purchase"); return; }

      const formattedItems = itemsArray.map((item, index) => {
        const matchedProduct = productsList.find(p => Number(p.productId) === Number(item.productId));
        const matchedUnit = unitsList.find(u => Number(u.unitId) === Number(item.unitId));

        const purchasePrice = parseFloat(item.purchasePrice || 0) ||
          (parseFloat(item.unitPerAmt || 0) * parseFloat(item.unitPerQty || 1));

        const unitPerAmt = parseFloat(item.unitPerAmt || 0) ||
          (parseFloat(item.unitPerQty || 1) > 0 ? purchasePrice / parseFloat(item.unitPerQty || 1) : 0);

        const computedTotal = parseFloat(item.quantity || 0) * purchasePrice;

        let cgst = parseFloat(item.cgst || 0);
        let sgst = parseFloat(item.sgst || 0);
        if (cgst === 0 && sgst === 0 && matchedProduct?.gst) {
          const split = splitGST(matchedProduct.gst);
          cgst = split.cgst;
          sgst = split.sgst;
        }

        return {
          key: `${item.purchaseDetailId || Date.now() + index}`,
          purchaseDetailId: item.purchaseDetailId,
          productId: item.productId,
          productName: matchedProduct?.productName || "Unknown Product",
          brandId: item.brandId,
          brandName: matchedProduct?.brandName || "",
          unitId: item.unitId,
          unitName: matchedUnit?.unitName || "",
          quantity: item.quantity,
          unitPerQty: item.unitPerQty,
          unitPerAmt,
          purchasePrice,
          mrp: item.mrp || 0,
          cgst,
          sgst,
          descriptions: item.description || item.names?.descriptions || "",
          batchNumber: item.batchNumber || "",
          expiryDate: item.expiryDate ? dayjs(item.expiryDate) : null,
          total: parseFloat(item.total || 0) > 0 ? parseFloat(item.total) : computedTotal,
          dynamicFields: (() => {
            const df = {};
            (purchaseData.purchaseFieldValues || []).forEach((fv) => {
              df[fv.purchaseFieldId] = fv.fieldValue;
            });
            return df;
          })(),
        };
      });

      setTableData(formattedItems);
      setEditingKey("");
      showSuccessToast("Purchase loaded successfully");
    } catch (error) {
      console.error("Failed to load purchase details", error);
    } finally {
      setLoading(false);
    }
  };

  /* ================= TOTALS ================= */
 const totals = useMemo(() => {
  const subtotal = tableData.reduce((acc, item) => {
    const rowTotal =
      parseFloat(item.total || 0) ||
      (parseFloat(item.quantity || 0) *
        parseFloat(item.purchasePrice || 0));

    return acc + rowTotal;
  }, 0);

  const cgstTotal = applyGST
    ? tableData.reduce((acc, item) => {
        const base =
          parseFloat(item.total || 0) ||
          (parseFloat(item.quantity || 0) *
            parseFloat(item.purchasePrice || 0));

        return acc + (base * parseFloat(item.cgst || 0)) / 100;
      }, 0)
    : 0;

  const sgstTotal = applyGST
    ? tableData.reduce((acc, item) => {
        const base =
          parseFloat(item.total || 0) ||
          (parseFloat(item.quantity || 0) *
            parseFloat(item.purchasePrice || 0));

        return acc + (base * parseFloat(item.sgst || 0)) / 100;
      }, 0)
    : 0;

  const totalTax = cgstTotal + sgstTotal;

  const totalQty = tableData.reduce((acc, item) => {
    const qty = parseFloat(item.quantity || 0);
    const unit = parseFloat(item.unitPerQty || 0);
    return acc + qty * unit;
  }, 0);

  const discountAmount =
    discountType === "percentage"
      ? (subtotal * parseFloat(discount || 0)) / 100
      : parseFloat(discount || 0);

  const rawGrandTotal = subtotal + totalTax - discountAmount;

  const roundOffAmount = roundOff
    ? Math.round(rawGrandTotal) - rawGrandTotal
    : 0;

  return {
    subtotal,
    cgstTotal,
    sgstTotal,
    totalTax,
    totalQty,
    discount: discountAmount,
    roundOffAmount,
    grandTotal: rawGrandTotal + roundOffAmount,
  };
}, [tableData, discount, discountType, applyGST, roundOff]);

  /* ================= TABLE OPS ================= */
  const isEditing = (record) => record.key === editingKey;

  const edit = (record) => {
    rowForm.setFieldsValue({
      ...record,
      dynamicFields: record.dynamicFields || {},
    });
    setEditingKey(record.key);
    setEditingUnitId(record.unitId ?? null);
  };

  // ── Matches quotation's save() — no isSavingRef guard, no throw ──
  const save = async (key) => {
    try {
      const values = await rowForm.validateFields();

      const selectedProduct = productsRef.current.find(
        (p) => Number(p.productId) === Number(values.productId)
      );
      const matchedUnit = unitsRef.current.find(
        (u) => Number(u.unitId) === Number(values.unitId)
      );

      const newData = [...tableDataRef.current];
      const index = newData.findIndex((item) => key === item.key);

      if (index > -1) {
        const item = newData[index];
        const updatedRow = { ...item, ...values };

        const rowIsPiece = isPieceUnit(values.unitId, unitsRef.current);
const matchedUnitName = (matchedUnit?.unitName || "").toLowerCase().trim();
if (rowIsPiece) {
  updatedRow.unitPerQty = 1;
} else if (isMetricUnit(matchedUnitName)) {
  updatedRow.unitPerQty = 1000;
} else if (isDozenUnit(matchedUnitName)) {
  updatedRow.unitPerQty = 12; // always 12 for dozen
}

        const purchasePrice = parseFloat(updatedRow.purchasePrice || 0);
        const mrp = parseFloat(updatedRow.mrp || 0);
        const unitPerQty = parseFloat(updatedRow.unitPerQty || 1);
        if (!updatedRow._manualUnitPerAmt) {
          updatedRow.unitPerAmt = unitPerQty > 0 ? mrp / unitPerQty : 0;
        }

        const autoTotal = parseFloat(updatedRow.quantity || 0) * purchasePrice;
        const manualTotal = parseFloat(values.total || 0);
        updatedRow.total = (manualTotal > 0 && manualTotal !== autoTotal) ? manualTotal : autoTotal;

        newData.splice(index, 1, {
          ...updatedRow,
          productName: selectedProduct?.productName || item.productName,
          brandName: selectedProduct?.brandName || item.brandName || "",
          unitName: matchedUnit?.unitName || item.unitName || "",
          dynamicFields: values.dynamicFields || {},
        });

        setTableData(newData);
        setEditingKey("");
        setEditingUnitId(null);
      }
    } catch (err) {
      console.log("Validation failed:", err);
      // swallow — stay on current row (matches quotation behaviour)
    }
  };

  /* ================= ADD PRODUCT ================= */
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
    setTableData(prev => [...prev, newRow]);
    rowForm.setFieldsValue(newRow);
    setEditingKey(newRow.key);
    setEditingUnitId(null);
  };

  /* ================= DELETE ROW ================= */
  const handleDelete = (key) => {
    if (tableData.length === 1) {
      const freshRow = { ...makeEmptyRow(), key };
      setTableData([freshRow]);
      rowForm.setFieldsValue(freshRow);
      setEditingKey(key);
      setEditingUnitId(null);
      return;
    }
    setTableData(tableData.filter((item) => item.key !== key));
    if (editingKey === key) setEditingKey("");
  };

  /* ================= PAYLOAD ================= */
  const buildPayload = (values) => {
    const userId = Number(localStorage.getItem("employeeId")) || 10;

    const validRows = tableData.filter(
      row => row.productId && Number(row.quantity) > 0 && Number(row.purchasePrice) >= 0
    );

    const purchaseDetails = validRows.map(item => {
      const purchasePrice = parseFloat(item.purchasePrice || 0);
      const isUnitPiece = isPieceUnit(item.unitId, unitsRef.current);
const batchUnitName = (unitsRef.current.find(
  u => Number(u.unitId) === Number(item.unitId)
)?.unitName || "").toLowerCase().trim();
const unitPerQty = isUnitPiece ? 1
  : isMetricUnit(batchUnitName) ? 1000
  : isDozenUnit(batchUnitName) ? 12
  : parseFloat(item.unitPerQty || 1);
      const unitPerAmt = unitPerQty > 0 ? item.mrp / unitPerQty : 0;

      return {
        purchaseDetailId: item.purchaseDetailId || 0,
        purchaseId: currentMode === "edit" ? purchaseId : 0,
        industryId: Number(industryId),
        productId: Number(item.productId),
        brandId: item.brandId ? Number(item.brandId) : null,
        unitId: item.unitId ? Number(item.unitId) : null,
        quantity: Number(item.quantity),
        unitPerQty: Math.round(unitPerQty),
        totalQty: Number(item.quantity) * unitPerQty,
        unitPerAmt: parseFloat(unitPerAmt.toFixed(2)),
        purchasePrice: Number(purchasePrice),
        mrp: Number(item.mrp || 0),
        sgst: applyGST ? Number(item.sgst || 0) : 0,
        cgst: applyGST ? Number(item.cgst || 0) : 0,
        batchNumber: item.batchNumber || "",
        expiryDate: item.expiryDate ? dayjs(item.expiryDate).format("YYYY-MM-DD") : null,
        description: item.descriptions || "",
      };
    });

    const purchaseFieldValues = validRows.flatMap(item =>
      Object.entries(item.dynamicFields || {})
        .filter(([, value]) => value)
        .map(([purchaseFieldId, value]) => {
          const matchedField = purchaseFields.find(
            f => Number(f.purchaseFieldId) === Number(purchaseFieldId)
          );
          return {
            purchaseFieldId: Number(purchaseFieldId),
            fieldValue: String(value),
            fieldName: matchedField?.fieldName || ""
          };
        })
    );

    const totalUnit = purchaseDetails.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

    const payload = {
      purchaseId: currentMode === "edit" ? purchaseId : 0,
      contactId: Number(values.contactId),
      industryId: Number(industryId),
      invoiceNumber: values.invoiceNumber || "",
      purchaseNumber: values.purchaseNumber || "",
     purchaseDate: values.purchaseDate
  ? values.purchaseDate.startOf("day").format("YYYY-MM-DDTHH:mm:ss")
  : dayjs().startOf("day").format("YYYY-MM-DDTHH:mm:ss"),

dueDate: values.dueDate
  ? values.dueDate.startOf("day").format("YYYY-MM-DDTHH:mm:ss")
  : dayjs().startOf("day").format("YYYY-MM-DDTHH:mm:ss"),
      createdBy: userId,
      modifiedBy: userId,
      totalItems: purchaseDetails.length,
      totalQty: Number(totals.totalQty),
      totalUnit,
      totalAmount: Number(totals.grandTotal.toFixed(2)),
      discount: Number(discount) || 0,
      gstAmount: Number(totals.totalTax.toFixed(2)),
      status:"",
      purchaseDetails,
      purchaseFieldValues,
    };

    return { payload, validRows };
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async (values, actionType) => {
    if (actionType === "save") setSaveLoading(true);
    try {
      const { payload, validRows } = buildPayload(values);
      if (!validRows.length) { showWarningToast("Please add at least one product"); return; }

      if (currentMode === "edit") {
        await instance.put(`/Purchase/${purchaseId}`, payload);
        showSuccessToast("Purchase updated successfully!");
        navigate("/app/sales/sales-purchase-order-history");
      } else {
        const res = await instance.post("/Purchase", payload);
        //  const res = await instance.post("/Purchase/temp", payload);
        showSuccessToast(res.data?.message || "Purchase created successfully!");
        resetAfterSubmit();
      }
    } catch (err) {
      const backendMsg = err?.response?.data?.message
        || err?.response?.data?.title
        || err?.response?.data?.errors
        || (typeof err?.response?.data === "string" ? err.response.data : null)
        || JSON.stringify(err?.response?.data)
        || err?.message;
      showErrorToast(`Failed: ${backendMsg}`);
    } finally {
      if (actionType === "save") setSaveLoading(false);
    }
  };

  const handleSaveAndPrint = async (values) => {
    setPrintBtnLoading(true);
    try {
      const { payload, validRows } = buildPayload(values);
      if (!validRows.length) { showWarningToast("Please add at least one product"); return; }

      let response;
      if (currentMode === "edit") {
        response = await instance.put(`/Purchase/${purchaseId}`, payload);
      } else {
        response = await instance.post("/Purchase", payload);
      }

      if (response.status >= 200 && response.status < 300) {
        const savedId =
          response.data?.purchaseId || response.data?.id ||
          payload.purchase?.purchaseId || purchaseId;

        if (!savedId) { showErrorToast("Saved but ID not returned from backend"); return; }

        const { data } = await instance.get(`/Purchase/${savedId}`);
        showSuccessToast(currentMode === "edit" ? "Purchase updated successfully!" : "Purchase created successfully!");

        await PrintPurchaseOrder({
          purchase: Array.isArray(data) ? data[0] : data,
          applyGST, applyDiscount, roundOff, discount, discountType, totals,
        });

        if (currentMode !== "edit") resetAfterSubmit();
      }
    } catch (err) {
      const backendMsg = err?.response?.data?.message
        || err?.response?.data?.title
        || (typeof err?.response?.data === "string" ? err.response.data : null)
        || err?.message;
      showErrorToast(`Failed: ${backendMsg}`);
    } finally {
      setPrintBtnLoading(false);
    }
  };
/* ================= VALIDATE (uses upload endpoint) ================= */
// const handlePurchaseValidate = async (file) => {
//   const formData = new FormData();
//   formData.append("file", file);
//   try {
//     const res = await instance.post(
//       `/PurchaseBulk/upload?industryId=${industryId}`,
//       formData,
//       { headers: { "Content-Type": "multipart/form-data" } }
//     );
//     // 200 — no errors, upload already succeeded
//     showSuccessToast("Purchase data uploaded successfully");
//     await fetchPurchaseFields();
//     return res.data;
//   } catch (err) {
//     const data = err?.response?.data;
//     if (data && Array.isArray(data.errors)) {
//       return {
//         success: false,
//         totalRows: data.totalRows || 0,
//         errorCount: data.errorCount || data.errors.length,
//         errors: data.errors,
//       };
//     }
//     throw new Error(data?.message || data?.error || err?.message || "Validation failed");
//   }
// };

/* ================= BULK UPLOAD (skipErrors=true) ================= */

// ── Validate only ─────────────────────────────────────────────────────
const handlePurchaseBulkValidate = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await instance.post(
      `/PurchaseBulk/validate?industryId=${industryId}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    // 200 = all rows clean
    return { success: true, totalRows: res.data?.totalRows || 0, errors: [] };
  } catch (err) {
    const data = err?.response?.data;

    // 400 with errors array = validation issues, not a crash
    if (err?.response?.status === 400 && data?.errors?.length) {
      return {
        success:    false,
        totalRows:  data.totalRows  || 0,
        errorCount: data.errorCount || 0,
        errors:     data.errors,
        message:    data.message,
      };
    }

    // 500 / network / anything else = real error
    throw new Error(data?.message || data?.error || err?.message || "Validation failed");
  }
};

// ── Upload only (modal already handled validation) ────────────────────
const handlePurchaseBulkUpload = async (file) => {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await instance.post(
      `/PurchaseBulk/upload?industryId=${industryId}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );

    await fetchPurchaseFields();
    return res.data;
  } catch (err) {
    const errorMessage =
      err?.response?.data?.innerError ||
      err?.response?.data?.error   ||
      err?.response?.data?.message ||
      err?.message                 ||
      "Upload failed";

    return Promise.reject(new Error(errorMessage));
  }
};
  /* ================= DYNAMIC FIELD CELL INPUT ================= */
  const renderDynamicInput = (field) => {
    const inputType = DATA_TYPE_MAP[field.dataTypeId] || "text";
    switch (inputType) {
      case "number": return <Input type="number" />;
      case "date": return <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />;
      default: return <Input />;
    }
  };

  const getDynamicWidth = (dataTypeId) => {
    switch (dataTypeId) {
      case 3: return 150;
      case 11: return 200;
      case 4: return 180;
      default: return 220;
    }
  };

  const hidePieceColumn = useMemo(() => {
    const effectiveRows = tableData.map((row) =>
      row.key === editingKey
        ? { ...row, unitId: editingUnitId ?? row.unitId }
        : row
    );
    const rowsWithUnit = effectiveRows.filter((row) => row.unitId);
    return (
      rowsWithUnit.length > 0 &&
      rowsWithUnit.every((row) => isPieceUnit(row.unitId, units))
    );
  }, [tableData, units, editingKey, editingUnitId]);

  /* ================= TABLE COLUMNS ================= */
  const dynamicColumns = purchaseFields.map((field) => ({
    isDynamic: true,
    title: field.fieldName + (field.isRequired ? " *" : ""),
    dataIndex: ["dynamicFields", String(field.purchaseFieldId)],
    width: getDynamicWidth(field.dataTypeId),
    render: (_, record) => {
      const val = record.dynamicFields?.[field.purchaseFieldId] ?? "";
      return <span>{val || "—"}</span>;
    },
    onCell: (record) => ({
      record,
      editing: isEditing(record),
      isDynamic: true,
      dynamicField: field,
    }),
  }));

  const columns = [
    ...dynamicColumns,
    {
      title: "Item Name",
      dataIndex: "productId",
      editable: true,
      width: 220,
      render: (productId, record) => {
        const p = productsRef.current.find(
          (p) => p.key === productId || p.productId === productId
        );
        const productName = p?.productName || record?.productName || "—";
        const brandName = p?.brandName || record?.brandName || "";
        return (
          <span>
            {brandName && <span style={{ fontWeight: 600, color: "#1677ff" }}>{brandName}</span>}
            {brandName ? " - " : ""}{productName}
          </span>
        );
      },
    },
    {
      title: "Description",
      dataIndex: "descriptions",
      editable: true,
      width: 220,
      render: (v) => v || "—",
    },
    {
      title: "Unit Type",
      dataIndex: "unitPerQty",
      editable: true,
      isPcsUnit: true,
      width: 75,
      render: (_, record) => {
        const matchedUnit = unitsRef.current.find(
          (u) => Number(u.unitId) === Number(record.unitId)
        );
        const unitName = matchedUnit?.unitName || record.unitName || "—";
        return (
          <span>
            {!hidePieceColumn && record.unitPerQty ? `${record.unitPerQty} / ` : ""}
            {unitName}
          </span>
        );
      },
    },
    {
      title: "Qty",
      dataIndex: "quantity",
      editable: true,
      isQtyOnly: true,
      width: 90,
      render: (_, record) => <span>{record.quantity || "—"}</span>,
    },
    {
      title: "Unit Price", dataIndex: "purchasePrice", editable: true, width: 90,
      render: (v) => `₹${parseFloat(v || 0).toFixed(2)}`,
    },
    {
      title: "Selling Price", dataIndex: "mrp", editable: true, width: 90,
      render: (v) => `₹${parseFloat(v || 0).toFixed(2)}`,
    },
    ...(applyGST
      ? [
        {
          title: "CGST(%)",
          dataIndex: "cgst",
          editable: true,
          width: 90,
          render: (v, record) => {
            const cgst = parseFloat(v || 0);
            const total = cgst + parseFloat(record.sgst || 0);
            return (
              <span>
                {cgst.toFixed(2)}%
                
              </span>
            );
          },
        },
        {
          title: "SGST (%)",
          dataIndex: "sgst",
          editable: true,
          width: 90,
          render: (v) => `${parseFloat(v || 0).toFixed(2)}%`,
        },
      ]
      : []),
    ...(showBatch
      ? [
        { title: "Batch No.", dataIndex: "batchNumber", editable: true, width: 90 },
        {
          title: "Expiry", dataIndex: "expiryDate", editable: true, width: 90,
          render: (v) => (v ? dayjs(v).format("DD/MM/YYYY") : "—"),
        },
      ]
      : []),
    {
      title: "Total", dataIndex: "total", editable: true, width: 90,
      render: (_, record) => {
        const autoTotal = parseFloat(record.quantity || 0) * parseFloat(record.purchasePrice || 0);
        const stored = parseFloat(record.total || 0);
        const display = stored > 0 ? stored : autoTotal;
        return `₹${display.toFixed(2)}`;
      },
    },
    {
      title: "Actions",
      dataIndex: "actions",
      width: 10,
       fixed: "right",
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
                icon={<PlusCircleOutlined />}
                title="Add Item"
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
    if (col.isDynamic || !col.editable) return col;
    return {
      ...col,
      onCell: (record) => ({
        record,
        dataIndex:
          col.dataIndex === "brandName" ? "brandId"
            : col.dataIndex === "unitName" ? "unitId"
              : col.dataIndex,
        title: col.title,
        editing: isEditing(record),
        isQtyOnly: col.isQtyOnly || false,
        isPcsUnit: col.isPcsUnit || false,
        hidePieceColumn,
      }),
    };
  });

  /* ================= EDITABLE CELL ================= */
  const EditableCell = ({
    editing, dataIndex, title, record,
    isDynamic, dynamicField,
    isQtyOnly, isPcsUnit,
    hidePieceColumn,
    children, ...restProps
  }) => {

    if (isDynamic && dynamicField) {
      return (
        <td {...restProps} style={{ cursor: "default" }}>
          {editing ? (
            <Form.Item name={["dynamicFields", dynamicField.purchaseFieldId]} style={{ margin: 0 }}>
              {renderDynamicInput(dynamicField, record)}
            </Form.Item>
          ) : (
            <span>{record?.dynamicFields?.[dynamicField.purchaseFieldId] || "—"}</span>
          )}
        </td>
      );
    }

    if (isQtyOnly) {
      return (
        <td {...restProps} style={{ ...restProps.style, cursor: "default" }}>
          {editing ? (
            <Form.Item
              name="quantity"
              style={{ margin: 0 }}
              rules={[
                { required: true, message: "Qty required" },
                {
                  validator: (_, value) =>
                    !value || Number(value) > 0
                      ? Promise.resolve()
                      : Promise.reject(new Error("Qty must be > 0")),
                },
              ]}
            >
              <Input
                type="number"
                min={1}
                placeholder="Qty"
                onWheel={(e) => e.target.blur()}
                onKeyDown={(e) => {
                  if (["-", "+", "e", "E", ".", ","].includes(e.key)) e.preventDefault();
                  if (!/^\d$/.test(e.key) && !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9]/g, "");
                  const qty = parseInt(raw, 10) || 0;
                  rowForm.setFieldsValue({ quantity: qty || "" });
                  const current = rowForm.getFieldsValue();
                  const price = parseFloat(current.purchasePrice || 0);
                  rowForm.setFieldsValue({ total: qty * price });
                }}
                onBlur={() => { if (editingKey) save(editingKey); }}
              />
            </Form.Item>
          ) : (
            children
          )}
        </td>
      );
    }

    if (isPcsUnit) {
      return (
        <td {...restProps} style={{ ...restProps.style, cursor: "default" }}>
          {editing ? (
            <Input.Group compact style={{ display: "flex" }}>
              {!hidePieceColumn && (() => {
  const currentUnitId = rowForm.getFieldValue("unitId") || record?.unitId;
  const currentUnit = unitsRef.current.find(
    (u) => Number(u.unitId) === Number(currentUnitId)
  );
  const unitNameLower = (currentUnit?.unitName || "").toLowerCase().trim();
  const isMetric = isMetricUnit(unitNameLower);
  const isDozen = isDozenUnit(unitNameLower);

  if (isMetric) {
    // Auto-set 1000 silently — user never sees or edits this
    rowForm.setFieldsValue({ unitPerQty: 1000 });
    return null; // hidden completely
  }

  if (isDozen) {
    // Auto-set 12 silently — user never sees or edits this
    rowForm.setFieldsValue({ unitPerQty: 12 });
    return null; // hidden completely
  }

  return (
    <Form.Item
      name="unitPerQty"
      style={{ margin: 0, width: 50 }}
      rules={[
        { required: true, message: "Pcs required" },
        {
          validator: (_, value) =>
            !value || Number(value) > 0
              ? Promise.resolve()
              : Promise.reject(new Error("Must be > 0")),
        },
      ]}
    >
      <Input
        type="number"
        min={1}
        placeholder="Pcs"
        onChange={(e) => {
          rowForm.setFieldsValue({ unitPerQty: e.target.value });
          const current = rowForm.getFieldsValue();
          const mrp = parseFloat(current.mrp || 0);
          const upq = parseFloat(e.target.value || 1);
          if (upq > 0) rowForm.setFieldsValue({ unitPerAmt: mrp / upq });
        }}
        onBlur={() => { if (editingKey) save(editingKey); }}
      />
    </Form.Item>
  );
})()}
              <Form.Item
                name="unitId"
                style={{ margin: 0, flex: 1 }}
                rules={[{ required: true, message: "Unit required" }]}
              >
                <Select
                  style={{ width: "100%" }}
                  placeholder="Select Unit"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  onChange={(val) => {
                    rowForm.setFieldsValue({ unitId: val });
                    setEditingUnitId(val ?? null);
                  }}
                >
                  {unitsRef.current.map((u) => (
                    <Option key={u.unitId} value={u.unitId}>{u.unitName}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Input.Group>
          ) : (
            children
          )}
        </td>
      );
    }

    let inputNode;

    if (dataIndex === "unitId") {
      inputNode = (
        <UnitSelect
          value={record?.unitId}
          onChange={(val) => rowForm.setFieldsValue({ unitId: val })}
          industryId={industryId}
          externalUnits={units}
          onUnitsChange={handleUnitsChange}
          hideActions
        />
      );
    } else if (dataIndex === "expiryDate") {
      inputNode = <DatePicker style={{ width: "100%" }} format="DD/MM/YYYY" />;
    } else if (dataIndex === "unitPerAmt") {
      inputNode = (
        <Input
          type="number"
          min={0}
          step="0.01"
          onChange={(e) => {
            rowForm.setFieldsValue({ unitPerAmt: e.target.value, _manualUnitPerAmt: true });
          }}
          onBlur={() => { if (editingKey) save(editingKey); }}
        />
      );
    } else if (["purchasePrice", "unitPerQty", "quantity", "total", "mrp", "cgst", "sgst"].includes(dataIndex)) {
      inputNode = (
        <Input
          type="number"
          min={0}
          onWheel={(e) => e.target.blur()}
          onKeyDown={(e) => {
            const allowDecimal = !["quantity", "unitPerQty"].includes(dataIndex);
            const val = rowForm.getFieldValue(dataIndex)?.toString() || "";
            if (e.key === "." && (!allowDecimal || val.includes("."))) { e.preventDefault(); return; }
            if (["-", "+", "e", "E", ","].includes(e.key)) { e.preventDefault(); return; }
            if (!/^\d$/.test(e.key) && e.key !== "." && !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) {
              e.preventDefault();
            }
          }}
          onChange={(e) => {
            const allowDecimal = !["quantity", "unitPerQty"].includes(dataIndex);
            const raw = allowDecimal
              ? e.target.value.replace(/[^0-9.]/g, "").replace(/^(\d*\.?\d*).*$/, "$1")
              : e.target.value.replace(/[^0-9]/g, "");
            rowForm.setFieldsValue({ [dataIndex]: raw });
            if (dataIndex === "mrp" || dataIndex === "unitPerQty") {
              const current = rowForm.getFieldsValue();
              const mrp = parseFloat(dataIndex === "mrp" ? raw : current.mrp || 0);
              const upq = parseFloat(dataIndex === "unitPerQty" ? raw : current.unitPerQty || 1);
              if (upq > 0) rowForm.setFieldsValue({ unitPerAmt: mrp / upq });
            }
            if (dataIndex === "quantity" || dataIndex === "purchasePrice") {
              const current = rowForm.getFieldsValue();
              const qty = parseFloat(dataIndex === "quantity" ? raw : current.quantity || 0);
              const price = parseFloat(dataIndex === "purchasePrice" ? raw : current.purchasePrice || 0);
              rowForm.setFieldsValue({ total: qty * price });
            }
            if (dataIndex === "cgst") rowForm.setFieldsValue({ sgst: raw });
            if (dataIndex === "sgst") rowForm.setFieldsValue({ cgst: raw });
          }}
          onBlur={() => { if (editingKey) save(editingKey); }}
        />
      );
    } else if (dataIndex === "descriptions") {
      inputNode = (
        <Input.TextArea
          rows={2}
          placeholder="Enter description"
          style={{ minWidth: 180, resize: "vertical" }}
          onBlur={() => { if (editingKey) save(editingKey); }}
        />
      );
    } else {
      inputNode = (
        <Input
          onBlur={() => { if (editingKey) save(editingKey); }}
        />
      );
    }

    const getRules = () => {
      if (dataIndex === "productId") return [{ required: true, message: `Please select ${title}` }];
      if (dataIndex === "quantity") return [
        { required: true, message: "Qty is required" },
        { validator: (_, v) => !v || Number(v) > 0 ? Promise.resolve() : Promise.reject(new Error("Qty must be > 0")) },
      ];
      if (dataIndex === "unitPerQty") {
        if (hidePieceColumn) return [];
        return [
          { required: true, message: "Per Unit Qty is required" },
          { validator: (_, v) => !v || Number(v) > 0 ? Promise.resolve() : Promise.reject(new Error("Must be > 0")) },
        ];
      }
      if (dataIndex === "purchasePrice") return [{
        validator: (_, v) => {
          if (v === "" || v === undefined || v === null || v === 0 || v === "0")
            return Promise.reject(new Error("Unit Price is required"));
          if (Number(v) <= 0) return Promise.reject(new Error("Price must be > 0"));
          return Promise.resolve();
        },
      }];
      if (dataIndex === "mrp") return [{
        validator: (_, v) => {
          if (v === "" || v === undefined || v === null || v === 0 || v === "0")
            return Promise.reject(new Error("MRP is required"));
          if (Number(v) <= 0) return Promise.reject(new Error("MRP must be > 0"));
          return Promise.resolve();
        },
      }];
      return [];
    };

    return (
      <td {...restProps} style={{ ...restProps.style, cursor: "default" }}>
        {editing ? (
          dataIndex === "productId" ? (
            <Form.Item name="productId" style={{ margin: 0 }} rules={getRules()}>
              <ProductSelect
                onChange={(val) => {
                  rowForm.setFieldsValue({ productId: val, purchasePrice: "" });
                  rowForm.resetFields(["mrp"]);
                  const selected = productsRef.current.find(
                    (p) => p.productId === val || p.key === val
                  );
                  if (selected) {
                    if (selected.price) rowForm.setFieldsValue({ mrp: selected.price });
                    if (selected.brandId) rowForm.setFieldsValue({ brandId: selected.brandId });
                    if (selected.brandName) rowForm.setFieldsValue({ brandName: selected.brandName });
                    if (selected.unitId) {
                      rowForm.setFieldsValue({ unitId: selected.unitId });
                      setEditingUnitId(selected.unitId);
                    }
                    const { cgst, sgst } = splitGST(selected.gst);
                    rowForm.setFieldsValue({ cgst, sgst });
                    rowForm.setFieldsValue({ descriptions: selected.descriptions || "" });
                  }
                }}
                industryId={industryId}
                lockedProductTypeId={1}
                externalProducts={products}
                onProductAdded={async (newProduct) => {
                  const fresh = await fetchProducts();
                  if (newProduct?.productId) {
                    rowForm.setFieldsValue({ productId: newProduct.productId });
                    const selected = fresh.find(
                      (p) => Number(p.productId) === Number(newProduct.productId)
                    );
                    if (selected) {
                      if (selected.price) rowForm.setFieldsValue({ mrp: selected.price });
                      if (selected.brandId) rowForm.setFieldsValue({ brandId: selected.brandId });
                      if (selected.brandName) rowForm.setFieldsValue({ brandName: selected.brandName });
                      if (selected.unitId) {
                        rowForm.setFieldsValue({ unitId: selected.unitId });
                        setEditingUnitId(selected.unitId);
                      }
                      const { cgst, sgst } = splitGST(selected.gst);
                      rowForm.setFieldsValue({ cgst, sgst });
                      rowForm.setFieldsValue({ descriptions: selected.descriptions || "" });
                    }
                  }
                }}
              />
            </Form.Item>
          ) : (
            <Form.Item name={dataIndex} style={{ margin: 0 }} rules={getRules()}>
              {inputNode}
            </Form.Item>
          )
        ) : (
          children
        )}
      </td>
    );
  };

  /* ================= RENDER ================= */
  return (
    <div style={{ padding: 10 }}>
      <style>{`
        .purchase-header-row { display: flex !important; align-items: stretch !important; }
        .purchase-header-row > .ant-col { display: flex; flex-direction: column; }
        .purchase-header-row > .ant-col > .ant-card { flex: 1; display: flex; flex-direction: column; }
        .purchase-header-row > .ant-col > .ant-card > .ant-card-body { flex: 1; }

   .purchase-header-row .ant-form-item-label {
  padding-bottom: 4px !important;
  line-height: 1.5715 !important;
}
.purchase-header-row .ant-form-item {
  margin-bottom: 16px;
}
.purchase-header-row .ant-input-affix-wrapper,
.purchase-header-row .ant-input,
.purchase-header-row .ant-select-selector,
.purchase-header-row .ant-picker {
  height: 32px !important;
  min-height: 32px !important;
}
.purchase-header-row .ant-input-group-compact {
  display: flex !important;
  align-items: center !important;
}
.purchase-header-row .ant-input-group-compact .ant-btn {
  height: 32px !important;
  width: 32px !important;
  min-width: 32px !important;
  padding: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex-shrink: 0 !important;
}

.purchase-header-row .ant-form-item {
  margin-bottom: 12px !important;
}

.purchase-header-row .ant-input-group-compact {
  display: flex !important;
  align-items: center !important;
}
      `}</style>

      {/* <div style={{
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: 24,
        marginBottom: 10
      }}>
        <Antdbutton
          icon={<UploadOutlined />}
          type="primary"
          className="custom-btn"
          onClick={() => setBulkUploadOpen(true)}
        >
          Bulk Upload
        </Antdbutton>

        <div style={{ fontSize: 16, fontWeight: 500, color: "#ffffff" }}>
          Last Purchase Amount:
          <span style={{ marginLeft: 6, fontWeight: 700 }}>
            ₹{(lastBilledAmount ?? 0).toFixed(2)}
          </span>
        </div>
      </div> */}

    <Card
  style={{ maxWidth: "100%", margin: 0, padding: 5 }}
  extra={
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
       <Tooltip title="Bulk Upload">
           <Button
             icon={<UploadOutlined />}
             // type="primary"
             style={{
              
               color: "#1e17ac",
               background: "transparent",
             }}
             onClick={() => setBulkUploadOpen(true)}
           >
             {/* Bulk Upload */}
           </Button>
         </Tooltip>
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
    </p>
    </div>
  }
>
        <Spin spinning={editLoading} tip="Loading purchase details...">
          <Form
            form={form}
            layout="vertical"
            onFinish={(values) => handleSubmit(values, "save")}
            initialValues={{ purchaseDate: dayjs(), dueDate: dayjs().add(10, "day") }}
          >
            <Row gutter={16} className="purchase-header-row">
              {/* Billed By */}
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

              {/* Supplier Details */}
              <Col span={12}>
                <Card title="Supplier Details" size="small" style={{ background: "#fff", borderRadius: 8 }}>
                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item label="Supplier" required style={{ marginBottom: 0 }} >
                        <Input.Group compact style={{ display: "flex", width: "100%", alignItems: "center" }}>
                          <Form.Item name="contactId" noStyle rules={[{ required: true, message: "Please select a supplier" }]}>
                            <SupplierSelect
                              value={form.getFieldValue("contactId")}
                              onChange={(val) => form.setFieldsValue({ contactId: val })}
                              refreshKey={contactRefreshKey}
                              style={{ width: "100%", minWidth: 0 }}
                            />
                          </Form.Item>
                          <Antdbutton type="primary" icon={<PlusCircleOutlined />} className="custom-btn" onClick={() => setIsContactModalOpen(true)} style={{ height: 32 }}/>
                        </Input.Group>
                      </Form.Item>
                    </Col>

                    <Col span={12}>
                      <Form.Item
                        label={
                          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            Purchase Number
                            {currentMode !== "edit" && (
                              <Tooltip
                                title="Click here to enable or disable auto-generation of Purchase number."
                                placement="top"
                              >
                                <Antdbutton
                                  type="text"
                                  size="small"
                                  icon={<SettingOutlined style={{ fontSize: 14, color: "#1677ff" }} />}
                                  onClick={() => setNumberConfigVisible(true)}
                                  style={{
                                    padding: "0 4px",
                                    height: "auto",
                                    lineHeight: 1,
                                    display: "inline-flex",
                                    alignItems: "center",
                                  }}
                                />
                              </Tooltip>
                            )}
                          </span>
                        }
                        name="purchaseNumber"
                        style={{ marginBottom: 0 }}
                      >
                        <Input
                          disabled={currentMode === "edit" || purchaseNumberLoading}
                          placeholder={purchaseNumberLoading ? "Generating..." : "Purchase Number"}
                          suffix={purchaseNumberLoading ? <LoadingOutlined spin /> : null}  style={{ height: 32 }} 
                        />
                      </Form.Item>
                    </Col>

                    <Col span={8}>
                      <Form.Item label="Invoice No" name="invoiceNumber" >
                        <Input placeholder="Invoice no" />
                      </Form.Item>
                    </Col>

                    <Col span={8}>
                      <Form.Item label="Purchase Date" name="purchaseDate" rules={[{ required: true, message: "Select purchase date" }]}>
                        <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />
                      </Form.Item>
                    </Col>

                    <Col span={8}>
                      <Form.Item label="Due Date" name="dueDate">
                        <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />
                      </Form.Item>
                    </Col>
                  </Row>
                </Card>
              </Col>
            </Row>

            {/* Items Table */}
            <Form form={rowForm} component={false}>
              <div
                ref={tableRef}
                onBlur={(e) => {
                  // Auto-save when focus leaves the table entirely
                  if (
                    editingKey &&
                    tableRef.current &&
                    !tableRef.current.contains(e.relatedTarget)
                  ) {
                    save(editingKey);
                  }
                }}
              >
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
                  onRow={(record) => ({
                    onClick: (e) => {
                      // Don't trigger if clicking inside interactive elements
                      if (e.target.closest('button, input, .ant-select, .ant-picker, textarea')) return;
                      if (!isEditing(record)) {
                        if (editingKey) save(editingKey);
                        edit(record);
                      }
                    },
                    style: { cursor: isEditing(record) ? "default" : "pointer" },
                  })}
                />
              </div>
            </Form>

            <Divider />

            {/* Payment Summary */}
            <Row justify="end">
              <Col xs={24} md={10}>
                <Card title="Payment Summary">
                  <Row justify="end" style={{ marginBottom: 10, gap: 16 }}>
                    <Col>
                      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input type="checkbox" checked={applyGST} onChange={(e) => setApplyGST(e.target.checked)} />
                        Apply GST
                      </label>
                    </Col>
                    <Col>
                      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input type="checkbox" checked={roundOff} onChange={(e) => setRoundOff(e.target.checked)} />
                        Round Off
                      </label>
                    </Col>
                  </Row>

                  <Descriptions column={1} bordered size="small">
                    <Descriptions.Item label="Sub Total">₹{totals.subtotal.toFixed(2)}</Descriptions.Item>

                    {applyDiscount && (
                      <Descriptions.Item label="Discount">
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          <Input.Group compact style={{ display: "flex" }}>
                            <Input
                              type="number"
                              min={0}
                              value={discount}
                              onChange={(e) => {
                                const v = e.target.value;
                                if (/^\d*\.?\d{0,2}$/.test(v)) setDiscount(v);
                              }}
                              onBlur={() => setDiscount(parseFloat(discount) || 0)}
                              style={{ width: 80 }}
                              placeholder="0"
                            />
                            <Select value={discountType} onChange={(val) => setDiscountType(val)} style={{ width: 60 }}>
                              <Option value="amount">₹</Option>
                              <Option value="percentage">%</Option>
                            </Select>
                          </Input.Group>
                          {totals.discount > 0 && (
                            <span style={{ color: "#52c41a", fontSize: 12 }}>
                              - ₹{totals.discount.toFixed(2)} applied
                            </span>
                          )}
                        </div>
                      </Descriptions.Item>
                    )}

                    {applyGST && (() => {
                      const cgstTotal = tableData.reduce((acc, item) => {
                        const base = parseFloat(item.total || 0) ||
                          (parseFloat(item.quantity || 0) * parseFloat(item.purchasePrice || 0));
                        return acc + (base * parseFloat(item.cgst || 0)) / 100;
                      }, 0);
                      const sgstTotal = tableData.reduce((acc, item) => {
                        const base = parseFloat(item.total || 0) ||
                          (parseFloat(item.quantity || 0) * parseFloat(item.purchasePrice || 0));
                        return acc + (base * parseFloat(item.sgst || 0)) / 100;
                      }, 0);
                      return (
                        <>
                          <Descriptions.Item label="CGST | SGST">
                            ₹{cgstTotal.toFixed(2)}  |  ₹{sgstTotal.toFixed(2)}
                          </Descriptions.Item>
                          <Descriptions.Item label="Total Tax">₹{totals.totalTax.toFixed(2)}</Descriptions.Item>
                        </>
                      );
                    })()}

                    {roundOff && (
                      <Descriptions.Item label="Round Off">
                        <span style={{ color: totals.roundOffAmount >= 0 ? "#52c41a" : "#ff4d4f" }}>
                          {totals.roundOffAmount >= 0 ? "+" : ""}₹{totals.roundOffAmount.toFixed(2)}
                        </span>
                      </Descriptions.Item>
                    )}

                    <Descriptions.Item label="Total Qty">{totals.totalQty}</Descriptions.Item>
                    <Descriptions.Item label="Grand Total">
                      <Text strong>₹{totals.grandTotal.toFixed(2)}</Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
            </Row>

            {/* Action Buttons */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: 20 }}>
              <div style={{ display: "flex", gap: "12px" }}>
                <Antdbutton
                  type="primary"
                  onClick={() => form.validateFields().then(values => handleSubmit(values, "save"))}
                  loading={saveLoading}
                  disabled={tableData.length === 0}
                  className="custom-btn"
                  icon={<CloudDownloadOutlined />}
                >
                  {currentMode === "edit" ? "Update Purchase" : "Save Purchase"}
                </Antdbutton>

                <Antdbutton
                  onClick={() => form.validateFields().then(values => handleSaveAndPrint(values))}
                  loading={printBtnLoading}
                  disabled={tableData.length === 0}
                  className="custom-btn"
                  icon={<PrinterOutlined />}
                  type="primary"
                >
                  {currentMode === "edit" ? "Update & Print" : "Save & Print"}
                </Antdbutton>
              </div>
            </div>
          </Form>
        </Spin>

      
       

        <AddEditContactModal
          visible={isContactModalOpen}
          onCancel={() => setIsContactModalOpen(false)}
          industryId={industryId}
          lockContactType="Supplier"
          onSuccess={(savedContact) => {
            setContactRefreshKey(prev => prev + 1);
            if (savedContact?.contactId) form.setFieldsValue({ contactId: savedContact.contactId });
            setIsContactModalOpen(false);
          }}
        />

        <BulkUploadModal
          open={bulkUploadOpen}
          setOpen={setBulkUploadOpen}
          title="Bulk Purchase Upload"
          sampleFile="/purchase.xlsx"
          onValidate={handlePurchaseBulkValidate}
          onUpload={handlePurchaseBulkUpload}
          entity="purchase"
        />

        {/* ── Purchase Number Config Modal ── */}
        <PurchaseNumberConfigModal
          visible={numberConfigVisible}
          onCancel={() => setNumberConfigVisible(false)}
          industryId={industryId}
          currentPrefix={purchasePrefix}
          currentNumber={purchaseNextNumber}
          onSave={({ prefix, nextNumber, isManual, manualNumber }) => {
            setPurchasePrefix(prefix);
            setPurchaseNextNumber(nextNumber);
            setPurchaseNumberMode(isManual ? "manual" : "auto");
            if (isManual) {
              form.setFieldsValue({ purchaseNumber: manualNumber });
            } else {
              form.setFieldsValue({ purchaseNumber: `${prefix}${nextNumber}` });
            }
            setNumberConfigVisible(false);
          }}
        />
      </Card>
    </div>
  );
};

export default PurchaseOrder;