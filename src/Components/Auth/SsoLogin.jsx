import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { message } from "antd";
import axios from "../../Axios";
import { getDefaultRoute } from "../../utils/getDefaultRoute";

const STEPS = ["Verifying your session", "Loading your workspace", "Preparing your dashboard"];

export default function SsoLogin() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const hasRun = useRef(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const code = params.get("code");
    if (!code) {
      navigate("/login");
      return;
    }

    setStepIndex(0);

    axios
      .post("/sso/login-with-code", { exchangeCode: code })
      .then(({ data }) => {
        setStepIndex(1);
        const { token, user } = data;

        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("industryId", user?.industryId);
        localStorage.setItem("industryName", user?.industryName);
        localStorage.setItem("industryCode", user?.industryCode);
        localStorage.setItem("employeeId", user?.employeeId);
        localStorage.setItem("employeeName", user?.employeeName);
        localStorage.setItem("roleId", user?.roleId);
        localStorage.setItem("roleName", user?.roleName);
        localStorage.setItem("screenAccesses", JSON.stringify(user?.screenAccesses || []));

        setStepIndex(2);
        navigate(getDefaultRoute(user?.screenAccesses || []));
      })
      .catch((err) => {
        console.error("SSO consume failed:", err.response?.data || err.message);
        setFailed(true);
        const backendMessage = err.response?.data?.message;
        message.error(backendMessage || "This account does not have HMS access, or the link expired.");
        setTimeout(() => navigate("/login"), 1200);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="sso-loading-screen">
      <style>{`
        .sso-loading-screen { height: 100vh; width: 100vw; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at center, #0a2a52 0%, #04101f 100%); }
        .sso-loading-card { display: flex; flex-direction: column; align-items: center; gap: 22px; }
        .sso-ring-wrap { position: relative; width: 120px; height: 120px; display: flex; align-items: center; justify-content: center; }
        .sso-ring { position: absolute; inset: 0; border-radius: 50%; border: 3px solid transparent; border-top-color: #4f8ef7; border-right-color: #4f8ef7; animation: sso-spin 1.1s linear infinite; }
        .sso-ring-outer { position: absolute; inset: -14px; border-radius: 50%; border: 1px solid rgba(79, 142, 247, 0.25); }
        .sso-logo-circle { width: 76px; height: 76px; border-radius: 50%; background: linear-gradient(135deg, #043272, #0a4a8a); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 24px; font-weight: 700; letter-spacing: 0.5px; box-shadow: 0 0 30px rgba(79, 142, 247, 0.35); }
        @keyframes sso-spin { to { transform: rotate(360deg); } }
        .sso-title { color: #fff; font-size: 16px; font-weight: 600; letter-spacing: 0.3px; }
        .sso-step { color: #9dc0f2; font-size: 13px; min-height: 18px; }
        .sso-step.failed { color: #f2a6a6; }
        .sso-progress-dots { display: flex; gap: 6px; margin-top: 4px; }
        .sso-dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,0.2); transition: background 0.25s ease; }
        .sso-dot.active { background: #4f8ef7; }
      `}</style>

      <div className="sso-loading-card">
        <div className="sso-ring-wrap">
          <div className="sso-ring-outer" />
          <div className="sso-ring" />
          <div className="sso-logo-circle">B</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div className="sso-title">Signing you in to Byposs</div>
          <div className={`sso-step ${failed ? "failed" : ""}`}>
            {failed ? "Something went wrong, redirecting to login…" : STEPS[stepIndex]}
          </div>
        </div>
        <div className="sso-progress-dots">
          {STEPS.map((_, i) => (
            <div key={i} className={`sso-dot ${i <= stepIndex && !failed ? "active" : ""}`} />
          ))}
        </div>
      </div>
    </div>
  );
}