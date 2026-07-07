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
  EditOutlined,
  DeleteOutlined,
  PlusCircleOutlined,
  LoadingOutlined,
  DownOutlined,
} from "@ant-design/icons";

import instance from "../../Axios";

import {
  showSuccessToast,
  showErrorToast,
} from "../../utils/toastutils";

const PaymentModeSelect = ({
  value,
  onChange,
  industryId,
  disabled,
}) => {
  const [paymentModes, setPaymentModes] = useState([]);
  const [loading, setLoading]           = useState(false);
  const [optionsReady, setOptionsReady] = useState(false); // ✅ tracks when options are in DOM

  const [modalOpen, setModalOpen]                 = useState(false);
  const [editingPaymentMode, setEditingPaymentMode] = useState(null);
  const [buttonLoading, setButtonLoading]         = useState(false);

  const [form] = Form.useForm();

  /* ================= FETCH PAYMENT MODES ================= */
  const fetchPaymentModes = async () => {
    if (!industryId) return;

    setLoading(true);
    setOptionsReady(false); // ✅ reset ready state on every fetch

    try {
      const res = await instance.get(
        `/PaymentMode/industry/${industryId}`
      );
      setPaymentModes(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setOptionsReady(true); // ✅ options are now in DOM — safe to show value
    }
  };

  useEffect(() => {
    fetchPaymentModes();
  }, [industryId]);

  /* ================= SAVE ================= */
  const handleSave = async () => {
    try {
      const values = await form.validateFields();

      setButtonLoading(true);

      const payload = {
        industryId: Number(industryId),
        paymentName: values.paymentName.trim(),
      };

      let savedId = null;

      /* ================= UPDATE ================= */
      if (editingPaymentMode) {
        await instance.put(`/PaymentMode`, {
          ...payload,
          paymentId: editingPaymentMode.paymentId,
        });

        savedId = editingPaymentMode.paymentId;

        showSuccessToast("Payment Mode updated successfully!");
      }

      /* ================= ADD ================= */
      else {
        const res = await instance.post(`/PaymentMode`, payload);

        savedId =
          res.data?.paymentId ||
          res.data?.id ||
          res.data;

        showSuccessToast("Payment Mode added successfully!");
      }

      setModalOpen(false);
      setEditingPaymentMode(null);
      form.resetFields();

      await fetchPaymentModes();

      /* ================= AUTO SELECT ================= */
      if (savedId) {
        onChange?.(savedId);
      }
    } catch (err) {
      console.error(err);

      const apiMessage =
        err?.response?.data?.message || err?.response?.data;

      showErrorToast(apiMessage || "Failed to save Payment Mode");
    } finally {
      setButtonLoading(false);
    }
  };

  /* ================= DELETE ================= */
  const handleDelete = async (id) => {
    try {
      await instance.delete(`/PaymentMode/${id}`);

      showSuccessToast("Payment Mode deleted successfully!");

      fetchPaymentModes();

      if (value === id) {
        onChange?.(undefined);
      }
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to delete Payment Mode");
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          // ✅ Suppress value until options are loaded — prevents raw ID flash
          value={optionsReady ? value : undefined}
          onChange={onChange}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          showSearch
          placeholder="Select Payment Mode"
          optionLabelProp="label"
          optionFilterProp="label"
          // ✅ LoadingOutlined while fetching, DownOutlined when ready
          suffixIcon={
            loading ? (
              <LoadingOutlined spin style={{ color: "#1890ff" }} />
            ) : (
              <DownOutlined />
            )
          }
          // ✅ Spinner inside dropdown while loading
          notFoundContent={
            loading ? (
              <div style={{ textAlign: "center", padding: "8px 0" }}>
                <Spin
                  indicator={<LoadingOutlined spin />}
                  size="small"
                />
              </div>
            ) : (
              "No data"
            )
          }
          filterOption={(input, option) =>
            option?.label?.toLowerCase().includes(input.toLowerCase())
          }
        >
          {paymentModes.map((item) => (
            <Select.Option
              key={item.paymentId}
              value={item.paymentId}
              label={item.paymentName}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>{item.paymentName}</span>

                <span onClick={(e) => e.stopPropagation()}>
                  {/* ================= EDIT ================= */}
                  <EditOutlined
                    onClick={() => {
                      setEditingPaymentMode(item);
                      form.setFieldsValue({
                        paymentName: item.paymentName,
                      });
                      setModalOpen(true);
                    }}
                    style={{ marginRight: 10, color: "#1890ff" }}
                  />

                  {/* ================= DELETE ================= */}
                  <Popconfirm
                    title="Delete this Payment Mode?"
                    onConfirm={() => handleDelete(item.paymentId)}
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm>
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        {/* ================= ADD BUTTON ================= */}
        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingPaymentMode(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      {/* ================= MODAL ================= */}
      <Modal
        title={editingPaymentMode ? "Edit Payment Mode" : "Add Payment Mode"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={buttonLoading}
        okText={editingPaymentMode ? "Update" : "Save"}
        cancelText="Cancel"
        okButtonProps={{ className: "custom-btn" }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="paymentName"
            label="Payment Mode"
            rules={[
              {
                required: true,
                message: "Please enter Payment Mode",
              },
            ]}
          >
            <Input placeholder="Enter payment mode" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default PaymentModeSelect;