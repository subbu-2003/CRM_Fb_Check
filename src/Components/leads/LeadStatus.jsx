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
  UserOutlined,
} from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast,showErrorToast } from "../../utils/toastutils";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const LeadStatus = () => {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [LeadStatusPagination, setLeadStatusPagination] = useState({ current: 1, pageSize: 10 });
  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberName = localStorage.getItem("memberName") || "Admin";

  /* ================= FETCH ================= */
  const fetchLeadStatus = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/LeadStatus/industry/${IndustryId}`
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
    fetchLeadStatus();
  }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      if (editingStatus) {
        // PUT
        await instance.put(`/LeadStatus`, {
          leadStatusId: editingStatus.leadStatusId,
          industryId: Number(IndustryId),
          leadStatusName: values.leadStatusName.trim(),
          isActive: values.isActive,
          modifiedBy: memberName,
        });

        showSuccessToast("Lead Status updated successfully!");
      } else {
        // POST
        await instance.post(`/LeadStatus`, {
          industryId: Number(IndustryId),
          leadStatusName: values.leadStatusName.trim(),
          isActive: true,
          createdBy: memberName,
        });

        showSuccessToast("Lead Status added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingStatus(null);
      fetchLeadStatus();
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
      // OFF → Soft Delete (DELETE API)
      await instance.delete(`/LeadStatus/${record.leadStatusId}`);

      showSuccessToast("Lead Status deactivated successfully!");

      // Update UI without full refetch
      setStatuses((prev) =>
        prev.map((item) =>
          item.leadStatusId === record.leadStatusId
            ? { ...item, isActive: false }
            : item
        )
      );
    } else {
      // ON → Reactivate using PUT
      await instance.put(`/LeadStatus`, {
        leadStatusId: record.leadStatusId,
        industryId: Number(IndustryId),
        leadStatusName: record.leadStatusName,
        isActive: true,
        modifiedBy: memberName,
      });

      showSuccessToast("Lead Status activated successfully!");

      setStatuses((prev) =>
        prev.map((item) =>
          item.leadStatusId === record.leadStatusId
            ? { ...item, isActive: true }
            : item
        )
      );
    }
  } catch (err) {
  const errorMessage =
    err?.response?.data?.message ||
    err?.response?.data ||
    "Something went wrong!";

  showErrorToast(errorMessage);
}finally {
    setLoading(false);
  }
};

  /* ================= EDIT ================= */
  const handleEdit = (record) => {
    setEditingStatus(record);
    form.setFieldsValue({
      leadStatusName: record.leadStatusName,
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
    item.leadStatusName?.toLowerCase().includes(searchText.toLowerCase())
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
      title: "Lead Status Name",
      dataIndex: "leadStatusName",
      key: "leadStatusName",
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
        title="Lead Status List"
        addButtonTitle="Lead Status"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => {
          form.resetFields();
          setEditingStatus(null);
          setShowModal(true);
        }}
        loading={loading}
        pagination={{
          current: LeadStatusPagination.current,
          pageSize: LeadStatusPagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setLeadStatusPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setLeadStatusPagination({ current: 1, pageSize }),
        }}
        rowKey="leadStatusId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton onRefresh={fetchLeadStatus} />
        }
      />

      <Modal
        title={editingStatus ? "Edit Lead Status" : "Add Lead Status"}
        open={showModal}
        onCancel={handleCancel}
        confirmLoading={buttonLoading}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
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
                label="Lead Status Name"
                name="leadStatusName"
                rules={[
                  { required: true, message: "Please enter Lead Status Name" },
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
                  },
                ]}
              >
                <Input placeholder="Enter lead status name" />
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

export default LeadStatus;