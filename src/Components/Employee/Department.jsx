import { useState, useEffect, useMemo } from "react";
import { Button, message } from "antd";
import Main from "../../layout/Main";
import PopupModal from "../../utils/PopupModal";
import DrawerModal from "../../utils/DrawerModal";
import instance from "../../Axios";
import { getActionColumn } from "../../utils/ActionModal";
import RefreshButton from "../button/RefreshButton";


const DEPARTMENT_FIELDS = [
  {
    name: "name",
    label: "Department Name",
    placeholder: "Enter department name",
    required: true,
    errorMessage: "Please enter department name",
    colSpan: 24,
    rules: [
      { required: true, message: "Please enter department name" },
      { pattern: /^[a-zA-Z\s]*$/, message: "Only letters are allowed, no numbers or special characters" },
      { max: 30, message: "Department name cannot exceed 30 characters" },
    ],
  },
];

function Department() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalState, setModalState] = useState({ type: null, record: null });
  const [submitting, setSubmitting] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [employeeDrawer, setEmployeeDrawer] = useState({
    open: false,
    title: "",
    data: [],
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const industryId = localStorage.getItem("industryId");

  const mapEmployees = (items = []) =>
    items.map((item) => {
      const employee = item.employeeRead || item;
      return {
        employeeId: employee.employeeId,
        employeeCode: employee.employeeCode,
        employeeName: employee.employeeName,
        departmentId: Number(employee.departmentId),
        designationId: Number(employee.designationId),
        isActive: employee.isActive,
      };
    });

  const fetchDepartments = async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);

      const params = {
        industryId,
        pageNumber: page,
        pageSize,
        ...(search ? { search } : {}),
      };

      const [departmentResult, employeeResult] = await Promise.allSettled([
        instance.get(`/Department/Paged`, { params }),
        instance.get("/EmployeeDynamic/paged", {
          params: {
            industryId,
            PageNumber: 1,
            PageSize: 99999,
          },
        }),
      ]);

      if (departmentResult.status !== "fulfilled") {
        throw departmentResult.reason;
      }

      const mappedEmployees =
        employeeResult.status === "fulfilled"
          ? mapEmployees(employeeResult.value.data?.data || [])
          : [];

      setEmployees(mappedEmployees);

      const employeeCounts = mappedEmployees.reduce((counts, employee) => {
        const departmentId = Number(employee.departmentId);
        if (!departmentId) return counts;
        counts[departmentId] = (counts[departmentId] || 0) + 1;
        return counts;
      }, {});

      const responseData = departmentResult.value.data?.data || departmentResult.value.data;
      const list = Array.isArray(responseData) ? responseData : responseData?.data || [];
      const totalCount = departmentResult.value.data?.data?.totalCount
        ?? departmentResult.value.data?.totalCount
        ?? list.length;

      const formattedData = list.map((item) => ({
        key: item.departmentId,
        departmentId: item.departmentId,
        name: item.departmentName,
        code: item.departmentCode,
        employeeCount:
          item.employeeCount ??
          item.EmployeeCount ??
          employeeCounts[Number(item.departmentId)] ??
          0,
        isActive: item.isActive,
        createdDate: item.createdDate,
      }));

      setData(formattedData);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: totalCount,
      }));
    } catch (error) {
      console.error("API Error:", error);
      message.error("Failed to load departments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments(1, pagination.pageSize, searchText);
  }, []);

  // Reset to page 1 when search changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDepartments(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const handlePageChange = (page, pageSize) => {
    fetchDepartments(page, pageSize, searchText);
  };

  const openAdd = () => setModalState({ type: "add", record: null });

  const openEdit = (record) =>
    setModalState({ type: "edit", record });

  const closeModal = () => setModalState({ type: null, record: null });

  const openEmployeeDrawer = (record) => {
    setEmployeeDrawer({
      open: true,
      title: `${record.name} - Employees`,
      data: employees.filter(
        (employee) =>
          Number(employee.departmentId) === Number(record.departmentId),
      ),
    });
  };

  const employeeDrawerColumns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      key: "employeeCode",
      render: (value) => value || "-",
    },
    {
      title: "Employee Name",
      dataIndex: "employeeName",
      key: "employeeName",
      render: (value) => value || "-",
    },
    {
      title: "Employee Tag",
      dataIndex: "isActive",
      key: "isActive",
      render: (isActive) => {
        const active = Boolean(isActive);
        return (
          <span
            style={{
              color: active ? "#089b5a" : "#d4380d",
              fontWeight: 500,
            }}
          >
            {active ? "Active" : "Inactive"}
          </span>
        );
      },
    },
  ];

  const employeeDrawerSummary = (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 38,
        padding: "0 14px",
        border: "1px solid #d0d7de",
        borderRadius: 6,
        fontSize: 14,
        fontWeight: 600,
        color: "#001f3f",
        marginBottom: 12,
        background: "#fff",
      }}
    >
      Active:{" "}
      {
        employeeDrawer.data.filter((employee) => employee.isActive !== false)
          .length
      }
    </div>
  );

  const handleToggleActive = async (record, checked) => {
    setData((prev) =>
      prev.map((item) =>
        item.departmentId === record.departmentId
          ? { ...item, isActive: checked }
          : item,
      ),
    );

    try {
      await instance.put("/Department", {
        departmentId: record.departmentId,
        industryId,
        departmentName: record.name,
        departmentCode: record.code || "",
        isActive: checked,
        createdDate: record.createdDate,
      });

      message.success(
        `${record.name} ${checked ? "activated" : "deactivated"}`,
      );
    } catch {
      setData((prev) =>
        prev.map((item) =>
          item.departmentId === record.departmentId
            ? { ...item, isActive: !checked }
            : item,
        ),
      );

      message.error("Failed to update status");
    }
  };

  const handleSubmit = async (values, type) => {
    try {
      setSubmitting(true);

      const payload = {
        departmentId: type === "edit" ? modalState.record.departmentId : 0,
        industryId,
        departmentName: values.name.trim(),
        departmentCode: type === "edit" ? modalState.record?.code || "" : "",
        isActive: type === "edit" ? modalState.record?.isActive : true,
        createdDate:
          type === "edit"
            ? modalState.record?.createdDate
            : new Date().toISOString(),
      };

      if (type === "add") {
        await instance.post("/Department", payload);
        message.success("Department added successfully!");
      } else {
        await instance.put("/Department", payload);
        message.success("Department updated successfully!");
      }

      await fetchDepartments(pagination.current, pagination.pageSize, searchText);
      closeModal();
    } catch (error) {
      console.error("Submit Error:", error);
      message.error("Operation failed!");
    } finally {
      setSubmitting(false);
    }
  };

  const columns = useMemo(
    () => [
      { title: "Department Name", dataIndex: "name" },
      {
        title: "Employee Count",
        dataIndex: "employeeCount",
        render: (value, record) => (
          <Button
            type="link"
            onClick={() => openEmployeeDrawer(record)}
            style={{
              padding: 0,
              fontWeight: 600,
              textDecoration: "underline",
            }}
          >
            {value ?? 0}
          </Button>
        ),
        sorter: (a, b) => (a.employeeCount || 0) - (b.employeeCount || 0),
        sortDirections: ["ascend", "descend"],
      },
      getActionColumn({
        roleName: "Admin",
        onEdit: (record) => openEdit(record),
        onDelete: (record) => handleToggleActive(record, false),
        recordNameKey: "name",
      }),
    ],
    [employees],
  );

  return (
    <>
      <Main
        title="Department"
        columns={columns}
        dataSource={data}
        rowKey="key"
        loading={loading}
        addButtonTitle="Department"
        onAddClick={openAdd}
        showSearch
        searchValue={searchText}
        onSearchChange={(val) => setSearchText(val)}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) => fetchDepartments(1, size, searchText),
        }}
        extraActions={
          <RefreshButton onRefresh={() => fetchDepartments(pagination.current, pagination.pageSize, searchText)} />
        }
      />

      <PopupModal
        modalState={modalState}
        onClose={closeModal}
        onSubmit={handleSubmit}
        submitting={submitting}
        title="Department"
        fields={DEPARTMENT_FIELDS}
        deleteMessage={modalState.record?.name}
        width={500}
      />

      <DrawerModal
        open={employeeDrawer.open}
        title={employeeDrawer.title}
        dataSource={employeeDrawer.data}
        columns={employeeDrawerColumns}
        summaryContent={employeeDrawerSummary}
        onClose={() =>
          setEmployeeDrawer((prev) => ({
            ...prev,
            open: false,
          }))
        }
      />
    </>
  );
}

export default Department;