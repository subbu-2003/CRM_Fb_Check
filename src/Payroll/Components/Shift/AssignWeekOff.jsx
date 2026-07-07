import React, { useState } from "react";
import { Button, Popover, Select, Checkbox } from "antd";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";

const DAYS_OF_WEEK  = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEK_NUMBERS  = ["1st", "2nd", "3rd", "4th", "5th"];

const AssignWeekOff = () => {
  const [data, setData] = useState([
    { key: 1, name: "KIRUTHIKA R", department: "Developer Team", sunday: "WO", monday: "W", tuesday: "W", wednesday: "W", thursday: "W", friday: "W", saturday: "W" },
    { key: 2, name: "ABITHA J",    department: "Developer Team", sunday: "WO", monday: "W", tuesday: "W", wednesday: "W", thursday: "W", friday: "W", saturday: "W" },
  ]);

  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [bulkPopoverOpen, setBulkPopoverOpen] = useState(false);
  const [bulkDay,         setBulkDay]         = useState("Monday");
  const [bulkWeeks,       setBulkWeeks]       = useState(["1st", "2nd", "3rd", "4th", "5th"]);

  // ─── Bulk Update Handlers ───────────────────────────────────────────────────
  const handleBulkWeekToggle = (week) => {
    setBulkWeeks((prev) =>
      prev.includes(week) ? prev.filter((w) => w !== week) : [...prev, week]
    );
  };

  const handleBulkApply = () => {
    // Apply bulk changes here
    setBulkPopoverOpen(false);
  };

  const bulkPopoverContent = (
    <div style={{ width: 280 }}>
      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12, color: "#111" }}>
        Bulk WeekOff Update - {selectedRowKeys.length} Employees
      </div>

      {/* Day Selector */}
      <Select
        value={bulkDay}
        onChange={setBulkDay}
        style={{ width: "100%", marginBottom: 16 }}
        options={DAYS_OF_WEEK.map((d) => ({ label: d, value: d }))}
      />

      {/* Week Number Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginBottom: 16 }}>
        {/* Header Row */}
        {WEEK_NUMBERS.map((w) => (
          <div key={w} style={{ textAlign: "center", fontWeight: 600, fontSize: 13, color: "#333", padding: "4px 0", borderBottom: "1px solid #e5e7eb" }}>
            {w === "1st" && <span>1<sup>st</sup></span>}
            {w === "2nd" && <span>2<sup>nd</sup></span>}
            {w === "3rd" && <span>3<sup>rd</sup></span>}
            {w === "4th" && <span>4<sup>th</sup></span>}
            {w === "5th" && <span>5<sup>th</sup></span>}
          </div>
        ))}

        {/* Checkbox Row */}
        {WEEK_NUMBERS.map((w) => (
          <div key={w} style={{ display: "flex", justifyContent: "center", paddingTop: 8 }}>
            <Checkbox checked={bulkWeeks.includes(w)} onChange={() => handleBulkWeekToggle(w)} />
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <Button onClick={() => setBulkPopoverOpen(false)}>Cancel</Button>
        <Button type="primary" className="custom-btn" onClick={handleBulkApply}>Apply Changes</Button>
      </div>
    </div>
  );

  // ─── Day Cell Click → open Bulk popover pre-set to that day ────────────────
  const handleDayCellClick = (day) => {
    const capitalised = day.charAt(0).toUpperCase() + day.slice(1);
    setBulkDay(capitalised);
    setBulkPopoverOpen(true);
  };

  // ─── Render Day Cell ────────────────────────────────────────────────────────
  const renderDay = (value, record, day) => {
    const styles = { cursor: "pointer", fontWeight: 600 };

    if (value === "WO") return <span style={{ ...styles, color: "#1677ff" }} onClick={() => handleDayCellClick(day)}>WO</span>;
    if (value === "W")  return <span style={{ ...styles, color: "#16a34a", fontSize: 18 }} onClick={() => handleDayCellClick(day)}>●</span>;
    return                     <span style={{ ...styles, color: "#f59e0b" }} onClick={() => handleDayCellClick(day)}>▲</span>;
  };

  // ─── Columns ────────────────────────────────────────────────────────────────
  const columns = [
    { title: "Employee Name", dataIndex: "name",       ...getColumnFilterProps(data, "name")       },
    { title: "Department",    dataIndex: "department",  ...getColumnFilterProps(data, "department") },
    { title: "Sunday",    render: (_, r) => renderDay(r.sunday,    r, "sunday")    },
    { title: "Monday",    render: (_, r) => renderDay(r.monday,    r, "monday")    },
    { title: "Tuesday",   render: (_, r) => renderDay(r.tuesday,   r, "tuesday")   },
    { title: "Wednesday", render: (_, r) => renderDay(r.wednesday, r, "wednesday") },
    { title: "Thursday",  render: (_, r) => renderDay(r.thursday,  r, "thursday")  },
    { title: "Friday",    render: (_, r) => renderDay(r.friday,    r, "friday")    },
    { title: "Saturday",  render: (_, r) => renderDay(r.saturday,  r, "saturday")  },
  ];

  const extraActions = (
    <div className="d-flex align-items-center gap-3">
      {/* Legend */}
      <div style={{ display: "flex", gap: 16, alignItems: "center", background: "#f3f4f6", padding: "6px 12px", borderRadius: 20, fontSize: 13 }}>
        <span style={{ color: "#1677ff", fontWeight: 600 }}>WO Week Off</span>
        <span style={{ color: "#16a34a" }}>● Working Day</span>
        <span style={{ color: "#f59e0b" }}>▲ Occasional Week Off</span>
      </div>

      <Popover
        content={bulkPopoverContent}
        trigger="click"
        open={bulkPopoverOpen}
        onOpenChange={(v) => {
          if (v && selectedRowKeys.length === 0) return;
          setBulkPopoverOpen(v);
        }}
        placement="bottomRight"
      >
        <Button type="primary" className="custom-btn">
          Bulk Update
        </Button>
      </Popover>
    </div>
  );

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <Main
      title="Assign Week Off"
      columns={columns}
      dataSource={data}
      rowKey="key"
      extraActions={extraActions}
      rowSelection={{
        type: "checkbox",
        selectedRowKeys,
        onChange: (keys) => setSelectedRowKeys(keys),
      }}
      pagination={{ pageSize: 10 }}
      showSearch={false}
    />
  );
};

export default AssignWeekOff;