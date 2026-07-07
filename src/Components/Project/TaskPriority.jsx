import React, { useEffect, useState } from "react";
import { Space, Modal, Form, Input, Row, Col, Button as AntdButton } from "antd";
import { EditOutlined, FileTextOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { Switch } from "antd";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const TaskPriority = () => {
  const [priorities, setPriorities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingPriority, setEditingPriority] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [TaskPriorityPagination, setTaskPriorityPagination] = useState({ current: 1, pageSize: 10 });
  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH ================= */
  const fetchTaskPriority = async () => {
    try {
      setLoading(true);
      const res = await instance.get(`/TasksPriority/GetByIndustryId/${IndustryId}`);
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setPriorities(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTaskPriority(); }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      const priorityCode = values.priorityName.trim().toLowerCase().replace(/\s+/g, "_");

      if (editingPriority) {
        await instance.put(`/TasksPriority/Update/${editingPriority.priorityId}`, {
          priorityId:   editingPriority.priorityId,
          industryId:   Number(IndustryId),
          priorityCode: priorityCode,
          priorityName: values.priorityName.trim(),
          isActive:     true,
          modifiedBy:   Number(memberId || 0),
          modifiedAt:   new Date().toISOString(),
        });
        showSuccessToast("Task Priority updated successfully!");
      } else {
        await instance.post(`/TasksPriority/Create`, {
          industryId:   Number(IndustryId),
          priorityCode: priorityCode,
          priorityName: values.priorityName.trim(),
          isActive:     true,
          createdBy:    Number(memberId || 0),
          createdAt:    new Date().toISOString(),
        });
        showSuccessToast("Task Priority added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingPriority(null);
      fetchTaskPriority();
    } catch (err) {
      console.error(err);
      showErrorToast("Something went wrong. Please try again.");
    } finally {
      setButtonLoading(false);
    }
  };

  /* ================= TOGGLE ACTIVE ================= */
  const handleToggleActive = async (record, checked) => {
    try {
      setLoading(true);
      await instance.delete(`/TasksPriority/Delete/${record.priorityId}`, {
        params: { IsActive: checked ? "active" : "inactive" },
      });
      showSuccessToast(checked ? "Task Priority activated successfully!" : "Task Priority deactivated successfully!");
      await fetchTaskPriority();
    } catch (err) {
      const errorMessage = err?.response?.data?.message || err?.response?.data || "Cannot update this record.";
      showErrorToast(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /* ================= EDIT ================= */
  const handleEdit = (record) => {
    setEditingPriority(record);
    form.setFieldsValue({ priorityName: record.priorityName });
    setShowModal(true);
  };

  /* ================= CANCEL ================= */
  const handleCancel = () => {
    form.resetFields();
    setEditingPriority(null);
    setShowModal(false);
  };

  /* ================= SEARCH ================= */
  const filteredData = priorities.filter((item) =>
    item.priorityName?.toLowerCase().includes(searchText.toLowerCase())
  );

  /* ================= TABLE COLUMNS ================= */
  const columns = [
    { title: "S.No", key: "sno", width: 80, render: (_, __, index) => index + 1 },
    { title: "Priority Name", dataIndex: "priorityName", key: "priorityName" },
    { title: "Priority Code", dataIndex: "priorityCode", key: "priorityCode" },
    {
      title: "Active", dataIndex: "isActive", key: "isActive", width: 100,
      render: (value, record) => (
        <Switch checked={value} onChange={(checked) => handleToggleActive(record, checked)} />
      ),
    },
    {
      title: "Actions", key: "actions", width: 120,
      render: (_, record) => (
        <Space>
          <AntdButton icon={<EditOutlined />} size="small" className="btn-edit" onClick={() => handleEdit(record)} title="Edit" />
        </Space>
      ),
    },
  ];

  return (
    <>
      <Main
        title="Task Priority"
        addButtonTitle="  Task Priority"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => { form.resetFields(); setEditingPriority(null); setShowModal(true); }}
        loading={loading}
        pagination={{
          current: TaskPriorityPagination.current,
          pageSize: TaskPriorityPagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setTaskPriorityPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setTaskPriorityPagination({ current: 1, pageSize }),
        }}
        rowKey="priorityId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton
            onRefresh={fetchTaskPriority} />
        }
      />

      <Modal
        title={editingPriority ? "Edit Task Priority" : "Add Task Priority"}
        open={showModal}
        onCancel={handleCancel}
        confirmLoading={buttonLoading}
        width={500}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
        footer={[
          <AntdButton key="cancel" onClick={handleCancel} style={{ width: 80, height: 36 }} >Cancel</AntdButton>,
          <AntdButton key="submit" type="primary" className="custom-btn" loading={buttonLoading} onClick={handleOk} style={{ width: 80, height: 36 }} >
            {editingPriority ? "Update" : "Add"}
          </AntdButton>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col xs={24}>
              <Form.Item label="Priority Name" name="priorityName" 
              rules={[{ required: true, message: "Please enter Priority Name" }
                , max30Chars,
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
                },]}>
                <Input placeholder="Enter priority name" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default TaskPriority;