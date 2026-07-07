import React, { useEffect, useState } from "react";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { Tag, Select } from "antd";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import RefreshButton from "../button/RefreshButton";

dayjs.extend(utc);

const AdminIncentive = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");

  const IndustryId = localStorage.getItem("industryId") || 1;
  const [AdminIncentivePagination, setAdminIncentivePagination] = useState({ current: 1, pageSize: 10 });
  /* ================= FETCH ================= */
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await instance.get(`/employee-incentive/industry/${IndustryId}`);
      const result = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const statusOptions = [
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Paid", value: "PAID" },
];

  /* ================= SEARCH ================= */
  const filteredData = data.filter((item) => {
    const text = searchText.toLowerCase();
    return (
      item.incentiveType?.toLowerCase().includes(text) ||
      item.status?.toLowerCase().includes(text) ||
      item.employeeName?.toLowerCase().includes(text) ||
      item.leadName?.toLowerCase().includes(text) ||
      item.invoiceId?.toString().includes(text) ||
      item.incentiveAmount?.toString().includes(text) ||
      item.invoiceAmount?.toString().includes(text)
    );
  });

  const handleStatusChange = async (employeeId, status) => {
  try {
    await instance.put(
      `/employee-incentive/employee/${employeeId}/status`,
      { status }
    );
    fetchData(); // refresh table
  } catch (error) {
    console.error(error);
  }
};

  /* ================= COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Employee Name",
      dataIndex: "employeeName",
    },
    {
      title: "Lead Name",
      dataIndex: "leadName",
    },
    {
      title: "Invoice Amount",
      dataIndex: "invoiceAmount",
    },
    {
      title: "Type",
      dataIndex: "incentiveType",
    },
    {
      title: "Value",
      dataIndex: "incentiveValue",
      render: (val, record) =>
        record.incentiveType === "PERCENT" ? `${val}%` : val,
    },
    {
      title: "Incentive Amount",
      dataIndex: "incentiveAmount",
    },
//    {
//   title: "Status",
//   dataIndex: "status",
//   render: (status, record) => {

//     const PALETTE = [
//       { bg: "#fff7e6", color: "#d46b08" }, // Pending
//       { bg: "#f6ffed", color: "#389e0d" }, // Approved
//       { bg: "#e6f4ff", color: "#1677ff" }, // Paid
//     ];

//     const getTheme = (value) => {
//       if (value === "PENDING") return PALETTE[0];
//       if (value === "APPROVED") return PALETTE[1];
//       if (value === "PAID") return PALETTE[2];
//       return { bg: "#f5f5f5", color: "#595959" };
//     };

//     const theme = getTheme(status);
//     const cls = `status-select-${record.incentiveId}`;

//     return (
//       <>
//         <style>{`
//           .${cls} .ant-select-selector{
//             border:none!important;
//             box-shadow:none!important;
//             background-color:transparent!important;
//             padding:0 8px!important;
//           }
//           .${cls} .ant-select-selection-item{
//             color:${theme.color}!important;
//             font-weight:600!important;
//             font-size:12px!important;
//           }
//         `}</style>

//         <Select
//           className={cls}
//           value={status}
//           bordered={false}
//           options={statusOptions}
//          onChange={(value) => handleStatusChange(record.employeeId, value)}
//           style={{
//             minWidth: 110,
//             backgroundColor: theme.bg,
//             borderRadius: 20,
//             fontWeight: 600,
//             fontSize: 12,
//             height: 26
//           }}
//         />
//       </>
//     );
//   }
// },
    {
  title: "Created Date",
  dataIndex: "createdAt",

  filters: [
    { text: "Today", value: "today" },
    { text: "Yesterday", value: "yesterday" },
  ],

  onFilter: (value, record) => {
    const recordDate = dayjs(record.createdAt);

    if (value === "today") {
      return recordDate.isSame(dayjs(), "day");
    }

    if (value === "yesterday") {
      return recordDate.isSame(dayjs().subtract(1, "day"), "day");
    }

    return false;
  },

  sorter: (a, b) =>
    dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),

  render: (date) =>
    date
      ? dayjs.utc(date).local().format("DD/MM/YYYY hh:mm A")
      : "-",
}
  ];

  return (
    <Main
      title="All Employee Incentive"
      columns={columns}
      dataSource={filteredData}
      loading={loading}
      pagination={{
        current: AdminIncentivePagination.current,
        pageSize: AdminIncentivePagination.pageSize,
        total: filteredData.length,
        showSizeChanger: true,
        pageSizeOptions: ["10", "20", "50", "100"],
        onChange: (page, pageSize) => setAdminIncentivePagination({ current: page, pageSize }),
        onShowSizeChange: (current, pageSize) => setAdminIncentivePagination({ current: 1, pageSize }),
      }}
      rowKey="incentiveId"
      showSearch={true}
      searchValue={searchText}
      onSearchChange={setSearchText}
      extraActions={
        <RefreshButton onRefresh={fetchData}/>
      }
    />
  );
};

export default AdminIncentive;