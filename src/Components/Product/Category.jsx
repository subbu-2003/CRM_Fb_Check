import React, { useEffect, useState } from "react";
import { Space, Modal, Form, Input, Row, Col, Button as AntdButton, Tooltip } from "antd";
import { EditOutlined, UploadOutlined } from "@ant-design/icons";
import Main from "../../layout/Main";
import instance from "../../Axios";
import { showSuccessToast } from "../../utils/toastutils";
import BulkUploadModal from "../../utils/BulkUploadModal";

import { max30Chars } from "../../utils/validationRules";
import RefreshButton from "../button/RefreshButton";

const Category = () => {
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [CategoryPagination, setCategoryPagination] = useState({ current: 1, pageSize: 10 });
  const [categoryForm] = Form.useForm();

  // ── Bulk upload state ─────────────────────────────────────────────────────
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  const industryId = localStorage.getItem("industryId") || 1;
  const memberId = localStorage.getItem("memberId");

  /* ================= FETCH CATEGORIES ================= */
  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const res = await instance.get(`/Category/by-industry/${industryId}`);
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setCategories(data);
    } catch (err) {
      console.error("Error fetching categories:", err);
    } finally {
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  /* ================= ADD / UPDATE ================= */
  const handleOk = async () => {
    try {
      const values = await categoryForm.validateFields();
      setButtonLoading(true);

      // Generate categoryCode from categoryName
      const categoryCode = values.categoryName.trim().toLowerCase().replace(/\s+/g, "_");

      if (editingCategory) {
        await instance.put(`/Category/${editingCategory.categoryId}`, {
          categoryId: editingCategory.categoryId,
          categoryCode: categoryCode,
          categoryName: values.categoryName.trim(),
          industryId: Number(industryId),
          modifiedBy: Number(memberId || 0),
          isActive: editingCategory.isActive,
        });
        showSuccessToast("Category updated successfully!");
      } else {
        await instance.post("/Category", {
          categoryCode: categoryCode,
          categoryName: values.categoryName.trim(),
          industryId: Number(industryId),
          createdBy: Number(memberId || 0),
        });
        showSuccessToast("Category added successfully!");
      }

      categoryForm.resetFields();
      setShowAddCategoryModal(false);
      setEditingCategory(null);
      fetchCategories();
    } catch (err) {
      const errData = err.response?.data;

      let errMessage = "Something went wrong";

      if (errData?.message) {
        errMessage = errData.message;
      } else if (errData?.error) {
        errMessage = errData.error;
      }

      // show error below field
      if (
        errMessage.toLowerCase().includes("category name already exists")
      ) {
        categoryForm.setFields([
          {
            name: "categoryName",
            errors: ["Category name already exists"],
          },
        ]);
      }

      console.error("Error saving category:", errMessage);
    }
    finally {
      setButtonLoading(false);
    }
  };

  /* ================= EDIT ================= */
  const handleEditCategory = async (record) => {
    try {
      const res = await instance.get(`/Category/${record.categoryId}`);
      const data = res.data;
      setEditingCategory(data);
      categoryForm.setFieldsValue({
        categoryName: data.categoryName,
      });
      setShowAddCategoryModal(true);
    } catch (err) {
      console.error("Failed to fetch category by id", err);
    }
  };

  /* ================= MODAL CANCEL ================= */
  const handleCancel = () => {
    categoryForm.resetFields();
    setEditingCategory(null);
    setShowAddCategoryModal(false);
  };

  /* ================= SEARCH ================= */
  const filteredCategories = categories.filter((cat) =>
    cat.categoryName?.toLowerCase().includes(searchText.toLowerCase())
  );

/* ================= VALIDATE (uses upload endpoint) ================= */
// const handleValidate = async (file) => {
//   const formData = new FormData();
//   formData.append("file", file);
//   try {
//     const res = await instance.post(
//       `/CategoryBulk/upload?industryId=${industryId}`,
//       formData,
//       { headers: { "Content-Type": "multipart/form-data" } }
//     );
//     // 200 — no errors, upload already done
//     showSuccessToast("Categories uploaded successfully");
//     fetchCategories();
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
//     throw new Error(data?.message || data?.error || err?.message || "Validation failed");
//   }
// };

/* ================= BULK UPLOAD (skipErrors=true) ================= */
const handleBulkUpload = async (file, skipErrors = false) => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await instance.post(
      `/CategoryBulk/upload?industryId=${industryId}&skipErrors=${skipErrors}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    if (!res?.data?.success) throw new Error(res?.data?.message || "Upload failed");
   // showSuccessToast("Categories uploaded successfully");
    //fetchCategories();
  }  catch (err) {
  return Promise.reject(err); // ✅
}
};
  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 80,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Category Name",
      dataIndex: "categoryName",
      key: "categoryName",
    },
    {
      title: "Actions",
      key: "actions",
      width: 120,
      render: (_, record) => (
        <Space>
          <AntdButton
            icon={<EditOutlined />}
            type="text"
            className="btn-edit"
            onClick={() => handleEditCategory(record)}
            title="Edit"
          />
        </Space>
      ),
    },
  ];

  return (
    <>
      <Main
        title="Category List"
        addButtonTitle="Category"
        columns={columns}
        dataSource={filteredCategories}
        onAddClick={() => {
          categoryForm.resetFields();
          setEditingCategory(null);
          setShowAddCategoryModal(true);
        }}
        loading={loadingCategories}
        pagination={{
          current: CategoryPagination.current,
          pageSize: CategoryPagination.pageSize,
          total: filteredCategories.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setCategoryPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setCategoryPagination({ current: 1, pageSize }),
        }}
        rowKey="categoryId"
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
          <RefreshButton onRefresh={fetchCategories} />
        </>
        }
      />

      {/* ── ADD / EDIT MODAL ────────────────────────────────────────── */}
      <Modal
        title={editingCategory ? "Edit Category" : "Add Category"}
        open={showAddCategoryModal}
        onCancel={handleCancel}
        confirmLoading={buttonLoading}
        width={500}
        footer={[
          <AntdButton key="cancel" onClick={handleCancel} style={{ width: 80, height: 36 }}>
            Cancel
          </AntdButton>,
          editingCategory ? (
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
        <Form form={categoryForm} layout="vertical">
          <Row gutter={16}>
            <Col xs={24}>
              <Form.Item
                label="Category Name"
                name="categoryName"
                rules={[
                  { required: true, message: "Please enter Category Name" },
                  max30Chars,
                  {
                    validator: (_, value) => {
                      if (!value) return Promise.resolve();

                      const trimmed = value.trim();

                      // Rule 1: cannot be only digits/spaces
                      const onlyNumbers = /^[\d\s]+$/.test(trimmed);
                      if (onlyNumbers) {
                        return Promise.reject(
                          new Error("Category name must contain at least one letter")
                        );
                      }

                      // Rule 2: count letters vs digits
                      const letterCount = (trimmed.match(/[a-zA-Z]/g) || []).length;
                      const digitCount = (trimmed.match(/\d/g) || []).length;

                      // letters must be >= digits
                      if (digitCount > 0 && letterCount < digitCount) {
                        return Promise.reject(
                          new Error("Category name cannot contain more digits than letters")
                        );
                      }

                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Input
                  placeholder="Enter category name"
                  onChange={() => {
                    categoryForm.setFields([
                      {
                        name: "categoryName",
                        errors: [],
                      },
                    ]);
                  }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* ── BULK UPLOAD ─────────────────────────────────────────────── */}
      <BulkUploadModal
        open={bulkUploadOpen}
        setOpen={setBulkUploadOpen}
        title="Bulk Category Upload"
        sampleFile="/Sample_Category.xlsx"
        entity="category"
        onUpload={handleBulkUpload}
       // onValidate={handleValidate}
      />
    </>
  );
};

export default Category;