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
  Popconfirm,
  Tooltip,
  Spin,
  Space,
  Button,
} from "antd";
import {
  EditOutlined,
  EyeOutlined,
  UploadOutlined,
  MoreOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";
import { useLocation } from "react-router-dom";
import LeadSourceSelect from "../leads/LeadSourceSelect";
import {
  getPhoneInputHandlers,
  getEmailInputHandlers,
} from "../../utils/fieldValidators";
import BulkUploadModal from "../../utils/BulkUploadModal";
import useColumnOrder from "../SwapColumn/Usecolumnorder";
import ColumnSettingsPopover from "../SwapColumn/Columnsettingspopover";
import { resetLayout } from "../../utils/resetLayout";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const { Option } = Select;
const { TextArea } = Input;

// ── Maps API fieldName → column key ──────────────────────────────────────────
const CONTACT_FIELD_NAME_TO_COLUMN_KEY = {
  Name: "name",
  Email: "email",
  PhoneNumber: "phoneNumber",
  CityId: "cityName",
  ContactTypeId: "contactType",
  CompanyName: "companyName",
  LeadSourceId: "leadSource",
  BillingAddress: "billingAddress",
  Area: "area",
  StateId: "stateName",
  CountryId: "countryName",
  Pincode: "pincode",
};
const CONTACT_STATIC_MIDDLE_KEYS = [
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
  "contactType",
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
  { key: "contactType", label: "Contact Type", alwaysVisible: false },
  { key: "actions", label: "Actions", alwaysVisible: true },
];

// ── Industry Type → Contact Type Name mapping ─────────────────────────────────
const INDUSTRY_CONTACT_TYPE_MAP = {
  goods: "Customer",
  service: "Client",
};

const ContactsCRMDashboard = () => {
  // ── all contacts fetched once, stored in cache ─────────────────
  const [allContactsCache, setAllContactsCache] = useState([]);
  // ── filtered/paginated slice shown in table ────────────────────
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [pincodeLoading, setPincodeLoading] = useState(false);

  const [contactTypes, setContactTypes] = useState([]);
  const [formFields, setFormFields] = useState({
    basicFields: [],
    dynamicFields: [],
  });
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();
  const location = useLocation();
  const industryId = Number(localStorage.getItem("industryId"));
  const roleName = localStorage.getItem("roleName");
  const industryType = localStorage.getItem("industryType");
  const [convertedLeadId, setConvertedLeadId] = useState(null);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState("");

  // ── active column filters (like LeadPage) ──────────────────────
  const [columnFilters, setColumnFilters] = useState({});

  // Ref for search input focus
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
  const [showAddressDropdown, setShowAddressDropdown] = useState(false);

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

  // ── Get contact type name based on industryType ───────────────────────────
  const getAutoContactTypeName = () => {
    const key = industryType?.toLowerCase()?.trim() || "";
    return INDUSTRY_CONTACT_TYPE_MAP[key] || "Customer";
  };

  // ── Resolve contactTypeId from contactTypes list ──────────────────────────
  const getAutoContactTypeId = () => {
    const key = industryType?.toLowerCase()?.trim() || "";
    // goods → Customer, services → Client
    const targetName =
      INDUSTRY_CONTACT_TYPE_MAP[key]?.toLowerCase() || "customer";

    const matched = contactTypes.find(
      (t) => t.typeName?.toLowerCase() === targetName,
    );
    return matched?.contactTypeId ?? null;
  };

  const fetchContactTypes = async () => {
    try {
      const res = await instance.get(`/ContactType/by-industry/${industryId}`);
      setContactTypes(res.data || []);
    } catch {
      showErrorToast("Failed to load contact types");
    }
  };

  const handleResetLayout = async () => {
    await resetLayout({
      industryId,
      moduleName: "contact",
      onSuccess: async () => {
        setVisibleColumns(
          STATIC_COLUMNS.reduce(
            (acc, col) => ({ ...acc, [col.key]: true }),
            {},
          ),
        );
        setDynamicVisibleColumns(
          (formFields.dynamicFields || []).reduce(
            (acc, f) => ({ ...acc, [f.fieldCode]: true }),
            {},
          ),
        );
        await fetchColumnOrder();
        showSuccessToast("Layout reset to default");
      },
      onError: () => showErrorToast("Failed to reset layout"),
    });
  };
  // ────────────────────────────────────────────────────────────────
  //  applyColumnFilters — filters the full cache client-side
  // ────────────────────────────────────────────────────────────────
  const applyColumnFilters = (data, filters) => {
    let result = [...data];
    if (filters.name) {
      result = result.filter((r) =>
        r.name?.toLowerCase().includes(filters.name.toLowerCase()),
      );
    }
    if (filters.email) {
      result = result.filter((r) =>
        r.email?.toLowerCase().includes(filters.email.toLowerCase()),
      );
    }
    if (filters.phoneNumber) {
      result = result.filter((r) =>
        r.phoneNumber
          ?.toLowerCase()
          .includes(filters.phoneNumber.toLowerCase()),
      );
    }
    if (filters.cityName) {
      result = result.filter((r) =>
        r.cityName?.toLowerCase().includes(filters.cityName.toLowerCase()),
      );
    }
    if (filters.contactTypeIds?.length) {
      result = result.filter((r) =>
        filters.contactTypeIds.includes(r.contactTypeId),
      );
    }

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

  // ── page-slice helper ────────────────────────────────────────────
  const getPageSlice = (data, page, pageSize) =>
    data.slice((page - 1) * pageSize, page * pageSize);

  const handlePageChange = (page, pageSize) => {
    setPagination((prev) => ({ ...prev, current: page, pageSize }));
  };

  // ────────────────────────────────────────────────────────────────
  //  getColumnSearchProps — text search across ALL pages
  // ────────────────────────────────────────────────────────────────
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
            const filtered = applyColumnFilters(allContactsCache, newFilters);
            setFilteredContacts(filtered);
            setPagination((prev) => ({
              ...prev,
              current: 1,
              total: filtered.length,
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
              const filtered = applyColumnFilters(allContactsCache, newFilters);
              setFilteredContacts(filtered);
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
              const filtered = applyColumnFilters(allContactsCache, newFilters);
              setFilteredContacts(filtered);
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

  const fetchPincodeDetails = async (pincode) => {
    if (!pincode || pincode.length !== 6) return;
    try {
      setPincodeLoading(true);
      const res = await fetch(
        `https://api.postalpincode.in/pincode/${pincode}`,
      );
      const data = await res.json();
      if (data?.[0]?.Status !== "Success" || !data[0].PostOffice?.length) {
        setPincodeError("Invalid pincode — no location data found.");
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
          if (matchedCity) {
            form.setFieldsValue({ CityId: matchedCity.cityId });
          }
        }
      }

      const addressOptions = postOffices.map((p) => p.Name);
      setPincodeAddressOptions(addressOptions);
      setShowAddressDropdown(true);
    } catch (err) {
      console.error("Pincode fetch error", err);
      setPincodeError("Failed to fetch pincode details.");
      showErrorToast("Failed to fetch pincode details");
    } finally {
      setPincodeLoading(false); // ✅ end
    }
  };

  /* ---------------- FETCH FORM FIELDS ---------------- */
  const fetchFormFields = async () => {
    try {
      const response = await instance.get(
        `/ContactFormField/GetByIndustryId/${industryId}`,
      );
      setFormFields(response.data);

      const contactTypeField = response.data.basicFields?.find(
        (field) => field.fieldCode === "ContactTypeId",
      );
      console.log("contactTypes:", contactTypes);
      console.log("resolvedContactTypeId:", resolvedContactTypeId);

      if (contactTypeField?.options) {
        setContactTypes(
          contactTypeField.options.map((opt) => ({
            contactTypeId: parseInt(opt.value),
            contactTypeName: opt.label,
          })),
        );
      }

      const raw = sessionStorage.getItem("convertLeadToContact");
      if (raw) {
        try {
          const leadData = JSON.parse(raw);
          sessionStorage.removeItem("convertLeadToContact");
          const name = (leadData.leadName || "").trim().split(" ");
          form.resetFields();
          form.setFieldsValue({
            name,
            phoneNumber: leadData.phoneNumber || "",
            email: leadData.email || "",
            companyName: leadData.companyName || "",
          });
          setEditingContact(null);
          setIsViewMode(false);
          setShowMoreFields(false);
          setEmailChecked(false);
          setPhoneChecked(false);
          setEmailError("");
          setPhoneError("");
          setIsModalOpen(true);
        } catch (e) {
          console.error("Failed to parse lead conversion data", e);
        }
      }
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

  /* ---------------- FETCH CONTACTS — all at once ─────────────── */
  const fetchContacts = async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);

      const typeName = getAutoContactTypeName().toLowerCase();
      // Step 1: Fetch first page to get total count
      const firstResponse = await instance.get(`/ContactDynamic/Paged`, {
        params: {
          industryId,
          pageNumber: 1,
          pageSize,
          search: search || undefined,
          typeName,
        },
      });

      const firstData = firstResponse.data?.data || [];
      const totalCount = firstResponse.data?.totalCount ?? firstData.length;
      const totalPages = Math.ceil(totalCount / pageSize); // ✅ fixed

      // Step 2: Fetch remaining pages in parallel
      const remainingRequests = [];
      for (let p = 2; p <= totalPages; p++) {
        remainingRequests.push(
          instance.get(`/ContactDynamic/Paged`, {
            params: {
              industryId,
              pageNumber: p,
              pageSize,
              search: search || undefined,
              typeName,
            },
          }),
        );
      }

      const remainingResponses = await Promise.all(remainingRequests);
      const allRawData = [
        ...firstData,
        ...remainingResponses.flatMap((res) => res.data?.data || []),
      ];

      // Step 3: Transform
      const transformedContacts = allRawData.map((item) => ({
        contactId: item.contact.contactId,
        industryId: item.contact.industryId,
        leadId: item.contact.leadId,
        contactTypeId: item.contact.contactTypeId,
        typeName: item.contact.typeName,
        name: item.contact.name,
        companyName: item.contact.companyName,
        billingAddress: item.contact.billingAddress,
        email: item.contact.email,
        phoneNumber: item.contact.phoneNumber,
        area: item.contact.area || "",
        countryId: item.contact.countryId
          ? Number(item.contact.countryId)
          : null,
        stateId: item.contact.stateId ? Number(item.contact.stateId) : null,
        cityId: item.contact.cityId ? Number(item.contact.cityId) : null,
        cityName: item.contact.cityName || "",
        stateName: item.contact.stateName || "",
        countryName: item.contact.countryName || "",
        leadSourceId: item.contact.leadSourceId,
        leadSourceName: item.contact.leadSourceName || "",
        pincode: item.contact.pincode,
        fields: Array.isArray(item.fields) ? item.fields : [],
      }));

      setAllContactsCache(transformedContacts);

      const filtered = applyColumnFilters(transformedContacts, columnFilters);
      setFilteredContacts(filtered);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: filtered.length,
      }));
    } catch (error) {
      console.error("fetchContacts error", error);
      setAllContactsCache([]);
      setFilteredContacts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchContacts(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  /* ---------------- VALIDATION ---------------- */
  const validateEmailUnique = async (email) => {
    if (!email) return;

    setValidating((prev) => ({ ...prev, email: true }));
    setEmailChecked(false);

    try {
      const typeName = getAutoContactTypeName().toLowerCase();

      const res = await instance.get(
        `/Contact/by-supplier/${industryId}/${typeName}`,
      );

      const contacts = Array.isArray(res.data)
        ? res.data
        : res.data?.data || [];

      const exists = contacts.some((item) => {
        const existingEmail = item.email?.toLowerCase().trim();

        // Ignore same record while editing
        if (editingContact && item.contactId === editingContact.contactId) {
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
  };

  const validatePhoneUnique = async (phone) => {
    if (!phone) return;

    setValidating((prev) => ({ ...prev, phone: true }));
    setPhoneChecked(false);

    try {
      const typeName = getAutoContactTypeName().toLowerCase();

      const res = await instance.get(
        `/Contact/by-supplier/${industryId}/${typeName}`,
      );

      const contacts = Array.isArray(res.data)
        ? res.data
        : res.data?.data || [];

      const exists = contacts.some((item) => {
        const existingPhone = item.phoneNumber?.trim();

        // Ignore same record while editing
        if (editingContact && item.contactId === editingContact.contactId) {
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
  };

  /* ---------------- INITIAL LOAD ---------------- */

  useEffect(() => {
    const init = async () => {
      await fetchFormFields(); // ✅ dynamic fields first
      await fetchColumnOrder(); // ✅ then column layout
      (fetchContacts(1, 10, ""), fetchCountries());
      fetchDataTypes();
      fetchContactTypes();
    };
    init();
  }, []);

  useEffect(() => {
    const leadData = location.state?.convertFromLead;
    console.log("location.state", location.state);
    if (!leadData) return;
    if (!contactTypes.length) return;

    const autoTypeId = getAutoContactTypeId();

    console.log(autoTypeId);

    // If contactTypes not loaded yet, store the leadId and handle after types load
    if (!autoTypeId) {
      setConvertedLeadId(leadData.leadId);
      return;
    }

    // Directly update contact type — no modal needed
    (async () => {
      try {
        console.log("Lead", leadData.leadId);
        console.log("Type", autoTypeId);
        const res = await instance.put(
          `/ContactDynamic/update-contact-type-by-lead/${leadData.leadId}?contactTypeId=${autoTypeId}`,
        );
        console.log(res);
        showSuccessToast("Lead converted to contact successfully");
        fetchContacts();
      } catch (err) {
        showErrorToast("Failed to convert lead to contact");
        console.error(err);
      }
    })();
  }, [location.state, contactTypes]); // add contactTypes as dependency

  /* ---------------- HELPERS ---------------- */
  const getContactTypeName = (contactTypeId) => {
    const type = contactTypes.find((t) => t.contactTypeId === contactTypeId);
    return type ? type.typeName : "-"; // ✅ typeName not contactTypeName
  };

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

  /* ---------------- RENDER DYNAMIC FIELD ---------------- */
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

  /* ---------------- ACTIONS ---------------- */
  const handleAdd = () => {
    setEditingContact(null);
    form.resetFields();
    setStates([]);
    setCities([]);
    setEmailError("");
    setPhoneError("");
    setEmailChecked(false);
    setPhoneChecked(false);
    resetShowMore();
    // ✅ ADD THESE — clear pincode state from previous session
    setPincodeError("");
    setPincodeAddressOptions([]);
    setShowAddressDropdown(false);
    setIsModalOpen(true);
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: "Are you sure you want to delete this contact?",
      content: "This action will deactivate the contact.",
      okText: "Yes, Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await instance.delete(
            `/ContactDynamic/${record.contactId}?isActive=0`,
          );
          showSuccessToast("Contact deleted successfully");
          fetchContacts();
        } catch (error) {
          console.error("Delete error:", error);
        }
      },
    });
  };

  const handleEdit = async (record) => {
    setEditingContact(record);
    setEmailError("");
    setPhoneError("");
    setEmailChecked(false);
    setPhoneChecked(false);
    setStates([]);
    setCities([]);
    setEditLoading(true); // ✅ Move this UP — show spinner immediately
    setIsModalOpen(true); // ✅ Open modal with spinner before setting values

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

    try {
      // ✅ First fetch all location data
      if (record.pincode && record.pincode.length === 6) {
        await fetchPincodeDetails(record.pincode);
      } else {
        if (record.countryId) {
          await fetchStatesByCountry(record.countryId);
        }
        if (record.stateId) {
          await fetchCitiesByState(record.stateId);
        }
      }

      if (record.area) {
        setPincodeAddressOptions((prev) =>
          prev.includes(record.area) ? prev : [record.area, ...prev],
        );
      }

      // ✅ Only set form values AFTER lists are loaded — so dropdowns resolve names correctly
      form.setFieldsValue({
        name: record.name || "",
        companyName: record.companyName || "",
        email: record.email || "",
        phoneNumber: record.phoneNumber || "",
        leadSourceId: record.leadSourceId || undefined,
        billingAddress: record.billingAddress || "",
        pincode: record.pincode || "",
        area: record.area || "",
        CountryId: record.countryId || undefined,
        StateId: record.stateId || undefined,
        CityId: record.cityId || undefined,
        ...dynamicValues,
      });
    } finally {
      setEditLoading(false); // ✅ Hide spinner only after everything is ready
    }
  };

  const handleView = (record) => {
    setEditingContact(record);
    setShowViewAdditional(false);
    setIsViewModalOpen(true);
  };

  const onFinish = async (values) => {
    try {
      setSaveLoading(true);

      const resolvedContactTypeId =
        contactTypes.find(
          (t) =>
            t.typeName?.toLowerCase() === "customer" ||
            t.typeName?.toLowerCase() === "client",
        )?.contactTypeId ?? null;

      const payload = {
        industryId,
        leadId: editingContact?.leadId ?? convertedLeadId ?? 0,
        contactTypeId: resolvedContactTypeId,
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
        leadSourceId: values.leadSourceId ? Number(values.leadSourceId) : 0,
        fields: [],
      };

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
            };
          });
      }

      if (editingContact) {
        await instance.put(
          `/ContactDynamic/${editingContact.contactId}`,
          payload,
        );
        showSuccessToast("Contact updated successfully");
      } else if (convertedLeadId) {
        // Lead → Contact conversion: just update the contact type, don't create duplicate
        const autoContactTypeId = getAutoContactTypeId();
        await instance.put(
          `/ContactDynamic/update-contact-type/${convertedLeadId}?contactTypeId=${autoContactTypeId}`,
        );
        showSuccessToast("Lead converted to contact successfully");
        setConvertedLeadId(null);
      } else {
        await instance.post("/ContactDynamic", payload);
        showSuccessToast("Contact added successfully");
      }

      setIsModalOpen(false);
      setEditingContact(null);
      resetShowMore();
      form.resetFields();
      fetchContacts();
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
    } finally {
      setSaveLoading(false);
    }
  };

  // /* ================= VALIDATE (uses bulk-upload endpoint) ================= */
  // const handleValidate = async (file) => {
  //   const formData = new FormData();
  //   formData.append("file", file);
  //   const contactTypeName = getAutoContactTypeName();
  //   try {
  //     const res = await instance.post(
  //       `/contact/bulk-upload?industryId=${industryId}&contactTypeName=${contactTypeName}`,
  //       formData,
  //       { headers: { "Content-Type": "multipart/form-data" } }
  //     );
  //     // 200 — no errors, upload already succeeded
  //     showSuccessToast(`${contactTypeName}s uploaded successfully`);
  //     await fetchFormFields();
  //     await fetchColumnOrder();
  //     await fetchContacts();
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
    const contactTypeName = getAutoContactTypeName();
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await instance.post(
        `/contact/bulk-upload?industryId=${industryId}&contactTypeName=${contactTypeName}&skipErrors=${skipErrors}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      if (!res?.data?.success)
        throw new Error(res?.data?.message || "Upload failed");
      //  showSuccessToast(`${contactTypeName}s uploaded successfully`);
      await fetchFormFields();
      await fetchColumnOrder();
      await fetchContacts();
    } catch (err) {
      return Promise.reject(err); // ✅
    }
  };

  /* ── Build allColumnsMap for useColumnOrder ─────────────────────────────── */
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
      // ── Column-level search filter ─────────────────────────────────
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

    companyName: {
      key: "companyName",
      title: "Company Name",
      dataIndex: "companyName",
      ...getColumnSearchProps("companyName"),
      render: (text) => <span>{text || "-"}</span>,
    },

    leadSource: {
      key: "leadSource",
      title: "Lead Source",
      dataIndex: "leadSourceName",
      render: (text) => <span>{text || "-"}</span>,
    },

    billingAddress: {
      key: "billingAddress",
      title: "Billing Address",
      dataIndex: "billingAddress",
      render: (text) => <span>{text || "-"}</span>,
    },

    area: {
      key: "area",
      title: "Area",
      dataIndex: "area",
      // ...getColumnSearchProps("area"),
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

    pincode: {
      key: "pincode",
      title: "Pincode",
      dataIndex: "pincode",
      // ...getColumnSearchProps("pincode"),
      render: (text) => <span>{text || "-"}</span>,
    },

    cityName: {
      key: "cityName",
      title: "City",
      dataIndex: "cityName",
      // ...getColumnSearchProps("cityName"),
      render: (text) => text || "-",
    },

    // ── Contact Type: dropdown multi-select filter (like Lead Status) ──
    contactType: {
      key: "contactType",
      title: "Contact Type",
      dataIndex: "typeName",
      // filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
      //   <div style={{ padding: 8, minWidth: 180 }} onKeyDown={(e) => e.stopPropagation()}>
      //     <div style={{ marginBottom: 8, maxHeight: 200, overflowY: "auto" }}>
      //       {contactTypes.map((ct) => (
      //         <div
      //           key={ct.contactTypeId}
      //           style={{
      //             padding: "6px 10px",
      //             cursor: "pointer",
      //             borderRadius: 6,
      //             marginBottom: 2,
      //             background: selectedKeys.includes(ct.contactTypeId) ? "#e6f4ff" : "transparent",
      //             color: selectedKeys.includes(ct.contactTypeId) ? "#1677ff" : "inherit",
      //             fontWeight: selectedKeys.includes(ct.contactTypeId) ? 600 : 400,
      //             transition: "background 0.15s",
      //           }}
      //           onClick={() =>
      //             setSelectedKeys(
      //               selectedKeys.includes(ct.contactTypeId)
      //                 ? selectedKeys.filter((k) => k !== ct.contactTypeId)
      //                 : [...selectedKeys, ct.contactTypeId]
      //             )
      //           }
      //         >
      //           {ct.contactTypeName}
      //         </div>
      //       ))}
      //     </div>
      //     <Space>
      //       <AntdButton
      //         type="primary"
      //         icon={<SearchOutlined />}
      //         size="small"
      //         onClick={() => {
      //           confirm();
      //           const newFilters = {
      //             ...columnFilters,
      //             contactTypeIds: selectedKeys.length > 0 ? [...selectedKeys] : undefined,
      //           };
      //           if (!selectedKeys.length) delete newFilters.contactTypeIds;
      //           setColumnFilters(newFilters);
      //           const filtered = applyColumnFilters(allContactsCache, newFilters);
      //           setFilteredContacts(filtered);
      //           setPagination((prev) => ({ ...prev, current: 1, total: filtered.length }));
      //         }}
      //         style={{ width: 90 }}
      //       >
      //         Filter
      //       </AntdButton>
      //       <AntdButton
      //         size="small"
      //         onClick={() => {
      //           clearFilters?.();
      //           confirm();
      //           const newFilters = { ...columnFilters };
      //           delete newFilters.contactTypeIds;
      //           setColumnFilters(newFilters);
      //           const filtered = applyColumnFilters(allContactsCache, newFilters);
      //           setFilteredContacts(filtered);
      //           setPagination((prev) => ({ ...prev, current: 1, total: filtered.length }));
      //         }}
      //         style={{ width: 90 }}
      //       >
      //         Reset
      //       </AntdButton>
      //       <AntdButton type="primary" size="small" onClick={close}>
      //         Close
      //       </AntdButton>
      //     </Space>
      //   </div>
      // ),
      // filterIcon: (filtered) => (
      //   <SearchOutlined style={{ color: filtered ? "#ffffff" : undefined }} />
      // ),
      render: (text) => {
        const colorMap = {
          Customer: "green",
          Client: "blue",
          Primary: "green",
          Secondary: "blue",
          Billing: "orange",
          Technical: "geekblue",
        };
        return <Tag color={colorMap[text] || "purple"}>{text}</Tag>;
      },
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

  // ── Dynamic columns map ───────────────────────────────────────────────────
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

  /* ── useColumnOrder hook ─────────────────────────────────────────────────── */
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
    moduleName: "contact",
    fieldNameToColumnKey: CONTACT_FIELD_NAME_TO_COLUMN_KEY,
    staticMiddleKeys: CONTACT_STATIC_MIDDLE_KEYS,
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

  // ── current page slice ───────────────────────────────────────────
  const currentPageContacts = getPageSlice(
    filteredContacts,
    pagination.current,
    pagination.pageSize,
  );

  /* ---------------- JSX ---------------- */
  return (
    <>
      {/* <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10, marginRight: 20 }}>
        <ColumnSettingsPopover
          draggableItems={draggableItems}
          staticColumns={STATIC_COLUMNS}
          visibleColumns={visibleColumns}
          dynamicVisibleColumns={dynamicVisibleColumns}
          onVisibilityApiCall={updateVisibility}
          onVisibilityChange={(key, checked, isDynamic) => {
            if (isDynamic) setDynamicVisibleColumns((prev) => ({ ...prev, [key]: checked }));
            else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
          }}
          dragItem={dragItem}
          dragOver={dragOver}
          onMoveColumn={moveColumn}
        />
      </div> */}

      <Main
        title={`${getAutoContactTypeName()}s`}
        addButtonTitle={getAutoContactTypeName()}
        columns={columns}
        dataSource={currentPageContacts}
        loading={loading}
        rowKey="contactId"
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: filteredContacts.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) =>
            setPagination((prev) => ({ ...prev, current: 1, pageSize: size })),
          showTotal: (total, range) =>
            `${range[0]}–${range[1]} of ${total} ${getAutoContactTypeName().toLowerCase()}s`,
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
            {/* <AntdButton
              icon={<UploadOutlined />}
              type="primary"
              className="custom-btn"
              onClick={() => setBulkUploadOpen(true)}
            >
              Bulk Upload
            </AntdButton> */}
            <ColumnSettingsPopover
              draggableItems={draggableItems}
              staticColumns={STATIC_COLUMNS}
              visibleColumns={visibleColumns}
              dynamicVisibleColumns={dynamicVisibleColumns}
              onVisibilityApiCall={updateVisibility}
              onVisibilityChange={(key, checked, isDynamic) => {
                if (isDynamic)
                  setDynamicVisibleColumns((prev) => ({
                    ...prev,
                    [key]: checked,
                  }));
                else setVisibleColumns((prev) => ({ ...prev, [key]: checked }));
              }}
              dragItem={dragItem}
              dragOver={dragOver}
              onMoveColumn={moveColumn}
              onResetLayout={handleResetLayout}
            />
            <RefreshButton
              onRefresh={() =>
                fetchContacts(1, pagination.pageSize, searchText)
              }
            />
          </>
        }
      />

      {/* ADD / EDIT MODAL */}
      <Modal
        title={
          editingContact
            ? `Edit ${getAutoContactTypeName()}`
            : `Add ${getAutoContactTypeName()}`
        }
        open={isModalOpen}
        maskClosable={false}
        keyboard={false}
        onCancel={() => {
          setIsModalOpen(false);
          setIsViewMode(false);
          setEditingContact(null);
          setEditLoading(false);
          resetShowMore();
          form.resetFields();
        }}
        footer={[
          <AntdButton
            style={{ width: 80, height: 36 }}
            key="cancel"
            onClick={() => {
              setIsModalOpen(false);
              setEditLoading(false);
              setShowMoreFields(false);
              form.resetFields();
            }}
          >
            Cancel
          </AntdButton>,
          <AntdButton
            key="submit"
            style={{ width: 80, height: 36 }}
            type="primary"
            className="custom-btn"
            loading={saveLoading}
            onClick={() => form.submit()}
          >
            {editingContact ? "Update" : "Submit"}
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
              <Col xs={24} md={8}>
                <Form.Item
                  name="name"
                  label="Name"
                  rules={[
                    { required: true, message: "Please enter Name" },
                    { min: 3, message: "Name must be at least 3 characters" },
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
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="companyName"
                  label="Company Name"
                  rules={[
                    {
                      min: 3,
                      message: "Company name must be at least 3 characters",
                    },
                    max30Chars,
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();
                        const trimmed = value.trim();

                        const letterCount = (trimmed.match(/[a-zA-Z]/g) || [])
                          .length;
                        const digitCount = (trimmed.match(/\d/g) || []).length;

                        // Rule 1: must have at least one letter
                        if (letterCount === 0) {
                          return Promise.reject(
                            new Error(
                              "Company Name cannot contain more digits than letters",
                            ),
                          );
                        }

                        // Rule 2: max 3 digits allowed
                        if (digitCount > 3) {
                          return Promise.reject(
                            new Error(
                              "Company Name cannot contain more than 3 digits",
                            ),
                          );
                        }

                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input />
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
                    placeholder="example@gmail.com"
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
                        setShowAddressDropdown(false);
                        setPincodeError("");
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
                {/* ✅ ADD THIS HINT */}
                <p
                  style={{
                    fontSize: 12,
                    color: "#888",
                    marginTop: -12,
                    marginBottom: 8,
                  }}
                >
                  Enter a valid 6-digit pincode — City, State, Country & Area
                  will be filled automatically.
                </p>
                {pincodeLoading && (
                  <p
                    style={{
                      fontSize: 12,
                      color: "#1677ff",
                      marginTop: -4,
                      marginBottom: 8,
                    }}
                  >
                    ⏳ Fetching location details...
                  </p>
                )}
                {!pincodeLoading && pincodeError && (
                  <p
                    style={{
                      fontSize: 12,
                      color: "#ff4d4f",
                      marginTop: -4,
                      marginBottom: 8,
                    }}
                  >
                    ❌ {pincodeError}
                  </p>
                )}

                {!pincodeLoading && pincodeAddressOptions.length > 0 && (
                  <p
                    style={{
                      fontSize: 12,
                      color: "#52c41a",
                      marginTop: -4,
                      marginBottom: 8,
                    }}
                  >
                    ✓ City, State & Country auto-filled — select your area
                    below.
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
                      option?.children
                        ?.toLowerCase()
                        .includes(input.toLowerCase())
                    }
                    onChange={(val) => {
                      form.setFieldsValue({ area: val, billingAddress: val });
                    }}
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
                {pincodeAddressOptions.length > 0 && (
                  <p
                    style={{
                      fontSize: 12,
                      color: "#52c41a",
                      marginTop: -12,
                      marginBottom: 8,
                    }}
                  >
                    ✓ Areas auto-fetched from pincode — please select one.
                  </p>
                )}
              </Col>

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

              <Col xs={16}>
                <Form.Item name="billingAddress" label="Billing Address">
                  <Input.TextArea
                    rows={3}
                    placeholder="Enter full billing address"
                  />
                </Form.Item>
              </Col>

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

      {/* VIEW MODAL */}
      <Modal
        title="Contact Details"
        open={isViewModalOpen}
        onCancel={() => {
          setIsViewModalOpen(false);
          setEditingContact(null);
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
        {editingContact && (
          <>
            <p>
              <strong>Contact Type:</strong>{" "}
              {getContactTypeName(editingContact.contactTypeId)}
            </p>
            <p>
              <strong>Name:</strong> {editingContact.name || "-"}
            </p>
            <p>
              <strong>Company:</strong> {editingContact.companyName || "-"}
            </p>
            <p>
              <strong>Billing Address:</strong>{" "}
              {editingContact.billingAddress || "-"}
            </p>
            <p>
              <strong>Email:</strong> {editingContact.email || "-"}
            </p>
            <p>
              <strong>Phone:</strong> {editingContact.phoneNumber || "-"}
            </p>
            <p>
              <strong>Area:</strong> {editingContact.area || "-"}
            </p>
            <p>
              <strong>Pincode:</strong> {editingContact.pincode || "-"}
            </p>
            <p>
              <strong>City:</strong> {editingContact.cityName || "-"}
            </p>
            <p>
              <strong>State:</strong> {editingContact.stateName || "-"}
            </p>
            <p>
              <strong>Country:</strong> {editingContact.countryName || "-"}
            </p>

            {editingContact.fields?.length > 0 && (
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
                    {editingContact.fields.map((field) => (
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

      <BulkUploadModal
        open={bulkUploadOpen}
        setOpen={setBulkUploadOpen}
        title="Bulk Contact Upload"
        entity="contact"
        contactTypeName={getAutoContactTypeName()}
        onUpload={handleBulkUpload}
        // onValidate={handleValidate}
      />
    </>
  );
};

export default ContactsCRMDashboard;
