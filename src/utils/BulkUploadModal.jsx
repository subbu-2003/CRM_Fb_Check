import React, { useState, useRef } from "react";
import { Modal, Button as AntdButton, Table, Tag } from "antd";
import { showErrorToast, showSuccessToast } from "./toastutils";
import instance from "../Axios";
import * as XLSX from "xlsx";

const BulkUploadModal = ({
  open,
  setOpen,
  onUpload,
  onValidate,
  title = "Bulk Item Import",
  sampleFile,
  entity,
  contactTypeName,
}) => {
  const [fileList, setFileList]             = useState([]);
  const [uploading, setUploading]           = useState(false);
  const [validating, setValidating]         = useState(false);
  const [progress, setProgress]             = useState(0);
  const [progressLabel, setProgressLabel]   = useState("");
  const [success, setSuccess]               = useState(false);
  const [isDragging, setIsDragging]         = useState(false);
  const [validateStatus, setValidateStatus] = useState("idle"); // "idle" | "errors"
  const [validationErrors, setValidationErrors] = useState([]);
  const [totalRows, setTotalRows]           = useState(0);
  const [errorRowNumbers, setErrorRowNumbers] = useState(new Set());

  const fileInputRef = useRef(null);

  const [steps, setSteps] = useState({
    validate: "idle",
    process:  "idle",
    save:     "idle",
  });

  const STEPS = [
    { key: "validate", label: "Validating"      },
    { key: "process",  label: "Processing rows" },
    { key: "save",     label: "Saving records"  },
  ];

  const updateSteps = (pct) => {
    if (pct < 35) {
      setSteps({ validate: "active", process: "idle",   save: "idle"   });
      setProgressLabel("Validating file...");
    } else if (pct < 70) {
      setSteps({ validate: "done",   process: "active", save: "idle"   });
      setProgressLabel("Processing rows...");
    } else if (pct < 100) {
      setSteps({ validate: "done",   process: "done",   save: "active" });
      setProgressLabel("Saving records...");
    } else {
      setSteps({ validate: "done",   process: "done",   save: "done"   });
      setProgressLabel("Complete");
    }
  };

  // ── Derived counts ─────────────────────────────────────────────
  const groupedErrors = Object.values(
    validationErrors.reduce((acc, row) => {
      const key = row.rowNumber;
      if (!acc[key]) {
        acc[key] = { ...row, errorTypes: [row.errorType], messages: [row.message] };
      } else {
        acc[key].errorTypes.push(row.errorType);
        acc[key].messages.push(row.message);
      }
      return acc;
    }, {})
  );

  const errorCount = groupedErrors.length;          // unique rows with errors
  const validCount = totalRows > 0 ? totalRows - errorCount : 0;

  // ── File select ───────────────────────────────────────────────
  const selectFile = (file) => {
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["xlsx", "csv"].includes(ext)) {
      showErrorToast("Only CSV or XLSX files are allowed");
      return;
    }
    setFileList([file]);
    setSuccess(false);
    setProgress(0);
    setValidateStatus("idle");
    setValidationErrors([]);
    setErrorRowNumbers(new Set());
    setSteps({ validate: "idle", process: "idle", save: "idle" });
  };

  // ── Build clean file (strip error rows using SheetJS) ─────────
  const buildCleanFile = (file, errorRows) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: "array" });
          const wsName = wb.SheetNames[0];
          const ws = wb.Sheets[wsName];

          // Convert to array-of-arrays; header = index 0, data rows start at index 1
          const aoa = XLSX.utils.sheet_to_json(ws, { header: 1 });

          // Keep header always; keep data rows whose 1-based sheet row is NOT in errorRows
          // aoa[0] = header (sheet row 1), aoa[1] = first data row (sheet row 2), etc.
          const cleaned = aoa.filter((_, i) => {
            if (i === 0) return true;           // always keep header
            const sheetRowNumber = i + 1;       // e.g. aoa[1] = sheet row 2
            return !errorRows.has(sheetRowNumber);
          });

          const newWs = XLSX.utils.aoa_to_sheet(cleaned);
          const newWb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(newWb, newWs, wsName);

          const buf = XLSX.write(newWb, { type: "array", bookType: "xlsx" });
          const blob = new Blob([buf], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          });
          const cleanFile = new File([blob], file.name, { type: blob.type });
          resolve(cleanFile);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  // ── Phase 2: Upload ───────────────────────────────────────────
  const runUpload = async (file) => {
    setUploading(true);
    setProgress(0);
    setSuccess(false);

    let fakeProgress = 0;
    const interval = setInterval(() => {
      fakeProgress += Math.floor(Math.random() * 4) + 2;
      if (fakeProgress >= 90) { fakeProgress = 90; clearInterval(interval); }
      setProgress(fakeProgress);
      updateSteps(fakeProgress);
    }, 150);

    try {
      await onUpload(file);

      clearInterval(interval);
      setProgress(100);
      updateSteps(100);

      setTimeout(() => {
  setUploading(false);
  setSuccess(true);

  showSuccessToast("Uploaded Successfully");

  setFileList([]);
  setTimeout(() => handleClose(), 2000);
}, 400);

    } catch (err) {
  clearInterval(interval);
  setUploading(false);

  const data = err?.response?.data;

  if (data?.errors?.length) {
    setTotalRows(data.totalRows || 0);
    setValidationErrors(data.errors);
    setErrorRowNumbers(new Set(data.errors.map(e => e.rowNumber)));
    setValidateStatus("errors");
    return;
  }

  const msg =
    data?.message ||
    data?.error ||
    err?.message ||
    "Upload failed";

  showErrorToast(msg);
}
  };

  // ── Single handler: Validate then Upload ─────────────────────
  const handleUploadWithValidation = async () => {
    if (!fileList.length) return;

    setValidating(true);
    setValidateStatus("idle");
    setValidationErrors([]);
    setErrorRowNumbers(new Set());

    let validationResult = null;

    try {
      if (typeof onValidate === "function") {
        validationResult = await onValidate(fileList[0]);
      } else {
        validationResult = { success: true, totalRows: 0, errors: [] };
      }
    } catch (err) {
      setValidating(false);
      showErrorToast(err?.message || "Validation failed");
      return;
    }

    setValidating(false);

    // ── Errors found — save error row numbers, show table, stop ──
    if (!validationResult?.success) {
      const errors = validationResult?.errors || [];
      setTotalRows(validationResult?.totalRows || 0);
      setValidationErrors(errors);
      setErrorRowNumbers(new Set(errors.map((e) => e.rowNumber))); // ← store unique error rows
      setValidateStatus("errors");
      return;
    }

    // ── All rows valid — proceed to upload ────────────────────
    setTotalRows(validationResult?.totalRows || 0);
    await runUpload(fileList[0]);
  };

  // ── "Skip errors & Upload valid (N)" handler ─────────────────
  const handleSkipAndUpload = async () => {
    if (!fileList.length) return;
    setValidateStatus("idle");
    setValidationErrors([]);

    try {
      // Strip error rows from the file before sending to backend
      const cleanFile = await buildCleanFile(fileList[0], errorRowNumbers);
      await runUpload(cleanFile);
    } catch (err) {
      showErrorToast("Failed to process file: " + (err?.message || "Unknown error"));
    }
  };

  // ── Close ─────────────────────────────────────────────────────
  const handleClose = () => {
    if (uploading || validating) return;
    setOpen(false);
    setFileList([]);
    setSuccess(false);
    setProgress(0);
    setValidateStatus("idle");
    setValidationErrors([]);
    setErrorRowNumbers(new Set());
    setSteps({ validate: "idle", process: "idle", save: "idle" });
  };

  const stepColor = (s) => ({ idle: "#9ca3af", active: "#185FA5", done: "#15803d" }[s]);
  const stepIcon  = (s) => ({ idle: "○", active: "◌", done: "✓" }[s]);

  // ── Error table columns ───────────────────────────────────────
  const errorColumns = [
    {
      title: "Row",
      dataIndex: "rowNumber",
      key: "rowNumber",
      width: 60,
    },
   {
  title: "Name",
  key: "name",
  render: (_, record) => {
    const name =
      record.productName ||
      record.brandName ||
      record.categoryName ||
      record.leadName ||
      record.supplierName ||
      record.contactName ||
      record.name ||
      null;
    return <span>{name || <span style={{ color: "#9ca3af" }}>—</span>}</span>;
  },
},
    
    {
      title: "Error",
      dataIndex: "errorTypes",
      key: "errorTypes",
      width: 200,
      render: (types) => {
        const map = {
          EMPTY:             { color: "red",     label: "Empty"             },
          DUPLICATE_IN_FILE: { color: "orange",  label: "Duplicate in File" },
          DUPLICATE_IN_DB:   { color: "purple",  label: "Already in Industry" },
          MISSING_COLUMN:    { color: "red",     label: "Missing Column"    },
          INVALID_DATE:      { color: "volcano", label: "Invalid Date"      },
        };
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {types.map((type, i) => {
              const { color, label } = map[type] || { color: "default", label: type };
              return <Tag key={i} color={color}>{label}</Tag>;
            })}
          </div>
        );
      },
    },
    {
      title: "Details",
      dataIndex: "messages",
      key: "messages",
      render: (msgs) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {msgs.map((msg, i) => (
            <span key={i} style={{ fontSize: 12, color: "#374151", whiteSpace: "normal", wordBreak: "break-word" }}>
              {msg}
            </span>
          ))}
        </div>
      ),
    },
  ];

  // ── Footer ────────────────────────────────────────────────────
  const renderFooter = () => {
    if (uploading) {
      return [
        <AntdButton key="cancel" disabled>Cancel</AntdButton>,
        <AntdButton key="upload" type="primary" className="custom-btn" loading>
          Uploading...
        </AntdButton>,
      ];
    }

    if (success) {
      return [
        <AntdButton key="close" type="primary" className="custom-btn" onClick={handleClose}>
          ✓ Done
        </AntdButton>,
      ];
    }

    if (validateStatus === "errors") {
      return [
        <AntdButton key="cancel" onClick={handleClose}>
          Close
        </AntdButton>,
        <AntdButton
          key="reselect"
          onClick={() => {
            setFileList([]);
            setValidateStatus("idle");
            setValidationErrors([]);
            setErrorRowNumbers(new Set());
          }}
        >
          Re-upload
        </AntdButton>,
        <AntdButton
          key="skip-upload"
          type="primary"
          className="custom-btn"
          disabled={validCount <= 0}
          onClick={handleSkipAndUpload}
        >
          Skip errors &amp; Upload valid ({validCount})
        </AntdButton>,
      ];
    }

    return [
      <AntdButton key="cancel" onClick={handleClose}>Cancel</AntdButton>,
      <AntdButton
        key="upload"
        type="primary"
        className="custom-btn"
        loading={validating}
        disabled={!fileList.length}
        onClick={handleUploadWithValidation}
      >
        Upload
      </AntdButton>,
    ];
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      centered
      width={620}
      closable={!uploading && !validating}
      maskClosable={false}
      title={
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingRight: 24 }}>
          <span style={{ fontWeight: 600 }}>{title}</span>
          
      {fileList[0]?.name && validateStatus === "errors" && (
        <span style={{
          fontSize: 11,
          color: "#6b7280",
          background: "#f3f4f6",
          border: "0.5px solid #d1d5db",
          borderRadius: 4,
          padding: "2px 8px",
          fontWeight: 400,
          maxWidth: 160,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          display: "inline-block",
        }}>
          📄 {fileList[0].name}
        </span>
      )}
          <a
            href="#"
            onClick={async (e) => {
              e.preventDefault();
              if (!entity && sampleFile) {
                const a = document.createElement("a");
                a.href = sampleFile;
                a.download = sampleFile.split("/").pop();
                a.click();
                return;
              }
              try {
                const industryId = localStorage.getItem("industryId") || "1";
                const params = { industryId: String(industryId) };
                if (entity === "contact" && contactTypeName)
                  params.contactTypeName = contactTypeName.toLowerCase();

                const res = await instance.get(`/SampleFile/${entity}`, {
                  params,
                  responseType: "blob",
                });
                const blob = new Blob([res.data], {
                  type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `Sample_${contactTypeName || entity}.xlsx`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
              } catch (err) {
                console.error("Download failed:", err);
              }
            }}
            style={{ color: "#0d6efd", fontSize: 13, textDecoration: "underline" }}
          >
            Download sample file
          </a>
        </div>
      }
      footer={renderFooter()}
    >
      {/* ── Drop zone: only when idle ── */}
      {!uploading && !success && validateStatus === "idle" && (
        <>
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              selectFile(e.dataTransfer.files[0]);
            }}
            style={{
              border: `1.5px dashed ${isDragging ? "#185FA5" : "#d1d5db"}`,
              borderRadius: 8,
              padding: "28px 20px",
              textAlign: "center",
              background: isDragging ? "#eff6ff" : "#fafafa",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <div style={{ fontSize: 36, color: "#185FA5", marginBottom: 8 }}>📂</div>
            <p style={{ fontSize: 14, color: "#185FA5", fontWeight: 500, margin: "0 0 4px" }}>
              Click to upload a file
            </p>
            <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 4px" }}>or drag and drop</p>
            <p style={{ fontSize: 12, color: "#9ca3af", margin: 0 }}>CSV / XLSX files only</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              style={{ display: "none" }}
              onChange={(e) => selectFile(e.target.files[0])}
            />
          </div>

          {/* Selected file chip */}
          {fileList.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, padding: "10px 14px", background: "#f0f9ff", borderRadius: 8, border: "0.5px solid #bae6fd" }}>
              <span style={{ fontSize: 20 }}>📄</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 500, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {fileList[0].name}
                </p>
                <p style={{ fontSize: 12, color: "#6b7280", margin: 0 }}>
                  {(fileList[0].size / 1024).toFixed(1)} KB
                </p>
              </div>
              <span
                style={{ cursor: "pointer", color: "#6b7280", fontSize: 16 }}
                onClick={() => setFileList([])}
              >
                ✕
              </span>
            </div>
          )}
        </>
      )}

      {/* ── Validation errors state ── */}
      {validateStatus === "errors" && (
        <div>
          {/* ── Summary banner ── */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px",
            background: "#fff7ed",
            border: "0.5px solid #fdba74",
            borderRadius: 8,
            marginBottom: 12,
          }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
             
              <span style={{ fontSize: 13, color: "#c2410c", fontWeight: 600 }}>
                ⚠ {errorCount} row{errorCount !== 1 ? "s" : ""} will be skipped
              </span>
              <span style={{ fontSize: 12, color: "#92400e" }}>
                {validCount} valid row{validCount !== 1 ? "s" : ""} out of {totalRows} will be uploaded
              </span>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <span style={{
                fontSize: 12, fontWeight: 600, padding: "2px 10px",
                borderRadius: 999, background: "#dcfce7", color: "#15803d",
              }}>
                ✓ {validCount} valid
              </span>
              <span style={{
                fontSize: 12, fontWeight: 600, padding: "2px 10px",
                borderRadius: 999, background: "#fee2e2", color: "#b91c1c",
              }}>
                ✕ {errorCount} error{errorCount !== 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {/* ── Error rows table ── */}
          <Table
            dataSource={groupedErrors}
            columns={errorColumns}
            rowKey={(_, i) => i}
            size="small"
            pagination={{ pageSize: 8, size: "small" }}
            scroll={{ y: 240 }}
          />
        </div>
      )}

      {/* ── Upload progress ── */}
      {uploading && (
        <div style={{ marginTop: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 13, color: "#6b7280" }}>{progressLabel}</span>
            <span style={{ fontSize: 13, fontWeight: 500, color: "#185FA5" }}>{progress}%</span>
          </div>
          <div style={{ height: 6, background: "#e5e7eb", borderRadius: 999, overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: `${progress}%`,
              background: "linear-gradient(90deg, #185FA5, #378ADD)",
              borderRadius: 999,
              transition: "width 0.3s ease",
            }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
            {STEPS.map(({ key, label }) => (
              <div key={key} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 13, color: stepColor(steps[key]), fontWeight: steps[key] === "active" ? 500 : 400 }}>
                  {stepIcon(steps[key])}
                </span>
                <span style={{ fontSize: 12, color: stepColor(steps[key]) }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Success banner ── */}
      {success && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", background: "#f0fdf4", border: "0.5px solid #86efac", borderRadius: 8 }}>
          <span style={{ fontSize: 22, color: "#15803d" }}>✓</span>
          <div>
            <p style={{ fontSize: 13, fontWeight: 500, color: "#15803d", margin: 0 }}>Upload complete</p>
            <p style={{ fontSize: 12, color: "#166534", margin: 0 }}>All valid records have been imported successfully.</p>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default BulkUploadModal;