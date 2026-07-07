import { useEffect, useState, useRef } from "react";
import { Select, Button, Modal, Form, Input, Spin, Row, Col } from "antd";
import { LoadingOutlined, PlusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import instance from "../Axios";
import { showErrorToast, showSuccessToast } from "./toastutils";
import DepartmentSelect from "./DepartmentSelect";

const DesignationSelect = ({
  value,
  onChange,
  industryId,
  departmentId,
  disabled,
  defaultLabel,
}) => {
  const [designations, setDesignations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [optionsReady, setOptionsReady] = useState(false); // ✅ NEW
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDesignation, setEditingDesignation] = useState(null);
  const [form] = Form.useForm();
  const [saveLoading, setSaveLoading] = useState(false);

  const prevDepartmentIdRef = useRef(undefined);
  const isMountedRef = useRef(false);

  /* ================= FETCH DESIGNATIONS ================= */
  const fetchDesignations = async () => {
    if (!industryId) return;
    setLoading(true);
    setOptionsReady(false); // ✅ hide select while loading
    try {
      const res = await instance.get(`/Designation/by-industry/${industryId}`);
      const all = res.data || [];
      const filtered = departmentId
        ? all.filter((d) => d.departmentId === departmentId)
        : all;
      setDesignations(filtered);
    } catch (err) {
      console.error("Failed to load designations", err);
    } finally {
      setLoading(false);
      setOptionsReady(true); // ✅ show select only after options are loaded
    }
  };

  useEffect(() => {
    fetchDesignations();

    if (!isMountedRef.current) {
      isMountedRef.current = true;
      prevDepartmentIdRef.current = departmentId;
      return;
    }

    if (prevDepartmentIdRef.current !== departmentId) {
      onChange?.(undefined);
    }

    prevDepartmentIdRef.current = departmentId;
  }, [industryId, departmentId]);

  useEffect(() => {
    isMountedRef.current = false;
    prevDepartmentIdRef.current = undefined;
  }, [value === undefined && departmentId === undefined]);

  /* ================= SAVE DESIGNATION ================= */
  const handleSaveDesignation = async () => {
    try {
      const values = await form.validateFields();
      setSaveLoading(true);

      const payload = {
        designationId: editingDesignation ? editingDesignation.designationId : 0,
        industryId: Number(industryId),
        designationName: values.designationName,
        departmentId: values.departmentId,
        level: values.level,
        isActive: true,
      };

      let savedDesignationId = null;

      if (editingDesignation) {
        await instance.put(
          `/Designation?DesignationId=${editingDesignation.designationId}`,
          payload
        );
        savedDesignationId = editingDesignation.designationId;
        showSuccessToast("Designation updated successfully");
      } else {
        console.log(payload);
        const res = await instance.post("/Designation", payload);
        savedDesignationId =
          res.data?.designationId ||
          res.data?.data?.designationId ||
          res.data?.id ||
          res.data;
        showSuccessToast("Designation added successfully");
      }

      setModalOpen(false);
      setEditingDesignation(null);
      form.resetFields();
      await fetchDesignations();
      if (savedDesignationId) onChange?.(savedDesignationId);
    } 
    catch (err) {
  let errorMessage =
    err.response?.data?.error ||      // ✅ your API duplicate message
    err.response?.data?.message ||
    err.response?.data ||
    "Failed to save designation";

  showErrorToast(errorMessage);

  console.log(err.response);
}
 finally {
      setSaveLoading(false);
    }
  };

  /* ================= RENDER ================= */
  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        {/* ✅ Show spinner while options are loading, then show select */}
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
    placeholder="Select Designation"
    value={value}
    style={{ flex: 1 }}
    disabled={disabled || !departmentId}
    allowClear
    loading={loading}
    suffixIcon={loading ? <LoadingOutlined spin /> : null}  // 👈 here
    onChange={onChange}
    notFoundContent={
      !departmentId
        ? "Select a department first"
        : loading
        ? <LoadingOutlined spin />  // 👈 replace here also
        : "No designations"
    }
    optionLabelProp="label"
  >
    {designations.map((d) => (
      <Select.Option
        key={d.designationId}
        value={d.designationId}
        label={d.designationName}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{d.designationName}</span>
          <span style={{ fontSize: 11, color: "#888" }}>{d.level}</span>
        </div>
      </Select.Option>
    ))}
  </Select>
)}
        

        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          disabled={!departmentId}
          onClick={() => {
            setEditingDesignation(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      <Modal
        title={editingDesignation ? "Edit Designation" : "Add Designation"}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); setEditingDesignation(null); }}
        onOk={handleSaveDesignation}
        confirmLoading={saveLoading}
        okText={editingDesignation ? "Update" : "Save"}
        okButtonProps={{ className: "custom-btn" }}
      >
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                label="Department"
                name="departmentId"
                rules={[{ required: true, message: "Department is required" }]}
              >
                <DepartmentSelect industryId={industryId} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Level"
                name="level"
                rules={[{ required: true, message: "Level is required" }]}
              >
                <Select placeholder="Select level">
                  <Select.Option value="Junior">Junior</Select.Option>
                  <Select.Option value="Mid">Mid</Select.Option>
                  <Select.Option value="Senior">Senior</Select.Option>
                  <Select.Option value="Lead">Lead</Select.Option>
                  <Select.Option value="Manager">Manager</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                label="Designation Name"
                name="designationName"
                rules={[{ required: true, message: "Designation name is required" }]}
              >
                <Input placeholder="Enter designation name" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default DesignationSelect;