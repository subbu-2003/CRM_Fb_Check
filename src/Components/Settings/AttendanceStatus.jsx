import { useState, useEffect, useCallback } from "react";
import { message } from "antd";
import Main from "../../layout/Main";
import PopupModal from "../../utils/PopupModal";
import { getActionColumn } from "../../utils/ActionModal";
import { getColumnFilterProps } from "../../utils/tableFilters";
import instance from "../../Axios";
import { PlusCircleOutlined } from "@ant-design/icons";
import Button from "../../Components/button/button"; // adjust path if needed
import { InputNumber } from "antd";

function AttendanceStatus() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [modalState, setModalState] = useState({ type: null, record: null });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const closeModal = () => setModalState({ type: null, record: null });

  // ── Fetch ───────────────────────────────────────
  const fetchLateData = useCallback(
    async (page = 1, pageSize = 10, search = "") => {
      try {
        setLoading(true);
        const res = await instance.get(`/AttendanceStatus/${industryId}`, {
          params: {
            pageNumber: page,
            pageSize,
            ...(search ? { search } : {}),
          },
        });
        const raw = res.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
            ? raw.data
            : [];

        const tableData = list.map((item) => ({
          key: item.id,
          id: item.id,
          status: item.status,
          description: item.description,
        }));

        setData(tableData);
        setPagination((prev) => ({
          ...prev,
          current: page,
          pageSize,
          total: raw?.totalCount || list.length,
        }));
      } catch (err) {
        console.error(err);
        message.error("Failed to fetch attendance status");
      } finally {
        setLoading(false);
      }
    },
    [industryId],
  );

  useEffect(() => {
    fetchLateData();
  }, []);

  const filteredData = searchText.trim()
    ? data.filter(
        (item) =>
          item.status?.toLowerCase().includes(searchText.toLowerCase()) ||
          item.description?.toLowerCase().includes(searchText.toLowerCase()),
      )
    : data;

  // ── Submit ──────────────────────────────────────
  const handleSubmit = async (values) => {
    try {
      setSubmitLoading(true);
      const isEdit = modalState.type === "edit";

      // ← add duplicate check
      const isDuplicate = data.some(
        (item) =>
          item.status?.toLowerCase() === values.status?.trim().toLowerCase() &&
          item.description?.toLowerCase() ===
            values.description?.trim().toLowerCase() &&
          (!isEdit || item.id !== modalState.record.id),
      );

      if (isDuplicate) {
        message.error(
          "Attendance Status with same Status and Description already exists!",
        );
        setSubmitLoading(false);
        return;
      }

      const payload = {
        id: isEdit ? modalState.record.id : 0,
        industryId,
        status: values.status,
        description: values.description,
      };

      if (isEdit) {
        await instance.put(`/AttendanceStatus`, payload);
      } else {
        await instance.post(`/AttendanceStatus`, payload);
      }

      message.success(
        `Attendance Status ${isEdit ? "updated" : "created"} successfully`,
      );
      closeModal();
      fetchLateData(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      console.error(err);
      message.error("Save failed");
    } finally {
      setSubmitLoading(false);
    }
  };

  // ── Delete ──────────────────────────────────────
  const handleDelete = async (record) => {
    try {
      await instance.delete(`/AttendanceStatus/${record.id}`);
      message.success("Deleted successfully");
      fetchLateData(pagination.current, pagination.pageSize, searchText);
    } catch (err) {
      console.error(err);
      message.error("Delete failed");
    }
  };

  // ── Form Fields ─────────────────────────────────
  const LATE_FIELDS = [
    {
      name: "status",
      label: "Status",
      placeholder: "Enter status",
      required: true,
      colSpan: 12,
      rules: [
        { required: true, message: "Please enter status" },
        {
          validator: (_, value) => {
            if (!value) return Promise.resolve();
            const isEdit = modalState.type === "edit";
            const isDuplicate = data.some(
              (item) =>
                item.status?.toLowerCase() === value.trim().toLowerCase() &&
                (!isEdit || item.id !== modalState.record?.id),
            );
            if (isDuplicate) {
              return Promise.reject(new Error("Status already exists"));
            }
            return Promise.resolve();
          },
        },
      ],
    },
    {
      name: "description",
      label: "Description",
      placeholder: "Enter description",
      required: true,
      colSpan: 12,
      rules: [
        { required: true, message: "Please enter description" },
        {
          validator: (_, value) => {
            if (!value) return Promise.resolve();
            const isEdit = modalState.type === "edit";
            const isDuplicate = data.some(
              (item) =>
                item.description?.toLowerCase() ===
                  value.trim().toLowerCase() &&
                (!isEdit || item.id !== modalState.record?.id),
            );
            if (isDuplicate) {
              return Promise.reject(new Error("Description already exists"));
            }
            return Promise.resolve();
          },
        },
      ],
    },
  ];

  // ── Columns ─────────────────────────────────────
  const columns = [
    {
    title: "S.No",
    key: "serialNo",
    render: (_, __, index) => index + 1,
  },
    { title: "Status", dataIndex: "status" },
    { title: "Description", dataIndex: "description" },
    // getActionColumn({
    //   roleName: "Admin",
    //   onEdit: (record) => setModalState({ type: "edit", record }),
    //   onDelete: handleDelete,
    //   recordNameKey: "status",
    // }),
  ];

  return (
    <>
      <Main
        title="Attendance Status"
        columns={columns}
        dataSource={filteredData}
        loading={loading}
        rowKey="key"
        showSearch
        searchValue={searchText}
        onSearchChange={(val) => setSearchText(val)}
        addButtonTitle={null}
        onAddClick={undefined}
        // extraActions={
        //   <Button
        //     text="Attendance Status"
        //     icon={<PlusCircleOutlined />}
        //     className="custom-btn p-4 fw-semibold"
        //     onClick={() => {
        //       setModalState({ type: "add", record: null });
        //     }}
        //   />
        // }
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) =>
            fetchLateData(page, pageSize, searchText),
          onShowSizeChange: (_, size) => fetchLateData(1, size, searchText),
        }}
      />

      <PopupModal
        modalState={modalState}
        onClose={closeModal}
        onSubmit={handleSubmit}
        confirmLoading={submitLoading}
        title="Attendance Status"
        fields={LATE_FIELDS}
        initialValues={
          modalState.record
            ? {
                status: modalState.record.status,
                description: modalState.record.description,
              }
            : null
        }
        width={500}
      />
    </>
  );
}

export default AttendanceStatus;
