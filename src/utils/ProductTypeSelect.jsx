import { useEffect, useState } from "react";
import {
  Select,
  Button,
  Modal,
  Form,
  Input,
  Popconfirm,
  Spin,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import instance from "../Axios";

const ProductTypeSelect = ({ value, onChange, disabled }) => {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  /* ================= FETCH ALL ================= */
  const fetchProductTypes = async () => {
    setLoading(true);
    try {
      const res = await instance.get("/ProductType");
      setTypes(res.data || []);
    } catch (err) {
      console.error("Failed to load product types", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductTypes();
  }, []);

  /* ================= GET BY ID ================= */
  const getProductTypeById = async (id) => {
    try {
      const res = await instance.get(`/ProductType/${id}`);
      return res.data;
    } catch (err) {
      console.error("Failed to fetch product type", err);
      return null;
    }
  };

  /* ================= SAVE ================= */
  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);

    try {
      if (editingType) {
        await instance.put("/ProductType", {
          productTypeId: editingType.productTypeId,
          productTypeName: values.productTypeName,
          modifiedBy: localStorage.getItem("employeeId") || "admin",
        });
      } else {
        await instance.post("/ProductType", {
          productTypeName: values.productTypeName,
          createdBy: localStorage.getItem("employeeId") || "admin",
        });
      }

      setModalOpen(false);
      setEditingType(null);
      form.resetFields();
      fetchProductTypes();
    } catch (err) {
      console.error("Failed to save product type", err);
    } finally {
      setSaving(false);
    }
  };

  /* ================= DELETE ================= */
  const handleDelete = async (id) => {
    setSaving(true);
    try {
      await instance.delete(`/ProductType/${id}`);
      fetchProductTypes();

      if (value === id) {
        onChange?.(undefined);
      }
    } catch (err) {
      console.error("Failed to delete product type", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          placeholder="Select item type"
          value={value}
          style={{ flex: 1 }}
          disabled={disabled || loading}
          allowClear
          loading={loading}
          onChange={onChange}
          showSearch
          optionLabelProp="label"
          optionFilterProp="label"
          notFoundContent={loading ? <Spin size="small" /> : "No data"}
        >
          {types.map((type) => (
            <Select.Option
              key={type.productTypeId}
              value={type.productTypeId}
              label={type.productTypeName}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                }}
              >
                <span style={{ flex: 1 }}>
                  {type.productTypeName}
                </span>

                <span
                  style={{ display: "flex", gap: 12 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Edit */}
                  {/* <EditOutlined
                    style={{ color: "#1890ff" }}
                    onClick={async () => {
                      const data = await getProductTypeById(
                        type.productTypeId
                      );

                      if (data) {
                        setEditingType(data);
                        form.setFieldsValue(data);
                        setModalOpen(true);
                      }
                    }}
                  /> */}

                  {/* Delete */}
                  {/* <Popconfirm
                    title="Delete this product type?"
                    onConfirm={() =>
                      handleDelete(type.productTypeId)
                    }
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm> */}
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        {/* <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          className="custom-btn"
          onClick={() => {
            setEditingType(null);
            form.resetFields();
            setModalOpen(true);
          }}
        /> */}
      </Input.Group>

      <Modal
        title={editingType ? "Edit Item Type" : "Add Item Type"}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingType(null);
        }}
        confirmLoading={saving}
        onOk={handleSave}
        okText={editingType ? "Update" : "Save"}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="productTypeName"
            label="Item Type Name"
            rules={[
              { required: true, message: "Please enter name" },
            ]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default ProductTypeSelect;