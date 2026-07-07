import { useState, useEffect, useMemo } from "react";
import { Button, Select, Spin, message } from "antd";
import { useNavigate } from "react-router-dom";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import PopupModal from "../../../utils/PopupModal";
import instance from "../../../Axios";
import { getActionColumn } from "../../../utils/ActionModal";
import SelectAllModal from "../../../utils/SelectAllModal";
import RefreshButton from "../../../Components/button/RefreshButton";

function AssignPayrollGroup() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false); // ✅ separate loader for modal submit
  const [selectedPayrollGroup, setSelectedPayrollGroup] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [selectedRowsMap, setSelectedRowsMap] = useState({});

  const [selectAllModalVisible, setSelectAllModalVisible] = useState(false);
  const [isAllPagesSelected, setIsAllPagesSelected] = useState(false);
  const [allPagesData, setAllPagesData] = useState([]);
  const [modalState, setModalState] = useState({ type: null, record: null });
  const [payrollOptions, setPayrollOptions] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [filterLoading, setFilterLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const industryId = Number(localStorage.getItem("industryId")) || 1;

  const openModal = (record = null, type = "add") => {
    setSelectedRecord(record);
    setModalState({ type, record });
  };

  const closeModal = () => {
    setModalState({ type: null, record: null });
    setSelectedRecord(null);
  };

  const [allData, setAllData] = useState([]);

  // 🔄 Keep EmployeeSalary.PayrollGroupId in sync when group changes here
  const syncEmployeeSalaryGroup = async (employeeId, payrollGroupId) => {
    try {
      const res = await instance.get(
        `/EmployeeSalary/by-employee/${employeeId}/${industryId}`,
      );
      const existing = res.data?.[0];

      if (!existing) return;

      await instance.put("/EmployeeSalary", {
        employeeSalaryId: existing.employeeSalaryId,
        industryId,
        employeeId,
        salaryTypeId: existing.salaryTypeId,
        payrollGroupId,
        basic: existing.basic,
        hra: existing.hra,
        allowance: existing.allowance,
        updatedDate: new Date().toISOString(),
      });
    } catch (err) {
      console.warn(`No EmployeeSalary record to sync for employee ${employeeId}`);
    }
  };

  // ✅ Fetch employees for dropdown
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const [employeeRes, mappingRes] = await Promise.all([
          instance.get(`/Employee/industry/${industryId}`),
          instance.get(`/EmployeePayrollGroup/by-industry/${industryId}`, {
            params: {
              pageNumber: 1,
              pageSize: 99999,
            },
          }),
        ]);

        const assignedEmployeeIds = new Set(
          (mappingRes.data?.data || []).map((x) => Number(x.employeeId)),
        );

        const options = employeeRes.data
          .filter((emp) => !assignedEmployeeIds.has(Number(emp.employeeId)))
          .map((emp) => ({
            label: emp.employeeName,
            value: emp.employeeId.toString(),
          }));

        setEmployeeOptions(options);
      } catch (err) {
        console.error("Error fetching employees:", err);
      }
    };

    fetchEmployees();
  }, [industryId]);

  // ✅ Fixed handleSubmit: POST for new single, PUT for bulk
  const handleSubmit = async (values) => {
    try {
      setSubmitLoading(true);

      if (!values.payrollGroup) return;

      const payrollGroupId = Number(values.payrollGroup);
      let affectedEmployeeIds = [];

      // ─── CASE 1: Row-level single assign (from action menu) ───────────
      if (modalState.record !== null) {
        const employeeId = Number(modalState.record.employeeId);
        const hasExistingMapping =
          modalState.record.payrollGroup &&
          modalState.record.payrollGroup !== "N/A";

        if (hasExistingMapping) {
          // Employee already has a group → PUT bulk-update
          await instance.put("/EmployeePayrollGroup/bulk-update", {
            industryId,
            payrollGroupId,
            employeeIds: [employeeId],
          });
        } else {
          // Employee has no group yet → POST
          await instance.post("/EmployeePayrollGroup", {
            id: 0,
            employeeId,
            payrollGroupId,
            industryId,
            assignedDate: new Date().toISOString(),
            updatedDate: new Date().toISOString(),
            isActive: true,
          });
        }

        affectedEmployeeIds = [employeeId];

        // ─── CASE 2: Bulk from checked rows ───────────────────────────────
      } else if (selectedRowKeys.length > 0) {
        const selectedRows = isAllPagesSelected
          ? allPagesData
          : selectedRowKeys
              .map((key) => data.find((d) => d.key === key))
              .filter(Boolean);

        // Split into: already have a group vs never assigned
        const withMapping = selectedRows.filter(
          (r) => r.payrollGroup && r.payrollGroup !== "N/A",
        );
        const withoutMapping = selectedRows.filter(
          (r) => !r.payrollGroup || r.payrollGroup === "N/A",
        );

        // PUT for those who already have a mapping
        if (withMapping.length > 0) {
          await instance.put("/EmployeePayrollGroup/bulk-update", {
            industryId,
            payrollGroupId,
            employeeIds: withMapping.map((r) => Number(r.employeeId)),
          });
        }

        // POST individually for those who don't have a mapping yet
        for (const row of withoutMapping) {
          await instance.post("/EmployeePayrollGroup", {
            id: 0,
            employeeId: Number(row.employeeId),
            payrollGroupId,
            industryId,
            assignedDate: new Date().toISOString(),
            updatedDate: new Date().toISOString(),
            isActive: true,
          });
        }

        affectedEmployeeIds = selectedRows.map((r) => Number(r.employeeId));

        // ─── CASE 3: Manual employee select (Assign Group header button) ──
      } else if (values.employeeIds?.length > 0) {
        const selectedEmployeeIds = values.employeeIds.map(Number);

        // Check which employees already exist in table data (have a mapping)
        const withMapping = selectedEmployeeIds.filter((empId) =>
          data.some(
            (d) =>
              Number(d.employeeId) === empId &&
              d.payrollGroup &&
              d.payrollGroup !== "N/A",
          ),
        );
        const withoutMapping = selectedEmployeeIds.filter(
          (empId) => !withMapping.includes(empId),
        );

        // PUT for employees who already have a mapping
        if (withMapping.length > 0) {
          await instance.put("/EmployeePayrollGroup/bulk-update", {
            industryId,
            payrollGroupId,
            employeeIds: withMapping,
          });
        }

        // POST for employees with no existing mapping
        for (const empId of withoutMapping) {
          await instance.post("/EmployeePayrollGroup", {
            id: 0,
            employeeId: empId,
            payrollGroupId,
            industryId,
            assignedDate: new Date().toISOString(),
            updatedDate: new Date().toISOString(),
            isActive: true,
          });
        }

        affectedEmployeeIds = selectedEmployeeIds;
      }

      // 🔄 Keep EmployeeSalary.PayrollGroupId in sync for every affected employee
      await Promise.all(
        affectedEmployeeIds.map((empId) =>
          syncEmployeeSalaryGroup(empId, payrollGroupId),
        ),
      );

      await fetchEmployeePayrollData(
        pagination.current,
        pagination.pageSize,
        searchText,
      );
      message.success("Payroll group assigned successfully");
      setSelectedRowKeys([]);
      closeModal();
    } catch (err) {
      console.error("Submit failed:", err);
      console.error("API error:", err.response?.data);
      message.error("Failed to assign payroll group");
    } finally {
      setSubmitLoading(false);
    }
  };

  const fetchEmployeePayrollData = async (page = 1, pageSize = 10) => {
    try {
      setLoading(true);

      const groupRes = await instance.get(
        `/PayrollGroup/getbyindustryid/${industryId}`,
      );

      const payrollOptionsMapped = (groupRes.data?.data || []).map((item) => ({
        label: item.groupName,
        value: item.id.toString(),
      }));

      setPayrollOptions(payrollOptionsMapped);

      const res = await instance.get(
        `/EmployeePayrollGroup/by-industry/${industryId}`,
        {
          params: {
            pageNumber: page,
            pageSize,
          },
        },
      );

      const list = res.data?.data || [];

      const mappedData = list.map((item) => ({
        key: item.id,
        employeeId: item.employeeId,
        employeeCode: item.employeeCode,
        name: item.employeeName,
        department: item.departmentName || "N/A",
        designation: item.designationName || "N/A",
        payrollGroupId: item.payrollGroupId,
        payrollGroup: item.groupName || "N/A",
      }));

      setAllData(mappedData); // ✅ store full dataset
      setData(mappedData); // default view

      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: res.data?.totalCount || 0,
      }));
    } finally {
      setLoading(false);
    }
  };

  const fetchAllPages = async () => {
    try {
      const res = await instance.get(
        `/EmployeePayrollGroup/by-industry/${industryId}`,
        {
          params: {
            pageNumber: 1,
            pageSize: pagination.total || 9999,
            ...(searchText ? { search: searchText } : {}),
          },
        },
      );

      const list = res.data?.data || [];

      return list.map((item) => ({
        key: item.id,
        employeeId: item.employeeId,
        employeeCode: item.employeeCode,
        name: item.employeeName,
        department: item.departmentName || "N/A",
        designation: item.designationName || "N/A",
        payrollGroupId: item.payrollGroupId,
        payrollGroup: item.groupName || "N/A",
      }));
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  useEffect(() => {
    setIsAllPagesSelected(false);
    setAllPagesData([]);
    setSelectedRowKeys([]);
    setSelectedRowsMap({});
  }, [searchText]);

  useEffect(() => {
    fetchEmployeePayrollData(1, pagination.pageSize, "");
  }, []);

  const handlePageChange = (page, pageSize) => {
    fetchEmployeePayrollData(page, pageSize);
  };

  // ✅ Fields when opening from row action (only payroll group radio)
  const GROUP_ONLY_FIELDS = [
    {
      name: "payrollGroup",
      label: "Payroll Group",
      type: "radio",
      required: true,
      errorMessage: "Please select a payroll group",
      options: payrollOptions,
      colSpan: 24,
    },
  ];

  // ✅ Fields when bulk assigning from header button (no rows selected)

  const columns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      fixed: "left",
      ...getColumnFilterProps(data, "employeeCode"),
    },
    {
      title: "Employee Name",
      dataIndex: "name",
      fixed: "left",
      ...getColumnFilterProps(data, "name"),
    },
    {
      title: "Department",
      dataIndex: "department",
      ...getColumnFilterProps(data, "department"),
    },
    {
      title: "Designation",
      dataIndex: "designation",
      ...getColumnFilterProps(data, "designation"),
    },
    {
      title: "Payroll Group",
      dataIndex: "payrollGroup",
      ...getColumnFilterProps(data, "payrollGroup"),
    },
    getActionColumn({
      columnProps: { width: 80, fixed: "right" },
      extraItems: [
        {
          key: "assign",
          label: "Assign Payroll Group",
          onClick: (record) => openModal(record, "add"),
        },
      ],
    }),
  ];

  const extraActions = (
    <div className="d-flex gap-2 align-items-center">
      <Select
        value={selectedPayrollGroup}
        allowClear
        placeholder="Select Payroll Group"
        showSearch
        filterOption={(input, option) =>
          option.label.toLowerCase().includes(input.toLowerCase())
        }
        onChange={(value) => {
          setSelectedPayrollGroup(value);
          setFilterLoading(true);
          setTimeout(() => {
            if (!value) {
              setFilteredData([]);
            } else {
              const filtered = data.filter(
                (item) => item.payrollGroupId === Number(value),
              );
              setFilteredData(filtered);
            }
            setFilterLoading(false);
          }, 300);
        }}
        style={{ width: 200 }}
        options={payrollOptions}
      />
      <RefreshButton
        onRefresh={() =>
          fetchEmployeePayrollData(
            pagination.current,
            pagination.pageSize,
            searchText,
          )
        }
      />
    </div>
  );

  // ✅ Fixed: use filteredData when active filter, else use data
  const tableDataSource = filteredData.length > 0 ? filteredData : data;

  const currentPageKeys = useMemo(
    () => tableDataSource.map((r) => r.key),
    [tableDataSource],
  );

  const filteredEmployeeOptions = employeeOptions.filter((emp) => {
    return !data.some((d) => Number(d.employeeId) === Number(emp.value));
  });

  const ASSIGN_FIELDS = [
    {
      name: "employeeIds",
      label: "Employee Name",
      type: "select",
      mode: "multiple",
      allowClear: true,
      showSearch: true, // ✅ enable search
      optionFilterProp: "label", // ✅ search by employee name
      filterOption: (input, option) =>
        option?.label?.toLowerCase().includes(input.toLowerCase()),

      required: true,
      errorMessage: "Please select at least one employee",
      options: filteredEmployeeOptions,
      colSpan: 24,
    },
    {
      name: "payrollGroup",
      label: "Payroll Group",
      type: "radio",
      required: true,
      errorMessage: "Please select a payroll group",
      options: payrollOptions,
      colSpan: 24,
    },
  ];

  const handleSelectThisPage = () => {
    const map = {};

    tableDataSource.forEach((r) => {
      map[r.key] = r;
    });

    setSelectedRowKeys(currentPageKeys);
    setSelectedRowsMap(map);

    setIsAllPagesSelected(false);
    setAllPagesData([]);
    setSelectAllModalVisible(false);
  };

  const handleSelectAllPages = async () => {
    setSelectAllModalVisible(false);

    setLoading(true);
    const rows = await fetchAllPages();
    setLoading(false);

    setAllPagesData(rows);
    setIsAllPagesSelected(true);

    const map = {};

    rows.forEach((r) => {
      map[r.key] = r;
    });

    setSelectedRowsMap(map);
    setSelectedRowKeys(rows.map((r) => r.key));
  };

  useEffect(() => {
  if (!searchText) {
    setData(allData);
    return;
  }

  const lowerSearch = searchText.toLowerCase();

  const filtered = allData.filter((item) =>
    Object.values(item).some((val) =>
      String(val).toLowerCase().includes(lowerSearch)
    )
  );

  setData(filtered);
}, [searchText, allData]);

  return (
    <>
      <SelectAllModal
        open={selectAllModalVisible}
        onCancel={() => setSelectAllModalVisible(false)}
        onSelectPage={handleSelectThisPage}
        onSelectAll={handleSelectAllPages}
        pageSize={pagination.pageSize}
        total={pagination.total}
      />
      <Main
        title={
          <span>
            Assign Payroll Group{" "}
            <span style={{ color: "#1677ff", fontWeight: 600 }}></span>
          </span>
        }
        columns={columns}
        loading={loading || filterLoading}
        dataSource={tableDataSource} // ✅ fixed
        rowKey="key"
        extraActions={extraActions}
        rowSelection={{
          type: "checkbox",

          selectedRowKeys: isAllPagesSelected
            ? allPagesData.map((r) => r.key)
            : selectedRowKeys,

          onChange: (keys, rows) => {
            if (isAllPagesSelected) {
              setIsAllPagesSelected(false);
              setAllPagesData([]);
            }

            setSelectedRowKeys((prev) => {
              const otherPageKeys = prev.filter(
                (k) => !currentPageKeys.includes(k),
              );
              return [...otherPageKeys, ...keys];
            });

            setSelectedRowsMap((prev) => {
              const next = { ...prev };

              currentPageKeys.forEach((k) => {
                if (!keys.includes(k)) delete next[k];
              });

              rows.forEach((r) => {
                next[r.key] = r;
              });

              return next;
            });
          },

          onSelectAll: (selected) => {
            if (selected) {
              const morePagesExist = pagination.total > pagination.pageSize;

              if (morePagesExist) {
                setSelectAllModalVisible(true);
              } else {
                const map = {};

                tableDataSource.forEach((r) => {
                  map[r.key] = r;
                });

                setSelectedRowKeys(currentPageKeys);
                setSelectedRowsMap(map);
              }
            } else {
              setIsAllPagesSelected(false);
              setAllPagesData([]);
              setSelectedRowKeys([]);
              setSelectedRowsMap({});
            }
          },
        }}
        showSearch
        searchValue={searchText}
        onSearchChange={(val) => setSearchText(val)}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) =>
            fetchEmployeePayrollData(1, size, searchText),
        }}
        addButtonTitle="Assign Group"
        onAddClick={() => openModal(null, "add")}
      />

      {/* ✅ Modal with submit loading state */}
      <PopupModal
        modalState={modalState}
        onClose={closeModal}
        onSubmit={handleSubmit}
        confirmLoading={submitLoading} // ✅ pass loader to modal
        title="Assign Payroll Group"
        fields={
          modalState.record !== null
            ? GROUP_ONLY_FIELDS // row-level: only radio
            : selectedRowKeys.length > 0
              ? GROUP_ONLY_FIELDS // bulk via checkbox: only radio (employees already selected)
              : ASSIGN_FIELDS // header button: show employee select + radio
        }
        width={450}
      />
    </>
  );
}

export default AssignPayrollGroup;
