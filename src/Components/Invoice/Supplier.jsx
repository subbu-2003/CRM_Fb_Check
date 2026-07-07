import React, { useEffect, useState, useRef } from "react";
import {
  Modal,
  Form,
  Input,
  Button as AntdButton,
  Dropdown,
  Row,
  Col,
  Select,
  Tag,
  DatePicker,
  Checkbox,
  Spin,
  Space,
  Tooltip,
  Button,
} from "antd";
import {
  EditOutlined,
  EyeOutlined,
  UploadOutlined,
  MoreOutlined,
  EllipsisOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import {
  getPhoneInputHandlers,
  getEmailInputHandlers,
} from "../../utils/fieldValidators";
import BulkUploadModal from "../../utils/BulkUploadModal";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const { Option } = Select;
const { TextArea } = Input;

// ── Maps API fieldName → column key ──────────────────────────────────────────
const SUPPLIER_FIELD_NAME_TO_COLUMN_KEY = {
  Name: "name",
  Email: "email",
  PhoneNumber: "phoneNumber",
  CityId: "cityName",
  CompanyName: "companyName",
  BillingAddress: "billingAddress",
  Area: "area",
  StateId: "stateName",
  CountryId: "countryName",
  Pincode: "pincode",
  LeadSourceId: "leadSource",
};
const SUPPLIER_STATIC_MIDDLE_KEYS = [
  "name",
  "email",
  "phoneNumber",
  "companyName",
  "cityName",
  "stateName",
  "countryName",
  "area",
  "pincode",
  "billingAddress",
  "leadSource",
];
// ── Static column definitions ─────────────────────────────────────────────────
// AFTER
const STATIC_COLUMNS = [
  { key: "sno", label: "S.No", alwaysVisible: true },
  { key: "name", label: "Name", alwaysVisible: false },
  { key: "email", label: "Email", alwaysVisible: false },
  { key: "phoneNumber", label: "Phone", alwaysVisible: false },
  { key: "companyName", label: "Company Name", alwaysVisible: false },
  { key: "cityName", label: "City", alwaysVisible: false },
  { key: "stateName", label: "State", alwaysVisible: false },
  { key: "countryName", label: "Country", alwaysVisible: false },
  { key: "area", label: "Area", alwaysVisible: false },
  { key: "pincode", label: "Pincode", alwaysVisible: false },
  { key: "billingAddress", label: "Billing Address", alwaysVisible: false },
  { key: "leadSource", label: "Lead Source", alwaysVisible: false },
  { key: "actions", label: "Actions", alwaysVisible: true },
];

const Supplier = () => {
  const [allSuppliersCache, setAllSuppliersCache] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [formFields, setFormFields] = useState({
    basicFields: [],
    dynamicFields: [],
  });
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();

  const industryId = Number(localStorage.getItem("industryId"));

  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [columnFilters, setColumnFilters] = useState({});

  const searchInputRef = useRef(null);

  // Validation states
  const [validating, setValidating] = useState({ email: false, phone: false });
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [emailChecked, setEmailChecked] = useState(false);
  const [phoneChecked, setPhoneChecked] = useState(false);

  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [showViewAdditional, setShowViewAdditional] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [dataTypes, setDataTypes] = useState([]);
  const [pincodeAddressOptions, setPincodeAddressOptions] = useState([]);
  const [supplierContactTypeId, setSupplierContactTypeId] = useState(0);

  // ── Column visibility ─────────────────────────────────────────────────────
  const [visibleColumns, setVisibleColumns] = useState(
    STATIC_COLUMNS.reduce((acc, col) => ({ ...acc, [col.key]: true }), {}),
  );
  const [dynamicVisibleColumns, setDynamicVisibleColumns] = useState({});

  const allDynamicFields = formFields.dynamicFields || [];
  const DYNAMIC_FIELDS_VISIBLE_LIMIT = 6;
  const [showMoreFields, setShowMoreFields] = useState(false);
  const dynamicFieldsDefault = allDynamicFields.slice(
    0,
    DYNAMIC_FIELDS_VISIBLE_LIMIT,
  );
  const dynamicFieldsExtra = allDynamicFields.slice(
    DYNAMIC_FIELDS_VISIBLE_LIMIT,
  );
  const hasMoreFields = allDynamicFields.length > DYNAMIC_FIELDS_VISIBLE_LIMIT;
  const hiddenFieldsCount =
    allDynamicFields.length - DYNAMIC_FIELDS_VISIBLE_LIMIT;
  const resetShowMore = () => setShowMoreFields(false);

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  // ── Fetch contact types to resolve supplierContactTypeId ─────────────────
  const fetchContactTypes = async () => {
    try {
      const res = await instance.get(`/ContactType/by-industry/${industryId}`);
      const types = res.data || [];
      const supplierType = types.find(
        (t) =>
          t.typeCode?.toLowerCase() === "supplier" ||
          t.typeName?.toLowerCase() === "supplier",
      );
      if (supplierType) setSupplierContactTypeId(supplierType.contactTypeId);
    } catch {
      showErrorToast("Failed to load contact types");
    }
  };

  // ── applyColumnFilters ────────────────────────────────────────────────────
  const applyColumnFilters = (data, filters) => {
    let result = [...data];
    if (filters.name)
      result = result.filter((r) =>
        r.name?.toLowerCase().includes(filters.name.toLowerCase()),
      );
    if (filters.email)
      result = result.filter((r) =>
        r.email?.toLowerCase().includes(filters.email.toLowerCase()),
      );
    if (filters.phoneNumber)
      result = result.filter((r) =>
        r.phoneNumber
          ?.toLowerCase()
          .includes(filters.phoneNumber.toLowerCase()),
      );
    if (filters.cityName)
      result = result.filter((r) =>
        r.cityName?.toLowerCase().includes(filters.cityName.toLowerCase()),
      );
    if (filters.companyName) {
      result = result.filter((r) =>
        r.companyName
          ?.toLowerCase()
          .includes(filters.companyName.toLowerCase()),
      );
    }
    if (filters.area) {
      result = result.filter((r) =>
        r.area?.toLowerCase().includes(filters.area.toLowerCase()),
      );
    }
    return result;
  };

  const getPageSlice = (data, page, pageSize) =>
    data.slice((page - 1) * pageSize, page * pageSize);

  const handlePageChange = (page, pageSize) => {
    setPagination((prev) => ({ ...prev, current: page, pageSize }));
    fetchSuppliers(page, pageSize, searchText);
  };

  // ── getColumnSearchProps ──────────────────────────────────────────────────
  const getColumnSearchProps = (dataIndex) => ({
    filterDropdown: ({
      setSelectedKeys,
      selectedKeys,
      confirm,
      clearFilters,
      close,
    }) => (
      <div
        style={{ padding: 8, minWidth: 200 }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Input
          ref={searchInputRef}
          placeholder={`Search ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) =>
            setSelectedKeys(e.target.value ? [e.target.value] : [])
          }
          onPressEnter={() => {
            confirm();
            const newFilters = {
              ...columnFilters,
              [dataIndex]: selectedKeys[0] || undefined,
            };
            if (!selectedKeys[0]) delete newFilters[dataIndex];
            setColumnFilters(newFilters);
            const filtered = applyColumnFilters(allSuppliersCache, newFilters);
            setFilteredSuppliers(filtered);
            setPagination((prev) => ({
              ...prev,
              current: 1,
              total: pagination.total,
            }));
          }}
          style={{ marginBottom: 8, display: "block" }}
        />
        <Space>
          <AntdButton
            type="primary"
            icon={<SearchOutlined />}
            size="small"
            onClick={() => {
              confirm();
              const newFilters = {
                ...columnFilters,
                [dataIndex]: selectedKeys[0] || undefined,
              };
              if (!selectedKeys[0]) delete newFilters[dataIndex];
              setColumnFilters(newFilters);
              const filtered = applyColumnFilters(
                allSuppliersCache,
                newFilters,
              );
              setFilteredSuppliers(filtered);
              setPagination((prev) => ({
                ...prev,
                current: 1,
                total: filtered.length,
              }));
            }}
            style={{ width: 90 }}
          >
            Search
          </AntdButton>
          <AntdButton
            size="small"
            onClick={() => {
              clearFilters?.();
              confirm();
              const newFilters = { ...columnFilters };
              delete newFilters[dataIndex];
              setColumnFilters(newFilters);
              const filtered = applyColumnFilters(
                allSuppliersCache,
                newFilters,
              );
              setFilteredSuppliers(filtered);
              setPagination((prev) => ({
                ...prev,
                current: 1,
                total: filtered.length,
              }));
            }}
            style={{ width: 90 }}
          >
            Reset
          </AntdButton>
          <AntdButton type="primary" size="small" onClick={close}>
            Close
          </AntdButton>
        </Space>
      </div>
    ),
    filterIcon: (filtered) => (
      <SearchOutlined style={{ color: filtered ? "#ffffff" : undefined }} />
    ),
    onFilterDropdownOpenChange: (visible) => {
      if (visible) setTimeout(() => searchInputRef.current?.select(), 100);
    },
  });

  // ── Pincode fetch ─────────────────────────────────────────────────────────
  const fetchPincodeDetails = async (pincode) => {
    if (!pincode || pincode.length !== 6) return;
    try {
      const res = await fetch(
        `https://api.postalpincode.in/pincode/${pincode}`,
      );
      const data = await res.json();
      if (data?.[0]?.Status !== "Success" || !data[0].PostOffice?.length) {
        showErrorToast("Invalid pincode or no data found");
        return;
      }
      const postOffices = data[0].PostOffice;
      const preferred =
        postOffices.find((p) => p.DeliveryStatus === "Delivery") ||
        postOffices[0];
      const stateName = preferred.State;
      const countryName = preferred.Country;
      const districtName = preferred.District;

      const matchedCountry = countries.find((c) =>
        c.countryName?.toLowerCase().includes(countryName.toLowerCase()),
      );
      if (matchedCountry) {
        form.setFieldsValue({
          CountryId: matchedCountry.countryId,
          StateId: null,
          CityId: null,
        });
        const fetchedStates = await instance.get(
          `/State/by-country/${matchedCountry.countryId}`,
        );
        const stateList = fetchedStates.data || [];
        setStates(stateList);
        const matchedState = stateList.find((s) =>
          s.stateName?.toLowerCase().includes(stateName.toLowerCase()),
        );
        if (matchedState) {
          form.setFieldsValue({ StateId: matchedState.stateId, CityId: null });
          const fetchedCities = await instance.get(
            `/StateCity/by-state/${matchedState.stateId}`,
          );
          const cityList = fetchedCities.data || [];
          setCities(cityList);
          const matchedCity = cityList.find((c) =>
            c.cityName?.toLowerCase().includes(districtName.toLowerCase()),
          );
          if (matchedCity) form.setFieldsValue({ CityId: matchedCity.cityId });
        }
      }
      setPincodeAddressOptions(postOffices.map((p) => p.Name));
    } catch (err) {
      console.error("Pincode fetch error", err);
      showErrorToast("Failed to fetch pincode details");
    }
  };

  // ── Fetch form fields ─────────────────────────────────────────────────────
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(
        `/ContactFormField/GetByIndustryId/${industryId}`,
      );
      setFormFields(response.data);
    } catch (error) {
      console.error("Error fetching form fields:", error);
    }
  };

  const fetchDataTypes = async () => {
    try {
      const res = await instance.get("/DataType");
      setDataTypes(res.data || []);
    } catch {
      showErrorToast("Failed to load data types");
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

  // ── Fetch Suppliers ───────────────────────────────────────────────────────
  const fetchSuppliers = async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);
      const response = await instance.get(`/Contact/paged-by-type`, {
        params: {
          industryId,
          typeName: "supplier",
          pageNumber: page,
          pageSize,
          ...(search ? { search } : {}),
        },
      });

      const responseBody = response.data;
      const inner = responseBody?.data;
      const apiData = Array.isArray(inner?.data) ? inner.data : [];
      const total = inner?.totalCount ?? apiData.length;

      const transformed = apiData.map((item) => {
        const c = item.contact ?? item;
        return {
          contactId: c.contactId,
          industryId: c.industryId,
          leadId: c.leadId,
          contactTypeId: c.contactTypeId,
          typeName: c.typeName ?? "Supplier",
          name: c.name,
          companyName: c.companyName,
          billingAddress: c.billingAddress,
          email: c.email,
          phoneNumber: c.phoneNumber,
          area: c.area || "",
          countryId: c.countryId ? Number(c.countryId) : null,
          stateId: c.stateId ? Number(c.stateId) : null,
          cityId: c.cityId ? Number(c.cityId) : null,
          cityName: c.cityName || "",
          stateName: c.stateName || "",
          countryName: c.countryName || "",
          leadSourceId: c.leadSourceId,
          leadSourceName: c.leadSourceName || "",
          pincode: c.pincode,
          fields: Array.isArray(item.fields) ? item.fields : [],
        };
      });

      setAllSuppliersCache(transformed);
      setFilteredSuppliers(transformed);
      setPagination((prev) => ({ ...prev, current: page, pageSize, total }));
    } catch (error) {
      console.error("fetchSuppliers error", error);
      setAllSuppliersCache([]);
      setFilteredSuppliers([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Search debounce ───────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSuppliers(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  // ── Validation ────────────────────────────────────────────────────────────
  let emailValidationTimer;

  const validateEmailUnique = async (email) => {
    if (!email) return;

    clearTimeout(emailValidationTimer);

    emailValidationTimer = setTimeout(async () => {
      setValidating((prev) => ({ ...prev, email: true }));
      setEmailChecked(false);

      try {
        const res = await instance.get(
          `/Contact/by-supplier/${industryId}/supplier`,
        );

        const contacts = res.data?.data || [];

        const exists = contacts.some((item) => {
          const existingEmail = item.email?.toLowerCase().trim();

          if (editingSupplier && item.contactId === editingSupplier.contactId) {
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

          form.setFields([
            {
              name: "email",
              errors: [],
            },
          ]);
        }
      } catch (err) {
        console.error("Email validation failed", err);
      } finally {
        setValidating((prev) => ({ ...prev, email: false }));
      }
    }, 600); // waits until typing stops
  };

  let phoneValidationTimer;

  const validatePhoneUnique = async (phone) => {
    if (!phone) return;

    clearTimeout(phoneValidationTimer);

    phoneValidationTimer = setTimeout(async () => {
      setValidating((prev) => ({ ...prev, phone: true }));
      setPhoneChecked(false);

      try {
        const res = await instance.get(
          `/Contact/by-supplier/${industryId}/supplier`,
        );

        const contacts = res.data?.data || [];

        const exists = contacts.some((item) => {
          const existingPhone = item.phoneNumber?.trim();

          if (editingSupplier && item.contactId === editingSupplier.contactId) {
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

          form.setFields([
            {
              name: "phoneNumber",
              errors: [],
            },
          ]);
        }
      } catch (err) {
        console.error("Phone validation failed", err);
      } finally {
        setValidating((prev) => ({ ...prev, phone: false }));
      }
    }, 600);
  };

  // ── Initial load ──────────────────────────────────────────────────────────
  // FIX: fetchContactTypes added here so supplierContactTypeId is populated on mount
  useEffect(() => {
    const init = async () => {
      await fetchFormFields(); // ✅ dynamic fields first
      await fetchColumnOrder(); // ✅ then column layout
      fetchContactTypes();
      fetchCountries();
      fetchDataTypes();
      fetchSuppliers(1, 10, "");
    };
    init();
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const getFieldLabel = (fieldCode) => {
    const field = formFields.dynamicFields.find(
      (f) => f.fieldCode === fieldCode,
    );
    return field?.fieldName?.trim() || fieldCode;
  };

  const formatFieldValue = (fieldCode, value) => {
    if (!value) return "-";
    const field = formFields.dynamicFields.find(
      (f) => f.fieldCode === fieldCode,
    );
    if (field?.dataTypeId === 12) return dayjs(value).format("YYYY-MM-DD");
    if (field?.dataTypeId === 11 && field.options) {
      const option = field.options.find((opt) => opt.value === value);
      return option ? option.label : value;
    }
    return value;
  };

  // ── Render dynamic field ──────────────────────────────────────────────────
  const renderDynamicField = (field) => {
    const dataType = dataTypes.find((dt) => dt.dataTypeId === field.dataTypeId);
    const typeCode = dataType?.dataTypeCode;
    const displayLabel = field.fieldName || field.fieldCode;

    switch (typeCode) {
      case "SINGLE_TEXT":
      case "ALPHABETS":
      case "ALPHANUMERIC":
      case "PAN":
        return (
          <Input placeholder={`Enter ${displayLabel}`} className="rounded-lg" />
        );
      case "NUMBER":
      case "PRICE":
      case "PINCODE":
        return (
          <Input
            type="number"
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "EMAIL":
        return (
          <Input
            type="email"
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "PHONE":
        return (
          <Input
            placeholder={`Enter ${displayLabel}`}
            maxLength={10}
            className="rounded-lg"
          />
        );
      case "URL":
        return (
          <Input
            type="url"
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "TEXTAREA":
        return (
          <TextArea
            rows={3}
            placeholder={`Enter ${displayLabel}`}
            className="rounded-lg"
          />
        );
      case "DATE":
        return (
          <DatePicker
            format="YYYY-MM-DD"
            style={{ width: "100%" }}
            className="rounded-lg"
            placeholder={`Select ${displayLabel}`}
          />
        );
      case "DROPDOWN":
        return (
          <Select placeholder={`Select ${displayLabel}`} className="rounded-lg">
            {field.options?.map((opt, idx) => (
              <Option key={idx} value={String(opt.value)}>
                {opt.label}
              </Option>
            ))}
          </Select>
        );
      default:
        return (
          <Input placeholder={`Enter ${displayLabel}`} className="rounded-lg" />
        );
    }
  };

  // ── CRUD Actions ──────────────────────────────────────────────────────────
  const handleAdd = () => {
    setEditingSupplier(null);
    form.resetFields();
    setStates([]);
    setCities([]);
    setEmailError("");
    setPhoneError("");
    setEmailChecked(false);
    setPhoneChecked(false);
    resetShowMore();
    setIsModalOpen(true);
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: "Are you sure you want to delete this supplier?",
      content: "This action will deactivate the supplier.",
      okText: "Yes, Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await instance.delete(
            `/ContactDynamic/${record.contactId}?isActive=0`,
          );
          showSuccessToast("Supplier deleted successfully");
          fetchSuppliers();
        } catch (error) {
          console.error("Delete error:", error);
          showErrorToast("Failed to delete supplier");
        }
      },
    });
  };

  const handleEdit = async (record) => {
    setEditingSupplier(record);
    setEmailError("");
    setPhoneError("");
    setEmailChecked(false);
    setPhoneChecked(false);
    setStates([]);
    setCities([]);

    const dynamicValues = {};
    if (Array.isArray(record.fields)) {
      record.fields.forEach((f) => {
        const fieldDef = formFields.dynamicFields?.find(
          (d) => d.contactFieldId === f.contactFieldId,
        );
        if (fieldDef) {
          const dataType = dataTypes.find(
            (dt) => dt.dataTypeId === fieldDef.dataTypeId,
          );
          const typeCode = dataType?.dataTypeCode;
          dynamicValues[fieldDef.fieldCode] =
            typeCode === "DATE" && f.fieldValue
              ? dayjs(f.fieldValue)
              : f.fieldValue || "";
        }
      });
    }

    const hasOptionalValues = dynamicFieldsExtra.some(
      (f) => dynamicValues[f.fieldCode],
    );
    setShowMoreFields(hasOptionalValues);

    form.resetFields();
    form.setFieldsValue({
      name: record.name || "",
      companyName: record.companyName || "",
      email: record.email || "",
      phoneNumber: record.phoneNumber || "",
      billingAddress: record.billingAddress || "",
      pincode: record.pincode || "",
      area: record.area || "",
      ...dynamicValues,
    });

    setIsModalOpen(true);
    setEditLoading(true);
    try {
      if (record.pincode && record.pincode.length === 6) {
        await fetchPincodeDetails(record.pincode);
        form.setFieldsValue({
          CountryId: record.countryId || undefined,
          StateId: record.stateId || undefined,
          CityId: record.cityId || undefined,
        });
      } else {
        if (record.countryId) {
          await fetchStatesByCountry(record.countryId);
          form.setFieldsValue({ CountryId: record.countryId });
        }
        if (record.stateId) {
          await fetchCitiesByState(record.stateId);
          form.setFieldsValue({ StateId: record.stateId });
        }
        if (record.cityId) form.setFieldsValue({ CityId: record.cityId });
      }
      if (record.area) {
        setPincodeAddressOptions((prev) =>
          prev.includes(record.area) ? prev : [record.area, ...prev],
        );
      }
    } finally {
      setEditLoading(false);
    }
  };

  const handleView = (record) => {
    setEditingSupplier(record);
    setShowViewAdditional(false);
    setIsViewModalOpen(true);
  };

  // ── POST / PUT ────────────────────────────────────────────────────────────
  const onFinish = async (values) => {
    try {
      setSaveLoading(true);

      // FIX: typeName removed; contactTypeId now correctly resolved
      const payload = {
        industryId,
        leadId: 0,
        contactTypeId: editingSupplier?.contactTypeId ?? supplierContactTypeId,
        name: values.name || "",
        companyName: values.companyName || "",
        billingAddress: values.billingAddress || "",
        email: values.email || "",
        phoneNumber: values.phoneNumber || "",
        area: values.area || "",
        cityId: values.CityId ? Number(values.CityId) : 0,
        stateId: values.StateId ? Number(values.StateId) : 0,
        countryId: values.CountryId ? Number(values.CountryId) : 0,
        pincode: values.pincode || "",
        leadSourceId: 0,
        fields: [],
      };

      // FIX: fieldCode now included in each dynamic field entry
      if (formFields.dynamicFields?.length > 0) {
        payload.fields = formFields.dynamicFields
          .filter((field) => {
            const value = values[field.fieldCode];
            return value !== null && value !== undefined && value !== "";
          })
          .map((field) => {
            let value = values[field.fieldCode];
            if (field.dataTypeId === 12 && value)
              value = dayjs(value).format("YYYY-MM-DD");
            return {
              contactFieldId: field.contactFieldId,
              fieldValue: String(value),
              fieldCode: field.fieldCode,
            };
          });
      }

      if (editingSupplier) {
        await instance.put(
          `/ContactDynamic/${editingSupplier.contactId}`,
          payload,
        );
        showSuccessToast("Supplier updated successfully");
      } else {
        await instance.post("/ContactDynamic", payload);
        showSuccessToast("Supplier added successfully");
      }

      setIsModalOpen(false);
      setEditingSupplier(null);
      resetShowMore();
      form.resetFields();
      fetchSuppliers();
    } catch (error) {
      const backendData = error.response?.data;
      if (backendData?.errors && typeof backendData.errors === "object") {
        const fieldsToSet = Object.entries(backendData.errors)
          .filter(
            ([, message]) =>
              message !== null && message !== undefined && message !== "",
          )
          .map(([fieldName, message]) => ({
            name: fieldName,
            errors: [
              typeof message === "string" ? message : message.join(", "),
            ],
          }));
        if (fieldsToSet.length > 0) form.setFields(fieldsToSet);
        return;
      }
      if (typeof backendData === "string") {
        const msg = backendData.toLowerCase();
        if (msg.includes("phone"))
          form.setFields([{ name: "phoneNumber", errors: [backendData] }]);
        else if (msg.includes("email"))
          form.setFields([{ name: "email", errors: [backendData] }]);
        else form.setFields([{ name: "name", errors: [backendData] }]);
        return;
      }
      showErrorToast("Something went wrong");
    } finally {
      setSaveLoading(false);
    }
  };
  /* ================= VALIDATE (uses bulk-upload endpoint) ================= */
  // const handleValidate = async (file) => {
  //   const formData = new FormData();
  //   formData.append("file", file);
  //   try {
  //     const res = await instance.post(
  //       `/contact/bulk-upload?industryId=${industryId}&contactTypeName=Supplier`,
  //       formData,
  //       { headers: { "Content-Type": "multipart/form-data" } }
  //     );
  //     // 200 — no errors, upload already succeeded
  //    // showSuccessToast("Suppliers uploaded successfully");
  //     await fetchFormFields();
  //     await fetchColumnOrder();
  //     await fetchSuppliers();
  //     return res.data;
  //   } catch (err) {
  //     const data = err?.response?.data;
  //     if (data && Array.isArray(data.errors)) {
  //       return {
  //         success: false,
  //         totalRows: data.totalRows || 0,
  //         errorCount: data.errorCount || data.errors.length,
  //         errors: data.errors,
  //       };
  //     }
  //     throw new Error(data?.message || data?.error || err?.message || "Validation failed");
  //   }
  // };

  /* ================= BULK UPLOAD (skipErrors=true) ================= */
  const handleBulkUpload = async (file, skipErrors = false) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await instance.post(
        `/contact/bulk-upload?industryId=${industryId}&contactTypeName=Supplier&skipErrors=${skipErrors}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      if (!res?.data?.success)
        throw new Error(res?.data?.message || "Upload failed");
      // showSuccessToast("Suppliers uploaded successfully");
      await fetchFormFields();
      await fetchColumnOrder();
      await fetchSuppliers();
    } catch (err) {
      return Promise.reject(err); // ✅
    }
  };

  // ── Column map ────────────────────────────────────────────────────────────
  const allColumnsMap = {
    sno: {
      key: "sno",
      title: "S.No",
      fixed: "left",
      render: (_, __, index) =>
        pagination.total -
        ((pagination.current - 1) * pagination.pageSize + index),
      width: 70,
    },
    name: {
      key: "name",
      title: "Name",
      dataIndex: "name",
      ...getColumnSearchProps("name"),
      render: (_, record) => <span className="font-medium">{record.name}</span>,
    },
    email: {
      key: "email",
      title: "Email",
      dataIndex: "email",
      ...getColumnSearchProps("email"),
      render: (text) => <span>{text || "-"}</span>,
    },
    phoneNumber: {
      key: "phoneNumber",
      title: "Phone",
      dataIndex: "phoneNumber",
      ...getColumnSearchProps("phoneNumber"),
      render: (text) => <span>{text || "-"}</span>,
    },
    cityName: {
      key: "cityName",
      title: "City",
      dataIndex: "cityName",
      // ...getColumnSearchProps("cityName"),
      render: (text) => text || "-",
    },
    companyName: {
      key: "companyName",
      title: "Company Name",
      dataIndex: "companyName",
      ...getColumnSearchProps("companyName"),
      render: (text) => <span>{text || "-"}</span>,
    },

    stateName: {
      key: "stateName",
      title: "State",
      dataIndex: "stateName",
      // ...getColumnSearchProps("stateName"),
      render: (text) => <span>{text || "-"}</span>,
    },

    countryName: {
      key: "countryName",
      title: "Country",
      dataIndex: "countryName",
      // ...getColumnSearchProps("countryName"),
      render: (text) => <span>{text || "-"}</span>,
    },

    area: {
      key: "area",
      title: "Area",
      dataIndex: "area",
      // ...getColumnSearchProps("area"),
      render: (text) => <span>{text || "-"}</span>,
    },

    pincode: {
      key: "pincode",
      title: "Pincode",
      dataIndex: "pincode",
      // ...getColumnSearchProps("pincode"),
      render: (text) => <span>{text || "-"}</span>,
    },

    billingAddress: {
      key: "billingAddress",
      title: "Billing Address",
      dataIndex: "billingAddress",
      render: (text) => <span>{text || "-"}</span>,
    },

    leadSource: {
      key: "leadSource",
      title: "Lead Source",
      dataIndex: "leadSourceName",
      render: (text) => <span>{text || "-"}</span>,
    },
    actions: {
      key: "actions",
      title: (
        <span>
          <EllipsisOutlined style={{ marginRight: 6 }} />
        </span>
      ),
      width: 80,
      fixed: "right",
      render: (_, record) => {
        const items = [
          {
            key: "view",
            icon: <EyeOutlined />,
            label: "View",
            onClick: () => handleView(record),
          },
          {
            key: "edit",
            icon: <EditOutlined />,
            label: "Edit",
            onClick: () => handleEdit(record),
          },
          {
            key: "delete",
            icon: <EditOutlined />,
            label: <span style={{ color: "red" }}>Delete</span>,
            onClick: () => handleDelete(record),
          },
        ];
        return (
          <Dropdown
            menu={{ items }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <AntdButton type="text" icon={<MoreOutlined />} title="Actions" />
          </Dropdown>
        );
      },
    },
  };

  // ── Dynamic columns ───────────────────────────────────────────────────────
  const dynamicColumnsMap = (formFields.dynamicFields || []).reduce(
    (acc, field) => {
      acc[field.fieldCode] = {
        key: field.fieldCode,
        title: field.fieldName || field.fieldCode,
        render: (_, record) => {
          const fieldEntry = record.fields?.find(
            (f) => f.contactFieldId === field.contactFieldId,
          );
          return (
            <span>
              {formatFieldValue(field.fieldCode, fieldEntry?.fieldValue) || "-"}
            </span>
          );
        },
      };
      return acc;
    },
    {},
  );

  // ── useColumnOrder ────────────────────────────────────────────────────────
  const {
    columnOrder,
    fetchColumnOrder,
    moveColumn,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
    updateVisibility,
  } = useColumnOrder({
    industryId,
    moduleName: "supplier",
    fieldNameToColumnKey: SUPPLIER_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: SUPPLIER_STATIC_MIDDLE_KEYS,
    allColumnsMap,
    dynamicColumnsMap,
    dynamicFields: formFields.dynamicFields,
    visibleColumns,
    dynamicVisibleColumns,
    setVisibleColumns,
    setDynamicVisibleColumns,
    visibilityEndpoint: "/Contactfieldlayout/visibility",
    moveEndpoint: "/Contactfieldlayout/move",
  });

  const draggableItems = buildDraggableItems(STATIC_COLUMNS);
  const columns = buildOrderedColumns();

  // ── JSX ───────────────────────────────────────────────────────────────────
  return (
    <>
      <Main
        title="Suppliers"
        addButtonTitle="Supplier"
        columns={columns}
        dataSource={filteredSuppliers}
        loading={loading}
        rowKey="contactId"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) => {
            setPagination((prev) => ({ ...prev, current: 1, pageSize: size }));
            fetchSuppliers(1, size, searchText);
          },
        }}
        onAddClick={handleAdd}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        extraActions={
          <>
            <Tooltip title="Bulk Upload">
              <Button
                icon={<UploadOutlined />}
                // type="primary"
                style={{
                  color: "#1e17ac",
                  background: "transparent",
                }}
                onClick={() => setBulkUploadOpen(true)}
              >
                {/* Bulk Upload */}
              </Button>
            </Tooltip>

            {/* <ColumnSettingsPopover
          draggableItems={draggableItems}
          staticColumns={STATIC_COLUMNS}
          visibleColumns={visibleColumns}
          dynamicVisibleColumns={dynamicVisibleColumns}
          onVisibilityApiCall={updateVisibility}
          onVisibilityChange={(key, checked, isDynamic) => {
            if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
            else           setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
          }}
          dragItem={dragItem}
          dragOver={dragOver}
          onMoveColumn={moveColumn}
        /> */}
            <RefreshButton
              onRefresh={() =>
                fetchSuppliers(1, pagination.pageSize, searchText)
              }
            />
          </>
        }
      />

      {/* ── ADD / EDIT MODAL ────────────────────────────────────────── */}
      <Modal
        title={editingSupplier ? "Edit Supplier" : "Add Supplier"}
        open={isModalOpen}
        maskClosable={false}
        keyboard={false}
        onCancel={() => {
          setIsModalOpen(false);
          setEditingSupplier(null);
          setEditLoading(false);
          resetShowMore();
          form.resetFields();
        }}
        footer={[
          <AntdButton
            key="cancel"
            onClick={() => {
              setIsModalOpen(false);
              setEditLoading(false);
              setShowMoreFields(false);
              form.resetFields();
            }}
            style={{ width: 80, height: 36 }}
          >
            Cancel
          </AntdButton>,
          <AntdButton
            key="submit"
            type="primary"
            className="custom-btn"
            loading={saveLoading}
            onClick={() => form.submit()}
            style={{ width: 80, height: 36 }}
          >
            {editingSupplier ? "Update" : "Submit"}
          </AntdButton>,
        ]}
        width={900}
        styles={{
          body: {
            maxHeight: "70vh",
            overflowY: "auto",
            overflowX: "hidden",
            paddingRight: 8,
          },
        }}
      >
        <Spin spinning={editLoading}>
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Row gutter={[16, 16]}>
              {/* ── Basic fields ──────────────────────────────────────── */}
              <Col xs={24} md={8}>
                <Form.Item
                  name="name"
                  label="Name"
                  rules={[
                    { required: true, message: "Please enter  Name" },
                    max30Chars,
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();

                        const trimmed = value.trim();

                        if (!/^[A-Za-z\s]+$/.test(trimmed)) {
                          return Promise.reject(
                            new Error("Only letters are allowed"),
                          );
                        }

                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input placeholder="Enter Supplier Name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="companyName"
                  label="Company Name"
                  rules={[
                    { required: true, message: "Please enter  Name" },
                    max30Chars,
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();

                        const trimmed = value.trim();

                        // Rule 1: cannot be only digits/spaces
                        const onlyNumbers = /^[\d\s]+$/.test(trimmed);
                        if (onlyNumbers) {
                          return Promise.reject(
                            new Error(
                              "Company name must contain at least one letter",
                            ),
                          );
                        }

                        // Rule 2: count letters vs digits
                        const letterCount = (trimmed.match(/[a-zA-Z]/g) || [])
                          .length;
                        const digitCount = (trimmed.match(/\d/g) || []).length;

                        // letters must be >= digits
                        if (digitCount > 0 && letterCount < digitCount) {
                          return Promise.reject(
                            new Error(
                              "Company name cannot contain more digits than letters",
                            ),
                          );
                        }

                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input placeholder="Enter Company Name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="email"
                  label="Email"
                  rules={[
                    {
                      pattern:
                        /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
                      message: "Enter valid email address",
                    },
                  ]}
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
                    placeholder="Enter Email"
                    {...getEmailInputHandlers({
                      form,
                      setEmailError,
                      setEmailChecked,
                      validateFn: validateEmailUnique,
                    })}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="phoneNumber"
                  label="Phone Number"
                  rules={[
                    { required: true, message: "Please enter phone number" },
                    {
                      pattern: /^[0-9]{10}$/,
                      message: "Enter valid 10-digit phone",
                    },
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
                    {...getPhoneInputHandlers({
                      form,
                      setPhoneError,
                      setPhoneChecked,
                      setValidating,
                      validateFn: validatePhoneUnique,
                    })}
                  />
                </Form.Item>
              </Col>

              {/* ── Pincode ───────────────────────────────────────────── */}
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
                        setPincodeAddressOptions([]);
                        setStates([]);
                        setCities([]);
                        form.setFieldsValue({
                          CountryId: null,
                          StateId: null,
                          CityId: null,
                          billingAddress: "",
                          area: null,
                        });
                      }
                    }}
                  />
                </Form.Item>
              </Col>

              {/* ── Area ─────────────────────────────────────────────── */}
              <Col xs={24} md={8}>
                <Form.Item name="area" label="Select Area / Billing Address">
                  <Select
                    placeholder="Select area from pincode"
                    showSearch
                    allowClear
                    filterOption={(input, option) =>
                      option?.children
                        ?.toLowerCase()
                        .includes(input.toLowerCase())
                    }
                    onChange={(val) =>
                      form.setFieldsValue({ area: val, billingAddress: val })
                    }
                    onClear={() =>
                      form.setFieldsValue({ area: null, billingAddress: "" })
                    }
                  >
                    {pincodeAddressOptions.map((name, idx) => (
                      <Option key={idx} value={name}>
                        {name}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>

              {/* ── Country / State / City ────────────────────────────── */}
              <Col xs={24} md={8}>
                <Form.Item name="CountryId" label="Country">
                  <Select
                    placeholder="Select Country"
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      option?.children
                        ?.toLowerCase()
                        .includes(input.toLowerCase())
                    }
                    onChange={(value) => {
                      form.setFieldsValue({
                        CountryId: value,
                        StateId: null,
                        CityId: null,
                      });
                      setStates([]);
                      setCities([]);
                      fetchStatesByCountry(value);
                    }}
                  >
                    {countries.map((country) => (
                      <Select.Option
                        key={country.countryId}
                        value={country.countryId}
                      >
                        {country.countryName}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="StateId" label="State">
                  <Select
                    placeholder="Select State"
                    disabled={!form.getFieldValue("CountryId")}
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      option?.children
                        ?.toLowerCase()
                        .includes(input.toLowerCase())
                    }
                    onChange={(value) => {
                      form.setFieldsValue({ StateId: value, CityId: null });
                      setCities([]);
                      fetchCitiesByState(value);
                    }}
                  >
                    {states.map((state) => (
                      <Select.Option key={state.stateId} value={state.stateId}>
                        {state.stateName}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="CityId" label="City">
                  <Select
                    placeholder="Select City"
                    disabled={!form.getFieldValue("StateId")}
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      option?.children
                        ?.toLowerCase()
                        .includes(input.toLowerCase())
                    }
                  >
                    {cities.map((city) => (
                      <Select.Option key={city.cityId} value={city.cityId}>
                        {city.cityName}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>

              {/* ── Billing address ───────────────────────────────────── */}
              <Col xs={16}>
                <Form.Item name="billingAddress" label="Billing Address">
                  <Input.TextArea
                    rows={3}
                    placeholder="Enter full billing address"
                  />
                </Form.Item>
              </Col>

              {/* ── Dynamic fields (first N) ──────────────────────────── */}
              {dynamicFieldsDefault.map((field) => (
                <Col xs={24} md={8} key={field.contactFieldId}>
                  <Form.Item
                    name={field.fieldCode}
                    label={field.fieldName}
                    rules={
                      field.isRequired
                        ? [
                            {
                              required: true,
                              message: `Please enter ${field.fieldName}`,
                            },
                          ]
                        : []
                    }
                  >
                    {renderDynamicField(field)}
                  </Form.Item>
                </Col>
              ))}

              {/* ── Dynamic fields (extra, hidden behind toggle) ──────── */}
              {showMoreFields &&
                dynamicFieldsExtra.map((field) => (
                  <Col xs={24} md={8} key={field.contactFieldId}>
                    <Form.Item
                      name={field.fieldCode}
                      label={field.fieldName}
                      rules={
                        field.isRequired
                          ? [
                              {
                                required: true,
                                message: `Please enter ${field.fieldName}`,
                              },
                            ]
                          : []
                      }
                    >
                      {renderDynamicField(field)}
                    </Form.Item>
                  </Col>
                ))}
            </Row>

            {hasMoreFields && (
              <Col
                xs={24}
                style={{
                  paddingTop: 10,
                  borderTop: "1px dashed #e8e8e8",
                  marginTop: 4,
                  marginBottom: 8,
                }}
              >
                <Checkbox
                  checked={showMoreFields}
                  onChange={(e) => setShowMoreFields(e.target.checked)}
                >
                  <span style={{ fontSize: 13 }}>
                    {showMoreFields
                      ? "Show Less Field"
                      : `Show More Field${hiddenFieldsCount > 1 ? "s" : ""}`}
                  </span>
                </Checkbox>
              </Col>
            )}
          </Form>
        </Spin>
      </Modal>

      {/* ── VIEW MODAL ──────────────────────────────────────────────── */}
      <Modal
        title="Supplier Details"
        open={isViewModalOpen}
        onCancel={() => {
          setIsViewModalOpen(false);
          setEditingSupplier(null);
          setShowViewAdditional(false);
        }}
        footer={[
          <AntdButton key="close" onClick={() => setIsViewModalOpen(false)}>
            Close
          </AntdButton>,
        ]}
        width={600}
        bodyStyle={{
          maxHeight: "70vh",
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {editingSupplier && (
          <>
            <p>
              <strong>Type:</strong> <Tag color="volcano">Supplier</Tag>
            </p>
            <p>
              <strong>Name:</strong> {editingSupplier.name || "-"}
            </p>
            <p>
              <strong>Company:</strong> {editingSupplier.companyName || "-"}
            </p>
            <p>
              <strong>Billing Address:</strong>{" "}
              {editingSupplier.billingAddress || "-"}
            </p>
            <p>
              <strong>Email:</strong> {editingSupplier.email || "-"}
            </p>
            <p>
              <strong>Phone:</strong> {editingSupplier.phoneNumber || "-"}
            </p>
            <p>
              <strong>Area:</strong> {editingSupplier.area || "-"}
            </p>
            <p>
              <strong>Pincode:</strong> {editingSupplier.pincode || "-"}
            </p>
            <p>
              <strong>City:</strong> {editingSupplier.cityName || "-"}
            </p>
            <p>
              <strong>State:</strong> {editingSupplier.stateName || "-"}
            </p>
            <p>
              <strong>Country:</strong> {editingSupplier.countryName || "-"}
            </p>

            {editingSupplier.fields?.length > 0 && (
              <>
                <Checkbox
                  checked={showViewAdditional}
                  onChange={(e) => setShowViewAdditional(e.target.checked)}
                  style={{ marginTop: 8 }}
                >
                  Show More
                </Checkbox>
                {showViewAdditional && (
                  <div
                    style={{
                      maxHeight: 200,
                      overflowY: "auto",
                      paddingRight: 6,
                      marginTop: 10,
                      paddingTop: 10,
                    }}
                  >
                    {editingSupplier.fields.map((field) => (
                      <p key={field.contactFieldId}>
                        <strong>
                          {field.fieldName || getFieldLabel(field.fieldCode)}:
                        </strong>{" "}
                        {field.fieldValue || "-"}
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </Modal>

      {/* ── BULK UPLOAD ─────────────────────────────────────────────── */}
      <BulkUploadModal
        open={bulkUploadOpen}
        setOpen={setBulkUploadOpen}
        title="Bulk Supplier Upload"
        entity="contact"
        contactTypeName="Supplier"
        onUpload={handleBulkUpload}
        //    onValidate={handleValidate}
      />
    </>
  );
};

export default Supplier;
