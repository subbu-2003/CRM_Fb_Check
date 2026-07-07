import React, { useEffect, useState } from "react";
import {
  Space,
  Modal,
  Form,
  Input,
  Row,
  Col,
  Button as AntdButton,
} from "antd";
import { EditOutlined, FileTextOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { Switch } from "antd";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const TaskStatus = () => {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [TaskStatusPagination, setTaskStatusPagination] = useState({ current: 1, pageSize: 10 });
  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH ================= */
  const fetchTaskStatus = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/TasksStatus/GetByIndustryId/${IndustryId}`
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
    fetchTaskStatus();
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
        // PUT /api/TasksStatus/Update/{StatusId}
        await instance.put(
          `/TasksStatus/Update/${editingStatus.statusId}`,
          {
            statusId:     editingStatus.statusId,
            industryId:   Number(IndustryId),
            statusCode:   statusCode,
            statusName:   values.statusName.trim(),
            isActive:     true,
            modifiedBy:   Number(memberId || 0),
            modifiedAt:   new Date().toISOString(),
          }
        );
        showSuccessToast("Task Status updated successfully!");
      } else {
        // POST /api/TasksStatus/Create
        await instance.post(`/TasksStatus/Create`, {
          industryId:  Number(IndustryId),
          statusCode:  statusCode,
          statusName:  values.statusName.trim(),
          isActive:    true,
          createdBy:   Number(memberId || 0),
          createdAt:   new Date().toISOString(),
        });
        showSuccessToast("Task Status added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingStatus(null);
      fetchTaskStatus();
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

      // DELETE /api/TasksStatus/Delete/{StatusId}?IsActive=...
      await instance.delete(
        `/TasksStatus/Delete/${record.statusId}`,
        {
          params: {
            IsActive: checked ? "active" : "inactive",
          },
        }
      );

      showSuccessToast(
        checked
          ? "Task Status activated successfully!"
          : "Task Status deactivated successfully!"
      );

      await fetchTaskStatus();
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
  const filteredData = statuses.filter((item) =>
    item.statusName?.toLowerCase().includes(searchText.toLowerCase())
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
          onChange={(checked) => handleToggleActive(record, checked)}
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
        title="Task Status List"
        addButtonTitle="  Task Status"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => {
          form.resetFields();
          setEditingStatus(null);
          setShowModal(true);
        }}
        loading={loading}
        pagination={{
          current: TaskStatusPagination.current,
          pageSize: TaskStatusPagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setTaskStatusPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setTaskStatusPagination({ current: 1, pageSize }),
        }}
        rowKey="statusId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton onRefresh={fetchTaskStatus} />
        }
      />

      <Modal
        title={editingStatus ? "Edit Task Status" : "Add Task Status"}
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
                  },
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

export default TaskStatus;