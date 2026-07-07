import React, { useEffect, useState } from "react";
import Main from "../../layout/Main";
import instance from "../../Axios";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import RefreshButton from "../button/RefreshButton";

const DamageReturnStock = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [RecordsPagination, setRecordsPagination] = useState({ current: 1, pageSize: 10 });

  const industryId = localStorage.getItem("industryId") || 1;

  dayjs.extend(utc);

  /* ================= FETCH DAMAGE RETURN ================= */
  const fetchDamageReturn = async () => {
    try {
      setLoading(true);

      const res = await instance.get(
        `/Damageorreturnstock/by-industry/${industryId}`
      );

      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      console.log("Damage Return Data:", data);

      setRecords(data);
    } catch (error) {
      console.error("Error fetching Damage Return:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDamageReturn();
  }, []);

  /* ================= SEARCH ================= */
  const filteredData = records.filter((item) => {
    if (!searchText) return true;
    const q = searchText.toLowerCase();
    return (
      item.productName?.toLowerCase().includes(q) ||
      item.reason?.toLowerCase().includes(q) ||
      item.returnType?.toLowerCase().includes(q) ||
      String(item.productId).includes(q)
    );
  });

  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    // {
    //   title: "Return ID",
    //   dataIndex: "returnId",
    //   key: "returnId",
    // },
    {
      title: "Product Name",
      dataIndex: "productName",
      key: "productName",
    },
    // {
    //   title: "Batch ID",
    //   dataIndex: "productBatchId",
    //   key: "productBatchId",
    // },
    {
      title: "Quantity",
      dataIndex: "quantity",
      key: "quantity",
    },
    {
      title: "Return Type",
      dataIndex: "returnType",
      key: "returnType",
    },
    {
      title: "Reason",
      dataIndex: "reason",
      key: "reason",
    },
    {
      title: "Date",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) =>
        date
          ? dayjs.utc(date).add(5, "hour").add(30, "minute").format("DD MMM YYYY, hh:mm A")
          : "-",
    },
  ];

  return (
    <Main
      title="Damage / Return Stock"
      columns={columns}
      dataSource={filteredData}
      loading={loading}
      pagination={{
        current: RecordsPagination.current,
        pageSize: RecordsPagination.pageSize,
        total: filteredData.length,
        showSizeChanger: true,
        pageSizeOptions: ["10", "20", "50", "100"],
        onChange: (page, pageSize) => setRecordsPagination({ current: page, pageSize }),
        onShowSizeChange: (current, pageSize) => setRecordsPagination({ current: 1, pageSize }),
      }}
      rowKey="returnId"
      showSearch={true}
      searchValue={searchText}
      onSearchChange={setSearchText}
      extraActions={
        <RefreshButton onRefresh={fetchDamageReturn} />
      }
    />
  );
};

export default DamageReturnStock;