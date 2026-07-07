import React, { useState, useMemo, useEffect } from "react";
import { Button, Modal, Select, Form, message } from "antd";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import SelectAllModal from "../../../utils/SelectAllModal";
import instance from "../../../Axios";
import RefreshButton from "../../../Components/button/RefreshButton";

const { Option } = Select;

const AssignTemplateModal = ({
  open,
  onClose,
  onSubmit,
  templates,
  submitting,
  selectedCount,
}) => {
  const [form] = Form.useForm();

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  const handleSubmit = () => {
    form
      .validateFields()
      .then((values) => {
        onSubmit(values);
        form.resetFields();
      })
      .catch(() => {});
  };

  return (
    <Modal
      title={`Assign Holiday Template ${selectedCount > 0 ? `(${selectedCount} employees selected)` : ""}`}
      open={open}
      onCancel={handleClose}
      maskClosable={false}
      footer={null}
      width={460}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          name="holidayTemplateId"
          label="Select Holiday Template"
          rules={[
            { required: true, message: "Please select a holiday template" },
          ]}
        >
          <Select
            placeholder="Select a template"
            showSearch
            filterOption={(input, option) =>
              option?.label?.toLowerCase().includes(input.toLowerCase())
            }
          >
            {templates.map((t) => (
              <Option
                key={t.holidayTemplateId}
                value={t.holidayTemplateId}
                label={`${t.templateName} (${t.year}) — ${t.holidayCount} holidays`} // ← add
              >
                {t.templateName} ({t.year}) — {t.holidayCount} holidays
              </Option>
            ))}
          </Select>
        </Form.Item>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            marginTop: 8,
          }}
        >
          <Button
            className="custom-btn-outline"
            disabled={submitting}
            onClick={handleClose}
            style={{ height: 36, padding: '0 16px', fontWeight: 'normal' }}
          >
            Cancel
          </Button>
          <Button
            type="primary"
            className="custom-btn"
            loading={submitting}
            onClick={handleSubmit}
            style={{ height: 36, padding: '0 16px', fontWeight: 'normal' }}
          >
            Assign
          </Button>
        </div>
      </Form>
    </Modal>
  );
};

const HolidayAssign = () => {
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [data, setData] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedRowsMap, setSelectedRowsMap] = useState({});

  const [selectAllModalVisible, setSelectAllModalVisible] = useState(false);
  const [isAllPagesSelected, setIsAllPagesSelected] = useState(false);
  const [allPagesData, setAllPagesData] = useState([]);
  const [searchText, setSearchText] = useState("");

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const industryId = Number(localStorage.getItem("industryId")) || 1; // ✅

  const currentPageKeys = useMemo(() => data.map((r) => r.key), [data]);

  const fetchEmployees = async (page = 1, pageSize = 10, search = "") => {
    try {
      setLoading(true);

      const res = await instance.get(`/HolidayAssignment/industry/paged`, {
        params: {
          industryId,
          pageNumber: page,
          pageSize: pageSize,
          search: search || undefined,
        },
      });

      const raw = res.data;
      const list = raw?.data || [];

      const formatted = list.map((emp) => ({
        key: emp.employeeId, // 👈 for rowKey
        employeeCode: emp.employeeCode, // 👈 ADD THIS
        name: emp.employeeName,
        department: emp.department || "-",
        designation: emp.designation || "-",
        template: emp.templateAssigned || "-",
      }));

      setData(formatted);

      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: raw?.totalCount || 0, // 🔥 IMPORTANT
      }));
    } catch {
      // message.error("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllPages = async () => {
    try {
      const res = await instance.get(`/HolidayAssignment/industry/paged`, {
        params: {
          industryId,
          pageNumber: 1,
          pageSize: pagination.total || 9999,
          search: searchText || undefined,
        },
      });

      const raw = res.data;
      const list = raw?.data || [];

      return list.map((emp) => ({
        key: emp.employeeId,
        employeeCode: emp.employeeCode,
        name: emp.employeeName,
        department: emp.department || "-",
        designation: emp.designation || "-",
        template: emp.templateAssigned || "-",
      }));
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  useEffect(() => {
    setIsAllPagesSelected(false);
    setAllPagesData([]);
    setSelectedRowKeys([]);
    setSelectedRowsMap({});
  }, [searchText]);

  const fetchTemplates = async () => {
    try {
      const res = await instance.get(`/HolidayTemplate/industry/${industryId}`);
      const list = res.data.data ?? res.data;
      setTemplates(list);
    } catch {
      // message.error("Failed to load holiday templates");
    }
  };

  useEffect(() => {
    fetchEmployees(1, pagination.pageSize, "");
    fetchTemplates();
  }, []);

  const handlePageChange = (page, pageSize) => {
    fetchEmployees(page, pageSize, searchText);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEmployees(1, pagination.pageSize, searchText);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchText]);

  const handleAssignClick = () => {
    const count = isAllPagesSelected
      ? allPagesData.length
      : selectedRowKeys.length;

    if (count === 0) {
      message.warning("Please select at least one employee");
      return;
    }

    setModalOpen(true);
  };

  const handleSubmit = async (values) => {
    try {
      setSubmitting(true);
      const payload = {
        industryId,
        holidayTemplateId: values.holidayTemplateId,
        employeeIds: isAllPagesSelected
          ? allPagesData.map((r) => r.key)
          : selectedRowKeys,
      };
      await instance.post(`/HolidayAssignment/assign`, payload);
      message.success(
        `Holiday template assigned to ${selectedRowKeys.length} employee(s) successfully`,
      );
      setModalOpen(false);
      setSelectedRowKeys([]);
      fetchEmployees();
    } catch (err) {
      console.error("Assign error:", err);
      message.error("Failed to assign holiday template");
    } finally {
      setSubmitting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        title: "Employee Code",
        dataIndex: "employeeCode",
        ...getColumnFilterProps(data, "employeeCode"),
      },
      {
        title: "Employee Name",
        dataIndex: "name",
        ...getColumnFilterProps(data, "name"),
      },
      {
        title: "Department",
        dataIndex: "department",
        ...getColumnFilterProps(data, "department"),
      },
      {
        title: "Designation",
        dataIndex: "designation",
        ...getColumnFilterProps(data, "designation"),
      },
      {
        title: "Template Assigned",
        dataIndex: "template",
        render: (text) =>
          text === "-" ? <span className="text-muted">-</span> : text,
      },
    ],
    [data],
  );

  const rowSelection = {
    selectedRowKeys: isAllPagesSelected
      ? allPagesData.map((r) => r.key)
      : selectedRowKeys,

    onChange: (keys, rows) => {
      if (isAllPagesSelected) {
        setIsAllPagesSelected(false);
        setAllPagesData([]);
      }

      setSelectedRowKeys((prev) => {
        const otherPageKeys = prev.filter((k) => !currentPageKeys.includes(k));
        return [...otherPageKeys, ...keys];
      });

      setSelectedRowsMap((prev) => {
        const next = { ...prev };

        currentPageKeys.forEach((k) => {
          if (!keys.includes(k)) delete next[k];
        });

        rows.forEach((r) => {
          next[r.key] = r;
        });

        return next;
      });
    },

    onSelectAll: (selected) => {
      if (selected) {
        const morePagesExist = pagination.total > pagination.pageSize;

        if (morePagesExist) {
          setSelectAllModalVisible(true);
        } else {
          const map = {};

          data.forEach((r) => {
            map[r.key] = r;
          });

          setSelectedRowKeys(currentPageKeys);
          setSelectedRowsMap(map);
        }
      } else {
        setIsAllPagesSelected(false);
        setAllPagesData([]);
        setSelectedRowKeys([]);
        setSelectedRowsMap({});
      }
    },
  };

  const handleSelectThisPage = () => {
    const map = {};

    data.forEach((r) => {
      map[r.key] = r;
    });

    setSelectedRowKeys(currentPageKeys);
    setSelectedRowsMap(map);

    setIsAllPagesSelected(false);
    setAllPagesData([]);
    setSelectAllModalVisible(false);
  };

  const handleSelectAllPages = async () => {
    setSelectAllModalVisible(false);

    setLoading(true);
    const rows = await fetchAllPages();
    setLoading(false);

    setAllPagesData(rows);
    setIsAllPagesSelected(true);

    const map = {};

    rows.forEach((r) => {
      map[r.key] = r;
    });

    setSelectedRowsMap(map);
    setSelectedRowKeys(rows.map((r) => r.key));
  };

  return (
    <>
      <SelectAllModal
        open={selectAllModalVisible}
        onCancel={() => setSelectAllModalVisible(false)}
        onSelectPage={handleSelectThisPage}
        onSelectAll={handleSelectAllPages}
        pageSize={pagination.pageSize}
        total={pagination.total}
      />
      <Main
        title="Holiday Assign"
        subTitle={`Selected: ${
          isAllPagesSelected ? allPagesData.length : selectedRowKeys.length
        }`}
        columns={columns}
        dataSource={data}
        rowKey="key"
        rowSelection={rowSelection}
        showSearch
        searchValue={searchText}
        onSearchChange={(value) => setSearchText(value)}
        addButtonTitle="Holiday Assign"
        onAddClick={() => setModalOpen(true)}
        addButtonDisabled={
          (isAllPagesSelected 
            ? allPagesData.length
            : selectedRowKeys.length) === 0
        }
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: handlePageChange,
          onShowSizeChange: (_, size) => {
            fetchEmployees(1, size, searchText);
          },
        }}
        loading={loading}
        extraActions={
          <RefreshButton
            onRefresh={() =>
              fetchEmployees(pagination.current, pagination.pageSize, searchText)
            }
          />
        }
      />

      <AssignTemplateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        templates={templates}
        submitting={submitting}
        selectedCount={
          isAllPagesSelected ? allPagesData.length : selectedRowKeys.length
        }
      />
    </>
  );
};

export default HolidayAssign;
