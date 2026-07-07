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
import RefreshButton from "../button/RefreshButton";

function Late() {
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
        const res = await instance.get(`/Late/industry/${industryId}`, {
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
          key: item.lateId,
          id: item.lateId,
          minutes: item.minutes,
          penalty: item.penalty,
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
        message.error("Failed to fetch late data");
      } finally {
        setLoading(false);
      }
    },
    [industryId],
  );

  useEffect(() => {
    fetchLateData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLateData(1, pagination.pageSize, searchText);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  // ── Submit ──────────────────────────────────────
  const handleSubmit = async (values) => {
    try {
      setSubmitLoading(true);
      const isEdit = modalState.type === "edit";

      if (values.minutes < 0 || values.minutes > 60) {
        message.warning("Minutes must be between 0 and 60");
        return;
      }

      if (values.penalty < 0) {
        message.warning("Penalty cannot be negative");
        return;
      }

      const payload = {
        lateId: isEdit ? modalState.record.id : 0,
        industryId,
        minutes: Number(values.minutes),
        penalty: Number(values.penalty),
      };

      if (isEdit) {
        await instance.put(`/Late`, payload);
      } else {
        await instance.post(`/Late`, payload);
      }

      message.success(
        `Late rule ${isEdit ? "updated" : "created"} successfully`,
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
      await instance.delete(`/Late/${record.id}`);
      message.success("Deleted successfully");

      const newPage =
        data.length === 1 && pagination.current > 1
          ? pagination.current - 1
          : pagination.current;

      fetchLateData(newPage, pagination.pageSize, searchText);
    } catch (err) {
      console.error(err);
      message.error("Delete failed");
    }
  };

  // ── Form Fields ─────────────────────────────────
  const LATE_FIELDS = [
    {
      name: "minutes",
      label: "Late Minutes",
      required: true,
      colSpan: 12,
      children: (
        <InputNumber
          min={0}
          max={60}
          style={{ width: "100%" }}
          placeholder="Enter minutes"
          onChange={(value) => {
            if (value < 0) {
              message.warning("Negative values are not allowed");
              return null;
            }

            if (value > 60) {
              message.warning("Minutes cannot exceed 60");
              return 60;
            }

            return value;
          }}
          onKeyDown={(e) => {
            if (e.key === "-" || e.key === "e") {
              e.preventDefault();
              message.warning("Negative values are not allowed");
            }
          }}
        />
      ),
    },
    {
      name: "penalty",
      label: "Penalty Amount",
      required: true,
      colSpan: 12,
      children: (
        <InputNumber
          min={0}
          style={{ width: "100%" }}
          placeholder="Enter amount"
          onChange={(value) => {
            if (value < 0) {
              message.warning("Negative values are not allowed");
              return null;
            }

            return value;
          }}
          onKeyDown={(e) => {
            if (e.key === "-" || e.key === "e") {
              e.preventDefault();
              message.warning("Negative values are not allowed");
            }
          }}
        />
      ),
    },
  ];

  // ── Columns ─────────────────────────────────────
  const columns = [
    {
      title: "Late Minutes",
      dataIndex: "minutes",
    },
    {
      title: "Penalty Amount",
      dataIndex: "penalty",
    },
    getActionColumn({
      roleName: "Admin",
      onEdit: (record) => setModalState({ type: "edit", record }),
      onDelete: handleDelete,
      recordNameKey: "id",
    }),
  ];

  return (
    <>
      <Main
        title="Late Management"
        columns={columns}
        dataSource={data}
        loading={loading}
        rowKey="key"
        showSearch
        searchValue={searchText}
        onSearchChange={(val) => setSearchText(val)}
        addButtonTitle={null}
        onAddClick={undefined}
        extraActions={
          <>
            
            <RefreshButton onRefresh={() => fetchLateData(pagination.current, pagination.pageSize, searchText)} />

            <Button
              text="Late Rule"
              icon={<PlusCircleOutlined />}
              className="custom-btn p-4 fw-semibold"
              onClick={() => {
                if (data.length > 0) {
                  message.warning("Late rule already exists. You can only edit it.");
                  return;
                }
                setModalState({ type: "add", record: null });
              }}
            />
          </>
        }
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
        title="Late Rule"
        fields={LATE_FIELDS}
        initialValues={
          modalState.record
            ? {
                minutes: modalState.record.minutes,
                penalty: modalState.record.penalty,
              }
            : null
        }
        width={500}
      />
    </>
  );
}

export default Late;
