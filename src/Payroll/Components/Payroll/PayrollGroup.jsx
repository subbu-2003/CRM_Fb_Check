import { useState, useEffect, useCallback, useRef } from "react";
import { Button, Modal, Tag, message } from "antd";
import { useNavigate } from "react-router-dom";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import PopupModal from "../../../utils/PopupModal";
import { getActionColumn } from "../../../utils/ActionModal";
import instance from "../../../Axios";
import RefreshButton from "../../../Components/button/RefreshButton";
import DrawerModal from "../../../utils/DrawerModal"; // ✅ 1. Import

function PayrollGroup() {
  const navigate = useNavigate();
  const [modalState, setModalState] = useState({ type: null, record: null });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [salaryTypeOptions, setSalaryTypeOptions] = useState([]);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  // ✅ 2. Employee drawer state
  const [employeeDrawer, setEmployeeDrawer] = useState({
    open: false,
    title: "",
    data: [],
  });

  // ✅ Store grouped employees in a ref — no re-render needed
  const groupedEmployeesRef = useRef({});

  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const closeModal = () => setModalState({ type: null, record: null });

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // ── Fetch employee counts ───────────────────────────────────
  const fetchEmployeeMap = useCallback(async () => {
    try {
      const res = await instance.get(
        `/EmployeePayrollGroup/by-industry/${industryId}`,
        { params: { pageNumber: 1, pageSize: 1000 } },
      );
      const list = res.data?.data || [];
      const map = {};
      list.forEach((item) => {
        if (item.payrollGroupId) {
          map[item.payrollGroupId] = (map[item.payrollGroupId] || 0) + 1;
        }
      });
      return map;
    } catch (err) {
      console.error("Error fetching employee counts:", err);
      return {};
    }
  }, [industryId]);

  // ── Fetch payroll groups ────────────────────────────────────
  const fetchPayrollGroups = useCallback(
    async (page = 1, pageSize = 10, search = "") => {
      try {
        setLoading(true);

        const [groupRes, empRes] = await Promise.all([
          instance.get(`/PayrollGroup/getbyindustryid/${industryId}`, {
            params: {
              pageNumber: page,
              pageSize,
              ...(search.trim() ? { search: search.trim() } : {}),
            },
          }),
          instance.get(`/EmployeePayrollGroup/by-industry/${industryId}`, {
            params: { pageNumber: 1, pageSize: 10000 },
          }),
        ]);

        const list = Array.isArray(groupRes.data?.data)
          ? groupRes.data.data
          : [];

        const empList = empRes.data?.data || [];

        // ✅ 3. Build count map AND grouped map simultaneously
        const countMap = {};
        const grouped = {};
        empList.forEach((item) => {
          const gid = item.payrollGroupId;
          if (!gid) return;
          countMap[gid] = (countMap[gid] || 0) + 1;
          if (!grouped[gid]) grouped[gid] = [];
          grouped[gid].push({
            employeeId: item.employeeId ?? item.id,
            employeeCode: item.employeeCode || "—",
            employeeName: item.employeeName || "—",
          });
        });

        // Store in ref so the column renderer can read it without re-renders
        groupedEmployeesRef.current = grouped;

        const tableData = list.map((item) => ({
          key: item.id,
          id: item.id,
          groupName: item.groupName,
          isDefault: item.isDefault,
          salaryTypeId: item.salaryTypeId,
          isCompliance: item.isCompliance,
          employeeCount: countMap[item.id] ?? 0,
          createdOn: formatDate(item.createdDate),
          lastEditedOn: formatDate(item.modifiedDate),
        }));

        setData(tableData);
        setPagination((prev) => ({
          ...prev,
          current: page,
          pageSize,
          total: groupRes.data?.totalCount ?? list.length,
        }));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [industryId],
  );

  // ✅ 4. Open drawer with employees for this group
  const openEmployeeDrawer = (record) => {
    setEmployeeDrawer({
      open: true,
      title: `${record.groupName} — Assigned Employees`,
      data: groupedEmployeesRef.current[record.id] || [],
    });
  };

  // ── Initial load ────────────────────────────────────────────
  useEffect(() => {
    fetchPayrollGroups(1, pagination.pageSize, "");
  }, []);

  // ── Debounced search ────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPayrollGroups(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  // ── Salary types ────────────────────────────────────────────
  useEffect(() => {
    instance
      .get("/SalaryType/GetAll")
      .then((res) =>
        setSalaryTypeOptions(
          res.data.map((item) => ({
            label: item.salaryTypeName,
            value: item.salaryTypeId,
          })),
        ),
      )
      .catch((err) => console.error("Error fetching salary types:", err));
  }, []);

  const handlePageChange = (page, pageSize) => {
    fetchPayrollGroups(page, pageSize, searchText);
  };

  // ── Add / Edit submit ───────────────────────────────────────
  const handleSubmit = async (values) => {
    try {
      setSubmitLoading(true);
      const isEdit = modalState.type === "edit";

      const isDuplicate = data.some(
        (item) =>
          item.groupName.toLowerCase() ===
            values.groupName.trim().toLowerCase() &&
          (!isEdit || item.id !== modalState.record.id),
      );

      if (isDuplicate) {
        message.error("Group name already exists!");
        setSubmitLoading(false);
        return;
      }

      const payload = {
        id: isEdit ? modalState.record.id : 0,
        industryId,
        groupName: values.groupName,
        salaryTypeId:
          values.salaryTypeId ??
          modalState.record?.salaryTypeId ??
          salaryTypeOptions[0]?.value ??
          1,
        isCompliance: true,
        isDefault: modalState.record?.isDefault || false,
      };

      if (isEdit) {
        await instance.put("/PayrollGroup", payload);
      } else {
        await instance.post("/PayrollGroup", payload);
      }

      message.success(
        `Payroll Group ${isEdit ? "updated" : "created"} successfully`,
      );
      closeModal();
      fetchPayrollGroups(
        isEdit ? pagination.current : 1,
        pagination.pageSize,
        searchText,
      );
    } catch (error) {
      console.error("Save Error:", error);
      message.error("Failed to save payroll group");
    } finally {
      setSubmitLoading(false);
    }
  };

  // ── Delete ──────────────────────────────────────────────────
  // const handleDelete = async (record) => {
  //   try {
  //     await instance.delete(`/PayrollGroup/${record.id}`);
  //     message.success("Payroll Group deleted successfully");

  //     const newPage =
  //       data.length === 1 && pagination.current > 1
  //         ? pagination.current - 1
  //         : pagination.current;

  //     fetchPayrollGroups(newPage, pagination.pageSize, searchText);
  //   } catch (error) {
  //     console.error("Delete Error:", error);
  //     message.error("Failed to delete payroll group");
  //   }
  // };

  const PAYROLL_FIELDS = [
    {
      name: "groupName",
      label: "Group Name",
      placeholder: "Enter Name",
      required: true,
      colSpan: 24,
      onInputChange: (value) => value.replace(/[^a-zA-Z\s]/g, ""),
      rules: [
        { required: true, message: "Please enter group name" },
        { max: 30, message: "Group name cannot exceed 30 characters" },
        {
          validator: (_, value) => {
            if (!value) return Promise.resolve();
            const isEdit = modalState.type === "edit";
            const isDuplicate = data.some(
              (item) =>
                item.groupName.toLowerCase() === value.trim().toLowerCase() &&
                (!isEdit || item.id !== modalState.record?.id),
            );
            if (isDuplicate)
              return Promise.reject(new Error("Group name already exists"));
            return Promise.resolve();
          },
        },
      ],
    },
    // {
    //   name: "salaryTypeId",
    //   label: "Payroll Type",
    //   type: "select",
    //   required: true,
    //   errorMessage: "Please select payroll type",
    //   options: salaryTypeOptions,
    //   colSpan: 12,
    // },
  ];

  // ✅ Drawer columns
  const employeeDrawerColumns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      key: "employeeCode",
      render: (value) => value || "—",
    },
    {
      title: "Employee Name",
      dataIndex: "employeeName",
      key: "employeeName",
      render: (value) => value || "—",
    },
  ];

  const columns = [
    {
      title: "Group Name",
      dataIndex: "groupName",
      ...getColumnFilterProps(data, "groupName"),
      render: (val, record) => (
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {val}
          {record.isDefault && (
            <Tag
              color="blue"
              style={{
                fontSize: 11,
                padding: "0 6px",
                borderRadius: 4,
                fontWeight: 500,
              }}
            >
              Default
            </Tag>
          )}
        </span>
      ),
    },
    {
      title: "Employee Count",
      dataIndex: "employeeCount",
      align: "left",
      // ✅ 4. Clickable button — same style as Department.jsx
      render: (val, record) => (
        <Button
          type="link"
          onClick={() => openEmployeeDrawer(record)}
          style={{ padding: 0, fontWeight: 600, textDecoration: "underline" }}
        >
          {val}
        </Button>
      ),
    },
    {
      title: "Created On",
      dataIndex: "createdOn",
      ...getColumnFilterProps(data, "createdOn"),
    },
    {
      title: "Last Edited On",
      dataIndex: "lastEditedOn",
      ...getColumnFilterProps(data, "lastEditedOn"),
    },
    getActionColumn({
      roleName: "Admin",
      onEdit: (record) => setModalState({ type: "edit", record }),
      // onDelete: handleDelete,
      recordNameKey: "groupName",
    }),
  ];

  return (
    <>
      <Main
        title="Payroll Group"
        columns={columns}
        dataSource={data}
        rowKey="key"
        loading={loading}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        addButtonTitle="Payroll Group"
        onAddClick={() => setModalState({ type: "add", record: null })}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) =>
            fetchPayrollGroups(1, size, searchText),
        }}
        extraActions={
          <RefreshButton
            onRefresh={() =>
              fetchPayrollGroups(
                pagination.current,
                pagination.pageSize,
                searchText,
              )
            }
          />
        }
      />

      <PopupModal
        modalState={modalState}
        onClose={closeModal}
        onSubmit={handleSubmit}
        confirmLoading={submitLoading}
        title="Payroll Group"
        fields={PAYROLL_FIELDS}
        initialValues={modalState.record}
        width={500}
      />

      {/* ✅ 5. Employee drawer */}
      <DrawerModal
        open={employeeDrawer.open}
        title={employeeDrawer.title}
        dataSource={employeeDrawer.data}
        columns={employeeDrawerColumns}
        rowKey="employeeId"
        onClose={() => setEmployeeDrawer((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

export default PayrollGroup;
