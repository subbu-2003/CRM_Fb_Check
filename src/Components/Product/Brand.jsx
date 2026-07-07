import React, { useEffect, useState } from "react";
import { Space, Modal, Form, Input, Row, Col, Button as AntdButton, Tooltip } from "antd";
import { EditOutlined, UploadOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast } from "../../utils/toastutils";
import BulkUploadModal from "../../utils/BulkUploadModal";
import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const Brand = () => {
  const [brands, setBrands] = useState([]);
  const [loadingBrands, setLoadingBrands] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showAddBrandModal, setShowAddBrandModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [brandPagination, setBrandPagination] = useState({ current: 1, pageSize: 10 });
  const [brandForm] = Form.useForm();

  // ── Bulk upload state ─────────────────────────────────────────────────────
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  const IndustryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH BRAND ================= */
  const fetchBrand = async () => {
    try {
      setLoadingBrands(true);
      const res = await instance.get(`/Brand/GetByIndustryId/${IndustryId}`);
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setBrands(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBrands(false);
    }
  };

  /* ================= VALIDATE BRAND EXCEL ================= */
/* ================= VALIDATE BRAND EXCEL ================= */
/* ================= VALIDATE BRAND EXCEL ================= */
// const handleValidate = async (file) => {
//   const formData = new FormData();
//   formData.append("file", file);

//   try {
//     const res = await instance.post(
//       `/BrandBulk/upload?industryId=${IndustryId}`,
//       formData,
//       { headers: { "Content-Type": "multipart/form-data" } }
//     );
//     // 200 — upload succeeded immediately (no errors)
//     return res.data;

//   } catch (err) {
//     const data = err?.response?.data;

//     if (data && Array.isArray(data.errors)) {
//       return {
//         success: false,
//         totalRows: data.totalRows || 0,
//         errorCount: data.errorCount || data.errors.length,
//         errors: data.errors,
//       };
//     }

//     throw new Error(
//       data?.message || data?.error || err?.message || "Validation failed"
//     );
//   }
// };

/* ================= BULK UPLOAD ================= */
const handleBulkUpload = async (file, skipErrors = false) => {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await instance.post(
      `/BrandBulk/upload?industryId=${IndustryId}&skipErrors=${skipErrors}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );

    if (!res?.data?.success) throw new Error(res?.data?.message || "Upload failed");
   // showSuccessToast("Brands uploaded successfully");
    fetchBrand();
  }  catch (err) {
  return Promise.reject(err); // ✅
}
};

  useEffect(() => {
    fetchBrand();
  }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await brandForm.validateFields();
      setButtonLoading(true);

      const brandCode = values.brandName.trim().toLowerCase().replace(/\s+/g, "_");

      if (editingBrand) {
        await instance.put(`/Brand/${editingBrand.brandId}`, {
          brandId: editingBrand.brandId,
          brandName: values.brandName.trim(),
          brandCode: brandCode,
          industryId: Number(IndustryId),
          isActive: true,
          modifiedBy: Number(memberId || 0),
        });
        showSuccessToast("Brand updated successfully!");
      } else {
        await instance.post("/Brand/Create", {
          brandName: values.brandName.trim(),
          brandCode: brandCode,
          industryId: Number(IndustryId),
          isActive: true,
          createdBy: Number(memberId || 0),
          createdAt: new Date().toISOString(),
        });
        showSuccessToast("Brand added successfully!");
      }

      brandForm.resetFields();
      setShowAddBrandModal(false);
      setEditingBrand(null);
      fetchBrand();
    }
    catch (err) {
  const errData = err.response?.data;

  let errMessage = "Something went wrong";

  if (errData?.message) {
    errMessage = errData.message;
  } else if (errData?.error) {
    errMessage = errData.error;
  }

  // show error below field
  if (
    errMessage.toLowerCase().includes("brand with this name already exists")
  ) {
    brandForm.setFields([
      {
        name: "brandName",
        errors: ["Brand name already exists"],
      },
    ]);
  }

  console.error(errMessage);
} 
    
    finally {
      setButtonLoading(false);
    }
  };

  /* ================= EDIT ================= */
  const handleEditBrand = (record) => {
    setEditingBrand(record);
    brandForm.setFieldsValue({
      brandName: record.brandName,
    });
    setShowAddBrandModal(true);
  };

  /* ================= MODAL CANCEL ================= */
  const handleCancel = () => {
    brandForm.resetFields();
    setEditingBrand(null);
    setShowAddBrandModal(false);
  };

  /* ================= SEARCH ================= */
  const filteredBrand = brands.filter((b) =>
    b.brandName?.toLowerCase().includes(searchText.toLowerCase())
  );

  /* ================= BULK UPLOAD ================= */


  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Brand Name",
      dataIndex: "brandName",
      key: "brandName",
    },
    {
      title: "Actions",
      key: "actions",
      width: 120,
      render: (_, record) => (
        <Space>
          <AntdButton
            icon={<EditOutlined />}
            className="btn-edit"
            onClick={() => handleEditBrand(record)}
            title="Edit"
            type="text"
          />
        </Space>
      ),
    },
  ];

  return (
    <>
      <Main
        title="Brand List"
        addButtonTitle=" Brand"
        columns={columns}
        dataSource={filteredBrand}
        onAddClick={() => {
          brandForm.resetFields();
          setEditingBrand(null);
          setShowAddBrandModal(true);
        }}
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
        rowKey="brandId"
        showSearch={true}
        searchValue={searchText}
        onSearchChange={setSearchText}
        extraActions={
          <>
          <Tooltip title="Bulk Upload">
            <AntdButton
              icon={<UploadOutlined />}
              style={{
                color: "#1e17ac",
                background: "transparent",
              }}
              onClick={() => setBulkUploadOpen(true)}
            />
          </Tooltip>

          <RefreshButton onRefresh={fetchBrand} />
          </>
        }
      />

      {/* ── ADD / EDIT MODAL ────────────────────────────────────────── */}
      <Modal
        title={editingBrand ? "Edit Brand" : "Add Brand"}
        open={showAddBrandModal}
        onCancel={handleCancel}
        confirmLoading={buttonLoading}
        width={500}
        footer={[
          <AntdButton key="cancel" onClick={handleCancel} style={{ width: 80, height: 36 }} >
            Cancel
          </AntdButton>,
          editingBrand ? (
            <AntdButton
              key="update"
              type="primary"
              loading={buttonLoading}
              onClick={handleOk}
              className="custom-btn"
              style={{ width: 80, height: 36 }} 
            >
              Update
            </AntdButton>
          ) : (
            <AntdButton
              key="add"
              type="primary"
              loading={buttonLoading}
              onClick={handleOk}
              className="custom-btn"
                style={{ width: 80, height: 36 }} 
            >
              Add
            </AntdButton>
          ),
        ]}
      >
        <Form form={brandForm} layout="vertical">
          <Row gutter={16}>
            <Col xs={24}>
              <Form.Item
                label="Brand Name"
                name="brandName"
                rules={[{ required: true, message: "Please enter Brand Name" },
                  max30Chars,
                    {
                    validator: (_, value) => {
                      if (!value) return Promise.resolve();

                      const trimmed = value.trim();

                      // Rule 1: cannot be only digits/spaces
                      const onlyNumbers = /^[\d\s]+$/.test(trimmed);
                      if (onlyNumbers) {
                        return Promise.reject(
                          new Error("Brand name must contain at least one letter")
                        );
                      }

                      // Rule 2: count letters vs digits
                      const letterCount = (trimmed.match(/[a-zA-Z]/g) || []).length;
                      const digitCount = (trimmed.match(/\d/g) || []).length;

                      // letters must be >= digits
                      if (digitCount > 0 && letterCount < digitCount) {
                        return Promise.reject(
                          new Error("Brand name cannot contain more digits than letters")
                        );
                      }

                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Input placeholder="Enter brand name" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* ── BULK UPLOAD ─────────────────────────────────────────────── */}
      <BulkUploadModal
        open={bulkUploadOpen}
        setOpen={setBulkUploadOpen}
        title="Bulk Brand Upload"
        sampleFile="/Sample_Brand.xlsx"
        entity="brand"
       // onValidate={handleValidate}  

        onUpload={handleBulkUpload}
      />
    </>
  );
};

export default Brand;