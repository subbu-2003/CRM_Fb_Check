import React from "react";
import { SearchOutlined, CalendarOutlined } from "@ant-design/icons";
import { Input, DatePicker } from "antd";
import dayjs from "dayjs";

// 🔍 Search Input
export const SearchInput = ({ value, onChange, placeholder = "Search" }) => {
  return (
    <div className="relative w-full">
      <Input
        size="large"
        placeholder={placeholder}
        value={value}
        allowClear
        onChange={onChange}
        prefix={<SearchOutlined style={{ color: "gray" }} />}
      />
    </div>
  );
};

// 📅 Single Date Filter (REUSABLE)
export const DateFilter = ({
  value,            // "YYYY-MM-DD" | null
  onChange,         // (dateString | null) => void
  placeholder = "Select date",
  format = "DD-MM-YYYY",
  style = {},
}) => {
  return (
    <DatePicker
      size="large"
      style={{ width: "40%", ...style }}
      value={value ? dayjs(value) : null}
      onChange={(d) => {
        const date = d ? d.format("YYYY-MM-DD") : null;
        onChange?.(date);
      }}
      format={format}
      placeholder={placeholder}
      allowClear
      suffixIcon={<CalendarOutlined style={{ color: "gray" }} />}
    />
  );
};
