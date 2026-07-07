import { useState } from "react";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const useUpdateSalesOrderPayment = () => {
  const [loading, setLoading] = useState(false);

  const updatePaymentStatus = async (salesOrderId, paymentId) => {
    try {
      setLoading(true);

      await instance.put(
        `/salesorder/UpdatePayment/${salesOrderId}`,
        null,
        {
          params: { paymentId },
        }
      );

      showSuccessToast("Payment status updated successfully");
      return true;
    } catch (error) {
      showErrorToast("Failed to update payment status");
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { updatePaymentStatus, loading };
};

export default useUpdateSalesOrderPayment;
