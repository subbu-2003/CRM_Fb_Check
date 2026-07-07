import { message } from "antd";
import instance from "../../Axios"; // adjust path
import dayjs from "dayjs";

const useUpdateFollowup = (onSuccess) => {
    const storedEmployeeId = Number(localStorage.getItem("employeeId"));

  const updateFollowupDate = async (value, record) => {
    try {
      const payload = {
      nextFollowupDate: value ? dayjs(value).format("YYYY-MM-DD") : null,
      notes: "", 
      modifiedBy: storedEmployeeId,
      };

      await instance.put(`/Lead/${record.leadId}/nextFollowupDate`, payload);

      message.success("Follow-up date updated");
      onSuccess?.();
    } catch (error) {
      console.error(error);
      message.error("Failed to update follow-up date");
    }
  };

  return { updateFollowupDate };
};

export default useUpdateFollowup;
