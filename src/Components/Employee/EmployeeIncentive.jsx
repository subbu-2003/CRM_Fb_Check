import React, { useEffect, useState } from "react";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { Tag } from "antd";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import RefreshButton from "../button/RefreshButton";

dayjs.extend(utc);

const EmployeeIncentive = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");

  const IndustryId = localStorage.getItem("industryId") || 1;
  const employeeId = localStorage.getItem("employeeId");
  const [EmployeeIncentivePagination, setEmployeeIncentivePagination] = useState({ current: 1, pageSize: 10 });


  /* ================= FETCH ================= */
  const fetchData = async () => {
  try {
    setLoading(true);
    const res = await instance.get(
      `/employee-incentive/employee/${employeeId}`
    );

    console.log("API DATA:", res.data);

    const result = res?.data || [];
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


  /* ================= SEARCH ================= */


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
    // {
    //   title: "Invoice ID",
    //   dataIndex: "invoiceId",
    // },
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
//     {
//   title: "Status",
//   dataIndex: "status",
//   filters: [
//     { text: "Pending", value: "PENDING" },
//     { text: "Approved", value: "APPROVED" },
//     { text: "Paid", value: "PAID" },
//   ],
//   onFilter: (value, record) => record.status === value,
//   render: (status) => (
//     <Tag color={status === "PENDING" ? "orange" : "green"}>
//       {status}
//     </Tag>
//   ),
// },
  {
  title: "Created Date",
  dataIndex: "createdAt",

  filters: [
    { text: "Today", value: "today" },
    { text: "Yesterday", value: "yesterday" },
  ],

  onFilter: (value, record) => {
    const recordDate = dayjs.utc(record.createdAt).local();

    if (value === "today") {
      return recordDate.isSame(dayjs(), "day");
    }

    if (value === "yesterday") {
      return recordDate.isSame(dayjs().subtract(1, "day"), "day");
    }

    return false;
  },

  sorter: (a, b) =>
    dayjs(a.createdAt).valueOf() -
    dayjs(b.createdAt).valueOf(),

  render: (date) =>
    date
      ? dayjs.utc(date).local().format("DD/MM/YYYY hh:mm A")
      : "-",
}
  ];

  return (
    <Main
      title="Employee Incentive"
      columns={columns}
      dataSource={filteredData}
      loading={loading}
      pagination={{
        current: EmployeeIncentivePagination.current,
        pageSize: EmployeeIncentivePagination.pageSize,
        total: filteredData.length,
        showSizeChanger: true,
        pageSizeOptions: ["10", "20", "50", "100"],
        onChange: (page, pageSize) => setEmployeeIncentivePagination({ current: page, pageSize }),
        onShowSizeChange: (current, pageSize) => setEmployeeIncentivePagination({ current: 1, pageSize }),
      }}
      rowKey="incentiveId"
      showSearch={true}
      searchValue={searchText}
      onSearchChange={setSearchText}
      extraActions={
        <RefreshButton onRefresh={fetchData} />
      }
    />
  );
};

export default EmployeeIncentive;