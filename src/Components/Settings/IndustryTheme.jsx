import React, { useEffect, useState } from "react";
import {
  Card, Form, Input, Col, Modal, Row,
  ColorPicker, Radio, Typography, Button as Antdbutton,
} from "antd";
import { PlusOutlined, EditOutlined, PlusCircleOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import { fetchDefaultTheme } from "../../utils/fetchDefaultTheme";

const { Text } = Typography;

const FALLBACK_THEME = {
  sidebarBgColor:     "linear-gradient(90deg, #0b1d3a 0%, #11498d 100%)",
  sidebarTextColor:   "#FFFFFF",
  sidebarActiveColor: "#0B5ED7",
  sidebarHoverColor:  "#0A58CA",
  buttonBgColor:      "#0D6EFD",
  buttonTextColor:    "#FFFFFF",
  buttonHoverColor:   "#084298",
};

const IndustryTheme = () => {
  const industryId = Number(localStorage.getItem("industryId"));
  const memberId   = localStorage.getItem("employeeId");

  const [themes,                setThemes]                = useState([]);
  const [themeModalOpen,        setThemeModalOpen]        = useState(false);
  const [themeSubmitting,       setThemeSubmitting]       = useState(false);
  const [editingThemeId,        setEditingThemeId]        = useState(null);
  const [industrySelectThemeId, setIndustrySelectThemeId] = useState(null);
  const [defaultTheme,          setDefaultTheme]          = useState(FALLBACK_THEME);
  const [isReady,               setIsReady]               = useState(false); // ← single declaration

  const [themeType, setThemeType] = useState(
    () => localStorage.getItem("industryThemeType") || "default"
  );

  const [modalForm] = Form.useForm();

  /* ─── CSS helper ─────────────────────────────────────────────── */
  const applyThemeToCSS = (theme) => {
    if (!theme) return;
    const root = document.documentElement;
    root.style.setProperty("--sidebar-bg",     theme.sidebarBgColor);
    root.style.setProperty("--sidebar-text",   theme.sidebarTextColor);
    root.style.setProperty("--sidebar-active", theme.sidebarActiveColor);
    root.style.setProperty("--sidebar-hover",  theme.sidebarHoverColor);
    root.style.setProperty("--btn-bg",         theme.buttonBgColor);
    root.style.setProperty("--btn-text",       theme.buttonTextColor);
    root.style.setProperty("--btn-hover",      theme.buttonHoverColor);
  };

  const persistTheme = (theme) => {
    localStorage.setItem("industryTheme", JSON.stringify(theme));
    applyThemeToCSS(theme);
    window.dispatchEvent(new Event("theme-change"));
  };

  /* ─── FETCH default theme from API ──────────────────────────── */
  const loadDefaultTheme = async () => {
    const d = await fetchDefaultTheme(industryId);
    if (d) setDefaultTheme(d);
    return d ?? FALLBACK_THEME;
  };

  /* ─── FETCH custom themes list ───────────────────────────────── */
  const fetchIndustryThemes = async () => {
    try {
      const res  = await instance.get(`/IndustryCustomTheme/${industryId}`);
      const list = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
      setThemes(
        list.map((t) => ({
          themeId:            t.industryCustomThemeId,
          themeName:          t.industryCustomThemeName,
          isActive:           t.isActive,
          sidebarBgColor:     t.sidebarBgColor,
          sidebarTextColor:   t.sidebarTextColor,
          sidebarActiveColor: t.sidebarActiveColor,
          sidebarHoverColor:  t.sidebarHoverColor,
          buttonBgColor:      t.buttonBgColor,
          buttonTextColor:    t.buttonTextColor,
          buttonHoverColor:   t.buttonHoverColor,
        }))
      );
    } catch {
      setThemes([]);
    }
  };

  /* ─── FETCH saved type (default | custom) ────────────────────── */
/* ─── FETCH saved type ────────────────────────────────────────── */
const fetchIndustrySelectTheme = async () => {
  try {
    const res = await instance.get(`/IndustrySelectTheme/${industryId}`);
    if (!res.data) return;
    setIndustrySelectThemeId(res.data.industrySelectThemeId); // ← only need the ID
    // ✅ Don't overwrite themeType — session already has correct value from login
  } catch {
    console.warn("⚠️ No IndustrySelectTheme record found");
  }
};

  /* ─── SAVE theme type to DB ──────────────────────────────────── */
  const saveIndustryThemeType = async (type) => {
    try {
      const payload = { industryId, themeType: type, createdBy: memberId, modifiedBy: memberId };
      if (!industrySelectThemeId) {
        const res = await instance.post(`/IndustrySelectTheme`, payload);
        setIndustrySelectThemeId(res.data.industrySelectThemeId);
      } else {
        await instance.put(`/IndustrySelectTheme`, { ...payload, industrySelectThemeId });
      }
      localStorage.setItem("industryThemeType", type);
    } catch (err) {
      console.error("SAVE THEME TYPE ERROR", err);
    }
  };

  const setActiveTheme = async (themeId) => {
    if (!themeId) return;
    await instance.put(`/IndustryCustomTheme/SetActive/${industryId}/${themeId}`);
  };

  /* ─── INITIAL LOAD — single useEffect, sets isReady when done ── */
  useEffect(() => {
    if (!industryId) return;
    Promise.all([
      loadDefaultTheme(),
      fetchIndustryThemes(),
      fetchIndustrySelectTheme(),
    ]).then(() => setIsReady(true));
  }, [industryId]);

  /* ─── AUTO-APPLY — only runs after all data is fetched ─────── */
/* ─── AUTO-APPLY — runs once when data is ready ─────────────── */
useEffect(() => {
  if (!isReady) return;

  // ✅ Read directly from session — guaranteed correct value
  const sessionType  = localStorage.getItem("industryThemeType") || "default";
  const sessionTheme = JSON.parse(localStorage.getItem("industryTheme") || "null");

  if (sessionType === "custom") {
    // Use fetched themes list
    if (!themes.length) return;
    const active = themes.find((t) => t.isActive === 1) ?? themes[0];
    persistTheme(active);
  } else {
    // Only apply default if no theme saved yet
    if (!sessionTheme) {
      persistTheme(defaultTheme);
    } else {
      // Session already has theme — just re-apply CSS (no overwrite)
      applyThemeToCSS(sessionTheme);
      window.dispatchEvent(new Event("theme-change"));
    }
  }
}, [isReady]);

  /* ─── RADIO CHANGE ───────────────────────────────────────────── */
  const handleThemeTypeChange = async (e) => {
    const value = e.target.value;
    setThemeType(value);
    await saveIndustryThemeType(value);

    if (value === "default") {
      persistTheme(defaultTheme);
      showSuccessToast("Default theme restored");
    } else {
      const active = themes.find((t) => t.isActive === 1) ?? themes[0];
      if (!active) return;
      await setActiveTheme(active.themeId);
      persistTheme(active);
    }
  };

  /* ─── CREATE ─────────────────────────────────────────────────── */
  const handleCreateTheme = async (values) => {
    try {
      setThemeSubmitting(true);
      const payload = {
         industryId,
        industryCustomThemeName: values.industryCustomThemeName,
        sidebarBgColor:          values.sidebarBgColor,
        sidebarTextColor:        values.sidebarTextColor,
        sidebarActiveColor:      values.sidebarActiveColor,
        sidebarHoverColor:       values.sidebarHoverColor,
        buttonBgColor:           values.buttonBgColor,
        buttonTextColor:         values.buttonTextColor,
        buttonHoverColor:        values.buttonHoverColor,
        createdBy:               memberId,
      };
      await instance.post(`/IndustryCustomTheme/${industryId}`, payload);
      showSuccessToast("Theme created");
      modalForm.resetFields();
      setThemeModalOpen(false);
      await fetchIndustryThemes();
    } catch (error) {
  let message =
    error?.response?.data?.message || "Failed to create theme";

  message = message.replace(
    /Industry ID \d+/i,
    "this industry"
  );

  showErrorToast(message);
}    
    finally {
      setThemeSubmitting(false);
    }
  };

  /* ─── UPDATE ─────────────────────────────────────────────────── */
  const handleUpdateTheme = async (values) => {
    try {
      setThemeSubmitting(true);
      const payload = {
         industryId: Number(industryId),
        industryCustomThemeName: values.industryCustomThemeName,
        sidebarBgColor:          values.sidebarBgColor,
        sidebarTextColor:        values.sidebarTextColor,
        sidebarActiveColor:      values.sidebarActiveColor,
        sidebarHoverColor:       values.sidebarHoverColor,
        buttonBgColor:           values.buttonBgColor,
        buttonTextColor:         values.buttonTextColor,
        buttonHoverColor:        values.buttonHoverColor,
        modifiedBy:              memberId,
      };
      await instance.put(`/IndustryCustomTheme/${editingThemeId}`, payload);

      if (themeType === "custom") {
        persistTheme(payload);
      }

      showSuccessToast("Theme updated");
      setThemeModalOpen(false);
      setEditingThemeId(null);
      await fetchIndustryThemes();
    } catch (error) {
      showErrorToast("Failed to update theme");
    } finally {
      setThemeSubmitting(false);
    }
  };

  /* ─── Open modal ─────────────────────────────────────────────── */
  const handleEditActiveCustomTheme = () => {
    if (!themes.length) {
      setEditingThemeId(null);
      modalForm.resetFields();
      setThemeModalOpen(true);
      return;
    }
    const t = themes[0];
    setEditingThemeId(t.themeId);
    modalForm.setFieldsValue({
      industryCustomThemeName: t.themeName,
      sidebarBgColor:          t.sidebarBgColor,
      sidebarTextColor:        t.sidebarTextColor,
      sidebarActiveColor:      t.sidebarActiveColor,
      sidebarHoverColor:       t.sidebarHoverColor,
      buttonBgColor:           t.buttonBgColor,
      buttonTextColor:         t.buttonTextColor,
      buttonHoverColor:        t.buttonHoverColor,
    });
    setThemeModalOpen(true);
  };

  const handleModalFormFinish = (values) =>
    editingThemeId ? handleUpdateTheme(values) : handleCreateTheme(values);

  /* ─── Normalize: handle string hex and ColorPicker object ────── */
  const normalizeColor = (c) => {
    if (typeof c === "string") return c.toUpperCase();
    return c?.toHexString?.().toUpperCase() ?? c;
  };

  /* ─── UI ─────────────────────────────────────────────────────── */
  return (
    <>
      <Card title="Industry Theme Settings" style={{ margin: 24 }}>
        <Radio.Group value={themeType} onChange={handleThemeTypeChange} style={{ width: "100%" }}>
          <Row gutter={[16, 16]}>

            {/* DEFAULT */}
            <Col xs={24} md={12}>
              <Card
                style={{
                  border: themeType === "default" ? "2px solid #0d5c63" : "1px solid #d9d9d9",
                  borderRadius: 12, cursor: "pointer",
                }}
                onClick={() => themeType !== "default" && document.querySelector('input[value="default"]')?.click()}
              >
                <Radio value="default"><Text strong>Default Theme</Text></Radio>
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[
                    defaultTheme.sidebarActiveColor,
                    defaultTheme.sidebarHoverColor,
                    defaultTheme.buttonBgColor,
                    defaultTheme.buttonHoverColor,
                  ].map((c, i) => (
                    <span key={i} style={{
                      display: "inline-block", width: 28, height: 28,
                      borderRadius: 6, backgroundColor: c, border: "1px solid #ccc",
                    }} />
                  ))}
                </div>
              </Card>
            </Col>

            {/* CUSTOM */}
            <Col xs={24} md={12}>
              <Card
                style={{
                  border: themeType === "custom" ? "2px solid #0d5c63" : "1px solid #d9d9d9",
                  borderRadius: 12, cursor: "pointer",
                }}
                onClick={() => themeType !== "custom" && document.querySelector('input[value="custom"]')?.click()}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Radio value="custom"><Text strong>Custom Theme</Text></Radio>
                  <Antdbutton
                    size="small"
                    icon={themes.length ? <EditOutlined /> : <PlusCircleOutlined />}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleEditActiveCustomTheme(); }}
                  >
                    {themes.length ? "Edit" : "Create"}
                  </Antdbutton>
                </div>

                {themes.length > 0 && (
                  <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {[themes[0].sidebarBgColor, themes[0].sidebarActiveColor,
                      themes[0].buttonBgColor, themes[0].buttonHoverColor].map((c, i) => (
                      <span key={i} style={{
                        display: "inline-block", width: 28, height: 28,
                        borderRadius: 6, backgroundColor: c, border: "1px solid #ccc",
                      }} />
                    ))}
                  </div>
                )}
                {!themes.length && (
                  <Text type="secondary" style={{ marginTop: 8, display: "block" }}>
                    No custom theme yet. Click Create to add one.
                  </Text>
                )}
              </Card>
            </Col>
          </Row>
        </Radio.Group>
      </Card>

      {/* ── MODAL ─────────────────────────────────────────────────── */}
      <Modal
        title={editingThemeId ? "Edit Industry Theme" : "Add Industry Theme"}
        open={themeModalOpen}
        footer={null}
        onCancel={() => { modalForm.resetFields(); setEditingThemeId(null); setThemeModalOpen(false); }}
      >
        <Form form={modalForm} layout="vertical" onFinish={handleModalFormFinish}>

          <Form.Item label="Theme Name" name="industryCustomThemeName"
            rules={[{ required: true, message: "Theme name is required" }]}>
            <Input placeholder="Eg: Industry Theme" />
          </Form.Item>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Sidebar Background" name="sidebarBgColor" rules={[{ required: true }]}
                valuePropName="value" normalize={normalizeColor}>
                <ColorPicker format="hex" showText />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Sidebar Text" name="sidebarTextColor" rules={[{ required: true }]}
                valuePropName="value" normalize={normalizeColor}>
                <ColorPicker format="hex" showText />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Sidebar Active" name="sidebarActiveColor" rules={[{ required: true }]}
                valuePropName="value" normalize={normalizeColor}>
                <ColorPicker format="hex" showText />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Sidebar Hover" name="sidebarHoverColor" rules={[{ required: true }]}
                valuePropName="value" normalize={normalizeColor}>
                <ColorPicker format="hex" showText />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Button Background" name="buttonBgColor" rules={[{ required: true }]}
                valuePropName="value" normalize={normalizeColor}>
                <ColorPicker format="hex" showText />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Button Text" name="buttonTextColor" rules={[{ required: true }]}
                valuePropName="value" normalize={normalizeColor}>
                <ColorPicker format="hex" showText />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Button Hover" name="buttonHoverColor" rules={[{ required: true }]}
            valuePropName="value" normalize={normalizeColor}>
            <ColorPicker format="hex" showText />
          </Form.Item>

          <div style={{
            marginTop: 20, display: "flex", justifyContent: "flex-end",
            gap: 10, borderTop: "1px solid #f0f0f0", paddingTop: 12,
          }}>
            <Antdbutton type="primary" loading={themeSubmitting}
              className="btn-color" onClick={() => modalForm.submit()}>
              {editingThemeId ? "Update Theme" : "Save Theme"}
            </Antdbutton>
          </div>
        </Form>
      </Modal>
    </>
  );
};

export default IndustryTheme;