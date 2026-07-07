import React, { useState, useEffect } from "react";
import { Button, message, Modal, Form, Input, Upload } from "antd";
import { ExclamationCircleOutlined, UploadOutlined } from "@ant-design/icons";
import instance, { BASE_URL } from "../../Axios";

const SalarySlip = () => {
    const [form] = Form.useForm();
    const [logoUrl, setLogoUrl] = useState(null);
    const [logoFile, setLogoFile] = useState(null);
    // kept in sync with form fields so the preview panel can read live values
    const [formValues, setFormValues] = useState({
        name: "",
        address: "",
        contact: "",
        websiteEmail: "",
    });

    // ── Auto-load from localStorage on mount ──
    useEffect(() => {
        const industryId = localStorage.getItem("industryId");

        if (!industryId) return;

        instance.get(`/Industry/${industryId}`)
            .then((res) => {
                const data = res.data;

                const addressParts = [
                    data.addressLine1,
                    data.addressLine2,
                    data.city,
                    data.stateOrProvince,
                    data.countryName,
                    data.postalCode,
                ].filter(Boolean);

                const loaded = {
                    name: data.industryName || "",
                    address: addressParts.join(", "),
                    contact: data.phoneNumber || data.alternatePhone || "",
                    websiteEmail: data.websiteUrl || data.email || "",
                };

                form.setFieldsValue(loaded);
                setFormValues(loaded);

                if (data.logoUrl) {
                    // Always use production Azure URL for logo files
                    const logoFull = data.logoUrl.startsWith("http")
                        ? data.logoUrl
                        : `${BASE_URL}${data.logoUrl}`;
                    setLogoUrl(logoFull);
                }
            })
            .catch((err) => console.error("Failed to fetch industry:", err));
    }, [form]);

    // ── Print / Preview ──
    const handlePreview = () => {
        const printContent = document.getElementById("salary-slip-card").innerHTML;
        const win = window.open("", "_blank");
        win.document.write(`
            <html>
                <head>
                    <title>Salary Slip</title>
                    <style>
                        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #111827; margin: 24px; }
                        table { width: 100%; border-collapse: collapse; }
                        th, td { padding: 6px 12px; }
                        img { max-height: 80px; object-fit: contain; }
                    </style>
                </head>
                <body>${printContent}</body>
            </html>
        `);
        win.document.close();
        win.focus();
        win.print();
    };

    // ── Save (called after confirm modal) ──
    const handleSave = async (values) => {
        const industryId = localStorage.getItem("industryId");
        if (!industryId) return message.error("Industry ID not found.");
        try {
            const formData = new FormData();
            formData.append("IndustryId", industryId);
            formData.append("IndustryName", values.name);
            formData.append("AddressLine1", values.address);
            formData.append("PhoneNumber", values.contact);
            formData.append("Email", values.websiteEmail);
            formData.append("IsActive", true);

            if (logoFile) {
                formData.append("LogoFile", logoFile);
            }

            await instance.put(`/Industry/${industryId}`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            message.success("Company details saved successfully!");
            window.dispatchEvent(new CustomEvent("industryUpdated"));
        } catch (err) {
            console.error("Save failed:", err);
            message.error("Failed to save. Please try again.");
        }
    };

    // ── Form submit handler — validates, then confirms, then saves ──
    const onFinish = (values) => {
        Modal.confirm({
            title: "Update Company Details?",
            icon: <ExclamationCircleOutlined style={{ color: "#faad14" }} />,
            content: (
                <span>
                    Changing company details here will also update this information
                    across <strong>all places</strong> it appears — including salary slips,
                    reports, and other documents.
                </span>
            ),
            okText: "Yes, Update",
            cancelText: "Cancel",
            okButtonProps: {
                style: { background: "#1a237e", borderColor: "#1a237e" },
            },
            onOk: () => handleSave(values),
        });
    };

    // ── Keep preview panel in sync as the user types ──
    const onValuesChange = (_, allValues) => {
        setFormValues((prev) => ({ ...prev, ...allValues }));
    };

    // ── Logo upload (manual — we just preview + stash the File object) ──
    const handleLogoChange = ({ file }) => {
        const rawFile = file.originFileObj || file;
        if (!rawFile) return;
        setLogoFile(rawFile);
        const reader = new FileReader();
        reader.onload = (ev) => setLogoUrl(ev.target.result);
        reader.readAsDataURL(rawFile);
    };

    const labelStyle = {
        fontSize: 12,
        color: "#374151",
        marginBottom: 3,
        display: "block",
        fontWeight: 400,
    };

    /* ── employee detail rows ── */
    const empRows = [
        ["Employee Name", "Bank Name"],
        ["Code", "Bank A/C No."],
        ["Designation", "IFSC Code"],
        ["Department", "Branch Name"],
        ["UAN Number", "PF Number"],
        ["Work Location", "ESIC Number"],
    ];

    return (
        <div
            style={{
                display: "flex",
                height: "100%",
                fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                fontSize: 13,
                color: "#111827",
                background: "#fff",
            }}
        >
            {/* ════════════════════════════════
          LEFT  —  Form panel
      ════════════════════════════════ */}
            <div
                style={{
                    width: 300,
                    flexShrink: 0,
                    borderRight: "1px solid #e5e7eb",
                    overflowY: "hidden",
                    padding: "14px 16px",
                    background: "#fff",
                }}
            >
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12, color: "#111827" }}>
                    Company Details
                </div>

                <Form
                    form={form}
                    layout="vertical"
                    onFinish={onFinish}
                    onValuesChange={onValuesChange}
                    requiredMark={false}
                >
                    {/* Logo */}
                    <Form.Item label={<span style={labelStyle}>Logo</span>} style={{ marginBottom: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <Upload
                                accept="image/*"
                                showUploadList={false}
                                beforeUpload={() => false}
                                onChange={handleLogoChange}
                            >
                                <Button icon={<UploadOutlined />} size="small">
                                    Choose file
                                </Button>
                            </Upload>
                            <span style={{ fontSize: 13, color: "#9ca3af" }}>
                                {logoUrl ? "File chosen" : "No file chosen"}
                            </span>
                        </div>
                        {logoUrl && (
                            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                                <img
                                    src={logoUrl}
                                    alt="preview"
                                    style={{ height: 32, objectFit: "contain", borderRadius: 4 }}
                                />
                                <span
                                    style={{ fontSize: 12, color: "#e53935", cursor: "pointer" }}
                                    onClick={() => {
                                        setLogoUrl(null);
                                        setLogoFile(null);
                                    }}
                                >
                                    Remove
                                </span>
                            </div>
                        )}
                    </Form.Item>

                    {/* Name */}
                    <Form.Item
                        name="name"
                        label="Name"
                        rules={[{ required: true, message: "Please enter company name" }]}
                        style={{ marginBottom: 8 }}
                    >
                        <Input placeholder="Company name" />
                    </Form.Item>

                    {/* Address */}
                    <Form.Item
                        name="address"
                        label="Address"
                        rules={[{ required: true, message: "Please enter address" }]}
                        style={{ marginBottom: 8 }}
                    >
                        <Input.TextArea rows={2} placeholder="Full address" />
                    </Form.Item>

                    {/* Contact */}
                    <Form.Item
                        name="contact"
                        label="Contact"
                        rules={[
                            { required: true, message: "Please enter contact number" },
                            { pattern: /^[0-9]{10}$/, message: "Enter a valid 10-digit phone number" },
                        ]}
                        style={{ marginBottom: 8 }}
                    >
                        <Input
                            placeholder="Phone number"
                            maxLength={10}
                            onChange={(e) => {
                                const digitsOnly = e.target.value.replace(/\D/g, "");
                                form.setFieldValue("contact", digitsOnly);
                                setFormValues((prev) => ({ ...prev, contact: digitsOnly }));
                            }}
                        />
                    </Form.Item>

                    {/* Website / Email */}
                    <Form.Item
                        name="websiteEmail"
                        label="Website / Email"
                        rules={[{ type: "email", message: "Enter a valid email address" }]}
                        style={{ marginBottom: 12 }}
                    >
                        <Input placeholder="email@example.com" />
                    </Form.Item>

                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        style={{
                            height: 38,
                            borderRadius: 6,
                            background: "#1a237e",
                            borderColor: "#1a237e",
                            fontWeight: 600,
                            fontSize: 13,
                        }}
                    >
                        Save Settings
                    </Button>
                </Form>
            </div>

            {/* ════════════════════════════════
          RIGHT  —  Preview panel
      ════════════════════════════════ */}
            <div
                style={{
                    flex: 1,
                    overflowY: "auto",
                    padding: "20px 24px",
                    background: "#fff",
                    position: "relative",
                }}
            >
                <div style={{ display: "flex", justifyContent: "center" }}>
                    <h3 style={{ textAlign: "center", marginBottom: 10, color: "#374151", fontSize: 15, fontWeight: 600 }}>
                        Preview
                    </h3>
                </div>

                {/* ── Salary-slip card ── */}
                <div
                    id="salary-slip-card"
                    style={{
                        border: "1px solid #e5e7eb",
                        borderRadius: 4,
                        overflow: "hidden",
                        background: "#fff",
                    }}
                >
                    {/* Company header */}
                    <div style={{ padding: "15px 24px", borderBottom: "1px solid #e5e7eb" }}>
                        {logoUrl && (
                            <div>
                                <img
                                    src={logoUrl}
                                    alt="logo"
                                    style={{ height: 104, objectFit: "contain" }}
                                />
                            </div>
                        )}
                        <div style={{ fontWeight: 700, fontSize: 17, color: "#111827", lineHeight: 1.3, marginBottom: 6 }}>
                            {formValues.name || <span style={{ color: "#d1d5db", fontWeight: 400, fontSize: 14 }}>Company Name</span>}
                        </div>
                        <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.7, whiteSpace: "pre-line" }}>
                            {formValues.address || <span style={{ color: "#e5e7eb" }}>Address line 1, Address line 2</span>}
                        </div>
                        {(formValues.contact || formValues.websiteEmail) && (
                            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                                {[formValues.contact, formValues.websiteEmail].filter(Boolean).join("  |  ")}
                            </div>
                        )}
                    </div>

                    {/* Employee Details */}
                    <div style={{ padding: "14px 20px", borderBottom: "1px solid #e5e7eb" }}>
                        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>
                            Employee Details
                        </div>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                            <tbody>
                                {empRows.map(([left, right], i) => (
                                    <tr key={i}>
                                        <td style={{ padding: "3px 0", color: "#374151", width: "22%" }}>{left}</td>
                                        <td style={{ padding: "3px 0", color: "#6b7280", width: "3%" }}>:</td>
                                        <td style={{ padding: "3px 8px 3px 0", color: "#9ca3af", width: "25%" }}>
                                            {["UAN Number", "Work Location"].includes(left) ? "-" : ""}
                                        </td>
                                        <td style={{ padding: "3px 0", color: "#374151", width: "22%" }}>{right}</td>
                                        <td style={{ padding: "3px 0", color: "#6b7280", width: "3%" }}>:</td>
                                        <td style={{ padding: "3px 0", color: "#9ca3af", width: "25%" }}>
                                            {["PF Number", "ESIC Number"].includes(right) ? "-" : ""}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Earnings / Deductions header row */}
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                        <thead>
                            <tr style={{ background: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                                <th style={{ padding: "8px 20px", textAlign: "left", fontWeight: 600, width: "40%" }}>Earnings</th>
                                <th style={{ padding: "8px 20px", textAlign: "right", fontWeight: 600, width: "10%", borderRight: "1px solid #e5e7eb" }}>Amount(Rs.)</th>
                                <th style={{ padding: "8px 20px", textAlign: "left", fontWeight: 600, width: "40%", paddingLeft: 20 }}>Deductions</th>
                                <th style={{ padding: "8px 20px", textAlign: "right", fontWeight: 600, width: "10%" }}>Amount(Rs.)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style={{ borderTop: "1px solid #e5e7eb", borderBottom: "1px solid #e5e7eb", background: "#fafafa" }}>
                                <td style={{ padding: "8px 20px", fontWeight: 600, fontSize: 12 }}>Total Gross Earnings</td>
                                <td style={{ padding: "8px 20px", textAlign: "right", fontWeight: 600, fontSize: 12, borderRight: "1px solid #e5e7eb" }}>0.00</td>
                                <td style={{ padding: "8px 20px", fontWeight: 600, fontSize: 12, paddingLeft: 20 }}>Total Deductions</td>
                                <td style={{ padding: "8px 20px", textAlign: "right", fontWeight: 600, fontSize: 12 }}>0.00</td>
                            </tr>
                            <tr style={{ height: 32, borderBottom: "1px solid #e5e7eb" }}>
                                <td colSpan={4} />
                            </tr>
                        </tbody>
                    </table>

                    {/* Total Payable Days */}
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            minHeight: "120px",
                            border: "1px solid #e5e7eb",
                            borderRadius: "4px",
                            background: "#fff",
                        }}
                    >
                        <div
                            style={{
                                width: "220px",
                                height: "100px",
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                textAlign: "center",
                                fontWeight: 600,
                                color: "#4b5563",
                                borderRight: "1px solid #e5e7eb",
                                padding: "20px",
                                boxSizing: "border-box",
                            }}
                        >
                            Total Payable Days
                        </div>

                        <div style={{ flex: 1, padding: "16px 22px" }}>
                            <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "14px" }}>
                                <tbody>
                                    <tr>
                                        <td style={{ width: "140px", padding: "6px 0", color: "#374151" }}>
                                            Worked Day
                                        </td>
                                        <td style={{ width: "20px", textAlign: "center" }}>:</td>
                                        <td style={{ width: "80px", fontWeight: 600 }}>0</td>

                                        <td style={{ width: "140px", padding: "6px 0", color: "#374151" }}>
                                            Weekly Off
                                        </td>
                                        <td style={{ width: "20px", textAlign: "center" }}>:</td>
                                        <td style={{ fontWeight: 600 }}>0</td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "6px 0", color: "#374151" }}>Holiday</td>
                                        <td style={{ textAlign: "center" }}>:</td>
                                        <td style={{ fontWeight: 600 }}>0</td>
                                    </tr>

                                    <tr>
                                        <td style={{ padding: "6px 0", color: "#374151" }}>Paid Leaves</td>
                                        <td style={{ textAlign: "center" }}>:</td>
                                        <td style={{ fontWeight: 600 }}>0</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Total Net Payable */}
                    <div
                        style={{
                            padding: "14px 20px",
                            background: "#f0fdf4",
                            borderBottom: "1px solid #dcfce7",
                        }}
                    >
                        <div style={{ fontWeight: 700, fontSize: 14, color: "#111827" }}>
                            Total Net Payable :{" "}
                            <span style={{ color: "#16a34a", fontSize: 16 }}>₹</span>
                        </div>
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 3, padding: "15px 24px" }}>
                        Total Net Payable = Gross Earnings - Total Deductions
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SalarySlip;