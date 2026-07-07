import React, { useEffect, useState } from "react";
import { Space, Modal, Form, Input, Row, Col, Button as AntdButton, Popconfirm } from "antd";
import { EditOutlined, CreditCardOutlined, DeleteOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { Switch } from "antd";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const PaymentStatus = () => {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH ================= */
  const fetchPaymentStatus = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/SalesOrderPaymentStatus/industry/${IndustryId}`
      );
      const data = Array.isArray(res.data)
        ? res.data
        : res.data?.data || [];
      setStatuses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentStatus();
  }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      if (editingStatus) {
        // PUT /api/SalesOrderPaymentStatus
        await instance.put(`/SalesOrderPaymentStatus`, {
          paymentId: editingStatus.paymentId || editingStatus.salesOrderPaymentStatusId,
          industryId: Number(IndustryId),
          paymentName: values.paymentStatusName.trim(),
          isActive: true,
          modifiedBy: Number(memberId || 0),
        });
        showSuccessToast("Payment Status updated successfully!");
      } else {
        // POST /api/SalesOrderPaymentStatus
        await instance.post(`/SalesOrderPaymentStatus`, {
          industryId: Number(IndustryId),
          paymentName: values.paymentStatusName.trim(),
          createdBy: Number(memberId || 0),
        });
        showSuccessToast("Payment Status added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingStatus(null);
      fetchPaymentStatus();
    } catch (err) {
      console.error(err);
    } finally {
      setButtonLoading(false);
    }
  };

/* ================= TOGGLE ACTIVE ================= */
const handleToggleActive = async (record, checked) => {
  try {
    setLoading(true);

    const id =
      record.paymentId || record.salesOrderPaymentStatusId;

    await instance.delete(
      `/SalesOrderPaymentStatus/${id}`,
      {
        params: {
          isActive: checked ? 1 : 0,
        },
      }
    );

    showSuccessToast(
      checked
        ? "Payment Status activated successfully!"
        : "Payment Status deactivated successfully!"
    );

    await fetchPaymentStatus(); // refresh from backend
  } catch (err) {
    const errorMessage =
      err?.response?.data?.message ||
      err?.response?.data ||
      "Cannot update this record.";

    showErrorToast(errorMessage);
  } finally {
    setLoading(false);
  }
};

  /* ================= EDIT ================= */
  const handleEdit = (record) => {
    setEditingStatus(record);
    form.setFieldsValue({
      paymentStatusName: record.paymentName,
    });
    setShowModal(true);
  };

  /* ================= CANCEL ================= */
  const handleCancel = () => {
    form.resetFields();
    setEditingStatus(null);
    setShowModal(false);
  };

  /* ================= SEARCH ================= */
  const filteredData = statuses.filter((item) =>
    item.paymentName
      ?.toLowerCase()
      .includes(searchText.toLowerCase())
  );

  /* ================= TABLE ================= */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Payment Status",
      dataIndex: "paymentName",
      key: "paymentName",
    },
     {
    title: "Active",
    dataIndex: "isActive",
    key: "isActive",
    width: 100,
    render: (value, record) => (
      <Switch
        checked={value}
        onChange={(checked) =>
          handleToggleActive(record, checked)
        }
      />
    ),
  },
    {
      title: "Actions",
      key: "actions",
      width: 120,
      render: (_, record) => (
        <Space>
          <AntdButton
            icon={<EditOutlined />}
            size="small"
            className="btn-edit"
            onClick={() => handleEdit(record)}
            title="Edit"
          />
        </Space>
      ),
    },
  ];

  return (
    <>
      <Main
        title="Payment Status List"
        addButtonTitle=" Payment Status"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => {
          form.resetFields();
          setEditingStatus(null);
          setShowModal(true);
        }}
        loading={loading}
        pagination={{ pageSize: 40 }}
        rowKey={(record) => record.paymentId || record.salesOrderPaymentStatusId}
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton onRefresh={fetchPaymentStatus} />
        }
      />

      <Modal
        title={editingStatus ? "Edit Payment Status" : "Add Payment Status"}
        open={showModal}
        onCancel={handleCancel}
        confirmLoading={buttonLoading}
        width={500}
        footer={[
          <AntdButton key="cancel" onClick={handleCancel} style={{ width: 80, height: 36 }} >
            Cancel
          </AntdButton>,
          <AntdButton
            key="submit"
            type="primary"
            className="custom-btn"
            loading={buttonLoading}
            onClick={handleOk}
            style={{ width: 80, height: 36 }} 
          >
            {editingStatus ? "Update" : "Add"}
          </AntdButton>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col xs={24}>
              <Form.Item
                label="Payment Status Name"
                name="paymentStatusName"
                rules={[
                  { required: true, message: "Please enter Payment Status" },
                  max30Chars,
                  {
                    validator: (_, value) => {
                      if (!value) return Promise.resolve();

                      const digitCount = (value.match(/\d/g) || []).length;

                      if (digitCount > 3) {
                        return Promise.reject(
                          new Error("Maximum 3 numbers are allowed")
                        );
                      }

                      return Promise.resolve();
                    },
                  },

                ]}
              >
                <Input placeholder="Enter payment status" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default PaymentStatus;