import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import instance from "../Axios";
import { showSuccessToast } from "./toastutils";

/**
 * BrandSelect
 *
 * Two modes:
 *  1. STANDALONE  — no `externalBrands` prop → fetches its own data internally
 *  2. CONTROLLED  — `externalBrands` provided → uses that list, calls `onBrandsChange`
 *                   after any mutation so the parent can refresh
 */
const BrandSelect = ({
  value,
  onChange,
  industryId,
  disabled,
  externalBrands,   // ← parent passes its brands array
  onBrandsChange, 
  hideActions = false,   // ← parent passes a stable callback to refresh its brands
}) => {
  const isControlled = Array.isArray(externalBrands);

  const [internalBrands, setInternalBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [form] = Form.useForm();

  const memberId = localStorage.getItem("memberId") || 0;

  // The list shown in the dropdown
  const brands = isControlled ? externalBrands : internalBrands;

  /* ================= FETCH (only in standalone mode) ================= */
  const fetchBrands = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/Brand/GetByIndustryId/${industryId}`);
      const data = res.data || [];
      if (isControlled) {
        onBrandsChange?.(data); // tell parent to update its state
      } else {
        setInternalBrands(data);
      }
    } catch (err) {
      console.error("Failed to fetch brands", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // In controlled mode the parent already fetched; skip internal fetch
    if (isControlled) return;
    fetchBrands();
  }, [industryId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ================= SAVE ================= */
 const handleSave = async () => {
  try {
    const values = await form.validateFields();
    setConfirmLoading(true);

    const brandCode = values.brandName.trim().toLowerCase().replace(/\s+/g, "_");

    let savedBrandId = null; // ← track the new brand's ID

    if (editingBrand) {
      await instance.put(`/Brand/${editingBrand.brandId}`, {
        brandId: editingBrand.brandId,
        brandName: values.brandName.trim(),
        brandCode,
        industryId: Number(industryId),
        isActive: true,
        modifiedBy: Number(memberId),
      });
      savedBrandId = editingBrand.brandId; // ← keep existing ID on edit
      showSuccessToast("Brand updated successfully");
    } else {
      const res = await instance.post("/Brand/Create", {
        brandName: values.brandName.trim(),
        brandCode,
        industryId: Number(industryId),
        isActive: true,
        createdBy: Number(memberId),
        createdAt: new Date().toISOString(),
      });
      console.log("Created brand response →", res.data);
      savedBrandId = res.data?.brandId || res.data?.id || res.data; // ← grab new ID
      showSuccessToast("Brand added successfully");
    }

    setModalOpen(false);
    setEditingBrand(null);
    form.resetFields();

    await fetchBrands(); // refresh list first

    // ← Auto-select the newly created/edited brand
    if (savedBrandId) {
      onChange?.(savedBrandId);
    }

  } 
catch (err) {
  const errorMsg =
    err.response?.data?.message || "Something went wrong";

  if (errorMsg === "Brand name already exists") {
    form.setFields([
      {
        name: "brandName",
        errors: [errorMsg],
      },
    ]);
  }
}
  finally {
    setConfirmLoading(false);
  }
};

  /* ================= DELETE ================= */
  const handleDelete = async (brandId) => {
    try {
      await instance.delete(`/Brand/${brandId}`, { params: { IsActive: "inactive" } });
      fetchBrands();
      if (value === brandId) onChange?.(undefined);
    } catch (err) {
      console.error("Failed to delete brand", err);
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder="Select Brand"
          loading={loading}
          allowClear
          showSearch
          optionLabelProp="label"
          optionFilterProp="label"
          style={{ flex: 1 }}
        >
          {brands.map((b) => (
            <Select.Option key={b.brandId} value={b.brandId} label={b.brandName}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{b.brandName}</span>
               {!hideActions && (
  <span
    onClick={(e) => e.stopPropagation()}
    style={{ display: "flex", gap: 10 }}
  >
    <EditOutlined
      style={{ color: "#1890ff" }}
      onClick={() => {
        setEditingBrand(b);
        form.setFieldsValue({ brandName: b.brandName, brandCode: b.brandCode });
        setModalOpen(true);
      }}
    />
    <Popconfirm
      title="Delete this brand?"
      onConfirm={() => handleDelete(b.brandId)}
    >
      <DeleteOutlined style={{ color: "red" }} />
    </Popconfirm>
  </span>
)}
              </div>
            </Select.Option>
          ))}
        </Select>

        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingBrand(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      <Modal
        title={editingBrand ? "Edit Brand" : "Add Brand"}
        open={modalOpen}
        onOk={handleSave}
        confirmLoading={confirmLoading}
        okText={editingBrand ? "Update" : "Save"}
        cancelText="Cancel"
        onCancel={() => {
          setModalOpen(false);
          setEditingBrand(null);
          form.resetFields();
        }}
        okButtonProps={{ className: "custom-btn" }}
        cancelButtonProps={{ className: "custom-btn", type:"primary" }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="brandName"
            label="Brand Name"
            rules={[{ required: true, message: "Please enter brand name" }]}
          >
            <Input placeholder="Enter brand name" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default BrandSelect;