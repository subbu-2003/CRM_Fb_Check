import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Spin } from "antd";
import { LoadingOutlined, PlusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import instance from "../Axios";
import { showErrorToast, showSuccessToast } from "./toastutils";

const DepartmentSelect = ({
  value,
  onChange,
  industryId,
  disabled,
  defaultLabel,
}) => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [form] = Form.useForm();
  const [saveLoading, setSaveLoading] = useState(false);
  const [optionsReady, setOptionsReady] = useState(false);


  /* ================= FETCH DEPARTMENTS ================= */
  const fetchDepartments = async () => {
    if (!industryId) return;
    setLoading(true);
    setOptionsReady(false);
    try {
      const res = await instance.get(`/Department/by-industry/${industryId}`);
      setDepartments(res.data || []);
    } catch (err) {
      console.error("Failed to load departments", err);
    } finally {
      setLoading(false);
      setOptionsReady(true);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, [industryId]);

  /* ================= SAVE DEPARTMENT ================= */
  const handleSaveDepartment = async () => {
    try {
      const values = await form.validateFields();
      setSaveLoading(true);

      const payload = {
        departmentId: editingDepartment ? editingDepartment.departmentId : 0,
        industryId: Number(industryId),
        departmentName: values.departmentName,
        departmentCode: values.departmentName.toUpperCase().replace(/\s+/g, "_"),
        isActive: true,
        createdDate: new Date().toISOString(),
      };

      let savedDepartmentId = null;

      if (editingDepartment) {
        await instance.put(
          `/Department?DepartmentId=${editingDepartment.departmentId}`,
          payload
        );
        savedDepartmentId = editingDepartment.departmentId;
        showSuccessToast("Department updated successfully");
      } else {
        const res = await instance.post("/Department", payload);
        savedDepartmentId =
          res.data?.departmentId ||
          res.data?.data?.departmentId ||
          res.data?.id ||
          res.data;
        showSuccessToast("Department added successfully");
      }

      setModalOpen(false);
      setEditingDepartment(null);
      form.resetFields();

      await fetchDepartments();

      if (savedDepartmentId) {
        onChange?.(savedDepartmentId);
      }
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data ||
        "Failed to save department";
      showErrorToast(errorMessage);
    } finally {
      setSaveLoading(false);
    }
  };

  /* ================= DELETE DEPARTMENT ================= */
  const handleDelete = async (departmentId) => {
    try {
      await instance.delete(`/Department/${departmentId}`);
      fetchDepartments();
      if (value === departmentId) onChange?.(undefined);
    } catch (err) {
      console.error("Failed to delete department", err);
    }
  };

  const hasDepartmentInList = departments.some(
    (d) => d.departmentId === value
  );
  const showFallback = value && defaultLabel && !hasDepartmentInList;

  return (
    <>
      {/* ================= SELECT ================= */}
      <Input.Group compact style={{ display: "flex" }}>
        {!optionsReady ? (
          <div
            style={{
              flex: 1,
              height: 32,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #d9d9d9",
              borderRadius: 6,
              background: "#fafafa",
            }}
          >
            <LoadingOutlined spin />
          </div>
        ) : (
          <Select
            placeholder="Select Department"
            value={value}
            style={{ flex: 1 }}
            disabled={disabled}
            allowClear
            loading={loading}
            onChange={onChange}
            notFoundContent={loading ? <LoadingOutlined spin /> : "No departments"}
            optionLabelProp="label"
          >
            {showFallback && (
              <Select.Option key={value} value={value} label={defaultLabel}>
                {defaultLabel}
              </Select.Option>
            )}

            {departments.map((d) => (
              <Select.Option
                key={d.departmentId}
                value={d.departmentId}
                label={d.departmentName}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    width: "100%",
                  }}
                >
                  <span style={{ flex: 1 }}>{d.departmentName}</span>
                </div>
              </Select.Option>
            ))}
          </Select>
        )}

        {/* ADD DEPARTMENT BUTTON */}
        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingDepartment(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      {/* ================= MODAL ================= */}
      <Modal
        title={editingDepartment ? "Edit Department" : "Add Department"}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingDepartment(null);
        }}
        onOk={handleSaveDepartment}
        confirmLoading={saveLoading}
        okText={editingDepartment ? "Update" : "Save"}
        okButtonProps={{ className: "custom-btn", style: { width: 80, height: 36 } }}
        cancelButtonProps={{ style: { width: 80, height: 36 } }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="Department Name"
            name="departmentName"
            rules={[{ required: true, message: "Department name is required" }]}
          >
            <Input placeholder="Enter department name" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default DepartmentSelect;