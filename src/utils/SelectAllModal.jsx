import React from "react";
import { Modal, Button } from "antd";
import { TableOutlined, GlobalOutlined } from "@ant-design/icons";

/**
 * SelectAllModal — reusable cross-page row selection confirmation modal.
 *
 * Props:
 *   open           {boolean}  — controls visibility
 *   onCancel       {fn}       — called when modal is dismissed
 *   onSelectPage   {fn}       — called when user picks "This page only"
 *   onSelectAll    {fn}       — called when user picks "All pages"
 *   pageSize       {number}   — rows on current page
 *   total          {number}   — total rows across all pages
 */
const SelectAllModal = ({
  open,
  onCancel,
  onSelectPage,
  onSelectAll,
  pageSize,
  total,
}) => {
  return (
    <Modal
      title="Select Rows"
      open={open}
      onCancel={onCancel}
      footer={null}
      centered
      width={400}
    >
      <p style={{ marginBottom: 24, color: "#555", fontSize: 14 }}>
        You selected all rows on this page. Do you also want to select rows on
        all other pages?
      </p>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Button onClick={onSelectPage}>This page only ({pageSize})</Button>

        <Button type="primary" onClick={onSelectAll}>
          All pages ({total})
        </Button>
      </div>
    </Modal>
  );
};

export default SelectAllModal;
