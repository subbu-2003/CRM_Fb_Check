import React, { useEffect, useState } from "react";
import { Modal, Tag } from "antd";
import Main from "../../layout/Main";
import instance from "../../Axios";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import RefreshButton from "../button/RefreshButton";

dayjs.extend(utc);
dayjs.extend(timezone);

const CustomerCredit = () => {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [selectedItems, setSelectedItems] = useState([]);
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [creditsPagination, setCreditsPagination] = useState({
    current: 1,
    pageSize: 10,
  });

  const industryId = localStorage.getItem("industryId") || 1;

  /* ================= FETCH ================= */
  const fetchCredits = async () => {
    try {
      setLoading(true);
      const res = await instance.get(`/CustomerCredit/${industryId}`);
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setCredits(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCredits();
  }, []);

  /* ================= SEARCH ================= */
  const filteredCredits = credits.filter((c) =>
    c.contactName?.toLowerCase().includes(searchText.toLowerCase()),
  );

  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      render: (_, __, index) => index + 1,
      width: 70,
    },
    {
      title: "Customer",
      dataIndex: "contactName",
    },
    {
      title: "Invoice No",
      dataIndex: "invoiceId",
    },
    {
      title: "Amount",
      dataIndex: "amount",
    },
    {
      title: "Return Type",
      dataIndex: "returnType",
    },
    {
      title: "Reason",
      dataIndex: "reason",
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status) => (
        <Tag color={status === "Settled" ? "green" : "orange"}>{status}</Tag>
      ),
    },
    {
      title: "Date & Time",
      dataIndex: "createdAt",
      render: (date) =>
        dayjs.utc(date).tz("Asia/Kolkata").format("DD-MMM-YYYY hh:mm:ss A"),
    },
  ];

  /* ================= ITEM TABLE ================= */
  const itemColumns = [
    {
      title: "S.No",
      render: (_, __, index) => index + 1,
      width: 70,
    },
    {
      title: "Product",
      dataIndex: "productName",
    },
    {
      title: "Qty",
      dataIndex: "quantity",
    },
    {
      title: "Amount",
      dataIndex: "amount",
    },
  ];

  return (
    <>
      <Main
        title="Customer Credit"
        columns={columns}
        dataSource={filteredCredits}
        loading={loading}
        pagination={{
          current: creditsPagination.current,
          pageSize: creditsPagination.pageSize,
          total: filteredCredits.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) =>
            setCreditsPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) =>
            setCreditsPagination({ current: 1, pageSize }),
        }}
        rowKey="creditId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        onRow={(record) => ({
          onClick: () => {
            setSelectedItems(record.invoiceItems || []);
            setShowItemsModal(true);
          },
        })}
        extraActions={<RefreshButton onRefresh={fetchCredits} />}
      />

      <Modal
        title="Credit Items"
        open={showItemsModal}
        footer={null}
        onCancel={() => setShowItemsModal(false)}
        width={600}
        styles={{
          body: { maxHeight: "70vh", overflowY: "auto", overflowX: "hidden" },
        }}
      >
        <Main
          columns={itemColumns}
          dataSource={selectedItems}
          pagination={false}
          rowKey="invoiceItemId"
        />
      </Modal>
    </>
  );
};

export default CustomerCredit;
