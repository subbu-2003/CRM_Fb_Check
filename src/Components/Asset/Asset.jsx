import React, { useEffect, useState, useCallback } from "react";
import {
  Space,
  Modal,
  Form,
  Input,
  Row,
  Col,
  Button as AntdButton,
  Select,
  Tag,
  Checkbox,
  Spin,
  message,
  Dropdown,
} from "antd";
import {
  EditOutlined,
  SettingOutlined,
  CloseOutlined,
  CheckOutlined,
  PlusCircleOutlined,
  EyeOutlined,
  EllipsisOutlined,
  MoreOutlined,
} from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import DataTypeSelect from "../../utils/Datatype";
import useFieldSearch from "../../utils/Usefieldsearch";
import FieldSearchInput from "../../utils/Fieldsearchinput";
import AssetCategorySelect from "./AssetSelect";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";

import { max30Chars } from "../../utils/validationRules";
import { resetLayout } from "../../utils/resetLayout";
import RefreshButton from "../button/RefreshButton";
// ── Data-type helpers ─────────────────────────────────────────────────────────
const DATATYPE_CODE_TO_INPUT = {
  SINGLE_TEXT: "text",
  ALPHABETS: "text",
  ALPHANUMERIC: "text",
  NUMBER: "number",
  EMAIL: "email",
  PHONE: "phone",
  URL: "url",
  TEXTAREA: "textarea",
  PAN: "text",
  PINCODE: "number",
  DROPDOWN: "dropdown",
  DATE: "date",
  PRICE: "number",
};

const DATA_TYPE_ID_TO_CODE = {
  1: "SINGLE_TEXT",
  2: "ALPHABETS",
  3: "ALPHANUMERIC",
  4: "NUMBER",
  5: "EMAIL",
  6: "PHONE",
  7: "URL",
  8: "TEXTAREA",
  9: "PAN",
  10: "PINCODE",
  11: "DROPDOWN",
  12: "DATE",
  13: "PRICE",
};

const DATA_TYPE_NAME_TO_CODE = {
  "Single Line Text": "SINGLE_TEXT",
  Alphabets: "ALPHABETS",
  Alphanumeric: "ALPHANUMERIC",
  Number: "NUMBER",
  Email: "EMAIL",
  "Phone Number": "PHONE",
  "Link / URL": "URL",
  Textarea: "TEXTAREA",
  PAN: "PAN",
  Pincode: "PINCODE",
  Dropdown: "DROPDOWN",
  Date: "DATE",
  Price: "PRICE",
};

const DATA_TYPE_ICON_MAP = {
  SINGLE_TEXT:  { icon: "A",   label: "Single Line Text" },
  ALPHABETS:    { icon: "Aa",  label: "Alphabets" },
  ALPHANUMERIC: { icon: "A1",  label: "Alphanumeric" },
  NUMBER:       { icon: "123", label: "Number" },
  EMAIL:        { icon: "@",   label: "Email" },
  PHONE:        { icon: "☎",  label: "Phone Number" },
  URL:          { icon: "🔗",  label: "Link / URL" },
  TEXTAREA:     { icon: "≡",   label: "Large Textarea" },
  PAN:          { icon: "📄",  label: "PAN Number" },
  PINCODE:      { icon: "📍",  label: "Pincode" },
  DROPDOWN:     { icon: "▼",   label: "Dropdown" },
  DATE:         { icon: "📅",  label: "Date Picker" },
  PRICE:        { icon: "₹",   label: "Price Field" },
};

const OPTION_TYPES = ["DROPDOWN", 11];

const resolveDtInfo = (dataTypeCode, dataTypeId) => {
  if (dataTypeCode && DATA_TYPE_ICON_MAP[dataTypeCode]) return DATA_TYPE_ICON_MAP[dataTypeCode];
  const codeFromId = DATA_TYPE_ID_TO_CODE[dataTypeId];
  return codeFromId ? DATA_TYPE_ICON_MAP[codeFromId] || null : null;
};

// ── Column-order constants ────────────────────────────────────────────────────
// Maps API fieldName → column key used in allColumnsMap
const ASSET_FIELD_NAME_TO_COLUMN_KEY = {
  AssetName:       "assetName",
  AssetCategoryId: "categoryName",
  SerialNumber:    "serialNumber",
  Description:     "description",
  Status:          "status",
  // IndustryId and files are intentionally hidden from the table
  IndustryId:      "__hidden__",
  files:           "__hidden__",
};

const ASSET_STATIC_MIDDLE_KEYS = [
  "assetName", "categoryName", "serialNumber", "description", "status",
];

const STATIC_COLUMNS = [
  { key: "sno",          label: "S.No",          alwaysVisible: true  },
  { key: "assetName",    label: "Asset Name",     alwaysVisible: false },
  { key: "categoryName", label: "Category",       alwaysVisible: false },
  { key: "serialNumber", label: "Serial Number",  alwaysVisible: false },
  { key: "description",  label: "Description",    alwaysVisible: false },
  { key: "status",       label: "Status",         alwaysVisible: false },
  { key: "actions",      label: "Actions",        alwaysVisible: true  },
];

// ══════════════════════════════════════════════════════════════════════════════
// AssetFieldModal — field settings (unchanged from original)
// ══════════════════════════════════════════════════════════════════════════════
const AssetFieldModal = ({ open, onClose }) => {
  const [assetFields,           setAssetFields]           = useState([]);
  const [loading,               setLoading]               = useState(false);
  const [allDataTypes,          setAllDataTypes]          = useState([]);
  const [previewOpen,           setPreviewOpen]           = useState(false);

  const [addFieldPopupOpen,     setAddFieldPopupOpen]     = useState(false);
  const [pendingFieldName,      setPendingFieldName]      = useState("");
  const [selectedDataType,      setSelectedDataType]      = useState(null);
  const [newFieldRequired,      setNewFieldRequired]      = useState(false);
  const [newFieldPlaceholder,   setNewFieldPlaceholder]   = useState("");
  const [tempSavedOptions,      setTempSavedOptions]      = useState([]);

  const [editingFieldNameIndex, setEditingFieldNameIndex] = useState(null);
  const [editFieldNameValue,    setEditFieldNameValue]    = useState("");
  const [savingFieldNameIndex,  setSavingFieldNameIndex]  = useState(null);
  const [editingDataTypeIndex,  setEditingDataTypeIndex]  = useState(null);
  const [savingDataTypeIndex,   setSavingDataTypeIndex]   = useState(null);

  const [editingFieldIndex,     setEditingFieldIndex]     = useState(null);
  const [editingOptionIndex,    setEditingOptionIndex]    = useState(null);
  const [editOptionValue,       setEditOptionValue]       = useState("");

  const INDUSTRY_ID = localStorage.getItem("industryId") || 1;
  const employeeId  = localStorage.getItem("memberId") || 1;

  const excludeIds   = assetFields.map((f) => f.id);
  const excludeNames = assetFields.map((f) => f.label);

  const {
    searchQuery, searchSuggestions, showSuggestions, setShowSuggestions,
    searchLoading, handleSearchChange, clearSearch,
  } = useFieldSearch(excludeIds, excludeNames, 300);

  useEffect(() => {
    if (open) { loadAssetFields(); fetchAllDataTypes(); }
  }, [open]);

  const fetchAllDataTypes = async () => {
    try {
      const res = await instance.get("/DataType");
      setAllDataTypes((res.data || []).filter((d) => d.isActive));
    } catch { /* non-critical */ }
  };

  const loadAssetFields = async () => {
    setLoading(true);
    try {
      const res    = await instance.get(`/AssetField/GetByIndustryId/${INDUSTRY_ID}`);
      const fields = (res.data || []).map((f) => ({
        id:           f.assetFieldId || f.id,
        key:          f.fieldCode,
        label:        f.fieldName,
        dataTypeId:   f.dataTypeId,
        dataTypeCode: f.dataTypeCode || DATA_TYPE_ID_TO_CODE[f.dataTypeId] || null,
        type:         "text",
        required:     f.isRequired,
        isActive:     f.isActive,
        isDefault:    f.isDefault || false,
        savedOptions: [],
        mode:         "preview",
      }));
      resolveFieldTypes(fields);
    } catch (err) {
      console.error("Failed to load asset fields", err);
      message.error("Failed to load asset fields");
    } finally {
      setLoading(false);
    }
  };

  const resolveFieldTypes = (fields) => {
    const resolved = fields.map((f) => ({
      ...f,
      type: DATATYPE_CODE_TO_INPUT[f.dataTypeCode] || "text",
    }));
    setAssetFields(resolved);
    resolved.forEach((f) => {
      if (f.dataTypeCode === "DROPDOWN" || f.dataTypeId === 11) loadFieldOptions(f.id);
    });
  };

  const loadFieldOptions = async (assetFieldId) => {
    try {
      const res = await instance.get(`/AssetDropDownOptions/by-field`, {
        params: { assetFieldId, industryId: INDUSTRY_ID },
      });
      if (res.data?.length > 0) {
        const options = res.data
          .filter((o) => o.isActive)
          .map((o) => ({
            id:           o.assetDropDownId,
            optionLabel:  o.optionLabel,
            optionValue:  o.optionValue,
            isActive:     o.isActive,
          }));
        setAssetFields((prev) =>
          prev.map((f) => f.id === assetFieldId ? { ...f, savedOptions: options } : f)
        );
      }
    } catch (err) {
      console.error(`Failed to load options for field ${assetFieldId}`, err);
    }
  };

  const handleAddFromSearch = async (suggestion) => {
    clearSearch();
    setLoading(true);
    try {
      const resolvedCode = DATA_TYPE_ID_TO_CODE[suggestion.dataTypeId]
        || DATA_TYPE_NAME_TO_CODE[suggestion.dataTypeName]
        || "SINGLE_TEXT";
      const payload = {
        industryId:  INDUSTRY_ID,
        fieldName:   suggestion.fieldName.trim(),
        fieldCode:   suggestion.fieldName.trim(),
        isRequired:  false,
        isActive:    true,
        dataTypeId:  suggestion.dataTypeId,
        createdBy:   employeeId,
      };
      const res        = await instance.post("/AssetField", payload);
      const newFieldId = res.data.assetFieldId;
      setAssetFields((prev) => [...prev, {
        id:           newFieldId,
        key:          suggestion.fieldName.trim(),
        label:        suggestion.fieldName.trim(),
        dataTypeId:   suggestion.dataTypeId,
        dataTypeCode: resolvedCode,
        type:         DATATYPE_CODE_TO_INPUT[resolvedCode] || "text",
        required:     false,
        isDefault:    false,
        isActive:     true,
        mode:         "preview",
        savedOptions: [],
      }]);
      message.success(`"${suggestion.fieldName}" added successfully`);
    } catch (err) {
      const serverMsg = err?.response?.data?.message || err?.response?.data || "";
      const isDupe    = typeof serverMsg === "string" &&
        (serverMsg.toLowerCase().includes("duplicate") || serverMsg.toLowerCase().includes("already exists"));
      isDupe
        ? message.warning(`"${suggestion.fieldName}" already exists.`)
        : message.error("Failed to add field.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew  = (name) => { clearSearch(); triggerAddFieldPopup(name); };
  const handleSearchClose = () => setShowSuggestions(false);

  const triggerAddFieldPopup = (name) => {
    setPendingFieldName(name);
    setSelectedDataType(null);
    setNewFieldRequired(false);
    setNewFieldPlaceholder("");
    setTempSavedOptions([]);
    setAddFieldPopupOpen(true);
  };

  const resetAddFieldPopup = () => {
    setSelectedDataType(null); setPendingFieldName(""); setNewFieldRequired(false);
    setNewFieldPlaceholder(""); setTempSavedOptions([]); setAddFieldPopupOpen(false);
  };

  const handleAddField = async () => {
    if (!selectedDataType)         { message.warning("Please select a data type"); return; }
    if (!pendingFieldName.trim())   { message.warning("Please enter a field label"); return; }
    const isOptionType = OPTION_TYPES.includes(selectedDataType?.dataTypeCode);
    if (isOptionType && tempSavedOptions.length === 0)                   { message.warning("Please add at least one option"); return; }
    if (isOptionType && tempSavedOptions.some((o) => !o.trim()))         { message.error("Please fill in all options or remove empty ones"); return; }

    setLoading(true);
    try {
      const fieldCode = pendingFieldName.trim();
      const fieldRes  = await instance.post("/AssetField", {
        industryId:  INDUSTRY_ID,
        fieldName:   pendingFieldName.trim(),
        fieldCode,
        placeholder: newFieldPlaceholder.trim() || null,
        isRequired:  newFieldRequired,
        isActive:    true,
        dataTypeId:  selectedDataType.dataTypeId,
        createdBy:   employeeId,
      });
      const newFieldId = fieldRes.data.assetFieldId;

      if (isOptionType) {
        await instance.post("/AssetDropDownOptions", {
          assetFieldId: newFieldId,
          industryId:   INDUSTRY_ID,
          options:      tempSavedOptions.map((o) => ({
            optionValue: o.toLowerCase().replace(/\s+/g, "_"),
            optionLabel: o,
          })),
          isActive:   true,
          createdBy:  employeeId,
        });
      }

      const inputType = DATATYPE_CODE_TO_INPUT[selectedDataType.dataTypeCode] || "text";
      setAssetFields((prev) => [...prev, {
        id:           newFieldId,
        key:          fieldCode,
        label:        pendingFieldName.trim(),
        dataTypeId:   selectedDataType.dataTypeId,
        dataTypeCode: selectedDataType.dataTypeCode,
        type:         inputType,
        required:     newFieldRequired,
        isDefault:    false,
        isActive:     true,
        mode:         "preview",
        savedOptions: isOptionType
          ? tempSavedOptions.map((o, idx) => ({
              id:           `temp-${idx}`,
              optionLabel:  o,
              optionValue:  o.toLowerCase().replace(/\s+/g, "_"),
              isActive:     true,
            }))
          : [],
      }]);
      if (isOptionType) await loadFieldOptions(newFieldId);
      message.success("Field added successfully");
      resetAddFieldPopup();
    } catch {
      message.error("Failed to add field");
    } finally {
      setLoading(false);
    }
  };

  const toggleFieldActive = async (index, isActive) => {
    const f = assetFields[index];
    try {
      await instance.put(`/AssetField/${f.id}`, {
        dataTypeId: f.dataTypeId, fieldName: f.label, fieldCode: f.key,
        isRequired: f.required, isActive, modifiedBy: employeeId,
      });
      setAssetFields((prev) => prev.map((x, i) => i === index ? { ...x, isActive } : x));
      message.success(isActive ? "Field activated" : "Field deactivated");
    } catch { message.error("Failed to update field status"); }
  };

  const toggleFieldRequired = async (index) => {
    const f           = assetFields[index];
    const newRequired = !f.required;
    try {
      await instance.put(`/AssetField/${f.id}`, {
        dataTypeId: f.dataTypeId, fieldName: f.label, fieldCode: f.key,
        isRequired: newRequired, isActive: f.isActive, modifiedBy: employeeId,
      });
      setAssetFields((prev) => prev.map((x, i) => i === index ? { ...x, required: newRequired } : x));
      message.success(newRequired ? "Marked as required" : "Removed required");
    } catch { message.error("Failed to update required status"); }
  };

  const editFieldName = async (index, newName) => {
    if (!newName?.trim()) { message.error("Field name cannot be empty"); return; }
    const f = assetFields[index];
    setSavingFieldNameIndex(index);
    try {
      await instance.put(`/AssetField/${f.id}`, {
        dataTypeId: f.dataTypeId, fieldName: newName.trim(), fieldCode: f.key,
        isRequired: f.required, isActive: f.isActive, modifiedBy: employeeId,
      });
      setAssetFields((prev) => prev.map((x, i) => i === index ? { ...x, label: newName.trim() } : x));
      message.success("Field name updated");
      setEditingFieldNameIndex(null);
      setEditFieldNameValue("");
    } catch { message.error("Failed to update field name"); }
    finally { setSavingFieldNameIndex(null); }
  };

  const updateFieldDataType = async (index, selectedDataTypeId) => {
    if (!selectedDataTypeId) return;
    const f  = assetFields[index];
    const dt = allDataTypes.find((d) => d.dataTypeId === selectedDataTypeId);
    if (!dt) return;
    setSavingDataTypeIndex(index);
    try {
      await instance.put(`/AssetField/${f.id}`, {
        dataTypeId: dt.dataTypeId, fieldName: f.label, fieldCode: f.key,
        isRequired: f.required, isActive: f.isActive, modifiedBy: employeeId,
      });
      setAssetFields((prev) =>
        prev.map((x, i) =>
          i === index ? {
            ...x,
            dataTypeId:   dt.dataTypeId,
            dataTypeCode: dt.dataTypeCode,
            type:         DATATYPE_CODE_TO_INPUT[dt.dataTypeCode] || "text",
            savedOptions: dt.dataTypeCode !== "DROPDOWN" ? [] : x.savedOptions,
          } : x
        )
      );
      message.success("Data type updated");
      setEditingDataTypeIndex(null);
    } catch { message.error("Failed to update data type"); }
    finally { setSavingDataTypeIndex(null); }
  };

  const addOptionToExisting = async (fieldIndex, value) => {
    if (!value?.trim()) { message.error("Option cannot be empty"); return; }
    const f = assetFields[fieldIndex];
    try {
      await instance.post("/AssetDropDownOptions", {
        assetFieldId: f.id,
        industryId:   INDUSTRY_ID,
        options:      [{ optionValue: value.trim().toLowerCase().replace(/\s+/g, "_"), optionLabel: value.trim() }],
        isActive:     true,
        createdBy:    employeeId,
      });
      await loadFieldOptions(f.id);
      message.success("Option added");
    } catch { message.error("Failed to add option"); }
  };

  const editDropdownOption = async (fieldIndex, optionIndex, newValue) => {
    if (!newValue?.trim()) { message.error("Option cannot be empty"); return; }
    const f   = assetFields[fieldIndex];
    const opt = f.savedOptions[optionIndex];
    if (!opt.id) { message.error("Option ID is missing."); return; }
    try {
      await instance.put("/AssetDropDownOptions", {
        assetDropDownId: opt.id,
        assetFieldId:    f.id,
        industryId:      INDUSTRY_ID,
        optionValue:     newValue.toLowerCase().replace(/\s+/g, "_"),
        optionLabel:     newValue.trim(),
        isActive:        true,
        modifiedBy:      employeeId,
      });
      setAssetFields((prev) =>
        prev.map((x, i) =>
          i === fieldIndex ? {
            ...x,
            savedOptions: x.savedOptions.map((o, idx) =>
              idx === optionIndex
                ? { ...o, optionLabel: newValue.trim(), optionValue: newValue.toLowerCase().replace(/\s+/g, "_") }
                : o
            ),
          } : x
        )
      );
      message.success("Option updated");
      setEditingOptionIndex(null);
      setEditOptionValue("");
    } catch (err) { message.error(err.response?.data?.message || "Failed to update option"); }
  };

  const removeSavedOption = async (fieldIndex, optionIndex) => {
    const f   = assetFields[fieldIndex];
    const opt = f.savedOptions[optionIndex];
    try {
      await instance.delete(`/AssetDropDownOptions/${opt.id}`, { params: { modifiedBy: employeeId } });
      setAssetFields((prev) =>
        prev.map((x, i) =>
          i === fieldIndex ? { ...x, savedOptions: x.savedOptions.filter((_, idx) => idx !== optionIndex) } : x
        )
      );
      message.success("Option removed");
    } catch { message.error("Failed to remove option"); }
  };

  const toggleDropdownMode = (fieldIndex) =>
    setAssetFields((prev) =>
      prev.map((f, i) => i === fieldIndex ? { ...f, mode: f.mode === "edit" ? "preview" : "edit" } : f)
    );

  const inlineDataTypeOptions = allDataTypes.map((dt) => {
    const info = DATA_TYPE_ICON_MAP[dt.dataTypeCode] || { icon: "?", label: dt.dataTypeName };
    return {
      value: dt.dataTypeId,
      label: (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 20, fontSize: 13 }}>{info.icon}</span>
          <span style={{ fontSize: 13 }}>{info.label}</span>
        </div>
      ),
    };
  });

  const filteredFields = searchQuery.trim()
    ? assetFields.filter((f) => f.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : assetFields;

  return (
    <>
      <Modal
        title="Asset Field Settings"
        open={open}
        onCancel={() => { clearSearch(); onClose(); }}
        footer={null}
        width={900}
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #f0f0f0" }}>
          <FieldSearchInput
            searchQuery={searchQuery}
            searchSuggestions={searchSuggestions}
            showSuggestions={showSuggestions}
            searchLoading={searchLoading}
            existingFieldNames={excludeNames}
            onSearchChange={handleSearchChange}
            onSelectSuggestion={handleAddFromSearch}
            onCreateNew={handleCreateNew}
            onClose={handleSearchClose}
          />
        </div>

        <div style={{ padding: "20px 24px", maxHeight: "50vh", overflowY: "auto" }}>
          <Row gutter={[12, 12]}>
            {filteredFields.map((field) => {
              const actualIndex = assetFields.findIndex((f) => f.id === field.id);
              const isDropdown  = field.dataTypeCode === "DROPDOWN" || field.dataTypeId === 11;
              const dtInfo      = resolveDtInfo(field.dataTypeCode, field.dataTypeId);

              return (
                <Col span={6} key={field.id}>
                  <div
                    style={{
                      padding: 12, border: "2px solid #e8e8e8", borderRadius: 8,
                      background: field.isActive ? "#fff" : "#fafafa",
                      transition: "all 0.2s ease", position: "relative", minHeight: 60,
                    }}
                    onMouseEnter={(e) => {
                      if (!field.isDefault) {
                        e.currentTarget.style.borderColor = "#1890ff";
                        e.currentTarget.style.boxShadow  = "0 2px 8px rgba(24,144,255,0.1)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = "#e8e8e8";
                      e.currentTarget.style.boxShadow   = "none";
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 0 }}>
                        {editingFieldNameIndex === actualIndex && !field.isDefault ? (
                          <>
                            <Input
                              value={editFieldNameValue}
                              disabled={savingFieldNameIndex === actualIndex}
                              size="small"
                              onChange={(e) => setEditFieldNameValue(e.target.value)}
                              onPressEnter={() => editFieldName(actualIndex, editFieldNameValue)}
                              autoFocus
                              style={{ marginRight: 4, flex: 1 }}
                            />
                            {savingFieldNameIndex === actualIndex ? (
                              <Spin size="small" style={{ marginRight: 4 }} />
                            ) : (
                              <CheckOutlined
                                style={{ cursor: "pointer", color: "#52c41a", marginRight: 4 }}
                                onClick={() => editFieldName(actualIndex, editFieldNameValue)}
                              />
                            )}
                            <CloseOutlined
                              style={{ cursor: "pointer", color: savingFieldNameIndex === actualIndex ? "#d9d9d9" : "#999", pointerEvents: savingFieldNameIndex === actualIndex ? "none" : "auto" }}
                              onClick={() => { if (savingFieldNameIndex !== actualIndex) { setEditingFieldNameIndex(null); setEditFieldNameValue(""); } }}
                            />
                          </>
                        ) : (
                          <>
                            <Checkbox
                              checked={field.isActive}
                              onChange={(e) => { if (!field.isDefault) toggleFieldActive(actualIndex, e.target.checked); }}
                              disabled={field.isDefault}
                            >
                              <span
                                style={{ fontWeight: 500, fontSize: 14, cursor: !field.isDefault ? "pointer" : "default", display: "inline-flex", alignItems: "center", gap: 4 }}
                                onClick={(e) => {
                                  if (!field.isDefault) {
                                    e.stopPropagation();
                                    setEditingFieldNameIndex(actualIndex);
                                    setEditFieldNameValue(field.label);
                                    setEditingDataTypeIndex(null);
                                  }
                                }}
                                title={!field.isDefault ? "Click to edit field name" : ""}
                              >
                                {field.label}
                                {!field.isDefault && <EditOutlined style={{ fontSize: 10, color: "#ccc", flexShrink: 0 }} />}
                              </span>
                            </Checkbox>
                            {!field.isDefault && (
                              <span
                                title={field.required ? "Required — click to remove" : "Click to mark as required"}
                                onClick={() => toggleFieldRequired(actualIndex)}
                                style={{ marginLeft: 2, fontSize: 16, fontWeight: 900, lineHeight: 1, cursor: "pointer", color: field.required ? "#ff4d4f" : "#d9d9d9", userSelect: "none", transition: "color 0.15s", flexShrink: 0 }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = field.required ? "#cf1322" : "#aaa"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = field.required ? "#ff4d4f" : "#d9d9d9"; }}
                              >*</span>
                            )}
                          </>
                        )}
                      </div>
                      {isDropdown && !field.isDefault && editingFieldNameIndex !== actualIndex && (
                        <EditOutlined
                          style={{ fontSize: 13, color: field.mode === "edit" ? "#1890ff" : "#aaa", cursor: "pointer", marginLeft: 4, flexShrink: 0 }}
                          title={field.mode === "edit" ? "Close editor" : "Edit options"}
                          onClick={() => toggleDropdownMode(actualIndex)}
                        />
                      )}
                    </div>

                    {!field.isDefault && editingFieldNameIndex !== actualIndex && (
                      <div style={{ marginTop: 6 }}>
                        {editingDataTypeIndex === actualIndex ? (
                          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                            <Select
                              size="small" style={{ flex: 1 }}
                              value={field.dataTypeId}
                              options={inlineDataTypeOptions}
                              onChange={(id) => updateFieldDataType(actualIndex, id)}
                              dropdownStyle={{ minWidth: 210 }}
                              loading={savingDataTypeIndex === actualIndex}
                              disabled={savingDataTypeIndex === actualIndex}
                            />
                            {savingDataTypeIndex === actualIndex ? (
                              <Spin size="small" />
                            ) : (
                              <CloseOutlined
                                style={{ cursor: "pointer", color: "#999", fontSize: 11, flexShrink: 0 }}
                                title="Cancel"
                                onClick={() => setEditingDataTypeIndex(null)}
                              />
                            )}
                          </div>
                        ) : dtInfo ? (
                          <span
                            style={{ fontSize: 11, color: "#1890ff", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, padding: "1px 6px", background: "#e6f7ff", borderRadius: 4, border: "1px solid #91d5ff", userSelect: "none" }}
                            title="Click to change data type"
                            onClick={() => { setEditingDataTypeIndex(actualIndex); setEditingFieldNameIndex(null); setEditFieldNameValue(""); }}
                          >
                            <span style={{ fontSize: 10 }}>{dtInfo.icon}</span>
                            {dtInfo.label}
                          </span>
                        ) : null}
                      </div>
                    )}

                    {field.isDefault && (
                      <Tag color="blue" style={{ fontSize: 10, marginTop: 4 }}>Default</Tag>
                    )}

                    {isDropdown && field.mode === "edit" && (
                      <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid #e8e8e8" }}>
                        <div style={{ background: "#fff", border: "1px solid #d9d9d9", borderRadius: 4, padding: 6 }}>
                          {(field.savedOptions || []).map((opt, i) => (
                            <div key={opt.id} style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center" }}>
                              {editingOptionIndex === i && editingFieldIndex === actualIndex ? (
                                <>
                                  <Input value={editOptionValue} size="small" onChange={(e) => setEditOptionValue(e.target.value)} />
                                  <CheckOutlined
                                    style={{ cursor: "pointer", color: "#52c41a" }}
                                    onClick={async () => {
                                      if (opt.isNew) { await addOptionToExisting(actualIndex, editOptionValue); }
                                      else           { await editDropdownOption(actualIndex, i, editOptionValue); }
                                      setEditingOptionIndex(null); setEditOptionValue("");
                                    }}
                                  />
                                  <CloseOutlined style={{ cursor: "pointer", color: "#999" }} onClick={() => { setEditingOptionIndex(null); setEditOptionValue(""); }} />
                                </>
                              ) : (
                                <>
                                  <Input value={opt.optionLabel} size="small" disabled />
                                  <EditOutlined
                                    style={{ cursor: "pointer", color: "#1890ff" }}
                                    onClick={() => { setEditingFieldIndex(actualIndex); setEditingOptionIndex(i); setEditOptionValue(opt.optionLabel); }}
                                  />
                                  <CloseOutlined style={{ cursor: "pointer", color: "#ff4d4f" }} onClick={() => removeSavedOption(actualIndex, i)} />
                                </>
                              )}
                            </div>
                          ))}
                          <AntdButton
                            type="dashed" size="small" block icon={<PlusCircleOutlined />} className="custom-btn"
                            onClick={() => {
                              const newTempOption = { id: `temp-${Date.now()}`, optionLabel: "", optionValue: "", isActive: true, isNew: true };
                              setAssetFields((prev) =>
                                prev.map((f, i) => i === actualIndex ? { ...f, savedOptions: [...(f.savedOptions || []), newTempOption] } : f)
                              );
                              setEditingFieldIndex(actualIndex);
                              setEditingOptionIndex((field.savedOptions || []).length);
                              setEditOptionValue("");
                            }}
                            style={{ marginTop: 2 }}
                          >Add</AntdButton>
                        </div>
                      </div>
                    )}
                  </div>
                </Col>
              );
            })}
          </Row>

          {filteredFields.length === 0 && !showSuggestions && (
            <div style={{ textAlign: "center", padding: 40, color: "#999" }}>
              {searchQuery ? `No fields found matching "${searchQuery}"` : "No asset fields available"}
            </div>
          )}
        </div>

        <div style={{ padding: "16px 24px", borderTop: "1px solid #f0f0f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <AntdButton icon={<EyeOutlined />} onClick={() => setPreviewOpen(true)} className="custom-btn" type="primary">Preview Form</AntdButton>
          <AntdButton type="primary" onClick={onClose} className="custom-btn">Close</AntdButton>
        </div>
      </Modal>

      {/* ADD FIELD POPUP */}
      <Modal
        title={`Configure Field: "${pendingFieldName}"`}
        open={addFieldPopupOpen}
        onCancel={resetAddFieldPopup}
        footer={null}
        width={600}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
      >
        <div style={{ padding: "20px 0" }}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: "block", marginBottom: 8, fontWeight: 500, fontSize: 14 }}>Select Input Type</label>
            <DataTypeSelect
              value={selectedDataType}
              onChange={(dt) => { setSelectedDataType(dt); if (dt?.dataTypeCode === "DROPDOWN") setTempSavedOptions([]); }}
            />
          </div>

          {selectedDataType && (
            <div style={{ padding: 16, background: "#f5f5f5", borderRadius: 8, marginBottom: 20 }}>
              <Input
                placeholder="Field label"
                value={pendingFieldName}
                onChange={(e) => setPendingFieldName(e.target.value)}
                size="large"
                style={{ marginBottom: 12 }}
              />
              <Input
                placeholder="Placeholder text (optional)"
                value={newFieldPlaceholder}
                onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                size="large"
                style={{ marginBottom: 12 }}
              />
              <Checkbox checked={newFieldRequired} onChange={(e) => setNewFieldRequired(e.target.checked)}>
                Mark as required <span style={{ color: "#ff4d4f", fontWeight: 900, fontSize: 15 }}>*</span>
              </Checkbox>

              {OPTION_TYPES.includes(selectedDataType?.dataTypeCode) && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <label style={{ fontWeight: 500, fontSize: 13 }}>Dropdown Options</label>
                    <AntdButton
                      type="primary" size="small" icon={<PlusCircleOutlined />} className="custom-btn"
                      onClick={() => {
                        if (tempSavedOptions.length > 0 && !tempSavedOptions[tempSavedOptions.length - 1].trim()) {
                          message.error("Please fill the current option first"); return;
                        }
                        setTempSavedOptions([...tempSavedOptions, ""]);
                      }}
                    >Add Option</AntdButton>
                  </div>
                  <div style={{ border: "1px solid #d9d9d9", borderRadius: 6, padding: 12, background: "#fff", maxHeight: 200, overflowY: "auto" }}>
                    {tempSavedOptions.map((opt, i) => (
                      <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
                        <Input
                          value={opt}
                          onChange={(e) => {
                            const updated = [...tempSavedOptions];
                            updated[i]    = e.target.value;
                            setTempSavedOptions(updated);
                          }}
                          placeholder={`Option ${i + 1}`}
                        />
                        <CloseOutlined
                          style={{ cursor: "pointer", color: "#ff4d4f" }}
                          onClick={() => { const updated = [...tempSavedOptions]; updated.splice(i, 1); setTempSavedOptions(updated); }}
                        />
                      </div>
                    ))}
                    {tempSavedOptions.length === 0 && (
                      <div style={{ textAlign: "center", padding: 20, color: "#999" }}>Click "Add Option" to create dropdown options</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <AntdButton onClick={resetAddFieldPopup} type="primary" className="custom-btn">Cancel</AntdButton>
            <AntdButton
              type="primary" onClick={handleAddField}
              disabled={!selectedDataType || !pendingFieldName.trim()}
              loading={loading} className="custom-btn"
            >Add Field</AntdButton>
          </div>
        </div>
      </Modal>

      {/* PREVIEW MODAL */}
      <Modal
        title="Asset Form Preview"
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={<AntdButton type="primary" onClick={() => setPreviewOpen(false)} className="custom-btn">Close Preview</AntdButton>}
        width={800}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
      >
        <div style={{ padding: "20px 0" }}>
          <Row gutter={16}>
            {assetFields.filter((f) => f.isActive).map((field) => (
              <Col key={field.key} span={field.type === "textarea" ? 24 : 8}>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: "block", marginBottom: 8, fontWeight: 500, fontSize: 14, color: "#262626" }}>
                    {field.label}
                    {field.required && <span style={{ color: "#ff4d4f", fontWeight: 900, fontSize: 15, marginLeft: 2 }}>*</span>}
                  </label>
                  {field.type === "textarea" ? (
                    <Input.TextArea placeholder={field.label} rows={3} />
                  ) : field.type === "number" ? (
                    <Input type="number" placeholder={field.dataTypeCode === "PRICE" ? "₹ Enter amount" : field.label} addonBefore={field.dataTypeCode === "PRICE" ? "₹" : null} />
                  ) : field.type === "email" ? (
                    <Input type="email" placeholder={field.label} />
                  ) : field.type === "phone" ? (
                    <Input type="tel" placeholder={field.label} />
                  ) : field.type === "url" ? (
                    <Input type="url" placeholder={field.label} />
                  ) : field.type === "date" ? (
                    <Input type="date" style={{ width: "100%" }} />
                  ) : field.type === "dropdown" || field.dataTypeId === 11 ? (
                    <Select placeholder={`Select ${field.label}`} style={{ width: "100%" }}>
                      {(field.savedOptions || []).map((opt) => (
                        <Select.Option key={opt.id} value={opt.optionValue}>{opt.optionLabel}</Select.Option>
                      ))}
                    </Select>
                  ) : (
                    <Input placeholder={field.label} />
                  )}
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </Modal>
    </>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// Asset — main page
// ══════════════════════════════════════════════════════════════════════════════
const Asset = () => {
  const [assets,        setAssets]        = useState([]);
  const [assetFields,   setAssetFields]   = useState([]); // active dynamic fields for form
  const [loading,       setLoading]       = useState(false);
  const [searchText,    setSearchText]    = useState("");
  const [showModal,     setShowModal]     = useState(false);
  const [showFieldModal, setShowFieldModal] = useState(false);
  const [editingAsset,  setEditingAsset]  = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [fieldValues,   setFieldValues]   = useState({});

  const [viewingAsset,  setViewingAsset]  = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);

  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  // ── Column-settings state ─────────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const [form] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId   = localStorage.getItem("memberId") || "0";

  // ── Load dynamic fields (active only, for the Add/Edit form) ─────────────
  const loadAssetFields = useCallback(async () => {
    try {
      const res    = await instance.get(`/AssetField/GetByIndustryId/${IndustryId}`);
      const active = (res.data || [])
        .filter((f) => f.isActive)
        .map((f) => {
          const code = f.dataTypeCode || DATA_TYPE_ID_TO_CODE[f.dataTypeId] || "SINGLE_TEXT";
          return {
            id:           f.assetFieldId || f.id,
            label:        f.fieldName,
            fieldCode:    f.fieldCode,
            dataTypeCode: code,
            dataTypeId:   f.dataTypeId,
            type:         DATATYPE_CODE_TO_INPUT[code] || "text",
            required:     f.isRequired,
            savedOptions: [],
          };
        });

      const withOptions = await Promise.all(
        active.map(async (f) => {
          if (f.dataTypeCode === "DROPDOWN" || f.dataTypeId === 11) {
            try {
              const optRes = await instance.get(`/AssetDropDownOptions/by-field`, {
                params: { assetFieldId: f.id, industryId: IndustryId },
              });
              return {
                ...f,
                savedOptions: (optRes.data || [])
                  .filter((o) => o.isActive)
                  .map((o) => ({ id: o.assetDropDownId, optionLabel: o.optionLabel, optionValue: o.optionValue })),
              };
            } catch { return f; }
          }
          return f;
        })
      );

      setAssetFields(withOptions);
    } catch (err) {
      console.error("Failed to load asset fields", err);
    }
  }, [IndustryId]);

  // ── Fetch paged assets ────────────────────────────────────────────────────
  const fetchAssets = useCallback(async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);
      const res   = await instance.get(`/AssetDynamic/Paged`, {
        params: { industryId: IndustryId, pageNumber: page, pageSize, search: search || undefined },
      });
      const data  = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
      const total = res.data?.totalCount || res.data?.total || data.length;
      setAssets(data);
      setPagination((prev) => ({ ...prev, current: page, pageSize, total }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [IndustryId]);

  useEffect(() => {
    fetchAssets();
    loadAssetFields();
    fetchColumnOrder(); // from useColumnOrder hook
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAssets(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const handleFieldModalClose = () => {
    setShowFieldModal(false);
    loadAssetFields();
  };

  const openAddModal = () => {
    form.resetFields();
    setFieldValues({});
    setEditingAsset(null);
    setShowModal(true);
  };

  const handleEdit = async (record) => {
    setEditingAsset(record);
    form.setFieldsValue({
      assetName:       record.assetName,
      assetCategoryId: record.assetCategoryId,
      serialNumber:    record.serialNumber,
      description:     record.description,
      status:          record.status,
    });
    const vals = {};
    (record.fields || []).forEach((f) => { vals[f.assetFieldId] = f.fieldValue; });
    setFieldValues(vals);
    setShowModal(true);
  };

  const handleView = (record) => {
    setViewingAsset(record);
    setShowViewModal(true);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setButtonLoading(true);

      const fieldsPayload = assetFields
        .filter((f) => fieldValues[f.id] !== undefined && fieldValues[f.id] !== "")
        .map((f) => ({ assetFieldId: f.id, fieldValue: String(fieldValues[f.id]) }));

      const payload = {
        industryId:      Number(IndustryId),
        assetName:       values.assetName,
        assetCategoryId: values.assetCategoryId || 0,
        serialNumber:    values.serialNumber    || "",
        description:     values.description     || "",
        status:          values.status          || "",
        fields:          fieldsPayload,
      };

      if (editingAsset) {
        await instance.put(`/AssetDynamic/${editingAsset.assetId || editingAsset.id}`, {
          ...payload, modifiedBy: String(memberId),
        });
        showSuccessToast("Asset updated successfully!");
      } else {
        await instance.post(`/AssetDynamic`, {
          ...payload, createdBy: String(memberId),
        });
        showSuccessToast("Asset added successfully!");
      }

      form.resetFields();
      setFieldValues({});
      setShowModal(false);
      setEditingAsset(null);
      fetchAssets(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      console.error(err);
      showErrorToast("Something went wrong");
    } finally {
      setButtonLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    setFieldValues({});
    setEditingAsset(null);
    setShowModal(false);
  };

  const renderDynamicInput = (field) => {
    const val      = fieldValues[field.id] ?? "";
    const onChange = (v) => setFieldValues((prev) => ({ ...prev, [field.id]: v }));

    switch (field.type) {
      case "textarea":
        return <Input.TextArea rows={2} value={val} onChange={(e) => onChange(e.target.value)} placeholder={field.label} />;
      case "number":
        return (
          <Input
            type="number" value={val} onChange={(e) => onChange(e.target.value)}
            placeholder={field.dataTypeCode === "PRICE" ? "₹ Enter amount" : field.label}
            addonBefore={field.dataTypeCode === "PRICE" ? "₹" : null}
          />
        );
      case "email":
        return <Input type="email"  value={val} onChange={(e) => onChange(e.target.value)} placeholder={field.label} />;
      case "phone":
        return <Input type="tel"    value={val} onChange={(e) => onChange(e.target.value)} placeholder={field.label} />;
      case "url":
        return <Input type="url"    value={val} onChange={(e) => onChange(e.target.value)} placeholder={field.label} />;
      case "date":
        return <Input type="date"   value={val} onChange={(e) => onChange(e.target.value)} style={{ width: "100%" }} />;
      case "dropdown":
        return (
          <Select value={val || undefined} onChange={onChange} placeholder={`Select ${field.label}`} style={{ width: "100%" }}>
            {(field.savedOptions || []).map((opt) => (
              <Select.Option key={opt.id} value={opt.optionValue}>{opt.optionLabel}</Select.Option>
            ))}
          </Select>
        );
      default:
        return <Input value={val} onChange={(e) => onChange(e.target.value)} placeholder={field.label} />;
    }
  };

  // ── allColumnsMap for useColumnOrder ──────────────────────────────────────
  const allColumnsMap = {
    sno: {
      key:    "sno",
      title:  "S.No",
      width:  70,
      render: (_, __, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    assetName: {
      key:       "assetName",
      title:     "Asset Name",
      dataIndex: "assetName",
      render:    (value) => value || "—",
    },
    categoryName: {
      key:       "categoryName",
      title:     "Category",
      dataIndex: "categoryName",
      render:    (value) => value || "—",
    },
    serialNumber: {
      key:       "serialNumber",
      title:     "Serial Number",
      dataIndex: "serialNumber",
      render:    (value) => value || "—",
    },
    description: {
      key:       "description",
      title:     "Description",
      dataIndex: "description",
      render:    (text) => (
        <span
          style={{
            maxWidth:     180,
            display:      "inline-block",
            overflow:     "hidden",
            textOverflow: "ellipsis",
            whiteSpace:   "nowrap",
          }}
          title={text}
        >
          {text || "—"}
        </span>
      ),
    },
    status: {
      key:       "status",
      title:     "Status",
      dataIndex: "status",
      render:    (value) => {
        const colorMap = {
          Active:     "green",
          Maintained: "blue",
          Damage:     "red",
          Retired:    "default",
          Isuse:      "orange",
        };
        return value ? <Tag color={colorMap[value] || "default"}>{value}</Tag> : "—";
      },
    },
    actions: {
      key:   "actions",
      title: <span><EllipsisOutlined style={{ marginRight: 6 }} /></span>,
      width: 80,
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key:     "view",
            icon:    <EyeOutlined />,
            label:   "View",
            onClick: () => handleView(record),
          },
          {
            key:     "edit",
            icon:    <EditOutlined />,
            label:   "Edit",
            onClick: () => handleEdit(record),
          },
        ];
        return (
          <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
            <AntdButton type="text" shape="circle" icon={<MoreOutlined />} />
          </Dropdown>
        );
      },
    },
  };

  // ── Dynamic columns map (active asset fields) ─────────────────────────────
  const dynamicColumnsMap = assetFields.reduce((acc, field) => {
    acc[field.fieldCode] = {
      key:   field.fieldCode,
      title: field.label,
      render: (_, record) => {
        const match = (record.fields || []).find((f) => f.assetFieldId === field.id);
        return match?.fieldValue || "—";
      },
    };
    return acc;
  }, {});

  // ── useColumnOrder hook ───────────────────────────────────────────────────
  const {
    fetchColumnOrder,
    moveColumn,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
    updateVisibility,
  } = useColumnOrder({
    industryId:           Number(IndustryId),
    moduleName:           "asset",
    fieldNameToColumnKey: ASSET_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys:     ASSET_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields:        assetFields,   // active fields — fieldCode used as key
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint:   "/AssetFieldLayout/visibility",
    moveEndpoint:         "/AssetFieldLayout/move-column",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns        = buildOrderedColumns();


 const handleResetLayout = async () => {
  await resetLayout({
    industryId: IndustryId,
    moduleName: "asset",
    onSuccess: async () => {
      setVisibleColumns(STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}));
      setDynamicVisibleColumns(assetFields.reduce((acc, f) => ({ ...acc, [f.fieldCode]: true }), {}));
      await fetchColumnOrder();
      showSuccessToast("Layout reset to default");
    },
    onError: () => showErrorToast("Failed to reset layout"),
  });
};
  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <Main
        title="Assets"
        addButtonTitle="Asset"
        columns={columns}
        dataSource={assets}
        onAddClick={openAddModal}
        loading={loading}
        rowKey={(r) => r.assetId || r.id}
        showSearch
        searchValue={searchText}
        onSearchChange={(val) => setSearchText(val)}
        extraActions={
          <Space>
            <ColumnSettingsPopover
              draggableItems={draggableItems}
              staticColumns={STATIC_COLUMNS}
              visibleColumns={visibleColumns}
              onVisibilityApiCall={updateVisibility}
              dynamicVisibleColumns={dynamicVisibleColumns}
              onVisibilityChange={(key, checked, isDynamic) => {
                if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
                else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
              }}
              dragItem={dragItem}
              dragOver={dragOver}
              onMoveColumn={moveColumn}
              onResetLayout={handleResetLayout}
            />
            <RefreshButton onRefresh={() => fetchAssets(pagination.current, pagination.pageSize, searchText)} />
          </Space>
        }
        pagination={{
          current:         pagination.current,
          pageSize:        pagination.pageSize,
          total:           pagination.total,
          onChange:        (page, pageSize) => fetchAssets(page, pageSize, searchText),
          showSizeChanger: true,
        }}
      />

      {/* ── ADD / EDIT MODAL ── */}
      <Modal
        title={editingAsset ? "Edit Asset" : "Add Asset"}
        open={showModal}
        onCancel={handleCancel}
        width={900}
        styles={{ body: { maxHeight: "75vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
        footer={[
          <AntdButton key="cancel" onClick={handleCancel} style={{ width: 80, height: 36 }} >Cancel</AntdButton>,
          <AntdButton key="submit" type="primary" className="custom-btn" loading={buttonLoading} onClick={handleOk} style={{ width: 80, height: 36 }} >
            {editingAsset ? "Update" : "Submit"}
          </AntdButton>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label="Asset Name" name="assetName" rules={[{ required: true, message: "Asset name is required" },
                max30Chars,
                {
                  validator: (_, value) => {
                    if (!value) return Promise.resolve();

                    const digitCount = (value.match(/\d/g) || []).length;

                    if (digitCount > 5) {
                      return Promise.reject(
                        new Error("Maximum 5 numbers are allowed")
                      );
                    }

                    return Promise.resolve();
                  },
                },
              ]}>
                <Input placeholder="e.g. Projector, AC, Fan" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Category" name="assetCategoryId" rules={[{ required: true, message: "Category is required" }]}>
                <AssetCategorySelect industryId={IndustryId} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Serial Number" name="serialNumber">
                <Input placeholder="e.g. SN001234" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Status" name="status" rules={[{ required: true, message: "Status is required" }]}>
                <Select placeholder="Select status">
                  <Select.Option value="Isuse">Isuse</Select.Option>
                  <Select.Option value="Active">Active</Select.Option>
                  <Select.Option value="Maintained">Maintained</Select.Option>
                  <Select.Option value="Damage">Damage</Select.Option>
                  <Select.Option value="Retired">Retired</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={16}>
              <Form.Item label="Description" name="description">
                <Input.TextArea rows={2} />
              </Form.Item>
            </Col>
          </Row>

          {assetFields.length > 0 && (
            <>
              <div style={{ borderTop: "1px dashed #e8e8e8", margin: "8px 0 16px", paddingTop: 12 }}>
                <span style={{ fontSize: 13, color: "#8c8c8c", fontWeight: 500 }}>Additional Fields</span>
              </div>
              <Row gutter={16}>
                {assetFields.map((field) => (
                  <Col key={field.id} span={field.type === "textarea" ? 24 : 8} style={{ marginBottom: 0 }}>
                    <Form.Item
                      label={<span>{field.label}{field.required && <span style={{ color: "#ff4d4f", marginLeft: 2 }}>*</span>}</span>}
                      required={field.required}
                    >
                      {renderDynamicInput(field)}
                    </Form.Item>
                  </Col>
                ))}
              </Row>
            </>
          )}
        </Form>
      </Modal>

      {/* ── FIELD SETTINGS MODAL ── */}
      <AssetFieldModal open={showFieldModal} onClose={handleFieldModalClose} />

      {/* ── VIEW MODAL ── */}
      <Modal
        title="View Asset Details"
        open={showViewModal}
        onCancel={() => { setShowViewModal(false); setViewingAsset(null); }}
        footer={<AntdButton onClick={() => setShowViewModal(false)}>Close</AntdButton>}
        width={500}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8 } }}
      >
        {viewingAsset && (
          <div style={{ padding: "8px 0" }}>
            {[
              { label: "Asset Name",    value: viewingAsset.assetName    },
              { label: "Category",      value: viewingAsset.categoryName },
              { label: "Serial Number", value: viewingAsset.serialNumber },
              { label: "Status",        value: viewingAsset.status       },
              { label: "Description",   value: viewingAsset.description  },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: "flex", padding: "10px 0" }}>
                <span style={{ width: 160, fontWeight: 600, color: "#262626", flexShrink: 0 }}>{label}:</span>
                <span style={{ color: "#595959" }}>{value || "—"}</span>
              </div>
            ))}

            {(viewingAsset.fields || []).length > 0 && (
              <>
                {(viewingAsset.fields || []).map((f) => {
                  const fieldDef = assetFields.find((af) => af.id === f.assetFieldId);
                  return (
                    <div key={f.assetFieldId} style={{ display: "flex", padding: "10px 0" }}>
                      <span style={{ width: 160, fontWeight: 600, color: "#262626", flexShrink: 0 }}>
                        {fieldDef?.label || `Field ${f.assetFieldId}`}:
                      </span>
                      <span style={{ color: "#595959" }}>{f.fieldValue || "—"}</span>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </Modal>
    </>
  );
};

export default Asset;