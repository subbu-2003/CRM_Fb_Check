import React, { useRef, useEffect } from "react";
import { Input, Spin } from "antd";
import { SearchOutlined, PlusCircleOutlined, LoadingOutlined, CheckCircleOutlined } from "@ant-design/icons";

/**
 * FieldSearchInput
 *
 * Priority order inside the dropdown:
 *
 *  1. Query matches a name already in THIS module (existingFieldNames)
 *     → Show "Already exists in this module" immediately — no API wait needed.
 *       This fires even while loading, so a user who types fast gets instant feedback.
 *
 *  2. API loading (and name not already in module)
 *     → Show spinner.
 *
 *  3. API responded, suggestions exist (name not in module)
 *     → "Add [fieldName]" rows — exists in system, not yet in this module.
 *
 *  4. API responded, no suggestions, name not in module
 *     → "Create new field" — doesn't exist anywhere.
 */
const FieldSearchInput = ({
  searchQuery,
  searchSuggestions = [],
  showSuggestions,
  searchLoading,
  existingFieldNames = [],
  onSearchChange,
  onSelectSuggestion,
  onCreateNew,
  onClose,
  placeholder = "Search fields (e.g., DOB, Age, Gender)",
  size = "large",
}) => {
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        onClose?.();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  // Check against THIS module's existing fields — pure client-side, no API wait.
  // Runs even during loading so the result is instant.
  const existsInThisModule =
    trimmedQuery.length > 0 &&
    existingFieldNames.some((n) => n.toLowerCase().trim() === trimmedQuery);

  // Dropdown opens as soon as the user types anything
  const isDropdownOpen = trimmedQuery.length > 0;

  return (
    <div ref={wrapperRef} style={{ position: "relative" }}>

      {/* ── Search Input ── */}
      <Input
        placeholder={placeholder}
        prefix={<SearchOutlined style={{ color: "#999" }} />}
        value={searchQuery}
        onChange={onSearchChange}
        size={size}
        style={{ borderRadius: 8, border: "2px solid #e8e8e8" }}
        autoComplete="off"
      />

      {/* ── Dropdown ── */}
      {isDropdownOpen && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1px solid #e8e8e8",
            borderRadius: 8,
            boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
            zIndex: 200,
            marginTop: 4,
            padding: "6px 0",
          }}
        >
          {/* ── Priority 1: Already in this module — show immediately, no API wait ── */}
          {existsInThisModule ? (
            <div
              style={{
                padding: "10px 14px",
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 14,
                background: "#f6ffed",
                borderRadius: 6,
                margin: "2px 6px",
              }}
            >
              <CheckCircleOutlined style={{ color: "#52c41a", fontSize: 15, flexShrink: 0 }} />
              <span>
                <strong style={{ color: "#389e0d" }}>{searchQuery.trim()}</strong>
                {" "}already exists in this module
              </span>
            </div>
          ) : (
            <>
              {/* ── Priority 2: Loading spinner ── */}
              {searchLoading && (
                <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#aaa" }}>
                  <Spin indicator={<LoadingOutlined style={{ fontSize: 14 }} spin />} />
                  Searching...
                </div>
              )}

              {/* ── Priority 3 & 4: API has responded ── */}
              {!searchLoading && showSuggestions && (
                searchSuggestions.length > 0 ? (
                  /* Exists in system, not yet in this module */
                  <>
                    <div
                      style={{
                        padding: "4px 14px 6px",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#aaa",
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                      }}
                    >
                      Existing Fields
                    </div>

                    {searchSuggestions.map((suggestion) => (
                      <div
                        key={suggestion.fieldId}
                        style={{
                          padding: "9px 14px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          color: "#333",
                          fontSize: 14,
                          transition: "background 0.15s",
                        }}
                        onClick={() => onSelectSuggestion?.(suggestion)}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "#f5f5f5")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 20,
                            height: 20,
                            borderRadius: "50%",
                            border: "1.5px solid #1890ff",
                            color: "#1890ff",
                            fontSize: 11,
                            flexShrink: 0,
                          }}
                        >
                          <PlusCircleOutlined />
                        </span>

                        <span>
                          Add <strong style={{ color: "#1890ff" }}>{suggestion.fieldName}</strong>
                        </span>

                        {suggestion.module && (
                          <span
                            style={{
                              marginLeft: "auto",
                              fontSize: 11,
                              color: "#aaa",
                              background: "#f0f0f0",
                              borderRadius: 4,
                              padding: "1px 6px",
                            }}
                          >
                            {suggestion.module}
                          </span>
                        )}
                      </div>
                    ))}
                  </>
                ) : (
                  /* Doesn't exist anywhere — offer to create */
                  <div
                    style={{
                      padding: "9px 14px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontSize: 14,
                      transition: "background 0.15s",
                    }}
                    onClick={() => onCreateNew?.(searchQuery.trim())}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#fff7e6")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        border: "1.5px solid #fa8c16",
                        color: "#fa8c16",
                        fontSize: 11,
                        flexShrink: 0,
                      }}
                    >
                      <PlusCircleOutlined />
                    </span>

                    <span style={{ color: "#595959" }}>
                      Create new field{" "}
                      <strong style={{ color: "#fa8c16" }}>"{searchQuery.trim()}"</strong>
                    </span>
                  </div>
                )
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default FieldSearchInput;