import { useEffect, useState } from "react";
import {
  Select,
  Button,
  Input,
  Spin,
  Modal,
  Form,
  Button as AntdButton,
  Row,
  Col,
  Tag,
  DatePicker,
  Checkbox,
} from "antd";
import { PlusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import instance from "../Axios";
import { showSuccessToast, showErrorToast } from "../utils/toastutils";
import BrandSelect from "../utils/BrandSelect";
import CategorySelect from "../utils/CategorySelect";
import UnitSelect from "../utils/UnitSelect";

import { max30Chars } from "./validationRules";

const { Option } = Select;
const { TextArea } = Input;

// ✅ Module-level cache — survives re-renders, shared across all instances
const stockCache = {};

// ✅ Track whether a fetch is already in-flight per industryId
const fetchingMap = {};

// ✅ Export cache-clear so InvoiceForm can bust stale stock after purchase
export const clearStockCache = (industryId) => {
  delete stockCache[industryId];
  delete fetchingMap[industryId];
};

let cachedDataTypes = [];
let dataTypesFetched = false;

// ─────────────────────────────────────────────────────────────────────────────
// AddProductModal (inline)
// ─────────────────────────────────────────────────────────────────────────────

const AddProductModal = ({
  open,
  onClose,
  onSuccess,
  editingRecord = null,
  isViewMode = false,
  industryId,
}) => {
  const [form] = Form.useForm();
  const [formFields, setFormFields] = useState({ basicFields: [], dynamicFields: [] });
  const [dataTypes, setDataTypes] = useState([]);
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [btnLoading, setBtnLoading] = useState(false);

  const selectedProductType = Form.useWatch("ProductTypeId", form);
  const isGoods = String(selectedProductType) === "1";
  const employeeId = localStorage.getItem("employeeId");

  useEffect(() => {
    fetchDataTypes();
    fetchFormFields();
  }, []);

  useEffect(() => {
    if (!open) return;
    if (editingRecord && !isViewMode) {
      populateEditForm(editingRecord);
    } else {
      form.resetFields();
      setShowMoreFields(false);
    }
  }, [open, editingRecord, isViewMode]);

const fetchDataTypes = async () => {
    if (dataTypesFetched) return;          // ← skip if already fetched
    try {
      const res = await instance.get("/DataType");
      cachedDataTypes = res.data;
      dataTypesFetched = true;
      setDataTypes(res.data);
    } catch {}
  };


  const fetchFormFields = async () => {
    try {
      const res = await instance.get(`/ProductFormField/GetByIndustryId/${industryId}`);
      setFormFields(res.data);
    } catch (err) {
      // showErrorToast(err.message || "Failed to fetch form fields");
    }
  };

  const getDataTypeCode = (dataTypeId) => {
    const found = dataTypes.find((dt) => dt.dataTypeId === dataTypeId);
    return found ? found.dataTypeCode : null;
  };

  const getBasicFieldOptions = (fieldCode) => {
    const field = formFields.basicFields?.find((f) => f.fieldCode === fieldCode);
    return field?.options || [];
  };

  const getMandatoryDynamicFields = () =>
    formFields.dynamicFields?.filter((f) => f.isRequired) || [];

  const getOptionalDynamicFields = () =>
    formFields.dynamicFields?.filter((f) => !f.isRequired) || [];

  const formatFieldValue = (fieldCode, value) => {
    if (!value) return "-";
    const field = formFields.dynamicFields.find((f) => f.fieldCode === fieldCode);
    const code = getDataTypeCode(field?.dataTypeId);
    if (code === "DATE") return dayjs(value).format("YYYY-MM-DD");
    if (code === "DROPDOWN" && field?.options) {
      const option = field.options.find((opt) => opt.optionValue === value);
      return option ? option.optionLabel : value;
    }
    return value;
  };

  const populateEditForm = async (record) => {
    try {
      const res = await instance.get(`/ProductDynamic/${record.productId}`);
      const { product, fields } = res.data;

      const formValues = {
        ProductName: product.productName,
        ProductCode: product.productCode,
        Price: product.price,
        Descriptions: product.descriptions,
        StockQuantity: product.stockQuantity,
        Unit: product.unit,
        BrandId: product.brandId ?? undefined,
        CategoryId: product.categoryId ?? undefined,
        ProductTypeId:
          product.productTypeId != null ? String(product.productTypeId) : undefined,
      };

      if (fields?.length > 0) {
        fields.forEach((fieldItem) => {
          const fieldDef = formFields.dynamicFields.find(
            (f) => f.productFieldId === fieldItem.productFieldId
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
    } catch (err) {
      // showErrorToast("Failed to load product details");
    }
  };

  const onFinish = async (values) => {
    setBtnLoading(true);
    try {
      const payload = {
        industryId,
        productTypeId: values.ProductTypeId ? parseInt(values.ProductTypeId) : null,
        brandId: values.BrandId ? parseInt(values.BrandId) : null,
        categoryId: values.CategoryId ? parseInt(values.CategoryId) : null,
        productCode: values.ProductCode || "",
        hsnCode: values.hsnCode || null,
        productName: values.ProductName || "",
        descriptions: values.Descriptions || "",
        price: values.Price ? parseFloat(values.Price) : 0,
        stockQuantity: isGoods ? (values.StockQuantity ? parseInt(values.StockQuantity) : 0) : 1,
        unitId: isGoods ? (values.UnitId ? Number(values.UnitId) : null) : 1,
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
            if (code === "DATE" && value) value = dayjs(value).format("YYYY-MM-DD");
            return { productFieldId: field.productFieldId, fieldValue: String(value) };
          });
      }

      if (editingRecord) {
        payload.modifiedBy = Number(employeeId);
        await instance.put(`/ProductDynamic/${editingRecord.productId}`, payload);
        showSuccessToast("Product updated successfully");
        onSuccess?.();
      } else {
        payload.createdBy = Number(employeeId);
        const res = await instance.post("/ProductDynamic", payload);
        showSuccessToast("Product added successfully");
        onSuccess?.(res.data);
      }

      handleClose();
    } catch (err) {
      showErrorToast(
        err.response?.data ||
          err.message ||
          (editingRecord ? "Failed to update product" : "Failed to add product")
      );
    } finally {
      setBtnLoading(false);
    }
  };

  const handleClose = () => {
    form.resetFields();
    setShowMoreFields(false);
    onClose();
  };

  const renderDynamicField = (field) => {
    const code = getDataTypeCode(field.dataTypeId);
    const displayLabel = field.fieldName || field.fieldCode;

    switch (code) {
      case "DATE":
        return (
          <DatePicker
            format="YYYY-MM-DD"
            style={{ width: "100%" }}
            placeholder={`Select ${displayLabel}`}
          />
        );
      case "DROPDOWN":
        return (
          <Select placeholder={`Select ${displayLabel}`}>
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
        return <Input type="number" placeholder={`Enter ${displayLabel}`} />;
      case "TEXTAREA":
        return <TextArea rows={3} placeholder={`Enter ${displayLabel}`} />;
      case "EMAIL":
        return <Input type="email" placeholder={`Enter ${displayLabel}`} />;
      case "PHONE":
        return <Input type="tel" placeholder={`Enter ${displayLabel}`} />;
      case "URL":
        return <Input type="url" placeholder={`Enter ${displayLabel}`} />;
      default:
        return <Input placeholder={`Enter ${displayLabel}`} />;
    }
  };

  const modalTitle = isViewMode
    ? "Product Details"
    : editingRecord
    ? "Edit Product"
    : "Add Product";

  return (
    <Modal
      title={modalTitle}
      open={open}
      onCancel={handleClose}
      footer={null}
      width={800}
    >
      {isViewMode ? (
        editingRecord ? (
          <div>
            <p><strong>ItemName:</strong> {editingRecord?.productName || "-"}</p>
            <p><strong>Product Code:</strong> {editingRecord?.productCode || "-"}</p>
            <p><strong>Description:</strong> {editingRecord?.description || "-"}</p>
            <p><strong>Unit:</strong> {editingRecord?.unit || "-"}</p>
            <p>
              <strong>Status:</strong>{" "}
              <Tag color={editingRecord?.isActive ? "green" : "red"}>
                {editingRecord?.isActive ? "Active" : "Inactive"}
              </Tag>
            </p>
            {editingRecord?.fields?.length > 0 && (
              <>
                <hr style={{ margin: "16px 0", border: "none", borderTop: "1px solid #f0f0f0" }} />
                {editingRecord.fields.map((fieldItem) => {
                  const fieldDef = formFields.dynamicFields.find(
                    (f) => f.productFieldId === fieldItem.productFieldId
                  );
                  if (!fieldDef) return null;
                  return (
                    <p key={fieldItem.productFieldId}>
                      <strong>{fieldDef.fieldName}:</strong>{" "}
                      {formatFieldValue(fieldDef.fieldCode, fieldItem.fieldValue)}
                    </p>
                  );
                })}
              </>
            )}
          </div>
        ) : (
          <p>No data available</p>
        )
      ) : (
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={8}>
              <Form.Item
                name="ProductName"
                label="Item Name"
                   rules={[{ required: true, message: "Please enter item name" }, max30Chars]}
              >
                <Input placeholder="Enter item name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="hsnCode"
                label="HSN/SAC Code"
                rules={[
                  { pattern: /^[0-9]{4,8}$/, message: "HSN must be 4 to 8 digits" },
                ]}
              >
                <Input placeholder="Enter HSN code" maxLength={8} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="ProductTypeId"
                label="Product Type"
                rules={[{ required: true, message: "Please select item type" }]}
              >
                <Select placeholder="Select item type">
                  {getBasicFieldOptions("ProductTypeId").map((opt, idx) => (
                    <Option key={idx} value={opt.value}>
                      {opt.label}
                    </Option>
                  ))}
                </Select>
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
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="CategoryId"
                label="Category"
                rules={[{ required: true, message: "Please select category" }]}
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
              <Form.Item name="gst" label="GST/ Tax (%)">
                <Input type="number" min={0} max={100} placeholder="Enter GST/Tax %" />
              </Form.Item>
            </Col>
            <Col xs={12} md={isGoods ? 12 : 12}>
              <Form.Item name="Descriptions" label="Description">
                <TextArea rows={2} placeholder="Enter description" />
              </Form.Item>
            </Col>
          </Row>

          {getMandatoryDynamicFields().length > 0 && (
            <Row gutter={[16, 16]}>
              {getMandatoryDynamicFields().map((field) => (
                <Col xs={24} md={8} key={field.productFieldId}>
                  <Form.Item
                    name={field.fieldCode}
                    label={field.fieldName || field.fieldCode}
                    rules={[{ required: true, message: `Please enter ${field.fieldName || field.fieldCode}` }]}
                  >
                    {renderDynamicField(field)}
                  </Form.Item>
                </Col>
              ))}
            </Row>
          )}

          {getOptionalDynamicFields().length > 0 && (
            <Row gutter={[16, 16]}>
              <Col xs={24}>
                <Checkbox
                  checked={showMoreFields}
                  onChange={(e) => setShowMoreFields(e.target.checked)}
                >
                  {editingRecord ? "Edit Additional Info" : "Add Additional Info"}
                </Checkbox>
              </Col>
            </Row>
          )}

          {showMoreFields && getOptionalDynamicFields().length > 0 && (
            <>
              <div style={{ marginTop: 16, marginBottom: 16, fontWeight: 600, borderTop: "1px solid #f0f0f0", paddingTop: 16 }}>
                Additional Information (Optional)
              </div>
              <Row gutter={[16, 16]}>
                {getOptionalDynamicFields().map((field) => (
                  <Col xs={24} md={8} key={field.productFieldId}>
                    <Form.Item name={field.fieldCode} label={field.fieldName || field.fieldCode}>
                      {renderDynamicField(field)}
                    </Form.Item>
                  </Col>
                ))}
              </Row>
            </>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            
              <AntdButton type="default" onClick={handleClose}  style={{ width: 80, height: 36 }} >Cancel</AntdButton>

              <AntdButton type="primary" htmlType="submit" className="custom-btn" loading={btnLoading} style={{ width: 80, height: 36 }} >
              {editingRecord ? "Update Item" : "Add Item"}
            </AntdButton>
          </div>
        </Form>
      )}
    </Modal>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ItemSelect (main export)
// ─────────────────────────────────────────────────────────────────────────────

const ItemSelect = ({ value, onChange, industryId, excludeIds = [] }) => {
  const [items, setItems] = useState(() => stockCache[industryId] || []);
  const [loading, setLoading] = useState(false);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [selectValue, setSelectValue] = useState(undefined);

  const fetchItems = async (forceRefresh = false) => {
    if (!industryId) return [];

    if (!forceRefresh && stockCache[industryId]) {
    setItems(stockCache[industryId]);
    return stockCache[industryId];
  }

    if (fetchingMap[industryId]) {
      return fetchingMap[industryId];
    }

      

    setLoading(true);

    const promise = instance
      .get(`/Productbatch/Available-stock/${industryId}`)
      .then((res) => {
        const rawList = Array.isArray(res.data) ? res.data : [];
        const grouped = {};

        rawList.forEach((item) => {
          if (!grouped[item.productId]) {
            grouped[item.productId] = {
              productId: item.productId,
              productName: item.productName,
              brandName: item.brandName,
              hsnCode: item.hsnCode || "",
              price: item.mrp || 0,
              mrp: item.mrp || 0,
              unitPrice: item.unitPrice || 0,
              unitName: item.unitName || "",
              perUnitQuantity: item.perUnitQuantity || 1,
              description: item.descriptions || "",
              // ✅ Preserve unit and itemType from API response
              unit: item.unitId || 0,
              itemType: item.itemType || "",
              totalQty: 0,
               gst: item.gst || 0
            };
          }
          grouped[item.productId].totalQty += item.totalQty || 0;
          if ((item.mrp || 0) > grouped[item.productId].mrp) {
            grouped[item.productId].mrp = item.mrp;
            grouped[item.productId].price = item.mrp;
            grouped[item.productId].unitPrice = item.unitPrice || 0;
          }
        });

        const result = Object.values(grouped);

        
        stockCache[industryId] = result;  // ← ADD THIS LINE
       
        setItems(result);
        return result;
      })
      .catch((err) => {
        console.error("Failed to fetch stock items", err);
        return [];
      })
      .finally(() => {
        delete fetchingMap[industryId]; // ✅ Clear in-flight marker
        setLoading(false);
      });

    fetchingMap[industryId] = promise; // ✅ Mark as in-flight
    return promise;
  };



  useEffect(() => {
  // If cache already has data, use it immediately — no network call
  if (stockCache[industryId]) {
    setItems(stockCache[industryId]);
    if (value) {
      const matched = stockCache[industryId].find(
        (i) => String(i.productId) === String(value)
      );
      setSelectValue(matched ? matched.productId : undefined);
    }
    return;  // ← skip fetchItems() entirely
  }

  fetchItems().then((fetchedItems) => {
    if (value) {
      const matched = fetchedItems.find(
        (i) => String(i.productId) === String(value)
      );
      setSelectValue(matched ? matched.productId : undefined);
    }
  });
}, [industryId]);
  // Sync when value changes externally
 useEffect(() => {
  if (!value) { setSelectValue(undefined); return; }
  if (loading) return; // ← ADD THIS: wait for items to load before resolving
  const matched = items.find((i) => String(i.productId) === String(value));
  setSelectValue(matched ? matched.productId : undefined);
}, [value, items, loading]); // ← add `loading` to deps

 // AFTER
const options = items
  // .filter((item) => !excludeIds.includes(item.productId))
  .map((item) => ({
    value: item.productId,
    label: `${item.brandName} - ${item.productName}`,  // ✅ plain string for selected display
    dropdownLabel: (                                    // custom key for dropdown rendering
      <div style={{ display: "flex", gap: 6 }}>
        <span style={{ color: "#1677ff", fontWeight: 600 }}>{item.brandName}</span>
        <span>-</span>
        <span>{item.productName}</span>
      </div>
    ),
    searchText: `${item.brandName} ${item.productName} ${item.mrp}`,
    item,
  }));

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          placeholder="Select Item"
          value={selectValue}
          allowClear
          loading={loading}
          showSearch
          options={options}
          style={{ flex: 1 }}
          filterOption={(input, option) =>
            option?.searchText?.toLowerCase().includes(input.toLowerCase())
          }
          optionRender={(option) => option.data.dropdownLabel}  // ✅ rich UI in dropdown
          notFoundContent={loading ? <Spin size="small" /> : "No items"}
          onChange={(val, option) => {
            if (!val) {
              setSelectValue(undefined);
              onChange?.(null, null);
              return;
            }
            setSelectValue(val);
            onChange?.(val, option.item);
          }}
        />
        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          className="custom-btn"
          onClick={() => setAddProductOpen(true)}
        />
      </Input.Group>

      <AddProductModal
        open={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        industryId={industryId}
        onSuccess={async (newProduct) => {
          // ✅ Bust cache when user explicitly adds a new product
          
          delete stockCache[industryId];
          delete fetchingMap[industryId];
          const refreshed = await fetchItems(true);
          setAddProductOpen(false);
          if (newProduct?.productId) {
            setSelectValue(newProduct.productId);
            const found = refreshed.find(
              (i) => String(i.productId) === String(newProduct.productId)
            );
            onChange?.(newProduct.productId, found || {
              productId: newProduct.productId,
              productName: newProduct.productName,
              hsnCode: newProduct.hsnCode || "",
              price: newProduct.mrp || newProduct.price || 0,
              mrp: newProduct.mrp || newProduct.price || 0,
              unit: 0,
              unitName: "",
              unitPrice: 0,
              perUnitQuantity: 1,
              description: "",
              totalQty: 0,
            });
          }
        }}
      />
    </>
  );
};

export default ItemSelect;