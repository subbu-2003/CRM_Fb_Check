import React, { useState, useCallback, useEffect, useMemo } from "react";
import {
  Select,
  Button,
  Tag,
  Typography,
  Space,
  message,
  Checkbox,
} from "antd";
import * as XLSX from "xlsx";
import Main from "../../../layout/Main";
import instance from "../../../Axios";
import RefreshButton from "../../../Components/button/RefreshButton";

const { Text } = Typography;

const WO_NTH_OPTIONS = [
  { value: "wo_1st", label: "1st Week Off" },
  { value: "wo_2nd", label: "2nd Week Off" },
  { value: "wo_3rd", label: "3rd Week Off" },
  { value: "wo_4th", label: "4th Week Off" },
  { value: "wo_5th", label: "5th Week Off" },
];

const WO_NTH_VALUES = new Set(WO_NTH_OPTIONS.map((o) => o.value));
const WO_VALUE_TO_COUNT = {
  wo_1st: 1,
  wo_2nd: 2,
  wo_3rd: 3,
  wo_4th: 4,
  wo_5th: 5,
};
const WEEK_OFF_VALUE = "week_off";

const getExportValueLabel = (value, shifts) => {
  if (value === WEEK_OFF_VALUE) return "Week Off";
  if (WO_NTH_VALUES.has(value)) {
    return (
      WO_NTH_OPTIONS.find((option) => option.value === value)?.label ?? value
    );
  }
  return (
    shifts.find((shift) => String(shift.shiftId) === String(value))
      ?.shiftName ?? value
  );
};

const getDayId = (day) => day.weekDayId ?? day.id ?? day.dayId ?? day.dayNumber;

const getShiftValues = (values = []) =>
  values.filter((v) => v !== WEEK_OFF_VALUE && !WO_NTH_VALUES.has(v));

const getWeekCounts = (values = []) =>
  values
    .filter((v) => WO_NTH_VALUES.has(v))
    .map((v) => WO_VALUE_TO_COUNT[v])
    .sort((a, b) => a - b);

const parseWeekCounts = (weekCounts) => {
  if (Array.isArray(weekCounts)) return weekCounts.map(Number);
  if (typeof weekCounts === "string" && weekCounts.trim())
    return weekCounts.split(",").map((v) => Number(v.trim()));
  return [];
};

const toSelectionValues = (shiftId, timing) => {
  if (!timing) return [];

  const weekCounts = parseWeekCounts(timing.weekCounts);

  // ✅ Full month week off only if all 5 weeks
  if (timing.isWeekOff === 1 && weekCounts.length === 5) {
    return [WEEK_OFF_VALUE];
  }

  // ✅ Show individual week offs
  if (weekCounts.length > 0) {
    return weekCounts.map((count) => {
      const suffix =
        count === 1 ? "st" : count === 2 ? "nd" : count === 3 ? "rd" : "th";

      return `wo_${count}${suffix}`;
    });
  }

  return [];
};

// ✅ FIX: Sort weekCounts before stringifying so order doesn't break grouping
const buildRequestKey = ({ weekDayId, shiftId, isWeekOff, weekCounts }) =>
  JSON.stringify({
    weekDayId,
    shiftId,
    isWeekOff,
    weekCounts: [...(weekCounts ?? [])].sort((a, b) => a - b),
  });

const normalizeSelection = (values = []) => {
  if (values.includes(WEEK_OFF_VALUE)) return [WEEK_OFF_VALUE];

  const shifts = getShiftValues(values);
  const monthlyWeekOffOptions = values.filter((v) => WO_NTH_VALUES.has(v));

  if (shifts.length === 0) return [];

  return [shifts[shifts.length - 1], ...monthlyWeekOffOptions];
};

const hasShiftValue = (values = []) =>
  values.some((v) => v !== WEEK_OFF_VALUE && !WO_NTH_VALUES.has(v));

const tagColor = (val) => {
  if (val === WEEK_OFF_VALUE) return "blue";
  if (WO_NTH_VALUES.has(val)) return "orange";
  return "cyan";
};

// ─────────────────────────────────────────────
// ShiftCellSelect
// ─────────────────────────────────────────────
const ShiftCellSelect = ({ value, onChange }) => {
  const currentValues = value ?? [];

  const handleChange = (vals) => {
    if (!vals || vals.length === 0) {
      onChange([]);
      return;
    }

    const hadWeekOff = currentValues.includes(WEEK_OFF_VALUE);
    const weekOffJustAdded = vals.includes(WEEK_OFF_VALUE) && !hadWeekOff;

    // If week off is freshly selected, it wins and clears everything else
    if (weekOffJustAdded) {
      onChange([WEEK_OFF_VALUE]);
      return;
    }

    // If week off was already selected and user picked something new,
    // drop week off and keep only the new selection(s)
    let nextVals = vals;
    if (hadWeekOff && vals.includes(WEEK_OFF_VALUE)) {
      nextVals = vals.filter((v) => v !== WEEK_OFF_VALUE);
    }

    if (nextVals.length === 0) {
      onChange([]);
      return;
    }

    const nthVals = nextVals.filter((v) => WO_NTH_VALUES.has(v));

    if (nthVals.length === 5) {
      onChange([WEEK_OFF_VALUE]);
      return;
    }

    onChange(nthVals);
  };

  return (
    <Select
      mode="multiple"
      value={currentValues}
      onChange={handleChange}
      allowClear
      options={[
        { value: WEEK_OFF_VALUE, label: "Month Week Off" },
        ...WO_NTH_OPTIONS,
      ]}
      maxTagCount="responsive"
      style={{ width: "180px" }}
      placeholder="Select Week Off"
      getPopupContainer={() => document.body} // ✅ render in body, escapes all overflow clips
    />
  );
};

// ─────────────────────────────────────────────
// ShiftAssignment (main page)
// ─────────────────────────────────────────────
const ShiftAssignment = () => {
  const [weekdays, setWeekdays] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [changedCells, setChangedCells] = useState(new Set());
  const [originalData, setOriginalData] = useState({});
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });

  const industryId = useMemo(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw).industryId : 1;
    } catch {
      return 1;
    }
  }, []);

  const fetchWeekdays = async () => {
    try {
      const res = await instance.get(`/weekdays`);
      const sorted = [...res.data].sort((a, b) => a.dayNumber - b.dayNumber);
      setWeekdays(sorted);
    } catch {
      // message.error("Failed to load weekdays");
    }
  };

  const fetchShifts = async () => {
    try {
      const res = await instance.get(`/shifts/industry/${industryId}`);
      const data = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
      setShifts(data);
    } catch {
      // message.error("Failed to load shifts");
    }
  };

  const fetchEmployees = async () => {
    setLoading(true);

    try {
      const res = await instance.get(
        `/shifts/industry/${industryId}/shifts?pageNumber=1&pageSize=1000`,
      );

      // ✅ Correctly get API data
      const responseData = res.data || {};
      const data = Array.isArray(responseData.data) ? responseData.data : [];

      console.log("✅ FULL EMPLOYEE DATA:", data);

      const rows = data.map((item, i) => {
        const shiftId = item?.shift?.shiftId;
        const shiftTimings = item?.shift?.shiftTimings ?? [];

        const dayAssignments = weekdays.reduce((acc, day) => {
          const timing = shiftTimings.find(
            (entry) =>
              entry.weekDayId === day.weekDayId ||
              entry.dayName?.toLowerCase() === day.dayName?.toLowerCase(),
          );

          acc[day.dayName] = toSelectionValues(shiftId, timing);

          return acc;
        }, {});

        const shiftData = weekdays.reduce((acc, day) => {
          const timing = shiftTimings.find(
            (entry) =>
              entry.weekDayId === day.weekDayId ||
              entry.dayName?.toLowerCase() === day.dayName?.toLowerCase(),
          );

          acc[day.dayName] = timing || {};

          return acc;
        }, {});

        return {
          key: String(item?.employeeId ?? i),

          employeeId: item?.employeeId ?? 0,
          employeeCode: item?.employeeCode ?? "-",

          name: item?.employeeName ?? "-",

          department: item?.department?.departmentName ?? "-",

          designation: item?.designation?.designationName ?? "-",

          shiftId,
          shiftName: item?.shift?.shiftName ?? "-",

          shiftData,

          ...dayAssignments,
        };
      });

      console.log("✅ FINAL ROWS:", rows);

      setEmployees(rows);

      // ✅ Store original values
      const originalDataMap = {};

      rows.forEach((row) => {
        weekdays.forEach((day) => {
          const cellKey = `${row.key}-${day.dayName}`;

          originalDataMap[cellKey] = row[day.dayName] || [];
        });
      });

      setOriginalData(originalDataMap);
      setChangedCells(new Set());
    } catch (error) {
      console.error("❌ FETCH EMPLOYEE ERROR:", error);

      message.error("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeekdays();
    fetchShifts();
  }, []);

  useEffect(() => {
    if (weekdays.length > 0) fetchEmployees();
  }, [weekdays]);

  const filteredEmployees = useMemo(() => {
    if (!searchText.trim()) return employees;

    const q = searchText.toLowerCase();

    return employees.filter(
      (e) =>
        e.name?.toLowerCase().includes(q) ||
        e.department?.toLowerCase().includes(q) ||
        e.designation?.toLowerCase().includes(q) ||
        String(e.employeeCode)?.toLowerCase().includes(q),
    );
  }, [employees, searchText]);

  const shiftOptions = useMemo(
    () => [
      { value: WEEK_OFF_VALUE, label: "Month Week Off" },
      ...WO_NTH_OPTIONS,
    ],
    [],
  );

  const handleExportExcel = () => {
    if (filteredEmployees.length === 0) {
      message.warning("No data available to export");
      return;
    }

    const exportRows = filteredEmployees.map((employee) => {
      const row = {
        "Employee Code": employee.employeeCode,
        Name: employee.name,
        Department: employee.department,
        Designation: employee.designation,
      };

      weekdays.forEach((day) => {
        const dayValues = employee[day.dayName] ?? [];
        row[day.dayName] = dayValues
          .map((value) => getExportValueLabel(value, shifts))
          .join(", ");
      });

      return row;
    });

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Shift Assignment");
    XLSX.writeFile(
      workbook,
      `shift_assignment_${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  };

  const handleShiftChange = useCallback((recordKey, dayName, values) => {
    const cellKey = `${recordKey}-${dayName}`;
    setChangedCells((prev) => new Set([...prev, cellKey]));

    setEmployees((prev) =>
      prev.map((emp) =>
        emp.key === recordKey ? { ...emp, [dayName]: values } : emp,
      ),
    );
  }, []);

  const updateWithRetry = async (payload, retries = 3) => {
    console.log("📤 FINAL PAYLOAD SENT:", JSON.stringify(payload, null, 2));
    console.log("➡️ API CALL START", {
      url: `/EmployeeWeekOff/bulk-update`,
      payload,
      retriesLeft: retries,
    });

    try {
      const response = await instance.put(
        `/EmployeeWeekOff/bulk-update`,
        payload,
      );
      console.log("✅ API SUCCESS", {
        status: response.status,
        data: response.data,
      });
      return response;
    } catch (error) {
      const msg = error?.response?.data?.message || "";
      console.error("❌ API ERROR", {
        message: msg,
        retriesLeft: retries,
        payload,
      });

      if (retries > 0 && msg.includes("Deadlock")) {
        console.warn("🔁 Retrying due to deadlock...", {
          nextRetry: retries - 1,
        });
        return updateWithRetry(payload, retries - 1);
      }

      console.error("🚫 FINAL FAILURE - No retries left or not a deadlock");
      throw error;
    }
  };

  const getOriginalShiftId = (emp, dayName) => {
    const values = emp[dayName] ?? [];
    const shiftValues = getShiftValues(values);
    return shiftValues.length > 0 ? Number(shiftValues[0]) : 0;
  };

  const handleSave = async () => {
    const requests = [];

    employees.forEach((emp) => {
      weekdays.forEach((day) => {
        const cellKey = `${emp.key}-${day.dayName}`;

        // ✅ Only changed cells
        if (!changedCells.has(cellKey)) return;

        const currentValues = emp[day.dayName] ?? [];

        // ✅ Get original shift info
        const shiftData = emp.shiftData?.[day.dayName];

        const shiftId = shiftData?.shiftId || emp.shiftId || 0;

        if (!shiftId) return;

        // ✅ Determine week off
        const isFullWeekOff = currentValues.includes(WEEK_OFF_VALUE);

        const selectedWeekCounts = getWeekCounts(currentValues);

        let finalWeekCounts = [];

        // ✅ Full month week off
        if (isFullWeekOff) {
          finalWeekCounts = [1, 2, 3, 4, 5];
        }

        // ✅ Selected nth week offs
        else if (selectedWeekCounts.length > 0) {
          finalWeekCounts = selectedWeekCounts;
        }

        // ✅ Empty means remove week off
        else {
          finalWeekCounts = [];
        }

        const payload = {
          industryId,

          employeeIds: [Number(emp.employeeId)],

          shiftId,

          weekDayId: getDayId(day),

          isWeekOff: finalWeekCounts.length > 0 ? 1 : 0,

          weekCounts: finalWeekCounts,

          isDefault: shiftData?.isDefault ?? 0,
        };

        requests.push(payload);
      });
    });

    if (requests.length === 0) {
      message.warning("No changes available to save");
      return;
    }

    console.log("📤 FINAL BULK UPDATE REQUESTS:", requests);

    try {
      setLoading(true);

      await Promise.all(
        requests.map((payload) =>
          instance.put(`/EmployeeWeekOff/bulk-update`, payload),
        ),
      );

      message.success("Week off assignments updated successfully");

      setChangedCells(new Set());

      fetchEmployees();
    } catch (error) {
      console.error("❌ SAVE ERROR:", error);

      message.error(
        error?.response?.data?.message ||
          "Failed to update week off assignments",
      );
    } finally {
      setLoading(false);
    }
  };

  const fixedColumns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      key: "employeeCode",
      fixed: "left",
      align: "center",
      width: 170,
    },
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      fixed: "left",
      render: (text) => <Text>{text}</Text>,
    },
    {
      title: "Department",
      dataIndex: "department",
      key: "department",
    },
    {
      title: "Designation",
      dataIndex: "designation",
      key: "designation",
    },
  ];

  const weekdayColumns = useMemo(
    () =>
      weekdays.map((d) => ({
        title: d.dayName,
        dataIndex: d.dayName,
        key: d.dayName,
        width: 180,
        render: (value, record) => {
          const values = value ?? [];

          return (
            <ShiftCellSelect
              value={values}
              shiftOptions={shiftOptions}
              onChange={(vals) =>
                handleShiftChange(record.key, d.dayName, vals)
              }
            />
          );
        },
      })),
    [weekdays, shiftOptions, handleShiftChange],
  );

  const columns = [...fixedColumns, ...weekdayColumns];

  const extraActions = (
    <Space>
      <Button type="primary" className="custom-btn" onClick={handleSave}>
        Save
      </Button>

      <Button type="primary" className="custom-btn" onClick={handleExportExcel}>
        Export To Excel
      </Button>

      <RefreshButton onRefresh={fetchEmployees} />
    </Space>
  );

  return (
    <Main
      title="Shift Assignment"
      showSearch={true}
      searchValue={searchText}
      onSearchChange={(val) => {
        setSearchText(val);
        setPagination((p) => ({ ...p, current: 1 })); // ← add this
      }}
      extraActions={extraActions}
      columns={columns}
      dataSource={filteredEmployees}
      loading={loading}
      rowKey="key"
      pagination={{
        current: pagination.current,
        pageSize: pagination.pageSize,
        showSizeChanger: true,
        pageSizeOptions: ["10", "20", "50", "100"],
        onChange: (page, pageSize) => {
          setPagination({ current: page, pageSize });
        },
      }}
    />
  );
};

export default ShiftAssignment;
