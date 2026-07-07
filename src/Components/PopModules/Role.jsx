import React, { useState, useEffect } from "react";
import {
  Modal,
  Input,
  Checkbox,
  Button,
  Select,
  message,
  Switch,
} from "antd";
import {
  CloseOutlined,
  DeleteOutlined,
  EyeOutlined,
  EditOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import DataTypeSelect from "../../utils/Datatype";
import useFieldSearch from "../../utils/Usefieldsearch";
import FieldSearchInput from "../../utils/Fieldsearchinput";

const { TextArea } = Input;


/*
  API DataType Response Mapping:
  1  = SINGLE_TEXT   → text input
  2  = ALPHABETS     → text input (alpha only)
  3  = ALPHANUMERIC  → text input
  4  = NUMBER        → number input
  5  = EMAIL         → email input
  6  = PHONE         → phone input
  7  = URL           → url input
  8  = TEXTAREA      → textarea
  9  = PAN           → text input (masked)
  10 = PINCODE       → number input
  11 = DROPDOWN      → dropdown select
  12 = DATE          → date picker
  13 = PRICE         → number input (currency)
*/

// Maps API dataTypeCode → input type used in UI rendering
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

// Which dataTypeCodes need dropdown options from API
const OPTION_TYPES = ["DROPDOWN", 11];

const RoleModal = ({ open, onClose }) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [roleFields, setRoleFields] = useState([]);
  const [loading, setLoading] = useState(false);

  // NEW FIELD CREATION STATE
  const [selectedDataType, setSelectedDataType] = useState(null);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [showFieldConfig, setShowFieldConfig] = useState(false);
  const [tempSavedOptions, setTempSavedOptions] = useState([]);

  // EDIT FIELD STATE
  const [editingFieldIndex, setEditingFieldIndex] = useState(null);
  const [editLabel, setEditLabel] = useState("");
  const [editRequired, setEditRequired] = useState(false);

   const INDUSTRY_ID = localStorage.getItem("industryId") || 1;
    const employeeId=localStorage.getItem("employeeId");



  // FIELD SEARCH INTEGRATION
  // Get existing field IDs and names to exclude from search results
  const excludeIds = roleFields.map((f) => f.id);
  const excludeNames = roleFields.map((f) => f.label);

  const {
    searchQuery,
    searchSuggestions,
    showSuggestions,
    setShowSuggestions,
    searchLoading,
    handleSearchChange,
    clearSearch,
  } = useFieldSearch(excludeIds, excludeNames);

  /* ===================== FETCH FIELDS ON OPEN ===================== */
  useEffect(() => {
    if (open) {
      loadRoleFields();
      clearSearch(); // Clear search when modal opens
    }
  }, [open]);

  /* ===================== FETCH ROLE FIELDS ===================== */
  const loadRoleFields = async () => {
    setLoading(true);
    try {
      const res = await instance.get(`/RoleField/by-industry`, {
        params: { industryId: INDUSTRY_ID },
      });

      const fields = res.data.map((f) => ({
        id: f.roleFieldId || f.id,
        key: f.fieldCode,
        label: f.fieldName,
        dataTypeId: f.dataTypeId,
        dataTypeCode: f.dataTypeCode || null,
        type: "text",
        required: f.isRequired,
        isActive: f.isActive,
        isDefault: f.isDefault,
        savedOptions: [],
        mode: "preview",
      }));

      setRoleFields(fields);
      resolveFieldTypes(fields);
    } catch (err) {
      console.error("Failed to load role fields", err);
      message.error("Failed to load role fields");
    } finally {
      setLoading(false);
    }
  };

  // Resolve field input types
  const resolveFieldTypes = (fields) => {
    const resolved = fields.map((field) => {
      const inputType = DATATYPE_CODE_TO_INPUT[field.dataTypeCode] || "text";
      return { ...field, type: inputType };
    });

    setRoleFields(resolved);

    // Load options for dropdown fields
    resolved.forEach((field) => {
      const isDropdown =
        field.dataTypeCode === "DROPDOWN" || field.dataTypeId === 11;
      if (isDropdown) {
        loadFieldOptions(field.id);
      }
    });
  };

  // GET /api/RoleDropDownOption/by-industry-rolefield
  const loadFieldOptions = async (roleFieldId) => {
    try {
      const res = await instance.get(`/RoleDropDownOption/by-industry-rolefield`, {
        params: {
          roleFieldId: roleFieldId,
          industryId: INDUSTRY_ID,
        },
      });

      if (res.data && res.data.length > 0) {
        const options = res.data
          .filter((opt) => opt.isActive)
          .map((opt) => ({
            id: opt.roleDropDownOptionId || opt.id,
            optionLabel: opt.optionLabel,
            optionValue: opt.optionValue,
            isActive: opt.isActive,
          }));

        setRoleFields((prev) =>
          prev.map((field) =>
            field.id === roleFieldId ? { ...field, savedOptions: options } : field
          )
        );
      }
    } catch (err) {
      console.error(`Failed to load options for field ${roleFieldId}`, err);
    }
  };

  /* ===================== TOGGLE FIELD ACTIVE/INACTIVE ===================== */
  const toggleFieldActive = async (index, isActive) => {
    const field = roleFields[index];

    try {
      await instance.put(`/RoleField`, {
        roleFieldId: field.id,
        fieldName: field.label,
        fieldCode: field.key,
        isRequired: field.required,
        isActive: isActive,
        dataTypeId: field.dataTypeId,
        industryId: INDUSTRY_ID,
        modifiedBy: employeeId,
      });

      setRoleFields((prev) =>
        prev.map((f, i) => (i === index ? { ...f, isActive } : f))
      );

      message.success(isActive ? "Field activated" : "Field deactivated");
    } catch (err) {
      console.error("Failed to update field status", err);
      message.error("Failed to update field status");
    }
  };

  /* ===================== UPDATE FIELD ===================== */
  const updateRoleField = async (index) => {
    const field = roleFields[index];

    try {
      await instance.put(`/RoleField`, {
        roleFieldId: field.id,
        fieldName: editLabel.trim(),
        fieldCode: field.key,
        isRequired: editRequired,
        isActive: field.isActive,
        dataTypeId: field.dataTypeId,
        industryId: INDUSTRY_ID,
        modifiedBy: employeeId,
      });

      setRoleFields((prev) =>
        prev.map((f, i) =>
          i === index ? { ...f, label: editLabel, required: editRequired } : f
        )
      );

      message.success("Field updated");
      setEditingFieldIndex(null);
    } catch (err) {
      console.error("Failed to update field", err);
      message.error("Failed to update field");
    }
  };

  /* ===================== RESET STATE ===================== */
  const resetNewFieldState = () => {
    setSelectedDataType(null);
    setNewFieldLabel("");
    setNewFieldRequired(false);
    setTempSavedOptions([]);
    setShowFieldConfig(false);
    clearSearch();
  };

  /* ===================== DELETE FIELD ===================== */
  const deleteField = async (index) => {
    const field = roleFields[index];

    if (field.isDefault) {
      message.warning("Cannot delete default fields");
      return;
    }

    try {
      await instance.delete(`/RoleField/${field.id}`, {
        params: { modifiedBy: employeeId },
      });

      setRoleFields((prev) => prev.filter((_, i) => i !== index));
      message.success("Field deleted successfully");
    } catch (err) {
      console.error("Failed to delete field", err);
      message.error("Failed to delete field");
    }
  };

  /* ===================== HANDLE EXISTING FIELD SELECTION ===================== */
  const handleSelectExistingField = async (suggestion) => {
    setLoading(true);
    try {
      // STEP 1: POST /RoleField to add existing field to this industry
      const fieldPayload = {
        industryId: INDUSTRY_ID,
        fieldName: suggestion.fieldName,
        fieldCode: suggestion.fieldCode,
        isRequired: false, // Default to not required
        dataTypeId: suggestion.dataTypeId,
        createdBy: employeeId,
      };

      const fieldResponse = await instance.post("/RoleField", fieldPayload);
      const newFieldId = fieldResponse.data.roleFieldId;

      // STEP 2: If it's a dropdown field, fetch and copy options
      const isDropdown =
        suggestion.dataTypeCode === "DROPDOWN" || suggestion.dataTypeId === 11;

      if (isDropdown && suggestion.fieldId) {
        try {
          // Fetch options from the original field
          const optionsRes = await instance.get(
            `/RoleDropDownOption/by-industry-rolefield`,
            {
              params: {
                roleFieldId: suggestion.fieldId,
                industryId: suggestion.industryId || INDUSTRY_ID,
              },
            }
          );

          if (optionsRes.data && optionsRes.data.length > 0) {
            // Copy options to the new field
            const optionsPayload = {
              roleFieldId: newFieldId,
              fieldCode: suggestion.fieldCode,
              industryId: INDUSTRY_ID,
              options: optionsRes.data.map((opt) => ({
                optionValue: opt.optionValue,
                optionLabel: opt.optionLabel,
                isActive: true,
              })),
              createdBy: employeeId,
            };

            await instance.post("/RoleDropDownOption", optionsPayload);
          }
        } catch (optErr) {
          console.error("Failed to copy dropdown options", optErr);
        }
      }

      // STEP 3: Update local state
      const inputType =
        DATATYPE_CODE_TO_INPUT[suggestion.dataTypeCode] || "text";

      const newField = {
        id: newFieldId,
        key: suggestion.fieldCode,
        label: suggestion.fieldName,
        dataTypeId: suggestion.dataTypeId,
        dataTypeCode: suggestion.dataTypeCode,
        type: inputType,
        required: false,
        isDefault: false,
        isActive: true,
        mode: "preview",
        savedOptions: [],
      };

      setRoleFields((prev) => [...prev, newField]);

      // Load options for the new field if it's a dropdown
      if (isDropdown) {
        await loadFieldOptions(newFieldId);
      }

      message.success(`Field "${suggestion.fieldName}" added successfully`);
      clearSearch();
    } catch (err) {
      console.error("Failed to add existing field", err);
      message.error("Failed to add field");
    } finally {
      setLoading(false);
    }
  };

  /* ===================== HANDLE CREATE NEW FIELD ===================== */
  const handleCreateNewField = (fieldName) => {
    // Pre-fill the field label and show the config panel
    setNewFieldLabel(fieldName);
    setShowFieldConfig(true);
    clearSearch();
  };

  /* ===================== ADD NEW FIELD ===================== */
  const selectDataType = (dt) => {
    setSelectedDataType(dt);
    // Don't clear newFieldLabel here - it might be pre-filled from search
    setNewFieldRequired(false);

    if (dt?.dataTypeCode === "DROPDOWN") {
      setTempSavedOptions([]);
    }

    setShowFieldConfig(true);
  };

  const finalizeAddField = async () => {
    if (!newFieldLabel.trim()) {
      message.warning("Please enter a field label");
      return;
    }

    if (!selectedDataType) {
      message.warning("Please select a data type");
      return;
    }

    const isOptionType = OPTION_TYPES.includes(selectedDataType?.dataTypeCode);

    if (isOptionType && tempSavedOptions.length === 0) {
      message.warning("Please add at least one option");
      return;
    }

    setLoading(true);
    try {
      const fieldCode = newFieldLabel.trim();

      // STEP 1: POST /RoleField
      const fieldPayload = {
        industryId: INDUSTRY_ID,
        fieldName: newFieldLabel.trim(),
        fieldCode: fieldCode,
        isRequired: newFieldRequired,
        dataTypeId: selectedDataType.dataTypeId,
        createdBy: employeeId,
      };

      const fieldResponse = await instance.post("/RoleField", fieldPayload);
      const newFieldId = fieldResponse.data.roleFieldId;

      // STEP 2: If DROPDOWN → POST /RoleDropDownOption
      if (isOptionType) {
        const optionsPayload = {
          roleFieldId: newFieldId,
          fieldCode: fieldCode,
          industryId: INDUSTRY_ID,
          options: tempSavedOptions.map((opt) => ({
            optionValue: opt.toLowerCase().replace(/\s+/g, "_"),
            optionLabel: opt,
            isActive: true,
          })),
          createdBy: employeeId,
        };

        await instance.post("/RoleDropDownOption", optionsPayload);
      }

      // STEP 3: Update local state
      const inputType =
        DATATYPE_CODE_TO_INPUT[selectedDataType.dataTypeCode] || "text";

      const newField = {
        id: newFieldId,
        key: fieldCode,
        label: newFieldLabel.trim(),
        dataTypeId: selectedDataType.dataTypeId,
        dataTypeCode: selectedDataType.dataTypeCode,
        type: inputType,
        required: newFieldRequired,
        isDefault: false,
        isActive: true,
        mode: "preview",
        savedOptions: isOptionType
          ? tempSavedOptions.map((opt, idx) => ({
              id: `temp-${idx}`,
              optionLabel: opt,
              optionValue: opt.toLowerCase().replace(/\s+/g, "_"),
              isActive: true,
            }))
          : [],
      };

      setRoleFields((prev) => [...prev, newField]);
      message.success("Field added successfully");
      resetNewFieldState();
    } catch (err) {
      console.error("Failed to add field", err);
      message.error("Failed to add field");
    } finally {
      setLoading(false);
    }
  };

  const cancelAddField = () => {
    resetNewFieldState();
  };

  /* ===================== OPTION MANAGEMENT ===================== */
  const toggleDropdownMode = (fieldIndex) => {
    const updated = [...roleFields];
    updated[fieldIndex].mode =
      updated[fieldIndex].mode === "edit" ? "preview" : "edit";
    setRoleFields(updated);
  };

  const addOptionToExisting = async (fieldIndex, value) => {
    if (!value.trim()) return;
    const field = roleFields[fieldIndex];

    try {
      const res = await instance.get(`/RoleDropDownOption/by-industry-rolefield`, {
        params: {
          roleFieldId: field.id,
          industryId: INDUSTRY_ID,
        },
      });
      const existingOptions = res.data || [];

      const optionsPayload = {
        roleFieldId: field.id,
        fieldCode: field.key,
        industryId: INDUSTRY_ID,
        options: [
          ...existingOptions.map((opt) => ({
            optionValue: opt.optionValue,
            optionLabel: opt.optionLabel,
            isActive: opt.isActive,
          })),
          {
            optionValue: value.trim().toLowerCase().replace(/\s+/g, "_"),
            optionLabel: value.trim(),
            isActive: true,
          },
        ],
        createdBy: employeeId,
      };

      await instance.post("/RoleDropDownOption", optionsPayload);

      // Reload options to get the new option ID
      await loadFieldOptions(field.id);
      message.success("Option added");
    } catch (err) {
      console.error("Failed to add option", err);
      message.error("Failed to add option");
    }
  };

  const editDropdownOption = async (fieldIndex, optionIndex, newValue) => {
    const field = roleFields[fieldIndex];
    const option = field.savedOptions[optionIndex];

    try {
      await instance.put("/RoleDropDownOption", {
        roleDropDownOptionId: option.id,
        roleFieldId: field.id,
        optionValue: newValue.toLowerCase().replace(/\s+/g, "_"),
        optionLabel: newValue,
        isActive: option.isActive,
        industryId: INDUSTRY_ID,
        modifiedBy: employeeId,
      });

      setRoleFields((prev) =>
        prev.map((f, i) =>
          i === fieldIndex
            ? {
                ...f,
                savedOptions: f.savedOptions.map((o, idx) =>
                  idx === optionIndex
                    ? {
                        ...o,
                        optionLabel: newValue,
                        optionValue: newValue.toLowerCase().replace(/\s+/g, "_"),
                      }
                    : o
                ),
              }
            : f
        )
      );

      message.success("Option updated");
    } catch (err) {
      console.error(err);
      message.error("Failed to update option");
    }
  };

  const removeSavedOption = async (fieldIndex, optionIndex) => {
    const field = roleFields[fieldIndex];
    const optionToRemove = field.savedOptions[optionIndex];

    try {
      await instance.delete(`/RoleDropDownOption/${optionToRemove.id}`, {
        params: { modifiedBy: employeeId },
      });

      const updated = [...roleFields];
      const newOptions = [...updated[fieldIndex].savedOptions];
      newOptions.splice(optionIndex, 1);
      updated[fieldIndex] = { ...updated[fieldIndex], savedOptions: newOptions };
      setRoleFields(updated);
      message.success("Option removed");
    } catch (err) {
      console.error("Failed to remove option", err);
      message.error("Failed to remove option");
    }
  };

  const removeTempSavedOption = (index) => {
    const updated = [...tempSavedOptions];
    updated.splice(index, 1);
    setTempSavedOptions(updated);
  };

  /* ===================== RENDER ===================== */
  return (
    <>
      {/* MAIN SETTINGS MODAL */}
      <Modal
        title="Role Fields Settings"
        open={open}
        onCancel={onClose}
        footer={null}
        width={500}
        styles={{
          body: { padding: "24px", maxHeight: "70vh", overflowY: "auto" },
        }}
      >
        {/* FIELD SEARCH INPUT */}
        <div style={{ marginBottom: 20 }}>
          <FieldSearchInput
            searchQuery={searchQuery}
            searchSuggestions={searchSuggestions}
            showSuggestions={showSuggestions}
            searchLoading={searchLoading}
            onSearchChange={handleSearchChange}
            onSelectSuggestion={handleSelectExistingField}
            onCreateNew={handleCreateNewField}
            onClose={() => setShowSuggestions(false)}
            placeholder="Search or create fields (e.g., DOB, Age, Gender)"
          />
        </div>

        {/* EXISTING FIELDS */}
        {roleFields.map((field, index) => (
          <div
            key={field.key + "_" + field.id}
            style={{
              marginBottom: 12,
              paddingBottom: 12,
              borderBottom: "1px solid #e8e8e8",
            }}
          >
            {/* Field Label Row */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontWeight: 400, fontSize: 14, color: "#262626" }}>
                {field.label}
              </span>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  size="small"
                  onClick={() => {
                    setEditingFieldIndex(index);
                    setEditLabel(field.label);
                    setEditRequired(field.required);
                  }}
                >
                  Edit
                </Button>
                {!field.isDefault && (
                  <Switch
                    size="small"
                    checked={field.isActive}
                    onChange={(checked) => toggleFieldActive(index, checked)}
                  />
                )}
              </div>
            </div>

            {/* EDIT MODE */}
            {editingFieldIndex === index && (
              <div style={{ marginTop: 12, paddingTop: 12 }}>
                <Input
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  placeholder="Field Name"
                  style={{ marginBottom: 8 }}
                />
                <Checkbox
                  checked={editRequired}
                  onChange={(e) => setEditRequired(e.target.checked)}
                >
                  Required
                </Checkbox>
                <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                  <Button
                    type="primary"
                    size="small"
                    onClick={() => updateRoleField(index)}
                    className="custom-btn"
                  >
                    Save
                  </Button>
                  <Button size="small" onClick={() => setEditingFieldIndex(null)} className="custom-btn">
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {/* OPTIONS — only for DROPDOWN fields */}
            {(field.dataTypeCode === "DROPDOWN" || field.dataTypeId === 11) && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: "1px solid #d9d9d9",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <span style={{ fontWeight: 500, fontSize: 12, color: "#666" }}>
                    Options
                  </span>
                  {!field.isDefault && (
                    <Button
                      type="primary"
                      size="small"
                      onClick={() => toggleDropdownMode(index)}
                    >
                      {field.mode === "edit" ? "Preview" : "Edit"}
                    </Button>
                  )}
                </div>

                {/* PREVIEW */}
                {(field.mode === "preview" || field.isDefault) && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                      padding: 8,
                      border: "1px dashed #d9d9d9",
                      borderRadius: 6,
                      background: "#fff",
                    }}
                  >
                    {(field.savedOptions || []).length === 0 ? (
                      <span style={{ fontSize: 12, color: "#999" }}>
                        No options added
                      </span>
                    ) : (
                      field.savedOptions.map((opt, i) => (
                        <div
                          key={opt?.id || i}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 4,
                            background: "#fff",
                            border: "1px solid #e5e5e5",
                            fontSize: 13,
                          }}
                        >
                          {opt?.optionLabel || opt}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* EDIT */}
                {!field.isDefault && field.mode === "edit" && (
                  <OptionEditor
                    savedOptions={field.savedOptions || []}
                    onAdd={(value) => addOptionToExisting(index, value)}
                    onRemove={(i) => removeSavedOption(index, i)}
                    onEdit={(optIndex, val) =>
                      editDropdownOption(index, optIndex, val)
                    }
                  />
                )}
              </div>
            )}
          </div>
        ))}

        {/* ===== ADD NEW FIELD (Manual) ===== */}
        <div
          style={{
            marginTop: 20,
            paddingTop: 20,
            borderTop: "1px solid #e8e8e8",
          }}
        >
          {!showFieldConfig && (
            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  marginBottom: 8,
                  color: "#262626",
                }}
              >
                Or Select Input Type Manually
              </div>
              <DataTypeSelect
                value={selectedDataType}
                onChange={selectDataType}
              />
            </div>
          )}

          {/* INLINE FIELD CONFIG */}
          {showFieldConfig && (
            <div
              style={{
                marginTop: 16,
                padding: 16,
                background: "#fafafa",
                borderRadius: 8,
                border: "1px solid #e8e8e8",
              }}
            >
              <div style={{ marginBottom: 16 }}>
                <Input
                  placeholder="Enter field label"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  size="large"
                  style={{ marginBottom: 12 }}
                />

                {!selectedDataType && (
                  <div style={{ marginBottom: 12 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        marginBottom: 8,
                        color: "#595959",
                      }}
                    >
                      Select Data Type
                    </div>
                    <DataTypeSelect
                      value={selectedDataType}
                      onChange={setSelectedDataType}
                    />
                  </div>
                )}

                <Checkbox
                  checked={newFieldRequired}
                  onChange={(e) => setNewFieldRequired(e.target.checked)}
                >
                  Required
                </Checkbox>
              </div>

              {/* OPTIONS — only for DROPDOWN */}
              {selectedDataType &&
                OPTION_TYPES.includes(selectedDataType?.dataTypeCode) && (
                  <div style={{ marginBottom: 16 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        marginBottom: 12,
                        color: "#595959",
                      }}
                    >
                      Options
                    </div>
                    <OptionEditor
                      savedOptions={tempSavedOptions}
                      onRemove={removeTempSavedOption}
                      onAdd={(value) => {
                        if (value.trim()) {
                          setTempSavedOptions([...tempSavedOptions, value.trim()]);
                        }
                      }}
                    />
                  </div>
                )}

              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  type="primary"
                  onClick={finalizeAddField}
                  style={{ flex: 1, height: 40 }}
                  disabled={!newFieldLabel.trim() || !selectedDataType}
                  loading={loading}
                  className="custom-btn"
                >
                  Add Field
                </Button>
                <Button onClick={cancelAddField} style={{ height: 40 }} className="custom-btn">
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div
          style={{
            marginTop: 20,
            display: "flex",
            gap: 8,
            justifyContent: "flex-end",
          }}
        >
          <Button icon={<EyeOutlined />} onClick={() => setPreviewOpen(true)} className="custom-btn" type="primary">
            Preview Form
          </Button>
          <Button onClick={onClose} className="custom-btn">Close</Button>
        </div>
      </Modal>

      {/* ===== PREVIEW MODAL ===== */}
      <Modal
        title="Role Form Preview"
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={
          <Button type="primary" onClick={() => setPreviewOpen(false)} className="custom-btn">
            Close Preview
          </Button>
        }
        width={600}
      >
        <div style={{ padding: "20px 0" }}>
          {roleFields
            .filter((field) => field.isActive)
            .map((field) => (
              <div key={field.key} style={{ marginBottom: 20 }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: 8,
                    fontWeight: 400,
                    fontSize: 14,
                    color: "#666",
                  }}
                >
                  {field.label}
                  {field.required && <span style={{ color: "red" }}> *</span>}
                </label>

                {field.type === "text" && <Input placeholder={field.label} />}
                {field.type === "textarea" && (
                  <TextArea placeholder={field.label} rows={3} />
                )}
                {field.type === "number" && (
                  <Input
                    type="number"
                    placeholder={
                      field.dataTypeCode === "PRICE"
                        ? "₹ Enter amount"
                        : field.label
                    }
                    addonBefore={field.dataTypeCode === "PRICE" ? "₹" : null}
                  />
                )}
                {field.type === "email" && (
                  <Input type="email" placeholder={field.label} />
                )}
                {field.type === "phone" && (
                  <Input type="tel" placeholder={field.label} />
                )}
                {field.type === "url" && (
                  <Input type="url" placeholder={field.label} />
                )}
                {field.type === "date" && (
                  <Input type="date" style={{ width: "100%" }} />
                )}

                {(field.type === "dropdown" || field.dataTypeId === 11) && (
                  <Select
                    placeholder={`Select ${field.label}`}
                    style={{ width: "100%" }}
                  >
                    {(field.savedOptions || []).map((opt, i) => (
                      <Select.Option
                        key={opt?.id || i}
                        value={opt?.optionValue || opt}
                      >
                        {opt?.optionLabel || opt}
                      </Select.Option>
                    ))}
                  </Select>
                )}
              </div>
            ))}
        </div>
      </Modal>
    </>
  );
};

/* ===================== OPTION EDITOR ===================== */
const OptionEditor = ({ savedOptions, onAdd, onRemove, onEdit }) => {
  const [value, setValue] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [editValue, setEditValue] = useState("");

  const addOption = () => {
    if (!value.trim()) return;
    onAdd(value.trim());
    setValue("");
  };

  return (
    <div
      style={{
        padding: 12,
        borderRadius: 8,
        background: "#fff",
        border: "1px solid #e5e7eb",
      }}
    >
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onPressEnter={addOption}
        placeholder="Type option and press Enter"
        size="middle"
        style={{ marginBottom: 10 }}
      />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {savedOptions.map((opt, index) => {
          const displayText = opt?.optionLabel || opt;

          return (
            <div
              key={opt?.id || index}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                borderRadius: 999,
                background: "#f1f5f9",
                fontSize: 13,
              }}
            >
              {editingIndex === index ? (
                <>
                  <Input
                    size="small"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    style={{ width: 120 }}
                  />
                  <Button
                    size="small"
                    type="primary"
                    onClick={() => {
                      onEdit(index, editValue);
                      setEditingIndex(null);
                    }} 
                    className="custom-btn"
                  >
                    Save
                  </Button>
                </>
              ) : (
                <>
                  <span>{displayText}</span>
                  {onEdit && (
                    <Button
                      size="small"
                      type="primary"
                      onClick={() => {
                        setEditingIndex(index);
                        setEditValue(displayText);
                      }}
                      className="custom-btn"
                    >
                      Edit
                    </Button>
                  )}
                </>
              )}
              <CloseOutlined
                style={{ fontSize: 11, cursor: "pointer", color: "#666" }}
                onClick={() => onRemove(index)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RoleModal;