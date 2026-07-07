import { useState, useEffect } from "react";
import {
  Button,
  Modal,
  Select,
  Typography,
  Space,
  message,
  Empty,
  Spin,
  Tag,
  Divider,
  Row,
  Col,
  Card,
  Checkbox,
  Input,
  DatePicker,
} from "antd";
import {
  PlusOutlined,
  DownloadOutlined,
  FileTextOutlined,
  ReloadOutlined,
  SearchOutlined,
  CloseCircleFilled,
  PlusCircleOutlined,
} from "@ant-design/icons";
import * as XLSX from "xlsx";
import dayjs from "dayjs";
import instance from "../../Axios";
import Main from "../../layout/Main";

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;


const DATE_TYPE_OPTIONS = [
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
  { label: "This Year", value: "year" },
  { label: "Custom Range", value: "custom" },
];

// ─── Two-Panel Field Selector Component ────────────────────────────────────
function FieldSelector({
  fieldsData,
  selectedFixedFields,
  setSelectedFixedFields,
  selectedCustomFieldIds,
  setSelectedCustomFieldIds,
}) {
  const [search, setSearch] = useState("");

  const allFixed = (fieldsData.fixedFields || []).map((f) => ({
    id: f,
    label: f,
    type: "fixed",
  }));
  const allCustom = (fieldsData.customFields || []).map((cf) => ({
    id: cf.FieldId,
    label: cf.FieldName,
    type: "custom",
  }));
  const allFields = [...allFixed, ...allCustom];

  const filtered = allFields.filter((f) =>
    f.label.toLowerCase().includes(search.toLowerCase())
  );

  const isChecked = (field) => {
    if (field.type === "fixed") return selectedFixedFields.includes(field.id);
    return selectedCustomFieldIds.includes(field.id);
  };

  const toggleField = (field) => {
    if (field.type === "fixed") {
      setSelectedFixedFields((prev) =>
        prev.includes(field.id)
          ? prev.filter((f) => f !== field.id)
          : [...prev, field.id]
      );
    } else {
      setSelectedCustomFieldIds((prev) =>
        prev.includes(field.id)
          ? prev.filter((id) => id !== field.id)
          : [...prev, field.id]
      );
    }
  };

  const allChecked =
    allFields.length > 0 && allFields.every((f) => isChecked(f));
  const someChecked = allFields.some((f) => isChecked(f));

  const toggleAll = () => {
    if (allChecked) {
      setSelectedFixedFields([]);
      setSelectedCustomFieldIds([]);
    } else {
      setSelectedFixedFields(allFixed.map((f) => f.id));
      setSelectedCustomFieldIds(allCustom.map((f) => f.id));
    }
  };

  const removeField = (field) => {
    if (field.type === "fixed") {
      setSelectedFixedFields((prev) => prev.filter((f) => f !== field.id));
    } else {
      setSelectedCustomFieldIds((prev) => prev.filter((id) => id !== field.id));
    }
  };

  const selectedFields = allFields.filter((f) => isChecked(f));
  const totalSelected =
    selectedFixedFields.length + selectedCustomFieldIds.length;

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <Text strong style={{ color: "#374151", fontSize: 14 }}>
          Report Fields
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 12 }}>
          {totalSelected} of {allFields.length} selected
        </Text>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 10,
          minHeight: 260,
        }}
      >
        {/* ── LEFT: All Fields ── */}
        <div
          style={{
            border: "1px solid #E5E7EB",
            borderRadius: 8,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              padding: "8px 10px",
              background: "#F9FAFB",
              borderBottom: "1px solid #E5E7EB",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                marginBottom: 6,
              }}
            >
              <Checkbox
                checked={allChecked}
                indeterminate={someChecked && !allChecked}
                onChange={toggleAll}
              />
              <Text style={{ fontSize: 12, color: "#374151", fontWeight: 600 }}>
                All Fields ({allFields.length})
              </Text>
            </div>
            <Input
              size="small"
              placeholder="Search fields..."
              prefix={
                <SearchOutlined style={{ color: "#9CA3AF", fontSize: 11 }} />
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ borderRadius: 5, fontSize: 12 }}
            />
          </div>

          <div
            style={{ flex: 1, overflowY: "auto", maxHeight: 200, padding: "4px 0" }}
          >
            {filtered.length === 0 ? (
              <div style={{ padding: "20px 0", textAlign: "center" }}>
                <Text style={{ color: "#9CA3AF", fontSize: 12 }}>
                  No fields found
                </Text>
              </div>
            ) : (
              filtered.map((field) => (
                <div
                  key={`${field.type}-${field.id}`}
                  onClick={() => toggleField(field)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "5px 10px",
                    cursor: "pointer",
                    background: isChecked(field) ? "#EFF6FF" : "transparent",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isChecked(field))
                      e.currentTarget.style.background = "#F9FAFB";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = isChecked(field)
                      ? "#EFF6FF"
                      : "transparent";
                  }}
                >
                  <Checkbox
                    checked={isChecked(field)}
                    onChange={() => toggleField(field)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#374151",
                      flex: 1,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {field.label}
                  </Text>
                  {field.type === "custom" && (
                    <Tag
                      color="purple"
                      style={{
                        fontSize: 10,
                        padding: "0 4px",
                        lineHeight: "16px",
                        borderRadius: 3,
                        marginLeft: "auto",
                      }}
                    >
                      custom
                    </Tag>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── RIGHT: Selected Fields ── */}
        <div
          style={{
            border: "1px solid #E5E7EB",
            borderRadius: 8,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              padding: "8px 10px",
              background: "#F0FDF4",
              borderBottom: "1px solid #E5E7EB",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 12, color: "#15803D", fontWeight: 600 }}>
              Selected ({totalSelected})
            </Text>
            {totalSelected > 0 && (
              <Text
                style={{
                  fontSize: 11,
                  color: "#EF4444",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
                onClick={() => {
                  setSelectedFixedFields([]);
                  setSelectedCustomFieldIds([]);
                }}
              >
                Clear all
              </Text>
            )}
          </div>

          <div
            style={{ flex: 1, overflowY: "auto", maxHeight: 200, padding: "4px 0" }}
          >
            {selectedFields.length === 0 ? (
              <div
                style={{
                  padding: "20px 10px",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Text style={{ color: "#D1D5DB", fontSize: 22 }}>☑</Text>
                <Text style={{ color: "#9CA3AF", fontSize: 12 }}>
                  No fields selected
                </Text>
                <Text style={{ color: "#D1D5DB", fontSize: 11 }}>
                  Check fields on the left
                </Text>
              </div>
            ) : (
              selectedFields.map((field) => (
                <div
                  key={`sel-${field.type}-${field.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "5px 10px",
                    borderBottom: "1px solid #F9FAFB",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#374151",
                      flex: 1,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {field.label}
                  </Text>
                  {field.type === "custom" && (
                    <Tag
                      color="purple"
                      style={{
                        fontSize: 10,
                        padding: "0 4px",
                        lineHeight: "16px",
                        borderRadius: 3,
                      }}
                    >
                      custom
                    </Tag>
                  )}
                  <CloseCircleFilled
                    onClick={() => removeField(field)}
                    style={{
                      color: "#D1D5DB",
                      fontSize: 13,
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.color = "#EF4444")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.color = "#D1D5DB")
                    }
                  />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

export default function ReportPage() {
   const [industryId] = useState(() => Number(localStorage.getItem("industryId")));
  const [modalOpen, setModalOpen] = useState(false);
  const [modules, setModules] = useState([]);
  const [selectedModule, setSelectedModule] = useState(null);
  const [fieldsData, setFieldsData] = useState(null);
  const [selectedFixedFields, setSelectedFixedFields] = useState([]);
  const [selectedCustomFieldIds, setSelectedCustomFieldIds] = useState([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingFields, setLoadingFields] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [tableData, setTableData] = useState([]);
  const [tableColumns, setTableColumns] = useState([]);
  const [hasReport, setHasReport] = useState(false);
  const [reportModule, setReportModule] = useState(null);

  // ── Date state ──
  const [dateType, setDateType] = useState(undefined);
  const [customRange, setCustomRange] = useState(null);

  
const [searchText, setSearchText] = useState("");

const filteredTableData = tableData.filter(row =>
  Object.values(row).some(val =>
    String(val ?? "").toLowerCase().includes(searchText.toLowerCase())
  )
);

  useEffect(() => {
    fetchModules();
  }, []);

  // const FEATURE_MODULE_MAP = {
  //   "crm": ["contact", "leads", "invoice", "quotation", "salesorder", "expense", "role", "tasks", "project", "product"],
  //   "inventory": ["product", "unit", "purchase", "salesorder", "quotation", "invoice"],
  //   "hrms": ["employee", "role"],
  //   "lead": ["leads", "contact"],
  // };

  // const fetchModules = async () => {
  //   setLoadingModules(true);
  //   try {
  //     // 1. Fetch all modules
  //     const res = await instance.get("/Report/modules");
  //     const allModules = Array.isArray(res.data) ? res.data : [];

  //     // 2. Fetch active subscriptions for this industry
  //     const subRes = await instance.get(
  //       `/IndustrySubscription/by-industry/${industryId}`
  //     );
  //     const subList = Array.isArray(subRes.data)
  //       ? subRes.data
  //       : subRes.data?.data || subRes.data?.result || [];

  //     // 3. Collect active feature names (lowercase)
  //     const activeFeatureNames = subList
  //       .filter((s) => s.isActiveSubscription)
  //       .flatMap((s) =>
  //         s.featureNames
  //           ? s.featureNames.split(",").map((n) => n.trim().toLowerCase())
  //           : []
  //       );

  //     if (activeFeatureNames.length === 0) {
  //       setModules(allModules);
  //       return;
  //     }

  //     // 4. Build allowed modules set from FEATURE_MODULE_MAP
  //     const allowedModules = new Set();
  //     activeFeatureNames.forEach((fn) => {
  //       const matchedKey = Object.keys(FEATURE_MODULE_MAP).find(
  //         (key) => fn.includes(key) || key.includes(fn)
  //       );
  //       if (matchedKey) {
  //         FEATURE_MODULE_MAP[matchedKey].forEach((m) => allowedModules.add(m));
  //       }
  //     });

  //     // 5. Filter allModules to only allowed ones
  //     const filtered = allModules.filter((m) =>
  //       allowedModules.has(m.toLowerCase())
  //     );

  //     setModules(filtered.length > 0 ? filtered : allModules);
  //   } catch {
  //     message.error("Failed to load modules");
  //   } finally {
  //     setLoadingModules(false);
  //   }
  // };


  const fetchModules = async () => {
    setLoadingModules(true);
    try {
      const res = await instance.get(`/Report/modules/${industryId}`);
      console.log("Report/modules response:", res.data);
      const allowedModules = Array.isArray(res.data) ? res.data : [];
      setModules(allowedModules);
    } catch (err) {
      console.error("fetchModules error:", err);
      message.error("Failed to load modules");
    } finally {
      setLoadingModules(false);
    }
  };

  const fetchFields = async (module) => {
    setLoadingFields(true);
    setFieldsData(null);
    setSelectedFixedFields([]);
    setSelectedCustomFieldIds([]);
    try {
      const res = await instance.get(
        `/Report/fields?module=${module}&industryId=${industryId}`
      );
      setFieldsData(res.data);
    } catch {
      message.error("Failed to load fields for this module");
    } finally {
      setLoadingFields(false);
    }
  };

  const handleModuleChange = (val) => {
    setSelectedModule(val);
    fetchFields(val);
  };

  const handleOpenModal = () => {
    setSelectedModule(null);
    setFieldsData(null);
    setSelectedFixedFields([]);
    setSelectedCustomFieldIds([]);
    setDateType(undefined);
    setCustomRange(null);
    setModalOpen(true);
  };

  // Compute fromDate / toDate from dateType or custom range
  const getDateRange = () => {
    if (dateType === "week") {
      return {
        fromDate: dayjs().startOf("week").format("YYYY-MM-DD"),
        toDate: dayjs().endOf("week").format("YYYY-MM-DD"),
      };
    }
    if (dateType === "month") {
      return {
        fromDate: dayjs().startOf("month").format("YYYY-MM-DD"),
        toDate: dayjs().endOf("month").format("YYYY-MM-DD"),
      };
    }
    if (dateType === "year") {
      return {
        fromDate: dayjs().startOf("year").format("YYYY-MM-DD"),
        toDate: dayjs().endOf("year").format("YYYY-MM-DD"),
      };
    }
    if (dateType === "custom" && customRange?.[0] && customRange?.[1]) {
      return {
        fromDate: customRange[0].format("YYYY-MM-DD"),
        toDate: customRange[1].format("YYYY-MM-DD"),
      };
    }
    return { fromDate: undefined, toDate: undefined };
  };

  const handleGenerate = async () => {
    if (!selectedModule) {
      message.warning("Please select a module");
      return;
    }
    if (selectedFixedFields.length === 0 && selectedCustomFieldIds.length === 0) {
      message.warning("Please select at least one field");
      return;
    }
    // if (!dateType) {
    //   message.warning("Please select a date range");
    //   return;
    // }
    if (dateType === "custom" && (!customRange?.[0] || !customRange?.[1])) {
      message.warning("Please select a custom date range");
      return;
    }

    setGenerating(true);
    try {
      const { fromDate, toDate } = getDateRange();

      const body = {
        module: selectedModule,
        industryId: industryId,
        fixedFields: selectedFixedFields,
        customFieldIds: selectedCustomFieldIds,
        dateType: dateType === "custom" ? undefined : dateType,
        fromDate,
        toDate,
      };

      const res = await instance.post("/Report/generate", body);
      const rawData = Array.isArray(res.data) ? res.data : [];

      if (rawData.length === 0) {
        message.info("No records found for the selected configuration");
        setTableData([]);
        setTableColumns([]);
        setHasReport(true);
        setReportModule(selectedModule);
        setModalOpen(false);
        return;
      }

      const firstRow = rawData[0];
      const cols = Object.keys(firstRow).map((key) => ({
          // ✅ Plain string — app.css white color will apply correctly
          title: key,
          dataIndex: key,
          key: key,
          ellipsis: true,
          minWidth: 130,
          render: (val) => (
            <Text style={{ fontSize: 13 }}>
              {val !== null && val !== undefined ? String(val) : "—"}
            </Text>
          ),
        }));

      setTableColumns(cols);
      setTableData(rawData.map((row, i) => ({ key: i, ...row })));
      setHasReport(true);
      setReportModule(selectedModule);
      setModalOpen(false);
      message.success(`Report generated — ${rawData.length} records`);
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Failed to generate report"
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadExcel = () => {
    if (!tableData.length) return;
    const exportRows = tableData.map(({ key, ...rest }) => rest);
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, reportModule || "Report");
    XLSX.writeFile(wb, `${reportModule || "report"}_report.xlsx`);
    message.success("Excel file downloaded!");
  };

  const isDateValid =
    dateType &&
    (dateType !== "custom" || (customRange?.[0] && customRange?.[1]));

//   const isGenerateDisabled =
//     !selectedModule ||
//     (selectedFixedFields.length === 0 && selectedCustomFieldIds.length === 0) ||
//     !isDateValid;

  return (
    <div>

      {/* ── Main Content Card ── */}
      <Card
        style={{
          borderRadius: 14,
          border: "1px solid #E5E7EB",
          boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
          overflow: "hidden",
          padding: 10,
        }}
        bodyStyle={{ padding: 0 }}
      >
           {/* ── Page Header ── */}
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Space align="center" size={12}>
            <div>
              <Title
                level={4}
                style={{ margin: 0, color: "#111827", lineHeight: 1.2 }}
              >
                Reports
              </Title>
              <Text style={{ color: "#6B7280", fontSize: 13 }}>
                Generate, view and export module data
              </Text>
            </div>
          </Space>
        </Col>
        <Col>
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            size="large"
            onClick={handleOpenModal}
            className="custom-btn"
          >
            Generate Report
          </Button>
        </Col>
      </Row>
       {hasReport ? (
  <Main
    title={
      <Space size={8}>
        <Tag color="blue" style={{ borderRadius: 6, fontSize: 13, padding: "3px 12px", textTransform: "capitalize", fontWeight: 600 }}>
          {reportModule}
        </Tag>
        <Text style={{ color: "#6B7280", fontSize: 13 }}>
          {tableData.length} record{tableData.length !== 1 ? "s" : ""}
        </Text>
      </Space>
    }
    columns={tableColumns}
    dataSource={filteredTableData}
    rowKey="key"
    loading={generating}
    showSearch={tableData.length > 0}
    searchValue={searchText}
    onSearchChange={setSearchText}
    extraActions={
      <Space size={8}>
        <Button icon={<PlusCircleOutlined />} onClick={handleOpenModal} style={{ borderRadius: 8, fontWeight: 500 }}>
          New Report
        </Button>
       <Button
        icon={<DownloadOutlined />}
        type="primary"
        onClick={handleDownloadExcel}
        disabled={!tableData.length}
        className={`custom-btn ${tableData.length ? "custom-btn-active" : ""}`}
      >
        Download Excel
      </Button>
      </Space>
    }
    pagination={{
      pageSize: 10,
      showSizeChanger: true,
      pageSizeOptions: ["10", "25", "50", "100"],
      showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} records`,
    }}
  />
): (
          <div style={{ padding: "88px 0", textAlign: "center" }}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <Space direction="vertical" size={4}>
                  <Text
                    style={{
                      color: "#374151",
                      fontSize: 15,
                      fontWeight: 600,
                    }}
                  >
                    No report generated yet
                  </Text>
                  <Text style={{ color: "#9CA3AF", fontSize: 13 }}>
                    Click "Generate Report" to select a module and fields
                  </Text>
                </Space>
              }
            >
            </Empty>
          </div>
        )}
      </Card>

      {/* ── Generate Report Modal ── */}
      <Modal
        title={
          <Space size={10}>
            <div
              style={{
                width: 32,
                height: 32,
                background: "linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FileTextOutlined style={{ color: "#fff", fontSize: 16 }} />
            </div>
            <span style={{ fontWeight: 700, fontSize: 16, color: "#111827" }}>
              Generate Report
            </span>
          </Space>
        }
        open={modalOpen}
        onCancel={() => !generating && setModalOpen(false)}
        footer={null}
        width={720}
        maskClosable={!generating}
        style={{ top: 60 }}
        styles={{
          body: { padding: "4px 0 0" },
          header: {
            borderBottom: "1px solid #F3F4F6",
            paddingBottom: 14,
            marginBottom: 0,
          },
        }}
      >
        <div style={{ padding: "20px 24px 24px" }}>

          {/* ── Row 1: Module (left) + Date Range Type (right) ── */}
          <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
            {/* Module Select */}
            <div style={{ flex: 1 }}>
              <Text
                strong
                style={{
                  display: "block",
                  marginBottom: 7,
                  color: "#374151",
                  fontSize: 14,
                }}
              >
                Module <span style={{ color: "#EF4444" }}>*</span>
              </Text>
              <Select
                showSearch
                placeholder="Search and select a module..."
                style={{ width: "100%" }}
                size="large"
                loading={loadingModules}
                value={selectedModule}
                onChange={handleModuleChange}
                optionFilterProp="children"
                filterOption={(input, option) =>
                  option?.children?.toLowerCase().includes(input.toLowerCase())
                }
              >
                {modules.map((m) => (
                  <Option key={m} value={m}>
                    {m}
                  </Option>
                ))}
              </Select>
            </div>

            {/* Date Range Type */}
            <div style={{ flex: 1 }}>
              <Text
                strong
                style={{
                  display: "block",
                  marginBottom: 7,
                  color: "#374151",
                  fontSize: 14,
                }}
              >
                Date Range 
              </Text>
              <Select
                placeholder="Select date range..."
                style={{ width: "100%" }}
                size="large"
                value={dateType}
                onChange={(val) => {
                  setDateType(val);
                  setCustomRange(null);
                }}
              >
                {DATE_TYPE_OPTIONS.map((opt) => (
                  <Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Option>
                ))}
              </Select>
            </div>
          </div>

          {/* ── Row 2: Custom RangePicker (only when "custom" selected) ── */}
          {dateType === "custom" && (
            <div style={{ marginBottom: 20 }}>
              <Text
                strong
                style={{
                  display: "block",
                  marginBottom: 7,
                  color: "#374151",
                  fontSize: 14,
                }}
              >
                Select Date Range <span style={{ color: "#EF4444" }}>*</span>
              </Text>
              <RangePicker
                style={{ width: "100%" }}
                size="large"
                value={customRange}
                onChange={(dates) => setCustomRange(dates)}
                format="YYYY-MM-DD"
                allowClear
              />
            </div>
          )}

          {/* ── Fields Section — Two Panel ── */}
          {selectedModule && (
            <>
              <Divider style={{ margin: "0 0 16px", borderColor: "#F3F4F6" }} />
              {loadingFields ? (
                <div style={{ textAlign: "center", padding: "28px 0" }}>
                  <Spin tip="Loading fields..." />
                </div>
              ) : fieldsData ? (
                <FieldSelector
                  fieldsData={fieldsData}
                  selectedFixedFields={selectedFixedFields}
                  setSelectedFixedFields={setSelectedFixedFields}
                  selectedCustomFieldIds={selectedCustomFieldIds}
                  setSelectedCustomFieldIds={setSelectedCustomFieldIds}
                />
              ) : null}
            </>
          )}

          {/* ── Footer Buttons ── */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 20,
            }}
          >
            <Button
              size="large"
              onClick={() => setModalOpen(false)}
              disabled={generating}
              style={{ borderRadius: 9, minWidth: 90 }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              size="large"
              loading={generating}
              onClick={handleGenerate}
              className="custom-btn"
            >
              {generating ? "Generating..." : "Generate Report"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}