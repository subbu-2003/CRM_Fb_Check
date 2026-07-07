import { useEffect, useState } from "react";
import { Select, Spin } from "antd";
import instance from "../Axios";
import { toTitleCase } from "./validationRules";

/**
 * Props:
 *  - industryId        : required
 *  - refreshKey        : triggers re-fetch
 *  - contactType       : "customer" | "client"  → uses /Contact/by-supplier/{industryId}/{contactType}
 *  - useContactTypeName: true                   → uses /Contact/by-contactTypeName/{industryId}
 *  - (neither)         : fallback               → uses /ContactDynamic/all/{industryId}
 */
const ContactSelect = ({
  value,
  onChange,
  industryId,
  disabled,
  refreshKey,
  contactType,        // "customer" | "client"
  useContactTypeName, // boolean — for quotation leads
}) => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchContacts = async () => {
    if (!industryId) return;
    setLoading(true);
    try {
      let transformed = [];

      if (useContactTypeName) {
        // ── Quotation: /Contact/by-contactTypeName/{industryId} ──
        const res = await instance.get(
          `/Contact/by-contactTypeName/${industryId}`
        );
        const list = Array.isArray(res.data) ? res.data : [];
        transformed = list.map((item) => ({
          contactId: item.contactId,
          name:
            item.name ??
            `${item.firstName ?? ""} ${item.lastName ?? ""}`.trim(),
          phoneNumber: item.phoneNumber,
        }));
      } else if (contactType) {
        // ── Invoice / SalesOrder: /Contact/by-supplier/{industryId}/{type} ──
        const res = await instance.get(
          `/Contact/by-supplier/${industryId}/${contactType}`
        );
        const list = Array.isArray(res.data) ? res.data : [];
        transformed = list.map((item) => ({
          contactId: item.contactId,
          name:
            item.name ??
            `${item.firstName ?? ""} ${item.lastName ?? ""}`.trim(),
          phoneNumber: item.phoneNumber,
        }));
      } else {
        // ── Fallback: original generic endpoint ──
        const res = await instance.get(`/ContactDynamic/all/${industryId}`);
        const list =
          res.data?.data || (Array.isArray(res.data) ? res.data : []);
        transformed = list.map((item) => ({
          contactId: item.contact?.contactId,
          name: item.contact?.name,
          phoneNumber: item.contact?.phoneNumber,
        }));
      }

      setContacts(transformed);
    } catch (err) {
      console.error("❌ Failed to load contacts", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [industryId, refreshKey, contactType, useContactTypeName]);

  // Re-fetch if selected value not yet in list
  useEffect(() => {
    if (value && contacts.length > 0) {
      const found = contacts.find((c) => c.contactId === value);
      if (!found) fetchContacts();
    }
  }, [value]);

  const industryType = localStorage.getItem("industryType");

  const contactLabel =
    industryType?.toLowerCase() === "goods"
      ? "Customer"
      : "Client";

  return (
    <Select
      placeholder={`Select ${contactLabel}`}
      value={
        loading
          ? undefined
          : contacts.find((c) => Number(c.contactId) === Number(value))
            ? value
            : undefined
      }
      onChange={onChange}
      disabled={disabled}
      allowClear
      loading={loading}
      showSearch
      optionFilterProp="label"
      style={{ width: "100%" }}
      notFoundContent={loading ? <Spin size="small" /> : `No ${contactLabel}s`}
      options={contacts.map((c) => ({
        label: `${toTitleCase(c.name)} - ${c.phoneNumber}`,
        value: c.contactId,
      }))}
    />
  );
};

export default ContactSelect;