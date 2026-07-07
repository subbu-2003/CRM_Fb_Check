import { useState } from "react";
import { notification } from "antd";
import instance from "../../Axios";

const useLeadStatusUpdate = (setLeads) => {
  const [confirmLoading, setConfirmLoading] = useState(false);

  const updateStatus = async (pendingStatus, onSuccessClose) => {
    if (!pendingStatus) return;

    const { value, record } = pendingStatus;

    try {
      setConfirmLoading(true);

      await instance.put(`/Lead/status/${record.leadId}`, {
        leadStatusId: Number(value),
      });

      // update UI
      setLeads((prev) =>
        prev.map((item) =>
          item.leadId === record.leadId
            ? { ...item, leadStatusId: Number(value) }
            : item
        )
      );

      notification.success({ message: "Status updated successfully" });

      onSuccessClose?.(); // close modal if passed
    } catch (error) {
      notification.error({
        message: "Failed to update status",
        description:
          error.response?.data?.title ||
          JSON.stringify(error.response?.data) ||
          error.message,
      });
    } finally {
      setConfirmLoading(false);
    }
  };

  return { confirmLoading, updateStatus };
};

export default useLeadStatusUpdate;
