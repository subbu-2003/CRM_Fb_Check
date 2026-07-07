import React, { useMemo, useState, useEffect } from "react";
import {
  Button,
  Form,
  Input,
  Modal,
  DatePicker,
  Popconfirm,
  Space,
  Select,
  message,
} from "antd";
import {
  ArrowLeftOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import Main from "../../../layout/Main";
import instance from "../../../Axios";

const HolidayTemplateCreate = ({ onBack, editTemplate, isViewMode }) => {
  const industryId = Number(localStorage.getItem("industryId")) || 1;

  const [templateOptions, setTemplateOptions] = useState([]);
  const [templateId, setTemplateId] = useState(null);
  const [searchValue, setSearchValue] = useState("");
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [holidayLoading, setHolidayLoading] = useState(false);
  const [editingKey, setEditingKey] = useState(null);

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateSaving, setTemplateSaving] = useState(false);

  const [form] = Form.useForm();
  const [templateForm] = Form.useForm();

  // ─── FETCH TEMPLATES ───────────────────────────────────────────────
  const fetchTemplates = async () => {
    try {
      const res = await instance.get(`/HolidayTemplate`);
      const options = res.data.map((item) => ({
        label: item.templateName,
        value: item.holidayTemplateId,
      }));
      setTemplateOptions(options);
    } catch {
      message.error("Failed to load templates");
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  // ─── PRE-FILL ON EDIT ──────────────────────────────────────────────
  useEffect(() => {
    if (editTemplate) {
      setTemplateId(editTemplate.id);
      setTemplateName(editTemplate.templateName);
    }
  }, [editTemplate]);

  useEffect(() => {
    if (editTemplate && templateOptions.length > 0) {
      setTemplateId(editTemplate.id);
    }
  }, [templateOptions]);

  // ─── FETCH HOLIDAYS ────────────────────────────────────────────────
  const fetchHolidaysByTemplate = async (id) => {
    try {
      setLoading(true);
      const res = await instance.get(`/Holiday/template/${id}`);
      const formatted = res.data.map((item) => {
        const dateObj = dayjs(item.holidayDate);
        return {
          key: item.holidayId,
          holidayId: item.holidayId,
          date: dateObj.format("DD MMM YYYY"),
          day: dateObj.format("dddd"),
          name: item.holidayName,
        };
      });
      setHolidays(formatted);
    } catch (err) {
      console.error(err);
      message.error("Failed to load holidays");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (templateId) {
      fetchHolidaysByTemplate(templateId);
    } else {
      setHolidays([]);
    }
  }, [templateId]);

  // ─── OPEN TEMPLATE MODAL ───────────────────────────────────────────
  const handleOpenTemplateModal = () => {
    templateForm.setFieldsValue({
      templateName: templateName || "",
    });
    setTemplateModalOpen(true);
  };

  // ─── SAVE TEMPLATE (CREATE or UPDATE) ─────────────────────────────
  const handleSaveTemplate = async () => {
    try {
      const values = await templateForm.validateFields();
      const name = values.templateName.trim();
      setTemplateSaving(true);

      // ← add duplicate check here
      const isDuplicate = templateOptions.some(
        (t) =>
          t.label.toLowerCase() === name.toLowerCase() &&
          (!editTemplate || t.value !== editTemplate.id),
      );

      if (isDuplicate) {
        templateForm.setFields([
          {
            name: "templateName",
            errors: ["Template name already exists"],
          },
        ]);
        setTemplateSaving(false);
        return;
      }

      if (editTemplate) {
        const payload = {
          holidayTemplateId: editTemplate.id,
          industryId,
          templateName: name,
          year: editTemplate.year ?? new Date().getFullYear(),
          isActive: true,
          createdDate: new Date().toISOString(),
          updatedDate: new Date().toISOString(),
        };
        await instance.put(`/HolidayTemplate`, payload);
        message.success("Template updated successfully");
      } else {
        const payload = {
          holidayTemplateId: 0,
          industryId,
          templateName: name,
          year: new Date().getFullYear(),
          isActive: true,
          createdDate: new Date().toISOString(),
          updatedDate: new Date().toISOString(),
        };
        const res = await instance.post(`/HolidayTemplate`, payload);
        const newId = res.data?.holidayTemplateId ?? res.data?.id;
        if (newId) setTemplateId(newId);
        message.success("Template created successfully");
      }

      setTemplateName(name);
      await fetchTemplates();
      setTemplateModalOpen(false);
    } catch (err) {
      if (err?.errorFields) return;
      console.error(err);
      message.error("Failed to save template");
    } finally {
      setTemplateSaving(false);
    }
  };

  // ─── HOLIDAY MODAL ─────────────────────────────────────────────────
  const handleAddHoliday = () => {
    if (!templateId) {
      message.warning("Please save a template name first");
      return;
    }
    form.resetFields();
    setEditingKey(null);
    setModalOpen(true);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      if (!templateId) {
        message.warning("Please save template first");
        return;
      }
      setHolidayLoading(true);
      const holidayData = {
        holidayDate: values.date.format("YYYY-MM-DDT00:00:00"),
        holidayName: values.name,
        isOptional: true,
      };
      if (editingKey) {
        const payload = {
          holidayId: editingKey,
          industryId,
          holidayTemplateId: templateId,
          ...holidayData,
        };
        await instance.put(`/Holiday`, payload);
        message.success("Holiday updated successfully");
      } else {
        const payload = {
          industryId,
          holidayTemplateId: templateId,
          holidays: [holidayData],
        };
        await instance.post(`/Holiday`, payload);
        message.success("Holiday added successfully");
      }
      await fetchHolidaysByTemplate(templateId);
      form.resetFields();
      setModalOpen(false);
      setEditingKey(null);
    } catch (err) {
      if (err?.errorFields) return;
      console.error(err);
      message.error("Operation failed");
    } finally {
      setHolidayLoading(false);
    }
  };

  const handleEdit = (record) => {
    setEditingKey(record.key);
    form.setFieldsValue({
      date: dayjs(record.date, "DD MMM YYYY"),
      name: record.name,
    });
    setModalOpen(true);
  };

  const handleDelete = async (key) => {
    try {
      await instance.delete(`/Holiday/${key}`);
      message.success("Holiday deleted successfully");
      setHolidays((prev) => prev.filter((h) => h.key !== key));
    } catch (err) {
      console.error(err);
      message.error("Failed to delete holiday");
    }
  };

  // ─── COLUMNS ───────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      {
        title: "Date",
        dataIndex: "date",
        sorter: (a, b) =>
          dayjs(a.date, "DD MMM YYYY").unix() -
          dayjs(b.date, "DD MMM YYYY").unix(),
      },
      { title: "Day", dataIndex: "day" },
      { title: "Name", dataIndex: "name" },
      {
        title: "Action",
        render: (_, record) => (
          <Space>
            <Button
              size="small"
              className="btn-edit"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
            <Popconfirm
              title="Delete this holiday?"
              onConfirm={() => handleDelete(record.key)}
            >
              <Button size="small" icon={<DeleteOutlined />} danger />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [],
  );

  // ─── TITLE BAR ─────────────────────────────────────────────────────
  const title = (
    <div className="d-flex align-items-center gap-2">
      <button
        onClick={onBack}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          background: "none",
          border: "none",
          cursor: "pointer",
          fontSize: 14,
        }}
      >
        <ArrowLeftOutlined />
        {isViewMode
          ? "View Template"
          : editTemplate
            ? "Edit Template"
            : "Create Template"}
      </button>

      <span style={{ color: "#d9d9d9" }}>|</span>

      <div className="d-flex align-items-center gap-1">
        {isViewMode ? (
          <Select
            size="small"
            style={{ width: 180 }}
            value={templateId}
            onChange={(value) => setTemplateId(value)}
            options={templateOptions}
            placeholder="Select"
          />
        ) : (
          <div className="d-flex align-items-center gap-1">
            {templateName ? (
              <div className="d-flex align-items-center gap-1">
                <span
                  style={{
                    fontSize: 17,
                    fontWeight: 500,
                    color: "#1677ff",
                    maxWidth: 180,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={templateName}
                >
                  {templateName}
                </span>

                {!isViewMode && (
                  <EditOutlined
                    style={{ fontSize: 14, cursor: "pointer", color: "#555" }}
                    onClick={handleOpenTemplateModal}
                  />
                )}
              </div>
            ) : (
              <span style={{ fontSize: 12, color: "#aaa" }} />
            )}
          </div>
        )}
      </div>
    </div>
  );

  // ─── EXTRA ACTIONS ─────────────────────────────────────────────────
  const extraActions = !isViewMode && !editTemplate && !templateName && (
    <Button
      type="primary"
      className="custom-btn"
      onClick={handleOpenTemplateModal}
    >
      <PlusCircleOutlined /> Template Name
    </Button>
  );

  const filteredHolidays = holidays.filter(
    (item) =>
      item.name.toLowerCase().includes(searchValue.toLowerCase()) ||
      item.date.toLowerCase().includes(searchValue.toLowerCase()) ||
      item.day.toLowerCase().includes(searchValue.toLowerCase()),
  );

  return (
    <>
      <Main
        title={title}
        columns={columns}
        dataSource={filteredHolidays}
        loading={loading}
        rowKey="key"
        pagination={false}
        addButtonTitle="Holiday"
        onAddClick={handleAddHoliday}
        showSearch={true}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        extraActions={extraActions}
      />

      {/* ✅ TEMPLATE NAME MODAL */}
      <Modal
        title={editTemplate ? "Edit Template Name" : "Set Template Name"}
        open={templateModalOpen}
        onCancel={() => {
          if (!templateSaving) {
            setTemplateModalOpen(false);
            templateForm.resetFields();
          }
        }}
        maskClosable={!templateSaving}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              className="custom-btn-outline"
              onClick={() => {
                if (!templateSaving) {
                  setTemplateModalOpen(false);
                  templateForm.resetFields();
                }
              }}
              disabled={templateSaving}
              style={{ width: 80, height: 36 }}
            >
              Cancel
            </Button>
            <Button
              className="custom-btn"
              onClick={handleSaveTemplate}
              loading={templateSaving}
              style={{
                width: 80,
                height: 36,
                boxShadow: 'none',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = '#3730a3';
                e.currentTarget.style.borderColor = '#3730a3';
                e.currentTarget.style.color = '#fff';
                e.currentTarget.style.boxShadow = 'none';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = '';
                e.currentTarget.style.borderColor = '';
                e.currentTarget.style.color = '';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              Save
            </Button>
          </div>
        }
      >
        <Form form={templateForm} layout="vertical" validateTrigger={["onChange", "onBlur"]}>
          <Form.Item
            label="Template Name"
            name="templateName"
            rules={[
              { required: true, message: "Please enter template name" },
              { whitespace: true, message: "Holiday name cannot be only spaces" },  // ← ADD
              { pattern: /^[a-zA-Z0-9\s]*$/, message: "Only letters and numbers are allowed" },
              { max: 30, message: "Template name cannot exceed 30 characters" },
            ]}
          >
            <Input
              placeholder="Enter template name"
              autoFocus
              onChange={(e) => {
                const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, "");
                templateForm.setFieldsValue({ templateName: cleaned });
              }}
            />          </Form.Item>
        </Form>
      </Modal>

      {/* ✅ HOLIDAY ADD / EDIT MODAL */}
      <Modal
        title={editingKey ? "Edit Holiday" : "Add Holiday"}
        open={modalOpen}
        onCancel={() => {
          if (!holidayLoading) {
            setModalOpen(false);
            setEditingKey(null);
            form.resetFields();
          }
        }}
        maskClosable={!holidayLoading}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              className="custom-btn-outline"
              onClick={() => {
                if (!holidayLoading) {
                  setModalOpen(false);
                  setEditingKey(null);
                  form.resetFields();
                }
              }}
              disabled={holidayLoading}
              style={{ width: 80, height: 36, fontWeight: 'normal' }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              className="custom-btn"
              onClick={handleModalOk}
              loading={holidayLoading}
              style={{ width: 80, height: 36, fontWeight: 'normal' }}
            >
              {editingKey ? "Update" : "Save"}
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical">
          <div style={{ display: "flex", gap: 16 }}>
            <Form.Item
              label="Holiday Date"
              name="date"
              rules={[{ required: true, message: "Select date" }]}
              style={{ flex: 1 }}
            >
              <DatePicker style={{ width: "100%" }} format="DD MMM YYYY" disabledDate={(current) => current && current <= dayjs().startOf("day")} />
            </Form.Item>
            <Form.Item
              label="Holiday Name"
              name="name"
              rules={[
                { required: true, message: "Enter holiday name" },
                { pattern: /^[a-zA-Z\s]*$/, message: "Only letters are allowed" },
                { max: 30, message: "Holiday name cannot exceed 30 characters" },
              ]}
              style={{ flex: 1 }}
            >
              <Input />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};

export default HolidayTemplateCreate;
