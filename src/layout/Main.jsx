import React from "react";
import { Table, Input } from "antd";
import { SearchOutlined, PlusCircleOutlined } from "@ant-design/icons";
import Button from "../Components/button/button";

const Main = ({
  title,
  icon,
  addButtonTitle,
  columns,
  dataSource,
  onAddClick,
  addButtonDisabled = false, // 👈 add this
  filter,
  loading = false,
  pagination,
  rowKey = "id",
  extraActions,
  searchSuffixActions, // ✅ ADD THIS
  showSearch = true,
  searchValue,
  onSearchChange,
  rowSelection,
  onChange,
}) => {
  return (
    <div className="crm-page mx-0 my-0 px-3 py-4 border">
      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
        <h3 className="mb-0 crm-page-title d-flex align-items-center gap-2">
          {icon && <span>{icon}</span>}
          {title}
        </h3>

        <div className="d-flex align-items-center gap-3">

          {/* ✅ BULK BUTTONS APPEAR HERE — right after search */}
          {searchSuffixActions && searchSuffixActions}

          
          {/* SEARCH */}
          {showSearch && (
            <Input
              prefix={<SearchOutlined className="text-muted" />}
              placeholder="Search"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              allowClear
              style={{ width: 240, borderRadius: 8 }}
            />
          )}

         

          {/* EXTRA ACTION BUTTONS (Bulk Upload etc.) */}
          {extraActions && extraActions}

          {/* ADD BUTTON */}
          {onAddClick && (
            <Button
              text={addButtonTitle}
              icon={<PlusCircleOutlined />}
              className="custom-btn p-4 fw-semibold"
              onClick={onAddClick}
              disabled={addButtonDisabled} // 👈 add this
            />
          )}
        </div>
      </div>

      {filter && <div className="mb-3 p-3">{filter}</div>}

      <Table
        columns={columns}
        dataSource={dataSource}
        expandable={{ defaultExpandAllRows: true }}
        loading={loading}
        pagination={pagination}
        rowKey={rowKey}
        rowSelection={rowSelection}
        scroll={{ x: "max-content" }}
        onChange={(paginationInfo, filters, sorter, extra) => {
          onChange?.(paginationInfo, filters, sorter, extra);
        }}
        bordered
        locale={{ emptyText: "No records found" }}
        className="custom-table"
      />
    </div>
  );
};

export default Main;
