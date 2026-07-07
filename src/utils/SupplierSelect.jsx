import { useEffect, useState } from "react";
import { Select, Spin } from "antd";
import instance from "../Axios";
import { toTitleCase } from "./validationRules";

const SupplierSelect = ({
  value,
  onChange,
  disabled,
  allowClear = true,
  refreshKey,        // ← ADD
}) => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const industryId = localStorage.getItem("industryId");

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await instance.get(`/Contact/by-supplier/${industryId}/Supplier`);
      const list = Array.isArray(res.data) ? res.data : [];

      const transformed = list.map((item) => ({
        contactId: item.contactId,
        name: item.name, 
        phone: item.phoneNumber,
      }));

      setSuppliers(transformed);
    } catch (err) {
      console.error("❌ Failed to load suppliers", err);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch whenever refreshKey changes
  useEffect(() => {
    fetchSuppliers();
  }, [refreshKey]);

  // If value exists but not in list yet, re-fetch once
  useEffect(() => {
    if (value && suppliers.length > 0) {
      const found = suppliers.find((s) => s.contactId === value);
      if (!found) {
        fetchSuppliers();
      }
    }
  }, [value, suppliers]);

  return (
    <Select
      placeholder="Select Supplier"
      value={suppliers.find((s) => s.contactId === value) ? value : undefined}
      onChange={onChange}
      disabled={disabled}
      allowClear={allowClear}
      loading={loading}
      showSearch
      optionFilterProp="label"
      style={{ width: "100%" }}
      notFoundContent={loading ? <Spin size="small" /> : "No suppliers"}
      options={suppliers.map((s) => ({
        label: `${toTitleCase(s.name)}${s.phone ? ` - ${s.phone}` : ""}`,
        value: s.contactId,
      }))}
    />
  );
};

export default SupplierSelect;