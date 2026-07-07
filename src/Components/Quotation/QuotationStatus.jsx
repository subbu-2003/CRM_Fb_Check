import React, { useEffect, useState } from "react";
import {
  Space,
  Modal,
  Form,
  Input,
  Row,
  Col,
  Button as AntdButton,
  Popconfirm,
  Switch,
} from "antd";
import {
  EditOutlined,
  DeleteOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const QuotationStatus = () => {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [QuotationStatusPagination, setQuotationStatusPagination] = useState({ current: 1, pageSize: 10 });
  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH ================= */
  const fetchQuotationStatus = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/QuotationStatus/getbyindustryid/${IndustryId}`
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
    fetchQuotationStatus();
  }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      const statusCode = values.statusName
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "_");

      if (editingStatus) {
        // PUT
        await instance.put(`/QuotationStatus/put`, {
          quotationStatusId: editingStatus.quotationStatusId,
          industryId: Number(IndustryId),
          statusCode: statusCode,
          statusName: values.statusName.trim(),
          isActive: values.isActive,
          createdDate: editingStatus.createdDate,
          createdBy: editingStatus.createdBy,
          modifiedDate: new Date().toISOString(),
          modifiedBy: Number(memberId || 0),
        });

        showSuccessToast("Quotation Status updated successfully!");
      } else {
        // POST
        await instance.post(`/QuotationStatus/post`, {
          industryId: Number(IndustryId),
          statusCode: statusCode,
          statusName: values.statusName.trim(),
          isActive: true,
          createdDate: new Date().toISOString(),
          createdBy: Number(memberId || 0),
        });

        showSuccessToast("Quotation Status added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingStatus(null);
      fetchQuotationStatus();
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

    if (!checked) {
      // OFF → Soft Delete
      await instance.delete(
        `/QuotationStatus/delete/${record.quotationStatusId}`
      );

      showSuccessToast("Quotation Status deactivated successfully!");

      setStatuses((prev) =>
        prev.map((item) =>
          item.quotationStatusId === record.quotationStatusId
            ? { ...item, isActive: false }
            : item
        )
      );
    } else {
      // ON → Reactivate using PUT
      await instance.put(`/QuotationStatus/put`, {
        quotationStatusId: record.quotationStatusId,
        industryId: Number(IndustryId),
        statusCode: record.statusCode,
        statusName: record.statusName,
        isActive: true,
        createdDate: record.createdDate,
        createdBy: record.createdBy,
        modifiedDate: new Date().toISOString(),
        modifiedBy: Number(memberId || 0),
      });

      showSuccessToast("Quotation Status activated successfully!");

      setStatuses((prev) =>
        prev.map((item) =>
          item.quotationStatusId === record.quotationStatusId
            ? { ...item, isActive: true }
            : item
        )
      );
    }
  } catch (err) {
    const errorMessage =
      err?.response?.data?.message ||
      err?.response?.data ||
      "Cannot delete this record because it is linked to other records.";

    showErrorToast(errorMessage);

    // revert UI
    fetchQuotationStatus();
  } finally {
    setLoading(false);
  }
};

  /* ================= EDIT ================= */
  const handleEdit = (record) => {
    setEditingStatus(record);
    form.setFieldsValue({
      statusName: record.statusName,
      isActive: record.isActive,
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
    item.statusName?.toLowerCase().includes(searchText.toLowerCase())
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
      title: "Status Name",
      dataIndex: "statusName",
      key: "statusName",
    },
    {
      title: "Status Code",
      dataIndex: "statusCode",
      key: "statusCode",
    },
    {
        title: "Active",
        dataIndex: "isActive",
        key: "isActive",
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
            className="btn-edit"
            size="small"
            onClick={() => handleEdit(record)}
          />
        </Space>
      ),
    },
  ];

  return (
    <>
      <Main
        title="Quotation Status List"
        addButtonTitle="Quotation Status"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => {
          form.resetFields();
          setEditingStatus(null);
          setShowModal(true);
        }}
        loading={loading}
        pagination={{
          current: QuotationStatusPagination.current,
          pageSize: QuotationStatusPagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setQuotationStatusPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setQuotationStatusPagination({ current: 1, pageSize }),
        }}
        rowKey="quotationStatusId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton onRefresh={fetchQuotationStatus} />
        }
      />

      <Modal
        title={
          editingStatus
            ? "Edit Quotation Status"
            : "Add Quotation Status"
        }
        open={showModal}
        onCancel={handleCancel}
        confirmLoading={buttonLoading}
        width={500}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
        footer={[
          <AntdButton key="cancel" onClick={handleCancel}
            style={{ width: 80, height: 36 }} >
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
                label="Status Name"
                name="statusName"
                rules={[
                  { required: true, message: "Please enter Status Name" },
                  max30Chars,
                  {
                    validator: (_, value) => {
                      if (!value) return Promise.resolve();

                      const digitCount = (value.match(/\d/g) || []).length;

                      if (digitCount > 5) {
                        return Promise.reject(
                          new Error("Maximum 5 numbers are allowed")
                        );
                      }

                      return Promise.resolve();
                    },
                  }
                ]}
              >
                <Input placeholder="Enter status name" />
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Form.Item
                label="Active"
                name="isActive"
                valuePropName="checked"
                initialValue={true}
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default QuotationStatus;