import React, { useEffect, useState, useRef } from "react";
import {
  Modal,
  Form,
  Input,
  Button as AntdButton,
  Space,
  Row,
  Col,
  Select,
  Tag,
  DatePicker,
  Checkbox,
  Dropdown,
  Spin,
  Tooltip,
  Button,
} from "antd";
import {
  EditOutlined,
  EyeOutlined,
  UploadOutlined,
  MoreOutlined,
  EllipsisOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import BrandSelect from "../../utils/BrandSelect";
import CategorySelect from "../../utils/CategorySelect";
import UnitSelect from "../../utils/UnitSelect";
import BulkUploadModal from "../../utils/BulkUploadModal";
import ProductTypeSelect from "../../utils/ProductTypeSelect";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const { Option } = Select;
const { TextArea } = Input;

const DYNAMIC_FIELDS_VISIBLE_LIMIT = 15;

// ── Static column definitions ──────────────────────────────────────────────
const STATIC_COLUMNS = [
  { key: "sno", label: "S.No", alwaysVisible: true },
  { key: "productName", label: "Item Name", alwaysVisible: false },
  { key: "productCode", label: "Item Code", alwaysVisible: false },
  { key: "brandName", label: "Brand Name", alwaysVisible: false },
  { key: "description", label: "Description", alwaysVisible: false },
  { key: "hsnCode", label: "HSN/SAC Code", alwaysVisible: false },
  { key: "price", label: "Selling Price", alwaysVisible: false },
  { key: "gst", label: "GST/Tax (%)", alwaysVisible: false },
  { key: "stockQuantity", label: "Stock Quantity", alwaysVisible: false },
  { key: "unitName", label: "Unit", alwaysVisible: false },
  { key: "actions", label: "Actions", alwaysVisible: true },
];

// ── Passed into useColumnOrder ─────────────────────────────────────────────
const PRODUCT_FIELD_NAME_TO_COLUMN_KEY = {
  ProductName: "productName",
  ProductCode: "productCode",
  BrandId: "brandName",
  Descriptions: "description",
  HsnCode: "hsnCode",
  Price: "price",
  Gst: "gst",
  StockQuantity: "stockQuantity",
  Unit: "unitName",
};
const PRODUCT_STATIC_MIDDLE_KEYS = [
  "productName",
  "productCode",
  "brandName",
  "description",
  "hsnCode",
  "price",
  "gst",
  "stockQuantity",
  "unitName",
];

const ProductPage = () => {
  // ── all products fetched once, stored in cache ─────────────────
  const [allProductsCache, setAllProductsCache] = useState([]);
  // ── filtered/paginated slice shown in table ────────────────────
  const [filteredProducts, setFilteredProducts] = useState([]);

  const [industries, setIndustries] = useState([]);
  const [formFields, setFormFields] = useState({
    basicFields: [],
    dynamicFields: [],
  });
  const [dataTypes, setDataTypes] = useState([]);
  const [loading, setLoading] = useState(false);

  // ── Add / Edit modal state ─────────────────────────────────────
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editModalLoading, setEditModalLoading] = useState(false);
  const [showViewAdditional, setShowViewAdditional] = useState(false);

  const pendingUnitId = useRef(null);

  // ── View modal state ───────────────────────────────────────────
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewProduct, setViewProduct] = useState(null);

  const [searchText, setSearchText] = useState("");
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);
  const [form] = Form.useForm();
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const selectedProductType = Form.useWatch("ProductTypeId", form);
  const isGoods = String(selectedProductType) === "1";
  const [btnLoading, setBtnLoading] = useState(false);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [productNameError, setProductNameError] = useState("");
  const [serviceUnitId, setServiceUnitId] = useState(null);
  const [columnOrderLoading, setColumnOrderLoading] = useState(true);
  const [columnOrderReady, setColumnOrderReady] = useState(false);

  // ── Goods / Service filter ─────────────────────────────────────
  const [productTypeFilter, setProductTypeFilter] = useState("all");

  // ── active column filters ──────────────────────────────────────
  const [columnFilters, setColumnFilters] = useState({});

  // Ref for search input focus
  const searchInputRef = useRef(null);

  // ── Column Visibility ──────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}),
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  // ── When isGoods becomes true and there is a pending UnitId ────
  useEffect(() => {
    if (isGoods && pendingUnitId.current !== null && editModalLoading) {
      const timer = setTimeout(() => {
        form.setFieldsValue({ UnitId: pendingUnitId.current });
        pendingUnitId.current = null;
        setEditModalLoading(false);
      }, 600);
      return () => clearTimeout(timer);
    } else if (isGoods && pendingUnitId.current === null && editModalLoading) {
      // Goods but no unit to wait for — stop loading immediately
      setEditModalLoading(false);
    }
  }, [isGoods, editModalLoading]);

  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "product",
      onSuccess: async () => {
        setVisibleColumns(
          STATIC_COLUMNS.reduce(
            (acc, col) => ({ ...acc, [col.key]: true }),
            {},
          ),
        );
        setDynamicVisibleColumns(
          (formFields.dynamicFields || []).reduce(
            (acc, f) => ({ ...acc, [f.fieldCode]: true }),
            {},
          ),
        );
        await fetchColumnOrder();
        showSuccessToast("Layout reset to default");
      },
      onError: () => showErrorToast("Failed to reset layout"),
    });
  };

  // ────────────────────────────────────────────────────────────────
  //  applyColumnFilters — filters by column-level search values
  // ────────────────────────────────────────────────────────────────
  const applyColumnFilters = (data, filters) => {
    let result = [...data];
    if (filters.productName) {
      result = result.filter((r) =>
        r.productName
          ?.toLowerCase()
          .includes(filters.productName.toLowerCase()),
      );
    }
    if (filters.productCode) {
      result = result.filter((r) =>
        r.productCode
          ?.toLowerCase()
          .includes(filters.productCode.toLowerCase()),
      );
    }
    if (filters.brandName) {
      result = result.filter((r) =>
        r.brandName?.toLowerCase().includes(filters.brandName.toLowerCase()),
      );
    }
    if (filters.description) {
      result = result.filter((r) =>
        r.description
          ?.toLowerCase()
          .includes(filters.description.toLowerCase()),
      );
    }
    return result;
  };

  // ────────────────────────────────────────────────────────────────
  //  applyAllFilters — composes column filters + type filter + search
  // ────────────────────────────────────────────────────────────────
  const applyAllFilters = (data, colFilters, typeFilter, search) => {
    let result = applyColumnFilters(data, colFilters);

    if (typeFilter === "1") {
      result = result.filter((p) => String(p.productTypeId) === "1");
    } else if (typeFilter === "2") {
      result = result.filter((p) => String(p.productTypeId) === "2");
    }

    if (search) {
      result = result.filter(
        (p) =>
          p.productName?.toLowerCase().includes(search.toLowerCase()) ||
          p.productCode?.toLowerCase().includes(search.toLowerCase()) ||
          p.description?.toLowerCase().includes(search.toLowerCase()),
      );
    }

    return result;
  };

  // ── page-slice helper ──────────────────────────────────────────
  const getPageSlice = (data, page, pageSize) =>
    data.slice((page - 1) * pageSize, page * pageSize);

  const handlePageChange = (page, pageSize) => {
    setPagination((prev) => ({ ...prev, current: page, pageSize }));
  };

  // ────────────────────────────────────────────────────────────────
  //  getColumnSearchProps — text search across ALL pages
  // ────────────────────────────────────────────────────────────────
  const getColumnSearchProps = (dataIndex) => ({
    filterDropdown: ({
      setSelectedKeys,
      selectedKeys,
      confirm,
      clearFilters,
      close,
    }) => (
      <div
        style={{ padding: 8, minWidth: 200 }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Input
          ref={searchInputRef}
          placeholder={`Search ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) =>
            setSelectedKeys(e.target.value ? [e.target.value] : [])
          }
          onPressEnter={() => {
            confirm();
            const newFilters = {
              ...columnFilters,
              [dataIndex]: selectedKeys[0] || undefined,
            };
            if (!selectedKeys[0]) delete newFilters[dataIndex];
            setColumnFilters(newFilters);
            const filtered = applyAllFilters(
              allProductsCache,
              newFilters,
              productTypeFilter,
              searchText,
            );
            setFilteredProducts(filtered);
            setPagination((prev) => ({
              ...prev,
              current: 1,
              total: filtered.length,
            }));
          }}
          style={{ marginBottom: 8, display: "block" }}
        />
        <Space>
          <AntdButton
            type="primary"
            icon={<SearchOutlined />}
            size="small"
            onClick={() => {
              confirm();
              const newFilters = {
                ...columnFilters,
                [dataIndex]: selectedKeys[0] || undefined,
              };
              if (!selectedKeys[0]) delete newFilters[dataIndex];
              setColumnFilters(newFilters);
              const filtered = applyAllFilters(
                allProductsCache,
                newFilters,
                productTypeFilter,
                searchText,
              );
              setFilteredProducts(filtered);
              setPagination((prev) => ({
                ...prev,
                current: 1,
                total: filtered.length,
              }));
            }}
            style={{ width: 90 }}
          >
            Search
          </AntdButton>
          <AntdButton
            size="small"
            onClick={() => {
              clearFilters?.();
              confirm();
              const newFilters = { ...columnFilters };
              delete newFilters[dataIndex];
              setColumnFilters(newFilters);
              const filtered = applyAllFilters(
                allProductsCache,
                newFilters,
                productTypeFilter,
                searchText,
              );
              setFilteredProducts(filtered);
              setPagination((prev) => ({
                ...prev,
                current: 1,
                total: filtered.length,
              }));
            }}
            style={{ width: 90 }}
          >
            Reset
          </AntdButton>
          <AntdButton type="primary" size="small" onClick={close}>
            Close
          </AntdButton>
        </Space>
      </div>
    ),
    filterIcon: (filtered) => (
      <SearchOutlined style={{ color: filtered ? "#ffffff" : undefined }} />
    ),
    onFilterDropdownOpenChange: (visible) => {
      if (visible) setTimeout(() => searchInputRef.current?.select(), 100);
    },
  });

  /* ---------------- FETCH DATA TYPES ---------------- */
  const fetchDataTypes = async () => {
    try {
      const response = await instance.get("/DataType");
      setDataTypes(response.data);
    } catch (error) {
      // silent
    }
  };

  const fetchServiceUnit = async () => {
    try {
      const response = await instance.get("/Unit/getall");
      const serviceUnit = response.data.find(
        (u) => u.unitCode?.toLowerCase() === "service",
      );
      if (serviceUnit) setServiceUnitId(serviceUnit.unitId);
    } catch (error) {
      // silent
    }
  };

  const getDataTypeCode = (dataTypeId) => {
    const found = dataTypes.find((dt) => dt.dataTypeId === dataTypeId);
    return found ? found.dataTypeCode : null;
  };

  /* ---------------- FETCH FORM FIELDS ---------------- */
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(
        `/ProductFormField/GetByIndustryId/${industryId}`,
      );
      setFormFields(response.data);
    } catch (error) {
      // silent
    }
  };

  /* ---------------- FETCH PRODUCTS — all at once ─────────────── */
  const fetchProducts = async () => {
    try {
      setLoading(true);

      let allProducts = [];
      let pageNumber = 1;
      let totalPages = 1;

      do {
        const response = await instance.get(
          `/ProductDynamic/industry/${industryId}?pageNumber=${pageNumber}&pageSize=10`,
        );

        const result = response.data;
        totalPages = result.totalPages || 1;

        const products = (result.data || []).map((prod) => {
          const p = prod.product;
          return {
            productId: p?.productId,
            industryId: p?.industryId,
            productName: p?.productName,
            productCode: p?.productCode,
            hsnCode: p?.hsnCode,
            price: p?.price,
            gst: p?.gst,
            description: p?.descriptions,
            stockQuantity: p?.stockQuantity,
            unit: p?.unit,
            productTypeId: p?.productTypeId,
            brandId: p?.brandId,
            brandName: p?.brandName,
            categoryId: p?.categoryId,
            categoryName: p?.categoryName || p?.catogoryName || "",
            unitName: p?.unitName || "",
            fields: prod.fields || [],
            isActive: true,
          };
        });

        allProducts = [...allProducts, ...products];
        pageNumber++;
      } while (pageNumber <= totalPages);

      setAllProductsCache(allProducts);

      const filtered = applyAllFilters(
        allProducts,
        columnFilters,
        productTypeFilter,
        searchText,
      );
      setFilteredProducts(filtered);
      setPagination((prev) => ({
        ...prev,
        current: 1,
        total: filtered.length,
      }));
    } catch (error) {
      console.error("fetchProducts error", error);
      setAllProductsCache([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- RENDER DYNAMIC FIELD ---------------- */
  const renderDynamicField = (field) => {
    const code = getDataTypeCode(field.dataTypeId);
    const displayLabel = field.fieldName || field.fieldCode;

    switch (code) {
      case "DATE":
        return (
          <DatePicker
            format="YYYY-MM-DD"
            style={{ width: "100%" }}
            className="rounded-lg"
            placeholder={`Select ${displayLabel}`}
          />
        );
      case "DROPDOWN":
        return (
          <Select placeholder={`Select ${displayLabel}`} className="rounded-lg">
            {field.options?.map((opt) => (
              <Option key={opt.productFieldOptionId} value={opt.optionValue}>
                {opt.optionLabel}
              </Option>
            ))}
          </Select>
        );
      case "NUMBER":
      case "PINCODE":
      case "PRICE":
        return (
          <Input
            type="number"
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "TEXTAREA":
        return (
          <TextArea
            rows={3}
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "EMAIL":
        return (
          <Input
            type="email"
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "PHONE":
        return (
          <Input
            type="tel"
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "URL":
        return (
          <Input
            type="url"
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      default:
        return (
          <Input placeholder={`Enter ${displayLabel}`} className="rounded-lg" />
        );
    }
  };

  /* ---------------- FETCH INDUSTRIES ---------------- */
  const fetchIndustries = async () => {
    try {
      const response = await instance.get("/Industry");
      setIndustries(response.data);
    } catch (error) {
      // silent
    }
  };

  /* ---------------- INITIAL LOAD ---------------- */
  useEffect(() => {
    const init = async () => {
      await fetchDataTypes();
      await fetchFormFields();
      await fetchColumnOrder();
      setColumnOrderReady(true);
      fetchIndustries();
      fetchProducts();
      fetchServiceUnit();
    };
    init();
  }, []);

  /* ---------------- HELPERS ---------------- */
  const formatFieldValue = (fieldCode, value) => {
    if (!value) return "-";
    const field = formFields.dynamicFields.find(
      (f) => f.fieldCode === fieldCode,
    );
    const code = getDataTypeCode(field?.dataTypeId);
    if (code === "DATE") return dayjs(value).format("YYYY-MM-DD");
    if (code === "DROPDOWN" && field?.options) {
      const option = field.options.find((opt) => opt.optionValue === value);
      return option ? option.optionLabel : value;
    }
    return value;
  };

  /* ── Dynamic Fields Show More Logic ── */
  const BASIC_FIELD_COUNT = 7;
  const allDynamicFields = formFields.dynamicFields || [];
  const dynamicVisibleInCollapsed = Math.max(
    0,
    DYNAMIC_FIELDS_VISIBLE_LIMIT - BASIC_FIELD_COUNT,
  );
  const dynamicFieldsDefault = allDynamicFields.slice(
    0,
    dynamicVisibleInCollapsed,
  );
  const dynamicFieldsExtra = allDynamicFields.slice(dynamicVisibleInCollapsed);
  const hasMoreFields = allDynamicFields.length > dynamicVisibleInCollapsed;
  const hiddenFieldsCount = dynamicFieldsExtra.length;

  /* ---------------- ACTIONS ---------------- */
  const handleAdd = () => {
    form.resetFields();
    pendingUnitId.current = null;
    setEditingProduct(null);
    setShowMoreFields(false);
    setShowAllDynamicFields(false);
    setIsModalOpen(true);
  };

  const handleEdit = async (record) => {
    pendingUnitId.current = null;
    setEditingProduct(null);
    setShowMoreFields(false);
    setShowAllDynamicFields(false);
    form.resetFields();
    setEditModalLoading(true);
    setIsModalOpen(true);

    try {
      const response = await instance.get(
        `/ProductDynamic/${record.productId}`,
      );
      const { product, fields } = response.data;

      setEditingProduct(product);

      const isGoodsType = String(product.productTypeId) === "1";

      const formValues = {
        ProductName: product.productName,
        ProductCode: product.productCode,
        hsnCode: product.hsnCode,
        Price: product.price,
        Descriptions: product.descriptions,
        StockQuantity: product.stockQuantity,
        gst: product.gst,
        BrandId: product.brandId ?? undefined,
        CategoryId: product.categoryId ?? undefined,
        ProductTypeId: product.productTypeId ?? undefined,
        ...(!isGoodsType && { UnitId: product.unitId }),
      };

      if (isGoodsType && product.unitId) {
        pendingUnitId.current = product.unitId;
      }

      if (fields && fields.length > 0) {
        fields.forEach((fieldItem) => {
          const fieldDef = formFields.dynamicFields.find(
            (f) => f.productFieldId === fieldItem.productFieldId,
          );
          if (fieldDef) {
            const code = getDataTypeCode(fieldDef.dataTypeId);
            formValues[fieldDef.fieldCode] =
              code === "DATE" && fieldItem.fieldValue
                ? dayjs(fieldItem.fieldValue)
                : fieldItem.fieldValue;
          }
        });
      }

      form.setFieldsValue(formValues);

      if (isGoodsType && product.unitId) {
        pendingUnitId.current = product.unitId;
        // loading will stop in useEffect when UnitId is set
      } else {
        setTimeout(() => setEditModalLoading(false), 600);
      }
    } catch (error) {
      showErrorToast("Failed to load Item details");
      setIsModalOpen(false);
      pendingUnitId.current = null;
      setEditModalLoading(false);
    }
  };

  const handleView = (record) => {
    setViewProduct(record);
    setIsViewModalOpen(true);
  };

  const handleDelete = async (record) => {
    try {
      await instance.delete(`/ProductDynamic/${record.productId}`);
      showSuccessToast("Item deleted successfully");
      fetchProducts();
    } catch (error) {
      showErrorToast(error.message || "Failed to delete Item");
    }
  };
  /* ================= VALIDATE (uses upload-excel endpoint) ================= */
  // const handleProductValidate = async (file) => {
  //   const formData = new FormData();
  //   formData.append("file", file);
  //   try {
  //     const res = await instance.post(
  //       `/ProductBulk/upload-excel?industryId=${industryId}`,
  //       formData,
  //       { headers: { "Content-Type": "multipart/form-data" } }
  //     );
  //     // 200 — no errors, upload already succeeded
  //     showSuccessToast("Items uploaded successfully");
  //     await fetchDataTypes();
  //     await fetchFormFields();
  //     await fetchColumnOrder();
  //     await fetchProducts();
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
  const handleProductBulkUpload = async (file, skipErrors = false) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await instance.post(
        `/ProductBulk/upload-excel?industryId=${industryId}&skipErrors=${skipErrors}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      if (res?.data?.success === false) {
        throw new Error(
          res?.data?.error || res?.data?.message || "Upload failed",
        );
      }
      // showSuccessToast("Items uploaded successfully");
      await fetchDataTypes();
      await fetchFormFields();
      await fetchColumnOrder();
      await fetchProducts();
    } catch (err) {
      return Promise.reject(err); // ✅ preserve validation errors
    }
  };

  const onFinish = async (values) => {
    try {
      setBtnLoading(true);
      const payload = {
        industryId,
        productTypeId: values.ProductTypeId
          ? parseInt(values.ProductTypeId)
          : null,
        brandId: values.BrandId ? parseInt(values.BrandId) : null,
        categoryId: values.CategoryId ? parseInt(values.CategoryId) : null,
        productCode: values.ProductCode || "",
        hsnCode: values.hsnCode || null,
        productName: values.ProductName || "",
        descriptions: values.Descriptions || "",
        price: values.Price ? parseFloat(values.Price) : 0,
        stockQuantity: values.StockQuantity
          ? parseInt(values.StockQuantity)
          : 0,
        unitId: isGoods
          ? values.UnitId
            ? Number(values.UnitId)
            : null
          : serviceUnitId,
        gst: values.gst ? parseFloat(values.gst) : 0,
        fields: [],
      };

      if (formFields.dynamicFields?.length > 0) {
        payload.fields = formFields.dynamicFields
          .filter((field) => {
            const value = values[field.fieldCode];
            return value !== null && value !== undefined && value !== "";
          })
          .map((field) => {
            let value = values[field.fieldCode];
            const code = getDataTypeCode(field.dataTypeId);
            if (code === "DATE" && value)
              value = dayjs(value).format("YYYY-MM-DD");
            return {
              productFieldId: field.productFieldId,
              fieldValue: String(value),
            };
          });
      }

      if (editingProduct) {
        payload.modifiedBy = 1;
        await instance.put(
          `/ProductDynamic/${editingProduct.productId}`,
          payload,
        );
        showSuccessToast("Item Updated Successfully");
      } else {
        payload.createdBy = 1;
        await instance.post("/ProductDynamic", payload);
        showSuccessToast("Item Added Successfully");
      }

      setIsModalOpen(false);
      setProductNameError("");
      setEditingProduct(null);
      setShowMoreFields(false);
      setShowAllDynamicFields(false);
      pendingUnitId.current = null;
      form.resetFields();
      fetchProducts();
    } catch (error) {
      const errData = error.response?.data;
      let errMessage = "";
      if (errData?.error) {
        errMessage = errData.error;
      }
      if (errMessage.toLowerCase().includes("product name already exists")) {
        setProductNameError("Product name already exists");
      }
      form.setFields([
        {
          name: "ProductName",
          errors: ["Product name already exists"],
        },
      ]);

      showErrorToast(errMessage || "Something went wrong");
      setBtnLoading(false);
    } finally {
      setBtnLoading(false);
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     BUILD ALL COLUMNS MAP
  ───────────────────────────────────────────────────────────────────────── */
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      fixed: "left",
      render: (_, __, index) =>
        pagination.total -
        ((pagination.current - 1) * pagination.pageSize + index),
      width: 70,
    },

    productName: {
      key: "productName",
      title: "Item Name",
      dataIndex: "productName",
      ...getColumnSearchProps("productName"),
      render: (text) => <span className="font-medium">{text || "-"}</span>,
    },

    productCode: {
      key: "productCode",
      title: "Item Code",
      dataIndex: "productCode",
      // ...getColumnSearchProps("productCode"),
      render: (text) => <span className="font-medium">{text || "-"}</span>,
    },

    brandName: {
      key: "brandName",
      title: "Brand Name",
      dataIndex: "brandName",
      ...getColumnSearchProps("brandName"),
      render: (text) => <span className="font-medium">{text || "-"}</span>,
    },

    description: {
      key: "description",
      title: "Description",
      dataIndex: "description",
      // ...getColumnSearchProps("description"),
      render: (text) => (
        <span className="text-gray-600">
          {text
            ? text.length > 50
              ? `${text.substring(0, 50)}...`
              : text
            : "-"}
        </span>
      ),
    },

    hsnCode: {
      key: "hsnCode",
      title: "HSN/SAC Code",
      dataIndex: "hsnCode",
      // ...getColumnSearchProps("hsnCode"),
      render: (text) => <span>{text || "-"}</span>,
    },

    price: {
      key: "price",
      title: "Selling Price",
      dataIndex: "price",
      render: (text) => <span>{text != null ? `₹ ${text}` : "-"}</span>,
    },

    gst: {
      key: "gst",
      title: "GST/Tax (%)",
      dataIndex: "gst",
      render: (text) => <span>{text != null ? `${text}%` : "-"}</span>,
    },

    stockQuantity: {
      key: "stockQuantity",
      title: "Stock Quantity",
      dataIndex: "stockQuantity",
      render: (text) => <span>{text ?? "-"}</span>,
    },

    unitName: {
      key: "unitName",
      title: "Unit",
      dataIndex: "unitName",
      render: (text) => <span>{text || "-"}</span>,
    },

    actions: {
      key: "actions",
      title: (
        <span>
          <EllipsisOutlined style={{ marginRight: 6 }} />
        </span>
      ),
      width: 50,
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key: "view",
            icon: <EyeOutlined />,
            label: "View",
            onClick: () => handleView(record),
          },
          {
            key: "edit",
            icon: <EditOutlined />,
            label: "Edit",
            onClick: () => handleEdit(record),
          },
        ];

        return (
          <Dropdown
            menu={{ items }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <AntdButton type="text" icon={<MoreOutlined />} title="Actions" />
          </Dropdown>
        );
      },
    },
  };

  // ── Dynamic field columns map (keyed by fieldCode) ───────────────────────
  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce(
    (acc, field) => {
      acc[field.fieldCode] = {
        key: field.fieldCode,
        title: field.fieldName || field.fieldCode,
        render: (_, record) => {
          if (!record.fields) return <span>-</span>;
          if (Array.isArray(record.fields)) {
            const fieldData = record.fields.find(
              (f) => f.productFieldId === field.productFieldId,
            );
            return <span>{fieldData?.fieldValue || "-"}</span>;
          }
          return (
            <span>
              {formatFieldValue(
                field.fieldCode,
                record.fields[field.fieldCode],
              ) || "-"}
            </span>
          );
        },
      };
      return acc;
    },
    {},
  );

  /* ── useColumnOrder hook ─────────────────────────────────────────────────── */
  const {
    columnOrder,
    fetchColumnOrder,
    moveColumn,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
    updateVisibility,
  } = useColumnOrder({
    industryId,
    moduleName: "product",
    fieldNameToColumnKey: PRODUCT_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: PRODUCT_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/Productfieldlayout/visibility",
    moveEndpoint: "/Productfieldlayout/move",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns = buildOrderedColumns();

  // ── current page slice ───────────────────────────────────────────
  const currentPageProducts = getPageSlice(
    filteredProducts,
    pagination.current,
    pagination.pageSize,
  );

  /* ── View modal helpers ── */
  const ViewRow = ({ label, value }) => (
    <div style={{ marginBottom: 14 }}>
      <span style={{ fontWeight: 600 }}>{label} :</span>{" "}
      <span>{value || "-"}</span>
    </div>
  );

  /* ---------------- JSX ---------------- */
  return (
    <>
      <Main
        title="Items"
        addButtonTitle="Item"
        columns={columns}
        dataSource={currentPageProducts}
        loading={loading || !columnOrderReady}
        rowKey="productId"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: filteredProducts.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) =>
            setPagination((prev) => ({ ...prev, current: 1, pageSize: size })),
          showTotal: (total, range) =>
            `${range[0]}–${range[1]} of ${total} items`,
        }}
        onAddClick={handleAdd}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => {
          setSearchText(value);
          const filtered = applyAllFilters(
            allProductsCache,
            columnFilters,
            productTypeFilter,
            value,
          );
          setFilteredProducts(filtered);
          setPagination((prev) => ({
            ...prev,
            current: 1,
            total: filtered.length,
          }));
        }}
        extraActions={
          <>
            {/* ── Goods / Service Filter ── */}
            <Select
              value={productTypeFilter}
              onChange={(val) => {
                setProductTypeFilter(val);
                const filtered = applyAllFilters(
                  allProductsCache,
                  columnFilters,
                  val,
                  searchText,
                );
                setFilteredProducts(filtered);
                setPagination((prev) => ({
                  ...prev,
                  current: 1,
                  total: filtered.length,
                }));
              }}
              style={{ width: 140 }}
              options={[
                { label: "All Items", value: "all" },
                { label: "Goods", value: "1" },
                { label: "Service", value: "2" },
              ]}
            />

            <Tooltip title="Bulk Upload">
              <Button
                icon={<UploadOutlined />}
                style={{
                  color: "#1e17ac",
                  background: "transparent",
                }}
                onClick={() => setBulkUploadOpen(true)}
              />
            </Tooltip>

            <ColumnSettingsPopover
              draggableItems={draggableItems}
              staticColumns={STATIC_COLUMNS}
              visibleColumns={visibleColumns}
              dynamicVisibleColumns={dynamicVisibleColumns}
              onVisibilityApiCall={updateVisibility}
              onVisibilityChange={(key, checked, isDynamic) => {
                if (isDynamic)
                  setDynamicVisibleColumns((prev) => ({
                    ...prev,
                    [key]: checked,
                  }));
                else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
              }}
              dragItem={dragItem}
              dragOver={dragOver}
              onMoveColumn={moveColumn}
              onResetLayout={handleResetLayout}
            />
            <RefreshButton
              onRefresh={() =>
                fetchProducts(1, pagination.pageSize, searchText)
              }
            />
          </>
        }
      />

      {/* ════════════════════════════════════════════════════════════════
          ADD / EDIT MODAL
      ════════════════════════════════════════════════════════════════ */}
      <Modal
        title={editingProduct ? "Edit Item" : "Add Item"}
        open={isModalOpen}
        onCancel={() => {
          if (editModalLoading) return;
          setIsModalOpen(false);
          setEditingProduct(null);
          setShowMoreFields(false);
          setShowAllDynamicFields(false);
          setEditModalLoading(false);
          pendingUnitId.current = null;
          form.resetFields();
        }}
        maskClosable={false}
        keyboard={false}
        footer={null}
        width={800}
        styles={{
          body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" },
        }}
        closable={!editModalLoading}
      >
        <Spin spinning={editModalLoading} size="medium">
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <Form.Item
                  name="ProductName"
                  label="Item Name"
                  rules={[
                    { required: true, message: "Please enter item name" },
                    max30Chars,
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();

                        const trimmed = value.trim();

                        const letterCount = (trimmed.match(/[a-zA-Z]/g) || [])
                          .length;
                        const digitCount = (trimmed.match(/\d/g) || []).length;

                        // Prevent only numbers
                        if (letterCount === 0 && digitCount > 0) {
                          return Promise.reject(
                            new Error(
                              "Item name must contain at least one letter",
                            ),
                          );
                        }

                        // Max 50 digits
                        if (digitCount > 50) {
                          return Promise.reject(
                            new Error(
                              "Item name cannot contain more than 50 digits",
                            ),
                          );
                        }

                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input placeholder="Enter item name" />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="hsnCode"
                  label="HSN/SAC Code"
                  rules={[
                    {
                      pattern: /^[A-Za-z0-9]{4,8}$/,
                      message: "HSN must be 4 to 8 alphanumeric characters",
                    },
                  ]}
                >
                  <Input placeholder="Enter HSN/SAC code" maxLength={8} />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="ProductTypeId"
                  label="Item Type"
                  rules={[
                    { required: true, message: "Please select item type" },
                  ]}
                >
                  <ProductTypeSelect />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="BrandId"
                  label="Brand"
                  rules={[{ required: true, message: "Please select brand" }]}
                >
                  <BrandSelect
                    industryId={industryId}
                    value={form.getFieldValue("BrandId")}
                    onChange={(val) => form.setFieldsValue({ BrandId: val })}
                    onBrandsChange={() => {
                      const current = form.getFieldValue("BrandId");
                      if (current) form.setFieldsValue({ BrandId: current });
                    }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="CategoryId"
                  label="Category"
                  rules={[
                    { required: true, message: "Please select category" },
                  ]}
                >
                  <CategorySelect
                    industryId={industryId}
                    value={form.getFieldValue("CategoryId")}
                    onChange={(val) => form.setFieldsValue({ CategoryId: val })}
                  />
                </Form.Item>
              </Col>

              {isGoods && (
                <Col xs={24} md={8}>
                  <Form.Item
                    name="UnitId"
                    label="Unit"
                    rules={[{ required: true, message: "Please select unit" }]}
                  >
                    <UnitSelect
                      industryId={industryId}
                      value={form.getFieldValue("UnitId")}
                      onChange={(val) => form.setFieldsValue({ UnitId: val })}
                    />
                  </Form.Item>
                </Col>
              )}

              <Col xs={24} md={8}>
                <Form.Item
                  name="Price"
                  label="Selling Price"
                  rules={[
                    { required: true, message: "Please enter selling price" },
                    {
                      pattern: /^\d+$/,
                      message: "Only digits are allowed",
                    },
                  ]}
                >
                  <Input
                    placeholder="Enter selling price"
                    onKeyPress={(e) => {
                      if (!/[0-9]/.test(e.key)) {
                        e.preventDefault();
                      }
                    }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="gst"
                  label="GST/ Tax (%)"
                  rules={[
                    {
                      pattern: /^(100|[1-9]?\d)%?$/,
                      message: "Enter valid GST percentage (0-100)",
                    },
                  ]}
                >
                  <Input
                    placeholder="Enter GST/Tax %"
                    onKeyPress={(e) => {
                      if (!/[0-9%]/.test(e.key)) {
                        e.preventDefault();
                      }
                    }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="StockQuantity"
                  label="Quantity"
                  // rules={[{ required: true, message: "Please enter stock quantity" }]}
                >
                  <Input
                    type="number"
                    placeholder="Enter quantity"
                    min={0}
                    onKeyPress={(e) => {
                      if (!/[0-9]/.test(e.key)) e.preventDefault();
                    }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item name="Descriptions" label="Description">
                  <TextArea rows={2} placeholder="Enter description" />
                </Form.Item>
              </Col>

              {dynamicFieldsDefault.map((field) => (
                <Col xs={24} md={8} key={field.productFieldId}>
                  <Form.Item
                    name={field.fieldCode}
                    label={field.fieldName || field.fieldCode}
                    rules={
                      field.isRequired
                        ? [
                            {
                              required: true,
                              message: `Please enter ${field.fieldName}`,
                            },
                          ]
                        : []
                    }
                  >
                    {renderDynamicField(field)}
                  </Form.Item>
                </Col>
              ))}

              {showAllDynamicFields &&
                dynamicFieldsExtra.map((field) => (
                  <Col xs={24} md={8} key={field.productFieldId}>
                    <Form.Item
                      name={field.fieldCode}
                      label={field.fieldName || field.fieldCode}
                      rules={
                        field.isRequired
                          ? [
                              {
                                required: true,
                                message: `Please enter ${field.fieldName}`,
                              },
                            ]
                          : []
                      }
                    >
                      {renderDynamicField(field)}
                    </Form.Item>
                  </Col>
                ))}
            </Row>

            {hasMoreFields && (
              <div
                style={{
                  paddingTop: 10,
                  borderTop: "1px dashed #e8e8e8",
                  marginTop: 4,
                  marginBottom: 8,
                }}
              >
                <Checkbox
                  checked={showAllDynamicFields}
                  onChange={(e) => setShowAllDynamicFields(e.target.checked)}
                >
                  <span style={{ fontSize: 13 }}>
                    {showAllDynamicFields
                      ? "Show Less"
                      : `Show ${hiddenFieldsCount} More Field${hiddenFieldsCount > 1 ? "s" : ""}`}
                  </span>
                </Checkbox>
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 20,
              }}
            >
              <AntdButton
                onClick={() => {
                  setIsModalOpen(false);
                  setShowMoreFields(false);
                  setShowAllDynamicFields(false);
                  setEditModalLoading(false);
                  pendingUnitId.current = null;
                  form.resetFields();
                }}
                type="default"
                disabled={editModalLoading}
                style={{ width: 80, height: 36 }}
              >
                Cancel
              </AntdButton>
              <AntdButton
                type="primary"
                htmlType="submit"
                className="custom-btn"
                loading={btnLoading}
                disabled={editModalLoading}
                style={{ width: 80, height: 36 }}
              >
                {editingProduct ? "Update" : "Submit"}
              </AntdButton>
            </div>
          </Form>
        </Spin>
      </Modal>

      {/* ════════════════════════════════════════════════════════════════
          VIEW MODAL (read-only, no form)
      ════════════════════════════════════════════════════════════════ */}
      <Modal
        title="Item Details"
        open={isViewModalOpen}
        onCancel={() => {
          setIsViewModalOpen(false);
          setViewProduct(null);
          setShowViewAdditional(false);
        }}
        footer={null}
        width={700}
        bodyStyle={{ maxHeight: "65vh", overflowY: "auto" }}
      >
        {viewProduct && (
          <div style={{ padding: "8px 4px" }}>
            {[
              { label: "Item Name", value: viewProduct.productName },
              { label: "Item Code", value: viewProduct.productCode },
              { label: "HSN/SAC Code", value: viewProduct.hsnCode },
              { label: "Brand", value: viewProduct.brandName },
              { label: "Category", value: viewProduct.categoryName },
              { label: "Unit", value: viewProduct.unitName },
              {
                label: "Selling Price",
                value:
                  viewProduct.price != null ? `₹ ${viewProduct.price}` : "-",
              },
              {
                label: "Stock Quantity",
                value:
                  viewProduct.stockQuantity != null
                    ? String(viewProduct.stockQuantity)
                    : "-",
              },

              { label: "Description", value: viewProduct.description },
            ].map((item, index) => (
              <ViewRow key={index} label={item.label} value={item.value} />
            ))}

            {/* Status */}
            <div style={{ marginBottom: 14 }}>
              <span style={{ fontWeight: 600 }}>Status :</span>{" "}
              <Tag color={viewProduct.isActive ? "green" : "red"}>
                {viewProduct.isActive ? "Active" : "Inactive"}
              </Tag>
            </div>

            {/* Dynamic Fields */}
            {viewProduct.fields?.length > 0 && (
              <>
                <Checkbox
                  checked={showViewAdditional}
                  onChange={(e) => setShowViewAdditional(e.target.checked)}
                >
                  Show More
                </Checkbox>

                {showViewAdditional && (
                  <div
                    className="small-scroll"
                    style={{ maxHeight: 180, overflowY: "auto", marginTop: 10 }}
                  >
                    {viewProduct.fields.map((fieldItem) => {
                      const fieldDef = formFields.dynamicFields.find(
                        (f) => f.productFieldId === fieldItem.productFieldId,
                      );
                      if (!fieldDef) return null;
                      return (
                        <div
                          key={fieldItem.productFieldId}
                          style={{ marginBottom: 14 }}
                        >
                          <span style={{ fontWeight: 600 }}>
                            {fieldDef.fieldName} :
                          </span>{" "}
                          <span>
                            {formatFieldValue(
                              fieldDef.fieldCode,
                              fieldItem.fieldValue,
                            ) || "-"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Modal>

      <BulkUploadModal
        open={bulkUploadOpen}
        setOpen={setBulkUploadOpen}
        title="Bulk Item Import"
        sampleFile="/Sample_Products.xlsx"
        entity="product"
        //  onValidate={handleProductValidate}
        onUpload={handleProductBulkUpload}
      />
    </>
  );
};

export default ProductPage;
