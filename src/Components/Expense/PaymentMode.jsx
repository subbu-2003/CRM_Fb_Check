import React, { useEffect, useState } from "react";
import {
  Space,
  Modal,
  Form,
  Input,
  Row,
  Col,
  Button as AntdButton,
  Switch,
} from "antd";
import { EditOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import {
  showSuccessToast,
  showErrorToast,
} from "../../utils/toastutils";
import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const PaymentMode = () => {
  const [paymentModes, setPaymentModes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingPaymentMode, setEditingPaymentMode] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [PaymentModePagination, setPaymentModePagination] = useState({ current: 1, pageSize: 10 });


  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;

  /* ================= FETCH PAYMENT MODES ================= */
  const fetchPaymentModes = async () => {
    try {
      setLoading(true);

      const res = await instance.get(
        `/PaymentMode/industry/${IndustryId}`
      );

      const data = Array.isArray(res.data)
        ? res.data
        : res.data?.data || [];

      setPaymentModes(data);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to fetch payment modes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentModes();
  }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await form.validateFields();

      setButtonLoading(true);

      const payload = {
        industryId: Number(IndustryId),
        paymentName: values.paymentName.trim(),
      
      };

      if (editingPaymentMode) {
        await instance.put(`/PaymentMode`, {
          ...payload,
          paymentId: editingPaymentMode.paymentId,
          isActive:true
        });

        showSuccessToast("Payment Mode updated successfully!");
      } else {
        await instance.post(`/PaymentMode`, payload);

        showSuccessToast("Payment Mode added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingPaymentMode(null);

      fetchPaymentModes();
    } catch (err) {
      console.error(err);

      const errorMessage =
        err?.response?.data?.message ||
        "Something went wrong";

      showErrorToast(errorMessage);
    } finally {
      setButtonLoading(false);
    }
  };

  /* ================= EDIT ================= */
  const handleEdit = (record) => {
    setEditingPaymentMode(record);

    form.setFieldsValue({
      paymentName: record.paymentName,
    });

    setShowModal(true);
  };

  /* ================= CANCEL ================= */
  const handleCancel = () => {
    form.resetFields();
    setEditingPaymentMode(null);
    setShowModal(false);
  };

  /* ================= SEARCH ================= */
  const filteredData = paymentModes.filter((item) =>
    item.paymentName
      ?.toLowerCase()
      .includes(searchText.toLowerCase())
  );

  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Payment Name",
      dataIndex: "paymentName",
      key: "paymentName",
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
        title="Payment Mode"
        addButtonTitle="Payment Mode"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => {
          form.resetFields();
          setEditingPaymentMode(null);
          setShowModal(true);
        }}
        loading={loading}
        pagination={{
          current: PaymentModePagination.current,
          pageSize: PaymentModePagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setPaymentModePagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setPaymentModePagination({ current: 1, pageSize }),
        }}
        rowKey="paymentId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton onRefresh={fetchPaymentModes} />
        }
      />

      <Modal
        title={
          editingPaymentMode
            ? "Edit Payment Mode"
            : "Add Payment Mode"
        }
        open={showModal}
        onCancel={handleCancel}
        confirmLoading={buttonLoading}
        width={500}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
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
            {editingPaymentMode ? "Update" : "Add"}
          </AntdButton>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col xs={24}>
              <Form.Item
                label="Payment Name"
                name="paymentName"
                rules={[
                  {
                    required: true,
                    message: "Please enter Payment Name",
                  },
                  {
                    pattern: /^[A-Za-z\s]+$/,
                    message: "Only letters are allowed",
                  },
                  max30Chars
                ]}
              >
                <Input
                  placeholder="Enter payment name"
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, "");
                    form.setFieldsValue({ paymentName: cleaned });
                  }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default PaymentMode;