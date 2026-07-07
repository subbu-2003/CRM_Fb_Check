import React, { useState, useMemo } from "react";
import { Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "../../Axios";

async function apiPost(path, body) {
  const res = await axios.post(path, body);
  return res.data;
}

const StaticLogin = () => {
  const navigate = useNavigate();

  const clouds = useMemo(() =>
    [...Array(8)].map(() => ({
      width:             `${Math.random() * 150 + 80}px`,
      height:            `${Math.random() * 60 + 40}px`,
      top:               `${Math.random() * 100}%`,
      left:              `${-20 - Math.random() * 20}%`,
      animationDuration: `${20 + Math.random() * 30}s`,
      animationDelay:    `${Math.random() * 10}s`,
    })), []
  );

  const [email,        setEmail]        = useState("");
  const [otp,          setOtp]          = useState("");
  const [otpSent,      setOtpSent]      = useState(false);
  const [otpLoading,   setOtpLoading]   = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [emailError,   setEmailError]   = useState("");
  const [otpError,     setOtpError]     = useState("");
  const [errorMsg,     setErrorMsg]     = useState("");

  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  // ── Save industry session ──
  const saveIndustrySession = (data) => {
    localStorage.setItem("industryId",             String(data.industryId));
    localStorage.setItem("industryName",           data.industryName        || "");
    localStorage.setItem("industrySlug",           data.industrySlug        || "");
    localStorage.setItem("industrySubscriptionId", String(data.industrySubscriptionId || ""));
    localStorage.setItem("planId",                 String(data.planId       || ""));
    localStorage.setItem("planName",               data.planName            || "");
    // also store as object for CreateIndustry pending flow
    localStorage.setItem("industry", JSON.stringify({
      industryId:             data.industryId,
      industryName:           data.industryName        || "",
      industrySlug:           data.industrySlug        || "",
      planId:                 data.planId              || "",
      planName:               data.planName            || "",
      industrySubscriptionId: data.industrySubscriptionId || "",
    }));
  };

  // ── Check subscription status after login ──
  const checkAndRoute = async (loginRes, emailValue) => {
    saveIndustrySession(loginRes);

    const subId = loginRes?.industrySubscriptionId;

    // If there is a subscription, check its payment status
    if (subId) {
      try {
        const subRes = await axios.get(`/IndustrySubscription/${subId}`);
        const paymentStatus = subRes.data?.paymentStatus;

        // Payment still pending → go to CreateIndustry with pending context
        if (
          paymentStatus === "PENDING" ||
          paymentStatus === "Pending"
        ) {
          navigate("/static/createindustry", {
            state: {
              email:          emailValue.trim().toLowerCase(),
              pendingPayment: {
                industryId:             loginRes.industryId,
                industryName:           loginRes.industryName || "",
                industrySubscriptionId: subId,
                planId:                 loginRes.planId,
              },
            },
          });
          return;
        }
      } catch (err) {
        console.error("Error checking subscription status:", err);
        // If check fails, fall through to dashboard
      }
    }

    // Subscription paid (or no sub found) → go to dashboard
    navigate("/static/admindashboard");
  };

  // ── STEP 1: IndustryLogin → send OTP ──
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email)               { setEmailError("Please enter your email"); return; }
    if (!isValidEmail(email)) { setEmailError("Enter a valid email");     return; }
    setEmailError("");
    setErrorMsg("");
    setOtpLoading(true);

    let loginRes;

    // Step 1: Check if industry exists
    try {
      loginRes = await apiPost("/IndustryLogin", {
        email: email.trim().toLowerCase(),
      });
    } catch (err) {
      const status = err?.response?.status;
      const msg    = err?.response?.data?.message || err?.response?.data?.Message || "";

      if (
        status === 404 ||
        status === 400 ||
        msg.toLowerCase().includes("not found") ||
        msg.toLowerCase().includes("invalid")
      ) {
        localStorage.removeItem("industryId");
        localStorage.removeItem("industry");
        navigate("/static/createindustry", {
          state: { email: email.trim().toLowerCase() },
        });
        setOtpLoading(false);
        return;
      }

      setEmailError(msg || "Login failed. Please try again.");
      setOtpLoading(false);
      return;
    }

    // Step 2: Check subscription status before sending OTP
    const subId = loginRes?.industrySubscriptionId;
    if (subId) {
      try {
        const subRes = await axios.get(`/IndustrySubscription/${subId}`);
        const paymentStatus = subRes.data?.paymentStatus;

        if (paymentStatus === "PENDING" || paymentStatus === "Pending") {
          // Save session and redirect to complete payment — no OTP needed
          saveIndustrySession(loginRes);
          navigate("/static/createindustry", {
            state: {
              email:          email.trim().toLowerCase(),
              pendingPayment: {
                industryId:             loginRes.industryId,
                industryName:           loginRes.industryName || "",
                industrySubscriptionId: subId,
                planId:                 loginRes.planId,
              },
            },
          });
          setOtpLoading(false);
          return;
        }
      } catch (err) {
        console.error("Subscription check error:", err);
        // Fall through and send OTP normally
      }
    }

    // Step 3: Send OTP (separate catch — errors here should NOT redirect)
    try {
      await apiPost("/Email/send-otp", {
        email:      email.trim().toLowerCase(),
        industryId: loginRes.industryId || 0,
        purpose:    "login",
      });
      // Temporarily save login data so we can use it after OTP verify
      saveIndustrySession(loginRes);
      setOtpSent(true);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.Message || "";
      setEmailError(msg || "Failed to send OTP. Please try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  // ── STEP 2: Verify OTP ──
  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otp)           { setOtpError("Enter the OTP");     return; }
    if (otp.length < 4) { setOtpError("Enter a valid OTP"); return; }
    setOtpError("");
    setErrorMsg("");
    setLoginLoading(true);

    try {
      const verifyRes = await apiPost("/Email/verify-otp", {
        email:   email.trim().toLowerCase(),
        otpCode: otp.trim(),
      });

      if (verifyRes?.token || verifyRes?.accessToken) {
        localStorage.setItem("authToken", verifyRes.token || verifyRes.accessToken);
      }
      if (verifyRes?.user || verifyRes?.userInfo) {
        localStorage.setItem("user", JSON.stringify(verifyRes.user || verifyRes.userInfo));
      }

      // After OTP verified, read the stored session and route properly
      const stored = localStorage.getItem("industry");
      const industryData = stored ? JSON.parse(stored) : null;

      if (industryData) {
        await checkAndRoute(
          {
            industryId:             industryData.industryId,
            industryName:           industryData.industryName,
            industrySlug:           industryData.industrySlug,
            planId:                 industryData.planId,
            planName:               industryData.planName,
            industrySubscriptionId: industryData.industrySubscriptionId,
          },
          email
        );
      } else {
        navigate("/static/admindashboard");
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.Message  ||
        "Invalid OTP. Please try again.";
      setOtpError(msg);
    } finally {
      setLoginLoading(false);
    }
  };

  // ── Google OAuth ──
  const GOOGLE_CLIENT_ID   = "260910676737-ek7vc38h44mvo96g37hlplhj7g7d8lmc.apps.googleusercontent.com";
  const GOOGLE_REDIRECT_URI =
    window.location.hostname === "localhost"
      ? "http://localhost:5173/static/admindashboard"
      : `${window.location.origin}/static/admindashboard`;

  const handleGoogleLogin = () => {
    const scope = "openid email profile";
    const nonce = Math.random().toString(36).substring(7);
    const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(
      GOOGLE_REDIRECT_URI
    )}&response_type=id_token&scope=${encodeURIComponent(scope)}&nonce=${nonce}`;

    const width = 500, height = 600;
    const left = (window.screen.width  - width)  / 2;
    const top  = (window.screen.height - height) / 2;

    const popup = window.open(url, "googleLogin", `width=${width},height=${height},top=${top},left=${left}`);

    const interval = setInterval(() => {
      if (!popup || popup.closed) { clearInterval(interval); return; }
      try {
        if (popup.location.href.includes(GOOGLE_REDIRECT_URI)) {
          const hash    = popup.location.hash.substring(1);
          const params  = new URLSearchParams(hash);
          const idToken = params.get("id_token");
          if (idToken) {
            const base64Url = idToken.split(".")[1];
            const base64    = base64Url.replace(/-/g, "+").replace(/_/g, "/");
            const decoded   = JSON.parse(window.atob(base64));
            clearInterval(interval);
            popup.close();
            handleGoogleLoginSuccess(decoded.email);
          }
        }
      } catch (_) {}
    }, 500);
  };

  const handleGoogleLoginSuccess = async (googleEmail) => {
    setErrorMsg("");
    setOtpLoading(true);
    try {
      const loginRes = await apiPost("/IndustryLogin", {
        email: googleEmail.trim().toLowerCase(),
      });

      if (loginRes?.token || loginRes?.accessToken) {
        localStorage.setItem("authToken", loginRes.token || loginRes.accessToken);
      }

      // Route based on subscription status
      await checkAndRoute(loginRes, googleEmail);
    } catch (err) {
      const status = err?.response?.status;
      const msg    = err?.response?.data?.message || err?.response?.data?.Message || "";

      // Industry not found → go to create industry
      if (
        status === 404 ||
        status === 400 ||
        msg.toLowerCase().includes("not found") ||
        msg.toLowerCase().includes("invalid")
      ) {
        localStorage.removeItem("industryId");
        localStorage.removeItem("industry");
        navigate("/static/createindustry", {
          state: { email: googleEmail.trim().toLowerCase() },
        });
        return;
      }

      setErrorMsg(msg || "Google login failed. Please try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.cloudsContainer}>
        {clouds.map((cloudStyle, i) => (
          <div key={i} style={{ ...styles.cloud, ...cloudStyle }} />
        ))}
      </div>

      <div style={styles.cardWrapper}>
        <div style={styles.card}>
          <h1 style={styles.title}>Log in or sign up in seconds</h1>

          <div style={styles.socialButtonsContainer}>
            <button
              type="button"
              onClick={handleGoogleLogin}
              style={styles.googleButton}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 12px 32px rgba(168, 216, 240, 0.5)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)";    e.currentTarget.style.boxShadow = "0 8px 24px rgba(168, 216, 240, 0.4)"; }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </button>
          </div>

          <div style={styles.divider}>
            <div style={styles.dividerLine}></div>
            <span style={styles.dividerText}>or</span>
            <div style={styles.dividerLine}></div>
          </div>

          {errorMsg && <div style={styles.globalError}>{errorMsg}</div>}

          <form onSubmit={otpSent ? handleVerify : handleSendOtp} style={styles.form}>
            <div style={styles.inputWrapper}>
              <Mail style={styles.inputIcon} size={18} />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setEmailError(""); }}
                style={{ ...styles.input, ...(otpSent ? styles.inputDisabled : {}) }}
                disabled={otpSent}
                onFocus={(e) => { if (!otpSent) { e.currentTarget.style.borderColor = "#6BB6D6"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(168, 216, 240, 0.2)"; } }}
                onBlur={(e)  => { e.currentTarget.style.borderColor = "#A8D8F0"; e.currentTarget.style.boxShadow = "none"; }}
                required
              />
            </div>
            {emailError && <span style={styles.errorText}>{emailError}</span>}

            {otpSent && (
              <>
                <div style={{ ...styles.inputWrapper, display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <div style={{ position: "relative", flex: 1 }}>
                    <svg style={{ ...styles.inputIcon, color: "#5A8BA5" }} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <input
                      type="text"
                      placeholder="Enter OTP"
                      value={otp}
                      maxLength={8}
                      onChange={(e) => { setOtp(e.target.value); setOtpError(""); }}
                      style={styles.input}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "#6BB6D6"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(168, 216, 240, 0.2)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = "#A8D8F0"; e.currentTarget.style.boxShadow = "none"; }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loginLoading}
                    style={styles.verifyBtn}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "linear-gradient(135deg, #C5E7F5 0%, #A8D8F0 100%)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "linear-gradient(135deg, #A8D8F0 0%, #6BB6D6 100%)"; }}
                  >
                    {loginLoading ? "..." : "Verify"}
                  </button>
                </div>
                {otpError && <span style={styles.errorText}>{otpError}</span>}
                <div style={{ textAlign: "right" }}>
                  <button
                    type="button"
                    style={styles.changeEmailBtn}
                    onClick={() => { setOtpSent(false); setOtp(""); setOtpError(""); setErrorMsg(""); }}
                  >
                    ← Change email
                  </button>
                </div>
              </>
            )}

            {!otpSent && (
              <button
                type="submit"
                disabled={otpLoading}
                style={styles.submitButton}
                onMouseEnter={(e) => { e.currentTarget.style.background = "linear-gradient(135deg, #C5E7F5 0%, #A8D8F0 100%)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "linear-gradient(135deg, #A8D8F0 0%, #6BB6D6 100%)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                {otpLoading ? "Checking..." : "Send OTP"}
              </button>
            )}
          </form>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Quicksand:wght@400;500;600;700&display=swap');
        * { font-family: 'Quicksand', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important; }
        @keyframes floatCloud { 0% { transform: translateX(0); } 100% { transform: translateX(calc(100vw + 200px)); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

const styles = {
  container:             { minHeight: "100vh", background: "linear-gradient(180deg, #E3F4FF 0%, #C5E7F5 100%)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", padding: "100px 20px 40px 20px" },
  cloudsContainer:       { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden", zIndex: 0 },
  cloud:                 { position: "absolute", background: "rgba(255, 255, 255, 0.5)", borderRadius: "100px", opacity: 0.6, animation: "floatCloud linear infinite" },
  cardWrapper:           { position: "relative", zIndex: 1, width: "100%", maxWidth: "420px", animation: "slideUp 0.8s ease-out" },
  card:                  { background: "rgba(255, 255, 255, 0.95)", borderRadius: "20px", padding: "24px 28px", boxShadow: "0 20px 60px rgba(107, 182, 214, 0.2)", backdropFilter: "blur(10px)", border: "1px solid rgba(168, 216, 240, 0.3)" },
  title:                 { fontSize: "28px", fontWeight: "700", textAlign: "center", color: "#2C4A5E", marginBottom: "16px", fontFamily: "'Fredoka', sans-serif" },
  socialButtonsContainer:{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" },
  googleButton:          { width: "100%", padding: "12px 20px", background: "linear-gradient(135deg, #A8D8F0 0%, #6BB6D6 100%)", border: "none", borderRadius: "14px", color: "#fff", fontSize: "15px", fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", cursor: "pointer", transition: "all 0.3s ease", boxShadow: "0 8px 24px rgba(168, 216, 240, 0.4)" },
  divider:               { display: "flex", alignItems: "center", margin: "20px 0" },
  dividerLine:           { flex: 1, height: "1px", background: "linear-gradient(90deg, transparent, #A8D8F0, transparent)" },
  dividerText:           { padding: "0 14px", color: "#5A8BA5", fontSize: "13px", fontWeight: "500" },
  form:                  { display: "flex", flexDirection: "column", gap: "12px" },
  inputWrapper:          { position: "relative" },
  inputIcon:             { position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#5A8BA5", pointerEvents: "none" },
  input:                 { width: "100%", padding: "12px 14px 12px 44px", background: "rgba(255, 255, 255, 0.9)", border: "2px solid #A8D8F0", borderRadius: "12px", fontSize: "15px", color: "#2C4A5E", transition: "all 0.3s ease", outline: "none", boxSizing: "border-box" },
  inputDisabled:         { background: "rgba(240,246,250,0.9)", color: "#7aA3BB", cursor: "not-allowed" },
  verifyBtn:             { height: "46px", padding: "0 20px", background: "linear-gradient(135deg, #A8D8F0 0%, #6BB6D6 100%)", border: "none", borderRadius: "12px", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: "pointer", transition: "all 0.3s ease", whiteSpace: "nowrap", flexShrink: 0, boxShadow: "0 4px 12px rgba(168, 216, 240, 0.4)" },
  changeEmailBtn:        { background: "none", border: "none", color: "#4A7C99", fontWeight: "600", fontSize: "12px", cursor: "pointer", padding: 0 },
  errorText:             { color: "#e53e3e", fontSize: "12px", marginTop: "-6px" },
  globalError:           { background: "rgba(229, 62, 62, 0.08)", border: "1px solid rgba(229, 62, 62, 0.3)", borderRadius: "10px", color: "#e53e3e", fontSize: "13px", padding: "10px 14px", marginBottom: "8px", textAlign: "center" },
  submitButton:          { width: "100%", padding: "12px 20px", background: "linear-gradient(135deg, #A8D8F0 0%, #6BB6D6 100%)", border: "none", borderRadius: "14px", color: "#fff", fontSize: "15px", fontWeight: "600", cursor: "pointer", transition: "all 0.3s ease", marginTop: "6px", boxShadow: "0 4px 12px rgba(168, 216, 240, 0.3)" },
};

export default StaticLogin;