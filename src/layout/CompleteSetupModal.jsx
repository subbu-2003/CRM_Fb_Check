import React, { useEffect, useState } from "react";
import { Modal, Form, Input, Select, Upload, Row, Col, Button, Image, Spin } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import axios from "../Axios";
import { showErrorToast, showSuccessToast } from "../utils/toastutils";

const { Option } = Select;

const getListFromResponse = (res) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.result)) return d.result;
  if (Array.isArray(d?.items)) return d.items;
  if (Array.isArray(d?.value)) return d.value;
  return [];
};

/**
 * Stage-2 setup: phone, country/state/city, logo, GSTIN — all optional
 * for the admin to fill in here, but PUT /Industry/{id} is a full
 * overwrite on the backend (no partial-update / COALESCE), so every
 * other field has to be sent back unchanged or it gets wiped to null.
 * We fetch the current record on open and merge it into the submit.
 */
const CompleteSetupModal = ({ open, industryId, onClose, onCompleted }) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [loadingIndustry, setLoadingIndustry] = useState(false);

  // Full current record, fetched on open — submit merges into this so
  // fields this modal doesn't show (IndustryName, Email, LegalName,
  // TaxType, RegistrationNo, AddressLine1/2, PostalCode, CountryCode,
  // AlternatePhone, IsActive, etc.) are preserved rather than nulled.
  const [existingIndustry, setExistingIndustry] = useState(null);

  const [countries, setCountries] = useState([]);
  const [allStates, setAllStates] = useState([]);
  const [stateList, setStateList] = useState([]);
  const [cityList, setCityList] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(false);

  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedState, setSelectedState] = useState(null);

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    setSelectedCountry(null);
    setSelectedState(null);
    setStateList([]);
    setCityList([]);
    setLogoFile(null);
    setLogoPreview("");
    setExistingIndustry(null);

    (async () => {
      setLoadingIndustry(true);
      try {
        const [countryRes, stateRes, industryRes] = await Promise.all([
          axios.get("/Country"),
          axios.get("/State"),
          industryId ? axios.get(`/Industry/${industryId}`) : Promise.resolve(null),
        ]);
        const countryList = getListFromResponse(countryRes);
        const stateListAll = getListFromResponse(stateRes);
        setCountries(countryList);
        setAllStates(stateListAll);

        const record = industryRes?.data || null;
        setExistingIndustry(record);

        if (record) {
          // Pre-fill anything already on the record so re-opening the
          // modal (or partially-completed setups) shows current state.
          if (record.phoneNumber) form.setFieldsValue({ phoneNumber: record.phoneNumber });
          if (record.taxIdentificationNo) form.setFieldsValue({ gstin: record.taxIdentificationNo });
          if (record.logoUrl) {
            setLogoPreview(
              record.logoUrl.startsWith("http")
                ? record.logoUrl
                : `${axios.defaults.baseURL.replace("/api", "")}${record.logoUrl}`
            );
          }

          const matchedCountry = record.countryName
            ? countryList.find(
                (c) => c.countryName?.toLowerCase() === record.countryName.toLowerCase()
              )
            : null;
          if (matchedCountry) {
            form.setFieldsValue({ country: matchedCountry.countryId });
            setSelectedCountry(matchedCountry);
            const statesForCountry = stateListAll.filter(
              (s) => s.countryId === matchedCountry.countryId
            );
            setStateList(statesForCountry);

            const matchedState = record.stateOrProvince
              ? statesForCountry.find(
                  (s) => s.stateName?.toLowerCase() === record.stateOrProvince.toLowerCase()
                )
              : null;
            if (matchedState) {
              form.setFieldsValue({ state: matchedState.stateId });
              setSelectedState(matchedState);
              try {
                const cityRes = await axios.get("/StateCity/by-state/" + matchedState.stateId);
                const cities = getListFromResponse(cityRes).filter((c) => c.isActive !== false);
                setCityList(cities);
                if (record.city) form.setFieldsValue({ city: record.city });
              } catch {
                setCityList([]);
              }
            }
          }
        }
      } catch {
        setCountries([]);
        setAllStates([]);
      } finally {
        setLoadingIndustry(false);
      }
    })();
  }, [open, industryId]);

  const fetchCities = async (stateId) => {
    setCitiesLoading(true);
    setCityList([]);
    try {
      const res = await axios.get("/StateCity/by-state/" + stateId);
      setCityList(getListFromResponse(res).filter((c) => c.isActive !== false));
    } catch {
      setCityList([]);
    } finally {
      setCitiesLoading(false);
    }
  };

  const onCountryChange = (countryId) => {
    setSelectedCountry(countries.find((c) => c.countryId === countryId) || null);
    setSelectedState(null);
    setCityList([]);
    form.setFieldsValue({ state: undefined, city: undefined });
    setStateList(countryId ? allStates.filter((s) => s.countryId === countryId) : []);
  };

  const onStateChange = (stateId) => {
    const st = stateList.find((s) => s.stateId === stateId) || null;
    setSelectedState(st);
    setCityList([]);
    form.setFieldsValue({ city: undefined });
    if (stateId) fetchCities(stateId);
  };

  const handleLogoSelect = (file) => {
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    return false; // prevent auto-upload
  };

  const handleSubmit = async (values) => {
    if (!industryId) {
      showErrorToast("Missing industry — please try again from the login screen.");
      return;
    }
    setSubmitting(true);
    try {
      const existing = existingIndustry || {};
      const formData = new FormData();

      // Full UpdateIndustry payload — PUT /Industry/{id} overwrites every
      // column, so fields not shown in this modal are carried over from
      // the record we fetched on open rather than left blank.
      formData.append("IndustryId", String(industryId));
      formData.append("IndustryName", existing.industryName || "");
      formData.append("IndustryCode", existing.industryCode || "");
      formData.append("IndustryType", existing.industryType || "");
      formData.append("LegalName", existing.legalName || "");
      formData.append(
        "TaxIdentificationNo",
        values.gstin?.trim() || existing.taxIdentificationNo || ""
      );
      formData.append("TaxType", existing.taxType || "");
      formData.append("RegistrationNo", existing.registrationNo || "");
      formData.append("AddressLine1", existing.addressLine1 || "");
      formData.append("AddressLine2", existing.addressLine2 || "");
      formData.append("City", values.city || existing.city || "");
      formData.append(
        "StateOrProvince",
        selectedState?.stateName || existing.stateOrProvince || ""
      );
      formData.append("PostalCode", existing.postalCode || "");
      formData.append("CountryCode", existing.countryCode || "");
      formData.append(
        "CountryName",
        selectedCountry?.countryName || existing.countryName || ""
      );
      formData.append("Email", existing.email || "");
      formData.append(
        "PhoneNumber",
        (values.phoneNumber || "").trim() || existing.phoneNumber || ""
      );
      formData.append("AlternatePhone", existing.alternatePhone || "");
      formData.append("IsActive", existing.isActive === false ? "false" : "true");

      if (logoFile) formData.append("LogoFile", logoFile);

      await axios.put(`/Industry/${industryId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      showSuccessToast("Setup details saved");
      onCompleted?.();
    } catch (err) {
      console.error("Complete setup (profile) error:", err);
      showErrorToast(
        err?.response?.data?.message || "Couldn't save your details. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Complete Your Setup"
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText="Save"
      okButtonProps={{ loading: submitting, disabled: loadingIndustry, className: "btn-color" }}
      width={700}
      destroyOnClose
    >
      <p style={{ color: "#666", marginTop: -8, marginBottom: 20 }}>
        Add a few more details about your business — you can always update these later from Settings.
      </p>
      <Spin spinning={loadingIndustry}>
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="phoneNumber"
              label="Phone Number"
              rules={[{ pattern: /^[0-9]{10}$/, message: "Enter a valid 10-digit phone number" }]}
            >
              <Input
                maxLength={10}
                placeholder="Enter phone number"
                size="large"
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "");
                  form.setFieldValue("phoneNumber", digitsOnly);
                }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="gstin" label="GSTIN">
              <Input placeholder="Enter GSTIN (optional)" size="large" autoComplete="off" />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="country" label="Country">
              <Select
                placeholder="Search country"
                size="large"
                onChange={onCountryChange}
                showSearch
                optionFilterProp="children"
                filterOption={(input, option) =>
                  (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
                }
                allowClear
              >
                {countries.map((c) => (
                  <Option key={c.countryId} value={c.countryId}>
                    {c.countryName}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="state" label="State">
              <Select
                placeholder="Search state"
                size="large"
                onChange={onStateChange}
                disabled={!selectedCountry}
                showSearch
                optionFilterProp="children"
                filterOption={(input, option) =>
                  (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
                }
                allowClear
              >
                {stateList.map((s) => (
                  <Option key={s.stateId} value={s.stateId}>
                    {s.stateName}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="city" label="City">
              <Select
                placeholder="Search city"
                size="large"
                disabled={!selectedState}
                loading={citiesLoading}
                showSearch
                optionFilterProp="children"
                filterOption={(input, option) =>
                  (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
                }
                allowClear
              >
                {cityList.map((c) => (
                  <Option key={c.cityId} value={c.cityName}>
                    {c.cityName}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item label="Business Logo">
              <Upload beforeUpload={handleLogoSelect} showUploadList={false} accept="image/*">
                <Button icon={<UploadOutlined />}>Click to upload logo</Button>
              </Upload>
              {logoPreview && (
                <div style={{ marginTop: 12 }}>
                  <Image src={logoPreview} width={88} style={{ borderRadius: 8 }} />
                </div>
              )}
            </Form.Item>
          </Col>
        </Row>
      </Form>
      </Spin>
    </Modal>
  );
};

export default CompleteSetupModal;
