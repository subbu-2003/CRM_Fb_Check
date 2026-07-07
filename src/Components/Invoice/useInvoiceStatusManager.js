import { useEffect, useState } from "react";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast } from "../../utils/toastutils";

const useInvoiceStatusManager = (industryId) => {
  const [invoiceStatuses, setInvoiceStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  /* ================= FETCH STATUSES ================= */
  const fetchStatuses = async () => {
    try {
      setLoading(true);
      const { data } = await instance.get(
        `/InvoiceStatus/GetByIndustryId/${industryId}`
      );
      setInvoiceStatuses(data || []);
    } catch (error) {
      // showErrorToast("Failed to fetch invoice statuses");
    } finally {
      setLoading(false);
    }
  };

  /* ================= UPDATE STATUS ================= */
  const updateInvoiceStatus = async (invoiceId, invoiceStatusId) => {
    try {
      setUpdatingId(invoiceId);

      await instance.put(
        `/Invoice/UpdateStatus/${invoiceId}`,
        null,
        {
          params: { invoiceStatusId },
        }
      );

      showSuccessToast("Invoice status updated successfully");
      return true;
    } catch (error) {
      showErrorToast("Failed to update invoice status");
      return false;
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    if (industryId) fetchStatuses();
  }, [industryId]);

  return {
    invoiceStatuses,
    loading,
    updatingId,
    updateInvoiceStatus,
  };
};

export default useInvoiceStatusManager;
