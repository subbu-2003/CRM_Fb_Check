import { useEffect, useState } from "react";
import {
  Select, Button, Modal, Form, Input, InputNumber, Spin, Row, Col,
} from "antd";
import { PlusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import instance from "../Axios";
import BrandSelect from "./BrandSelect";
import CategorySelect from "./CategorySelect";
import ProductTypeSelect from "./ProductTypeSelect";
import AddProductModal from "../Components/Modal/AddProductModal";

const ProductSelect = ({
  value,
  onChange,
  industryId,
  disabled,
  externalProducts,   // ← when provided, skip internal fetch
  onProductAdded,     // ← callback to parent after new product added
  lockedProductTypeId = null,
}) => {
  const [internalProducts, setInternalProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form] = Form.useForm();
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [serviceUnitId, setServiceUnitId] = useState(null);


  // ── Use external if provided, else fall back to internally fetched ──
  const products = externalProducts?.length ? externalProducts : internalProducts;

  /* ================= FETCH (only when no externalProducts) ================= */
  const fetchProducts = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/Product/by-industry/${industryId}`);
      const formatted = (res.data || []).map((item) => ({
        productId: item.productId,
        productName: item.productName,
        brandName: item.brandName || "",
        unitName: item.unitName || "",
        price: item.price || 0,
        brandId: item.brandId || null,
        unitId: item.unitId || null,
        description: item.description || ""
      }));
      setInternalProducts(formatted);
    } catch (err) {
      console.error("Failed to load products", err);
    } finally {
      setLoading(false);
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
  } catch (error) {}
};

  useEffect(() => {
    // ── Skip fetch entirely if parent provides products ──
    if (externalProducts?.length) return;
    fetchProducts();
  }, [industryId]); // ← externalProducts intentionally excluded from deps

  /* ================= SAVE PRODUCT (inline modal) ================= */
  const handleSaveProduct = async () => {
    const values = await form.validateFields();
    const commonPayload = {
      productTypeId: values.productTypeId,
      industryId: Number(industryId),
       hsnCode: values.hsnCode || null,
      brandId: values.brandId,
      categoryId: values.categoryId,
      productCode: values.productCode,
      productName: values.productName,
      descriptions: values.descriptions || "",
      price: values.price || 0,
      stockQuantity: isGoods ? (values.StockQuantity ? parseInt(values.StockQuantity) : 0) : 1,
     unitId: isGoods ? (values.UnitId ? Number(values.UnitId) : null) : serviceUnitId,
      gst: values.gst ? parseFloat(values.gst) : 0,
      isActive: true,
    };
    try {
      if (editingProduct) {
        await instance.put(`/ProductDynamic/${editingProduct.productId}`, {
          ...commonPayload,
          productId: editingProduct.productId,
          modifiedBy: localStorage.getItem("employeeId") || "admin",
        });
      } else {
        console.log(commonPayload);
        console.log("Selected Unit:", values.unitId);
        await instance.post("/ProductDynamic", {
          ...commonPayload,
          createdBy: localStorage.getItem("employeeId") || "admin",
        });
      }
      setModalOpen(false);
      setEditingProduct(null);
      form.resetFields();
      if (!externalProducts?.length) fetchProducts();
    } catch (err) {
      console.error("Failed to save product", err.response?.data || err);
       const msg =
    err.response?.data?.message ||
    err.response?.data?.error ||
    (typeof err.response?.data === "string" ? err.response.data : null) ||
    err.message ||
    "Failed to save product";
  showErrorToast(msg);
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          placeholder="Select item"
          value={value}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          onChange={onChange}
          showSearch
          dropdownMatchSelectWidth={false}
          dropdownStyle={{ width: 350 }}
          optionLabelProp="label"
          optionFilterProp="label"
          notFoundContent={loading ? <Spin size="small" /> : "No products"}
        >
          {products.map((p) => (
            <Select.Option
                key={p.productId}
                value={p.productId}
                label={`${p.brandName ? p.brandName + ' - ' : ''}${p.productName}`}
              >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                <span style={{ flex: 1 }}>
                  <span style={{ fontWeight: 600, color: "#1677ff" }}>{p.brandName}</span>
                  {p.brandName ? " - " : ""}{p.productName}
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => setAddProductOpen(true)}
          className="custom-btn"
        />
      </Input.Group>

      {/* Inline edit modal */}
      <Modal
        title={editingProduct ? "Edit Product" : "Add Product"}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); setEditingProduct(null); }}
        onOk={handleSaveProduct}
        okText={editingProduct ? "Update" : "Save"}
        width={800}
        okButtonProps={{ className: "custom-btn" }}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="productName" label="Item Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="brandId" label="Brand" rules={[{ required: true }]}>
                <BrandSelect industryId={industryId} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="productTypeId" label="Product Type" rules={[{ required: true }]}>
                <ProductTypeSelect />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="categoryId" label="Category" rules={[{ required: true }]}>
                <CategorySelect industryId={industryId} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="productCode" label="Product Code">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="price" label="Price">
                <InputNumber style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="stockQuantity" label="Stock Quantity">
                <InputNumber style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="descriptions" label="Description">
                <Input.TextArea rows={3} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <AddProductModal
        open={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        industryId={industryId}
         lockedProductTypeId={lockedProductTypeId}
        onSuccess={async (newProduct) => {
          setAddProductOpen(false);
          if (onProductAdded) {
            // ── Parent manages products: let parent refresh + auto-select ──
            await onProductAdded(newProduct);
          } else {
            // ── Standalone usage: self-fetch then auto-select ──
            await fetchProducts();
            if (newProduct?.productId) onChange?.(newProduct.productId);
          }
        }}
      />
    </>
  );
};

export default ProductSelect;