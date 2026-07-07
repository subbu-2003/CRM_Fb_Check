import { useEffect, useState } from "react";
import { Select, Button, Modal, Form, Input, Popconfirm, Spin } from "antd";
import { EditOutlined, DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import instance from "../Axios";
import { showSuccessToast } from "./toastutils";

/**
 * UnitSelect
 *
 * Two modes:
 *  1. STANDALONE  — no `externalUnits` prop → fetches its own data internally
 *  2. CONTROLLED  — `externalUnits` provided → uses that list, calls `onUnitsChange`
 *                   after any mutation so the parent can refresh
 */
const UnitSelect = ({
  value,
  onChange,
  industryId,
  disabled,
  externalUnits,   // ← parent passes its units array
  onUnitsChange,   
  hideActions = false, // ← parent passes a stable callback to refresh its units
}) => {
  const isControlled = Array.isArray(externalUnits);

  const [internalUnits, setInternalUnits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [form] = Form.useForm();

  const memberId = localStorage.getItem("memberId") || 0;

  // The list shown in the dropdown
  const units = isControlled ? externalUnits : internalUnits;

  /* ================= FETCH (only in standalone mode) ================= */
  const fetchUnits = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      const res = await instance.get(`/Unit/GetAll`);
      const data = res.data || [];
      if (isControlled) {
        onUnitsChange?.(data); // tell parent to update its state
      } else {
        setInternalUnits(data);
      }
    } catch (err) {
      console.error("Failed to fetch units", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // In controlled mode the parent already fetched; skip internal fetch
    if (isControlled) return;
    fetchUnits();
  }, [industryId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ================= SAVE ================= */
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setConfirmLoading(true);

      const unitCode = values.unitName.trim().toLowerCase().replace(/\s+/g, "_");

      if (editingUnit) {
        await instance.put(`/Unit/${editingUnit.unitId}`, {
          unitId: editingUnit.unitId,
          unitName: values.unitName.trim(),
          unitCode,
          industryId: Number(industryId),
          isActive: true,
          modifiedBy: String(memberId),
        });
        showSuccessToast("Unit updated successfully");
      } else {
        await instance.post("/Unit", {
          unitName: values.unitName.trim(),
          unitCode,
          industryId: Number(industryId),
          isActive: true,
          createdBy: String(memberId),
        });
        showSuccessToast("Unit added successfully");
      }

      setModalOpen(false);
      setEditingUnit(null);
      form.resetFields();
      fetchUnits(); // refresh after mutation
    } 
    catch (err) {
  if (err?.errorFields) return;

  const data = err?.response?.data;
  console.log(data);

  if (data?.error) {
    form.setFields([
      {
        name: "unitName",
        errors: [data.error],
      },
    ]);
    return;
  }
}
    finally {
      setConfirmLoading(false);
    }
  };

  /* ================= DELETE ================= */
  const handleDelete = async (unitId) => {
    try {
      await instance.delete(`/Unit/${unitId}`);
      fetchUnits();
      if (value === unitId) onChange?.(undefined);
    } catch (err) {
      console.error("Failed to delete unit", err);
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder="Select Unit"
          loading={loading}
          dropdownMatchSelectWidth={false}
          dropdownStyle={{ width: 100 }}
          allowClear
          showSearch
          optionLabelProp="label"
          optionFilterProp="label"
          style={{ flex: 1 }}
          notFoundContent={loading ? <Spin size="small" /> : "No units"}
        >
          {units.map((u) => (
            <Select.Option key={u.unitId} value={u.unitId} label={u.unitName}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{u.unitName}</span>
               {!hideActions && (
  <span
    onClick={(e) => e.stopPropagation()}
    style={{ display: "flex", gap: 10 }}
  >
    <EditOutlined
      style={{ color: "#1890ff" }}
      onClick={() => {
    setEditingUnit(u);
    form.setFieldsValue({ unitName: u.unitName, unitCode: u.unitCode });
    setModalOpen(true);
  }}
    />
    <Popconfirm
      title="Delete this brand?"
      onConfirm={() => handleDelete(b.brandId)}
    >
      <DeleteOutlined style={{ color: "red" }} />
    </Popconfirm>
  </span>
)}
              </div>
            </Select.Option>
          ))}
        </Select>

        {/* <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          disabled={!industryId}
          onClick={() => {
            setEditingUnit(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        /> */}
      </Input.Group>

      <Modal
        title={editingUnit ? "Edit Unit" : "Add Unit"}
        open={modalOpen}
        onOk={handleSave}
        confirmLoading={confirmLoading}
        okText={editingUnit ? "Update" : "Save"}
        cancelText="Cancel"
        onCancel={() => {
          setModalOpen(false);
          setEditingUnit(null);
          form.resetFields();
        }}
        okButtonProps={{ className: "custom-btn" }}
        cancelButtonProps={{ className: "custom-btn", type:'primary' }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="unitName"
            label="Unit Name"
            rules={[{ required: true, message: "Please enter unit name" }]}
          >
            <Input placeholder="Enter unit name" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default UnitSelect;