import React, { useCallback, useEffect, useState } from "react";
import { message, Tag } from "antd";
import Main from "../../layout/Main";
import instance from "../../Axios";

const STATUS_COLOR = {
  Success: "green",
  Error: "red",
  Warning: "orange",
  Info: "blue",
};

const HrmsActivityLog = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const pageSize = 50;
  const industryId = Number(localStorage.getItem("industryId")) || 30;

  const fetchLogs = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);

        const res = await instance.get("/HrmsActivityLog", {
          params: {
            industryId,
            pageNumber: page,
            pageSize,
          },
        });

        const list = Array.isArray(res.data?.data) ? res.data.data : [];

        setLogs(list);
        setTotalCount(res.data?.totalCount || 0);
      } catch (err) {
        console.error("Failed to fetch HRMS activity logs", err);
        message.error("Failed to fetch HRMS activity logs");
      } finally {
        setLoading(false);
      }
    },
    [industryId],
  );

  useEffect(() => {
    fetchLogs(pageNumber);
  }, [fetchLogs, pageNumber]);

  const formatLogDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return (
      <div>
        <div style={{ fontWeight: 500, fontSize: 13 }}>
          {date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </div>
        <div style={{ fontSize: 11, color: "#888" }}>
          {date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </div>
      </div>
    );
  };

  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 70,
      render: (_, __, index) =>
        (pageNumber - 1) * pageSize + index + 1,
    },
    {
      title: "Date & Time",
      dataIndex: "logDate",
      key: "logDate",
      width: 170,
      render: formatLogDate,
    },
    {
      title: "User",
      dataIndex: "fullName",
      key: "fullName",
      width: 160,
      render: (value) => value || "-",
    },
    {
      title: "Controller",
      dataIndex: "controllerName",
      key: "controllerName",
      width: 190,
      render: (value) => (
        <span style={{ fontWeight: 600, color: "#1677ff", fontSize: 13 }}>
          {value || "-"}
        </span>
      ),
    },
    {
      title: "Method",
      dataIndex: "methodName",
      key: "methodName",
      width: 110,
      render: (value) => (
        <code
          style={{
            background: "#f0f5ff",
            color: "#2f54eb",
            padding: "2px 7px",
            borderRadius: 4,
            fontSize: 12,
            fontFamily: "monospace",
          }}
        >
          {value || "-"}
        </code>
      ),
    },
    {
      title: "Message",
      dataIndex: "message",
      key: "message",
      width: 420,
      render: (value) => (
        <span style={{ color: "#333", fontSize: 13 }}>{value || "-"}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 110,
      render: (value) => (
        <Tag
          color={STATUS_COLOR[value] || "default"}
          style={{ fontWeight: 600, fontSize: 12 }}
        >
          {value || "-"}
        </Tag>
      ),
    },
  ];

  const filteredLogs = logs.filter((log) => {
    const keyword = searchText.toLowerCase();

    if (!keyword) return true;

    return (
      log.controllerName?.toLowerCase().includes(keyword) ||
      log.methodName?.toLowerCase().includes(keyword) ||
      log.message?.toLowerCase().includes(keyword)
    );
  });

  return (
    <Main
      title="HRMS Activity Log"
      columns={columns}
      dataSource={filteredLogs}
      loading={loading}
      rowKey="logId"
      showSearch
      searchValue={searchText}
      onSearchChange={(value) => {
        setSearchText(value);
        setPageNumber(1);
      }}
      pagination={{
        current: pageNumber,
        pageSize,
        total: totalCount,
        showSizeChanger: false,
        showTotal: (total) => `Total ${total} logs`,
        onChange: (page) => setPageNumber(page),
      }}
    />
  );
};

export default HrmsActivityLog;
