import { useEffect, useState } from "react";
import {
  Select,
  Button,
  Modal,
  Form,
  Input,
  Popconfirm,
  Spin,
  Row,
  Col,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import instance from "../Axios";
import { showSuccessToast } from "./toastutils";

const CategorySelect = ({ value, onChange, industryId, disabled }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [form] = Form.useForm();

  /* ================= FETCH ================= */
  const fetchCategories = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/Category/by-industry/${industryId}`);
      const activeCategories = (res.data || []).filter((c) => c.isActive === 1);
      setCategories(activeCategories);
    } catch (err) {
      console.error("Failed to load categories", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [industryId]);

  /* ================= GET BY ID ================= */
  const getCategoryById = async (id) => {
    try {
      const res = await instance.get(`/Category/${id}`);
      return res.data;
    } catch (err) {
      console.error("Failed to fetch category", err);
      return null;
    }
  };

  /* ================= SAVE ================= */
const handleSave = async () => {
  try {
    const values = await form.validateFields();
    setConfirmLoading(true);

    const categoryCode = values.categoryName.trim().toLowerCase().replace(/\s+/g, "_");

    let savedCategoryId = null; // ← track new ID

    if (editingCategory) {
      await instance.put(`/Category/${editingCategory.categoryId}`, {
        categoryCode,
        categoryName: values.categoryName.trim(),
        industryId: Number(industryId),
        modifiedBy: localStorage.getItem("employeeId") || 0,
        isActive: 1,
      });
      savedCategoryId = editingCategory.categoryId; // ← keep existing ID on edit
      showSuccessToast("Category updated successfully");
   } else {
  await instance.post("/Category", {
    categoryCode,
    categoryName: values.categoryName.trim(),
    industryId: Number(industryId),
    createdBy: localStorage.getItem("employeeId") || 1,
  });
  showSuccessToast("Category added successfully");

  // API returns string — fetch list and find by name
  const res = await instance.get(`/Category/by-industry/${industryId}`);
  const freshList = (res.data || []).filter((c) => c.isActive === 1);
  setCategories(freshList);

  const newCat = freshList.find(
    (c) => c.categoryName.trim().toLowerCase() === values.categoryName.trim().toLowerCase()
  );
  savedCategoryId = newCat?.categoryId ?? null;
}

setModalOpen(false);
setEditingCategory(null);
form.resetFields();

if (savedCategoryId) {
  onChange?.(savedCategoryId); // ← auto-select
}

    setModalOpen(false);
    setEditingCategory(null);
    form.resetFields();
    await fetchCategories(); // ← await so list is ready before auto-select

    // ← Auto-select the newly created/edited category
    if (savedCategoryId) {
      onChange?.(savedCategoryId);
    }

  } catch (err) {
    if (err?.errorFields) return;
    const data = err?.response?.data;
    if (data) {
      if (data.errors && typeof data.errors === "object") {
        const fieldErrors = Object.entries(data.errors).map(([key, messages]) => ({
          name: key.charAt(0).toLowerCase() + key.slice(1),
          errors: Array.isArray(messages) ? messages : [messages],
        }));
        form.setFields(fieldErrors);
        return;
      }
      if (data.message) {
        const msg = data.message.toLowerCase();
        form.setFields([{
          name: msg.includes("code") ? "categoryCode" : "categoryName",
          errors: [data.message],
        }]);
        return;
      }
      if (typeof data === "string") {
        form.setFields([{ name: "categoryName", errors: [data] }]);
        return;
      }
    }
    form.setFields([{ name: "categoryName", errors: ["Something went wrong. Please try again."] }]);
    console.error("Failed to save category", err);
  } finally {
    setConfirmLoading(false);
  }
};

  /* ================= DELETE ================= */
  const handleDelete = async (id) => {
    try {
      await instance.delete(`/Category/${id}`);
      fetchCategories();
      if (value === id) onChange?.(undefined);
    } catch (err) {
      console.error("Failed to delete category", err);
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          placeholder="Select Category"
          value={value}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          onChange={onChange}
          showSearch
          optionLabelProp="label"
          optionFilterProp="label"
          notFoundContent={loading ? <Spin size="small" /> : "No categories"}
        >
          {categories.map((cat) => (
            <Select.Option
              key={cat.categoryId}
              value={cat.categoryId}
              label={cat.categoryName}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                <span style={{ flex: 1 }}>{cat.categoryName}</span>
                <span style={{ display: "flex", gap: 12 }} onClick={(e) => e.stopPropagation()}>
                  <EditOutlined
                    style={{ color: "#1890ff" }}
                    onClick={async () => {
                      const data = await getCategoryById(cat.categoryId);
                      if (data) {
                        setEditingCategory(data);
                        form.setFieldsValue({
                          categoryName: data.categoryName,
                          categoryCode: data.categoryCode,
                        });
                        setModalOpen(true);
                      }
                    }}
                  />
                  <Popconfirm
                    title="Delete this category?"
                    onConfirm={() => handleDelete(cat.categoryId)}
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm>
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          disabled={!industryId}
          onClick={() => {
            setEditingCategory(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      <Modal
        title={editingCategory ? "Edit Category" : "Add Category"}
        open={modalOpen}
        onOk={handleSave}
        confirmLoading={confirmLoading}
        okText={editingCategory ? "Update" : "Save"}
        cancelText="Cancel"
        onCancel={() => {
          setModalOpen(false);
          setEditingCategory(null);
          form.resetFields();
        }}
        okButtonProps={{ className: "custom-btn" }}
        cancelButtonProps={{ className: "custom-btn", type:'primary' }}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
             <Col span={24}>
              <Form.Item
                name="categoryName"
                label="Category Name"
                rules={[{ required: true, message: "Please enter category name" }]}
              >
                <Input placeholder="Enter category name" />
              </Form.Item>
            </Col>
            
            {/* <Col span={12}>
              <Form.Item
                name="categoryCode"
                label="Category Code"
                // rules={[{ required: true, message: "Please enter category code" }]}
              >
                <Input placeholder="Enter category code" />
              </Form.Item>
            </Col> */}
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default CategorySelect;