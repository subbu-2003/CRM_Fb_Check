import React, { useEffect, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Button as AntdButton,
  Space,
  notification,
  Row,
  Col,
  Select,
  DatePicker,
  Tag,
  Popconfirm,
} from "antd";
import {
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import Main from "../layout/Main"; // adjust path if needed

const { TextArea } = Input;
const { Option } = Select;

const ActivitiesCRMDashboard = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 5,
    total: 0,
    showSizeChanger: true,
  });

  /* ---------------- MOCK DATA ---------------- */
  const mockActivities = [
    {
      activityID: 1,
      subject: "Follow-up Call",
      activityType: "Call",
      relatedTo: "Lead - John Doe",
      owner: "Sarah Smith",
      dueDate: "2026-01-26 11:00",
      duration: "30 mins",
      status: "Scheduled",
      priority: "High",
      channel: "Phone",
      description: "Discuss pricing and timeline",
    },
  ];

  /* ---------------- FETCH ---------------- */
  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setActivities(mockActivities);
      setPagination((p) => ({ ...p, total: mockActivities.length }));
      setLoading(false);
    }, 400);
  }, []);

  /* ---------------- HELPERS ---------------- */
  const getStatusColor = (status) => {
    const map = {
      Scheduled: "blue",
      Completed: "green",
      Cancelled: "red",
      Overdue: "orange",
    };
    return map[status] || "default";
  };

  const getPriorityColor = (priority) => {
    const map = {
      High: "red",
      Medium: "orange",
      Low: "blue",
    };
    return map[priority] || "default";
  };

  /* ---------------- ACTIONS ---------------- */
  const handleAdd = () => {
    form.resetFields();
    setEditingActivity(null);
    setIsViewMode(false);
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingActivity(record);
    setIsViewMode(false);
    form.setFieldsValue({
      ...record,
      dueDate: record.dueDate ? dayjs(record.dueDate) : null,
    });
    setIsModalOpen(true);
  };

  const handleView = (record) => {
    setEditingActivity(record);
    setIsViewMode(true);
    form.setFieldsValue({
      ...record,
      dueDate: record.dueDate ? dayjs(record.dueDate) : null,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (record) => {
    setActivities((prev) =>
      prev.filter((a) => a.activityID !== record.activityID)
    );
    setPagination((p) => ({ ...p, total: p.total - 1 }));
    notification.success({ message: "Activity deleted successfully" });
  };

  const onFinish = (values) => {
    const payload = {
      ...values,
      activityID: editingActivity ? editingActivity.activityID : Date.now(),
      dueDate: values.dueDate
        ? values.dueDate.format("YYYY-MM-DD HH:mm")
        : null,
      updatedDate: new Date().toISOString(),
    };

    if (editingActivity) {
      setActivities((prev) =>
        prev.map((a) =>
          a.activityID === editingActivity.activityID ? payload : a
        )
      );
      notification.success({ message: "Activity updated successfully" });
    } else {
      setActivities((prev) => [...prev, payload]);
      setPagination((p) => ({ ...p, total: p.total + 1 }));
      notification.success({ message: "Activity created successfully" });
    }

    setIsModalOpen(false);
    setEditingActivity(null);
    form.resetFields();
  };

  /* ---------------- FILTER ---------------- */
  const filteredActivities = activities.filter((a) => {
    const s = searchText.toLowerCase();
    return (
      a.subject?.toLowerCase().includes(s) ||
      a.activityType?.toLowerCase().includes(s) ||
      a.relatedTo?.toLowerCase().includes(s) ||
      a.owner?.toLowerCase().includes(s)
    );
  });

  /* ---------------- TABLE COLUMNS ---------------- */
  const columns = [
    {
      title: "S.No",
      render: (_, __, index) =>
        (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    { title: "Subject", dataIndex: "subject" },
    { title: "Type", dataIndex: "activityType" },
    { title: "Related To", dataIndex: "relatedTo" },
    { title: "Owner", dataIndex: "owner" },
    { title: "Due Date", dataIndex: "dueDate" },
    { title: "Duration", dataIndex: "duration" },
    {
      title: "Status",
      dataIndex: "status",
      render: (v) => <Tag color={getStatusColor(v)}>{v}</Tag>,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      render: (v) => <Tag color={getPriorityColor(v)}>{v}</Tag>,
    },
    { title: "Channel", dataIndex: "channel" },
    {
      title: "Actions",
      render: (_, record) => (
        <Space>
          <AntdButton
            type="text"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
          />
          <AntdButton
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          />
          <Popconfirm
            title="Delete this activity?"
            onConfirm={() => handleDelete(record)}
          >
            <AntdButton type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  /* ---------------- JSX ---------------- */
  return (
    <>
      <Main
        title="🗓️ Activities"
        addButtonTitle="Add Activity"
        columns={columns}
        dataSource={filteredActivities}
        loading={loading}
        pagination={pagination}
        rowKey="activityID"
        showSearch
        searchValue={searchText}
        onSearchChange={setSearchText}
        onAddClick={handleAdd}
      />

      {/* MODAL */}
      <Modal
        title={
          isViewMode
            ? "View Activity"
            : editingActivity
            ? "Edit Activity"
            : "Add Activity"
        }
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          setIsViewMode(false);
          setEditingActivity(null);
          form.resetFields();
        }}
        footer={null}
        width={900}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          disabled={isViewMode}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="subject"
                label="Activity Name / Subject"
                rules={[{ required: true }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="activityType" label="Activity Type">
                <Select>
                  <Option value="Call">Call</Option>
                  <Option value="Meeting">Meeting</Option>
                  <Option value="Email">Email</Option>
                  <Option value="Task">Task</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="relatedTo" label="Related To">
                <Input placeholder="Lead / Contact / Opportunity" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="owner" label="Assigned To / Owner">
                <Select>
                  <Option value="Sarah Smith">Sarah Smith</Option>
                  <Option value="Mike Johnson">Mike Johnson</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="dueDate" label="Due Date & Time">
                <DatePicker showTime style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="duration" label="Duration">
                <Input placeholder="30 mins / 1 hour" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="status" label="Status">
                <Select>
                  <Option value="Scheduled">Scheduled</Option>
                  <Option value="Completed">Completed</Option>
                  <Option value="Cancelled">Cancelled</Option>
                  <Option value="Overdue">Overdue</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="priority" label="Priority">
                <Select>
                  <Option value="High">High</Option>
                  <Option value="Medium">Medium</Option>
                  <Option value="Low">Low</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="channel" label="Location / Channel">
                <Select>
                  <Option value="Phone">Phone</Option>
                  <Option value="Email">Email</Option>
                  <Option value="Zoom">Zoom</Option>
                  <Option value="In-Person">In-Person</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="description" label="Description / Notes">
            <TextArea rows={3} />
          </Form.Item>

          {!isViewMode && (
            <div className="text-end">
              <Space>
                <AntdButton onClick={() => setIsModalOpen(false)}>
                  Cancel
                </AntdButton>
                <AntdButton type="primary" htmlType="submit">
                  {editingActivity ? "Update Activity" : "Create Activity"}
                </AntdButton>
              </Space>
            </div>
          )}
        </Form>
      </Modal>
    </>
  );
};

export default ActivitiesCRMDashboard;
