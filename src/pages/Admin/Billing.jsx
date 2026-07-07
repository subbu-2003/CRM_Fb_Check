import React, { useEffect, useState } from "react";
import { Table, Button, Space, Card, Input, Typography } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import axios from "../../Axios";
import dayjs from "dayjs";

const { Title } = Typography;

const Billing = () => {
  const navigate = useNavigate();

  /* ===================== STATE ===================== */
  const [industryId, setIndustryId] = useState(null);
  const [billingData, setBillingData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  /* ===================== LOAD SESSION DATA ===================== */
  useEffect(() => {
    const storedIndustryId = localStorage.getItem("industryId");

    if (!storedIndustryId) {
      navigate("/static/login");
      return;
    }

    setIndustryId(storedIndustryId);
  }, [navigate]);

  /* ===================== FETCH BILLING ===================== */
  useEffect(() => {
    if (!industryId) return;

    const fetchBilling = async () => {
      try {
        setLoading(true);

        const res = await axios.get(
          `/IndustryBilling/GetByIndustryId/${industryId}`
        );

        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.data || [];

        const rows = list.map((item) => ({
          key:            item.industryBillingId,
          invoiceNumber:  item.invoiceNumber,
          billName:       item.billingType,
          billDate:       dayjs(item.billDate).format("YYYY-MM-DD"),
          startDate:      dayjs(item.startDate).format("YYYY-MM-DD"),
          endDate:        dayjs(item.endDate).format("YYYY-MM-DD"),
          planName:       item.planName,
          totalAmount:    item.totalAmount,
          gst:            item.gst,
          discount:       item.discount,
          roundOff:       item.roundOff,
          createdBy:      item.createdBy,
          raw:            item,
        }));

        setBillingData(rows);
      } catch (error) {
        console.error("Billing fetch failed", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBilling();
  }, [industryId]);

  /* ===================== SEARCH FILTER ===================== */
  const filteredData = billingData.filter((item) =>
    Object.values(item).some(
      (val) =>
        typeof val === "string" &&
        val.toLowerCase().includes(searchText.toLowerCase())
    )
  );

  /* ===================== PAGINATION ===================== */
  const pagination = {
    current: currentPage,
    pageSize,
    onChange: (page) => setCurrentPage(page),
    showTotal: (total) => `Total ${total} records`,
  };

  /* ===================== COLUMNS ===================== */
  const columns = [
    {
      title: "S.No",
      width: 70,
      render: (_, __, index) =>
        (pagination.current - 1) * pagination.pageSize + index + 1,
    },
    {
      title: "Invoice Number",
      dataIndex: "invoiceNumber",
    },
    {
      title: "Bill Type",
      dataIndex: "billName",
    },
    {
      title: "Plan",
      dataIndex: "planName",
    },
    {
      title: "Bill Date",
      dataIndex: "billDate",
    },
    {
      title: "Start Date",
      dataIndex: "startDate",
    },
    {
      title: "End Date",
      dataIndex: "endDate",
    },
    {
      title: "GST",
      dataIndex: "gst",
      render: (val) => `₹ ${Number(val).toFixed(2)}`,
    },
    {
      title: "Amount",
      dataIndex: "totalAmount",
      render: (val) => `₹ ${Number(val).toFixed(2)}`,
    },
    {
      title: "Action",
      render: (_, record) => (
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          onClick={() => {
            // 🖨️ Wire up your print/download function here
            console.log("Download invoice for:", record.invoiceNumber, record.raw);
          }}
        />
      ),
    },
  ];

  /* ===================== RENDER ===================== */
  return (
    <div style={{ padding: "0 24px" }}>
      <Card>
        <Space
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          {/* LEFT */}
          <Title level={5} style={{ margin: 0 }}>
            My Billings
          </Title>

          {/* RIGHT — search */}
          <Input.Search
            placeholder="Search billing..."
            allowClear
            style={{ width: 260 }}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </Space>

        <Table
          columns={columns}
          dataSource={filteredData}
          pagination={pagination}
          loading={loading}
          scroll={{ x: "max-content" }}
        />
      </Card>
    </div>
  );
};

export default Billing;