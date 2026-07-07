import React, { useEffect, useState } from "react";
import {
  Space, Modal, Form, Input, Row, Col,
  Button as AntdButton, Popconfirm,
  Switch, Select,
} from "antd";

import { EditOutlined, DeleteOutlined, FileTextOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";


const { Option } = Select;

const InvoiceStatus = () => {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [invoicePagination, setInvoicePagination] = useState({ current: 1, pageSize: 10 });

  const [form] = Form.useForm();

  const [statusFilter, setStatusFilter] = useState(null);

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH ================= */
  const fetchInvoiceStatus = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/InvoiceStatus/GetByIndustryId/${IndustryId}`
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
    fetchInvoiceStatus();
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
        // PUT /api/InvoiceStatus/Update/{InvoiceStatusId}
        await instance.put(
          `/InvoiceStatus/Update/${editingStatus.invoiceStatusId}`,
          {
            invoiceStatusId: editingStatus.invoiceStatusId,
            industryId: Number(IndustryId),
            statusCode: statusCode,
            statusName: values.statusName.trim(),
            isActive: true,
            modifiedDate: new Date().toISOString(),
            modifiedBy: Number(memberId || 0),
          }
        );
        showSuccessToast("Invoice Status updated successfully!");
      } else {
        // POST /api/InvoiceStatus/Create
        await instance.post(`/InvoiceStatus/Create`, {
          industryId: Number(IndustryId),
          statusCode: statusCode,
          statusName: values.statusName.trim(),
          createdDate: new Date().toISOString(),
          createdBy: Number(memberId || 0),
        });
        showSuccessToast("Invoice Status added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingStatus(null);
      fetchInvoiceStatus();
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

      await instance.delete(
        `/InvoiceStatus/soft-delete/${record.invoiceStatusId}`,
        {
          params: {
            isActive: checked ? 1 : 0,
          },
        }
      );

      showSuccessToast(
        checked
          ? "Invoice Status activated successfully!"
          : "Invoice Status deactivated successfully!"
      );

      await fetchInvoiceStatus(); // 🔥 Force refresh from backend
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
      statusName: record.statusName,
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
  const filteredData = statuses.filter((item) => {
    const matchesSearch = item.statusName?.toLowerCase().includes(searchText.toLowerCase());
    const matchesDropdown = statusFilter ? item.statusName === statusFilter : true;
    return matchesSearch && matchesDropdown;
  });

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
        title="Invoice Status List"
        addButtonTitle="  Invoice Status"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => {
          form.resetFields();
          setEditingStatus(null);
          setShowModal(true);
        }}
        loading={loading}
        pagination={{
          current: invoicePagination.current,
          pageSize: invoicePagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setInvoicePagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setInvoicePagination({ current: 1, pageSize }),
        }}
        rowKey="invoiceStatusId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={

          <>
            <Select
              placeholder="Filter by Status"
              allowClear
              showSearch                    // ✅ add this
              optionFilterProp="children"
              style={{ width: 180 }}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val ?? null)}
            >
              {[...new Set(statuses.map(s => s.statusName))].map(name => (
                <Option key={name} value={name}>{name}</Option>
              ))}
            </Select>
            <RefreshButton onRefresh={fetchInvoiceStatus} />
          </>

        }
      />

      <Modal
        title={editingStatus ? "Edit Invoice Status" : "Add Invoice Status"}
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
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default InvoiceStatus;