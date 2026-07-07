import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  Row,
  Col,
  Modal,
  Button,
  Space,
  DatePicker,
  Select,
  Typography,
  Dropdown,
} from "antd";
import { Input } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Main from "../../layout/Main";
import instance from "../../Axios";

const { Text } = Typography;
const { Option } = Select;

// ── Column Definitions ─────────────────────────────────────────

const attendanceMasterColumns = [
  { title: "Employee", dataIndex: "employeeName", key: "employeeName" },
  { title: "Department", dataIndex: "department", key: "department" },
  { title: "Designation", dataIndex: "designation", key: "designation" },
  { title: "Date", dataIndex: "dateStr", key: "dateStr" },
  { title: "Day", dataIndex: "day", key: "day" },
  { title: "First Punch", dataIndex: "firstPunch", key: "firstPunch" },
  { title: "Last Punch", dataIndex: "lastPunch", key: "lastPunch" },
  {
    title: "Work Hrs",
    dataIndex: "totalWorkingHours",
    key: "totalWorkingHours",
  },
  { title: "Break Hrs", dataIndex: "totalBreakHours", key: "totalBreakHours" },
  { title: "Status", dataIndex: "status", key: "status" },
];

const shiftWiseColumns = [
  { title: "Employee", dataIndex: "employeeName", key: "employeeName" },
  { title: "Department", dataIndex: "department", key: "department" },
  { title: "Designation", dataIndex: "designation", key: "designation" },
  { title: "Date", dataIndex: "dateStr", key: "dateStr" },
  { title: "Day", dataIndex: "day", key: "day" },
  { title: "Shift", dataIndex: "shift", key: "shift" },
  { title: "From", dataIndex: "fromTime", key: "fromTime" },
  { title: "To", dataIndex: "toTime", key: "toTime" },
  { title: "First Punch", dataIndex: "firstPunch", key: "firstPunch" },
  { title: "Last Punch", dataIndex: "lastPunch", key: "lastPunch" },
  {
    title: "Work Hrs",
    dataIndex: "totalWorkingHours",
    key: "totalWorkingHours",
  },
  { title: "Break Hrs", dataIndex: "totalBreakHours", key: "totalBreakHours" },
];

const dailyPunchColumns = [
  { title: "Employee", dataIndex: "employeeName", key: "employeeName" },
  { title: "Department", dataIndex: "department", key: "department" },
  { title: "Designation", dataIndex: "designation", key: "designation" },
  { title: "Date", dataIndex: "dateStr", key: "dateStr" },
  { title: "Day", dataIndex: "day", key: "day" },
  { title: "Punches", dataIndex: "punches", key: "punches" },
];

const musterColumns = [
  { title: "Employee", dataIndex: "employeeName", key: "employeeName" },
  { title: "Department", dataIndex: "department", key: "department" },
  { title: "Designation", dataIndex: "designation", key: "designation" },
  { title: "Date", dataIndex: "dateStr", key: "dateStr" },
  { title: "Day", dataIndex: "day", key: "day" },
  { title: "Full Days", dataIndex: "fullDays", key: "fullDays" },
  { title: "Half Days", dataIndex: "halfDays", key: "halfDays" },
  { title: "Absent", dataIndex: "absentDays", key: "absentDays" },
  { title: "Week Off", dataIndex: "weekOffDays", key: "weekOffDays" },
  { title: "Leaves", dataIndex: "leaves", key: "leaves" },
  { title: "Holidays", dataIndex: "holidays", key: "holidays" },
  { title: "Status", dataIndex: "status", key: "status" },
];

const workingHoursColumns = [
  { title: "Employee", dataIndex: "employeeName", key: "employeeName" },
  { title: "Department", dataIndex: "department", key: "department" },
  { title: "Designation", dataIndex: "designation", key: "designation" },
  { title: "Date", dataIndex: "dateStr", key: "dateStr" },
  { title: "Day", dataIndex: "day", key: "day" },
  { title: "Work Hrs", dataIndex: "workingHours", key: "workingHours" },
  {
    title: "Total Work",
    dataIndex: "totalWorkingHours",
    key: "totalWorkingHours",
  },
  {
    title: "Total Break",
    dataIndex: "totalBreakHours",
    key: "totalBreakHours",
  },
];

const leaveTakenColumns = [
  { title: "Employee", dataIndex: "employeeName", key: "employeeName" },
  { title: "Department", dataIndex: "department", key: "department" },
  { title: "Designation", dataIndex: "designation", key: "designation" },
  { title: "Leave Type", dataIndex: "leaveName", key: "leaveName" },
  { title: "Used Leaves", dataIndex: "usedLeaves", key: "usedLeaves" },
];

const employeeDayWiseColumns = [
  { title: "Employee", dataIndex: "employeeName", key: "employeeName" },
  { title: "Department", dataIndex: "department", key: "department" },
  { title: "Designation", dataIndex: "designation", key: "designation" },
  { title: "Date", dataIndex: "dateStr", key: "dateStr" },
  { title: "Day", dataIndex: "day", key: "day" },
  { title: "Status", dataIndex: "status", key: "status" },
  { title: "First Punch", dataIndex: "firstPunch", key: "firstPunch" },
  { title: "Last Punch", dataIndex: "lastPunch", key: "lastPunch" },
  { title: "Work Hrs", dataIndex: "workingHours", key: "workingHours" },
  { title: "Break Hrs", dataIndex: "breakHours", key: "breakHours" },
  { title: "Late In", dataIndex: "lateIn", key: "lateIn" },
  { title: "Early Out", dataIndex: "earlyOut", key: "earlyOut" },
  { title: "Overtime", dataIndex: "overtime", key: "overtime" },
];

// ── Sections config ────────────────────────────────────────────
const sections = [
  {
    title: "Attendance Reports",
    reportCategory: "attendanceMaster",
    items: [{ label: "Attendance Master", reportType: "day" }],
  },
  {
    title: "Shift Reports",
    reportCategory: "shiftWise",
    items: [{ label: "Shift Wise Report", reportType: "day" }],
  },
  {
    title: "Punch Reports",
    reportCategory: "dailyPunch",
    items: [{ label: "Daily Punch Report", reportType: "day" }],
  },
  {
    title: "Muster Reports",
    reportCategory: "muster",
    items: [{ label: "Muster Report", reportType: "day" }],
  },
  {
    title: "Working Hours Reports",
    reportCategory: "workingHours",
    items: [{ label: "Working Hours Report", reportType: "day" }],
  },
  {
    title: "Leave Reports",
    reportCategory: "leaveTaken",
    items: [{ label: "Leave Taken Report", reportType: "day" }],
  },
  {
    title: "Employee Day Wise Reports",
    reportCategory: "employeeDayWise",
    items: [{ label: "Employee Day Wise Report", reportType: "day" }],
  },
];

// ── API call helpers ───────────────────────────────────────────

const postReport = async (endpoint, payload, setLoading) => {
  setLoading(true);

  try {
    const res = await instance.post(`/reports/${endpoint}`, payload);

    return res.data || [];
  } catch (error) {
    console.error("Report API Error:", error);
    return [];
  } finally {
    setLoading(false);
  }
};

// Flat response (attendance-master, shift-wise)
const fetchFlat = async (
  endpoint,
  payload,
  setModalData,
  setLoading,
  setShowActions,
  setTotalCount,
) => {
  const data = await postReport(endpoint, payload, setLoading);
  const rows = data.map((r, i) => ({
    ...r,
    key: `${r.employeeId}-${i}`,
    dateStr: r.date ? dayjs(r.date).format("DD/MM/YYYY") : "-",
  }));
  setModalData(rows);
  setTotalCount(rows.length);
  setShowActions(true);
};

// Nested response with days[] array — flatten each day into its own row
const fetchNestedDays = async (
  endpoint,
  payload,
  setModalData,
  setLoading,
  setShowActions,
  setTotalCount,
  dayMapper,
) => {
  const data = await postReport(endpoint, payload, setLoading);
  const rows = [];
  data.forEach((emp) => {
    (emp.days || []).forEach((d, di) => {
      rows.push({
        key: `${emp.employeeId}-${di}`,
        employeeId: emp.employeeId,
        employeeName: emp.employeeName,
        department: emp.department,
        designation: emp.designation,
        dateStr: d.date ? dayjs(d.date).format("DD/MM/YYYY") : "-",
        sortDate: d.date ? dayjs(d.date).valueOf() : 0, // precomputed once, used for sorting
        day: d.day,
        fullDays: emp.fullDays,
        halfDays: emp.halfDays,
        absentDays: emp.absentDays,
        weekOffDays: emp.weekOffDays,
        leaves: emp.leaves,
        holidays: emp.holidays,
        totalWorkingHours: emp.totalWorkingHours,
        totalBreakHours: emp.totalBreakHours,
        ...dayMapper(d),
      });
    });
  });

  rows.sort((a, b) => {
    if (a.sortDate !== b.sortDate) return a.sortDate - b.sortDate;
    return (a.employeeName || "").localeCompare(b.employeeName || "");
  });
  rows.sort((a, b) => {
    const dateA = dayjs(a.dateStr, "DD/MM/YYYY");
    const dateB = dayjs(b.dateStr, "DD/MM/YYYY");

    // first sort by date
    if (dateA.isBefore(dateB)) return -1;
    if (dateA.isAfter(dateB)) return 1;

    // then employee name
    return (a.employeeName || "").localeCompare(b.employeeName || "");
  });

  setModalData(rows);
  setTotalCount(rows.length);
  setShowActions(true);
};

// leave-taken: nested leaves[] per employee
const fetchLeaveTaken = async (
  payload,
  setModalData,
  setLoading,
  setShowActions,
  setTotalCount,
) => {
  const data = await postReport("leave-taken", payload, setLoading);
  const rows = [];
  data.forEach((emp) => {
    (emp.leaves || []).forEach((l, li) => {
      rows.push({
        key: `${emp.employeeId}-${li}`,
        employeeId: emp.employeeId,
        employeeName: emp.employeeName,
        department: emp.department,
        designation: emp.designation,
        leaveName: l.leaveName,
        usedLeaves: l.usedLeaves,
      });
    });
  });
  setModalData(rows);
  setTotalCount(rows.length);
  setShowActions(true);
};

// ── Main Component ─────────────────────────────────────────────
const HrmsReport = () => {
  const industryId = localStorage.getItem("industryId");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState(null);
  const [dateRangeError, setDateRangeError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [modalData, setModalData] = useState([]);
  const [showActions, setShowActions] = useState(false);
  const [modalSearchText, setModalSearchText] = useState("");
  const [totalCount, setTotalCount] = useState(0);
  const [attendanceSummary, setAttendanceSummary] = useState(null);

  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });

  const resetFilters = () => {
    setDateRange(null);
    setDateRangeError(false);
    setModalData([]);
    setShowActions(false);
    setModalSearchText("");
    setTotalCount(0);
    setAttendanceSummary(null);
    setPagination({ current: 1, pageSize: 10 });
  };

  const handleItemClick = (item, category) => {
    setSelectedItem({ ...item, reportCategory: category });
    setIsModalOpen(true);
    resetFilters();
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
    resetFilters();
  };

  // ── Show Report ──────────────────────────────────────────────
  const handleShowReport = async () => {
    if (!selectedItem) return;
    if (!dateRange || !dateRange[0] || !dateRange[1]) {
      setDateRangeError(true);
      return;
    }
    setDateRangeError(false);

    const payload = {
      fromDate: dayjs(dateRange[0]).format("YYYY-MM-DD"),
      toDate: dayjs(dateRange[1]).format("YYYY-MM-DD"),
      industryId: Number(industryId),
      pageNumber: 1,
      pageSize: 100,
      search: "",
    };

    const cat = selectedItem.reportCategory;

    if (cat === "attendanceMaster") {
      const data = await postReport("attendance-master", payload, setLoading);
      const rows = data.map((r, i) => ({
        ...r,
        key: `${r.employeeId}-${i}`,
        dateStr: r.date ? dayjs(r.date).format("DD/MM/YYYY") : "-",
      }));
      setModalData(rows);
      setTotalCount(rows.length);
      // compute present/absent summary
      const presentCount = rows.filter((r) => r.status === "Present").length;
      const absentCount = rows.filter((r) => r.status === "Absent").length;
      setAttendanceSummary({ presentCount, absentCount });
      setShowActions(true);
    } else if (cat === "shiftWise") {
      await fetchFlat(
        "shift-wise",
        payload,
        setModalData,
        setLoading,
        setShowActions,
        setTotalCount,
      );
    } else if (cat === "dailyPunch") {
      await fetchNestedDays(
        "daily-punch",
        payload,
        setModalData,
        setLoading,
        setShowActions,
        setTotalCount,
        (d) => ({ punches: (d.punches || []).join(", ") || "-" }),
      );
    } else if (cat === "muster") {
      await fetchNestedDays(
        "muster",
        payload,
        setModalData,
        setLoading,
        setShowActions,
        setTotalCount,
        (d) => ({ status: d.status }),
      );
    } else if (cat === "workingHours") {
      await fetchNestedDays(
        "working-hours",
        payload,
        setModalData,
        setLoading,
        setShowActions,
        setTotalCount,
        (d) => ({ workingHours: d.workingHours }),
      );
    } else if (cat === "leaveTaken") {
      await fetchLeaveTaken(
        payload,
        setModalData,
        setLoading,
        setShowActions,
        setTotalCount,
      );
    } else if (cat === "employeeDayWise") {
      await fetchNestedDays(
        "employee-day-wise",
        payload,
        setModalData,
        setLoading,
        setShowActions,
        setTotalCount,
        (d) => ({
          status: d.status,
          firstPunch: d.firstPunch,
          lastPunch: d.lastPunch,
          workingHours: d.workingHours,
          breakHours: d.breakHours,
          lateIn: d.lateIn,
          earlyOut: d.earlyOut,
          overtime: d.overtime,
        }),
      );
    }
  };

  // ── Active columns ───────────────────────────────────────────
  const getActiveColumns = () => {
    const cat = selectedItem?.reportCategory;
    if (cat === "attendanceMaster") return attendanceMasterColumns;
    if (cat === "shiftWise") return shiftWiseColumns;
    if (cat === "dailyPunch") return dailyPunchColumns;
    if (cat === "muster") return musterColumns;
    if (cat === "workingHours") return workingHoursColumns;
    if (cat === "leaveTaken") return leaveTakenColumns;
    if (cat === "employeeDayWise") return employeeDayWiseColumns;
    return attendanceMasterColumns;
  };

  // ── Downloads ────────────────────────────────────────────────
  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    const cols = getActiveColumns().filter((c) => c.dataIndex);

    doc.text(`Report — ${selectedItem?.label}`, 14, 10);

    autoTable(doc, {
      startY: 15,
      head: [cols.map((c) => c.title)],
      body: modalData.map((row) => cols.map((c) => row[c.dataIndex] ?? "")),

      theme: "grid",

      styles: {
        fontSize: 9,
        cellPadding: 1.5,
        lineColor: [0, 0, 0],
        lineWidth: 0.2,
        textColor: 20,
        valign: "middle",
      },

      headStyles: {
        fillColor: [0, 102, 204],
        textColor: 255,
        halign: "center",
        fontStyle: "bold",
        fontSize: 9,
      },

      bodyStyles: {
        textColor: 20,
      },

      alternateRowStyles: {
        fillColor: [249, 249, 249], // matches #f9f9f9 zebra
      },

      didParseCell: function (data) {
        const colIndex = data.column.index;

        // replicate your print alignment rules
        if ([0, 1].includes(colIndex)) {
          data.cell.styles.halign = "left";
        } else if ([2, 3, 4].includes(colIndex)) {
          data.cell.styles.halign = "center";
        } else {
          data.cell.styles.halign = "right";
        }
      },
    });

    doc.save(`${selectedItem?.label || "Report"}.pdf`);
  };

  const handleDownloadExcel = () => {
    const ws = XLSX.utils.json_to_sheet(modalData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `${selectedItem?.label || "Report"}.xlsx`);
  };

  const handlePrint = () => {
    const cols = getActiveColumns().filter((c) => c.dataIndex);
    const htmlContent = `
    <html>
      <head>
        <title>${selectedItem?.label}</title>
        <style>
          @media print {
            @page { margin: 0.5cm; }
            body { margin: 0.5cm; }
          }
          body {
            font-family: Arial, sans-serif;
            font-size: 9px;
            padding: 20px;
            color: #141414;
          }
          h3 {
            text-align: center;
            margin-bottom: 16px;
            font-size: 13px;
          }
          table {
            border-collapse: collapse;
            width: 100%;
            margin-top: 10px;
          }
          th, td {
            border: 1px solid #000;
            padding: 3px 6px;
            vertical-align: middle;
          }
          thead tr th {
            background-color: #0066cc;
            color: #ffffff;
            font-weight: bold;
            text-align: center;
            font-size: 9px;
          }
          tbody tr td {
            color: #141414;
            font-size: 9px;
          }
          /* Match jsPDF-autotable columnStyles */
          td:nth-child(1), td:nth-child(2) { text-align: left;   }
          td:nth-child(3), td:nth-child(4),
          td:nth-child(5)                  { text-align: center; }
          td:nth-child(6), td:nth-child(7) { text-align: right;  }
          /* zebra striping like autotable grid theme */
          tbody tr:nth-child(even) { background-color: #f9f9f9; }
          .footer {
            margin-top: 20px;
            font-size: 10px;
            text-align: right;
          }
        </style>
      </head>
      <body>
        <h3>${selectedItem?.label}</h3>
        <table>
          <thead>
            <tr>
              ${cols.map((c) => `<th>${c.title}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${modalData
              .map(
                (row) =>
                  `<tr>${cols.map((c) => `<td>${row[c.dataIndex] ?? ""}</td>`).join("")}</tr>`,
              )
              .join("")}
          </tbody>
        </table>
        <div class="footer">Total Records: <strong>${modalData.length}</strong></div>
        <script>
          window.onload = function () {
            setTimeout(() => { window.print(); window.close(); }, 500);
          };
        </script>
      </body>
    </html>
  `;

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(htmlContent);
    iframe.contentDocument.close();
  };

  // ── Derived ──────────────────────────────────────────────────
  const filteredTableData = useMemo(() => {
    const term = modalSearchText.toLowerCase();
    if (!term) return modalData;
    return modalData.filter((row) =>
      Object.values(row).some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [modalData, modalSearchText]);

  const filteredSections = sections
    .map((s) => ({
      ...s,
      items: s.items.filter((i) =>
        i.label.toLowerCase().includes(searchText.toLowerCase()),
      ),
    }))
    .filter((s) => s.items.length > 0);

  // ── Summary cards ────────────────────────────────────────────
  const summaryCards = (() => {
    if (!showActions) return [];
    const base = [{ label: "Total", value: totalCount }];
    if (
      selectedItem?.reportCategory === "attendanceMaster" &&
      attendanceSummary
    ) {
      return [
        ...base,
        { label: "Present", value: attendanceSummary.presentCount ?? 0 },
        { label: "Absent", value: attendanceSummary.absentCount ?? 0 },
      ];
    }
    return base;
  })();

  const downloadMenu =
    showActions && modalData.length > 0 ? (
      <Dropdown
        menu={{
          items: [
            { key: "pdf", label: "Download PDF" },
            { key: "excel", label: "Download Excel" },
            { key: "print", label: "Print" },
          ],
          onClick: ({ key }) => {
            if (key === "pdf") handleDownloadPDF();
            if (key === "excel") handleDownloadExcel();
            if (key === "print") handlePrint();
          },
        }}
        placement="bottomRight"
        arrow
      >
        <Button className="custom-btn" type="primary">
          Download <DownloadOutlined />
        </Button>
      </Dropdown>
    ) : null;

  // ── Render ───────────────────────────────────────────────────
  return (
    <div
      style={{
        background: "#fff",
        padding: "24px",
        margin: "24px auto",
        borderRadius: "8px",
        width: "97%",
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        marginLeft: 15,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <h2 style={{ margin: 0, fontWeight: "bold", fontSize: 30 }}>
          HRMS Reports
        </h2>
        <Input
          placeholder="Search report..."
          allowClear
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{
            width: 220,
            fontSize: 14,
          }}
        />
      </div>

      {/* Section Cards */}
      <Row gutter={[16, 16]}>
        {filteredSections.map((section, si) => (
          <Col xs={24} sm={12} md={8} lg={6} key={si}>
            <Card
              title={section.title}
              bordered
              hoverable
              className="report-card"
              style={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#FCFAFA",
              }}
              bodyStyle={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "12px 16px",
              }}
            >
              <ul style={{ paddingLeft: 16, margin: 0 }}>
                {section.items.map((item, ii) => (
                  <li key={ii} style={{ listStyle: "none", marginBottom: 6 }}>
                    <span
                      onClick={() =>
                        handleItemClick(item, section.reportCategory)
                      }
                      style={{ color: "#1677ff", cursor: "pointer" }}
                      onMouseEnter={(e) => (e.target.style.color = "#0056b3")}
                      onMouseLeave={(e) => (e.target.style.color = "#1677ff")}
                    >
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Modal */}
      <Modal
        title={selectedItem?.label}
        open={isModalOpen}
        onCancel={handleClose}
        footer={null}
        width={1100}
        styles={{ body: { maxHeight: "85vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
      >
        <Space
          style={{ marginBottom: 16, flexWrap: "wrap" }}
          size="large"
          align="end"
        >
          {/* Date Range */}
          <div style={{ width: 220 }}>
            <DatePicker.RangePicker
              picker="date"
              format="DD/MM/YYYY"
              value={dateRange}
              status={dateRangeError ? "error" : ""}
              style={{ width: "100%", marginTop: 4 }}
              onChange={(dates) => {
                setDateRange(dates);
                if (dates && dates[0] && dates[1]) setDateRangeError(false);
              }}
            />
            {dateRangeError && (
              <div style={{ color: "#ff4d4f", fontSize: 12, marginTop: 4 }}>
                Please select a date range
              </div>
            )}
          </div>

          <Button
            type="primary"
            loading={loading}
            onClick={handleShowReport}
            className="custom-btn"
            style={{ marginTop: 22 }}
          >
            Show Report
          </Button>

          {/* Summary Cards */}
          {summaryCards.length > 0 && (
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              {summaryCards.map(({ label, value }) => (
                <div
                  key={label}
                  className="custom-btn"
                  style={{
                    borderRadius: 8,
                    minWidth: 90,
                    height: 40, // ← matches Ant Design default button height
                    padding: "0px 16px", // ← remove vertical padding since height is fixed
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                  }}
                >
                  <span
                    style={{ color: "#fff", fontSize: 11, lineHeight: 1.2 }}
                  >
                    {label}
                  </span>
                  <span
                    style={{
                      color: "#fff",
                      fontSize: 16,
                      fontWeight: "bold",
                      lineHeight: 1.2,
                    }}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Space>

        {/* Table */}
        {showActions && (
          <Main
            title="Report"
            columns={getActiveColumns()}
            dataSource={filteredTableData}
            rowKey="key"
            showSearch={modalData.length > 0}
            searchValue={modalSearchText}
            searchProps={{ allowClear: true }}
            onSearchChange={(val) => {
              setModalSearchText(val);
              setPagination((p) => ({ ...p, current: 1 })); // ← reset to page 1 on search
            }}
            extraActions={downloadMenu}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: filteredTableData.length,
              showSizeChanger: true,
              pageSizeOptions: ["10", "20", "50", "100"],
              showTotal: (total) => `Total ${total} records`,
              onChange: (page, pageSize) => {
                setPagination({ current: page, pageSize }); // ← this is the key fix
              },
            }}
            loading={loading}
          />
        )}

        {showActions && modalData.length === 0 && !loading && (
          <div
            style={{
              textAlign: "center",
              padding: 24,
              color: "rgba(0,0,0,0.45)",
              fontWeight: 500,
            }}
          >
            No data found
          </div>
        )}
      </Modal>
    </div>
  );
};

export default HrmsReport;
