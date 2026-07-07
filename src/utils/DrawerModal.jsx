import React from "react";
import { Drawer, Table } from "antd";
import { CloseOutlined } from "@ant-design/icons";

const DrawerModal = ({
  open,
  title,
  dataSource = [],
  columns,
  rowKey = "employeeId",
  onClose,
  width = 450,
  summaryContent,
}) => {
  const defaultColumns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      key: "employeeCode",
      render: (value) => value || "-",
    },
    {
      title: "Employee Name",
      dataIndex: "employeeName",
      key: "employeeName",
      render: (value) => value || "-",
    },
  ];

  return (
    <Drawer
      title={
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 15, color: "#185FA5" }}>
            {title}
          </span>
          <CloseOutlined
            onClick={onClose}
            style={{
              fontSize: 16,
              color: "#185FA5",
              cursor: "pointer",
              padding: 4,
              borderRadius: 4,
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#bfd9f2")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
          />
        </div>
      }
      open={open}
      onClose={onClose}
      placement="right"
      width={width}
      push={false}
      /* ── KEY FIX: keep DOM alive so data doesn't blank on outside-click ── */
      destroyOnHidden={false}
      /* ── Hide the default close button since we have a custom one ── */
      closeIcon={false}
      styles={{
        wrapper: {
          top: 56, // navbar height
          height: "calc(100% - 64px)",
        },
        header: {
          background: "#E6F1FB",
          padding: "14px 20px",
          borderBottom: "1px solid #bfd9f2",
        },
        body: {
          padding: 24,
        },
      }}
    >
      {summaryContent}

      <Table
        bordered
        columns={columns || defaultColumns}
        dataSource={dataSource}
        rowKey={rowKey}
        pagination={false}
        locale={{ emptyText: "No data available" }}
        scroll={{ x: true }}
      />
    </Drawer>
  );
};

export default DrawerModal;
