import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  message,
  Modal,
  Checkbox,
  InputNumber,
  Popconfirm,
  Spin,
  Tooltip,
} from "antd";
import { CheckOutlined, CloseOutlined } from "@ant-design/icons";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import instance from "../../../Axios";

import SelectAllModal from "../../../utils/SelectAllModal";
import RefreshButton from "../../../Components/button/RefreshButton";

const LeaveAssign = () => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [selectedRowsMap, setSelectedRowsMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [togglingKey, setTogglingKey] = useState(null);
  const [assignLoading, setAssignLoading] = useState(false);

  const [openPopup, setOpenPopup] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [selectedLeaves, setSelectedLeaves] = useState({});

  const [searchText, setSearchText] = useState("");

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  // ─── Cross-page selection modal ────────────────────────────────────────────
  const [selectAllModalVisible, setSelectAllModalVisible] = useState(false);
  const [isAllPagesSelected, setIsAllPagesSelected] = useState(false);
  const [allPagesData, setAllPagesData] = useState([]);

  const industryId = Number(localStorage.getItem("industryId")) || 1;

  // ─── Current page keys ─────────────────────────────────────────────────────
  const currentPageKeys = useMemo(() => data.map((r) => r.key), [data]);

  // ── FETCH LEAVE TYPES (active only) ──────────────────────────────────────
  const fetchLeaveTypes = async () => {
    try {
      const res = await instance.get(`/LeaveType/industry/${industryId}`);
      setLeaveTypes(res.data.filter((l) => l.isActive !== false));
    } catch {}
  };

  // ── FETCH EMPLOYEES ───────────────────────────────────────────────────────
  const fetchLeaveData = async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);
      console.log("fetchLeaveData called →", { page, pageSize, search }); // ← add this

      const res = await instance.get(`/EmployeeLeaveAssignment/summary/paged`, {
        params: {
          industryId,
          pageNumber: page,
          pageSize,
          // search: search || undefined,
        },
      });

      const raw = res.data;
      const list = raw?.data || [];

      const formatted = list.map((emp) => {
        const leaveMap = {};
        emp.leaves.forEach((l) => {
          leaveMap[l.leaveName] = {
            balance: l.balance ?? 0,
            isActive: Number(l.isActive) === 1,
            leaveTypeId: l.leaveTypeId,
          };
        });
        return {
          key: emp.employeeId,
          employeeCode: emp.employeeCode,
          name: emp.employeeName,
          department: emp.department || "-",
          designation: emp.designation || "-",
          ...leaveMap,
        };
      });

      setData(formatted);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: raw?.totalCount || 0,
      }));
    } catch (err) {
      // silent
      console.error("fetchLeaveData ERROR:", err); // ← change silent catch to this
      console.error("fetchLeaveData ERROR response:", err.response?.data);
    } finally {
      setLoading(false);
    }
  };
  const filteredData = useMemo(() => {
    if (!searchText) return data;
    const lower = searchText.toLowerCase();
    return data.filter(
      (r) =>
        r.name?.toLowerCase().includes(lower) ||
        r.employeeCode?.toLowerCase().includes(lower) ||
        r.department?.toLowerCase().includes(lower) ||
        r.designation?.toLowerCase().includes(lower),
    );
  }, [data, searchText]);

  // ─── Fetch all pages for "Select All Pages" ────────────────────────────────
  const fetchAllPages = async () => {
    try {
      const res = await instance.get(`/EmployeeLeaveAssignment/summary/paged`, {
        params: {
          industryId,
          pageNumber: 1,
          pageSize: pagination.total || 9999,
          search: searchText || undefined,
        },
      });
      const raw = res.data;
      const list = raw?.data || [];
      return list.map((emp) => {
        const leaveMap = {};
        emp.leaves.forEach((l) => {
          leaveMap[l.leaveName] = {
            balance: l.balance ?? 0,
            isActive: Number(l.isActive) === 1,
            leaveTypeId: l.leaveTypeId,
          };
        });
        return {
          key: emp.employeeId,
          employeeCode: emp.employeeCode,
          name: emp.employeeName,
          department: emp.department || "-",
          designation: emp.designation || "-",
          ...leaveMap,
        };
      });
    } catch (err) {
      console.error("fetchAllPages error:", err);
      return [];
    }
  };

  useEffect(() => {
    fetchLeaveTypes();
    fetchLeaveData(1, pagination.pageSize, "");
  }, []);

  // ─── Reset selection when search changes ──────────────────────────────────
  // useEffect(() => {
  //   setIsAllPagesSelected(false);
  //   setAllPagesData([]);
  //   setSelectedRowKeys([]);
  //   setSelectedRowsMap({});
  // }, [searchText]);

  const handlePageChange = (page, pageSize) => {
    fetchLeaveData(page, pageSize, searchText);
  };

  // useEffect(() => {
  //   const timer = setTimeout(() => {
  //     fetchLeaveData(1, pagination.pageSize, searchText);
  //   }, 400);
  //   return () => clearTimeout(timer);
  // }, [searchText]);

  // ── TOGGLE LEAVE ACTIVE/INACTIVE ──────────────────────────────────────────
  const handleToggle = async (employeeId, leaveTypeId, currentIsActive) => {
    const key = `${employeeId}-${leaveTypeId}`;
    try {
      setTogglingKey(key);
      const newIsActive = !currentIsActive;
      await instance.put(`/EmployeeLeaveAssignment/toggle`, null, {
        params: { industryId, employeeId, leaveTypeId, isActive: newIsActive },
      });
      message.success(newIsActive ? "Leave activated" : "Leave deactivated");

      // ✅ Update only the affected cell in-place — no page reset
      setData((prev) =>
        prev.map((row) => {
          if (row.key !== employeeId) return row;
          const leaveName = leaveTypes.find(
            (l) => l.leaveTypeId === leaveTypeId,
          )?.leaveName;
          if (!leaveName || !row[leaveName]) return row;
          return {
            ...row,
            [leaveName]: {
              ...row[leaveName],
              isActive: newIsActive,
            },
          };
        }),
      );
    } catch (err) {
      console.error(err);
      message.error("Failed to toggle leave");
    } finally {
      setTogglingKey(null);
    }
  };

  // ── OPEN BULK ASSIGN POPUP ────────────────────────────────────────────────
  const handleBulkAssignClick = async () => {
    const count = isAllPagesSelected
      ? allPagesData.length
      : selectedRowKeys.length;
    if (count === 0) {
      message.warning("Please select employees");
      return;
    }
    await fetchLeaveTypes();
    setSelectedLeaves({});
    setOpenPopup(true);
  };

  const handleCheckboxChange = (leaveTypeId, checked) => {
    setSelectedLeaves((prev) => {
      const updated = { ...prev };
      if (checked) {
        updated[leaveTypeId] = 1;
      } else {
        delete updated[leaveTypeId];
      }
      return updated;
    });
  };

  const handleLeaveChange = (leaveTypeId, value) => {
    if (value === null || value === undefined) return;
    setSelectedLeaves((prev) => ({ ...prev, [leaveTypeId]: Number(value) }));
  };

  // ── SUBMIT BULK ASSIGN ────────────────────────────────────────────────────
  const handleSubmit = async () => {
    try {
      if (Object.keys(selectedLeaves).length === 0) {
        message.warning("Select at least one leave type");
        return;
      }

      const activeEmployeeKeys = isAllPagesSelected
        ? allPagesData.map((r) => r.key)
        : selectedRowKeys;

      const activeData = isAllPagesSelected ? allPagesData : data;

      for (const leave of leaveTypes) {
        const selectedValue = selectedLeaves[leave.leaveTypeId];
        if (selectedValue == null) continue;

        const autoAllocationLimit = Number(
          leave.allocationCount || leave.numberOfAllocation || 0,
        );
        if (
          autoAllocationLimit > 0 &&
          Number(selectedValue) > autoAllocationLimit
        ) {
          message.warning(
            `${leave.leaveName} allocation cannot exceed auto allocation limit (${autoAllocationLimit})`,
          );
          return;
        }

        const alreadyAssigned = activeData.some((emp) => {
          if (!activeEmployeeKeys.includes(emp.key)) return false;
          const leaveData = emp[leave.leaveName];
          return leaveData?.isActive;
        });

        if (alreadyAssigned) {
          message.warning(
            `${leave.leaveName} is already assigned for some employees. Please go to Leave Balance to update existing values.`,
          );
          return;
        }
      }

      setAssignLoading(true);

      const payload = {
        industryId,
        employeeIds: activeEmployeeKeys,
        leaveTypes: Object.keys(selectedLeaves).map((id) => ({
          leaveTypeId: Number(id),
          allocatedLeaves: selectedLeaves[id],
        })),
      };

      await instance.post(`/EmployeeLeaveAssignment/assign`, payload);
      message.success("Leave assigned successfully");
      setOpenPopup(false);
      fetchLeaveData(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      console.error("API ERROR:", err);
      message.warning(
        "Leave already assigned. If you want to add more, please go to Leave Balance.",
      );
    } finally {
      setAssignLoading(false);
    }
  };

  // ─── Row selection config ──────────────────────────────────────────────────
  const rowSelection = {
    selectedRowKeys: isAllPagesSelected
      ? allPagesData.map((r) => r.key)
      : selectedRowKeys,

    onChange: (keys, rows) => {
      if (isAllPagesSelected) {
        setIsAllPagesSelected(false);
        setAllPagesData([]);
      }

      setSelectedRowKeys((prev) => {
        const otherPageKeys = prev.filter((k) => !currentPageKeys.includes(k));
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
          data.forEach((r) => {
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
  };

  // ─── Modal handlers ────────────────────────────────────────────────────────
  const handleSelectThisPage = () => {
    const map = {};
    data.forEach((r) => {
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

  // ── DYNAMIC LEAVE COLUMNS ─────────────────────────────────────────────────
  const leaveColumns = useMemo(() => {
    return leaveTypes
      .filter((leave) => leave.isActive !== false)
      .map((leave) => ({
        title: leave.leaveName,
        dataIndex: leave.leaveName,
        align: "center",
        render: (val, record) => {
          const leaveData = val || {
            balance: 0,
            isActive: false,
            leaveTypeId: leave.leaveTypeId,
          };

          const isActive = leaveData.isActive;
          const balance = leaveData.balance;
          const key = `${record.key}-${leave.leaveTypeId}`;
          const isToggling = togglingKey === key;

          return (
            <Popconfirm
              title={isActive ? "Deactivate Leave" : "Activate Leave"}
              description={`Are you sure you want to ${
                isActive ? "deactivate" : "activate"
              } this leave?`}
              onConfirm={() =>
                handleToggle(record.key, leaveData.leaveTypeId, isActive)
              }
              okText="Yes"
              cancelText="No"
              disabled={isToggling}
              okButtonProps={{ loading: isToggling }}
            >
              <Tooltip
                title={
                  isToggling
                    ? "Updating..."
                    : isActive
                      ? `Assigned (${balance})`
                      : "Not Assigned"
                }
              >
                <div
                  className="d-flex align-items-center justify-content-center gap-1"
                  style={{
                    cursor: isToggling ? "wait" : "pointer",
                    minHeight: 24,
                  }}
                >
                  {isToggling ? (
                    <Spin size="small" />
                  ) : isActive ? (
                    <>
                      <CheckOutlined style={{ color: "green" }} />
                      <span style={{ color: "green", fontWeight: 500 }}>
                        ({balance})
                      </span>
                    </>
                  ) : (
                    <CloseOutlined style={{ color: "red" }} />
                  )}
                </div>
              </Tooltip>
            </Popconfirm>
          );
        },
      }));
  }, [leaveTypes, togglingKey]);

  // ── TABLE COLUMNS ─────────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      {
        title: "Employee Code",
        dataIndex: "employeeCode",
        ...getColumnFilterProps(data, "employeeCode"),
      },
      {
        title: "Employee Name",
        dataIndex: "name",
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
      ...leaveColumns,
    ],
    [data, leaveColumns],
  );

  const selectionCount = isAllPagesSelected
    ? allPagesData.length
    : selectedRowKeys.length;

  return (
    <>
      {/* ─── Reusable cross-page selection modal ─── */}
      <SelectAllModal
        open={selectAllModalVisible}
        onCancel={() => setSelectAllModalVisible(false)}
        onSelectPage={handleSelectThisPage}
        onSelectAll={handleSelectAllPages}
        pageSize={pagination.pageSize}
        total={pagination.total}
      />

      <Main
        title="Leave Assign"
        subTitle={`Selected: ${selectionCount}`}
        columns={columns}
        dataSource={filteredData}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        rowKey="key"
        rowSelection={rowSelection}
        addButtonTitle="Bulk Assign"
        onAddClick={handleBulkAssignClick}
        addButtonDisabled={selectionCount === 0} // 👈 add this
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) => {
            fetchLeaveData(1, size, searchText);
          },
        }}
        loading={loading}
        extraActions={
          <>
            <div className="d-flex gap-2" />
            <RefreshButton
              onRefresh={() =>
                fetchLeaveData(
                  pagination.current,
                  pagination.pageSize,
                  searchText,
                )
              }
            />
          </>
        }
      />

      {/* ── BULK ASSIGN POPUP ── */}
      <Modal
        title="Bulk Assign Leave"
        open={openPopup}
        onCancel={() => setOpenPopup(false)}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden" } }}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              className="custom-btn-outline"
              onClick={() => setOpenPopup(false)}
              style={{ width: 80, height: 36, fontWeight: "normal" }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              className="custom-btn"
              loading={assignLoading}
              onClick={handleSubmit}
              style={{ width: 100, height: 36, fontWeight: "normal" }}
            >
              Bulk Assign
            </Button>
          </div>
        }
      >
        {leaveTypes.map((leave) => (
          <div
            key={leave.leaveTypeId}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <Checkbox
              style={{ minWidth: 180 }}
              checked={leave.leaveTypeId in selectedLeaves}
              onChange={(e) =>
                handleCheckboxChange(leave.leaveTypeId, e.target.checked)
              }
            >
              {leave.leaveName}
            </Checkbox>

            <InputNumber
              min={1}
              style={{ width: 120 }}
              value={selectedLeaves[leave.leaveTypeId]}
              disabled={!(leave.leaveTypeId in selectedLeaves)}
              onChange={(val) => handleLeaveChange(leave.leaveTypeId, val)}
            />
          </div>
        ))}
      </Modal>
    </>
  );
};

export default LeaveAssign;
