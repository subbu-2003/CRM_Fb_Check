import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm, Spin } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const ProjectRoleSelect = ({
  value,
  onChange,
  disabled,
  hidePlusButton = false,
}) => {
  const [roles, setRoles] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);

  const industryId = Number(localStorage.getItem("industryId"));
  const employeeId = Number(localStorage.getItem("employeeId"));

  /* ---------------- FETCH ROLES ---------------- */
  const fetchRoles = async () => {
    try {
      setLoading(true);
      const res = await instance.get(`/ProjectRole/industry/${industryId}`);
      setRoles(res.data || []);
    } catch {
      showErrorToast("Failed to load project roles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  /* ---------------- SAVE ROLE ---------------- */
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      if (editingRole) {
        const payload = {
          roleName: values.roleName,
          modifiedBy: employeeId,
          isActive: true,
        };
        await instance.put(`/ProjectRole/${editingRole.projectRoleId}`, payload);
        showSuccessToast("Project role updated");

        setModalOpen(false);
        setEditingRole(null);
        form.resetFields();
        fetchRoles();

      } else {
        const payload = {
          industryId: industryId,
          roleName: values.roleName,
          createdBy: employeeId,
        };

        const res = await instance.post("/ProjectRole", payload);
        console.log("POST response:", res.data); 
        showSuccessToast("Project role added");

        await fetchRoles(); // refresh list first

        // Auto-select the newly added role
       const newId = res.data?.data;
        if (newId) onChange?.(newId);

        setModalOpen(false);
        setEditingRole(null);
        form.resetFields();
      }

    } 

    catch (err) {
  const message =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    "Save failed";

  console.log("API ERROR:", message);
  showErrorToast(message);
}
    finally {
      setButtonLoading(false);
    }
  };

  /* ---------------- DELETE ROLE ---------------- */
  const handleDelete = async (id) => {
    try {
      await instance.delete(`/ProjectRole/${id}`);
      showSuccessToast("Deleted successfully");
      fetchRoles();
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
          allowClear
          showSearch
          placeholder="Select Role"
          onChange={onChange}
          disabled={disabled}
          loading={loading}
          optionLabelProp="label"
          style={{ flex: 1, minWidth: "20px" }} 
          dropdownStyle={{ width: 240 }}   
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
          {roles.map((r) => (
            <Select.Option
              key={r.projectRoleId}
              value={r.projectRoleId}
              label={r.roleName}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{r.roleName}</span>
                <span onClick={(e) => e.stopPropagation()}>
                  <EditOutlined
                    onClick={() => {
                      setEditingRole(r);
                      form.setFieldsValue({ roleName: r.roleName });
                      setModalOpen(true);

                    }}
                    className="btn-edit"
                    style={{ marginRight: 10 }}
                  />
                  <Popconfirm
                    title="Delete role?"
                    onConfirm={() => handleDelete(r.projectRoleId)}
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm>
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        {!hidePlusButton && (
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            className="custom-btn"
            onClick={() => {
              setEditingRole(null);
              form.resetFields();
              setModalOpen(true);
            }}
          />
        )}
      </Input.Group>

      <Modal
        title={editingRole ? "Edit Project Role" : "Add Project Role"}
        open={modalOpen}
        width={350}
        onCancel={() => {
          setModalOpen(false);
          setEditingRole(null);
          form.resetFields();
        }}
        onOk={handleSave}
        confirmLoading={buttonLoading}
        okText={editingRole ? "Update" : "Save"}
        cancelText="Cancel"
        okButtonProps={{ className: "custom-btn" }}
        cancelButtonProps={{ className: "custom-btn", type: "primary" }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="roleName"
            label="Role Name"
            rules={[{ required: true, message: "Please enter role name" }]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default ProjectRoleSelect;