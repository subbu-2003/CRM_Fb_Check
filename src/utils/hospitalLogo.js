// import instance from "../Axios"
// import { showErrorToast } from "./toastutils";
// import { useState } from "react";


// // ✅ Ensure only the string URL is returned
// export const GetHospitalLogo = async () => {
//   try {
//     const response = await instance.get("/Hospital");
//     const hospital = response.data[0];

//     if (hospital) {
//       // ✅ Store hospitalId in sessionStorage
//       // localStorage.setItem("hospitalId", hospital.hospitalId);
      
//       const logoUrl = hospital.logoUrl 
//     ? instance.defaults.baseURL.replace("/api", "") + hospital.logoUrl 
//     : "";

//    console.log("Logo URL:", logoUrl);

//       if (logoUrl) {
//         localStorage.setItem("hospitalLogo", logoUrl);
//       } else {
//         localStorage.removeItem("hospitalLogo"); // cleanup if no logo
//       }
//       // ✅ Return the logo URL
//       return logoUrl || "";
//     }
//     return "";
//   } catch (error) {
//     showErrorToast("Error fetching hospital Logo");
//     return "";
//   }
// };

     

// export const getHospitalBranches = async (hospitalId) => {
//   try {
//     if (!hospitalId) return [];

//     console.log(hospitalId)

//     const branchRes = await instance.get(`/Hospital/${hospitalId}/branches`);
//     console.log(branchRes);
//     const branches = Array.isArray(branchRes.data) ? branchRes.data : [];

//     return branches;

//   } catch (error) {
//     // console.error("Error fetching hospital branches:", error);
//     showErrorToast("Error fetching hospital branches");
//     return [];
//   }
// };





//  export const fetchAlignment = async () => {
//     try {
//       const res = await instance.get("/Hospital/PrintAlignment1");
//       const alignment = res.data?.alignment || "Left"; // fallback
//       const alignmentLower = alignment.toLowerCase(); // convert to CSS
//       localStorage.setItem("addressAlignment", alignmentLower);
//     } catch (error) {
//       console.error("Failed to fetch alignment:", error);
//     }
//   };
//   fetchAlignment();

