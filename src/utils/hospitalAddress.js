import instance from "../Axios";
import { showErrorToast } from "./toastutils";

export const getHospitalAddress = async () => {
  try {
    const industryId = Number(localStorage.getItem("industryId")) || 1;
    const branchId = parseInt(localStorage.getItem("branchId") || "0");
    
    console.log("🔍 Fetching industry/branch data:", { industryId, branchId });
    
    const response = await instance.get(`/Industry/${industryId}`);
    console.log("📦 Full API Response:", response.data);
    
    // ✅ Handle different response structures
    let branches = response.data;
    
    // If response.data is an object with a branches array
    if (response.data?.branches) {
      branches = response.data.branches;
    }
    // If response.data is just a single object (not an array)
    else if (!Array.isArray(response.data)) {
      branches = [response.data];
    }

    console.log("🏢 Branches array:", branches);

    // Find the matching branch by branchId
    const matchedBranch = branches.find(branch => branch.branchId === branchId);

    console.log("✅ Matched branch:", matchedBranch);

    if (matchedBranch) {
      // ✅ Store branch details in localStorage
      localStorage.setItem("branchDetails", JSON.stringify(matchedBranch));
      console.log("💾 Stored branchDetails:", matchedBranch);
      return matchedBranch;
    } 
    // ✅ If no match found but we have branches, use the first one or industry data
    else if (branches.length > 0) {
      console.warn("⚠️ No exact branch match, using first available or industry data");
      const fallbackData = branches[0];
      localStorage.setItem("branchDetails", JSON.stringify(fallbackData));
      return fallbackData;
    }
    else {
      console.error("❌ No branch data found");
      showErrorToast(`No matching branch found for branchId: ${branchId}`);
      localStorage.removeItem("branchDetails");
      return null;
    }
  } catch (error) {
    console.error("❌ Error fetching hospital address:", error);
    showErrorToast("Error fetching hospital address");
    return null;
  }
};