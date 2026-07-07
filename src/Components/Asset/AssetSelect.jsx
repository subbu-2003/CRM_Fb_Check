import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm } from "antd";
import {
  EditOutlined,
  DeleteOutlined,
  PlusCircleOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const AssetCategorySelect = ({ value, onChange, industryId, disabled }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [form] = Form.useForm();

  /* ================= FETCH ================= */
  const fetchCategories = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/AssetCategory/Industry/${industryId}`);
      setCategories(res.data || []);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to fetch Asset Categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [industryId]);

  /* ================= SAVE ================= */
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      const payload = {
        assetCategoryId: editingCategory?.assetCategoryId || 0,
        categoryName: values.categoryName.trim(),
        industryId: Number(industryId),
        createdAt: new Date().toISOString(),
      };

      let savedId = null;

      if (editingCategory) {
        await instance.put(`/AssetCategory`, payload);
        savedId = editingCategory.assetCategoryId;
        showSuccessToast("Asset Category updated successfully!");
      } else {
        const res = await instance.post(`/AssetCategory`, payload);
        savedId = res.data?.assetCategoryId || res.data?.id || res.data;
        showSuccessToast("Asset Category added successfully!");
      }

      setModalOpen(false);
      setEditingCategory(null);
      form.resetFields();
      await fetchCategories();

      if (savedId) onChange?.(savedId);
    } catch (err) {
      console.error(err);
      const apiMessage = err?.response?.data?.message || err?.response?.data;
      showErrorToast(apiMessage || "Failed to save Asset Category");
    } finally {
      setButtonLoading(false);
    }
  };

  /* ================= DELETE ================= */
  const handleDelete = async (id) => {
    try {
      await instance.delete(`/AssetCategory/${id}`);
      showSuccessToast("Asset Category deleted successfully!");
      fetchCategories();
      if (value === id) onChange?.(undefined);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to delete Asset Category");
    }
  };

  /* ================= KEY FIX: derive display label ================= */
  // When categories haven't loaded yet, Select has no options to resolve
  // the label from — so we compute it manually and pass it as a controlled label.
  const selectedCategory = categories.find((c) => c.assetCategoryId === value);

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          value={
            // ✅ If we have the matching category loaded, show label+value object
            // so the display name is always correct regardless of load timing
            selectedCategory
              ? { value: selectedCategory.assetCategoryId, label: selectedCategory.categoryName }
              : value
                ? { value, label: loading ? "Loading..." : String(value) }
                : undefined
          }
          labelInValue  // ✅ Required when passing { value, label } objects
          onChange={(option) => onChange?.(option?.value)}  // unwrap to plain ID
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          onClear={() => onChange?.(undefined)}
          loading={loading}
          showSearch
          placeholder="Select Asset Category"
          optionFilterProp="label"
          filterOption={(input, option) =>
            option?.label?.toLowerCase().includes(input.toLowerCase())
          }
          notFoundContent={
            loading ? (
              <div style={{ textAlign: "center", padding: 8 }}>
                <LoadingOutlined spin />
              </div>
            ) : null
          }
        >
          {categories.map((item) => (
            <Select.Option
              key={item.assetCategoryId}
              value={item.assetCategoryId}
              label={item.categoryName}  // ✅ This is what optionFilterProp & display uses
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{item.categoryName}</span>
                <span onClick={(e) => e.stopPropagation()}>
                  {/* ================= EDIT ================= */}
                  <EditOutlined
                    onClick={() => {
                      setEditingCategory(item);
                      form.setFieldsValue({ categoryName: item.categoryName });
                      setModalOpen(true);
                    }}
                    style={{ marginRight: 10, color: "#1890ff" }}
                  />
                  {/* ================= DELETE ================= */}
                  <Popconfirm
                    title="Delete this Asset Category?"
                    onConfirm={() => handleDelete(item.assetCategoryId)}
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm>
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        {/* ================= ADD BUTTON ================= */}
        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingCategory(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      {/* ================= MODAL ================= */}
      <Modal
        title={editingCategory ? "Edit Asset Category" : "Add Asset Category"}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingCategory(null);
          form.resetFields();
        }}
        onOk={handleSave}
        confirmLoading={buttonLoading}
        okText={editingCategory ? "Update" : "Save"}
        cancelText="Cancel"
        okButtonProps={{ className: "custom-btn" }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="categoryName"
            label="Category Name"
            rules={[{ required: true, message: "Please enter Category Name" }]}
          >
            <Input placeholder="Enter category name" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default AssetCategorySelect;