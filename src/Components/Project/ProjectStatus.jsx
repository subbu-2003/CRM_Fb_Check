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

const ProjectStatus = () => {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [ProjectStatusPagination, setProjectStatusPagination] = useState({ current: 1, pageSize: 10 });
  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("employeeId");

  /* ================= FETCH ================= */
  const fetchProjectStatus = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/ProjectStatus/industry/${IndustryId}`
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
    fetchProjectStatus();
  }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      const statusCode = values.projectStatusName
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "_");

      if (editingStatus) {
        await instance.put(`/ProjectStatus`, {
          projectStatusId: editingStatus.projectStatusId,
          projectStatusName: values.projectStatusName.trim(),
          statusCode,
          isActive: true,
          modifiedBy: memberId?.toString() || "",
        });

        showSuccessToast("Project Status updated successfully!");
      } else {
        await instance.post(`/ProjectStatus`, {
          projectStatusName: values.projectStatusName.trim(),
          statusCode,
          industryId: Number(IndustryId),
          createdBy: memberId?.toString() || "",
        });

        showSuccessToast("Project Status added successfully!");
      }

      form.resetFields();
      setShowModal(false);
      setEditingStatus(null);
      fetchProjectStatus();
    } catch (err) {
      console.error(err);

      const errorMessage =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "Something went wrong. Please try again.";

      if (errorMessage === "Project status name already exists.") {
        form.setFields([
          {
            name: "projectStatusName",
            errors: [errorMessage],
          },
        ]);
      } else {
        showErrorToast(errorMessage);
      }
    }
    finally {
      setButtonLoading(false);
    }
  }

  /* ================= TOGGLE ACTIVE ================= */
  const handleToggleActive = async (record, checked) => {
    try {
      setLoading(true);

      // DELETE /api/ProjectStatus/{projectStatusId}?modifiedBy=...
      await instance.delete(
        `/ProjectStatus/${record.projectStatusId}`,
        {
          params: {
            modifiedBy: parseInt(memberId || "0"),
          },
        }
      );

      showSuccessToast(
        checked
          ? "Project Status activated successfully!"
          : "Project Status deactivated successfully!"
      );

      await fetchProjectStatus();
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
      projectStatusName: record.projectStatusName,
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
    item.projectStatusName?.toLowerCase().includes(searchText.toLowerCase())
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
      dataIndex: "projectStatusName",
      key: "projectStatusName",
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
        title="Project Status"
        addButtonTitle="  Project Status"
        columns={columns}
        dataSource={filteredData}
        onAddClick={() => {
          form.resetFields();
          setEditingStatus(null);
          setShowModal(true);
        }}
        loading={loading}
        pagination={{
          current: ProjectStatusPagination.current,
          pageSize: ProjectStatusPagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setProjectStatusPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setProjectStatusPagination({ current: 1, pageSize }),
        }}
        rowKey="projectStatusId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton onRefresh={fetchProjectStatus} />
        }
      />

      <Modal
        title={editingStatus ? "Edit Project Status" : "Add Project Status"}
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
                name="projectStatusName"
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
                <Input
                  placeholder="Enter status name"
                  onChange={() => {
                    form.setFields([
                      {
                        name: "projectStatusName",
                        errors: [],
                      },
                    ]);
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

export default ProjectStatus;