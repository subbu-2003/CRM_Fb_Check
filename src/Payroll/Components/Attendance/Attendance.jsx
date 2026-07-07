import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Button, Dropdown, DatePicker } from "antd";
import {
  FilePdfOutlined,
  PrinterOutlined,
  DownOutlined,
} from "@ant-design/icons";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import instance from "../../../Axios";
import dayjs from "dayjs";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import SelectAllModal from "../../../utils/SelectAllModal";
import RefreshButton from "../../../Components/button/RefreshButton";

import DepartmentSelect from "../../../utils/DepartmentSelect";
import DesignationSelect from "../../../utils/DesignationSelect";

const Attendance = () => {
  // ─── Selection state ───────────────────────────────────────────────────────
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [selectedRowsMap, setSelectedRowsMap] = useState({});

  // ─── Data / loading ────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(false);
  const [allData, setAllData] = useState([]);

  // ─── Pagination ────────────────────────────────────────────────────────────
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  // ─── Search ────────────────────────────────────────────────────────────────
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // ─── Date (default = today) ────────────────────────────────────────────────
  const [selectedDate, setSelectedDate] = useState(dayjs());

  // ─── Department / Designation filter state ────────────────────────────────
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [filterDept, setFilterDept] = useState(null);
  const [filterDesig, setFilterDesig] = useState(null);

  // ─── Cross-page selection modal ────────────────────────────────────────────
  const [selectAllModalVisible, setSelectAllModalVisible] = useState(false);
  const [isAllPagesSelected, setIsAllPagesSelected] = useState(false);
  const [allPagesData, setAllPagesData] = useState([]);

  const [rawAttendanceData, setRawAttendanceData] = useState([]);

  const filteredData = useMemo(() => {
    if (!searchText.trim()) return allData;
    const search = searchText.toLowerCase();
    return allData.filter(
      (row) =>
        row.employeeCode?.toLowerCase().includes(search) ||
        row.name?.toLowerCase().includes(search) ||
        row.department?.toLowerCase().includes(search) ||
        row.designation?.toLowerCase().includes(search),
    );
  }, [allData, searchText]);

  const industryId = localStorage.getItem("industryId");

  const roleName = localStorage.getItem("roleName");
  const employeeId = Number(localStorage.getItem("employeeId"));

  // ─── Debounce search ───────────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchText), 300);
    return () => clearTimeout(t);
  }, [searchText]);

  // ─── Helpers ───────────────────────────────────────────────────────────────
  const formatHours = (val) => {
    if (!val || val === 0) return "00h 00m";
    if (typeof val === "string") return val;
    let hours = Math.floor(val);
    let minutes = Math.round((val - hours) * 60);
    if (minutes === 60) {
      hours += 1;
      minutes = 0;
    }
    return `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`;
  };

  // ─── Format row ────────────────────────────────────────────────────────────
  const formatRow = useCallback(
    (item) => {
      const deptMatch = departments.find(
        (d) => d.departmentId === item.departmentId,
      );
      const desigMatch = designations.find(
        (d) => d.designationId === item.designationId,
      );

      return {
        id: item.id,
        employeeCode: item.employeeCode || "-",
        name: item.employeeName || "-",
        department: item.departmentName || deptMatch?.departmentName || "-",
        designation: item.designationName || desigMatch?.designationName || "-",
        attendanceDate: item.attendanceDate
          ? dayjs(item.attendanceDate).format("DD-MM-YYYY")
          : "-",
        firstPunch: item.firstPunchTime
          ? dayjs(item.firstPunchTime).format("h:mm A")
          : "-",
        lastPunch: item.lastPunchTime
          ? dayjs(item.lastPunchTime).format("h:mm A")
          : "-",
        workingHours: item.firstPunchTime
          ? formatHours(item.totalWorkingHours)
          : "-",
        breakHours: item.firstPunchTime
          ? formatHours(item.totalBreakHours)
          : "-",
        overtime: item.firstPunchTime ? formatHours(item.overtimeHours) : "-",
        // FIX: previously this was `item.firstPunchTime ? item.status || "Present" : ""`
        // which dropped statuses like "Week Off" / "Holiday" / "Leave" whenever
        // there was no punch-in. The API's `status` field is the source of truth
        // and should always be shown when present. "Present" is only a fallback
        // for the case where the API didn't send a status but a punch exists.
        status: item.status || (item.firstPunchTime ? "Present" : ""),
        isLate: item.late ?? item.isLate ?? false,
        isInProgress: item.isInProgress ?? false,
        isPartialPunch: item.isPartialPunch ?? false,
        hasPunched: !!item.firstPunchTime,
      };
    },
    [departments, designations],
  );

  // ─── Re-map whenever raw data OR lookup lists change ──────────────────────
  useEffect(() => {
    setAllData(rawAttendanceData.map(formatRow));
  }, [rawAttendanceData, formatRow]);

  // ─── Fetch one page ────────────────────────────────────────────────────────
  const fetchAttendance = useCallback(
    async (page = 1, pageSize = 10, date = selectedDate) => {
      if (!date) return;
      try {
        setLoading(true);
        const formattedDate = dayjs(date).format("YYYY-MM-DD");
        let res;

        if (roleName === "Admin") {
          res = await instance.get(
            `/Attendance/industry/${industryId}/date/${formattedDate}`,
          );
        } else {
          res = await instance.get(
            `/Attendance/industry/${industryId}/employee/${employeeId}/date/${formattedDate}`,
          );
        }
        const rawData = Array.isArray(res.data)
          ? res.data
          : (res.data.data ?? []);
        const totalCount = Array.isArray(res.data)
          ? res.data.length
          : (res.data.totalCount ?? rawData.length);

        setRawAttendanceData(rawData);
        setPagination({ current: page, pageSize, total: totalCount });
      } catch (err) {
        console.error("Attendance fetch error:", err);
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, selectedDate, industryId, employeeId, roleName],
  );

  // ─── Reset selection when date/search changes ──────────────────────────────
  useEffect(() => {
    setIsAllPagesSelected(false);
    setAllPagesData([]);
    setSelectedRowKeys([]);
    setSelectedRowsMap({});
  }, [debouncedSearch, selectedDate]);

  // ─── Fetch department list ─────────────────────────────────────────────────
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await instance.get(`/Department/by-industry/${industryId}`);
        setDepartments(res.data || []);
      } catch (err) {
        console.error("Department fetch error:", err);
      }
    };
    fetchDepartments();
  }, [industryId]);

  // ─── Fetch designation list ────────────────────────────────────────────────
  useEffect(() => {
    const fetchDesignations = async () => {
      try {
        const res = await instance.get(
          `/Designation/by-industry/${industryId}`,
        );
        setDesignations(res.data || []);
      } catch (err) {
        console.error("Designation fetch error:", err);
      }
    };
    fetchDesignations();
  }, [industryId]);

  // ─── Fetch all pages for "Select All Pages" ────────────────────────────────
  const fetchAllPages = async () => {
    try {
      const formattedDate = dayjs(selectedDate).format("YYYY-MM-DD");
      const res = await instance.get(
        `/Attendance/industry/${industryId}/date/${formattedDate}`,
        {
          params: {
            pageNumber: 1,
            pageSize: pagination.total || 9999,
            search: debouncedSearch,
          },
        },
      );
      const rawData = Array.isArray(res.data)
        ? res.data
        : (res.data.data ?? []);
      return rawData.map(formatRow);
    } catch (err) {
      console.error("fetchAllPages error:", err);
      return [];
    }
  };

  useEffect(() => {
    fetchAttendance(1, pagination.pageSize, selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, selectedDate]);

  // ─── Current page keys ─────────────────────────────────────────────────────
  const currentPageKeys = useMemo(() => allData.map((r) => r.id), [allData]);

  // ─── Row selection config ──────────────────────────────────────────────────
  const rowSelection = {
    selectedRowKeys: isAllPagesSelected
      ? allPagesData.map((r) => r.id)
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
          next[r.id] = r;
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
          allData.forEach((r) => {
            map[r.id] = r;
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
    allData.forEach((r) => {
      map[r.id] = r;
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
      map[r.id] = r;
    });
    setSelectedRowsMap(map);
    setSelectedRowKeys(rows.map((r) => r.id));
  };

  // ─── Rows to export ────────────────────────────────────────────────────────
  const getExportRows = () => {
    const exportSource = isAllPagesSelected
      ? allPagesData
      : Object.keys(selectedRowsMap).length > 0
        ? Object.values(selectedRowsMap)
        : allData;

    return exportSource.map((row) => [
      row.employeeCode,
      row.name,
      row.attendanceDate,
      row.department,
      row.designation,
      row.firstPunch,
      row.lastPunch,
      row.workingHours,
      row.breakHours,
      row.overtime,
      row.status || "-",
    ]);
  };

  const selectionLabel = () => {
    const count = isAllPagesSelected
      ? allPagesData.length
      : Object.keys(selectedRowsMap).length;
    return count > 0 ? ` (${count})` : "";
  };

  // ─── PDF ───────────────────────────────────────────────────────────────────
  const buildPdfDoc = () => {
    const doc = new jsPDF("p", "mm", "a4");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(22, 119, 255);
    doc.text("Attendance Report", 10, 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(
      `Date: ${dayjs(selectedDate).format("DD-MMM-YYYY")}   Generated: ${dayjs().format("DD-MMM-YYYY")}`,
      10,
      16,
    );

    autoTable(doc, {
      head: [
        [
          "Emp Code",
          "Name",
          "Date",
          "Department",
          "Designation",
          "First Punch",
          "Last Punch",
          "Working Hours",
          "Break",
          "Overtime",
          "Status",
        ],
      ],
      body: getExportRows(),
      startY: 22,
      styles: {
        fontSize: 6,
        cellPadding: 2,
        halign: "center",
        valign: "middle",
        lineWidth: 0.3,
        overflow: "hidden",
      },
      headStyles: {
        fillColor: [22, 119, 255],
        textColor: 255,
        fontStyle: "bold",
        fontSize: 6,
      },
      tableWidth: 190,
      margin: { left: 7, right: 10 },
      columnStyles: {
        0: { cellWidth: 28, halign: "left" },
        1: { cellWidth: 18, halign: "left" },
        2: { cellWidth: 18 },
        3: { cellWidth: 20, halign: "left" },
        4: { cellWidth: 20, halign: "left" },
        5: { cellWidth: 18 },
        6: { cellWidth: 18 },
        7: { cellWidth: 18 },
        8: { cellWidth: 12 },
        9: { cellWidth: 14 },
        10: { cellWidth: 14 },
      },
    });
    return doc;
  };

  const handleExportPDF = () => {
    const doc = buildPdfDoc();
    doc.save(`attendance-${dayjs(selectedDate).format("DD-MM-YYYY")}.pdf`);
  };

  const handlePrint = () => {
    const doc = buildPdfDoc();
    const blob = doc.output("blob");
    const iframe = document.createElement("iframe");
    iframe.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:none;";
    document.body.appendChild(iframe);
    iframe.src = URL.createObjectURL(blob);
    iframe.onload = () => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    };
  };

  // ─── Disable future dates ──────────────────────────────────────────────────
  const disabledDate = (current) => current && current.isAfter(dayjs(), "day");

  // ─── Columns ───────────────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      { title: "Employee Code", dataIndex: "employeeCode", fixed: "left" },
      {
        title: "Employee Name",
        dataIndex: "name",
        fixed: "left",
        ...getColumnFilterProps(allData, "name"),
      },
      { title: "Attendance Date", dataIndex: "attendanceDate" },
      {
        title: "Department",
        dataIndex: "department",
        filters: departments.map((d) => ({
          text: d.departmentName,
          value: d.departmentName,
        })),
        filteredValue: filterDept ? [filterDept] : null,
        onFilter: (value, record) => record.department === value,
        filterSearch: true,
      },
      {
        title: "Designation",
        dataIndex: "designation",
        filters: designations.map((d) => ({
          text: d.designationName,
          value: d.designationName,
        })),
        filteredValue: filterDesig ? [filterDesig] : null,
        onFilter: (value, record) => record.designation === value,
        filterSearch: true,
      },
      {
        title: "First Punch",
        dataIndex: "firstPunch",
        render: (text) => <div style={{ padding: "4px 8px" }}>{text}</div>,
      },
      { title: "Last Punch", dataIndex: "lastPunch" },
      { title: "Total Break Hours", dataIndex: "breakHours" },
      {
        title: "Total Working Hours",
        dataIndex: "workingHours",
        render: (text, record) => (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                textDecoration: record.hasPunched ? "underline" : "none",
              }}
            >
              {text}
            </span>
            {record.isLate && (
              <span
                style={{
                  marginLeft: "auto",
                  background: "#fffbe6",
                  color: "#d48806",
                  padding: "2px 6px",
                  borderRadius: 4,
                  fontSize: 12,
                  fontWeight: 500,
                  border: "1px solid #ffe58f",
                }}
              >
                Late
              </span>
            )}
          </div>
        ),
      },
      { title: "Overtime Hour", dataIndex: "overtime" },
      {
        title: "Status",
        dataIndex: "status",
        render: (text) =>
          text ? (
            <span
              style={{
                color: text === "Absent" ? "#ef4444" : "#52c41a",
                fontWeight: 500,
              }}
            >
              {text}
            </span>
          ) : null,
      },
    ],
    [allData, departments, designations, filterDept, filterDesig],
  );

  // ─── Toolbar ───────────────────────────────────────────────────────────────
  const extraActions = (
    <div className="d-flex gap-2 align-items-center">
      <DatePicker
        value={selectedDate}
        onChange={(date) => setSelectedDate(date)}
        format="DD-MM-YYYY"
        allowClear={false}
        placeholder="Select Date"
        disabledDate={disabledDate}
      />

      {roleName === "Admin" && (
        <Dropdown
          menu={{
            items: [
              {
                key: "pdf",
                icon: <FilePdfOutlined />,
                label: `Export as PDF${selectionLabel()}`,
                onClick: handleExportPDF,
              },
              {
                key: "print",
                icon: <PrinterOutlined />,
                label: `Print${selectionLabel()}`,
                onClick: handlePrint,
              },
            ],
          }}
          trigger={["click"]}
        >
          <Button type="primary" className="custom-btn" icon={<DownOutlined />}>
            Export
          </Button>
        </Dropdown>
      )}
      <RefreshButton
        onRefresh={() =>
          fetchAttendance(pagination.current, pagination.pageSize, selectedDate)
        }
      />
    </div>
  );

  // ─── Render ────────────────────────────────────────────────────────────────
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
        title="Attendance"
        columns={columns}
        dataSource={filteredData}
        loading={loading}
        rowKey="id"
        rowSelection={roleName === "Admin" ? rowSelection : undefined}
        showSearch={roleName === "Admin"}
        searchValue={roleName === "Admin" ? searchText : ""}
        onSearchChange={roleName === "Admin" ? setSearchText : undefined}
        extraActions={extraActions}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          onChange: (page, pageSize) => {
            fetchAttendance(page, pageSize, selectedDate);
          },
        }}
      />
    </>
  );
};

export default Attendance;
