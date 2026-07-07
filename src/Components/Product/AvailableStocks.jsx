import React, { useEffect, useState } from "react";
import { Space, Popconfirm, Modal, Form, Input, Row, Col, Button as AntdButton, Tag } from "antd";
import { EditOutlined, DeleteOutlined, TagsOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast } from "../../utils/toastutils";
import RefreshButton from "../button/RefreshButton";

const AvailableStocks = () => {
  const [brands, setBrands] = useState([]);
  const [loadingBrands, setLoadingBrands] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showAddBrandModal, setShowAddBrandModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);

  const [brandPagination, setBrandPagination] = useState({ current: 1, pageSize: 10 });
  const [brandForm] = Form.useForm();

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH BRAND ================= */
  const fetchQty = async () => {
    try {
      setLoadingBrands(true);
      const res = await instance.get(`/Productbatch/Available-stock/${IndustryId}`);
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setBrands(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBrands(false);
    }
  };

  useEffect(() => {
    fetchQty();
  }, []);

  useEffect(() => {
    // console.log("Search:", searchText);
  }, [searchText]);


  /* ================= SEARCH ================= */
  const filteredBrand = brands.filter((b) => {
    const search = searchText.toLowerCase().trim();

    return (
      (b.brandName || "").toLowerCase().includes(search) ||
      (b.productName || "").toLowerCase().includes(search) ||
      String(b.hsnCode || "").toLowerCase().includes(search)
    );
  });

  // console.log("Search Text:", searchText);
  // console.log("Total Records:", brands.length);
  // console.log("Filtered Records:", filteredBrand.length);

  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      fixed: "left",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Brand - Item Name",
      key: "item",
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 600, color: "#1677ff" }}>
            {record.brandName}
          </div>
          <div style={{ fontSize: 12, color: "#666" }}>
            {record.productName}
          </div>
        </div>
      ),
    },
    {
      title: "HSN Code",
      dataIndex: "hsnCode",
      key: "hsnCode",
    },
    {
      title: "Unit Qty",
      key: "unitQty",
      render: (_, record) => (
        <span>
          {record.totalBoxQty} {record.unitName}
        </span>
      ),
    },
    {
      title: "Per Unit Qty",
      dataIndex: "perUnitQuantity",
      key: "perUnitQuantity",
      render: (value) => `${value} Pcs`,
    },
    {
      title: "Total Qty",
      dataIndex: "totalQuantity",     // 👈 total pieces (box × unit qty)
      key: "totalQuantity",
    },
    {
      title: "Unit MRP/Selling Price",
      dataIndex: "mrp",
      key: "mrp",
    },
    {
      title: "Per Piece Price",
      dataIndex: "unitPrice",
      key: "mrp",
    },


  ];

  return (
    <>
      <Main
        title="Available Stocks"
        // addButtonTitle="Add Brand"
        columns={columns}
        dataSource={filteredBrand}
        // onAddClick={() => {
        //   brandForm.resetFields();
        //   setEditingBrand(null);
        //   setShowAddBrandModal(true);
        // }}
        loading={loadingBrands}
        pagination={{
          current: brandPagination.current,
          pageSize: brandPagination.pageSize,
          total: filteredBrand.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setBrandPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setBrandPagination({ current: 1, pageSize }),
        }}
        rowKey={(record, index) => index}
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <RefreshButton onRefresh={fetchQty} />
        }
      />

    </>
  );
};

export default AvailableStocks;