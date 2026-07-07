import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import instance from "../Axios";

const IndustryContext = createContext(null);

export const IndustryProvider = ({ children }) => {
  const [industryId, setIndustryId] = useState(null);
  const [industryDetails, setIndustryDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  // 🔥 Load industryId from localStorage on mount
  useEffect(() => {
    const id = localStorage.getItem("industryId");
    if (id) {
      setIndustryId(Number(id));
    }
  }, []);

  const fetchIndustryDetails = useCallback(async (id) => {
    if (!id) return;

    try {
      setLoading(true);
      const res = await instance.get(`/Industry/${id}`);
      setIndustryDetails(res.data);
    } catch (err) {
      console.error("Failed to load industry details:", err);
      setIndustryDetails(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // 🔥 Fetch when industryId changes
  useEffect(() => {
    if (industryId) {
      fetchIndustryDetails(industryId);
    }
  }, [industryId, fetchIndustryDetails]);

  return (
    <IndustryContext.Provider
      value={{
        industryId,
        industryDetails,
        loading,
      }}
    >
      {children}
    </IndustryContext.Provider>
  );
};

export const useIndustry = () => {
  const context = useContext(IndustryContext);
  if (!context) {
    throw new Error("useIndustry must be used inside IndustryProvider");
  }
  return context;
};