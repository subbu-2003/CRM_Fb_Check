import React, { useLayoutEffect, useState } from "react";
import { Row, Col, Input } from "antd";
import { Helmet } from "react-helmet-async";
import {
  PhoneOutlined,
  MailOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  SendOutlined,
} from "@ant-design/icons";

const { TextArea } = Input;

// ── Validators ───────────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\d{10}$/;
const NAME_RE = /^[a-zA-Z\s'-]{2,25}$/;
const USERS_RE = /^[\d\s–\-+]+$/;

const validators = {
  name: (v) =>
    !v.trim()
      ? "Name is required"
      : v.trim().length > 25
        ? "Name must be 25 characters or less"
        : !NAME_RE.test(v)
          ? "Name must contain only letters (min 2 chars)"
          : "",
  email: (v) =>
    !v.trim()
      ? "Email is required"
      : !EMAIL_RE.test(v)
        ? "Enter a valid email (e.g. you@company.com)"
        : "",
  phone: (v) =>
    !v.trim()
      ? "Phone number is required"
      : !PHONE_RE.test(v)
        ? "Enter a valid 10-digit phone number"
        : "",
  company: (v) =>
    v.trim() && v.trim().length < 2 ? "Company name is too short" : "",
  users: (v) =>
    v.trim() && !USERS_RE.test(v) ? "Enter a number or range (e.g. 10–50)" : "",
  demoTime: (v) =>
    v.trim() && v.trim().length < 3
      ? "Please enter a valid time (e.g. Mon 3 PM)"
      : "",
  message: (v) =>
    v.trim() && v.trim().length < 10
      ? "Message is too short (min 10 characters)"
      : "",
};

const REQUIRED = ["name", "email", "phone"];

// ── Field wrapper — defined OUTSIDE component to prevent remount ──
const Field = ({ field, label, required, touched, errors, children }) => (
  <div className="contact-field">
    <label className="contact-label">
      {label} {required && <span>*</span>}
    </label>
    {children}
    {touched[field] && errors[field] && (
      <div
        style={{
          color: "#ff4d4f",
          fontSize: 12,
          marginTop: 4,
          lineHeight: 1.4,
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <span>⚠</span> {errors[field]}
      </div>
    )}
  </div>
);

// ── Main Component ────────────────────────────────────────────
const LandingContact = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    users: "",
    demoTime: "",
    message: "",
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});

  useLayoutEffect(() => {
    document.body.classList.add("landing-active");
    return () => document.body.classList.remove("landing-active");
  }, []);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      setErrors((prev) => ({ ...prev, [field]: validators[field](value) }));
    }
  };

  const handleBlur = (field) => () => {
    const shouldValidate = REQUIRED.includes(field) || form[field].trim();
    if (!shouldValidate) return;
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validators[field](form[field]) }));
  };

  const handleSubmit = () => {
    const allFields = Object.keys(validators);
    const newTouched = allFields.reduce(
      (acc, f) => ({ ...acc, [f]: true }),
      {},
    );
    const newErrors = allFields.reduce(
      (acc, f) => ({ ...acc, [f]: validators[f](form[f]) }),
      {},
    );
    setTouched(newTouched);
    setErrors(newErrors);

    if (Object.values(newErrors).some(Boolean)) return;

    const { name, email, phone, company, users, demoTime, message } = form;
    const text =
      `*New Contact Request — Byposs*%0A` +
      `-----------------------------%0A` +
      `*Name:* ${name}%0A` +
      `*Email:* ${email}%0A` +
      `*Phone:* ${phone}%0A` +
      `*Company:* ${company || "N/A"}%0A` +
      `*No. of Users:* ${users || "N/A"}%0A` +
      `*Preferred Demo Time:* ${demoTime || "N/A"}%0A` +
      `*Message:* ${message || "N/A"}`;

    window.open(`https://wa.me/919344723010?text=${text}`, "_blank");
  };

  const fieldStatus = (field) =>
    touched[field] && errors[field] ? "error" : "";

  return (
    <>
      <Helmet>
        <title>Contact Byposs – Talk to Our Team</title>
        <meta
          name="description"
          content="Get in touch with Byposs for product guidance, demos, or support. Reach us by phone, email, or the contact form."
        />
        <link rel="canonical" href="https://www.byposs.com/contact" />
      </Helmet>
      <div className="bg-orbs">
        <div className="orb orb1" />
        <div className="orb orb2" />
        <div className="orb orb3" />
        <div className="orb orb4" />
        <div className="orb orb5" />
      </div>

      <div className="page-wrap">
        <section className="contact-hero">
          {/* <div className="s-eyebrow" style={{ justifyContent: "center" }}>
            Contact
          </div> */}
          <h1 className="hero-title" style={{ marginTop: -184, fontSize: 62 }}>
            Contact <span className="grad">Us</span>
          </h1>
          {/* <p className="hero-sub" style={{marginTop: -12, marginBottom: 10 }}>
            We are here to power your business growth. Reach out for product
            guidance, demos, or technical support.
          </p> */}
        </section>

        <section className="contact-body" style={{ marginTop: -148 }}>
          <div className="container">
            <Row gutter={[40, 40]} align="top">
              {/* ── INFO CARD ── */}
              <Col xs={24} md={10}>
                <div className="contact-info-card">
                  <div className="s-eyebrow">Let's Connect</div>
                  <h2 className="contact-info-title">Talk to Byposs</h2>
                  <p className="contact-info-sub">
                    Our team is ready to support your business with product
                    guidance, onboarding, and demo assistance.
                  </p>
                  <div className="contact-info-list">
                    {[
                      {
                        icon: <PhoneOutlined />,
                        label: "Phone",
                        value: "+91 93447 23010",
                      },
                      {
                        icon: <MailOutlined />,
                        label: "Email",
                        value: "team@byposs.com",
                      },
                      {
                        icon: <EnvironmentOutlined />,
                        label: "Location",
                        value: "Madurai, Tamil Nadu",
                      },
                      {
                        icon: <ClockCircleOutlined />,
                        label: "Business Hours",
                        value: "Mon – Sat: 9:30 AM – 6:30 PM",
                      },
                    ].map(({ icon, label, value }) => (
                      <div className="contact-info-row" key={label}>
                        <span className="contact-icon">{icon}</span>
                        <div>
                          <div className="contact-info-label">{label}</div>
                          <div className="contact-info-value">{value}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Col>

              {/* ── FORM CARD ── */}
              <Col xs={24} md={14}>
                <div className="contact-form-card">
                  <div className="contact-form-header">
                    <SendOutlined className="contact-form-icon" />
                    <div>
                      <div className="contact-form-title">
                        Send Us a Message
                      </div>
                      {/* <div className="contact-form-sub">
                        We'll get back to you within 24 hours
                      </div> */}
                    </div>
                  </div>

                  <Row gutter={[14, 0]}>
                    <Col xs={24} md={12}>
                      <Field
                        field="name"
                        label="Name"
                        required
                        touched={touched}
                        errors={errors}
                      >
                        <Input
                          placeholder="Your full name"
                          className="landing-input"
                          status={fieldStatus("name")}
                          value={form.name}
                          maxLength={25}
                          onChange={handleChange("name")}
                          onBlur={handleBlur("name")}
                        />
                      </Field>
                    </Col>

                    <Col xs={24} md={12}>
                      <Field
                        field="email"
                        label="Email"
                        required
                        touched={touched}
                        errors={errors}
                      >
                        <Input
                          placeholder="you@company.com"
                          className="landing-input"
                          status={fieldStatus("email")}
                          value={form.email}
                          onChange={handleChange("email")}
                          onBlur={handleBlur("email")}
                        />
                      </Field>
                    </Col>

                    <Col xs={24} md={12}>
                      <Field
                        field="phone"
                        label="Phone"
                        required
                        touched={touched}
                        errors={errors}
                      >
                        <Input
                          placeholder="10-digit mobile number"
                          className="landing-input"
                          status={fieldStatus("phone")}
                          value={form.phone}
                          maxLength={10}
                          onChange={(e) => {
                            const val = e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 10);
                            handleChange("phone")({ target: { value: val } });
                          }}
                          onBlur={handleBlur("phone")}
                        />
                      </Field>
                    </Col>

                    <Col xs={24} md={12}>
                      <Field
                        field="company"
                        label="Company Name"
                        touched={touched}
                        errors={errors}
                      >
                        <Input
                          placeholder="Your company"
                          className="landing-input"
                          status={fieldStatus("company")}
                          value={form.company}
                          onChange={handleChange("company")}
                          onBlur={handleBlur("company")}
                        />
                      </Field>
                    </Col>

                    {/* <Col xs={24} md={12}>
                      <Field
                        field="users"
                        label="Number of Users"
                        touched={touched}
                        errors={errors}
                      >
                        <Input
                          placeholder="e.g. 10–50"
                          className="landing-input"
                          status={fieldStatus("users")}
                          value={form.users}
                          onChange={handleChange("users")}
                          onBlur={handleBlur("users")}
                        />
                      </Field>
                    </Col>

                    <Col xs={24} md={12}>
                      <Field
                        field="demoTime"
                        label="Preferred Demo Time"
                        touched={touched}
                        errors={errors}
                      >
                        <Input
                          placeholder="e.g. Mon 3 PM"
                          className="landing-input"
                          status={fieldStatus("demoTime")}
                          value={form.demoTime}
                          onChange={handleChange("demoTime")}
                          onBlur={handleBlur("demoTime")}
                        />
                      </Field>
                    </Col> */}

                    <Col span={24}>
                      <Field
                        field="message"
                        label="Message"
                        touched={touched}
                        errors={errors}
                      >
                        <TextArea
                          rows={4}
                          placeholder="Tell us about your requirements..."
                          className="landing-input"
                          status={fieldStatus("message")}
                          value={form.message}
                          onChange={handleChange("message")}
                          onBlur={handleBlur("message")}
                        />
                      </Field>
                    </Col>

                    <Col span={24}>
                      <button
                        className="contact-submit-btn"
                        onClick={handleSubmit}
                      >
                        Send Message
                      </button>
                    </Col>
                  </Row>
                </div>
              </Col>
            </Row>
          </div>
        </section>
      </div>
    </>
  );
};

export default LandingContact;
