import { Modal, Form, Input, Button, Row, Col, Select, Radio } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { useEffect } from "react";

function PopupModal({
  modalState,
  onClose,
  onSubmit,
  onDelete,
  submitting,
  confirmLoading,
  title,
  fields,
  deleteMessage,
  width = 800,
}) {
  const [form] = Form.useForm();

  const isEdit = modalState.type === "edit";
  const isAdd = modalState.type === "add";
  const isDelete = modalState.type === "delete";
  const isLoading = submitting || confirmLoading;

  // ✅ FIX: moved to useEffect (IMPORTANT)
  useEffect(() => {
    if (isEdit && modalState.record) {
      form.resetFields();
      const values = {};
      fields.forEach((f) => {
        values[f.name] = modalState.record[f.name] ?? undefined;
      });
      form.setFieldsValue(values);
    } else if (isAdd) {
      form.resetFields();
    }
  }, [modalState.record, modalState.type]);

  const handleClose = () => {
    form.resetFields(); // ✅ clear form on close
    onClose();
  };

  const handleSubmit = () => {
    form
      .validateFields()
      .then((values) => {
        onSubmit(values, modalState.type);
      })
      .catch(() => {});
  };

  // ── Form Body ─────────────────────────────────────────────
  const renderFormBody = () => (
    <>
      <style>{`
        .reusable-popup-form .ant-form-item-label > label {
          font-weight: 400 !important;
          font-size: 14px !important;
          color: #595959;
        }
      `}</style>

      <Row gutter={16}>
        {fields.map((field) => (
          <Col xs={24} sm={field.colSpan || 8} key={field.name}>
            <Form.Item
              name={field.name}
              label={field.label}
              rules={
                field.rules
                  ? field.rules
                  : field.required
                    ? [
                        {
                          required: true,
                          message:
                            field.errorMessage || `Please enter ${field.label}`,
                        },
                      ]
                    : []
              }
            >
              {/* ✅ NEW: SELECT SUPPORT */}
              {field.type === "select" ? (
                <Select
                  mode={field.mode || undefined}
                  allowClear={field.allowClear ?? true}
                  showSearch={field.showSearch ?? true} // ✅ enable search
                  optionFilterProp={field.optionFilterProp || "label"} // ✅ search using label
                  filterOption={
                    field.filterOption ||
                    ((input, option) =>
                      (option?.label ?? "")
                        .toLowerCase()
                        .includes(input.toLowerCase()))
                  }
                  style={{ width: "100%" }}
                  placeholder={`Select ${field.label}`}
                  options={field.options}
                />
              ) : field.type === "radio" ? (
                <Radio.Group style={{ width: "100%" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gap: "4px 8px",
                      maxHeight: "100px",
                      overflowY: "auto",
                      paddingRight: "4px",
                    }}
                  >
                    {(field.options || []).map((opt) => (
                      <Radio
                        key={opt.value}
                        value={opt.value}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          margin: 0,
                        }}
                      >
                        {opt.label}
                      </Radio>
                    ))}
                  </div>
                </Radio.Group>
              ) : field.type === "textarea" ? (
                <Input.TextArea
                  placeholder={field.placeholder || `Enter ${field.label}`}
                  rows={field.rows || 3}
                />
              ) : (
                <Input
                  type={field.type || "text"}
                  placeholder={field.placeholder || `Enter ${field.label}`}
                  onChange={
                    field.onInputChange
                      ? (e) => {
                          const cleaned = field.onInputChange(e.target.value);
                          form.setFieldsValue({ [field.name]: cleaned });
                        }
                      : undefined
                  }
                />
              )}
            </Form.Item>
          </Col>
        ))}
      </Row>
    </>
  );

  // ── Footer ────────────────────────────────────────────────
  const FormFooter = [
    <Button
      key="cancel"
      disabled={isLoading}
      onClick={handleClose}
      style={{ width: 80, height: 35, fontWeight: "normal", marginLeft: 10 }}
    >
      Cancel
    </Button>,
    <Button
      key="submit"
      type="primary"
      className="custom-btn"
      loading={isLoading} // ✅ now works for both
      onClick={handleSubmit}
      style={{ width: 80, height: 35, fontWeight: "normal" }}
    >
      {isEdit ? "Update" : "Submit"}
    </Button>,
  ];

  return (
    <>
      {/* ── Add Modal ── */}
      <Modal
        title={`Add ${title}`}
        open={isAdd}
        onCancel={handleClose}
        footer={FormFooter}
        width={width}
        maskClosable={false}
        destroyOnHidden
        styles={{
          body: {
            maxHeight: "68vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 4,
          },
        }}
      >
        <Form
          form={form}
          layout="vertical"
          className="reusable-popup-form"
          style={{ marginTop: 16 }}
        >
          {renderFormBody()}
        </Form>
      </Modal>

      {/* ── Edit Modal ── */}
      <Modal
        title={`Edit ${title}`}
        open={isEdit}
        onCancel={handleClose}
        footer={FormFooter}
        width={width}
        maskClosable={false}
        destroyOnHidden
        styles={{
          body: {
            maxHeight: "68vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 4,
          },
        }}
      >
        <Form
          form={form}
          layout="vertical"
          className="reusable-popup-form"
          style={{ marginTop: 16 }}
        >
          {renderFormBody()}
        </Form>
      </Modal>

      {/* ── Delete Modal ── */}
      <Modal
        title={null}
        open={isDelete}
        onCancel={handleClose}
        footer={null}
        width={400}
        centered
        destroyOnHidden // ✅ FIXED
        styles={{ body: { padding: "36px 32px 28px" } }}
      >
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: "50%",
              background: "#fff1f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 18px",
            }}
          >
            <DeleteOutlined style={{ fontSize: 26, color: "#ff4d4f" }} />
          </div>

          <p
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: "#1a1a1a",
              margin: "0 0 8px",
            }}
          >
            Delete {title}?
          </p>

          <p
            style={{
              fontSize: 13,
              color: "#6b7280",
              margin: 0,
              lineHeight: 1.7,
            }}
          >
            Are you sure you want to delete{" "}
            <strong style={{ color: "#1a1a1a" }}>{deleteMessage}</strong> ? This
            action cannot be undone.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <Button
            onClick={handleClose}
            style={{
              height: 38,
              minWidth: 120,
              borderRadius: 6,
              fontSize: 13,
            }}
          >
            Cancel
          </Button>

          <Button
            danger
            type="primary"
            icon={<DeleteOutlined />}
            onClick={() => {
              onDelete();
              handleClose();
            }}
            style={{
              height: 38,
              minWidth: 120,
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default PopupModal;
