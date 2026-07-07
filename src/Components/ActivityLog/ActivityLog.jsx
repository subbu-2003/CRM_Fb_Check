import React, { useEffect, useState } from "react";
import { Tag, Select } from "antd";
import Main from "../../layout/Main";
import instance from "../../Axios";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import RefreshButton from "../button/RefreshButton";


const { Option } = Select;

const STATUS_COLOR = {
  Success: "green",
  Error: "red",
  Warning: "orange",
  Info: "blue",
};


dayjs.extend(utc);
dayjs.extend(timezone);

const ActivityLog = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState(null);
  const [logsPagination, setLogsPagination] = useState({ current: 1, pageSize: 10 });


  const pageSize = 50;
  const industryId = localStorage.getItem("industryId") || 1;

  const fetchLogs = async (page = 1) => {
    try {
      setLoading(true);
      const res = await instance.get(`/ActivityLog`, {
        params: { industryId, pageNumber: page, pageSize },
      });
      const data = res.data?.data || [];
      setLogs(data);
      setTotalCount(res.data?.totalCount || 0);
    } catch (err) {
      console.error("Failed to fetch activity logs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(pageNumber);
  }, [pageNumber]);

  /* ── Filter ── */
  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      !searchText ||
      log.controllerName?.toLowerCase().includes(searchText.toLowerCase()) ||
      log.methodName?.toLowerCase().includes(searchText.toLowerCase()) ||
      log.message?.toLowerCase().includes(searchText.toLowerCase());

    const matchesStatus = !statusFilter || log.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  /* ── Columns ── */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 70,
      fixed:"left",
      render: (_, __, index) => (pageNumber - 1) * pageSize + index + 1,
    },
    {
      title: "Date & Time",
      dataIndex: "logDate",
      key: "logDate",
      width: 170,
      render: (val) => {
        if (!val) return "—";
        const ist = dayjs.utc(val).utcOffset(330); // 330 = 5*60 + 30 mins
        return (
          <div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>
              {ist.format("DD MMM YYYY")}
            </div>
            <div style={{ fontSize: 11, color: "#888" }}>
              {ist.format("hh:mm:ss A")}
            </div>
          </div>
        );
      },
    },
    {
      title: "Controller",
      dataIndex: "controllerName",
      key: "controllerName",
      width: 200,
      render: (val) => (
        <span style={{ fontWeight: 600, color: "#1677ff", fontSize: 13 }}>{val || "—"}</span>
      ),
    },
    {
      title: "Method",
      dataIndex: "methodName",
      key: "methodName",
      width: 160,
      render: (val) => (
        <code style={{
          background: "#f0f5ff",
          color: "#2f54eb",
          padding: "2px 7px",
          borderRadius: 4,
          fontSize: 12,
          fontFamily: "monospace",
        }}>
          {val || "—"}
        </code>
      ),
    },
    {
      title: "Message",
      dataIndex: "message",
      key: "message",
      render: (val) => (
        <span style={{ fontSize: 13, color: "#333" }}>{val || "—"}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 110,
      render: (val) => (
        <Tag color={STATUS_COLOR[val] || "default"} style={{ fontWeight: 600, fontSize: 12 }}>
          {val || "—"}
        </Tag>
      ),
    },
  ];

  return (
    <Main
      title="Activity Log"
      columns={columns}
      dataSource={filteredLogs}
      loading={loading}
      rowKey="logId"
      showSearch={true}
      searchValue={searchText}
      onSearchChange={(val) => {
        setSearchText(val);
        setPageNumber(1);
      }}
      pagination={{
        current: logsPagination.current,
        pageSize: logsPagination.pageSize,
        total: filteredLogs.length,
        showSizeChanger: true,
        pageSizeOptions: ["10", "20", "50", "100"],
        onChange: (page, pageSize) => setLogsPagination({ current: page, pageSize }),
        onShowSizeChange: (current, pageSize) => setLogsPagination({ current: 1, pageSize }),
      }}
      extraActions={
        <>
          <Select
            allowClear
            placeholder="Filter by Status"
            style={{ width: 160 }}
            value={statusFilter}
            onChange={(val) => { setStatusFilter(val); setPageNumber(1); }}
          >
            <Option value="Success">Success</Option>
            <Option value="Error">Error</Option>
            <Option value="Warning">Warning</Option>
            <Option value="Info">Info</Option>
          </Select>
          <RefreshButton onRefresh={() => fetchLogs(pageNumber)} />
        </>
      }


    />
  );
};

export default ActivityLog;