import React, { useEffect, useState } from "react";
import {
  Modal, Form, Input, Button as AntdButton, Row, Col,
  Select, Tag, DatePicker, Checkbox, Spin,
} from "antd";
import dayjs from "dayjs";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import BrandSelect from "../../utils/BrandSelect";
import CategorySelect from "../../utils/CategorySelect";
import UnitSelect from "../../utils/UnitSelect";

const { Option } = Select;
const { TextArea } = Input;

const AddProductModal = ({
  open, onClose, onSuccess,
  editingRecord = null,
  isViewMode = false,
  industryId,
  lockedProductTypeId = null, 
}) => {
  const [form] = Form.useForm();
  const [formFields, setFormFields]       = useState({ basicFields: [], dynamicFields: [] });
  const [dataTypes, setDataTypes]         = useState([]);
  const [productTypes, setProductTypes]   = useState([]);   // ✅ from API
  const [productTypeLoading, setProductTypeLoading] = useState(false); // ✅ loading
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [btnLoading, setBtnLoading]       = useState(false);
  const [serviceUnitId, setServiceUnitId] = useState(null);
  const employeeId = localStorage.getItem("employeeId");

  const selectedProductType = Form.useWatch("ProductTypeId", form);
  const isGoods = String(selectedProductType) === "1";

  // ── Fetch product types from API ─────────────────────────────────────────
  const fetchProductTypes = async () => {
    setProductTypeLoading(true);
    try {
      const res = await instance.get("/ProductType");
      setProductTypes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
  showErrorToast(
    err.response?.data?.message ||
    err.response?.data?.error ||
    (typeof err.response?.data === "string" ? err.response.data : null) ||
    err.message ||
    "Failed to load product types"
  );
    } finally {
      setProductTypeLoading(false);
    }
  };

  // ── Load on mount ────────────────────────────────────────────────────────
  useEffect(() => {
    fetchDataTypes();
    fetchFormFields();
    fetchProductTypes(); // ✅
    fetchServiceUnit();
  }, []);

  // ── When modal opens ─────────────────────────────────────────────────────
  useEffect(() => {
  if (!open) return;
  if (editingRecord && !isViewMode) {
    populateEditForm(editingRecord);
  } else {
    form.resetFields();
    setShowMoreFields(false);
    // ← ADD THIS: pre-select and lock product type
    if (lockedProductTypeId) {
      form.setFieldsValue({ ProductTypeId: String(lockedProductTypeId) });
    }
  }
}, [open, editingRecord, isViewMode]);

  // ── Data fetchers ────────────────────────────────────────────────────────
  const fetchDataTypes = async () => {
    try {
      const res = await instance.get("/DataType");
      setDataTypes(res.data);
    } catch (err) {
      // showErrorToast(err.message || "Failed to fetch data types");
    }
  };

  const fetchFormFields = async () => {
    try {
      const res = await instance.get(`/ProductFormField/GetByIndustryId/${industryId}`);
      setFormFields(res.data);
    } catch (err) {
      // showErrorToast(err.message || "Failed to fetch form fields");
    }
  };

  // ── Helpers ──────────────────────────────────────────────────────────────
  const getDataTypeCode = (dataTypeId) => {
    const found = dataTypes.find((dt) => dt.dataTypeId === dataTypeId);
    return found ? found.dataTypeCode : null;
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

  // ── Populate form for edit ───────────────────────────────────────────────
  const populateEditForm = async (record) => {
    try {
      const res = await instance.get(`/Product/${record.productId}`);
      const { product, fields } = res.data;

      const formValues = {
        ProductName:   product.productName,
        ProductCode:   product.productCode,
        hsnCode:       product.hsnCode,
        Price:         product.price,
        Descriptions:  product.descriptions,
        StockQuantity: product.stockQuantity,
        Unit:          product.unit,
        BrandId:       product.brandId ?? undefined,
        CategoryId:    product.categoryId ?? undefined,
        ProductTypeId: product.productTypeId != null ? String(product.productTypeId) : undefined,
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
      showErrorToast("Failed to load product details");
    }
  };

  // ── Submit ───────────────────────────────────────────────────────────────
  const onFinish = async (values) => {
    setBtnLoading(true);
    try {
      const payload = {
        industryId,
        productTypeId: values.ProductTypeId ? parseInt(values.ProductTypeId) : null,
        brandId:       values.BrandId    ? parseInt(values.BrandId)    : null,
        categoryId:    values.CategoryId ? parseInt(values.CategoryId) : null,
        productCode:   values.ProductCode  || "",
        hsnCode:       values.hsnCode      || null,
        productName:   values.ProductName  || "",
        descriptions:  values.Descriptions || "",
        price:         values.Price         ? parseFloat(values.Price)       : 0,
        stockQuantity: isGoods ? (values.StockQuantity ? parseInt(values.StockQuantity) : 0) : 1,
       unitId: isGoods ? (values.UnitId ? Number(values.UnitId) : null) : serviceUnitId,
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
        payload.modifiedBy = employeeId;
        await instance.put(`/ProductDynamic/${editingRecord.productId}`, payload);
        showSuccessToast("Item updated successfully");
        handleClose();
        onSuccess?.();
      } else {
        payload.createdBy = employeeId;
        const res = await instance.post("/ProductDynamic", payload);
        showSuccessToast("Item added successfully");
        handleClose();
        onSuccess?.(res.data);
      }
    }
    catch (err) {
  const errorMessage =
    err.response?.data?.error ||
    err.response?.data?.message ||
    "Failed to add Item";

  // Show error in Product Name field
  if (errorMessage.toLowerCase().includes("product name already exists")) {
    form.setFields([
      {
        name: "ProductName",
        errors: ["Product name already exists"],
      },
    ]);
  } else {
    showErrorToast(errorMessage);
  }
}
    finally {
      setBtnLoading(false);
    }
  };

  const fetchServiceUnit = async () => {
  try {
    const response = await instance.get("/Unit/getall");

    const serviceUnit = response.data.find(
      (u) => u.unitCode?.toLowerCase() === "service"
    );

    if (serviceUnit) {
      setServiceUnitId(serviceUnit.unitId);
    }
  } catch (error) {
    console.error("Failed to fetch service unit", error);
  }
};

  // ── Close ────────────────────────────────────────────────────────────────
  const handleClose = () => {
    form.resetFields();
    setShowMoreFields(false);
    onClose();
  };

  // ── Render dynamic field ─────────────────────────────────────────────────
  const renderDynamicField = (field) => {
    const code = getDataTypeCode(field.dataTypeId);
    const displayLabel = field.fieldName || field.fieldCode;

    switch (code) {
      case "DATE":
        return <DatePicker format="YYYY-MM-DD" style={{ width: "100%" }} placeholder={`Select ${displayLabel}`} />;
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

  const modalTitle = isViewMode ? "Item Details" : editingRecord ? "Edit Item" : "Add Item";

  return (
    <Modal title={modalTitle} open={open} onCancel={handleClose} footer={null} width={800}>

      {/* ── VIEW MODE ── */}
      {isViewMode ? (
        editingRecord ? (
          <div>
            <p><strong>Item Name:</strong> {editingRecord?.productName || "-"}</p>
            <p><strong>HSN/SAC Code:</strong> {editingRecord?.hsnCode || "-"}</p>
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

        /* ── FORM MODE ── */
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Row gutter={[16, 16]}>

            {/* Item Name */}
            <Col xs={24} md={8}>
              <Form.Item
                name="ProductName"
                label="Item Name"
                rules={[
                  { required: true, message: "Please enter item name" }
                ]}
              >
                <Input
                  placeholder="Enter item name"
                  onChange={() => {
                    form.setFields([
                      {
                        name: "ProductName",
                        errors: [],
                      },
                    ]);
                  }}
                />
              </Form.Item>
            </Col>

            {/* HSN Code */}
            <Col xs={24} md={8}>
              <Form.Item
                name="hsnCode" label="HSN/SAC Code"
                rules={[{ pattern: /^[A-Za-z0-9]{4,8}$/, message: "HSN must be 4 to 8 alphanumeric characters" }]}
              >
                <Input placeholder="Enter HSN/SAC code" maxLength={8} />
              </Form.Item>
            </Col>

            {/* ✅ Product Type — from API with loading spinner */}
            <Col xs={24} md={8}>
            <Form.Item
  name="ProductTypeId"
  label="Product Type"
  rules={[{ required: true, message: "Please select item type" }]}
>
 <Select
  placeholder="Select item type"
  disabled={!!lockedProductTypeId}
  loading={productTypeLoading}
>
  {productTypes.map((pt) => (
    <Option key={pt.productTypeId} value={String(pt.productTypeId)}>
      {pt.productTypeName}
    </Option>
  ))}
</Select>
</Form.Item>
            </Col>

            {/* Brand */}
            <Col xs={24} md={8}>
              <Form.Item name="BrandId" label="Brand" rules={[{ required: true, message: "Please select brand" }]}>
                <BrandSelect
                  industryId={industryId}
                  value={form.getFieldValue("BrandId")}
                  onChange={(val) => form.setFieldsValue({ BrandId: val })}
                />
              </Form.Item>
            </Col>

            {/* Category */}
            <Col xs={24} md={8}>
              <Form.Item name="CategoryId" label="Category" rules={[{ required: true, message: "Please select category" }]}>
                <CategorySelect
                  industryId={industryId}
                  value={form.getFieldValue("CategoryId")}
                  onChange={(val) => form.setFieldsValue({ CategoryId: val })}
                />
              </Form.Item>
            </Col>

            {/* Unit — only for Goods */}
           {isGoods && (
                <Col xs={24} md={8}>
                  <Form.Item name="UnitId" label="Unit" rules={[{ required: true, message: "Please select unit" }]}>
                    <UnitSelect industryId={industryId} value={form.getFieldValue("UnitId")} onChange={(val) => form.setFieldsValue({ UnitId: val })} />
                  </Form.Item>
                </Col>
              )}

            {/* Selling Price */}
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

            {/* GST */}
            <Col xs={24} md={8}>
              <Form.Item name="gst" label="GST / Tax (%)">
                <Input type="number" min={0} max={100} placeholder="Enter GST/Tax %" />
              </Form.Item>
            </Col>

            {/* Description */}
            <Col xs={24} md={isGoods ? 12 : 12}>
              <Form.Item name="Descriptions" label="Description">
                <TextArea rows={2} placeholder="Enter description" />
              </Form.Item>
            </Col>

          </Row>

          {/* ── MANDATORY DYNAMIC FIELDS ── */}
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

          {/* ── OPTIONAL DYNAMIC FIELDS TOGGLE ── */}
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
                    <Form.Item name={field.fieldName || field.fieldCode} label={field.fieldName || field.fieldCode}>
                      {renderDynamicField(field)}
                    </Form.Item>
                  </Col>
                ))}
              </Row>
            </>
          )}

          {/* ── FOOTER BUTTONS ── */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <AntdButton type="default" onClick={handleClose} >Cancel</AntdButton>
            <AntdButton type="primary" htmlType="submit" className="custom-btn" loading={btnLoading}>
              {editingRecord ? "Update Item" : "Add Item"}
            </AntdButton>
          </div>
        </Form>
      )}
    </Modal>
  );
};

export default AddProductModal;