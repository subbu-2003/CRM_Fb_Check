import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import { Modal, Form, Select } from "antd";
import { InputNumber } from "antd";
import { Row, Col } from "antd";
import { Button, message } from "antd";
import { TableOutlined, AppstoreOutlined } from "@ant-design/icons";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import instance from "../../../Axios";
import SelectAllModal from "../../../utils/SelectAllModal";
import RefreshButton from "../../../Components/button/RefreshButton";

const LeaveBalance = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();
  const handleCancel = () => setIsModalOpen(false);

  const [form] = Form.useForm();
  const [data, setData] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [selectedRowsMap, setSelectedRowsMap] = useState({});
  const [loading, setLoading] = useState(false);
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

  // ─── Spreadsheet Mode States ───────────────────────────────────────────────
  const [spreadsheetMode, setSpreadsheetMode] = useState(false);
  const [selectedCells, setSelectedCells] = useState([]);
  const [copiedValue, setCopiedValue] = useState(null);
  const [anchorCell, setAnchorCell] = useState(null);
  const [leaveData, setLeaveData] = useState({});
  const changedCells = useRef({});

  const roleName = localStorage.getItem("roleName");
  const employeeId = Number(localStorage.getItem("employeeId")) || 0;
  const industryId = Number(localStorage.getItem("industryId")) || 1;

  // ─── Current page keys ─────────────────────────────────────────────────────
  const currentPageKeys = useMemo(() => data.map((r) => r.key), [data]);

  // ─── Visible leave type columns (active only) ─────────────────────────────
  const visibleLeaveTypes = useMemo(
    () => leaveTypes.filter((lt) => lt.isActive !== false),
    [leaveTypes],
  );

  // ─── Spreadsheet helpers ──────────────────────────────────────────────────
  const getRangeCells = useCallback(
    (startCell, endCell) => {
      const startRow = data.findIndex((r) => r.key === startCell.rowKey);
      const endRow = data.findIndex((r) => r.key === endCell.rowKey);
      const startCol = visibleLeaveTypes.findIndex(
        (lt) => lt.leaveTypeId === startCell.leaveTypeId,
      );
      const endCol = visibleLeaveTypes.findIndex(
        (lt) => lt.leaveTypeId === endCell.leaveTypeId,
      );
      const minRow = Math.min(startRow, endRow);
      const maxRow = Math.max(startRow, endRow);
      const minCol = Math.min(startCol, endCol);
      const maxCol = Math.max(startCol, endCol);
      const cells = [];
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          cells.push({
            rowKey: data[r].key,
            leaveTypeId: visibleLeaveTypes[c].leaveTypeId,
          });
        }
      }
      return cells;
    },
    [data, visibleLeaveTypes],
  );

  const handleCellNavigation = useCallback(
    (e) => {
      if (!selectedCells.length) return;
      if (!data.length || !visibleLeaveTypes.length) return;
      const current = selectedCells[selectedCells.length - 1];
      const rowIndex = data.findIndex((r) => r.key === current.rowKey);
      const colIndex = visibleLeaveTypes.findIndex(
        (lt) => lt.leaveTypeId === current.leaveTypeId,
      );
      let nextRow = rowIndex;
      let nextCol = colIndex;
      switch (e.key) {
        case "ArrowUp":
          nextRow = Math.max(0, rowIndex - 1);
          break;
        case "ArrowDown":
          nextRow = Math.min(data.length - 1, rowIndex + 1);
          break;
        case "ArrowLeft":
          nextCol = Math.max(0, colIndex - 1);
          break;
        case "ArrowRight":
          nextCol = Math.min(visibleLeaveTypes.length - 1, colIndex + 1);
          break;
        default:
          return;
      }
      e.preventDefault();
      const nextCell = {
        rowKey: data[nextRow]?.key,
        leaveTypeId: visibleLeaveTypes[nextCol]?.leaveTypeId,
      };
      if (!nextCell.rowKey || !nextCell.leaveTypeId) return;
      if (e.shiftKey && anchorCell) {
        setSelectedCells(getRangeCells(anchorCell, nextCell));
      } else {
        setAnchorCell(nextCell);
        setSelectedCells([nextCell]);
      }
    },
    [selectedCells, data, visibleLeaveTypes, anchorCell, getRangeCells],
  );

  // ─── Keyboard listeners ───────────────────────────────────────────────────
  useEffect(() => {
    const handleCopy = (e) => {
      if (!e.ctrlKey || e.key.toLowerCase() !== "c") return;
      if (!selectedCells.length) return;
      const first = selectedCells[0];
      const val = leaveData[first.rowKey]?.[first.leaveTypeId];
      setCopiedValue(val ?? null);
    };
    window.addEventListener("keydown", handleCopy);
    return () => window.removeEventListener("keydown", handleCopy);
  }, [selectedCells, leaveData]);

  useEffect(() => {
    const handlePaste = (e) => {
      if (!e.ctrlKey || e.key.toLowerCase() !== "v") return;
      if (copiedValue === null || copiedValue === undefined) return;
      selectedCells.forEach((cell) =>
        handleLeaveChange(cell.rowKey, cell.leaveTypeId, copiedValue),
      );
    };
    window.addEventListener("keydown", handlePaste);
    return () => window.removeEventListener("keydown", handlePaste);
  }, [selectedCells, copiedValue]);

  useEffect(() => {
    if (!spreadsheetMode) return;
    const handleArrow = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        handleCellNavigation(e);
      }
    };
    window.addEventListener("keydown", handleArrow);
    return () => window.removeEventListener("keydown", handleArrow);
  }, [spreadsheetMode, handleCellNavigation]);

  // ─── Cell value change ────────────────────────────────────────────────────
  const handleLeaveChange = (rowKey, leaveTypeId, val) => {
    setLeaveData((prev) => ({
      ...prev,
      [rowKey]: { ...prev[rowKey], [leaveTypeId]: val },
    }));
    const key = `${rowKey}_${leaveTypeId}`;
    changedCells.current[key] = {
      employeeId: rowKey,
      leaveTypeId,
      balance: val,
    };
  };

  // ─── Sync leaveData when data loads ──────────────────────────────────────
  useEffect(() => {
    const map = {};
    data.forEach((row) => {
      map[row.key] = {};
      visibleLeaveTypes.forEach((lt) => {
        map[row.key][lt.leaveTypeId] = row[lt.leaveTypeId] ?? 0;
      });
    });
    setLeaveData(map);
    changedCells.current = {};
  }, [data, leaveTypes]);

  // ─── Reset selection when search changes ──────────────────────────────────
  useEffect(() => {
    setIsAllPagesSelected(false);
    setAllPagesData([]);
    setSelectedRowKeys([]);
    setSelectedRowsMap({});
  }, [searchText]);

  // ─── Fetch all pages for "Select All Pages" ────────────────────────────────
  const fetchAllPages = async () => {
    try {
      const res = await instance.get(`/LeaveBalance/paged`, {
        params: {
          industryId,
          pageNumber: 1,
          pageSize: pagination.total || 9999,
          search: searchText || undefined,
        },
      });
      const raw = res.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
      return list.map((emp) => {
        let leaveMap = {};
        emp.leaves?.forEach((l) => {
          leaveMap[l.leaveTypeId] = l.balance;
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

  // ─── Fetch helpers ─────────────────────────────────────────────────────────
  const fetchMyLeaveBalance = async () => {
    try {
      setLoading(true);
      const res = await instance.get(
        `/LeaveBalance/employee-grid/${industryId}/${employeeId}`,
      );
      const emp = res.data?.data;
      if (!emp) {
        setData([]);
        return;
      }
      let leaveMap = {};
      emp.leaves?.forEach((l) => {
        leaveMap[l.leaveTypeId] = l.balance;
      });
      setData([
        {
          key: emp.employeeId,
          employeeCode: emp.employeeCode,
          name: emp.employeeName,
          department: emp.department || "-",
          designation: emp.designation || "-",
          ...leaveMap,
        },
      ]);
    } catch (err) {
      console.error(err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaveTypes = async () => {
    try {
      const res = await instance.get(`/LeaveType/industry/${industryId}`);
      const raw = res.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
      setLeaveTypes(list);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLeaveBalance = async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);
      const res = await instance.get(`/LeaveBalance/paged`, {
        params: {
          industryId,
          pageNumber: page,
          pageSize,
          search: search || undefined,
        },
      });
      const raw = res.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
      const formatted = list.map((emp) => {
        let leaveMap = {};
        emp.leaves?.forEach((l) => {
          leaveMap[l.leaveTypeId] = l.balance;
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
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveTypes();
    if (roleName === "Admin") fetchLeaveBalance(1, pagination.pageSize, "");
    else fetchMyLeaveBalance();
  }, []);

  const handlePageChange = (page, pageSize) => {
    fetchLeaveBalance(page, pageSize, searchText);
  };

  useEffect(() => {
    if (roleName !== "Admin") return;
    const timer = setTimeout(() => {
      fetchLeaveBalance(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText, roleName]);

  // ─── SelectAllModal handlers ───────────────────────────────────────────────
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

  // ─── Save spreadsheet changes ─────────────────────────────────────────────
  const handleSpreadsheetSave = async () => {
    const items = Object.values(changedCells.current);
    if (items.length === 0) {
      message.warning("No changes to save");
      return;
    }
    try {
      setLoading(true);
      const payload = {
        industryId,
        employeeIds: [...new Set(items.map((i) => i.employeeId))],
        leaveTypes: items.map((i) => ({
          leaveTypeId: i.leaveTypeId,
          allocatedLeaves: Number(i.balance),
        })),
      };
      await instance.put(`/LeaveBalance`, payload);
      message.success(`Saved ${items.length} change(s) successfully`);
      changedCells.current = {};
      fetchLeaveBalance(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      message.error(err?.response?.data?.message || "Failed to save");
    } finally {
      setLoading(false);
    }
  };

  // ─── Columns ───────────────────────────────────────────────────────────────
  const columns = useMemo(() => {
    const baseColumns = [
      {
        title: "Employee Code",
        dataIndex: "employeeCode",
        ...(roleName === "Admin"
          ? getColumnFilterProps(data, "employeeCode")
          : {}),
      },
      {
        title: "Employee Name",
        dataIndex: "name",
        ...(roleName === "Admin" ? getColumnFilterProps(data, "name") : {}),
      },
      {
        title: "Department",
        dataIndex: "department",
        ...(roleName === "Admin"
          ? getColumnFilterProps(data, "department")
          : {}),
      },
      {
        title: "Designation",
        dataIndex: "designation",
        ...(roleName === "Admin"
          ? getColumnFilterProps(data, "designation")
          : {}),
      },
    ];

    const dynamicLeaveColumns = visibleLeaveTypes.map((lt) => ({
      title: lt.leaveName,
      dataIndex: lt.leaveTypeId,
      key: lt.leaveTypeId,
      align: "center",
      render: (_, record) => {
        const val = leaveData[record.key]?.[lt.leaveTypeId] ?? 0;
        if (spreadsheetMode && roleName === "Admin") {
          const isSelected = selectedCells.some(
            (c) => c.rowKey === record.key && c.leaveTypeId === lt.leaveTypeId,
          );
          return (
            <div
              onClick={(e) => {
                const currentCell = {
                  rowKey: record.key,
                  leaveTypeId: lt.leaveTypeId,
                };
                if (e.shiftKey && anchorCell) {
                  setSelectedCells(getRangeCells(anchorCell, currentCell));
                  return;
                }
                if (e.ctrlKey) {
                  setSelectedCells((prev) => {
                    const exists = prev.some(
                      (c) =>
                        c.rowKey === currentCell.rowKey &&
                        c.leaveTypeId === currentCell.leaveTypeId,
                    );
                    return exists
                      ? prev.filter(
                          (c) =>
                            !(
                              c.rowKey === currentCell.rowKey &&
                              c.leaveTypeId === currentCell.leaveTypeId
                            ),
                        )
                      : [...prev, currentCell];
                  });
                  return;
                }
                setAnchorCell(currentCell);
                setSelectedCells([currentCell]);
              }}
              onDoubleClick={() => {
                const newVal = window.prompt(
                  `Update "${lt.leaveName}" for ${record.name}:`,
                  String(val),
                );
                if (newVal === null) return;
                const parsed = parseFloat(newVal);
                if (!isNaN(parsed))
                  handleLeaveChange(record.key, lt.leaveTypeId, parsed);
              }}
              style={{
                padding: "6px 8px",
                cursor: "pointer",
                textAlign: "center",
                fontWeight: 600,
                minWidth: 56,
                background: isSelected ? "#d6e4ff" : "transparent",
                border: isSelected
                  ? "2px solid #1677ff"
                  : "1px solid transparent",
                borderRadius: 2,
                userSelect: "none",
              }}
            >
              {val}
            </div>
          );
        }
        return <span>{val ?? 0}</span>;
      },
    }));

    return [...baseColumns, ...dynamicLeaveColumns];
  }, [
    data,
    leaveTypes,
    leaveData,
    spreadsheetMode,
    selectedCells,
    anchorCell,
    visibleLeaveTypes,
    roleName,
  ]);

  // ─── Selection count ───────────────────────────────────────────────────────
  const selectionCount = isAllPagesSelected
    ? allPagesData.length
    : selectedRowKeys.length;

  // ─── Row selection (only in normal mode) ──────────────────────────────────
  const rowSelection =
    roleName === "Admin" && !spreadsheetMode
      ? {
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
        }
      : null;

  // ─── Submit modal ──────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      const payload = {
        industryId,
        employeeIds: isAllPagesSelected
          ? allPagesData.map((r) => r.key)
          : selectedRowKeys,
        leaveTypes: values.leaveType.map((id) => ({
          leaveTypeId: id,
          allocatedLeaves: Number(values.count),
        })),
      };
      await instance.put(`/LeaveBalance`, payload);
      message.success("Leave updated successfully!");
      setSelectedRowKeys([]);
      setSelectedRowsMap({});
      setIsAllPagesSelected(false);
      setAllPagesData([]);
      setIsModalOpen(false);
      form.resetFields();
      fetchLeaveBalance(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      message.error(err?.response?.data?.message || "Failed to update leave");
    } finally {
      setLoading(false);
    }
  };

  // ─── Extra actions ─────────────────────────────────────────────────────────
  const extraActions =
    roleName === "Admin" ? (
      <div className="d-flex gap-2">
        <Button
          type="primary"
          className="custom-btn"
          icon={spreadsheetMode ? <AppstoreOutlined /> : <TableOutlined />}
          onClick={() => {
            setSpreadsheetMode((prev) => !prev);
            setSelectedCells([]);
            setAnchorCell(null);
            setCopiedValue(null);
          }}
        >
          {spreadsheetMode ? "Normal View" : "Spreadsheet"}
        </Button>
        {spreadsheetMode && (
          <Button
            type="primary"
            className="custom-btn"
            loading={loading}
            onClick={handleSpreadsheetSave}
          >
            Save Changes
          </Button>
        )}
        <RefreshButton
          onRefresh={() =>
            fetchLeaveBalance(pagination.current, pagination.pageSize, searchText)
          }
        />
      </div>
    ) : null;

  // ─── Render ────────────────────────────────────────────────────────────────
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
        title="Leave Balance"
        subTitle={
          roleName === "Admin" && !spreadsheetMode
            ? `Selected: ${selectionCount}`
            : spreadsheetMode
              ? "Spreadsheet Mode — double-click a cell to edit, Ctrl+C / Ctrl+V to copy-paste"
              : ""
        }
        columns={columns}
        dataSource={data}
        rowKey="key"
        rowSelection={rowSelection}
        showSearch={roleName === "Admin"}
        searchValue={roleName === "Admin" ? searchText : ""}
        onSearchChange={roleName === "Admin" ? setSearchText : undefined}
        addButtonTitle={
          roleName === "Admin" && !spreadsheetMode ? "Bulk Adjust" : undefined
        }
        onAddClick={
          roleName === "Admin" && !spreadsheetMode
            ? () => {
                if (selectionCount === 0) {
                  message.warning("Select at least one employee");
                  return;
                }
                setIsModalOpen(true);
              }
            : undefined
        }
        addButtonDisabled={
          roleName === "Admin" && !spreadsheetMode && selectionCount === 0
        }
        extraActions={extraActions}
        pagination={
          roleName === "Admin"
            ? {
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: pagination.total,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50", "100"],
                onChange: handlePageChange,
                onShowSizeChange: (_, size) =>
                  fetchLeaveBalance(1, size, searchText),
              }
            : false
        }
        loading={loading}
      />

      <Modal
        title="Bulk Adjust Leave"
        open={isModalOpen}
        onCancel={handleCancel}
        onOk={handleSubmit}
        confirmLoading={loading}
        okText="Submit"
        okButtonProps={{ className: "custom-btn" }}
        maskClosable={false}
        bodyStyle={{ maxHeight: "60vh", overflowY: "auto", paddingRight: 8 }}
      >
        <Form layout="vertical" form={form}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Choose Leave"
                name="leaveType"
                rules={[{ required: true, message: "Select leave type" }]}
              >
                <Select
                  mode="multiple"
                  placeholder="Select leave"
                  showSearch
                  filterOption={(input, option) =>
                    option?.label?.toLowerCase().includes(input.toLowerCase())
                  }
                  options={visibleLeaveTypes.map((lt) => ({
                    label: lt.leaveName,
                    value: lt.leaveTypeId,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Update Leave Count"
                name="count"
                rules={[{ required: true, message: "Enter count" }]}
              >
                <InputNumber style={{ width: "100%" }} min={0} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default LeaveBalance;
