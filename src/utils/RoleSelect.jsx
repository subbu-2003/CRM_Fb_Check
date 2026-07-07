import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm, Spin } from "antd";
import {
  EditOutlined,
  DeleteOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import instance from "../Axios"; // adjust path if needed
import { showErrorToast, showSuccessToast } from "./toastutils";

const RoleSelect = ({
  value,
  onChange,
  industryId,
  disabled,
  defaultLabel, // ✅ New prop: shows role name immediately before roles load
}) => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form] = Form.useForm();
  const [saveLoading, setSaveLoading] = useState(false);

  /* ================= FETCH ROLES ================= */
  const fetchRoles = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/Role/by-industry/${industryId}`);
      setRoles(res.data || []);
    } catch (err) {
      console.error("Failed to load roles", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, [industryId]);

  /* ================= SAVE ROLE ================= */
 const handleSaveRole = async () => {
  try {
    const values = await form.validateFields();
    setSaveLoading(true);

    const payload = {
      roleId: editingRole ? editingRole.roleId : 0,
      industryId: Number(industryId),
      roleName: values.roleName,
      description: "",
      isActive: true,
      createdDate: new Date().toISOString(),
    };

    let savedRoleId = null;

    if (editingRole) {
      await instance.put(`/Role?RoleId=${editingRole.roleId}`, payload);
      savedRoleId = editingRole.roleId; // ← keep existing ID on edit
      showSuccessToast("Role updated successfully");
    } else {
      const res = await instance.post("/Role", payload);
      // ← grab new ID (try common response shapes)
      savedRoleId =
        res.data?.roleId      ||
        res.data?.data?.roleId ||
        res.data?.id          ||
        res.data;
      showSuccessToast("Role added successfully");
    }

    setModalOpen(false);
    setEditingRole(null);
    form.resetFields();

    await fetchRoles(); // refresh list first

    // ← auto-select the newly created / edited role
    if (savedRoleId) {
      onChange?.(savedRoleId);
    }

  } catch (err) {
    const errorMessage =
      err.response?.data?.message ||
      err.response?.data ||
      "Failed to save role";
    showErrorToast(errorMessage);
  } finally {
    setSaveLoading(false);
  }
};

  /* ================= DELETE ROLE ================= */
  const handleDelete = async (roleId) => {
    try {
      await instance.delete(`/Role/${roleId}`);
      fetchRoles();
      if (value === roleId) onChange?.(undefined);
    } catch (err) {
      console.error("Failed to delete role", err);
    }
  };

  // ✅ Build the options list:
  // While loading and we have a defaultLabel, inject a temporary option
  // so the Select shows the role name instead of the raw ID.
  const hasRoleInList = roles.some((r) => r.roleId === value);
  const showFallback = value && defaultLabel && !hasRoleInList;

  return (
    <>
      {/* ================= SELECT ================= */}
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          placeholder="Select Role"
          value={value}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          onChange={onChange}
          notFoundContent={loading ? <Spin size="small" /> : "No roles"}
          optionLabelProp="label"
        >
          {/* ✅ Fallback option: shown when roles haven't loaded yet
              but we already know the role name from the API response */}
          {showFallback && (
            <Select.Option key={value} value={value} label={defaultLabel}>
              {defaultLabel}
            </Select.Option>
          )}

          {roles.map((r) => (
            <Select.Option key={r.roleId} value={r.roleId} label={r.roleName}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                }}
              >
                <span style={{ flex: 1 }}>{r.roleName}</span>
                <span
                  style={{ display: "flex", alignItems: "center", gap: 12 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Edit/Delete icons can be uncommented here if needed */}
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        {/* ADD ROLE BUTTON */}
        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingRole(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      {/* ================= MODAL ================= */}
      <Modal
        title={editingRole ? "Edit Role" : "Add Role"}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingRole(null);
        }}
        onOk={handleSaveRole}
        confirmLoading={saveLoading}
        okText={editingRole ? "Update" : "Save"}
        okButtonProps={{ className: "custom-btn" }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="Role Name"
            name="roleName"
            rules={[{ required: true, message: "Role name is required" }]}
          >
            <Input placeholder="Enter role name" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default RoleSelect;