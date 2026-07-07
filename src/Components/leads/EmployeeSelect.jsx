import { useEffect, useState } from "react";
import {
  Select,
  Button,
  Modal,
  Form,
  Input,
  Popconfirm,
  Spin,
  Row,
  Col,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import { useRef } from "react";
import { toTitleCase } from "../../utils/validationRules";


  const EmployeeSelect = ({ value, onChange, industryId, disabled, preloadedEmployees }) => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [form] = Form.useForm();
  const [buttonLoading, setButtonLoading] = useState(false);
  const debounceRef = useRef(null);
  const storedEmployeeId = Number(localStorage.getItem("employeeId"));
  const [roles, setRoles] = useState([]);



  /* ================= FETCH ================= */
const fetchEmployeesWithSearch = async (searchText = "") => {
  if (!industryId) return;
  setLoading(true);
  try {
    const res = await instance.get("/Employee/search", {
      params: {
        industryId,
        employeeName: searchText,
      },
    });

    // API returns a flat array, not { data: [...] }
    setEmployees(Array.isArray(res.data) ? res.data : res.data?.data || []);
  } catch {
    showErrorToast("Failed to search employees");
  } finally {
    setLoading(false);
  }
};

const handleDropdownVisibleChange = (open) => {
  if (open) {
    fetchEmployeesWithSearch("");
  }
};

useEffect(() => {
  const fetchRoles = async () => {
    try {
      const res = await instance.get(`/Role/by-industry/${industryId}`);
      setRoles(res.data || []);
    } catch (err) {
      console.error("Error fetching roles", err);
    }
  };

  if (industryId) fetchRoles();
}, [industryId]);




useEffect(() => {
  const id = Number(localStorage.getItem("employeeId"));

  if (id && id > 0) {
    form.setFieldsValue({
      assignedToEmployeeId: id,
    });
  }
}, []);




  /* ================= SAVE ================= */
 const handleSave = async () => {
  try {
    const values = await form.validateFields();
    setButtonLoading(true); // ✅ start loading

    const memberRole = roles?.find(
  (r) => r.roleName?.toLowerCase() === "member"
);

    if (editingEmployee) {
      await instance.put("/Employee", {
        employeeId: editingEmployee.employeeId,
        industryId,
        employeeName: values.employeeName,
        email: values.email,
        phoneNumber: values.phoneNumber,
        roleId: memberRole?.roleId,
        isActive: true,
        modifiedBy: storedEmployeeId,
      });

      showSuccessToast("Employee updated successfully");
    } else {
      await instance.post("/Employee", {
        employeeId: 0,
        industryId,
        employeeName: values.employeeName,
        password: values.password,
        email: values.email,
        phoneNumber: values.phoneNumber,
        roleId: memberRole?.roleId,
        createdBy: storedEmployeeId,
      });

      showSuccessToast("Employee added successfully");
    }

    setModalOpen(false);
    setEditingEmployee(null);
    form.resetFields();
    fetchEmployeesWithSearch();

  } catch (err) {
    showErrorToast("Failed to save employee");
  } finally {
    setButtonLoading(false); // ✅ stop loading
  }
};


  /* ================= DELETE ================= */
  const handleDelete = async (employeeId) => {
    try {
      await instance.delete(`/Employee/${employeeId}`);
      showSuccessToast("Employee deleted successfully");

      fetchEmployeesWithSearch();

      if (value === employeeId) {
        onChange?.(undefined);
      }
    } catch (err) {
      showErrorToast("Failed to delete employee");
    }
  };


useEffect(() => {
  // If preloaded data is passed (table rows), use it directly — no API call
  if (preloadedEmployees?.length > 0) {
    setEmployees(preloadedEmployees);
    return;
  }

  // Fallback: used in modal/form where no preloaded data exists
//   const fetchSelectedEmployee = async () => {
//   const selectedId = value && value !== 0 ? value : null;
//   if (!selectedId) return;

//   if (employees.some((e) => e.employeeId === selectedId)) return;

//   setLoading(true);
//   try {
//     const res = await instance.get(`/Employee/${selectedId}`);

//     const employee = res.data?.data;

//     if (employee) {
//       setEmployees((prev) =>
//         prev.some((e) => e.employeeId === employee.employeeId)
//           ? prev
//           : [employee, ...prev]
//       );
//     }
//   } catch {
//     // silent fail
//   } finally {
//     setLoading(false);
//   }
// };


const selectedId = value && value !== 0 ? Number(value) : null;
      if (!selectedId) return;
      if (employees.some((e) => e.employeeId === selectedId)) return;

      fetchEmployeesWithSearch("");
    }, [value, industryId, preloadedEmployees]);

//   fetchSelectedEmployee();
// }, [value, industryId, preloadedEmployees]);


const handleSearch = (searchText) => {
  if (debounceRef.current) clearTimeout(debounceRef.current);
  debounceRef.current = setTimeout(() => {
    fetchEmployeesWithSearch(searchText || "");
  }, 400);
};


  return (
    <>
      {/* ================= SELECT ================= */}
      <Input.Group compact style={{ display: "flex" }}>
 <Select
  placeholder="Type to search employee"
  onDropdownVisibleChange={handleDropdownVisibleChange}
  value={
  value && value > 0 && employees.some((e) => e.employeeId === value)
    ? value
    : undefined
}
  style={{ flex: 1 }}
  disabled={disabled}
  allowClear
  loading={loading}
  onChange={onChange}
  showSearch
  filterOption={false}
  onSearch={handleSearch}
  optionLabelProp="label"
  notFoundContent={
    loading ? (
      <Spin size="small" />
    ) : (
      <div style={{ textAlign: "center", padding: 8 }}>
        No Data
      </div>
    )
  }
>
          {employees.map((emp) => (
            <Select.Option
              key={emp.employeeId}
              value={emp.employeeId}
              label={toTitleCase(emp.employeeName)}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>{toTitleCase(emp.employeeName)}</span>

                <span
                  style={{ display: "flex", gap: 10 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* <EditOutlined
                    style={{ color: "#1890ff" }}
                    onClick={() => {
                      setEditingEmployee(emp);
                      form.setFieldsValue({
                        employeeName: emp.employeeName,
                        email: emp.email,
                        phoneNumber: emp.phoneNumber,
                      });
                      setModalOpen(true);
                    }}
                  /> */}

                  {/* <Popconfirm
                    title="Delete this employee?"
                    onConfirm={() => handleDelete(emp.employeeId)}
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm> */}
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        {/* ADD BUTTON */}
        {/* <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingEmployee(null);
            form.resetFields();
            setModalOpen(true);
          }}
          className="custom-btn"
        /> */}
      </Input.Group>

      {/* ================= MODAL ================= */}
     {/* <Modal
  title={editingEmployee ? "Edit Employee" : "Add Employee"}
  open={modalOpen}
  onCancel={() => {
    setModalOpen(false);
    setEditingEmployee(null);
  }}
  onOk={handleSave}
  confirmLoading={buttonLoading}   // ✅ spinner
  okText={editingEmployee ? "Update" : "Save"}
  cancelText="Cancel"
  okButtonProps={{ className: "custom-btn" }}      // ✅ custom class
  cancelButtonProps={{ className: "custom-btn" }}  // ✅ custom class
>

        <Form form={form} layout="vertical">
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
          <Form.Item
            name="employeeName"
            label="Employee Name"
            rules={[{ required: true, message: "Employee name is required" }]}
          >
            <Input />
          </Form.Item>
</Col>
<Col xs={24} md={12}>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, type: "email" }]}
          >
            <Input />
          </Form.Item>
          </Col>
</Row>
<Row gutter={[16, 16]}>
  <Col xs={24} md={12}>
          <Form.Item
            name="phoneNumber"
            label="Phone"
            rules={[
              { required: true },
              { pattern: /^[0-9]{10}$/, message: "Enter valid 10-digit phone" },
            ]}
          >
            <Input />
          </Form.Item>
          </Col>
<Col xs={24} md={12}>
          {!editingEmployee && (
            <Form.Item
              name="password"
              label="Password"
              rules={[
                { required: true },
                { min: 6, message: "Minimum 6 characters" },
              ]}
            >
              <Input.Password />
            </Form.Item>
           
          )}
          </Col>
           </Row>
        </Form>
      </Modal> */}
    </>
  );
};

export default EmployeeSelect;
