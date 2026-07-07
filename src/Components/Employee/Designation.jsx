import { useState, useEffect, useMemo } from "react";
import { Button, message } from "antd";
import Main from "../../layout/Main";
import PopupModal from "../../utils/PopupModal";
import DrawerModal from "../../utils/DrawerModal";
import { getActionColumn } from "../../utils/ActionModal";
import instance from "../../Axios";
import RefreshButton from "../button/RefreshButton";

function Designation() {
  const [data, setData] = useState([]);
  const [departments, setDepartments] = useState([]);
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

  const fetchDesignation = async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);

      const params = {
        industryId,
        pageNumber: page,
        pageSize,
        ...(search ? { search } : {}),
      };

      const [designationResult, employeeResult] = await Promise.allSettled([
        instance.get(`/Designation/paged`, { params }),
        instance.get("/EmployeeDynamic/paged", {
          params: {
            industryId,
            PageNumber: 1,
            PageSize: 99999,
          },
        }),
      ]);

      if (designationResult.status !== "fulfilled") {
        throw designationResult.reason;
      }

      const employeesData =
        employeeResult.status === "fulfilled"
          ? employeeResult.value.data?.data || []
          : [];

      const mappedEmployees = employeesData.map((item) => {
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

      setEmployees(mappedEmployees);

      const employeeCounts = mappedEmployees.reduce((counts, item) => {
        const designationId = Number(item.designationId);
        if (!designationId) return counts;
        counts[designationId] = (counts[designationId] || 0) + 1;
        return counts;
      }, {});

      // Handle both response shapes: { data: { totalCount, data: [...] } } or { totalCount, data: [...] }
      const resData = designationResult.value.data;
      const list = resData?.data?.data ?? resData?.data ?? [];
      const totalCount = resData?.data?.totalCount ?? resData?.totalCount ?? list.length;

      const formatted = list.map((item) => ({
        key: item.designationId,
        designationId: item.designationId,
        name: item.designationName,
        employeeCount:
          item.employeeCount ??
          item.EmployeeCount ??
          employeeCounts[Number(item.designationId)] ??
          0,
        level: item.level,
        departmentId: item.departmentId,
        isActive: item.isActive,
        createdDate: item.createdDate,
      }));

      setData(formatted);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: totalCount,
      }));
    } catch (err) {
      message.error("Failed to load designations");
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await instance.get(`/Department/by-industry/${industryId}`);
      const deptOptions = res.data.map((d) => ({
        label: d.departmentName,
        value: d.departmentId,
      }));
      setDepartments(deptOptions);
    } catch (err) {
      message.error("Failed to load departments");
    }
  };

  useEffect(() => {
    fetchDesignation(1, pagination.pageSize, "");
    fetchDepartments();
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDesignation(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const handlePageChange = (page, pageSize) => {
    fetchDesignation(page, pageSize, searchText);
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
          Number(employee.designationId) === Number(record.designationId),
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
        item.designationId === record.designationId
          ? { ...item, isActive: checked }
          : item,
      ),
    );

    try {
      await instance.put("/Designation", {
        designationId: record.designationId,
        industryId,
        designationName: record.name,
        departmentId: Number(record.departmentId),
        level: record.level || "",
        isActive: checked,
        createdDate: record.createdDate,
      });

      message.success(
        `${record.name} ${checked ? "activated" : "deactivated"}`,
      );
    } catch (err) {
      setData((prev) =>
        prev.map((item) =>
          item.designationId === record.designationId
            ? { ...item, isActive: !checked }
            : item,
        ),
      );

      message.error("Failed to update status");
    }
  };

  const DESIGNATION_FIELDS = [
    {
      name: "departmentId",
      label: "Department",
      type: "select",
      options: departments,
      placeholder: "Select Department",
      required: true,
      errorMessage: "Please select department",
      colSpan: 12,
    },
    {
      name: "name",
      label: "Designation Name",
      placeholder: "Enter designation",
      required: true,
      colSpan: 12,
      rules: [
        { required: true, message: "Please enter designation name" },
        { max: 30, message: "Designation name cannot exceed 30 characters" },
        { pattern: /^[a-zA-Z\s]*$/, message: "Only letters are allowed, no numbers or special characters" },
      ],
    },
    {
      name: "level",
      label: "Level",
      placeholder: "Enter level",
      required: false,
      colSpan: 12,
    },
  ];

  const handleSubmit = async (values, type) => {
    try {
      setSubmitting(true);

      const payload = {
        designationId: type === "edit" ? modalState.record.designationId : 0,
        industryId,
        designationName: values.name?.trim() || "",
        departmentId: Number(values.departmentId),
        level: values.level?.trim() || "",
        isActive: type === "edit" ? modalState.record?.isActive : true,
      };

      if (type === "add") {
        await instance.post("/Designation", payload);
        message.success("Designation added successfully!");
      } else {
        await instance.put("/Designation", payload);
        message.success("Designation updated successfully!");
      }

      await fetchDesignation(pagination.current, pagination.pageSize, searchText);
      closeModal();
    } catch (err) {
      console.error(err);
      message.error("Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        title: "Designation Name",
        dataIndex: "name",
      },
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
      {
        title: "Level",
        dataIndex: "level",
      },
      getActionColumn({
        roleName: "Admin",
        onEdit: (record) => openEdit(record),
        onDelete: (record) => handleToggleActive(record, false),
        recordNameKey: "name",
      }),
    ],
    [data, employees],
  );

  return (
    <>
      <Main
        title="Designation"
        columns={columns}
        dataSource={data}
        rowKey="key"
        loading={loading}
        addButtonTitle="Designation"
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
          onShowSizeChange: (_, size) => fetchDesignation(1, size, searchText),
        }}
        extraActions={
          <RefreshButton onRefresh={() => fetchDesignation(pagination.current, pagination.pageSize, searchText)} />
        }
      />

      <PopupModal
        modalState={modalState}
        onClose={closeModal}
        onSubmit={handleSubmit}
        submitting={submitting}
        title="Designation"
        fields={DESIGNATION_FIELDS}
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

export default Designation;