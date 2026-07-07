import axios from "axios";

// ✅ Base URLs
export const BASE_URL =
// "https://app-bypass-window-new-fte7cbfmb4eeenhq.canadacentral-01.azurewebsites.net";
  "https://app-byposs-window-backend-c4b0hjc4fqhkawfb.eastasia-01.azurewebsites.net";


// export const BASE_URL= "https://localhost:7137";

export const API_BASE_URL = `${BASE_URL}/api`;

// ✅ Asset base URL
export const ASSET_URL =
  "https://blog.e2o.in/crm_blogs_images";

// ✅ Axios instance
const instance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

instance.interceptors.request.use((config) => {
  // ✅ If body is FormData, remove the default Content-Type so Axios
  // auto-sets multipart/form-data with the correct boundary
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  // Don't attach any token for admin login — it's a public endpoint
  const PUBLIC_ADMIN_ENDPOINTS = [
    "/AdminLogin/Login",
    "/AdminLogin/forgot-password/send-otp",
    "/AdminLogin/forgot-password/verify-otp",
    "/AdminLogin/forgot-password/reset-password",
  ];

  if (PUBLIC_ADMIN_ENDPOINTS.some(endpoint => config.url?.includes(endpoint))) {
    return config;
  }

  // For admin routes, use adminToken
  const isAdminPage = window.location.pathname.startsWith("/admin");
  const token = isAdminPage
    ? localStorage.getItem("adminToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken")
    : localStorage.getItem("token") ||
      localStorage.getItem("authToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 503 ||
      error.code === "ERR_NETWORK" ||       // backend completely down
      error.code === "ECONNREFUSED"
    ) {
      window.location.href = "/service-unavailable";
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      // ✅ Do NOT redirect during registration/payment flows.
      // These endpoints are [AllowAnonymous] but can return 401 on
      // misconfiguration — we must not boot the user mid-checkout.
      const PUBLIC_PATHS = ["/login", "/pricing", "/register", "/trial"];
      const PUBLIC_API_SEGMENTS = [
        "/Razorpay/",
        "/Industry",
        "/IndustrySubscription",
        "/IndustryFeature",
        "/IndustrySetup",
        "/IndustrySetupFinal",
        "/IndustryBilling",
        "/Auth/login",
        "/Auth/smart-login",
        "/Email/send-otp",
        "/Email/verify-otp",
        "/AdminLogin/Login",
        "/AdminLogin/forgot-password",
      ];

      const isPublicPage = PUBLIC_PATHS.some((p) =>
        window.location.pathname.startsWith(p)
      );

      const requestUrl = error.config?.url || "";
      const isPublicApi = PUBLIC_API_SEGMENTS.some((seg) =>
        requestUrl.includes(seg)
      );

      // Only clear session + redirect for authenticated routes that got 401
      if (!isPublicPage && !isPublicApi) {
        localStorage.removeItem("token");
        localStorage.removeItem("authToken");
        localStorage.removeItem("employeeId");
        localStorage.removeItem("employeeName");
        localStorage.removeItem("industryId");
        localStorage.removeItem("roleName");

        if (window.location.pathname !== "/login") {
          window.location.href = "/login?sessionExpired=1";
        }
      }

      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

export default instance;