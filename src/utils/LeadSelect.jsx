import { useEffect, useState } from "react";
import {
  Select,
  Button,
  Modal,
  Form,
  Input,
  DatePicker,
  Popconfirm,
  Spin,
  Row,
  Col,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusCircleOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import instance from "../Axios";

const LeadSelect = ({
  value,
  onChange,
  industryId,
  disabled,
}) => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [validating, setValidating] = useState({ email: false, phone: false });
const [emailError, setEmailError] = useState("");
const [phoneError, setPhoneError] = useState("");
const [emailChecked, setEmailChecked] = useState(false);
const [phoneChecked, setPhoneChecked] = useState(false);
  const [form] = Form.useForm();

  /* ================= FETCH LEADS ================= */
  const fetchLeads = async () => {
    if (!industryId) {
      setLeads([]);
      return;
    }

    setLoading(true);
    try {
      const res = await instance.get("/Lead");

      const filtered =
        res.data?.filter(
          (l) => l.industryId === Number(industryId)
        ) || [];

      setLeads(filtered);
    } catch (err) {
      console.error("Failed to load leads", err);
    } finally {
      setLoading(false);
    }
  };

  const validateEmailUnique = async (email) => {
  if (!email) return;

  setValidating((prev) => ({ ...prev, email: true }));
  setEmailChecked(false);

  try {
    const res = await instance.get(`/LeadDynamic/all/${industryId}`);
    const leads = res.data?.data || [];

    const exists = leads.some((item) => {
      const leadData = item.lead || item.leadRead || item;

      if (editingLead && leadData.leadId === editingLead.leadId) return false;

      return (
        leadData?.email?.toLowerCase().trim() ===
        email.toLowerCase().trim()
      );
    });

    if (exists) {
      setEmailError("Email already exists");
      form.setFields([{ name: "email", errors: ["Email already exists"] }]);
      setEmailChecked(false);
      return;
    }

    setEmailError("");
    setEmailChecked(true);
    form.setFields([{ name: "email", errors: [] }]);
  } catch (err) {
    setEmailChecked(false);
  } finally {
    setValidating((prev) => ({ ...prev, email: false }));
  }
};

const validatePhoneUnique = async (phone) => {
  if (!phone) return;

  setValidating((prev) => ({ ...prev, phone: true }));
  setPhoneChecked(false);

  try {
    const res = await instance.get(`/LeadDynamic/all/${industryId}`);
    const leads = res.data?.data || [];

    const exists = leads.some((item) => {
      const leadData = item.lead || item.leadRead || item;

      if (editingLead && leadData.leadId === editingLead.leadId) return false;

      return leadData?.phoneNumber?.trim() === phone.trim();
    });

    if (exists) {
      setPhoneError("Phone already exists");
      form.setFields([{ name: "phoneNumber", errors: ["Phone already exists"] }]);
      setPhoneChecked(false);
      return;
    }

    setPhoneError("");
    setPhoneChecked(true);
    form.setFields([{ name: "phoneNumber", errors: [] }]);
  } catch (err) {
    console.error(err);
  } finally {
    setValidating((prev) => ({ ...prev, phone: false }));
  }
};



  useEffect(() => {
    fetchLeads();
  }, [industryId]);



  /* ================= SAVE (CREATE / UPDATE) ================= */
  const handleSave = async () => {
    const values = await form.validateFields();

    const payload = {
      industryId: Number(industryId),
      assignedToEmployeeId: 1,
      leadStatusId: 1,
      leadName: values.leadName,
      companyName: values.companyName,
      email: values.email,
      phoneNumber: values.phoneNumber,
      leadSource: values.leadSource,
      nextFollowupDate: values.nextFollowupDate
        ? values.nextFollowupDate.toISOString()
        : null,
    };

    try {
      if (editingLead) {
        await instance.put(`/Lead/${editingLead.leadId}`, {
          ...payload,
          modifiedBy:
            localStorage.getItem("employeeId") || "admin",
        });
      } else {
        await instance.post("/Lead", {
          ...payload,
          createdBy:
            localStorage.getItem("employeeId") || 1,
        });
      }

      setModalOpen(false);
      setEditingLead(null);
      form.resetFields();
      fetchLeads();
    } catch (err) {
      console.error("Failed to save lead", err.response?.data || err);
    }
  };

  /* ================= DELETE ================= */
  const handleDelete = async (leadId) => {
    try {
      await instance.delete(`/Lead/${leadId}`);
      fetchLeads();

      if (value === leadId) {
        onChange?.(undefined);
      }
    } catch (err) {
      console.error("Failed to delete lead", err);
    }
  };

  return (
    <>
      <Input.Group compact style={{ display: "flex" }}>
        <Select
          placeholder="Select Lead"
          value={value}
          style={{ flex: 1 }}
          disabled={disabled}
          allowClear
          loading={loading}
          onChange={onChange}
          showSearch
          optionLabelProp="label"
          optionFilterProp="label"
          notFoundContent={loading ? <Spin size="small" /> : "No leads"}
        >
          {leads.map((lead) => (
            <Select.Option
              key={lead.leadId}
              value={lead.leadId}
              label={lead.leadName}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>{lead.leadName}</span>

                <span
                  style={{ display: "flex", gap: 10 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <EditOutlined
                    style={{ color: "#1890ff" }}
                    onClick={() => {
                      setEditingLead(lead);
                      form.setFieldsValue({
                        ...lead,
                        nextFollowupDate:
                          lead.nextFollowupDate
                            ? dayjs(lead.nextFollowupDate)
                            : null,
                      });
                      setModalOpen(true);
                    }}
                  />

                  <Popconfirm
                    title="Delete this lead?"
                    onConfirm={() =>
                      handleDelete(lead.leadId)
                    }
                  >
                    <DeleteOutlined style={{ color: "red" }} />
                  </Popconfirm>
                </span>
              </div>
            </Select.Option>
          ))}
        </Select>

        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setEditingLead(null);
            form.resetFields();
              setEmailChecked(false);
              setPhoneChecked(false);
              setEmailError("");
              setPhoneError("");
            setModalOpen(true);
          }}
          className="custom-btn"
        />
      </Input.Group>

      {/* ================= MODAL ================= */}
      <Modal
        title={editingLead ? "Edit Lead" : "Add Lead"}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingLead(null);
        }}
        onOk={handleSave}
        okText={editingLead ? "Update" : "Save"}
        width={700}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="leadName"
                label="Lead Name"
                rules={[{ required: true }]}
              >
                <Input />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item name="companyName" label="Company">
                <Input />
              </Form.Item>
            </Col>

            <Col span={12}>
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
  rules={[
    {
      pattern:
        /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
      message: "Enter valid email",
    },
  ]}
>
  <Input
    onBlur={(e) => validateEmailUnique(e.target.value)}
  />
</Form.Item>
            </Col>

            <Col span={12}>
             <Form.Item
  name="phoneNumber"
  label="Phone"
  rules={[
    { required: true, message: "Phone required" },
    {
      pattern: /^[0-9]{10}$/,
      message: "Enter valid 10 digit phone",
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
    maxLength={10}
    onBlur={(e) => validatePhoneUnique(e.target.value)}
  />
</Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item name="leadSource" label="Lead Source">
                <Input />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                name="nextFollowupDate"
                label="Next Follow-up"
              >
                <DatePicker
                  showTime
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

export default LeadSelect;
