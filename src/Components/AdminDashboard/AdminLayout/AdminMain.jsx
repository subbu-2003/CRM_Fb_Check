import React from "react";
import { Table, Input } from "antd";
import { SearchOutlined, PlusCircleOutlined } from "@ant-design/icons";
import Button from "../../button/button";

const AdminMain = ({
  title,
  icon,
  addButtonTitle,
  columns,
  dataSource,
  onAddClick,
  filter,
  loading = false,
  pagination,
  onChange, 
  rowKey = "id",
  onRowClick,
  extraActions,
  showSearch = true,
  searchValue,
  onSearchChange,
  bordered = true,
}) => {
  return (
    <div className={bordered ? "crm-page mx-3 my-4 px-4 py-4 border" : "crm-page"}>
      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
        <h3 className="mb-0 crm-page-title d-flex align-items-center gap-2">
          {icon && <span>{icon}</span>}
          {title}
        </h3>

        <div className="d-flex align-items-center gap-3">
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

          {extraActions}

          {onAddClick && (
            <Button
              text={addButtonTitle}
              icon={<PlusCircleOutlined />}
              className="custom-btn p-4 fw-semibold"
              onClick={onAddClick}
            />
          )}
        </div>
      </div>

      {filter && <div className="mb-3 p-3">{filter}</div>}

      <Table
        columns={columns}
        dataSource={dataSource}
        loading={loading}
        pagination={pagination}
        onChange={onChange}   // ✅ added — fires when user changes page or pageSize
        rowKey={rowKey}
        scroll={{ x: "max-content" }}
        onRow={(record) => ({
          onClick: () => onRowClick && onRowClick(record),
        })}
        bordered
        locale={{ emptyText: "No records found" }}
        className="custom-table"
      />
    </div>
  );
};

export default AdminMain;
