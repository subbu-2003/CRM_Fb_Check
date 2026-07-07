import React, { useMemo, useState, useEffect } from "react";
import { Button, Dropdown, message, Popconfirm } from "antd";
import { MoreOutlined } from "@ant-design/icons";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import HolidayTemplateCreate from "./HolidayTemplateCreate";
import instance from "../../../Axios";
import ActionModal, { getActionColumn } from "../../../utils/ActionModal";
import { useNavigate } from "react-router-dom";
import RefreshButton from "../../../Components/button/RefreshButton";

const HolidayCreate = () => {
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [editTemplate, setEditTemplate] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false); // ✅ NEW
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState("");

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const industryId = Number(localStorage.getItem("industryId"));

  // ✅ FETCH
  const fetchHolidayTemplates = async (
    page = 1,
    pageSize = 10,
    search = "",
  ) => {
    try {
      setLoading(true);

      const res = await instance.get(`/HolidayTemplate/industry/paged`, {
        params: {
          industryId,
          pageNumber: page,
          pageSize: pageSize,
          search: search || undefined,
        },
      });

      const raw = res.data;
      const list = raw?.data || [];

      const formatted = list.map((item) => ({
        id: item.holidayTemplateId,
        templateName: item.templateName,
        year: item.year,
        holidayCount: item.holidayCount,
        assigned: item.assignedEmployees,

        createdOn: item.createdDate
          ? new Date(item.createdDate).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })
          : "-",

        modifiedOn:
          item.updatedDate && !item.updatedDate.startsWith("0001")
            ? new Date(item.updatedDate).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })
            : "-",
      }));

      setData(formatted);

      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: raw?.totalCount || 0, // 🔥 important
      }));
    } catch {
      // message.error("Failed to load holiday templates");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidayTemplates(1, pagination.pageSize, "");
  }, []);

  const handlePageChange = (page, pageSize) => {
    fetchHolidayTemplates(page, pageSize, searchText);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHolidayTemplates(1, pagination.pageSize, searchText);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchText]);

  // ✅ DELETE
  const handleDelete = async (id) => {
    try {
      await instance.delete(`/HolidayTemplate/${id}`);
      message.success("Deleted successfully");
      fetchHolidayTemplates();
    } catch {
      message.error("Delete failed");
    }
  };

  // ✅ ACTION MENU
  const getActionMenu = (record) => [
    {
      key: "edit",
      label: "Edit",
      onClick: () => {
        setEditTemplate(record);
        setIsViewMode(false); // ✅ edit mode
        setShowCreateTemplate(true);
      },
    },
    {
      key: "delete",
      label: (
        <Popconfirm
          title="Delete this template?"
          onConfirm={() => handleDelete(record.id)}
        >
          Delete
        </Popconfirm>
      ),
    },
  ];

  // ✅ COLUMNS
  const columns = useMemo(
    () => [
      {
        title: "Template Name",
        dataIndex: "templateName",
        sorter: (a, b) => a.templateName.localeCompare(b.templateName),
        ...getColumnFilterProps(data, "templateName"),
      },
      {
        title: "Year",
        dataIndex: "year",
        sorter: (a, b) => a.year - b.year,
      },
      {
        title: "Holiday Count",
        dataIndex: "holidayCount",
      },
      {
        title: "No. Of Assigned Employee",
        dataIndex: "assigned",
      },
      {
        title: "Created On",
        dataIndex: "createdOn",
        ...getColumnFilterProps(data, "createdOn"),
      },
      {
        title: "Last Modified",
        dataIndex: "modifiedOn",
        ...getColumnFilterProps(data, "modifiedOn"),
      },
      getActionColumn({
        roleName: "Admin",

        onView: (record) => {
          setEditTemplate(record);
          setIsViewMode(true);
          setShowCreateTemplate(true);
        },

        onEdit: (record) => {
          setEditTemplate(record);
          setIsViewMode(false);
          setShowCreateTemplate(true);
        },

        onDelete: (record) => {
          handleDelete(record.id);
        },

        recordNameKey: "templateName",
      }),
    ],
    [data],
  );

  // ✅ HEADER
  const extraActions = (
    <div className="d-flex gap-2">
      <RefreshButton
        onRefresh={() =>
          fetchHolidayTemplates(pagination.current, pagination.pageSize, searchText)
        }
      />
      {/* <Button
        type="primary"
        className="custom-btn"
        onClick={() => navigate("/app/leave/holiday-assign")}
      >
        Assign Holiday
      </Button> */}
    </div>
  );

  // ✅ NAVIGATION
  if (showCreateTemplate) {
    return (
      <HolidayTemplateCreate
        onBack={() => {
          setShowCreateTemplate(false);
          setEditTemplate(null);
          setIsViewMode(false); // ✅ reset
          fetchHolidayTemplates();
        }}
        editTemplate={editTemplate}
        isViewMode={isViewMode} // ✅ IMPORTANT
      />
    );
  }

  return (
    <Main
      title="Holiday Create"
      columns={columns}
      dataSource={data}
      rowKey="id"
      loading={loading}
      showSearch
      searchValue={searchText}
      onSearchChange={(value) => setSearchText(value)}
      addButtonTitle="Template"
      onAddClick={() => {
        setEditTemplate(null);
        setIsViewMode(false); // ✅ add mode
        setShowCreateTemplate(true);
      }}
      extraActions={extraActions}
      pagination={{
        current: pagination.current,
        pageSize: pagination.pageSize,
        total: pagination.total,
        showSizeChanger: true,
        pageSizeOptions: ["10", "20", "50", "100"],
        onChange: handlePageChange,
        onShowSizeChange: (_, size) => {
          fetchHolidayTemplates(1, size, searchText);
        },
      }}
    />
  );
};

export default HolidayCreate;
