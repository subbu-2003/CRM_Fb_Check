import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const LeadSourceSelect = ({ value, onChange, industryId, disabled }) => {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState(null);
  const [form] = Form.useForm();
  const [buttonLoading, setButtonLoading] = useState(false);
    const employeeId = localStorage.getItem("employeeId");


  const fetchSources = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/LeadSource`, { params: { industryId } });
      setSources(res.data || []);
    } catch {
      // showErrorToast("Failed to load lead sources");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, [industryId]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      const payload = {
        leadSourceId: editingSource?.leadSourceId || 0,
        industryId,
        leadSourceName: values.leadSourceName,
        isActive: true,
        createdBy: employeeId,
        modifiedBy: employeeId,
      };

      let savedId = null;

      if (editingSource) {
        await instance.put("/LeadSource", payload);
        savedId = editingSource.leadSourceId; // ← keep existing ID on edit
        showSuccessToast("Lead source updated");
      } else {
        const res = await instance.post("/LeadSource", payload);
        // ← grab new ID from response (try common shapes)
        savedId =
          res.data?.leadSourceId ||
          res.data?.id           ||
          res.data;
        showSuccessToast("Lead source added");
      }

      setModalOpen(false);
      setEditingSource(null);
      form.resetFields();

      await fetchSources(); // refresh list first

      // ← auto-select the newly created / edited source
      if (savedId) {
        onChange?.(savedId);
      }

    } catch {
      showErrorToast("Failed to save lead source");
    } finally {
      setButtonLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await instance.delete(`/LeadSource/${id}`);
      showSuccessToast("Lead source deleted");
      fetchSources();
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
          onChange={onChange}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          showSearch
          placeholder="Select Lead Source"
          optionLabelProp="label"
          optionFilterProp="label"
          filterOption={(input, option) =>
            option?.label?.toLowerCase().includes(input.toLowerCase())
          }
        >
          {sources.map((s) => (
            <Select.Option
              key={s.leadSourceId}
              value={s.leadSourceId}
              label={s.leadSourceName}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{s.leadSourceName}</span>
                <span onClick={(e) => e.stopPropagation()}>
                  <EditOutlined
                    onClick={() => {
                      setEditingSource(s);
                      form.setFieldsValue({ leadSourceName: s.leadSourceName });
                      setModalOpen(true);
                    }}
                    style={{ marginRight: 10, color: "#1890ff" }}
                  />
                  <Popconfirm
                    title="Delete this source?"
                    onConfirm={() => handleDelete(s.leadSourceId)}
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
            setEditingSource(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      <Modal
          title={editingSource ? "Edit Lead Source" : "Add Lead Source"}
          open={modalOpen}
          onCancel={() => {
            setModalOpen(false);
            setEditingSource(null);
            form.resetFields();
          }}
          onOk={handleSave}
          confirmLoading={buttonLoading}
          okText={editingSource ? "Update" : "Save"}
          cancelText="Cancel"
          okButtonProps={{
            className: "custom-btn",
          }}
          cancelButtonProps={{
            type: "default",  
          }}
        >
        <Form form={form} layout="vertical">
          <Form.Item
            name="leadSourceName"
            label="Lead Source Name"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default LeadSourceSelect;