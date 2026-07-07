import React, { useState, useMemo, useEffect } from "react";
import { Button, Modal, Select, Form, message } from "antd";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import instance from "../../../Axios";
import SelectAllModal from "../../../utils/SelectAllModal";
import RefreshButton from "../../../Components/button/RefreshButton";

const { Option } = Select;

const AssignShift = () => {
  const [form] = Form.useForm();

  // ─── Selection state ───────────────────────────────────────────────────────
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [selectedRowsMap, setSelectedRowsMap] = useState({});
  const [selectAllModalVisible, setSelectAllModalVisible] = useState(false);
  const [isAllPagesSelected, setIsAllPagesSelected] = useState(false);

  // ─── Data / loading ────────────────────────────────────────────────────────
  const [data, setData] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // ─── Pagination & search ───────────────────────────────────────────────────
  const [searchText, setSearchText] = useState("");
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });

  const roleName = localStorage.getItem("roleName");
  const employeeId = Number(localStorage.getItem("employeeId")) || 0;
  const industryId = Number(localStorage.getItem("industryId")) || 1;

  // ─── Filtered data (client-side search) ───────────────────────────────────
  const filteredData = useMemo(
    () =>
      data.filter((item) =>
        Object.values(item).some((val) =>
          String(val ?? "")
            .toLowerCase()
            .includes(searchText.toLowerCase()),
        ),
      ),
    [data, searchText],
  );

  // Keys on the current visible page
  const currentPageKeys = useMemo(() => {
    const start = (pagination.current - 1) * pagination.pageSize;
    return filteredData
      .slice(start, start + pagination.pageSize)
      .map((r) => r.id);
  }, [filteredData, pagination]);

  // ─── Fetch employees ───────────────────────────────────────────────────────
  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const empRes = await instance.get(
        `/employee-shift/employees-by-industry/${industryId}`,
      );
      const employeeList = Array.isArray(empRes.data)
        ? empRes.data
        : (empRes.data?.data ?? []);

      const shiftsRes = await instance.get(`/shifts/by-industry/${industryId}`);
      const shiftsList = shiftsRes.data?.data ?? shiftsRes.data ?? [];
      const shiftMap = {};
      shiftsList.forEach((s) => {
        shiftMap[s.shiftId] = s.shiftName;
      });

      const mapEmployee = (emp, index) => {
        const shiftId = emp.shift?.shiftId ?? null;
        const validShiftExists = shiftId && shiftMap[shiftId];
        return {
          id: `${emp.employeeId}-${index}`,
          employeeId: emp.employeeId,
          shiftId: validShiftExists ? shiftId : null,
          name: emp.employeeName ?? "-",
          department: emp.department?.departmentName ?? "-",
          designation: emp.designation?.designationName ?? "-",
          branch: emp.branchName ?? "-",
          shift: validShiftExists ? shiftMap[shiftId] : "Not Assigned",
        };
      };

      const mapped = employeeList.map(mapEmployee);
      setData(
        roleName !== "Admin"
          ? mapped.filter((e) => e.employeeId === employeeId)
          : mapped,
      );
    } catch (err) {
      console.error("Fetch employees error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchShifts = async () => {
    try {
      const res = await instance.get(`/shifts/by-industry/${industryId}`);
      const list = res.data.data ?? res.data;
      setShifts(list);
    } catch (err) {
      console.error("Fetch shifts error:", err);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchShifts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [industryId]);

  // ─── Row selection config ──────────────────────────────────────────────────
  const rowSelection =
    roleName === "Admin"
      ? {
          selectedRowKeys: isAllPagesSelected
            ? filteredData.map((r) => r.id)
            : selectedRowKeys,

          onChange: (keys, rows) => {
            if (isAllPagesSelected) setIsAllPagesSelected(false);
            setSelectedRowKeys(keys);
            setSelectedRowsMap((prev) => {
              const next = { ...prev };
              currentPageKeys.forEach((k) => {
                if (!keys.includes(k)) delete next[k];
              });
              rows.forEach((r) => {
                next[r.id] = r;
              });
              return next;
            });
          },

          onSelectAll: (selected) => {
            if (selected) {
              const morePagesExist = filteredData.length > pagination.pageSize;
              if (morePagesExist) {
                setSelectAllModalVisible(true);
              } else {
                const map = {};
                filteredData.forEach((r) => {
                  map[r.id] = r;
                });
                setSelectedRowKeys(filteredData.map((r) => r.id));
                setSelectedRowsMap(map);
              }
            } else {
              setIsAllPagesSelected(false);
              setSelectedRowKeys([]);
              setSelectedRowsMap({});
            }
          },
        }
      : null;

  // ─── SelectAllModal handlers ───────────────────────────────────────────────
  const handleSelectThisPage = () => {
    const pageRows = filteredData.slice(
      (pagination.current - 1) * pagination.pageSize,
      pagination.current * pagination.pageSize,
    );
    const map = {};
    pageRows.forEach((r) => {
      map[r.id] = r;
    });
    setSelectedRowKeys(pageRows.map((r) => r.id));
    setSelectedRowsMap(map);
    setIsAllPagesSelected(false);
    setSelectAllModalVisible(false);
  };

  const handleSelectAllPages = () => {
    const map = {};
    filteredData.forEach((r) => {
      map[r.id] = r;
    });
    setSelectedRowKeys(filteredData.map((r) => r.id));
    setSelectedRowsMap(map);
    setIsAllPagesSelected(true);
    setSelectAllModalVisible(false);
  };

  // ─── Assign shift ──────────────────────────────────────────────────────────
  const handleAssignClick = () => {
    const count = isAllPagesSelected
      ? filteredData.length
      : Object.keys(selectedRowsMap).length;
    if (count === 0) {
      message.warning("Please select at least one employee");
      return;
    }
    setModalOpen(true);
  };

  const handleClose = () => {
    form.resetFields();
    setModalOpen(false);
  };

  const handleSubmit = () => {
    form
      .validateFields()
      .then(async (values) => {
        try {
          setSubmitting(true);
          const selectedIds = isAllPagesSelected
            ? filteredData.map((r) => r.employeeId)
            : Object.values(selectedRowsMap).map((r) => r.employeeId);

          await instance.post(`/employee-shift/bulk`, {
            industryId,
            shiftId: values.shiftId,
            employeeIds: selectedIds,
          });
          message.success(
            `Shift assigned to ${selectedIds.length} employee(s) successfully`,
          );
          form.resetFields();
          setModalOpen(false);
          setSelectedRowKeys([]);
          setSelectedRowsMap({});
          setIsAllPagesSelected(false);
          fetchEmployees();
        } catch (err) {
          console.error("Assign error:", err);
          message.error("Failed to assign shift");
        } finally {
          setSubmitting(false);
        }
      })
      .catch(() => {});
  };

  const selectedCount = isAllPagesSelected
    ? filteredData.length
    : Object.keys(selectedRowsMap).length;

  // ─── Columns ───────────────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      {
        title: "Employee Name",
        dataIndex: "name",
        key: "name",
        width: 200,
        ...getColumnFilterProps(data, "name"),
      },
      {
        title: "Department",
        dataIndex: "department",
        key: "department",
        width: 150,
        ...getColumnFilterProps(data, "department"),
      },
      {
        title: "Designation",
        dataIndex: "designation",
        key: "designation",
        width: 150,
        ...getColumnFilterProps(data, "designation"),
      },
      {
        title: "Current Shift",
        dataIndex: "shift",
        key: "shift",
        width: 150,
        ...getColumnFilterProps(data, "shift"),
      },
    ],
    [data],
  );

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ─── Reusable cross-page selection modal ─── */}
      <SelectAllModal
        open={selectAllModalVisible}
        onCancel={() => setSelectAllModalVisible(false)}
        onSelectPage={handleSelectThisPage}
        onSelectAll={handleSelectAllPages}
        pageSize={Math.min(pagination.pageSize, filteredData.length)}
        total={filteredData.length}
      />

      <Main
        title="Assign Shift Employees"
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) =>
            setPagination({ current: page, pageSize }),
        }}
        showSearch={roleName === "Admin"}
        searchValue={searchText}
        onSearchChange={(val) => {
          setSearchText(val);
          setPagination((p) => ({ ...p, current: 1 }));
          setSelectedRowKeys([]);
          setSelectedRowsMap({});
          setIsAllPagesSelected(false);
        }}
        dataSource={filteredData}
        rowSelection={rowSelection}
        addButtonTitle={roleName === "Admin" ? "Assign Shift" : undefined}
        onAddClick={roleName === "Admin" ? () => setModalOpen(true) : undefined}
        addButtonDisabled={roleName === "Admin" && selectedCount === 0}
        extraActions={<RefreshButton
          onRefresh={fetchEmployees} />}
      />

      {/* Assign shift modal */}
      <Modal
        title={`Assign Shift${selectedCount > 0 ? ` (${selectedCount} employee${selectedCount > 1 ? "s" : ""} selected)` : ""}`}
        open={modalOpen}
        onCancel={handleClose}
        maskClosable={false}
        footer={null}
        width={460}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="shiftId"
            label="Select Shift"
            rules={[{ required: true, message: "Please select a shift" }]}
          >
            <Select
              placeholder="Select a shift"
              showSearch
              filterOption={(input, option) =>
                option?.label?.toLowerCase().includes(input.toLowerCase())
              }
            >
              {shifts && shifts.length > 0 ? (
                shifts.map((s) => (
                  <Option
                    key={s.shiftId}
                    value={s.shiftId}
                    label={`${s.shiftName}${s.isDefault === 1 ? " (Default)" : ""}`}
                  >
                    {s.shiftName} {s.isDefault === 1 ? "(Default)" : ""}
                  </Option>
                ))
              ) : (
                <Option disabled>No shifts available</Option>
              )}
            </Select>
          </Form.Item>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 8,
            }}
          >
            <Button
              className="custom-btn-outline"
              disabled={submitting}
              onClick={handleClose}
              style={{ width: 80, height: 36, fontWeight: 'normal' }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              className="custom-btn"
              loading={submitting}
              onClick={handleSubmit}
              style={{ width: 80, height: 36, fontWeight: 'normal' }}
            >
              Assign
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  );
};

export default AssignShift;
