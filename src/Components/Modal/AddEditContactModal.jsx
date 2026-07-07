import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  Form,
  Input,
  Button,
  Row,
  Col,
  Select,
  DatePicker,
  Checkbox,
  Space,
  Dropdown,
  Menu,
  Popconfirm,
} from "antd";
import {
  EditOutlined,
  DeleteOutlined,
  EllipsisOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import ContactTypeSelect from "../Contact/ContactTypeSelect";
import LeadSourceSelect from "../leads/LeadSourceSelect";


const { Option } = Select;
const { TextArea } = Input;

/**
 * AddEditContactModal — Fully self-contained.
 *
 * Parent only needs:
 *   visible, onCancel, onSuccess, editingContact, industryId, prefillData
 */
const AddEditContactModal = ({
  visible,
  onCancel,
  onSuccess,
  editingContact = null,
  industryId,
  prefillData = null,
  lockContactType = null,
}) => {
  /* ── FORMS ── */
  const [form] = Form.useForm();
  const [contactTypeForm] = Form.useForm();
  const [leadSourceForm] = Form.useForm();

  /* ── REFERENCE DATA ── */
  const [formFields, setFormFields] = useState({ basicFields: [], dynamicFields: [] });
  const [dataTypes, setDataTypes] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);

  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState("");
  const [pincodeAddressOptions, setPincodeAddressOptions] = useState([]);

  const [contactTypes, setContactTypes] = useState([]);
  const [leadSources, setLeadSources] = useState([]);

  /* ── CONTACT TYPE SUB-MODAL ── */
  const [contactTypeModalVisible, setContactTypeModalVisible] = useState(false);
  const [editingContactType, setEditingContactType] = useState(null);
  const [contactTypeLoading, setContactTypeLoading] = useState(false);

  /* ── LEAD SOURCE SUB-MODAL ── */
  const [leadSourceModalVisible, setLeadSourceModalVisible] = useState(false);
  const [editingLeadSource, setEditingLeadSource] = useState(null);
  const [leadSourceLoading, setLeadSourceLoading] = useState(false);

  /* ── VALIDATION ── */
  const [validating, setValidating] = useState({ email: false, phone: false });
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [emailChecked, setEmailChecked] = useState(false);
  const [phoneChecked, setPhoneChecked] = useState(false);

  /* ── DEBOUNCE REFS ── */
  const emailDebounceRef = useRef(null);
  const phoneDebounceRef = useRef(null);

  /* ── UI ── */
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  const isEditMode = Boolean(editingContact);

  /* ══════════════════════════════════════════
     DATA FETCHING
  ══════════════════════════════════════════ */

  const fetchFormFields = async () => {
    try {
      const res = await instance.get(`/ContactFormField/GetByIndustryId/${industryId}`);
      setFormFields(res.data || { basicFields: [], dynamicFields: [] });
    } catch (err) {
      console.error("Failed to fetch form fields", err);
    }
  };

  const fetchDataTypes = async () => {
    try {
      const res = await instance.get("/DataType");
      setDataTypes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch data types", err);
    }
  };

  const fetchCountries = async () => {
    try {
      const res = await instance.get("/Country");
      setCountries(res.data || []);
    } catch {
      showErrorToast("Failed to load countries");
    }
  };

  const fetchStatesByCountry = async (countryId) => {
    try {
      const res = await instance.get(`/State/by-country/${countryId}`);
      setStates(res.data || []);
    } catch {
      showErrorToast("Failed to load states");
    }
  };

  const fetchCitiesByState = async (stateId) => {
    try {
      const res = await instance.get(`/StateCity/by-state/${stateId}`);
      setCities(res.data || []);
    } catch {
      showErrorToast("Failed to load cities");
    }
  };

  const fetchPincodeDetails = async (pincode) => {
    if (!pincode || pincode.length !== 6) return;
    try {
      setPincodeLoading(true);
      setPincodeError("");
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      const data = await res.json();
      if (data?.[0]?.Status !== "Success" || !data[0].PostOffice?.length) {
        setPincodeError("Invalid pincode — no location data found.");
        return;
      }

      const postOffices = data[0].PostOffice;
      const preferred = postOffices.find((p) => p.DeliveryStatus === "Delivery") || postOffices[0];

      const matchedCountry = countries.find((c) =>
        c.countryName?.toLowerCase().includes(preferred.Country.toLowerCase())
      );
      if (matchedCountry) {
        form.setFieldsValue({ CountryId: matchedCountry.countryId, StateId: null, CityId: null });
        const stateRes = await instance.get(`/State/by-country/${matchedCountry.countryId}`);
        const stateList = stateRes.data || [];
        setStates(stateList);

        const matchedState = stateList.find((s) =>
          s.stateName?.toLowerCase().includes(preferred.State.toLowerCase())
        );
        if (matchedState) {
          form.setFieldsValue({ StateId: matchedState.stateId, CityId: null });
          const cityRes = await instance.get(`/StateCity/by-state/${matchedState.stateId}`);
          const cityList = cityRes.data || [];
          setCities(cityList);

          const matchedCity = cityList.find((c) =>
            c.cityName?.toLowerCase().includes(preferred.District.toLowerCase())
          );
          if (matchedCity) form.setFieldsValue({ CityId: matchedCity.cityId });
        }
      }
      setPincodeAddressOptions(postOffices.map((p) => p.Name));
    } catch {
      setPincodeError("Failed to fetch pincode details.");
    } finally {
      setPincodeLoading(false);
    }
  };

  const fetchContactTypes = async () => {
    try {
      const res = await instance.get(`/ContactType/by-industry/${industryId}`);
      const data = res.data || [];
      setContactTypes(data);
      return data;
    } catch {
      showErrorToast("Failed to load contact types");
      return [];
    }
  };

  const fetchLeadSources = async () => {
    try {
      const res = await instance.get(`/LeadSource?industryId=${industryId}`);
      setLeadSources(res.data || []);
    } catch {
      // showErrorToast("Failed to load lead sources");
    }
  };

  /* ══════════════════════════════════════════
     INIT ON OPEN
  ══════════════════════════════════════════ */

  useEffect(() => {
  if (!visible) return;

  resetValidation();
  setShowMoreFields(false);
  setStates([]);
  setCities([]);

  // ✅ Reset synchronously BEFORE any async work
  if (!isEditMode) {
    form.resetFields();
    setPincodeError("");           // ✅ add
    setPincodeAddressOptions([]);  // ✅ add
    if (prefillData) form.setFieldsValue(prefillData);
  }

  const init = async () => {
    const results = await Promise.all([
      fetchFormFields(),
      fetchDataTypes(),
      fetchCountries(),
      fetchContactTypes(),
      fetchLeadSources(),
    ]);

    const fetchedContactTypes = results[3];

    // ✅ Only set the locked contact type after fetch — no resetFields here
    if (!isEditMode && lockContactType && fetchedContactTypes?.length > 0) {
      const matched = fetchedContactTypes.find(
        (ct) => ct.typeName?.toLowerCase() === lockContactType.toLowerCase()
      );
      if (matched) form.setFieldsValue({ contactTypeId: matched.contactTypeId });
    } else if (isEditMode && editingContact) {
      populateEditForm(editingContact);
    }
  };

  init();
}, [visible]);

  /* After contactTypes loads, auto-set locked type */
  useEffect(() => {
    if (!visible || isEditMode || !lockContactType || contactTypes.length === 0)
      return;

    const matched = contactTypes.find(
      (ct) => ct.typeName?.toLowerCase() === lockContactType.toLowerCase()
    );
    if (matched) {
      form.setFieldsValue({ contactTypeId: matched.contactTypeId });
    }
  }, [contactTypes, visible]);

  const populateEditForm = async (record) => {
    if (record.countryId) await fetchStatesByCountry(record.countryId);
    if (record.stateId) await fetchCitiesByState(record.stateId);

    if (record.area) {
      setPincodeAddressOptions([record.area]);
    }

    const formValues = {
      contactTypeId: record.contactTypeId,
      name: record.name,
      companyName: record.companyName,
      billingAddress: record.billingAddress,
      email: record.email,
      phoneNumber: record.phoneNumber,
      CountryId: record.countryId,
      StateId: record.stateId,
      CityId: record.cityId,
      pincode: record.pincode,
      leadSourceId: record.leadSourceId,
      area: record.area || undefined,   // ✅ add this
    };

    if (Array.isArray(record.fields)) {
      record.fields.forEach((field) => {
        const fieldDef = formFields.dynamicFields?.find(
          (f) => f.contactFieldId === field.contactFieldId
        );
        if (!fieldDef) return;
        formValues[fieldDef.fieldCode] =
          fieldDef.dataTypeId === 12 && field.fieldValue
            ? dayjs(field.fieldValue)
            : field.fieldValue;
      });
    }

    form.setFieldsValue(formValues);
  };

  /* ══════════════════════════════════════════
     CONTACT TYPE SUB-MODAL CRUD
  ══════════════════════════════════════════ */

  const handleSaveContactType = async () => {
    setContactTypeLoading(true);
    try {
      const values = await contactTypeForm.validateFields();
      if (editingContactType) {
        await instance.put(`/ContactType/${editingContactType.contactTypeId}`, {
          contactTypeId: editingContactType.contactTypeId,
          contactTypeName: values.contactTypeName,
          industryId,
        });
        showSuccessToast("Contact type updated");
      } else {
        await instance.post("/ContactType", { contactTypeName: values.contactTypeName, industryId });
        showSuccessToast("Contact type added");
      }
      await fetchContactTypes();
      setContactTypeModalVisible(false);
      contactTypeForm.resetFields();
      setEditingContactType(null);
    } catch (err) {
      showErrorToast(err.response?.data?.message || "Failed to save contact type");
    } finally {
      setContactTypeLoading(false);
    }
  };

  const handleEditContactType = async (id) => {
    try {
      const res = await instance.get(`/ContactType/${id}`);
      setEditingContactType(res.data);
      contactTypeForm.setFieldsValue({ contactTypeName: res.data.contactTypeName });
      setContactTypeModalVisible(true);
    } catch {
      showErrorToast("Failed to load contact type");
    }
  };

  const handleDeleteContactType = async (id) => {
    try {
      await instance.delete(`/ContactType/${id}`);
      showSuccessToast("Contact type deleted");
      if (form.getFieldValue("contactTypeId") === id) {
        form.setFieldsValue({ contactTypeId: undefined });
      }
      await fetchContactTypes();
    } catch {
      showErrorToast("Failed to delete contact type");
    }
  };

  /* ══════════════════════════════════════════
     LEAD SOURCE SUB-MODAL CRUD
  ══════════════════════════════════════════ */

  const handleSaveLeadSource = async () => {
    setLeadSourceLoading(true);
    try {
      const values = await leadSourceForm.validateFields();
      if (editingLeadSource) {
        await instance.put(`/LeadSource/${editingLeadSource.leadSourceId}`, {
          leadSourceId: editingLeadSource.leadSourceId,
          sourceName: values.sourceName,
          industryId,
        });
        showSuccessToast("Source updated");
      } else {
        await instance.post("/LeadSource", { sourceName: values.sourceName, industryId });
        showSuccessToast("Source added");
      }
      await fetchLeadSources();
      setLeadSourceModalVisible(false);
      leadSourceForm.resetFields();
      setEditingLeadSource(null);
    } catch (err) {
      showErrorToast(err.response?.data?.message || "Failed to save source");
    } finally {
      setLeadSourceLoading(false);
    }
  };

  const handleEditLeadSource = async (id) => {
    try {
      const res = await instance.get(`/LeadSource/${id}`);
      setEditingLeadSource(res.data);
      leadSourceForm.setFieldsValue({ sourceName: res.data.sourceName });
      setLeadSourceModalVisible(true);
    } catch {
      showErrorToast("Failed to load source");
    }
  };

  const handleDeleteLeadSource = async (id) => {
    try {
      await instance.delete(`/LeadSource/${id}`);
      showSuccessToast("Source deleted");
      if (form.getFieldValue("leadSourceId") === id) {
        form.setFieldsValue({ leadSourceId: undefined });
      }
      await fetchLeadSources();
    } catch {
      showErrorToast("Failed to delete source");
    }
  };

  /* ══════════════════════════════════════════
     VALIDATION
  ══════════════════════════════════════════ */

  const resetValidation = () => {
    setEmailError("");
    setPhoneError("");
    setEmailChecked(false);
    setPhoneChecked(false);
    setValidating({ email: false, phone: false });
    clearTimeout(emailDebounceRef.current);
    clearTimeout(phoneDebounceRef.current);
  };

  const validateEmailUnique = async (email) => {
  if (!email) return;

  setValidating((prev) => ({ ...prev, email: true }));
  setEmailChecked(false);

  try {
    const res = await instance.get(
      `/Contact/by-supplier/${industryId}/${lockContactType}`
    );

    const contacts = res.data?.data || res.data || [];

    const exists = contacts.some((item) => {
      const existingEmail =
        item.contact?.email?.toLowerCase().trim() ||
        item.email?.toLowerCase().trim();

      if (
        editingContact &&
        (item.contact?.contactId === editingContact.contactId ||
          item.contactId === editingContact.contactId)
      ) {
        return false;
      }

      return existingEmail === email.toLowerCase().trim();
    });

    if (exists) {
      setEmailError("This email is already registered");
      setEmailChecked(false);

      form.setFields([
        {
          name: "email",
          errors: ["This email is already registered"],
        },
      ]);
    } else {
      setEmailError("");
      setEmailChecked(true);
    }
  } catch (err) {
    console.error("Email validation failed", err);
  } finally {
    setValidating((prev) => ({ ...prev, email: false }));
  }
};

  const validatePhoneUnique = async (phone) => {
  if (!phone) return;

  setValidating((prev) => ({ ...prev, phone: true }));
  setPhoneChecked(false);

  try {
    const res = await instance.get(
      `/Contact/by-supplier/${industryId}/${lockContactType}`
    );

    const contacts = res.data?.data || res.data || [];

    const exists = contacts.some((item) => {
      const existingPhone =
        item.contact?.phoneNumber?.trim() ||
        item.phoneNumber?.trim();

      if (
        editingContact &&
        (item.contact?.contactId === editingContact.contactId ||
          item.contactId === editingContact.contactId)
      ) {
        return false;
      }

      return existingPhone === phone.trim();
    });

    if (exists) {
      setPhoneError("This phone number is already registered");
      setPhoneChecked(false);

      form.setFields([
        {
          name: "phoneNumber",
          errors: ["This phone number is already registered"],
        },
      ]);
    } else {
      setPhoneError("");
      setPhoneChecked(true);
    }
  } catch (err) {
    console.error("Phone validation failed", err);
  } finally {
    setValidating((prev) => ({ ...prev, phone: false }));
  }
};

  /* ══════════════════════════════════════════
     DYNAMIC FIELD RENDERER
  ══════════════════════════════════════════ */

  const renderDynamicField = (field) => {
    const dataType = dataTypes.find((dt) => dt.dataTypeId === field.dataTypeId);
    const typeCode = dataType?.dataTypeCode;
    const label = field.fieldName || field.fieldCode;

    switch (typeCode) {
      case "SINGLE_TEXT":
      case "ALPHABETS":
      case "ALPHANUMERIC":
      case "PAN":
        return <Input placeholder={`Enter ${label}`} />;
      case "NUMBER":
      case "PRICE":
      case "PINCODE":
        return <Input type="number" placeholder={`Enter ${label}`} />;
      case "EMAIL":
        return <Input type="email" placeholder={`Enter ${label}`} />;
      case "PHONE":
        return <Input placeholder={`Enter ${label}`} maxLength={10} />;
      case "URL":
        return <Input type="url" placeholder={`Enter ${label}`} />;
      case "TEXTAREA":
        return <TextArea rows={3} placeholder={`Enter ${label}`} />;
      case "DATE":
        return (
          <DatePicker
            format="YYYY-MM-DD"
            style={{ width: "100%" }}
            placeholder={`Select ${label}`}
          />
        );
      case "DROPDOWN":
        return (
          <Select placeholder={`Select ${label}`}>
            {field.options?.map((opt, idx) => (
              <Option key={idx} value={String(opt.value)}>
                {opt.label}
              </Option>
            ))}
          </Select>
        );
      default:
        return <Input placeholder={`Enter ${label}`} />;
    }
  };

  const getMandatoryDynamicFields = () =>
    formFields.dynamicFields?.filter((f) => f.isRequired) || [];

  const getOptionalDynamicFields = () =>
    formFields.dynamicFields?.filter((f) => !f.isRequired) || [];

  /* ══════════════════════════════════════════
     REUSABLE: Option row with Edit/Delete menu
  ══════════════════════════════════════════ */

  const renderOptionWithActions = (item, idKey, labelKey, onEdit, onDelete) => {
    const menu = (
      <Menu>
        <Menu.Item key="edit" icon={<EditOutlined />} onClick={() => onEdit(item[idKey])}>
          Edit
        </Menu.Item>
        <Menu.Item key="delete" danger>
          <Popconfirm
            title="Are you sure?"
            onConfirm={() => onDelete(item[idKey])}
            okText="Yes"
            cancelText="No"
          >
            <span>
              <DeleteOutlined /> Delete
            </span>
          </Popconfirm>
        </Menu.Item>
      </Menu>
    );

    return (
      <Option key={item[idKey]} value={item[idKey]} label={item[labelKey]}>
        <Space style={{ justifyContent: "space-between", width: "100%" }}>
          {item[labelKey]}
          <Dropdown overlay={menu} trigger={["click"]}>
            <EllipsisOutlined onClick={(e) => e.stopPropagation()} />
          </Dropdown>
        </Space>
      </Option>
    );
  };

  /* ══════════════════════════════════════════
     MAIN FORM SUBMIT
  ══════════════════════════════════════════ */

  const onFinish = async (values) => {
    setSaveLoading(true);
    try {
      let resolvedContactTypeId = values.contactTypeId;
      if (lockContactType && contactTypes.length > 0) {
        const matched = contactTypes.find(
          (ct) => ct.typeName?.toLowerCase() === lockContactType.toLowerCase()
        );
        if (matched) resolvedContactTypeId = matched.contactTypeId;
      }

      const payload = {
        industryId,
        leadId: editingContact?.leadId ?? null,
        contactTypeId: resolvedContactTypeId,
        name: values.name || "",
        companyName: values.companyName || "",
        billingAddress: values.billingAddress || "",
        email: values.email || "",
        phoneNumber: values.phoneNumber || "",
        city: values.CityId ? String(values.CityId) : "",
        state: values.StateId ? String(values.StateId) : "",
        country: values.CountryId ? String(values.CountryId) : "",
        pincode: values.pincode || "",
        leadSourceId: values.leadSourceId ? Number(values.leadSourceId) : 0,
        fields: [],
      };

      if (formFields.dynamicFields?.length > 0) {
        payload.fields = formFields.dynamicFields
          .filter((f) => {
            const v = values[f.fieldCode];
            return v !== null && v !== undefined && v !== "";
          })
          .map((f) => {
            let v = values[f.fieldCode];
            if (f.dataTypeId === 12 && v) v = dayjs(v).format("YYYY-MM-DD");
            return { contactFieldId: f.contactFieldId, fieldValue: String(v) };
          });
      }

      let savedData;
      if (isEditMode) {
        const res = await instance.put(`/ContactDynamic/${editingContact.contactId}`, payload);
        savedData = res.data;
        showSuccessToast("Contact updated successfully");
      } else {
        const res = await instance.post("/ContactDynamic", payload);
        savedData = res.data;
        showSuccessToast("Contact added successfully");
      }

      handleClose();
      onSuccess?.({ ...payload, contactId: savedData?.contactId || savedData?.id });
    } catch (error) {
      console.error("Error saving contact:", error);
      let msg = "An error occurred";
      const d = error.response?.data;
      if (d) {
        if (typeof d === "string") msg = d;
        else if (d.title) msg = d.title;
        else if (d.message) msg = d.message;
        else if (d.errors)
          msg = Object.entries(d.errors)
            .map(([f, m]) => `${f}: ${Array.isArray(m) ? m.join(", ") : m}`)
            .join("\n");
        else msg = JSON.stringify(d);
      }
      showErrorToast(msg);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleClose = () => {
    form.resetFields();
    resetValidation();
    setShowMoreFields(false);
    setStates([]);
    setCities([]);
    setPincodeError("");           // ✅ add
    setPincodeAddressOptions([]);  // ✅ add
    onCancel();
  };

  /* ══════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════ */

  return (
    <>
      {/* ─── MAIN MODAL ─── */}
      <Modal
       title={isEditMode 
  ? `Edit ${lockContactType || "Contact"}` 
  : `Add ${lockContactType || "Contact"}`}
        open={visible}
        onCancel={handleClose}
        maskClosable={false}
        keyboard={false}
        width={900}
        destroyOnClose
        footer={[
          <Button key="cancel" onClick={handleClose}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            htmlType="submit"
            form="addEditContactForm"
            className="custom-btn"
            loading={saveLoading}
          >
            {isEditMode ? `Update ${lockContactType || "Contact"}` : `Add ${lockContactType || "Contact"}`}
          </Button>,
        ]}
      >
        <Form
          id="addEditContactForm"
          form={form}
          layout="vertical"
          onFinish={onFinish}
        >
          <Row gutter={[16, 0]}>

            {/* Name */}
            <Col xs={24} md={8}>
              <Form.Item
                name="name"
                label="Name"
                rules={[
                  { required: true, message: "Please enter name" },
                  { min: 2, message: "Minimum 2 characters" },
                ]}
              >
                <Input placeholder="Full name" />
              </Form.Item>
            </Col>

            {/* Contact Type — hide when locked */}
            {!lockContactType && (
              <Col xs={24} md={8}>
                <Form.Item
                  name="contactTypeId"
                  label="Contact Type"
                  rules={[{ required: true, message: "Please select contact type" }]}
                >
                  <ContactTypeSelect
                    value={form.getFieldValue("contactTypeId")}
                    onChange={(val) => form.setFieldsValue({ contactTypeId: val })}
                    industryId={industryId}
                    disabled={!!lockContactType}
                    hidePlusButton={!!lockContactType}
                    existingTypes={contactTypes}
                  />
                </Form.Item>
              </Col>
            )}

            {/* Company */}
            <Col xs={24} md={8}>
              <Form.Item name="companyName" label="Company Name">
                <Input placeholder="Company name" />
              </Form.Item>
            </Col>

            {/* Phone */}
            <Col xs={24} md={8}>
              <Form.Item
                name="phoneNumber"
                label="Phone Number"
                rules={[
                  { required: true, message: "Please enter phone number" },
                  { pattern: /^[0-9]{10}$/, message: "Enter valid 10-digit phone" },
                ]}
                validateStatus={
                  validating.phone
                    ? "validating"
                    : phoneError
                    ? "error"
                    : phoneChecked
                    ? "success"
                    : ""
                }
                hasFeedback={validating.phone || phoneChecked}
              >
                <Input
                  placeholder="1234567890"
                  maxLength={10}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, ""); // strip spaces & non-digits
                    form.setFieldValue("phoneNumber", val);         // force clean value into form
                    setPhoneChecked(false);
                    setPhoneError("");
                    clearTimeout(phoneDebounceRef.current);
                    if (val && val.length === 10) {
                      phoneDebounceRef.current = setTimeout(() => {
                        validatePhoneUnique(val);
                      }, 600);
                    }
                  }}
                />
              </Form.Item>
            </Col>

            {/* Email */}
            <Col xs={24} md={8}>
  <Form.Item
    name="email"
    label="Email"
    validateStatus={
      validating.email
        ? "validating"
        : emailError
        ? "error"
        : emailChecked
        ? "success"
        : ""
    }
    hasFeedback={validating.email || emailChecked}
  >
    <Input
  placeholder="example@gmail.com"
  onChange={(e) => {
    const val = e.target.value;
    setEmailChecked(false);
    setEmailError("");
    clearTimeout(emailDebounceRef.current);
    if (val) {
      emailDebounceRef.current = setTimeout(() => {
        validateEmailUnique(val);
      }, 800); // waits 800ms after user stops typing
    }
  }}
/>
  </Form.Item>
</Col>

            {/* Country */}
            <Col xs={24} md={8}>
              <Form.Item name="CountryId" label="Country">
                <Select
                  placeholder="Select Country"
                  showSearch
                  allowClear
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    option?.children?.toLowerCase().includes(input.toLowerCase())
                  }
                  onChange={(value) => {
                    form.setFieldsValue({ CountryId: value, StateId: null, CityId: null });
                    setStates([]);
                    setCities([]);
                    if (value) fetchStatesByCountry(value);
                  }}
                >
                  {countries.map((c) => (
                    <Select.Option key={c.countryId} value={c.countryId}>
                      {c.countryName}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* State */}
            <Col xs={24} md={8}>
              <Form.Item name="StateId" label="State">
                <Select
                  placeholder="Select State"
                  showSearch
                  allowClear
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    option?.children?.toLowerCase().includes(input.toLowerCase())
                  }
                  onChange={(value) => {
                    form.setFieldsValue({ StateId: value, CityId: null });
                    setCities([]);
                    if (value) fetchCitiesByState(value);
                  }}
                >
                  {states.map((s) => (
                    <Select.Option key={s.stateId} value={s.stateId}>
                      {s.stateName}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* City */}
            <Col xs={24} md={8}>
              <Form.Item name="CityId" label="City">
                <Select
                  placeholder="Select City"
                  showSearch
                  allowClear
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    option?.children?.toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {cities.map((c) => (
                    <Select.Option key={c.cityId} value={c.cityId}>
                      {c.cityName}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* Billing Address */}
            <Col xs={24} md={8}>
              <Form.Item name="billingAddress" label="Billing Address">
                <Input.TextArea rows={3} placeholder="Enter full billing address" />
              </Form.Item>
            </Col>

            {/* Pincode */}
            {/* Pincode */}
            <Col xs={24} md={8}>
              <Form.Item name="pincode" label="Pincode">
                <Input
                  placeholder="Enter 6-digit pincode"
                  maxLength={6}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.length === 6) {
                      fetchPincodeDetails(val);
                    } else {
                      setPincodeError("");
                      setPincodeAddressOptions([]);
                      setStates([]);
                      setCities([]);
                      form.setFieldsValue({ CountryId: null, StateId: null, CityId: null, area: null, billingAddress: "" });
                    }
                  }}
                />
              </Form.Item>
              <p style={{ fontSize: 12, color: "#888", marginTop: -12, marginBottom: 8 }}>
                Enter a valid 6-digit pincode — City, State, Country & Area will be filled automatically.
              </p>
              {pincodeLoading && (
                <p style={{ fontSize: 12, color: "#1677ff", marginTop: -4, marginBottom: 8 }}>
                  ⏳ Fetching location details...
                </p>
              )}
              {!pincodeLoading && pincodeError && (
                <p style={{ fontSize: 12, color: "#ff4d4f", marginTop: -4, marginBottom: 8 }}>
                  ❌ {pincodeError}
                </p>
              )}
              {!pincodeLoading && pincodeAddressOptions.length > 0 && (
                <p style={{ fontSize: 12, color: "#52c41a", marginTop: -4, marginBottom: 8 }}>
                  ✓ City, State & Country auto-filled — select your area below.
                </p>
              )}
            </Col>

            {/* Area / Address Dropdown */}
            <Col xs={24} md={8}>
              <Form.Item name="area" label="Select Area / Billing Address">
                <Select
                  placeholder="Select area from pincode"
                  showSearch
                  allowClear
                  filterOption={(input, option) =>
                    option?.children?.toLowerCase().includes(input.toLowerCase())
                  }
                  onChange={(val) => {
                    form.setFieldsValue({ area: val, billingAddress: val });
                  }}
                  onClear={() => form.setFieldsValue({ area: null, billingAddress: "" })}
                >
                  {pincodeAddressOptions.map((name, idx) => (
                    <Option key={idx} value={name}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
              {pincodeAddressOptions.length > 0 && (
                <p style={{ fontSize: 12, color: "#52c41a", marginTop: -12, marginBottom: 8 }}>
                  ✓ Areas auto-fetched from pincode — please select one.
                </p>
              )}
            </Col>
          </Row>

          {/* Mandatory dynamic fields */}
          {getMandatoryDynamicFields().length > 0 && (
            <>
              <div style={{ fontWeight: 600, margin: "16px 0 8px" }}>
                Additional Required Fields
              </div>
              <Row gutter={[16, 0]}>
                {getMandatoryDynamicFields().map((field) => (
                  <Col xs={24} md={8} key={field.contactFieldId}>
                    <Form.Item
                      name={field.fieldCode}
                      label={field.fieldName}
                      rules={[{ required: true, message: `Please enter ${field.fieldName}` }]}
                    >
                      {renderDynamicField(field)}
                    </Form.Item>
                  </Col>
                ))}
              </Row>
            </>
          )}

          {/* Optional dynamic fields */}
          {getOptionalDynamicFields().length > 0 && (
            <>
              <Row style={{ marginTop: 16 }}>
                <Col span={24}>
                  <Checkbox
                    checked={showMoreFields}
                    onChange={(e) => setShowMoreFields(e.target.checked)}
                  >
                    {isEditMode ? "Edit Additional Info" : "Add Additional Info"}
                  </Checkbox>
                </Col>
              </Row>
              {showMoreFields && (
                <>
                  <div style={{ fontWeight: 600, margin: "12px 0 8px" }}>
                    Optional Information
                  </div>
                  <Row gutter={[16, 0]}>
                    {getOptionalDynamicFields().map((field) => (
                      <Col xs={24} md={8} key={field.contactFieldId}>
                        <Form.Item name={field.fieldCode} label={field.fieldName}>
                          {renderDynamicField(field)}
                        </Form.Item>
                      </Col>
                    ))}
                  </Row>
                </>
              )}
            </>
          )}
        </Form>
      </Modal>

      {/* ─── CONTACT TYPE SUB-MODAL ─── */}
      <Modal
        title={editingContactType ? "Edit Contact Type" : "Add Contact Type"}
        open={contactTypeModalVisible}
        onCancel={() => {
          setContactTypeModalVisible(false);
          contactTypeForm.resetFields();
          setEditingContactType(null);
        }}
        onOk={handleSaveContactType}
        confirmLoading={contactTypeLoading}
        okText={editingContactType ? "Update" : "Add"}
        okButtonProps={{ className: "custom-btn" }}
      >
        <Form layout="vertical" form={contactTypeForm}>
          <Form.Item
            name="contactTypeName"
            label="Contact Type Name"
            rules={[{ required: true, message: "Please enter contact type name" }]}
          >
            <Input placeholder="e.g. Customer, Vendor, Partner" />
          </Form.Item>
        </Form>
      </Modal>

      {/* ─── LEAD SOURCE SUB-MODAL ─── */}
      <Modal
        title={editingLeadSource ? "Edit Source" : "Add Source"}
        open={leadSourceModalVisible}
        onCancel={() => {
          setLeadSourceModalVisible(false);
          leadSourceForm.resetFields();
          setEditingLeadSource(null);
        }}
        onOk={handleSaveLeadSource}
        confirmLoading={leadSourceLoading}
        okText={editingLeadSource ? "Update" : "Add"}
        okButtonProps={{ className: "custom-btn" }}
      >
        <Form layout="vertical" form={leadSourceForm}>
          <Form.Item
            name="sourceName"
            label="Source Name"
            rules={[{ required: true, message: "Please enter source name" }]}
          >
            <Input placeholder="e.g. Website, Referral, Social Media" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default AddEditContactModal;