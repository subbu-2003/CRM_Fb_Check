import React, { useEffect, useState } from "react";
import {
  Space,
  Popconfirm,
  Modal,
  Form,
  Input,
  Select,
  Row,
  Col,
  Button as AntdButton,
  Table,
} from "antd";
import { EditOutlined, DeleteOutlined, PlusCircleFilled } from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast } from "../../utils/toastutils";
import RoleSelect from "../../utils/RoleSelect";

const EmployeeIncentiveConfig = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [EmployeeIncentiveConfigPagination, setEmployeeIncentiveConfigPagination] = useState({ current: 1, pageSize: 10 });

  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;

  /* ================= FETCH ================= */
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await instance.get(`/industry-incentive/industry/${IndustryId}`);
      const result = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  /* ================= ADD / UPDATE ================= */
const handleSubmit = async (values) => {
  try {
    setButtonLoading(true);

    const payload = {
      industryId: Number(IndustryId),
      roleId: values.roleId,
      commissionType: values.commissionType,
      incentiveValue: Number(values.incentiveValue),
      isActive: true,
    };

    if (editing) {
      const id = editing?.configId || editing?.id;

      await instance.put(`/industry-incentive/${id}`, payload);
      
      showSuccessToast("Updated successfully");
    } else {
      await instance.post(`/industry-incentive`, payload);
      showSuccessToast("Added successfully");
    }

    setOpenModal(false);
    form.resetFields();
    setEditing(null);
    fetchData();
  } catch (err) {
    console.error(err);
  } finally {
    setButtonLoading(false);
  }
};

  /* ================= DELETE ================= */
  const handleDelete = async (record) => {
    try {
      await instance.delete(`/industry-incentive/${record.configId}`);
      showSuccessToast("Deleted successfully");
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  /* ================= COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      width: 60,
      align: "center",
      render: (_, __, index) => index + 1,
    },
    {
      title: "Role Name",
      dataIndex: "roleName",
    },
    {
      title: "Commission Type",
      dataIndex: "commissionType",
    },
    {
      title: "Incentive Value",
      dataIndex: "incentiveValue",
      render: (val, record) =>
        record.commissionType === "PERCENT" ? `${val}%` : val,
    },
    {
      title: "Actions",
      width: 100,
      align: "center",
      render: (_, record) => (
        <Row justify="center" gutter={8}>
          <Col>
            <AntdButton
              size="small"
              icon={<EditOutlined />}
              className="btn-edit"
              onClick={() => {
                setEditing(record);
                form.setFieldsValue(record);
                setOpenModal(true);
              }}
            />
          </Col>
          {/* <Col>
            <Popconfirm
              title="Delete this config?"
              onConfirm={() => handleDelete(record)}
              okText="Yes"
              cancelText="No"
            >
              <AntdButton danger size="small" icon={<DeleteOutlined />} />
            </Popconfirm>
          </Col> */}
        </Row>
      ),
    },
  ];

  /* ================= RENDER ================= */
  return (
    <div style={{ padding: 10 }}>

      {/* ── Top Action Button ── */}
      <Row justify="end" style={{ marginBottom: 12 }}>
        <Col>
          <AntdButton
            type="primary"
            icon={<PlusCircleFilled />}
            className="custom-btn"
            onClick={() => {
              form.resetFields();
              setEditing(null);
              setOpenModal(true);
            }}
          >
             Config
          </AntdButton>
        </Col>
      </Row>

      {/* ── Table ── */}
      <Table
        bordered
        rowKey="configId"
        dataSource={data}
        columns={columns}
        loading={loading}
        pagination={{
          current: EmployeeIncentiveConfigPagination.current,
          pageSize: EmployeeIncentiveConfigPagination.pageSize,
          total: data.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setEmployeeIncentiveConfigPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setEmployeeIncentiveConfigPagination({ current: 1, pageSize }),
        }}
        className="custom-table"
        locale={{ emptyText: "No configs found" }}
      />

      {/* ── ADD / EDIT MODAL ── */}
      <Modal
        title={editing ? "Edit Config" : "Add Config"}
        open={openModal}
        onCancel={() => {
          setOpenModal(false);
          form.resetFields();
          setEditing(null);
        }}
        onOk={() => form.submit()}
        okText={editing ? "Update" : "Save"}
        
        okButtonProps={{
          className: "custom-btn",
          loading: buttonLoading,
          style: { width: 80, height: 36 }
        }}
        width={500}
      >
        <Form layout="vertical" form={form} onFinish={handleSubmit}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                label="Role"
                name="roleId"
                rules={[{ required: true, message: "Please select a role" }]}
              >
                <RoleSelect industryId={IndustryId} />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="Commission Type"
                name="commissionType"
                rules={[{ required: true, message: "Please select commission type" }]}
              >
                <Select
                  placeholder="Select type"
                  options={[
                    { label: "Onetime", value: "ONETIME" },
                    { label: "Recurring", value: "RECURRING" },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="Incentive Value"
                name="incentiveValue"
                rules={[
                  { required: true, message: "Please enter incentive value" },
                  {
                    validator: (_, value) =>
                      value === "" || value === undefined || Number(value) >= 0
                        ? Promise.resolve()
                        : Promise.reject(new Error("Value cannot be negative")),
                  },
                ]}
              >
                <Input type="number" placeholder="Enter value" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default EmployeeIncentiveConfig;