import React, { useCallback, useEffect, useState, useRef } from "react";
import { DatePicker, Select, Button, Tooltip, message, Dropdown } from "antd";
import {
  SaveOutlined,
  InfoCircleOutlined,
  PrinterOutlined,
  FilePdfOutlined,
  DownOutlined,
  TableOutlined,
  AppstoreOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import instance from "../../../Axios";
import Main from "../../../layout/Main";
import RefreshButton from "../../../Components/button/RefreshButton";

const { RangePicker } = DatePicker;

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
    : [0, 0, 0];
};

// ─── Color palette for status codes ──────────────────────────────────────────
const COLOR_PALETTE = [
  "#1677ff", "#722ed1", "#2ecc71", "#f5222d", "#8c8c8c",
  "#faad14", "#13c2c2", "#eb2f96", "#fa8c16", "#52c41a",
  "#531dab", "#d4380d", "#08979c", "#874d00", "#595959",
  "#0050b3", "#006d75", "#135200",
];

// ─── Normalise a string for fuzzy matching ────────────────────────────────────
// Lowercase + strip all whitespace so "Full Day" matches "FullDay", etc.
const normalizeKey = (str) => str.trim().toLowerCase().replace(/\s+/g, "");

// ─── Build statusConfig from AttendanceStatus API response ───────────────────
// Each item: { Id, Status, IndustryId, Description }
// Status = short code (FD, HD, P …), Description = full label (Full Day, Half Day …)
//
// ONLY uses AttendanceStatus as the single source of truth.
// Any new status added via the AttendanceStatus CRUD will automatically appear
// on the next load or refresh — no code changes needed.
//
// Returns:
//   colorMap      { "FD": "#1677ff", "SL": "#722ed1", ... }
//   codeToDesc    { "FD": "Full Day", "SL": "Sick Leave", ... }
//   descToCode    { "Full Day": "FD", "fullday": "FD", ... }
//   options       [{ value: "FD", label: "FD", description: "Full Day" }, ...]
//   tooltipLines  ["FD = Full Day", "SL = Sick Leave", ...]
function buildStatusConfig(attendanceStatuses = []) {
  const colorMap   = {};
  const codeToDesc = {};
  const descToCode = {};

  // ASP.NET Core's default System.Text.Json serializer outputs camelCase
  // ("status", "description") even though the C# model uses PascalCase.
  // Read both so this works either way.
  const getStatusCode = (s) => s.Status ?? s.status;
  const getStatusDesc = (s) => s.Description ?? s.description;

  const seenCodes = new Set();
  const entries   = [];

  attendanceStatuses.forEach((s) => {
    const code = getStatusCode(s);
    const desc = getStatusDesc(s);
    if (!code || seenCodes.has(code)) return;
    seenCodes.add(code);
    entries.push({ code, desc });
  });

  entries.forEach(({ code, desc }, i) => {
    colorMap[code] = COLOR_PALETTE[i % COLOR_PALETTE.length];
    if (desc) {
      codeToDesc[code]               = desc;             // FD → "Full Day"
      descToCode[desc]               = code;             // "Full Day" → FD (exact)
      descToCode[normalizeKey(desc)] = code;             // "fullday"  → FD (fuzzy)
    }
  });

  const options = entries.map(({ code, desc }) => ({
    value:       code,
    label:       code,
    description: desc || "",
  }));

  const tooltipLines = entries.map(({ code, desc }) =>
    desc ? `${code} = ${desc}` : code
  );

  return { colorMap, codeToDesc, descToCode, options, tooltipLines };
}

// ─── Normalise raw API status string → short code ────────────────────────────
// Tries exact description match first ("Full Day" → "FD"), then fuzzy
// (case/whitespace-insensitive) match ("FullDay" → "FD").
// If the value is already a short code it passes through unchanged.
const normaliseStatus = (raw, descToCode) => {
  if (!raw) return null;
  const s = raw.trim();
  if (descToCode[s] != null) return descToCode[s];        // exact match
  const fuzzy = descToCode[normalizeKey(s)];
  if (fuzzy != null) return fuzzy;                         // fuzzy match
  return s;                                                // already a short code or unknown
};

// ─── Generate date columns for the given range ────────────────────────────────
function generateDateColumns(from, to) {
  const cols = [];
  let cur = dayjs(from);
  const end = dayjs(to);
  while (cur.isBefore(end) || cur.isSame(end, "day")) {
    cols.push({
      date:  cur.format("YYYY-MM-DD"),
      label: cur.format("DD-MMM"),
      day:   cur.format("ddd"),
    });
    cur = cur.add(1, "day");
  }
  return cols;
}

// ─── Transform API response → employees[] + attendanceMap ────────────────────
const transformData = (apiData, dateCols, descToCode) => {
  const employees     = [];
  const attendanceMap = {};

  apiData.forEach((emp) => {
    employees.push({
      id:           emp.employeeId,
      employeeCode: emp.employeeCode || "-",
      name:         emp.employeeName,
      department:   emp.department,
      designation:  emp.designation,
    });

    // Default every cell to null (no data)
    attendanceMap[emp.employeeId] = {};
    dateCols.forEach((col) => { attendanceMap[emp.employeeId][col.date] = null; });

    // Index days by date
    const dayByDate = {};
    (emp.days || []).forEach((d) => {
      dayByDate[dayjs(d.date).format("YYYY-MM-DD")] = d.status;
    });

    // Normalise and store
    dateCols.forEach((col) => {
      const raw = dayByDate[col.date];
      if (raw != null) {
        attendanceMap[emp.employeeId][col.date] = normaliseStatus(raw, descToCode);
      }
    });
  });

  return { employees, attendanceMap };
};

// ─── Status Cell ──────────────────────────────────────────────────────────────
const StatusCell = ({ value, open, onOpenChange, onChange, colorMap, options }) => (
  <Select
    value={value || undefined}
    open={open}
    size="small"
    onOpenChange={onOpenChange}
    onChange={(val) => { onChange(val); onOpenChange(false); }}
    placeholder={<span style={{ color: "#bbb", fontSize: 11 }}>—</span>}
    style={{ minWidth: 72 }}
    bordered={false}
    optionLabelProp="label"
    suffixIcon={<span style={{ fontSize: 10, color: "#bbb" }}>▾</span>}
    className="att-status-select"
  >
    {options.filter((s) => s.value !== "H").map((s) => (
      <Select.Option
        key={s.value}
        value={s.value}
        label={
          <span style={{ color: colorMap[s.value] || "#333", fontWeight: 700, fontSize: 12 }}>
            {s.value}
          </span>
        }
      >
        <span style={{ color: colorMap[s.value] || "#333", fontWeight: 700, fontSize: 12 }}>
          {s.value}
        </span>
        {/* {s.description && (
          <span style={{ color: "#888", fontSize: 11, marginLeft: 4 }}>
            = {s.description}
          </span>
        )} */}
      </Select.Option>
    ))}
  </Select>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const AttendanceAdjustment = () => {
  const [fromDate, setFromDate] = useState(dayjs().startOf("month"));
  const [toDate,   setToDate]   = useState(dayjs());
  const [dateCols, setDateCols] = useState([]);
  const [attendance,  setAttendance]  = useState({});
  const [employees,   setEmployees]   = useState([]);
  const [hiddenCols,  setHiddenCols]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [spreadsheetMode, setSpreadsheetMode] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize:10, total: 0 });
  const [searchText, setSearchText] = useState("");

  const [rangePickerOpen,  setRangePickerOpen]  = useState(false);
  const [hideColumnsOpen,  setHideColumnsOpen]  = useState(false);
  const [exportOpen,       setExportOpen]       = useState(false);
  const [activeStatusCell, setActiveStatusCell] = useState(null);

  const [selectedCells, setSelectedCells] = useState([]);
  const [copiedValue,   setCopiedValue]   = useState(null);
  const [anchorCell,    setAnchorCell]    = useState(null);

  // Status config — sourced ONLY from AttendanceStatus API.
  // Any status added/removed in the DB will be reflected automatically on next load/refresh.
  const [statusConfig, setStatusConfig] = useState(() => buildStatusConfig([]));

  // Stable refs so callbacks/transformData never close over stale config
  const statusConfigRef = useRef(statusConfig);
  const descToCodeRef   = useRef({});
  useEffect(() => {
    statusConfigRef.current = statusConfig;
    descToCodeRef.current   = statusConfig.descToCode || {};
  }, [statusConfig]);

  const changedCells = useRef({});
  const industryId   = localStorage.getItem("industryId");

  const visibleDateCols = dateCols.filter((d) => !hiddenCols.includes(d.label));

  const filteredEmployees = searchText.trim()
    ? employees.filter((emp) => {
        const q = searchText.trim().toLowerCase();
        return (
          emp.name?.toLowerCase().includes(q) ||
          emp.employeeCode?.toLowerCase().includes(q) ||
          emp.department?.toLowerCase().includes(q) ||
          emp.designation?.toLowerCase().includes(q)
        );
      })
    : employees;

  // ─── Fetch AttendanceStatus (single source of truth) ──────────────────────
  // Calls GET /AttendanceStatus/{industryId} every time.
  // New statuses added via the AttendanceStatus CRUD appear automatically on
  // the next load or when the user clicks Refresh — no code changes needed.
  const fetchStatusConfig = useCallback(async () => {
    if (!industryId) return buildStatusConfig([]);

    try {
      const res = await instance.get(`/AttendanceStatus/${industryId}`);
      const raw = res.data;
      const attendanceStatuses = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];

      const cfg = buildStatusConfig(attendanceStatuses);
      setStatusConfig(cfg);
      return cfg;
    } catch (err) {
      console.error("AttendanceStatus fetch error:", err);
      return buildStatusConfig([]);
    }
  }, [industryId]);

  // ─── Load attendance data ──────────────────────────────────────────────────
  // Accepts an optional descToCode override so the initial load can pass the
  // freshly fetched map (before the ref has been updated by the effect).
  const loadAttendanceData = useCallback(
    async (
      from     = fromDate,
      to       = toDate,
      page     = 1,
      pageSize = pagination.pageSize,
      search   = "",
      descToCodeOverride = null,
    ) => {
      if (!industryId) { message.error("IndustryId not found"); return; }

      const cols = generateDateColumns(from, to);
      setDateCols(cols);
      setLoading(true);
      changedCells.current = {};

      const descToCode = descToCodeOverride ?? descToCodeRef.current;

      try {
        const res = await instance.get("/BulkAttendance", {
          params: {
            IndustryId:  Number(industryId),
            FromDate:    from.format("YYYY-MM-DD"),
            ToDate:      to.format("YYYY-MM-DD"),
            pageNumber:  page,
            pageSize,
            ...(search ? { search } : {}),
          },
        });

        const raw     = res.data;
        const apiData = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        const { employees: emps, attendanceMap } = transformData(apiData, cols, descToCode);

        setEmployees(emps);
        setAttendance(attendanceMap);
        setHiddenCols([]);
        setPagination((prev) => ({
          ...prev,
          current:  page,
          pageSize,
          total:    raw?.totalCount ?? apiData.length,
        }));
      } catch (err) {
        console.error("BulkAttendance API error:", err);
        setEmployees([]);
        setAttendance({});
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [industryId],
  );

  // ─── Initial load: fetch statuses first, then attendance ──────────────────
  // Ensures descToCode is populated before transformData runs.
  useEffect(() => {
    (async () => {
      const cfg = await fetchStatusConfig();
      await loadAttendanceData(
        fromDate, toDate, 1, pagination.pageSize, "", cfg.descToCode
      );
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Debounced search reload ───────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      loadAttendanceData(fromDate, toDate, 1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // ─── Range selection ───────────────────────────────────────────────────────
  const getRangeCells = useCallback(
    (startCell, endCell) => {
      const startRow = employees.findIndex((e) => e.id === startCell.empId);
      const endRow   = employees.findIndex((e) => e.id === endCell.empId);
      const startCol = visibleDateCols.findIndex((d) => d.date === startCell.date);
      const endCol   = visibleDateCols.findIndex((d) => d.date === endCell.date);

      const minRow = Math.min(startRow, endRow), maxRow = Math.max(startRow, endRow);
      const minCol = Math.min(startCol, endCol), maxCol = Math.max(startCol, endCol);

      const cells = [];
      for (let r = minRow; r <= maxRow; r++)
        for (let c = minCol; c <= maxCol; c++)
          cells.push({ empId: employees[r].id, date: visibleDateCols[c].date });
      return cells;
    },
    [employees, visibleDateCols],
  );

  // ─── Keyboard navigation ───────────────────────────────────────────────────
  const handleCellNavigation = useCallback(
    (e) => {
      if (!selectedCells.length || !employees.length || !visibleDateCols.length) return;

      const current  = selectedCells[selectedCells.length - 1];
      const rowIndex = employees.findIndex((emp) => emp.id === current.empId);
      const colIndex = visibleDateCols.findIndex((col) => col.date === current.date);

      let nextRow = rowIndex, nextCol = colIndex;
      switch (e.key) {
        case "ArrowUp":    nextRow = Math.max(0, rowIndex - 1); break;
        case "ArrowDown":  nextRow = Math.min(employees.length - 1, rowIndex + 1); break;
        case "ArrowLeft":  nextCol = Math.max(0, colIndex - 1); break;
        case "ArrowRight": nextCol = Math.min(visibleDateCols.length - 1, colIndex + 1); break;
        default: return;
      }
      e.preventDefault();

      const nextCell = { empId: employees[nextRow]?.id, date: visibleDateCols[nextCol]?.date };
      if (!nextCell.empId || !nextCell.date) return;

      if (e.shiftKey && anchorCell) {
        setSelectedCells(getRangeCells(anchorCell, nextCell));
      } else {
        setAnchorCell(nextCell);
        setSelectedCells([nextCell]);
      }
    },
    [selectedCells, employees, visibleDateCols, anchorCell, getRangeCells],
  );

  // ─── Copy ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onCopy = (e) => {
      if (!e.ctrlKey || e.key.toLowerCase() !== "c" || !selectedCells.length) return;
      setCopiedValue(attendance[selectedCells[0].empId]?.[selectedCells[0].date]);
    };
    window.addEventListener("keydown", onCopy);
    return () => window.removeEventListener("keydown", onCopy);
  }, [selectedCells, attendance]);

  // ─── Paste ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onPaste = (e) => {
      if (!e.ctrlKey || e.key.toLowerCase() !== "v" || !copiedValue) return;
      selectedCells.forEach((cell) => handleStatusChange(cell.empId, cell.date, copiedValue));
    };
    window.addEventListener("keydown", onPaste);
    return () => window.removeEventListener("keydown", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCells, copiedValue]);

  // ─── Arrow keys (spreadsheet mode) ────────────────────────────────────────
  useEffect(() => {
    if (!spreadsheetMode) return;
    const onKey = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key))
        handleCellNavigation(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spreadsheetMode, handleCellNavigation]);

  // ─── Close dropdowns on scroll ────────────────────────────────────────────
  const closeOpenDropdowns = useCallback(() => {
    setRangePickerOpen(false);
    setHideColumnsOpen(false);
    setExportOpen(false);
    setActiveStatusCell(null);
  }, []);

  useEffect(() => {
    const onScroll = (e) => {
      if (
        e.target instanceof HTMLElement &&
        e.target.closest(".ant-select-dropdown,.ant-picker-dropdown,.ant-dropdown")
      ) return;
      closeOpenDropdowns();
    };
    window.addEventListener("scroll", onScroll, true);
    return () => window.removeEventListener("scroll", onScroll, true);
  }, [closeOpenDropdowns]);

  // ─── Cell change ───────────────────────────────────────────────────────────
  const handleStatusChange = (empId, date, val) => {
    setAttendance((prev) => ({ ...prev, [empId]: { ...prev[empId], [date]: val } }));
    changedCells.current[`${empId}_${date}`] = {
      employeeId: empId,
      date:       dayjs(date).format("YYYY-MM-DDTHH:mm:ss"),
      status:     val,
    };
  };

  // ─── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const items = Object.values(changedCells.current);
    if (!items.length) { message.warning("No changes to save"); return; }

    setSaving(true);
    try {
      await instance.post("/BulkAttendance/bulk-update-status", {
        industryId: Number(industryId),
        items,
      });
      message.success(`Saved ${items.length} change(s) successfully`);
      changedCells.current = {};
      await loadAttendanceData(fromDate, toDate, pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      console.error("Save error:", err.response?.status, err.response?.data);
      message.error("Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  // ─── Export PDF ────────────────────────────────────────────────────────────
  const handleExportPDF = () => {
    if (!employees.length) { message.warning("No data to export"); return; }

    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    doc.setFontSize(14);
    doc.setTextColor(22, 119, 255);
    doc.text("Bulk Attendance Adjustment", 40, 36);
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(
      `Period: ${fromDate.format("DD-MMM-YYYY")} to ${toDate.format("DD-MMM-YYYY")}`,
      40, 52,
    );

    const fixedHeaders = ["Employee Code", "Name", "Department", "Designation"];
    const head = [[...fixedHeaders, ...visibleDateCols.map((d) => `${d.label}\n${d.day}`)]];
    const body = employees.map((emp) => [
      emp.employeeCode || "-",
      emp.name,
      emp.department  || "-",
      emp.designation || "-",
      ...visibleDateCols.map(({ date }) => attendance[emp.id]?.[date] || ""),
    ]);

    autoTable(doc, {
      startY: 64,
      head,
      body,
      styles:       { fontSize: 7, cellPadding: 3, halign: "center", valign: "middle" },
      headStyles:   { fillColor: [22, 119, 255], textColor: 255, fontStyle: "bold", fontSize: 7 },
      columnStyles: {
        0: { halign: "left", cellWidth: 95 },
        1: { halign: "left", cellWidth: 85 },
        2: { halign: "left", cellWidth: 75 },
        3: { halign: "left", cellWidth: 85 },
      },
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index >= 4)
          data.cell.styles.textColor = [255, 255, 255];
      },
      didDrawCell: (data) => {
        if (data.section === "body" && data.column.index >= 4) {
          const status = String(data.cell?.raw || "");
          if (!status) return;
          const color = statusConfigRef.current.colorMap[status];
          if (!color) return;
          const [r, g, b] = hexToRgb(color);
          doc.setTextColor(r, g, b);
          doc.setFontSize(7);
          doc.setFont(undefined, "bold");
          doc.text(
            status,
            data.cell.x + data.cell.width / 2,
            data.cell.y + data.cell.height / 2 + 2.5,
            { align: "center" },
          );
        }
      },
    });

    const fileName = `Attendance_${fromDate.format("DDMMMYYYY")}_to_${toDate.format("DDMMMYYYY")}.pdf`;
    doc.save(fileName);
    message.success(`Exported: ${fileName}`);
  };

  // ─── Print ─────────────────────────────────────────────────────────────────
  const handlePrint = () => {
    if (!employees.length) { message.warning("No data to print"); return; }

    const fixedHeaders = ["Employee Code", "Name", "Department", "Designation"];
    const dateHeaders  = visibleDateCols
      .map((d) => `<th>${d.label}<br/><span>${d.day}</span></th>`)
      .join("");

    const rows = employees
      .map((emp) => {
        const dateCells = visibleDateCols
          .map(({ date }) => {
            const status = attendance[emp.id]?.[date] || "";
            const color  = status
              ? (statusConfigRef.current.colorMap[status] || "#333")
              : "#ccc";
            return `<td><span style="color:${color};font-weight:700;">${status || "—"}</span></td>`;
          })
          .join("");
        return `<tr>
          <td>${emp.employeeCode || "-"}</td>
          <td>${emp.name}</td>
          <td>${emp.department  || "-"}</td>
          <td>${emp.designation || "-"}</td>
          ${dateCells}
        </tr>`;
      })
      .join("");

    const html = `<html><head><title>Attendance Report</title>
      <style>
        @media print { @page { size: A4 landscape; margin: 10mm; } }
        body { font-family: Arial, sans-serif; font-size: 10px; padding: 10px; }
        h2   { text-align: center; color: #1677ff; margin-bottom: 5px; }
        .subtitle { text-align: center; font-size: 11px; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #000; padding: 4px; text-align: center; }
        th { background: #1677ff; color: #fff; }
        td:nth-child(1),td:nth-child(2),td:nth-child(3),td:nth-child(4) { text-align: left; }
      </style>
    </head><body>
      <h2>Bulk Attendance Adjustment</h2>
      <div class="subtitle">
        Period: ${fromDate.format("DD-MMM-YYYY")} — ${toDate.format("DD-MMM-YYYY")}
      </div>
      <table>
        <thead>
          <tr>${fixedHeaders.map((h) => `<th>${h}</th>`).join("")}${dateHeaders}</tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <script>
        window.onload = function () {
          setTimeout(function () {
            window.print();
            setTimeout(function () {
              window.frameElement && window.frameElement.remove();
            }, 1000);
          }, 100);
        };
      <\/script>
    </body></html>`;

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();
  };

  // ─── Export menu ───────────────────────────────────────────────────────────
  const exportMenuItems = {
    items: [
      { key: "pdf",   icon: <FilePdfOutlined />, label: "Export PDF", onClick: handleExportPDF },
      { key: "print", icon: <PrinterOutlined />, label: "Print",      onClick: handlePrint },
    ],
  };

  // ─── Table columns ─────────────────────────────────────────────────────────
  const fixedColumns = [
    { title: "Employee Code", dataIndex: "employeeCode", key: "employeeCode", fixed: "left", width: 160 },
    { title: "Employee Name", dataIndex: "name",         key: "name",         fixed: "left" },
    { title: "Department",    dataIndex: "department",   key: "department" },
    { title: "Designation",   dataIndex: "designation",  key: "designation" },
  ];

  const dateColumns = visibleDateCols.map(({ date, label, day }) => ({
    title: (
      <div style={{ textAlign: "center", lineHeight: 1.2 }}>
        <div style={{ fontWeight: 700 }}>{label}</div>
        <div style={{ fontSize: 10, color: "#ffffff" }}>{day}</div>
      </div>
    ),
    key:    date,
    width:  90,
    align:  "center",
    render: (_, record) => {
      const value  = attendance[record.id]?.[date] || null;
      const colour = value
        ? (statusConfigRef.current.colorMap[value] || "#595959")
        : "#ccc";

      if (spreadsheetMode) {
        const isSelected = selectedCells.some(
          (cell) => cell.empId === record.id && cell.date === date,
        );
        return (
          <div
            onClick={(e) => {
              const currentCell = { empId: record.id, date };
              if (e.shiftKey && anchorCell) {
                setSelectedCells(getRangeCells(anchorCell, currentCell));
                return;
              }
              if (e.ctrlKey) {
                setSelectedCells((prev) => {
                  const exists = prev.some(
                    (c) => c.empId === currentCell.empId && c.date === currentCell.date,
                  );
                  return exists
                    ? prev.filter(
                        (c) => !(c.empId === currentCell.empId && c.date === currentCell.date),
                      )
                    : [...prev, currentCell];
                });
                return;
              }
              setAnchorCell(currentCell);
              setSelectedCells([currentCell]);
            }}
            style={{
              padding:    6,
              cursor:     "pointer",
              textAlign:  "center",
              fontWeight: 600,
              color:      colour,
              background: isSelected ? "#d6e4ff" : "transparent",
              border:     isSelected ? "2px solid #1677ff" : "1px solid transparent",
            }}
          >
            {value || "—"}
          </div>
        );
      }

      const cellKey = `${record.id}_${date}`;
      return (
        <StatusCell
          open={activeStatusCell === cellKey}
          onOpenChange={(open) => setActiveStatusCell(open ? cellKey : null)}
          value={value}
          onChange={(val) => handleStatusChange(record.id, date, val)}
          colorMap={statusConfigRef.current.colorMap}
          options={statusConfig.options}
        />
      );
    },
  }));

  const columns = [...fixedColumns, ...dateColumns];

  // ─── Filter bar ────────────────────────────────────────────────────────────
  const filterBar = (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
      <RangePicker
        open={rangePickerOpen}
        value={[fromDate, toDate]}
        format="DD-MM-YYYY"
        allowClear={false}
        disabledDate={(current) => current && current > dayjs().endOf("day")}
        onOpenChange={setRangePickerOpen}
        onChange={(dates) => {
          if (!dates) return;
          setFromDate(dates[0]);
          setToDate(dates[1]);
          setRangePickerOpen(false);
        }}
      />
      <Button
        type="primary"
        className="custom-btn"
        onClick={() => loadAttendanceData(fromDate, toDate, 1, pagination.pageSize, searchText)}
      >
        Search
      </Button>

      <Tooltip
        title={
          statusConfig.tooltipLines?.length ? (
            <div>
              {statusConfig.tooltipLines.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
          ) : (
            "No attendance statuses configured"
          )
        }
      >
        <InfoCircleOutlined />
      </Tooltip>

      <Select
        mode="multiple"
        open={hideColumnsOpen}
        onOpenChange={setHideColumnsOpen}
        placeholder="Hide columns"
        value={hiddenCols}
        onChange={setHiddenCols}
        options={dateCols.map((d) => ({ label: d.label, value: d.label }))}
        style={{ width: 100 }}
        maxTagCount="responsive"
        allowClear
      />

      <RefreshButton
        onRefresh={async () => {
          const defaultFrom = dayjs().startOf("month");
          const defaultTo   = dayjs();
          setFromDate(defaultFrom);
          setToDate(defaultTo);
          setHiddenCols([]);
          setSearchText("");
          // Re-fetch statuses first so any newly added statuses appear immediately,
          // then pass fresh descToCode into the attendance load.
          const cfg = await fetchStatusConfig();
          await loadAttendanceData(defaultFrom, defaultTo, 1, pagination.pageSize, "", cfg.descToCode);
        }}
      />
    </div>
  );

  const extraActions = (
    <>
      <Button
        type="primary"
        className="custom-btn"
        icon={spreadsheetMode ? <AppstoreOutlined /> : <TableOutlined />}
        onClick={() => setSpreadsheetMode((prev) => !prev)}
      >
        {spreadsheetMode ? "Normal View" : "Spreadsheet"}
      </Button>
      <Button
        type="primary"
        className="custom-btn"
        icon={<SaveOutlined />}
        loading={saving}
        onClick={handleSave}
      >
        Save
      </Button>
      <Dropdown
        menu={exportMenuItems}
        trigger={["click"]}
        open={exportOpen}
        onOpenChange={setExportOpen}
      >
        <Button type="primary" className="custom-btn" icon={<DownOutlined />}>
          Export
        </Button>
      </Dropdown>
    </>
  );

  return (
    <Main
      title="Bulk Attendance Adjustments"
      showSearch
      searchValue={searchText}
      onSearchChange={setSearchText}
      filter={filterBar}
      extraActions={extraActions}
      columns={columns}
      dataSource={filteredEmployees}
      rowKey="id"
      loading={loading}
      pagination={{
        current: pagination.current,
        pageSize: pagination.pageSize,
        total: pagination.total,
        showSizeChanger: true,
        pageSizeOptions: ["10", "20", "50", "100"],
        onChange: (page, pageSize) => loadAttendanceData(fromDate, toDate, page, pageSize, searchText),
        onShowSizeChange: (current, pageSize) => loadAttendanceData(fromDate, toDate, 1, pageSize, searchText),
      }}
    />
  );
};

export default AttendanceAdjustment;