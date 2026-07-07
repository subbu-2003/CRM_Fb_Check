import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const LeadStatusSelect = ({ value, onChange, industryId, disabled }) => {
  const [statuses, setStatuses] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [form] = Form.useForm();
  const [buttonLoading, setButtonLoading] = useState(false);
  const employeeId = localStorage.getItem("employeeId");


  const fetchStatuses = async () => {
    try {
      const res = await instance.get(
        `/LeadStatus/industry/${industryId}`
      );
      setStatuses(res.data || []);
    } catch {
      // showErrorToast("Failed to load statuses");
    }
  };

  useEffect(() => {
    fetchStatuses();
  }, [industryId]);

 const handleSave = async () => {
  try {
    const values = await form.validateFields();
    setButtonLoading(true); // ✅ start loading

    const payload = {
      leadStatusId: editingStatus?.leadStatusId || 0,
      industryId,
      leadStatusName: values.leadStatusName,
      isActive: true,
      createdBy: employeeId,
      modifiedBy: employeeId,
    };

    if (editingStatus) {
      await instance.put("/LeadStatus", payload);
      showSuccessToast("Status updated");
    } else {
      await instance.post("/LeadStatus", payload);
      showSuccessToast("Status added");
    }

    setModalOpen(false);
    setEditingStatus(null);
    form.resetFields();
    fetchStatuses();

  } catch {
    showErrorToast("Save failed");
  } finally {
    setButtonLoading(false); // ✅ stop loading
  }
};

  const handleDelete = async (id) => {
    try {
      await instance.delete(`/LeadStatus/${id}`);
      showSuccessToast("Deleted successfully");
      fetchStatuses();
      if (value === id) onChange?.(undefined);
    } catch(err) {
      console.log(err)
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
  showSearch
  allowClear
  placeholder="Select Lead Status"
  optionLabelProp="label"
  optionFilterProp="label"
  filterOption={(input, option) =>
    option?.label?.toLowerCase().includes(input.toLowerCase())
  }
  disabled={disabled}
>
  {statuses.map((s) => (
    <Select.Option
      key={s.leadStatusId}
      value={s.leadStatusId}
      label={s.leadStatusName}
    >
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{s.leadStatusName}</span>

        {/* Prevent dropdown close when clicking icons */}
        <span onClick={(e) => e.stopPropagation()}>
          <EditOutlined
            onClick={() => {
              setEditingStatus(s);
              form.setFieldsValue({ leadStatusName: s.leadStatusName });
              setModalOpen(true);
            }}
            style={{ marginRight: 10 }}
          />

          <Popconfirm
            title="Are you sure to delete?"
            onConfirm={() => handleDelete(s.leadStatusId)}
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
            setEditingStatus(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

     <Modal
  title={editingStatus ? "Edit Lead Status" : "Add Lead Status"}
  open={modalOpen}
  onCancel={() => setModalOpen(false)}
  onOk={handleSave}
  confirmLoading={buttonLoading}   // ✅ loading spinner
  okText={editingStatus ? "Update" : "Save"}
  cancelText="Cancel"
  okButtonProps={{ className: "custom-btn" }}       // ✅ class
  cancelButtonProps={{ className: "custom-btn" }}   // ✅ class
>

        <Form form={form} layout="vertical">
          <Form.Item
            name="leadStatusName"
            label="Status Name"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default LeadStatusSelect;
