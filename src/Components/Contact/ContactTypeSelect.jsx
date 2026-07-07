import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm,Spin } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, PlusCircleOutlined} from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const ContactTypeSelect = ({ value, onChange, industryId, disabled ,existingTypes,hidePlusButton = false  }) => {
  const [types, setTypes] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [form] = Form.useForm();
  const [buttonLoading, setButtonLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const employeeId = localStorage.getItem("employeeId");

  /* ---------------- FETCH CONTACT TYPES ---------------- */
  const fetchTypes = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/ContactType/by-industry/${industryId}`
      );
      setTypes(res.data || []);
    } catch {
      showErrorToast("Failed to load contact types");
    }
      finally { 
        setLoading(false);
      }
  };

 useEffect(() => {
    // ✅ If parent passed types, use them directly — no API call needed
    if (existingTypes?.length > 0) {
      // Normalize: contactTypeName → typeName
      setTypes(
        existingTypes.map((t) => ({
          contactTypeId: t.contactTypeId,
          typeName: t.typeName, // ✅ fix field name mismatch
        }))
      );
    } else if (industryId) {
      fetchTypes(); // fallback
    }
  }, [industryId, existingTypes]);

  /* ---------------- SAVE (ADD / UPDATE) ---------------- */
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

       const typeCode = values.typeName.toLowerCase().replace(/\s+/g, "_");

      if (editingType) {
        // UPDATE
        const payload = {
          typeName: values.typeName,
          typeCode: typeCode,
          isActive: true,
          modifiedBy: employeeId,
        };

        await instance.put(
          `/ContactType/${editingType.contactTypeId}`,
          payload
        );

        showSuccessToast("Contact type updated");
      } else {
        // ADD
        const payload = {
          industryId,
          typeName: values.typeName,
          typeCode: typeCode,
          isActive: true,
          createdBy: employeeId,
        };

        await instance.post("/ContactType", payload);

        showSuccessToast("Contact type added");
      }

      setModalOpen(false);
      setEditingType(null);
      form.resetFields();
      fetchTypes();
    } catch {
      showErrorToast("Save failed");
    } finally {
      setButtonLoading(false);
    }
  };

  /* ---------------- DELETE ---------------- */
  const handleDelete = async (id) => {
    try {
      await instance.delete(`/ContactType/${id}`);
      showSuccessToast("Deleted successfully");
      fetchTypes();

      if (value === id) onChange?.(undefined);
    } catch {
      showErrorToast("Delete failed");
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          value={value}
          showSearch
          onChange={onChange}
          loading={loading} 
          style={{ flex: 1 }}
          disabled={disabled}
          optionLabelProp="label"
          
          
          filterOption={(input, option) =>
    option?.label?.toLowerCase().includes(input.toLowerCase())
  }
   dropdownRender={(menu) =>
    loading ? (
      <div style={{ display: "flex", justifyContent: "center", padding: "12px 0" }}>
        <Spin size="small" />
      </div>
    ) : (
      menu
    )
  }
        >
          {types.map((t) => (
            <Select.Option
              key={t.contactTypeId}
              value={t.contactTypeId}
              label={t.typeName}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t.typeName}</span>

                {/* <span onClick={(e) => e.stopPropagation()}>
                  <EditOutlined
                    onClick={() => {
                      setEditingType(t);
                      form.setFieldsValue({
                        typeName: t.typeName,
                        typeCode: t.typeCode,
                      });
                      setModalOpen(true);
                    }}
                    style={{ marginRight: 10 }}
                  />

                  <Popconfirm
                    title="Delete?"
                    onConfirm={() =>
                      handleDelete(t.contactTypeId)
                    }
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm>
                </span> */}
              </div>
            </Select.Option>
          ))}
        </Select>
 {!hidePlusButton && ( 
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
 )}
      </Input.Group>

      {/* ---------------- MODAL ---------------- */}
      <Modal
        title={editingType ? "Edit Contact Type" : "Add Contact Type"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={buttonLoading}
        okText={editingType ? "Update" : "Save"}
        cancelText="Cancel"
        okButtonProps={{ className: "custom-btn" }}
        cancelButtonProps={{ className: "custom-btn" }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="typeName"
            label="Type Name"
            rules={[{ required: true, message: "Please enter type name" }]}
          >
            <Input />
          </Form.Item>

          {/* <Form.Item
            name="typeCode"
            label="Type Code"
            rules={[{ required: true, message: "Please enter type code" }]}
          >
            <Input />
          </Form.Item> */}
        </Form>
      </Modal>
    </>
  );
};

export default ContactTypeSelect;
