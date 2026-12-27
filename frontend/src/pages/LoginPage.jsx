import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { loginUser, setAuthSession } from "../services/api";

export default function LoginPage({ onNavigate, onAuthSuccess, notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const data = await loginUser({
        email: trimmedEmail,
        password,
        remember_me: rememberMe,
      });
      setAuthSession(data.token, data.user, rememberMe);
      onAuthSuccess(data.user);
      onNavigate("dashboard");
    } catch (err) {
      setError(err.message || "Sign in failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ marginBottom: 24 }}>
          <span className="eyebrow">Researcher & Clinician Portal</span>
          <h1 style={{ fontSize: "1.6rem", marginBottom: 6 }}>Sign In to RetinaScope</h1>
          <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
            Access your personal retinal analysis history and clinical reports.
          </p>
        </div>

        {notice && (
          <div className="alert alert-success" style={{ marginBottom: 16 }}>
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="researcher@bmsit.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div className="input-with-toggle">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                className="form-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="toggle-pw-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 20,
              fontSize: "0.84rem",
            }}
          >
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", color: "var(--charcoal)" }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>

            <button
              type="button"
              onClick={() => setShowForgotInfo((prev) => !prev)}
              style={{
                background: "none",
                border: "none",
                color: "var(--forest)",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "0.84rem",
              }}
            >
              Forgot password?
            </button>
          </div>

          {showForgotInfo && (
            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: "0.82rem" }}>
                This local academic deployment does not send automated reset emails. If you forget
                your password, please contact your project administrator or register a new account.
              </span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%" }}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <p style={{ marginTop: 20, textAlign: "center", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          Do not have an account?{" "}
          <a
            href="#signup"
            style={{ fontWeight: 600 }}
            onClick={(e) => {
              e.preventDefault();
              onNavigate("signup");
            }}
          >
            Create an account
          </a>
        </p>
      </div>
    </div>
  );
}
