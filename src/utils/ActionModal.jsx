import React, { useState } from "react";
import { Button, Dropdown, Modal } from "antd";
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  PoweroffOutlined,
  MoreOutlined,
  EllipsisOutlined,
  StopOutlined,
} from "@ant-design/icons";

const ActionModal = ({

  
  record,
  roleName,
  employeeId, // ✅ ADD THIS
  onView,
  onEdit,
  onToggle,
  onDelete,
  onWithdraw,
  deleteConfirmTitle = "Permanently Delete",
  deleteConfirmContent, // optional
  recordNameKey = "name",
  extraItems = [],
}) => {
  const items = [];

  

  // ── View ──
  if (onView) {
    items.push({
      key: "view",
      label: "View",
      icon: <EyeOutlined />,
      onClick: () => onView(record),
    });
  }

  // ── Edit ──
  if (onEdit) {
    items.push({
      key: "edit",
      label: "Edit",
      icon: <EditOutlined />,
      onClick: () => onEdit(record),
    });
  }

  if (onWithdraw) {
    const endingStatuses = ["Approved", "Rejected", "Withdraw"];
    const isDisabled =
  endingStatuses.includes(record.status) ||
  record.employeeId !== employeeId; // ✅ ONLY OWNER CAN WITHDRAW

    items.push({
      key: "withdraw",
      label: (
        <span style={{ color: isDisabled ? "#bfbfbf" : undefined }}>
          Withdraw
        </span>
      ),
      icon: <StopOutlined />,
      disabled: isDisabled, // 👈 THIS disables it
      onClick: () => {
        if (isDisabled) return; // extra safety

        Modal.confirm({
          title: "Withdraw",
          content: `Are you sure you want to withdraw?`,
          okText: "Yes",
          okType: "danger",
          cancelText: "Cancel",
          onOk: () => onWithdraw(record),
        });
      },
    });
  }

  // ── Admin actions ──
  if (roleName === "Admin") {
    if (onToggle) {
      items.push({
        key: "toggle",
        label: record.isActive ? "Deactivate" : "Activate",
        icon: <PoweroffOutlined />,
        onClick: () => {
          if (!record.isActive) {
            onToggle(record, true); // activating without confirm
          } else {
            Modal.confirm({
              title: "Deactivate",
              content: `Are you sure you want to deactivate ${record[recordNameKey] || "this item"}?`,
              okText: "Yes",
              okType: "danger",
              cancelText: "Cancel",
              onOk: () => onToggle(record, false),
            });
          }
        },
      });
    }

    if (onDelete) {
      items.push({
        key: "delete",
        label: <span style={{ color: "#ff4d4f" }}>Delete Permanently</span>,
        icon: <DeleteOutlined style={{ color: "#ff4d4f" }} />,
        onClick: () => {
          Modal.confirm({
            title: deleteConfirmTitle,
            content: deleteConfirmContent ? (
              deleteConfirmContent(record)
            ) : (
              <span>
                Are you sure you want to <strong>permanently delete</strong>{" "}
                <strong>{record[recordNameKey] || "this item"}</strong>? This
                action <strong>cannot be undone</strong>.
              </span>
            ),
            okText: "Yes, Delete",
            okType: "danger",
            cancelText: "Cancel",
            onOk: () => onDelete(record),
          });
        },
      });
    }
  }

  // ── Extra custom items ──
  extraItems.forEach((item) => {
    items.push({
      ...item,
      label: item.danger ? (
        <span style={{ color: "#ff4d4f" }}>{item.label}</span>
      ) : (
        item.label
      ),
      icon:
        item.icon && item.danger
          ? React.cloneElement(item.icon, { style: { color: "#ff4d4f" } })
          : item.icon,
      onClick: item.onClick ? () => item.onClick(record) : undefined,
    });
  });

  return (
    <Dropdown menu={{ items }} trigger={["click"]}>
      <Button type="text" icon={<MoreOutlined />} />
    </Dropdown>
  );
};

export default ActionModal;

export const getActionColumn = ({ columnProps = {}, ...menuProps }) => ({
  key: "actions",
  title: <EllipsisOutlined />,
  width: 50,
  fixed: "right",
  render: (_, record) => <ActionModal record={record} {...menuProps} />,
  ...columnProps,
});
