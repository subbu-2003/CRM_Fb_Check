import React, { useState, useEffect } from "react";
import {
  Modal,
  Input,
  Checkbox,
  Button,
  Select,
  message,
  Tag,
  Row,
  Col,
  Spin,
} from "antd";
import {
  CloseOutlined,
  EyeOutlined,
  EditOutlined,
  CheckOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import DataTypeSelect from "../../utils/Datatype";
import useFieldSearch from "../../utils/Usefieldsearch";
import FieldSearchInput from "../../utils/Fieldsearchinput";

const { TextArea } = Input;

// ── Data type mappings (same as ContactModal) ─────────────────────────────────
const DATATYPE_CODE_TO_INPUT = {
  SINGLE_TEXT:  "text",
  ALPHABETS:    "text",
  ALPHANUMERIC: "text",
  NUMBER:       "number",
  EMAIL:        "email",
  PHONE:        "phone",
  URL:          "url",
  TEXTAREA:     "textarea",
  PAN:          "text",
  PINCODE:      "number",
  DROPDOWN:     "dropdown",
  DATE:         "date",
  PRICE:        "number",
};

const OPTION_TYPES = ["DROPDOWN", 11];

const DATA_TYPE_NAME_TO_CODE = {
  "Single Line Text": "SINGLE_TEXT",
  Alphabets:          "ALPHABETS",
  Alphanumeric:       "ALPHANUMERIC",
  Number:             "NUMBER",
  Email:              "EMAIL",
  "Phone Number":     "PHONE",
  "Link / URL":       "URL",
  Textarea:           "TEXTAREA",
  PAN:                "PAN",
  Pincode:            "PINCODE",
  Dropdown:           "DROPDOWN",
  Date:               "DATE",
  Price:              "PRICE",
};

const DATA_TYPE_ICON_MAP = {
  SINGLE_TEXT:  { icon: "A",   label: "Single Line Text" },
  ALPHABETS:    { icon: "Aa",  label: "Alphabets" },
  ALPHANUMERIC: { icon: "A1",  label: "Alphanumeric" },
  NUMBER:       { icon: "123", label: "Number" },
  EMAIL:        { icon: "@",   label: "Email" },
  PHONE:        { icon: "☎",   label: "Phone Number" },
  URL:          { icon: "🔗",  label: "Link / URL" },
  TEXTAREA:     { icon: "≡",   label: "Large Textarea" },
  PAN:          { icon: "📄",  label: "PAN Number" },
  PINCODE:      { icon: "📍",  label: "Pincode" },
  DROPDOWN:     { icon: "▼",   label: "Dropdown" },
  DATE:         { icon: "📅",  label: "Date Picker" },
  PRICE:        { icon: "₹",   label: "Price Field" },
};

const DATA_TYPE_ID_TO_CODE = {
  1:  "SINGLE_TEXT",
  2:  "ALPHABETS",
  3:  "ALPHANUMERIC",
  4:  "NUMBER",
  5:  "EMAIL",
  6:  "PHONE",
  7:  "URL",
  8:  "TEXTAREA",
  9:  "PAN",
  10: "PINCODE",
  11: "DROPDOWN",
  12: "DATE",
  13: "PRICE",
};

const resolveDtInfo = (dataTypeCode, dataTypeId) => {
  if (dataTypeCode && DATA_TYPE_ICON_MAP[dataTypeCode]) return DATA_TYPE_ICON_MAP[dataTypeCode];
  const codeFromId = DATA_TYPE_ID_TO_CODE[dataTypeId];
  return codeFromId ? (DATA_TYPE_ICON_MAP[codeFromId] || null) : null;
};
// ─────────────────────────────────────────────────────────────────────────────

const AssetModal = ({ open, onClose }) => {
  const [previewOpen, setPreviewOpen]         = useState(false);
  const [assetFields, setAssetFields]         = useState([]);
  const [loading, setLoading]                 = useState(false);

  // Add Field Popup
  const [addFieldPopupOpen, setAddFieldPopupOpen]     = useState(false);
  const [pendingFieldName, setPendingFieldName]       = useState("");
  const [selectedDataType, setSelectedDataType]       = useState(null);
  const [newFieldRequired, setNewFieldRequired]       = useState(false);
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState("");
  const [tempSavedOptions, setTempSavedOptions]       = useState([]);

  // Edit Option State
  const [editingFieldIndex, setEditingFieldIndex]   = useState(null);
  const [editingOptionIndex, setEditingOptionIndex] = useState(null);
  const [editOptionValue, setEditOptionValue]       = useState("");

  // Edit Field Name State
  const [editingFieldNameIndex, setEditingFieldNameIndex] = useState(null);
  const [editFieldNameValue, setEditFieldNameValue]       = useState("");

  // Edit Data Type State
  const [editingDataTypeIndex, setEditingDataTypeIndex] = useState(null);
  const [savingDataTypeIndex, setSavingDataTypeIndex]   = useState(null);
  const [savingFieldNameIndex, setSavingFieldNameIndex] = useState(null);

  const [allDataTypes, setAllDataTypes] = useState([]);

  const INDUSTRY_ID = localStorage.getItem("industryId") || 1;
  const employeeId  = localStorage.getItem("employeeId") || 1;

  const excludeIds   = assetFields.map((f) => f.id);
  const excludeNames = assetFields.map((f) => f.label);
  const {
    searchQuery,
    searchSuggestions,
    showSuggestions,
    setShowSuggestions,
    searchLoading,
    handleSearchChange,
    clearSearch,
  } = useFieldSearch(excludeIds, excludeNames, 300);

  useEffect(() => {
    if (open) {
      loadAssetFields();
      fetchAllDataTypes();
    }
  }, [open]);

  // ── Fetch data types ──────────────────────────────────────────────────────
  const fetchAllDataTypes = async () => {
    try {
      const res = await instance.get("/DataType");
      setAllDataTypes((res.data || []).filter((d) => d.isActive));
    } catch {
      // non-critical
    }
  };

  // ── Load asset fields ─────────────────────────────────────────────────────
  const loadAssetFields = async () => {
    setLoading(true);
    try {
      const res = await instance.get(`/AssetField/GetByIndustryId/${INDUSTRY_ID}`);
      const fields = res.data.map((f) => ({
        id:           f.assetFieldId || f.id,
        key:          f.fieldCode,
        label:        f.fieldName,
        dataTypeId:   f.dataTypeId,
        dataTypeCode: f.dataTypeCode || null,
        type:         "text",
        required:     f.isRequired,
        isActive:     f.isActive,
        isDefault:    f.isDefault || false,
        savedOptions: [],
        mode:         "preview",
      }));
      setAssetFields(fields);
      resolveFieldTypes(fields);
    } catch (err) {
      console.error("Failed to load asset fields", err);
      message.error("Failed to load asset fields");
    } finally {
      setLoading(false);
    }
  };

  const resolveFieldTypes = (fields) => {
    const resolved = fields.map((field) => ({
      ...field,
      type: DATATYPE_CODE_TO_INPUT[field.dataTypeCode] || "text",
    }));
    setAssetFields(resolved);
    resolved.forEach((field) => {
      if (field.dataTypeCode === "DROPDOWN" || field.dataTypeId === 11) {
        loadFieldOptions(field.id);
      }
    });
  };

  const loadFieldOptions = async (assetFieldId) => {
    try {
      const res = await instance.get(`/AssetDropdownOption/by-field`, {
        params: { assetFieldId, industryId: INDUSTRY_ID },
      });
      if (res.data?.length > 0) {
        const options = res.data
          .filter((opt) => opt.isActive)
          .map((opt) => ({
            id:          opt.assetDropdownOptionId,
            optionLabel: opt.optionLabel,
            optionValue: opt.optionValue,
            isActive:    opt.isActive,
          }));
        setAssetFields((prev) =>
          prev.map((field) =>
            field.id === assetFieldId ? { ...field, savedOptions: options } : field
          )
        );
      }
    } catch (err) {
      console.error(`Failed to load options for asset field ${assetFieldId}`, err);
    }
  };

  // ── Search handlers ───────────────────────────────────────────────────────
  const handleAddFromSearch = async (suggestion) => {
    clearSearch();
    setLoading(true);
    try {
      const fieldCode = suggestion.fieldName.trim();
      const fieldPayload = {
        industryId: INDUSTRY_ID,
        fieldName:  suggestion.fieldName.trim(),
        fieldCode,
        isRequired: false,
        isActive:   true,
        dataTypeId: suggestion.dataTypeId,
        createdBy:  employeeId,
      };

      const fieldResponse = await instance.post("/AssetField/create", fieldPayload);
      const newFieldId    = fieldResponse.data.assetFieldId;
      const resolvedCode  =
        DATA_TYPE_ID_TO_CODE[suggestion.dataTypeId] ||
        DATA_TYPE_NAME_TO_CODE[suggestion.dataTypeName] ||
        "SINGLE_TEXT";
      const inputType = DATATYPE_CODE_TO_INPUT[resolvedCode] || "text";

      const newField = {
        id:           newFieldId,
        key:          fieldCode,
        label:        suggestion.fieldName.trim(),
        dataTypeId:   suggestion.dataTypeId,
        dataTypeCode: resolvedCode,
        type:         inputType,
        required:     false,
        isDefault:    false,
        isActive:     true,
        mode:         "preview",
        savedOptions: [],
      };
      setAssetFields((prev) => [...prev, newField]);
      message.success(`"${suggestion.fieldName}" added successfully`);
    } catch (err) {
      console.error(err);
      const serverMsg = err?.response?.data?.message || err?.response?.data || "";
      const isDuplicate =
        typeof serverMsg === "string" &&
        (serverMsg.toLowerCase().includes("duplicate") ||
          serverMsg.toLowerCase().includes("already exists"));
      if (isDuplicate) {
        message.warning(`"${suggestion.fieldName}" already exists in this industry.`);
      } else {
        message.error("Failed to add field. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew   = (name) => { clearSearch(); triggerAddFieldPopup(name); };
  const handleSearchClose = () => setShowSuggestions(false);

  // ── Add-field popup ───────────────────────────────────────────────────────
  const triggerAddFieldPopup = (name) => {
    setPendingFieldName(name);
    setSelectedDataType(null);
    setNewFieldRequired(false);
    setNewFieldPlaceholder("");
    setTempSavedOptions([]);
    setAddFieldPopupOpen(true);
  };

  const resetAddFieldPopup = () => {
    setSelectedDataType(null);
    setPendingFieldName("");
    setNewFieldRequired(false);
    setNewFieldPlaceholder("");
    setTempSavedOptions([]);
    setAddFieldPopupOpen(false);
  };

  const handleAddField = async () => {
    if (!selectedDataType)          { message.warning("Please select a data type"); return; }
    if (!pendingFieldName.trim())   { message.warning("Please enter a field label"); return; }
    const isOptionType = OPTION_TYPES.includes(selectedDataType?.dataTypeCode);
    if (isOptionType && tempSavedOptions.length === 0)                        { message.warning("Please add at least one option"); return; }
    if (isOptionType && tempSavedOptions.some((opt) => !opt.trim()))          { message.error("Please fill in all options or remove empty ones"); return; }

    setLoading(true);
    try {
      const fieldCode    = pendingFieldName.trim();
      const fieldPayload = {
        industryId:  INDUSTRY_ID,
        fieldName:   pendingFieldName.trim(),
        fieldCode,
        placeholder: newFieldPlaceholder.trim() || null,
        isRequired:  newFieldRequired,
        isActive:    true,
        dataTypeId:  selectedDataType.dataTypeId,
        createdBy:   employeeId,
      };

      const fieldResponse = await instance.post("/AssetField/create", fieldPayload);
      const newFieldId    = fieldResponse.data.assetFieldId;

      if (isOptionType) {
        // Asset dropdown options API takes one option per call
        for (const opt of tempSavedOptions) {
          await instance.post("/AssetDropdownOption/create", {
            industryId:   INDUSTRY_ID,
            assetFieldId: newFieldId,
            fieldCode,
            optionValue:  opt.trim().toLowerCase().replace(/\s+/g, "_"),
            optionLabel:  opt.trim(),
            isActive:     1,
            createdBy:    employeeId,
          });
        }
      }

      const inputType = DATATYPE_CODE_TO_INPUT[selectedDataType.dataTypeCode] || "text";
      const newField  = {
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
          ? tempSavedOptions.map((opt, idx) => ({
              id:          `temp-${idx}`,
              optionLabel: opt.trim(),
              optionValue: opt.trim().toLowerCase().replace(/\s+/g, "_"),
              isActive:    true,
            }))
          : [],
      };
      setAssetFields((prev) => [...prev, newField]);
      if (isOptionType) await loadFieldOptions(newFieldId);
      message.success("Field added successfully");
      resetAddFieldPopup();
    } catch (err) {
      const serverMsg = err?.response?.data?.message || err?.response?.data || "";
      const isDuplicate =
        typeof serverMsg === "string" &&
        (serverMsg.toLowerCase().includes("duplicate") ||
          serverMsg.toLowerCase().includes("already exists"));
      if (isDuplicate) {
        message.warning(`"${pendingFieldName.trim()}" already exists in this industry.`);
      } else {
        message.error("Failed to add field");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Field-level CRUD ──────────────────────────────────────────────────────
  const toggleFieldActive = async (index, isActive) => {
    const field = assetFields[index];
    try {
      await instance.put(`/AssetField/${field.id}`, {
        assetFieldId: field.id,
        industryId:   INDUSTRY_ID,
        dataTypeId:   field.dataTypeId,
        fieldName:    field.label,
        fieldCode:    field.key,
        isRequired:   field.required ? 1 : 0,
        isActive:     isActive ? 1 : 0,
        modifiedBy:   employeeId,
      });
      setAssetFields((prev) => prev.map((f, i) => (i === index ? { ...f, isActive } : f)));
      message.success(isActive ? "Field activated" : "Field deactivated");
    } catch {
      message.error("Failed to update field status");
    }
  };

  const toggleFieldRequired = async (index) => {
    const field       = assetFields[index];
    const newRequired = !field.required;
    try {
      await instance.put(`/AssetField/${field.id}`, {
        assetFieldId: field.id,
        industryId:   INDUSTRY_ID,
        dataTypeId:   field.dataTypeId,
        fieldName:    field.label,
        fieldCode:    field.key,
        isRequired:   newRequired ? 1 : 0,
        isActive:     field.isActive ? 1 : 0,
        modifiedBy:   employeeId,
      });
      setAssetFields((prev) => prev.map((f, i) => (i === index ? { ...f, required: newRequired } : f)));
      message.success(newRequired ? "Marked as required" : "Removed required");
    } catch {
      message.error("Failed to update required status");
    }
  };

  const editFieldName = async (index, newName) => {
    if (!newName?.trim()) { message.error("Field name cannot be empty"); return; }
    const field = assetFields[index];
    setSavingFieldNameIndex(index);
    try {
      await instance.put(`/AssetField/${field.id}`, {
        assetFieldId: field.id,
        industryId:   INDUSTRY_ID,
        dataTypeId:   field.dataTypeId,
        fieldName:    newName.trim(),
        fieldCode:    field.key,
        isRequired:   field.required ? 1 : 0,
        isActive:     field.isActive ? 1 : 0,
        modifiedBy:   employeeId,
      });
      setAssetFields((prev) => prev.map((f, i) => (i === index ? { ...f, label: newName.trim() } : f)));
      message.success("Field name updated");
      setEditingFieldNameIndex(null);
      setEditFieldNameValue("");
    } catch {
      message.error("Failed to update field name");
    } finally {
      setSavingFieldNameIndex(null);
    }
  };

  // ── Update Data Type ──────────────────────────────────────────────────────
  const updateFieldDataType = async (index, selectedDataTypeId) => {
    if (!selectedDataTypeId) return;
    const field = assetFields[index];
    const dt    = allDataTypes.find((d) => d.dataTypeId === selectedDataTypeId);
    if (!dt) return;

    setSavingDataTypeIndex(index);
    try {
      await instance.put(`/AssetField/${field.id}`, {
        assetFieldId: field.id,
        industryId:   INDUSTRY_ID,
        dataTypeId:   dt.dataTypeId,
        fieldName:    field.label,
        fieldCode:    field.key,
        isRequired:   field.required ? 1 : 0,
        isActive:     field.isActive ? 1 : 0,
        modifiedBy:   employeeId,
      });
      setAssetFields((prev) =>
        prev.map((f, i) =>
          i === index
            ? {
                ...f,
                dataTypeId:   dt.dataTypeId,
                dataTypeCode: dt.dataTypeCode,
                type:         DATATYPE_CODE_TO_INPUT[dt.dataTypeCode] || "text",
                savedOptions: dt.dataTypeCode !== "DROPDOWN" ? [] : f.savedOptions,
              }
            : f
        )
      );
      message.success("Data type updated successfully");
      setEditingDataTypeIndex(null);
    } catch {
      message.error("Failed to update data type");
    } finally {
      setSavingDataTypeIndex(null);
    }
  };

  // ── Dropdown option CRUD ──────────────────────────────────────────────────
  const addOptionToExisting = async (fieldIndex, value) => {
    if (!value?.trim()) { message.error("Option cannot be empty"); return; }
    const field = assetFields[fieldIndex];
    try {
      await instance.post("/AssetDropdownOption/create", {
        industryId:   INDUSTRY_ID,
        assetFieldId: field.id,
        fieldCode:    field.key,
        optionValue:  value.trim().toLowerCase().replace(/\s+/g, "_"),
        optionLabel:  value.trim(),
        isActive:     1,
        createdBy:    employeeId,
      });
      await loadFieldOptions(field.id);
      message.success("Option added");
    } catch {
      message.error("Failed to add option");
    }
  };

  const editDropdownOption = async (fieldIndex, optionIndex, newValue) => {
    if (!newValue?.trim()) { message.error("Option cannot be empty"); return; }
    const field         = assetFields[fieldIndex];
    const optionToEdit  = field.savedOptions[optionIndex];
    if (!optionToEdit.id) { message.error("Option ID is missing."); return; }
    try {
      await instance.put(`/AssetDropdownOption/${optionToEdit.id}`, {
        assetDropdownOptionId: optionToEdit.id,
        industryId:            INDUSTRY_ID,
        assetFieldId:          field.id,
        fieldCode:             field.key,
        optionValue:           newValue.trim().toLowerCase().replace(/\s+/g, "_"),
        optionLabel:           newValue.trim(),
        isActive:              1,
        modifiedBy:            employeeId,
      });
      setAssetFields((prev) =>
        prev.map((f, i) =>
          i === fieldIndex
            ? {
                ...f,
                savedOptions: f.savedOptions.map((o, idx) =>
                  idx === optionIndex
                    ? { ...o, optionLabel: newValue.trim(), optionValue: newValue.trim().toLowerCase().replace(/\s+/g, "_") }
                    : o
                ),
              }
            : f
        )
      );
      message.success("Option updated");
      setEditingOptionIndex(null);
      setEditOptionValue("");
    } catch (err) {
      message.error(err.response?.data?.message || "Failed to update option");
    }
  };

  const removeSavedOption = async (fieldIndex, optionIndex) => {
    const field         = assetFields[fieldIndex];
    const optionToRemove = field.savedOptions[optionIndex];
    try {
      await instance.put(`/AssetDropdownOption/${optionToRemove.id}`, {
        assetDropdownOptionId: optionToRemove.id,
        industryId:            INDUSTRY_ID,
        assetFieldId:          field.id,
        fieldCode:             field.key,
        optionValue:           optionToRemove.optionValue,
        optionLabel:           optionToRemove.optionLabel,
        isActive:              0,
        modifiedBy:            employeeId,
      });
      setAssetFields((prev) =>
        prev.map((f, i) =>
          i === fieldIndex
            ? { ...f, savedOptions: f.savedOptions.filter((_, idx) => idx !== optionIndex) }
            : f
        )
      );
      message.success("Option removed");
    } catch {
      message.error("Failed to remove option");
    }
  };

  const toggleDropdownMode = (fieldIndex) => {
    setAssetFields((prev) =>
      prev.map((f, i) =>
        i === fieldIndex ? { ...f, mode: f.mode === "edit" ? "preview" : "edit" } : f
      )
    );
  };

  const filteredFields = searchQuery.trim()
    ? assetFields.filter((f) => f.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : assetFields;

  // ── Inline selector options ───────────────────────────────────────────────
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

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* MAIN MODAL */}
      <Modal
        title="Asset Fields Settings"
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

        {/* Fields Grid */}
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
                      padding:    12,
                      border:     "2px solid #e8e8e8",
                      borderRadius: 8,
                      background: field.isActive ? "#fff" : "#fafafa",
                      transition: "all 0.2s ease",
                      position:   "relative",
                      minHeight:  60,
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
                    {/* Top row: checkbox + label + * + dropdown pencil */}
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
                              style={{ marginRight: 4, width: "auto", flex: 1 }}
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
                              style={{
                                cursor:        savingFieldNameIndex === actualIndex ? "not-allowed" : "pointer",
                                color:         savingFieldNameIndex === actualIndex ? "#d9d9d9" : "#999",
                                pointerEvents: savingFieldNameIndex === actualIndex ? "none" : "auto",
                              }}
                              onClick={() => {
                                if (savingFieldNameIndex !== actualIndex) {
                                  setEditingFieldNameIndex(null);
                                  setEditFieldNameValue("");
                                }
                              }}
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
                                style={{
                                  fontWeight: 500,
                                  fontSize:   14,
                                  cursor:     !field.isDefault ? "pointer" : "default",
                                  display:    "inline-flex",
                                  alignItems: "center",
                                  gap:        4,
                                }}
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
                                {!field.isDefault && (
                                  <EditOutlined style={{ fontSize: 10, color: "#ccc", flexShrink: 0 }} />
                                )}
                              </span>
                            </Checkbox>

                            {!field.isDefault && (
                              <span
                                title={field.required ? "Required — click to remove" : "Click to mark as required"}
                                onClick={() => toggleFieldRequired(actualIndex)}
                                style={{
                                  marginLeft: 2,
                                  fontSize:   16,
                                  fontWeight: 900,
                                  lineHeight: 1,
                                  cursor:     "pointer",
                                  color:      field.required ? "#ff4d4f" : "#d9d9d9",
                                  userSelect: "none",
                                  transition: "color 0.15s",
                                  flexShrink: 0,
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = field.required ? "#cf1322" : "#aaa"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = field.required ? "#ff4d4f" : "#d9d9d9"; }}
                              >
                                *
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      {isDropdown && !field.isDefault && editingFieldNameIndex !== actualIndex && (
                        <EditOutlined
                          style={{
                            fontSize:   13,
                            color:      field.mode === "edit" ? "#1890ff" : "#aaa",
                            cursor:     "pointer",
                            marginLeft: 4,
                            flexShrink: 0,
                          }}
                          title={field.mode === "edit" ? "Close editor" : "Edit options"}
                          onClick={() => toggleDropdownMode(actualIndex)}
                        />
                      )}
                    </div>

                    {/* Data Type Badge / Inline Selector */}
                    {!field.isDefault && editingFieldNameIndex !== actualIndex && (
                      <div style={{ marginTop: 6 }}>
                        {editingDataTypeIndex === actualIndex ? (
                          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                            <Select
                              size="small"
                              style={{ flex: 1 }}
                              value={field.dataTypeId}
                              options={inlineDataTypeOptions}
                              onChange={(selectedId) => updateFieldDataType(actualIndex, selectedId)}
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
                            style={{
                              fontSize:    11,
                              color:       "#1890ff",
                              cursor:      "pointer",
                              display:     "inline-flex",
                              alignItems:  "center",
                              gap:         3,
                              padding:     "1px 6px",
                              background:  "#e6f7ff",
                              borderRadius: 4,
                              border:      "1px solid #91d5ff",
                              userSelect:  "none",
                            }}
                            title="Click to change data type"
                            onClick={() => {
                              setEditingDataTypeIndex(actualIndex);
                              setEditingFieldNameIndex(null);
                              setEditFieldNameValue("");
                            }}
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

                    {/* Dropdown Options editor */}
                    {isDropdown && field.mode === "edit" && (
                      <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid #e8e8e8" }}>
                        <div style={{ background: "#fff", border: "1px solid #d9d9d9", borderRadius: 4, padding: 6 }}>
                          {(field.savedOptions || []).map((opt, i) => (
                            <div key={opt.id} style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center" }}>
                              {editingOptionIndex === i && editingFieldIndex === actualIndex ? (
                                <>
                                  <Input
                                    value={editOptionValue}
                                    size="small"
                                    onChange={(e) => setEditOptionValue(e.target.value)}
                                  />
                                  <CheckOutlined
                                    style={{ cursor: "pointer", color: "#52c41a" }}
                                    onClick={async () => {
                                      if (opt.isNew) { await addOptionToExisting(actualIndex, editOptionValue); }
                                      else           { await editDropdownOption(actualIndex, i, editOptionValue); }
                                      setEditingOptionIndex(null);
                                      setEditOptionValue("");
                                    }}
                                  />
                                  <CloseOutlined
                                    style={{ cursor: "pointer", color: "#999" }}
                                    onClick={() => { setEditingOptionIndex(null); setEditOptionValue(""); }}
                                  />
                                </>
                              ) : (
                                <>
                                  <Input value={opt.optionLabel} size="small" disabled />
                                  <EditOutlined
                                    style={{ cursor: "pointer", color: "#1890ff" }}
                                    onClick={() => {
                                      setEditingFieldIndex(actualIndex);
                                      setEditingOptionIndex(i);
                                      setEditOptionValue(opt.optionLabel);
                                    }}
                                  />
                                  <CloseOutlined
                                    style={{ cursor: "pointer", color: "#ff4d4f" }}
                                    onClick={() => removeSavedOption(actualIndex, i)}
                                  />
                                </>
                              )}
                            </div>
                          ))}
                          <Button
                            type="dashed"
                            size="small"
                            block
                            icon={<PlusCircleOutlined />}
                            className="custom-btn"
                            onClick={() => {
                              const newTempOption = {
                                id:          `temp-${Date.now()}`,
                                optionLabel: "",
                                optionValue: "",
                                isActive:    true,
                                isNew:       true,
                              };
                              setAssetFields((prev) =>
                                prev.map((f, i) =>
                                  i === actualIndex
                                    ? { ...f, savedOptions: [...(f.savedOptions || []), newTempOption] }
                                    : f
                                )
                              );
                              setEditingFieldIndex(actualIndex);
                              setEditingOptionIndex((field.savedOptions || []).length);
                              setEditOptionValue("");
                            }}
                            style={{ marginTop: 2 }}
                          >
                            Add
                          </Button>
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

        {/* Footer */}
        <div style={{ padding: "16px 24px", borderTop: "1px solid #f0f0f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <Button icon={<EyeOutlined />} onClick={() => setPreviewOpen(true)} className="custom-btn" type="primary">
            Preview Form
          </Button>
          <Button type="primary" onClick={onClose} className="custom-btn">Close</Button>
        </div>
      </Modal>

      {/* ADD FIELD POPUP */}
      <Modal
        title={`Configure Field: "${pendingFieldName}"`}
        open={addFieldPopupOpen}
        onCancel={resetAddFieldPopup}
        footer={null}
        width={600}
      >
        <div style={{ padding: "20px 0" }}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: "block", marginBottom: 8, fontWeight: 500, fontSize: 14 }}>
              Select Input Type
            </label>
            <DataTypeSelect
              value={selectedDataType}
              onChange={(dt) => {
                setSelectedDataType(dt);
                if (dt?.dataTypeCode === "DROPDOWN") setTempSavedOptions([]);
              }}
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
                Mark as required{" "}
                <span style={{ color: "#ff4d4f", fontWeight: 900, fontSize: 15 }}>*</span>
              </Checkbox>

              {OPTION_TYPES.includes(selectedDataType?.dataTypeCode) && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <label style={{ fontWeight: 500, fontSize: 13 }}>Dropdown Options</label>
                    <Button
                      type="primary"
                      size="small"
                      icon={<PlusCircleOutlined />}
                      className="custom-btn"
                      onClick={() => {
                        if (tempSavedOptions.length > 0 && !tempSavedOptions[tempSavedOptions.length - 1].trim()) {
                          message.error("Please fill the current option first");
                          return;
                        }
                        setTempSavedOptions([...tempSavedOptions, ""]);
                      }}
                    >
                      Option
                    </Button>
                  </div>
                  <div style={{ border: "1px solid #d9d9d9", borderRadius: 6, padding: 12, background: "#fff", maxHeight: 200, overflowY: "auto" }}>
                    {tempSavedOptions.map((opt, i) => (
                      <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
                        <Input
                          value={opt}
                          onChange={(e) => {
                            const updated = [...tempSavedOptions];
                            updated[i] = e.target.value;
                            setTempSavedOptions(updated);
                          }}
                          placeholder={`Option ${i + 1}`}
                        />
                        <CloseOutlined
                          style={{ cursor: "pointer", color: "#ff4d4f" }}
                          onClick={() => {
                            const updated = [...tempSavedOptions];
                            updated.splice(i, 1);
                            setTempSavedOptions(updated);
                          }}
                        />
                      </div>
                    ))}
                    {tempSavedOptions.length === 0 && (
                      <div style={{ textAlign: "center", padding: 20, color: "#999" }}>
                        Click "Add Option" to create dropdown options
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button onClick={resetAddFieldPopup} type="primary" className="custom-btn">Cancel</Button>
            <Button
              type="primary"
              onClick={handleAddField}
              disabled={!selectedDataType || !pendingFieldName.trim()}
              loading={loading}
              className="custom-btn"
            >
              Add Field
            </Button>
          </div>
        </div>
      </Modal>

      {/* PREVIEW MODAL */}
      <Modal
        title="Asset Form Preview"
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={
          <Button type="primary" onClick={() => setPreviewOpen(false)} className="custom-btn">
            Close Preview
          </Button>
        }
        width={800}
      >
        <div style={{ padding: "20px 0" }}>
          <Row gutter={16}>
            {assetFields.filter((field) => field.isActive).map((field) => (
              <Col key={field.key} span={field.type === "textarea" ? 24 : 6}>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: "block", marginBottom: 8, fontWeight: 500, fontSize: 14, color: "#262626" }}>
                    {field.label}
                    {field.required && (
                      <span style={{ color: "#ff4d4f", fontWeight: 900, fontSize: 15, marginLeft: 2 }}>*</span>
                    )}
                  </label>
                  {field.type === "textarea" ? (
                    <TextArea placeholder={field.label} rows={3} />
                  ) : field.type === "number" ? (
                    <Input
                      type="number"
                      placeholder={field.dataTypeCode === "PRICE" ? "₹ Enter amount" : field.label}
                      addonBefore={field.dataTypeCode === "PRICE" ? "₹" : null}
                    />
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
                        <Select.Option key={opt.id} value={opt.optionValue}>
                          {opt.optionLabel}
                        </Select.Option>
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

export default AssetModal;