import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const ExpenseCategorySelect = ({ value, onChange, industryId, disabled }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form] = Form.useForm();
  const [buttonLoading, setButtonLoading] = useState(false);
  const employeeId = localStorage.getItem("employeeId");

  const fetchCategories = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/ExpenseCategory/by-industry/${industryId}`);
      setCategories(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [industryId]);

  const handleSave = async () => {
  try {
    const values = await form.validateFields();
    setButtonLoading(true);

    const payload = {
      industryId,
      expenseCategoryName: values.expenseCategoryName,
      expenseCode: values.expenseCategoryName.toLowerCase(),
      createdBy: employeeId,
    };

    let savedId = null;

    if (editingCategory) {
      await instance.put(`/ExpenseCategory/${editingCategory.expenseCategoryId}`, payload);
      savedId = editingCategory.expenseCategoryId; // ← keep existing ID on edit
      showSuccessToast("Expense category updated");
    } else {
      const res = await instance.post("/ExpenseCategory", payload);
      // ← grab new ID (try common response shapes)
      savedId =
        res.data?.expenseCategoryId ||
        res.data?.id               ||
        res.data;
      showSuccessToast("Expense category added");
    }

    setModalOpen(false);
    setEditingCategory(null);
    form.resetFields();

    await fetchCategories(); // refresh list first

    // ← auto-select the newly created / edited category
    if (savedId) {
      onChange?.(savedId);
    }

  } 
  catch (err) {
  let message = "Failed to save expense category";

  const apiMessage =
    err?.response?.data?.message || err?.response?.data;

  if (apiMessage?.toLowerCase().includes("already exist")) {
    message = "Expense category already exists";
  } else if (apiMessage) {
    message = apiMessage;
  }

  showErrorToast(message);
} 
  finally {
    setButtonLoading(false);
  }
};

  const handleDelete = async (id) => {
    try {
      await instance.delete(`/ExpenseCategory/${id}`);
      showSuccessToast("Expense category deleted");
      fetchCategories();
      if (value === id) onChange?.(undefined);
    } catch {
      // showErrorToast("Delete failed");
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          value={value}
          onChange={onChange}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          showSearch
          placeholder="Select Expense Category"
          optionLabelProp="label"
          optionFilterProp="label"
          filterOption={(input, option) =>
            option?.label?.toLowerCase().includes(input.toLowerCase())
          }
        >
          {categories.map((c) => (
            <Select.Option
              key={c.expenseCategoryId}
              value={c.expenseCategoryId}
              label={c.expenseCategoryName}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{c.expenseCategoryName}</span>
                <span onClick={(e) => e.stopPropagation()}>
                  <EditOutlined
                    onClick={() => {
                      setEditingCategory(c);
                      form.setFieldsValue({
                        expenseCategoryName: c.expenseCategoryName,
                      });
                      setModalOpen(true);
                    }}
                    style={{ marginRight: 10, color: "#1890ff" }}
                  />
                  <Popconfirm
                    title="Delete this category?"
                    onConfirm={() => handleDelete(c.expenseCategoryId)}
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
          onClick={() => {
            setEditingCategory(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      <Modal
        title={editingCategory ? "Edit Expense Category" : "Add Expense Category"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={buttonLoading}
        okText={editingCategory ? "Update" : "Save"}
        cancelText="Cancel"
        okButtonProps={{ className: "custom-btn", style: { width: 80, height: 36 } }}
        cancelButtonProps={{ style: { width: 80, height: 36 } }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="expenseCategoryName"
            label="Expense Category Name"
            rules={[{ required: true, message: "Please enter category name" }]}
          >
            <Input />
          </Form.Item>
          {/* ✅ expenseCode field removed — sent automatically as lowercase of name */}
        </Form>
      </Modal>
    </>
  );
};

export default ExpenseCategorySelect;