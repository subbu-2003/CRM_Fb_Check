import React, { useState } from "react";
import { Eye, EyeOff, Mail, Lock, Key, Github } from "lucide-react";
import { useNavigate } from "react-router-dom";


const SignupPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();


  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Signup attempt:", { email, password });
  };

  const handleGoogleSignup = () => {
    console.log("Sign up with Google");
  };

  const handleSSOSignup = () => {
    console.log("Sign up with SSO");
  };

  const handleGitHubSignup = () => {
    console.log("Sign up with GitHub");
  };

  return (
    <div style={styles.container}>
      <div style={styles.logo}>
        <div style={styles.logoIcon}>V</div>
        <span style={styles.logoText}>Visily</span>
      </div>

      <div style={styles.cardWrapper}>
        <div style={styles.card}>
          <h1 style={styles.title}>Create your free account</h1>

          <div style={styles.socialButtonsContainer}>
            <button
              type="button"
              onClick={handleGoogleSignup}
              style={styles.googleButton}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(103, 149, 255, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(103, 149, 255, 0.3)';
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </button>

            <div style={styles.secondaryButtonsRow}>
              <button
                type="button"
                onClick={handleSSOSignup}
                style={styles.secondaryButton}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f0f4ff';
                  e.currentTarget.style.borderColor = '#6795FF';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.borderColor = '#d4e0ff';
                }}
              >
                <Key size={18} />
                SSO
              </button>

              <button
                type="button"
                onClick={handleGitHubSignup}
                style={styles.secondaryButton}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f0f4ff';
                  e.currentTarget.style.borderColor = '#6795FF';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.borderColor = '#d4e0ff';
                }}
              >
                <Github size={18} />
                GitHub
              </button>
            </div>
          </div>

          <div style={styles.divider}>
            <div style={styles.dividerLine}></div>
            <span style={styles.dividerText}>or</span>
            <div style={styles.dividerLine}></div>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.inputWrapper}>
              <Mail style={styles.inputIcon} size={18} />
              <input
                type="email"
                placeholder="Work email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={styles.input}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#6795FF';
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(103, 149, 255, 0.15)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#d4e0ff';
                  e.currentTarget.style.boxShadow = 'none';
                }}
                required
              />
            </div>

            <button
              type="submit"
              style={styles.submitButton}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#e8f0ff';
                e.currentTarget.style.color = '#6795FF';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#e8f0ff';
                e.currentTarget.style.color = '#6795FF';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Continue with email →
            </button>
          </form>

          <div style={styles.termsText}>
            By registering, you agree to our{" "}
            <button style={styles.link}>Terms of Use</button> &{" "}
            <button style={styles.link}>Privacy Policy</button>
          </div>

          <div style={styles.loginSection}>
            <span style={styles.loginText}>Already have an account? </span>
            <button style={styles.loginLink} onClick={() => navigate("/login")}>
            Log in
            </button>

          </div>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        * {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #e8f0ff 0%, #d4e0ff 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    padding: '100px 20px 40px 20px',
  },
  logo: {
    position: 'absolute',
    top: '32px',
    left: '32px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    zIndex: 10,
  },
  logoIcon: {
    width: '40px',
    height: '40px',
    background: '#6549D5',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: '20px',
    fontWeight: '700',
  },
  logoText: {
    fontSize: '24px',
    fontWeight: '600',
    color: '#1a1a1a',
  },
  cardWrapper: {
    position: 'relative',
    zIndex: 1,
    width: '100%',
    maxWidth: '440px',
    animation: 'slideUp 0.6s ease-out',
  },
  card: {
    background: '#ffffff',
    borderRadius: '16px',
    padding: '40px 32px',
    boxShadow: '0 8px 32px rgba(103, 149, 255, 0.15)',
  },
  title: {
    fontSize: '28px',
    fontWeight: '600',
    textAlign: 'center',
    color: '#1a1a1a',
    marginBottom: '32px',
    letterSpacing: '-0.02em',
  },
  socialButtonsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '24px',
  },
  googleButton: {
    width: '100%',
    padding: '14px 20px',
    background: '#1a1a1a',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    fontSize: '15px',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 4px 12px rgba(103, 149, 255, 0.3)',
  },
  secondaryButtonsRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
  },
  secondaryButton: {
    padding: '14px 20px',
    background: '#ffffff',
    border: '2px solid #d4e0ff',
    borderRadius: '10px',
    color: '#4a5568',
    fontSize: '15px',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    margin: '24px 0',
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    background: '#e2e8f0',
  },
  dividerText: {
    padding: '0 16px',
    color: '#94a3b8',
    fontSize: '14px',
    fontWeight: '500',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  inputWrapper: {
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: '16px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#94a3b8',
    pointerEvents: 'none',
  },
  input: {
    width: '100%',
    padding: '14px 16px 14px 48px',
    background: '#ffffff',
    border: '2px solid #d4e0ff',
    borderRadius: '10px',
    fontSize: '15px',
    color: '#1a1a1a',
    transition: 'all 0.2s ease',
    outline: 'none',
    boxSizing: 'border-box',
  },
  submitButton: {
    width: '100%',
    padding: '14px 20px',
    background: '#e8f0ff',
    border: 'none',
    borderRadius: '10px',
    color: '#6795FF',
    fontSize: '15px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    marginTop: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
  },
  termsText: {
    textAlign: 'center',
    fontSize: '13px',
    color: '#94a3b8',
    marginTop: '20px',
    lineHeight: '1.6',
  },
  link: {
    background: 'none',
    border: 'none',
    color: '#6795FF',
    fontWeight: '500',
    cursor: 'pointer',
    textDecoration: 'underline',
    fontSize: '13px',
    transition: 'color 0.2s ease',
  },
  loginSection: {
    marginTop: '24px',
    paddingTop: '24px',
    borderTop: '1px solid #e2e8f0',
    textAlign: 'center',
    fontSize: '14px',
  },
  loginText: {
    color: '#64748b',
  },
  loginLink: {
    background: 'none',
    border: 'none',
    color: '#6795FF',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'color 0.2s ease',
    textDecoration: 'underline',
  },
};

export default SignupPage;