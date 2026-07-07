import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserOutlined,
  LockOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
} from "@ant-design/icons";
import instance from "../../../Axios";
// ─────────────────────────────────────────────
// Colors used across the page
// ─────────────────────────────────────────────
const COLOR = {
  darkBlue: "#1a237e",
  blue: "#283593",
  midBlue: "#3949ab",
  accent: "#9fa8da",
  white: "#ffffff",
  text: "#1a1f3a",
  mutedText: "#6b7280",
  errorBg: "#fff0f0",
  errorBorder: "#ffcdd2",
  errorText: "#c62828",
};

// ─────────────────────────────────────────────
// All CSS in one place
// ─────────────────────────────────────────────
const STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Segoe UI', system-ui, sans-serif;
  }

  /* ── Full page layout ── */
  .page {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 64px;
  width: 100vw;
  min-height: 100vh;
  height: 100vh;         
  overflow: hidden;
  background: ${COLOR.darkBlue};
  padding: 40px 60px;
  }

  /* ── Left side: branding ── */
  .left-side {
     flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  color: ${COLOR.white};
  max-width: 460px;
  }
  .left-side h1 {
    font-size: 42px;
    font-weight: 700;
    line-height: 1.2;
    margin-bottom: 16px;
  }
  .left-side h1 span { color: ${COLOR.accent}; }
  .left-side p {
    font-size: 16px;
    color: rgba(255,255,255,0.6);
    line-height: 1.7;
    max-width: 380px;
  }

  /* ── Right side: login card ── */
  .right-side {
    width: 460px;
    min-width: 420px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px 32px;
  }

  .card {
    width: 100%;
    background: ${COLOR.white};
    border-radius: 20px;
    padding: 40px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
  }

  /* ── Card header ── */
  .card-title {
    text-align: center;
    margin-bottom: 28px;
  }
  .card-title h2 {
    font-size: 24px;
    font-weight: 700;
    color: ${COLOR.text};
    margin-bottom: 6px;
  }
  .card-title p {
    font-size: 13px;
    color: ${COLOR.mutedText};
  }

  /* ── Form fields ── */
  .field {
    margin-bottom: 16px;
  }
  .field label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: ${COLOR.text};
    margin-bottom: 6px;
  }

  /* Wrapper holds the icon + input + eye button */
  .input-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  /* Left icon (UserOutlined / LockOutlined) */
  .input-icon {
    position: absolute;
    left: 12px;
    color: ${COLOR.accent};
    font-size: 15px;
    display: flex;
    align-items: center;
    pointer-events: none;
    z-index: 1;
  }

  /* The actual input box */
  .field input {
    width: 100%;
    height: 44px;
    padding: 0 12px 0 38px;
    border: 1.5px solid #dde1f5;
    border-radius: 10px;
    font-size: 14px;
    color: ${COLOR.text};
    outline: none;
    background: #fff;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .field input:hover  { border-color: #8c9eff; }
  .field input:focus  {
    border-color: ${COLOR.blue};
    box-shadow: 0 0 0 3px rgba(40,53,147,0.1);
  }

  /* Extra right padding when eye button is present */
  .field input.with-eye { padding-right: 40px; }

  /* Eye toggle button (show / hide password) */
  .eye-btn {
    position: absolute;
    right: 10px;
    background: none;
    border: none;
    color: ${COLOR.accent};
    cursor: pointer;
    display: flex;
    align-items: center;
    padding: 4px;
    font-size: 16px;
    transition: color 0.2s;
  }
  .eye-btn:hover { color: ${COLOR.blue}; }

  /* ── Error message box ── */
  .error-msg {
    background: ${COLOR.errorBg};
    border: 1px solid ${COLOR.errorBorder};
    color: ${COLOR.errorText};
    border-radius: 8px;
    padding: 10px 14px;
    font-size: 13px;
    text-align: center;
    margin-bottom: 14px;
  }

  /* ── Login button ── */
  .submit-btn {
    width: 100%;
    height: 46px;
    border-radius: 10px;
    background: linear-gradient(135deg, ${COLOR.blue}, ${COLOR.midBlue});
    border: none;
    color: #fff;
    font-weight: 700;
    font-size: 15px;
    cursor: pointer;
    transition: opacity 0.2s, transform 0.15s;
    margin-top: 4px;
  }
  .submit-btn:hover:not(:disabled) {
    opacity: 0.9;
    transform: translateY(-1px);
  }
  .submit-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  /* ── Footer ── */
  .card-footer {
    text-align: center;
    margin-top: 20px;
    font-size: 12px;
    color: ${COLOR.mutedText};
    line-height: 1.6;
  }
  .card-footer a {
    color: ${COLOR.blue};
    font-weight: 600;
    text-decoration: none;
  }
  .card-footer a:hover { text-decoration: underline; }
  .brand { color: ${COLOR.blue}; font-weight: 700; }

  /* ── Mobile: hide left side ── */
 @media (max-width: 820px) {
  .page {
    flex-direction: column;
    gap: 32px;
    padding: 40px 24px;
    align-items: center;
  }
  .left-side {
    align-items: center;
    text-align: center;
    max-width: 100%;
  }
  .left-side p { max-width: 100%; }
  .right-side { width: 100%; min-width: unset; }
}
`;

// ─────────────────────────────────────────────
// LoginPage component
// ─────────────────────────────────────────────
export default function LoginPage() {
  const navigate = useNavigate();

  // ── State variables ──
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ── Called when the form is submitted ──
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await instance.post("/AdminLogin/login", { username, password });

      const { token, ...userData } = response.data;

      // ✅ STORE ADMIN TOKEN (IMPORTANT)
      localStorage.setItem("adminToken", token);

      // optional
      localStorage.setItem("adminUser", JSON.stringify(userData));

      // ✅ redirect
      navigate("/admin/dashboard");

    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data ||
        "Invalid username or password.";

      setError(typeof msg === "string" ? msg : "Invalid username or password.");
    } finally {
      setLoading(false);
    }
  }
  // ── Page markup ──
  return (
    <>
      <style>{STYLES}</style>

      <div className="page">

        {/* ── Left: branding text ── */}
        <div className="left-side">
          <h1>
            Grow faster,<br />
            <span>close smarter,</span><br />
            sell more.
          </h1>
          <p>
            One unified platform for leads, pipelines, contacts,
            and analytics — built for high-performance sales teams.
          </p>
        </div>

        {/* ── Right: login card ── */}
        <div className="right-side">
          <div className="card">

            {/* Card heading */}
            <div className="card-title">
              <h2>Welcome back</h2>
              <p>Sign in to access your CRM dashboard</p>
            </div>

            {/* Login form */}
            <form onSubmit={handleSubmit}>

              {/* ── Username field ── */}
              <div className="field">
                <label htmlFor="username">Username</label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <UserOutlined />
                  </span>
                  <input
                    id="username"
                    type="text"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              {/* ── Password field ── */}
              <div className="field">
                <label htmlFor="password">Password</label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <LockOutlined />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className="with-eye"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  {/* Toggle show / hide password */}
                  <button
                    type="button"
                    className="eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                  </button>
                </div>
              </div>

              {/* Error message — only visible when there is an error */}
              {error && <div className="error-msg">{error}</div>}

              {/* Submit button */}
              <button
                type="submit"
                className="submit-btn"
                disabled={loading}
              >
                {loading ? "Signing in…" : "Log in"}
              </button>

            </form>

            {/* Footer */}
            <div className="card-footer">
              By continuing you agree to our{" "}
              <a href="#">Terms of Service</a> and{" "}
              <a href="#">Privacy Policy</a>.<br />
              <span style={{ marginTop: 6, display: "inline-block" }}>
                Powered by <span className="brand">E2o</span>
              </span>
            </div>

          </div>
        </div>

      </div>
    </>
  );
}