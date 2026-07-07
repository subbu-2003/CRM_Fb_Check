import { useEffect, useState } from "react";
import {
  Select,
  Button,
  Modal,
  Form,
  Input,
  Switch,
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

const ContactTypeSelect = ({
  value,
  onChange,
  industryId,
  disabled,
}) => {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [form] = Form.useForm();

  /* ================= FETCH TYPES ================= */
  const fetchTypes = async () => {
    if (!industryId) {
      setTypes([]);
      return;
    }

    setLoading(true);
    try {
      const res = await instance.get(
        `/ContactType/by-industry/${industryId}`
      );

      setTypes(res.data || []);
    } catch (err) {
      console.error("Failed to load contact types", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTypes();
  }, [industryId]);

  /* ================= SAVE (CREATE / UPDATE) ================= */
  const handleSave = async () => {
    const values = await form.validateFields();

    const payload = {
      industryId: Number(industryId),
      typeName: values.typeName,
      typeCode: values.typeCode,
      isActive: values.isActive ?? true,
    };

    try {
      if (editingType) {
        await instance.put(
          `/ContactType/${editingType.contactTypeId}`,
          {
            ...payload,
            modifiedBy:
              localStorage.getItem("employeeId") || "admin",
          }
        );
      } else {
        await instance.post("/ContactType", {
          ...payload,
          createdBy:
            localStorage.getItem("employeeId") || "admin",
        });
      }

      setModalOpen(false);
      setEditingType(null);
      form.resetFields();
      fetchTypes();
    } catch (err) {
      console.error(
        "Failed to save contact type",
        err.response?.data || err
      );
    }
  };

  /* ================= DELETE ================= */
  const handleDelete = async (id) => {
    try {
      await instance.delete(`/ContactType/${id}`);
      fetchTypes();

      if (value === id) {
        onChange?.(undefined);
      }
    } catch (err) {
      console.error("Failed to delete contact type", err);
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          placeholder="Select Contact Type"
          value={value}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          onChange={onChange}
          showSearch
          optionLabelProp="label"
          optionFilterProp="label"
          notFoundContent={
            loading ? <Spin size="small" /> : "No contact types"
          }
        >
          {types.map((type) => (
            <Select.Option
              key={type.contactTypeId}
              value={type.contactTypeId}
              label={type.typeName}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>{type.typeName}</span>

                <span
                  style={{ display: "flex", gap: 10 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* <EditOutlined
                    style={{ color: "#1890ff" }}
                    onClick={() => {
                      setEditingType(type);
                      form.setFieldsValue(type);
                      setModalOpen(true);
                    }}
                  />

                  <Popconfirm
                    title="Delete this contact type?"
                    onConfirm={() =>
                      handleDelete(type.contactTypeId)
                    }
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm> */}
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingType(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      {/* ================= MODAL ================= */}
      <Modal
        title={
          editingType
            ? "Edit Contact Type"
            : "Add Contact Type"
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingType(null);
        }}
        onOk={handleSave}
        okText={editingType ? "Update" : "Save"}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item
                name="typeName"
                label="Type Name"
                rules={[
                  { required: true, message: "Enter name" },
                ]}
              >
                <Input />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item
                name="typeCode"
                label="Type Code"
                rules={[
                  { required: true, message: "Enter code" },
                ]}
              >
                <Input />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item
                name="isActive"
                label="Active"
                valuePropName="checked"
                initialValue={true}
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default ContactTypeSelect;
