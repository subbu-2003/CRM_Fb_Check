import React, { useEffect, useState } from "react";
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Button,
  Select,
  Row,
  Col,
  Tag,
  Dropdown,
  Spin,
  Space,
} from "antd";
import {
  MoreOutlined,
  EditOutlined,
  EyeOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import dayjs from "dayjs";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import ActionModal, { getActionColumn } from "../../utils/ActionModal";
import RefreshButton from "../button/RefreshButton";
import { toTitleCase } from "../../utils/validationRules";

const { Option } = Select;

const EmployeeSalary = () => {
  const [data, setData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [salaryTypes, setSalaryTypes] = useState([]);
  const [payrollGroups, setPayrollGroups] = useState([]);

  const [loading, setLoading] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState(null);

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const [searchText, setSearchText] = useState("");

  const [form] = Form.useForm();

  const industryId = Number(localStorage.getItem("industryId")) || 1;

  const filteredEmployeeOptions = employees.filter((emp) => {
    return !data.some(
      (d) => Number(d.employeeId) === Number(emp.employeeRead?.employeeId),
    );
  });

  const handleSearchChange = (value) => {
    setSearchText(value);
  };
  // ---------------- FETCH DATA ----------------
  const fetchSalary = async (
    page = pagination.current,
    pageSize = pagination.pageSize,
    search = searchText,
  ) => {
    try {
      setLoading(true);

      const res = await instance.get(
        `/EmployeeSalary/by-industry/${industryId}`,
        {
          params: {
            pageNumber: page,
            pageSize: pageSize,
            search: search,
          },
        },
      );

      console.log({
        page,
        pageSize,
        search,
      });
      setData(res.data?.data || []);

      setPagination((prev) => ({
        ...prev,
        current: res.data?.pageNumber || 1,
        pageSize: res.data?.pageSize || 10,
        total: res.data?.totalCount || 0,
      }));
    } catch (error) {
      showErrorToast("Failed to fetch salary data");
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    const res = await instance.get(`/EmployeeDynamic/paged`, {
      params: { industryId, PageNumber: 1, PageSize: 999 },
    });
    setEmployees(res.data?.data || []);
  };

  const fetchSalaryTypes = async () => {
    const res = await instance.get("/SalaryType/GetAll");
    setSalaryTypes(res.data || []);
  };

  const fetchPayrollGroups = async () => {
  const res = await instance.get("/PayrollGroup");
  const all = res.data || [];
  const filtered = all.filter((p) => Number(p.industryId) === Number(industryId));
  setPayrollGroups(filtered); // ← no fallback
};

  useEffect(() => {
    fetchSalary(1, pagination.pageSize, searchText);
    fetchEmployees();
    fetchSalaryTypes();
    fetchPayrollGroups();
  }, []);

  // ---------------- ACTIONS ----------------
  const handleAdd = () => {
    form.resetFields();
    setEditingData(null);
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingData(record);
    form.setFieldsValue({
      employeeIds: [record.employeeId],
      salaryTypeId: record.salaryTypeId,
      payrollGroupId: record.payrollGroupId,
      salaryAmount: record.salaryAmount,
      basic: record.basic,
      hra: record.hra,
      allowance: record.allowance,
    });
    setIsModalOpen(true);
  };

  const handleView = (record) => {
    Modal.info({
      title: "Salary Details",
      content: (
        <div>
          <p>
            <b>Salary Amount:</b> {record.salaryAmount}
          </p>
          <p>
            <b>Basic:</b> {record.basic}
          </p>
          <p>
            <b>HRA:</b> {record.hra}
          </p>
          <p>
            <b>Allowance:</b> {record.allowance}
          </p>
        </div>
      ),
    });
  };

  const handleDelete = async (record) => {
    try {
      await instance.delete(`/EmployeeSalary/${record.employeeSalaryId}`);
      showSuccessToast("Deleted successfully");
      fetchSalary(pagination.current, pagination.pageSize, searchText);
    } catch {
      showErrorToast("Delete failed");
    }
  };

  const handleTableChange = (pag) => {
    fetchSalary(pag.current, pag.pageSize, searchText);
  };
  // ---------------- SUBMIT ----------------
  // ---------------- SUBMIT ----------------
const onFinish = async (values) => {
  try {
    setSaveLoading(true);

    const employeeIds = editingData
      ? [editingData.employeeId] // edit → single
      : values.employeeIds || []; // add → multiple

    for (const empId of employeeIds) {
      const payload = {
        industryId,
        employeeId: empId,
        salaryTypeId:
          values.salaryTypeId ??
          editingData?.salaryTypeId ??
          salaryTypes[0]?.salaryTypeId ??
          1,
        payrollGroupId: values.payrollGroupId ?? 0,
        salaryAmount: values.salaryAmount ?? 0,
        basic: values.basic ?? 0,
        hra: values.hra ?? 0,
        allowance: values.allowance ?? 0,
        updatedDate: new Date().toISOString(),
      };

      // 1️⃣ Save EmployeeSalary (existing logic)
      if (editingData) {
        await instance.put("/EmployeeSalary", {
          employeeSalaryId: editingData.employeeSalaryId,
          ...payload,
        });
      } else {
        await instance.post("/EmployeeSalary", {
          ...payload,
          createdDate: new Date().toISOString(),
        });
      }

      // 2️⃣ Sync EmployeePayrollGroup so PayrollGroup.jsx stays consistent
      if (values.payrollGroupId) {
        const existingRes = await instance.get(
          "/EmployeePayrollGroup/Get-By-EmployeeId",
          { params: { employeeId: empId, industryId } },
        );
        const existing = existingRes.data?.data?.[0];

        if (existing) {
          // already assigned → update the existing row by its own Id
          await instance.put("/EmployeePayrollGroup", {
            id: existing.id,
            employeeId: empId,
            payrollGroupId: values.payrollGroupId,
            industryId,
          });
        } else {
          // no assignment yet → create one
          await instance.post("/EmployeePayrollGroup", {
            employeeId: empId,
            payrollGroupId: values.payrollGroupId,
            industryId,
          });
        }
      }
    }

    showSuccessToast(
      editingData ? "Updated successfully" : "Created successfully",
    );
    setIsModalOpen(false);
    form.resetFields();
    fetchSalary(pagination.current, pagination.pageSize, searchText);
  } catch (error) {
    showErrorToast("Failed to save");
  } finally {
    setSaveLoading(false);
  }
};

  // ---------------- HELPERS ----------------
  const getEmployeeName = (id) => {
    const emp = employees.find((e) => e.employeeRead?.employeeId === id);
    return emp?.employeeRead?.employeeName || "N/A";
  };

  const getSalaryType = (id) => {
    const s = salaryTypes.find((x) => x.salaryTypeId === id);
    return s?.salaryTypeName || "N/A";
  };

  // ---------------- COLUMNS ----------------
  const columns = [
    {
      title: "S.No",
      render: (_, __, i) =>
        (pagination.current - 1) * pagination.pageSize + i + 1,
    },
    {
      title: "Employee",
      dataIndex: "employeeId",
      render: (id) => toTitleCase(getEmployeeName(id)),
    },
    // {
    //   title: "Salary Type",
    //   dataIndex: "salaryTypeId",
    //   render: (id) => <Tag color="blue">{getSalaryType(id)}</Tag>,
    // },
    // AFTER
    {
      title: "Payroll Group",
      dataIndex: "payrollGroupId",
      render: (id) => {
        const group = payrollGroups.find((p) => p.id === id);
        return group?.groupName || "N/A";
      },
    },
    {
      title: "Salary",
      dataIndex: "salaryAmount",
    },
    {
      title: "Basic",
      dataIndex: "basic",
    },
    {
      title: "HRA",
      dataIndex: "hra",
    },
    {
      title: "Allowance",
      dataIndex: "allowance",
    },
    {
      title: "Created Date",
      dataIndex: "createdDate",
      render: (d) => dayjs(d).format("YYYY-MM-DD"),
    },
    getActionColumn({
      onView: handleView,
      onEdit: handleEdit,
      onDelete: handleDelete,
      // You can add roleName if needed:
      roleName: "Admin",
    }),
  ];

  const handleValuesChange = (_, allValues) => {
    const basic = Math.max(0, Number(allValues.basic) || 0);
    const hra = Math.max(0, Number(allValues.hra) || 0);
    const allowance = Math.max(0, Number(allValues.allowance) || 0);

    const total = basic + hra + allowance;

    form.setFieldsValue({ salaryAmount: total });
  };

  // ---------------- UI ----------------
  return (
    <>
      <Main
        title="Employee Salary"
        addButtonTitle="Salary"
        columns={columns}
        dataSource={data.filter((item) => {
          const employeeName = getEmployeeName(item.employeeId)?.toLowerCase();

          const salaryType = getSalaryType(item.salaryTypeId)?.toLowerCase();

          return (
            employeeName?.includes(searchText.toLowerCase()) ||
            salaryType?.includes(searchText.toLowerCase()) ||
            String(item.salaryAmount).includes(searchText)
          );
        })}
        loading={loading}
        rowKey="employeeSalaryId"
        onAddClick={handleAdd}
        searchValue={searchText}
        onSearchChange={handleSearchChange}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
        }}
        onChange={handleTableChange}

        extraActions={
          <RefreshButton onRefresh={fetchSalary} />
        }
      />

      {/* MODAL */}
      <Modal
        title={editingData ? "Edit Salary" : "Add Salary"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={800}
        styles={{ body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden" } }}
      >
        <Spin spinning={modalLoading}>
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            onValuesChange={handleValuesChange}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <Form.Item
                  name="employeeIds" // ✅ change to array
                  label="Employee Name"
                  rules={[
                    {
                      required: true,
                      message: "Please select at least one employee",
                    },
                  ]}
                >
                  <Select
                    mode="multiple"
                    allowClear
                    showSearch
                    optionFilterProp="children"
                    placeholder="Search & Select Employee"
                    disabled={!!editingData}
                    filterOption={(input, option) =>
                      (option?.children ?? "")
                        .toLowerCase()
                        .includes(input.toLowerCase())
                    }
                  >
                    {(editingData ? employees : filteredEmployeeOptions).map(
                      (e) => (
                        <Option
                          key={e.employeeRead?.employeeId}
                          value={e.employeeRead?.employeeId}
                        >
                          {toTitleCase(e.employeeRead?.employeeName)}
                        </Option>
                      ),
                    )}
                  </Select>
                </Form.Item>
              </Col>

              {/* <Col xs={24} md={8}>
                <Form.Item
                  name="salaryTypeId"
                  label="Salary Type"
                  rules={[{ required: true }]}
                >
                  <Select
                  
                    showSearch
                    filterOption={(input, option) =>
                      option?.children?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {salaryTypes.map((s) => (
                      <Option key={s.salaryTypeId} value={s.salaryTypeId}>
                        {s.salaryTypeName}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col> */}

              <Col xs={24} md={8}>
                <Form.Item name="payrollGroupId" label="Payroll Group">
                  <Select
                    showSearch
                    filterOption={(input, option) =>
                      option?.children?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {payrollGroups.map((p) => (
                      <Option key={p.id} value={p.id}>
                        {p.groupName}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="basic"
                  label="Basic"
                  rules={[
                    { required: true, message: "Please enter basic amount" },
                  ]}
                >
                  <InputNumber min={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="hra"
                  label="HRA"
                  rules={[
                    { required: true, message: "Please enter HRA amount" },
                  ]}
                >
                  <InputNumber min={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  name="allowance"
                  label="Allowance"
                  rules={[
                    {
                      required: true,
                      message: "Please enter allowance amount",
                    },
                  ]}
                >
                  <InputNumber min={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item name="salaryAmount" label="Salary Amount">
                  <InputNumber
                    style={{ width: "100%", background: "#fff", color: "#000" }}
                    readOnly
                    controls={false}
                  />
                </Form.Item>
              </Col>
            </Row>

            <div style={{ textAlign: "right" }}>
              <Space>
                <Button onClick={() => setIsModalOpen(false)} style={{ width: 80, height: 36 }} >Cancel</Button>
                <Button
                  type="primary"
                  className="custom-btn"
                  htmlType="submit"
                  loading={saveLoading}
                  style={{ width: 80, height: 36 }} 
                >
                  {editingData ? "Update" : "Submit"}
                </Button>
              </Space>
            </div>
          </Form>
        </Spin>
      </Modal>
    </>
  );
};

export default EmployeeSalary;
