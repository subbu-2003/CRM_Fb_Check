import { useEffect, useState } from "react";
import { Select, message } from "antd";
import instance from "../Axios";

/* ===================== ICON + LABEL MAP ===================== */
const DATA_TYPE_ICON_MAP = {
  SINGLE_TEXT: { icon: "A", label: "Single Line Text" },
  ALPHABETS: { icon: "Aa", label: "Alphabets" },
  ALPHANUMERIC: { icon: "A1", label: "Alphanumeric" },
  NUMBER: { icon: "123", label: "Number" },
  EMAIL: { icon: "@", label: "Email" },
  PHONE: { icon: "☎", label: "Phone Number" },
  URL: { icon: "🔗", label: "Link / URL" },
  TEXTAREA: { icon: "≡", label: "Large Textarea" },
  PAN: { icon: "📄", label: "PAN Number" },
  PINCODE: { icon: "📍", label: "Pincode" },
  DROPDOWN: { icon: "▼", label: "Dropdown" },
  DATE: { icon: "📅", label: "Date Picker" },
  PRICE: { icon: "₹", label: "Price Field" },
};

/* ===================== COMPONENT ===================== */
const DataTypeSelect = ({ value, onChange, disabled }) => {
  const [dataTypes, setDataTypes] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ===== Fetch DataTypes ===== */
  useEffect(() => {
    fetchDataTypes();
  }, []);

  const fetchDataTypes = async () => {
    setLoading(true);
    try {
      const res = await instance.get("/DataType");
      const active = res.data.filter((d) => d.isActive);
      setDataTypes(active);
    } catch (err) {
      console.error("Failed to load data types", err);
      message.error("Failed to load input types");
    } finally {
      setLoading(false);
    }
  };

  /* ===== Render ===== */
  return (
    <Select
      placeholder="Select Input Type"
      size="large"
      disabled={disabled}
      style={{ width: "100%" }} 
      loading={loading}
      value={value?.dataTypeId ?? null}
      onChange={(selectedId) => {
        const selected = dataTypes.find(
          (d) => d.dataTypeId === selectedId
        );
        onChange?.(selected || null);
      }}
      dropdownStyle={{ maxHeight: 400, overflow: "auto" }}
      suffixIcon={<span style={{ color: "#8c8c8c" }}>▼</span>}
      options={dataTypes.map((dt) => {
        const info = DATA_TYPE_ICON_MAP[dt.dataTypeCode] || {
          icon: "?",
          label: dt.dataTypeName,
        };

        return {
          value: dt.dataTypeId,
          label: (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 24, fontSize: 16 }}>
                {info.icon}
              </span>
              <span style={{ fontSize: 14 }}>{info.label}</span>
            </div>
          ),
        };
      })}
    />
  );
};

export default DataTypeSelect;
