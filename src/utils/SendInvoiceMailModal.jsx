import React, { useState, useEffect } from "react";
import {
  Modal, Input, Button, Checkbox, Divider, Tag,
} from "antd";
import {
  MailOutlined, FilePdfOutlined, PaperClipOutlined, InfoCircleOutlined,
  UserOutlined, CaretDownOutlined,
} from "@ant-design/icons";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { showSuccessToast, showErrorToast } from "../utils/toastutils";
import instance from "../Axios";

// ── Quill toolbar configuration ──────────────────────────────────────
const QUILL_MODULES = {
  toolbar: [
    [{ font: ["Arial", "Georgia", "Times New Roman", "Courier New", "Verdana"] }],
    [{ size: ["small", false, "large", "huge"] }],
    ["bold", "italic", "underline", "strike"],
    [{ align: [] }],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link", "image"],
    ["clean"],
  ],
};

const QUILL_FORMATS = [
  "font", "size",
  "bold", "italic", "underline", "strike",
  "align", "list", "bullet",
  "link", "image",
];

const SendInvoiceMailModal = ({
  visible,
  onCancel,
  invoiceId,
  invoiceNumber,
  contactName,
  contactEmail,
  industryName,
  industryEmail,
  industryPhone,
  senderName,
}) => {
  const [sendTo, setSendTo] = useState(contactEmail || "");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState(
    `Invoice - ${invoiceNumber} from ${industryName}`
  );
  const [bodyHtml, setBodyHtml] = useState("");
  const [attachPdf, setAttachPdf] = useState(true);
  const [attachStatement, setAttachStatement] = useState(false);
  const [sending, setSending] = useState(false);

 const defaultBody = `<p>Dear ${contactName},</p>
<p>Please find attached the invoice <strong>${invoiceNumber}</strong>.</p>
<p>You can email us at <a href="mailto:${industryEmail}">${industryEmail}</a> or call us at ${industryPhone} for any clarifications.</p>
<p><br/></p>
<p>Regards,<br/>${senderName}<br/>${industryName}</p>`;

  useEffect(() => {
    if (visible) {
      setSendTo(contactEmail || "");
      setSubject(`Invoice - ${invoiceNumber} from ${industryName}`);
      setBodyHtml(defaultBody);
      setShowCc(false);
      setShowBcc(false);
      setCc("");
      setBcc("");
    }
  }, [visible]);

  const handleSend = async () => {
    if (!sendTo.trim()) {
      showErrorToast("Please enter a recipient email");
      return;
    }
    setSending(true);
    try {
      await instance.post("/Email/send-mail", {
        invoiceId,
        sendMail: true,
        attachPdf,
        attachCustomerStatement: attachStatement,
        email: sendTo.trim(),
        cc: cc.trim() || null,
        bcc: bcc.trim() || null,
        subject: subject.trim(),
        body: bodyHtml,
      });
      showSuccessToast("Invoice email sent successfully!");
      onCancel();
    } catch {
      showErrorToast("Failed to send email. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

        .imail-modal .ant-modal-content {
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 24px 64px rgba(0,0,0,0.13), 0 4px 16px rgba(0,0,0,0.07);
          font-family: 'DM Sans', sans-serif;
          padding: 0;
        }
        .imail-modal .ant-modal-header {
          background: #fff;
          border-bottom: none;
          padding: 22px 24px 0;
          margin-bottom: 0;
        }
        .imail-modal .ant-modal-title {
          font-family: 'DM Sans', sans-serif;
          font-weight: 600;
          font-size: 17px;
          color: #0f172a;
          letter-spacing: -0.2px;
        }
        .imail-modal .ant-modal-close {
          top: 18px;
          right: 18px;
          color: #94a3b8;
        }
        .imail-modal .ant-modal-close:hover {
          color: #475569;
          background: #f1f5f9;
          border-radius: 8px;
        }
        .imail-modal .ant-modal-body {
          padding: 0;
        }

        /* Field rows */
        .imail-field-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 24px;
          min-height: 46px;
          border-bottom: 1px solid #f1f5f9;
          transition: background 0.15s;
        }
        .imail-field-row:hover {
          background: #fafbff;
        }
        .imail-field-row:focus-within {
          background: #f8faff;
        }
        .imail-label {
          font-size: 12.5px;
          font-weight: 500;
          color: #94a3b8;
          min-width: 62px;
          text-align: right;
          letter-spacing: 0.2px;
          text-transform: uppercase;
          font-family: 'DM Mono', monospace;
        }
        .imail-field-row .ant-input {
          border: none !important;
          box-shadow: none !important;
          padding: 0 4px;
          font-size: 14px;
          color: #1e293b;
          font-family: 'DM Sans', sans-serif;
          background: transparent;
        }
        .imail-from-value {
          font-size: 14px;
          color: #334155;
          flex: 1;
          font-family: 'DM Sans', sans-serif;
        }
        .imail-from-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f0f4ff;
          border: 1px solid #dbeafe;
          border-radius: 20px;
          padding: 3px 10px 3px 6px;
          font-size: 13px;
          color: #3b5bdb;
          font-weight: 500;
        }
        .imail-from-badge .avatar {
          width: 20px; height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #4f6ef7, #7c3aed);
          display: flex; align-items: center; justify-content: center;
          font-size: 10px; color: #fff; font-weight: 700;
        }
        .imail-info-icon {
          color: #cbd5e1;
          font-size: 13px;
          margin-left: 4px;
          cursor: pointer;
        }
        .imail-info-icon:hover { color: #94a3b8; }

        /* CC / BCC toggle */
        .imail-cc-toggle {
          display: flex;
          gap: 6px;
          margin-left: auto;
          flex-shrink: 0;
        }
        .imail-cc-btn {
          font-size: 12px;
          font-weight: 600;
          color: #6366f1;
          cursor: pointer;
          padding: 2px 9px;
          border-radius: 6px;
          border: 1px solid #e0e7ff;
          background: #eef2ff;
          letter-spacing: 0.3px;
          transition: all 0.15s;
          font-family: 'DM Mono', monospace;
          user-select: none;
        }
        .imail-cc-btn:hover {
          background: #e0e7ff;
          border-color: #c7d2fe;
        }

        /* Quill editor */
        .imail-quill .ql-toolbar {
          border: none !important;
          border-bottom: 1px solid #f1f5f9 !important;
          background: #f8fafc;
          padding: 6px 16px;
        }
        .imail-quill .ql-toolbar button,
        .imail-quill .ql-toolbar .ql-picker {
          color: #64748b;
        }
          .imail-modal .ant-modal-close {
            top: 14px !important;
            right: 18px !important;
            z-index: 1000;
          }
        .imail-quill .ql-toolbar button:hover,
        .imail-quill .ql-toolbar button.ql-active {
          color: #4f6ef7;
        }
        .imail-quill .ql-toolbar .ql-stroke { stroke: currentColor; }
        .imail-quill .ql-toolbar .ql-fill { fill: currentColor; }
        .imail-quill .ql-container {
          border: none !important;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
        }
        .imail-quill .ql-editor {
          min-height: 200px;
          max-height: 280px;
          padding: 16px 24px;
          line-height: 1.75;
          color: #1e293b;
          overflow-y: auto;
        }
        .imail-quill .ql-editor p { margin: 0 0 6px; }
        .imail-quill .ql-editor a { color: #4f6ef7; }

        /* Attach rows */
        .imail-attach-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 24px;
          border-bottom: 1px solid #f1f5f9;
          background: #fff;
        }
        .imail-attach-row .ant-checkbox-wrapper {
          font-family: 'DM Sans', sans-serif;
          font-size: 13.5px;
          color: #475569;
        }
        .imail-attach-row .ant-checkbox-checked .ant-checkbox-inner {
          background: #4f6ef7;
          border-color: #4f6ef7;
        }

        /* PDF Tag */
        .imail-pdf-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #fff5f5;
          border: 1px solid #fecaca;
          border-radius: 8px;
          padding: 4px 12px;
          font-size: 12.5px;
          font-weight: 500;
          color: #dc2626;
          font-family: 'DM Mono', monospace;
          letter-spacing: 0.2px;
        }

        /* Attachments link */
        .imail-attach-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #4f6ef7;
          font-size: 13.5px;
          cursor: pointer;
          font-weight: 500;
          padding: 12px 24px;
          border-bottom: 1px solid #f1f5f9;
          font-family: 'DM Sans', sans-serif;
          transition: color 0.15s;
        }
        .imail-attach-link:hover { color: #3b5bdb; }

        /* Footer */
        .imail-footer {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 16px 24px;
          background: #f8fafc;
          border-top: 1px solid #f1f5f9;
        }
        .imail-send-btn.ant-btn {
          background: #4f6ef7 !important;
          border-color: #4f6ef7 !important;
          border-radius: 9px !important;
          font-weight: 600 !important;
          height: 38px !important;
          padding: 0 22px !important;
          font-size: 14px !important;
          font-family: 'DM Sans', sans-serif !important;
          box-shadow: 0 2px 12px rgba(79,110,247,0.25) !important;
          letter-spacing: 0.1px;
          transition: all 0.2s !important;
        }
        .imail-send-btn.ant-btn:hover {
          background: #3b5bdb !important;
          border-color: #3b5bdb !important;
          box-shadow: 0 4px 16px rgba(79,110,247,0.35) !important;
          transform: translateY(-1px);
        }
        .imail-cancel-btn.ant-btn {
          border-radius: 9px !important;
          height: 38px !important;
          font-weight: 500 !important;
          font-size: 14px !important;
          font-family: 'DM Sans', sans-serif !important;
          border-color: #e2e8f0 !important;
          color: #64748b !important;
          background: #fff !important;
        }
        .imail-cancel-btn.ant-btn:hover {
          border-color: #cbd5e1 !important;
          color: #475569 !important;
          background: #f8fafc !important;
        }

        /* Header area */
        .imail-header-area {
          padding: 20px 24px 14px;
          border-bottom: 2px solid #f1f5f9;
          background: #fff;
        }
        .imail-header-title {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: 'DM Sans', sans-serif;
        }
        .imail-header-icon {
          width: 34px; height: 34px;
          border-radius: 10px;
          background: linear-gradient(135deg, #4f6ef7, #6366f1);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 2px 8px rgba(79,110,247,0.3);
        }
        .imail-header-icon svg { color: #fff; font-size: 16px; }
        .imail-header-text h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #0f172a;
          letter-spacing: -0.2px;
        }
        .imail-header-text p {
          margin: 0;
          font-size: 12px;
          color: #94a3b8;
        }
        .imail-invoice-badge {
          margin-left: auto;
          background: #f0f4ff;
          border: 1px solid #dbeafe;
          border-radius: 8px;
          padding: 4px 10px;
          font-size: 12px;
          font-weight: 600;
          color: #3b5bdb;
          font-family: 'DM Mono', monospace;
          letter-spacing: 0.3px;
        }
      `}</style>

      <Modal
        open={visible}
        onCancel={onCancel}
        title={null}
        width={680}
        footer={null}
        destroyOnClose
        className="imail-modal"
        bodyStyle={{ maxHeight: "75vh", overflowY: "auto" }}
        closeIcon={
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
        }
      >
        {/* ── Custom Header ── */}
        <div className="imail-header-area">
          <div className="imail-header-title">
            <div className="imail-header-icon">
              <MailOutlined style={{ color: "#fff", fontSize: 16 }} />
            </div>
            <div className="imail-header-text">
              <h3>Email To {contactName}</h3>
              <p>Compose and send your invoice</p>
            </div>
            <div className="imail-invoice-badge">{invoiceNumber}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" , height: "70vh"}}>

          {/* ── From ── */}
          <div className="imail-field-row">
            <span className="imail-label">From</span>
            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8 }}>
              <span className="imail-from-badge">
                <span className="avatar">{senderName?.[0]?.toUpperCase() || "S"}</span>
                {senderName} &lt;{industryEmail}&gt;
              </span>
            </div>
            <InfoCircleOutlined className="imail-info-icon" title="Sender identity" />
          </div>

          {/* ── Send To ── */}
          <div className="imail-field-row">
            <span className="imail-label">To</span>
            <Input
              value={sendTo}
              onChange={(e) => setSendTo(e.target.value)}
              bordered={false}
              placeholder="Recipient email address"
              style={{ flex: 1, padding: "4px 0", fontSize: 14 }}
            />
            <div className="imail-cc-toggle">
              {!showCc && (
                <span className="imail-cc-btn" onClick={() => setShowCc(true)}>Cc</span>
              )}
              {!showBcc && (
                <span className="imail-cc-btn" onClick={() => setShowBcc(true)}>Bcc</span>
              )}
            </div>
          </div>

          {/* ── Cc ── */}
          {showCc && (
            <div className="imail-field-row">
              <span className="imail-label">Cc</span>
              <Input
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                bordered={false}
                placeholder="Cc email(s), comma separated"
                style={{ flex: 1, padding: "4px 0", fontSize: 14 }}
              />
            </div>
          )}

          {/* ── Bcc ── */}
          {showBcc && (
            <div className="imail-field-row">
              <span className="imail-label">Bcc</span>
              <Input
                value={bcc}
                onChange={(e) => setBcc(e.target.value)}
                bordered={false}
                placeholder="Bcc email(s), comma separated"
                style={{ flex: 1, padding: "4px 0", fontSize: 14 }}
              />
            </div>
          )}

          {/* ── Subject ── */}
          <div className="imail-field-row">
            <span className="imail-label">Subject</span>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              bordered={false}
              style={{ flex: 1, padding: "4px 0", fontSize: 14, fontWeight: 500 }}
            />
          </div>

          {/* ── Rich Text Editor ── */}
          <ReactQuill
            className="imail-quill"
            theme="snow"
            value={bodyHtml}
            onChange={setBodyHtml}
            modules={QUILL_MODULES}
            formats={QUILL_FORMATS}
          />

          {/* ── Attach Customer Statement ── */}
          {/* <div className="imail-attach-row">
            <Checkbox
              checked={attachStatement}
              onChange={(e) => setAttachStatement(e.target.checked)}
            >
              Attach Customer Statement
            </Checkbox>
          </div> */}

          {/* ── Attach Invoice PDF ── */}
          <div className="imail-attach-row">
            <Checkbox
              checked={attachPdf}
              onChange={(e) => setAttachPdf(e.target.checked)}
            >
              Attach Invoice PDF
            </Checkbox>
            {attachPdf && (
              <span className="imail-pdf-tag">
                <FilePdfOutlined />
                {invoiceNumber}.pdf
              </span>
            )}
          </div>

          {/* ── Attachments ── */}
          {/* <div className="imail-attach-link">
            <PaperClipOutlined />
            <span>Attachments</span>
            <CaretDownOutlined style={{ fontSize: 11, color: "#94a3b8" }} />
          </div> */}

          {/* ── Footer ── */}
          <div className="imail-footer">
            <Button
              type="primary"
              onClick={handleSend}
              loading={sending}
              icon={<MailOutlined />}
              // className="imail-send-btn"
              className="custom-btn"
            >
              Send Email
            </Button>
            <Button onClick={onCancel} className="imail-cancel-btn">
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default SendInvoiceMailModal;