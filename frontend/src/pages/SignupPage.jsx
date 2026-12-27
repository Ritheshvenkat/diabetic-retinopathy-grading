import React, { useMemo, useState } from "react";
import { AlertCircle, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { registerUser } from "../services/api";

function getPasswordChecks(pw) {
  return {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
  };
}

export default function SignupPage({ onNavigate, onSignupSuccess }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const checks = useMemo(() => getPasswordChecks(password), [password]);
  const strengthScore = Object.values(checks).filter(Boolean).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (strengthScore < 4) {
      setError("Password must be at least 8 characters with uppercase, lowercase, and a number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        full_name: trimmedName,
        email: trimmedEmail,
        password,
        confirm_password: confirmPassword,
      });
      onSignupSuccess("Account created successfully. Please sign in with your credentials.");
      onNavigate("login");
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const strengthLabel =
    strengthScore === 0
      ? ""
      : strengthScore <= 2
      ? "Weak"
      : strengthScore === 3
      ? "Moderate"
      : "Strong";

  const strengthColor =
    strengthScore <= 2 ? "var(--danger-text)" : strengthScore === 3 ? "var(--warning-text)" : "var(--forest)";

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ marginBottom: 22 }}>
          <span className="eyebrow">Account Registration</span>
          <h1 style={{ fontSize: "1.6rem", marginBottom: 6 }}>Create RetinaScope Account</h1>
          <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
            Save retinal fundus analyses, Grad-CAM maps, and PDF reports to your private history.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="signup-name">Full Name</label>
            <input
              id="signup-name"
              type="text"
              className="form-input"
              placeholder="Dr. Ananya Rao"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-email">Email Address</label>
            <input
              id="signup-email"
              type="email"
              className="form-input"
              placeholder="name@institution.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-password">Password</label>
            <div className="input-with-toggle">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                className="form-input"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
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

            {password && (
              <div style={{ marginTop: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", marginBottom: 4 }}>
                  <span style={{ color: "var(--text-muted)" }}>Password strength</span>
                  <span style={{ fontWeight: 600, color: strengthColor }}>{strengthLabel}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                  <span style={{ color: checks.length ? "var(--forest)" : "var(--text-muted)" }}>
                    <Check size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />8+ characters
                  </span>
                  <span style={{ color: checks.upper ? "var(--forest)" : "var(--text-muted)" }}>
                    <Check size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />Uppercase letter
                  </span>
                  <span style={{ color: checks.lower ? "var(--forest)" : "var(--text-muted)" }}>
                    <Check size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />Lowercase letter
                  </span>
                  <span style={{ color: checks.digit ? "var(--forest)" : "var(--text-muted)" }}>
                    <Check size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />Number
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-confirm">Confirm Password</label>
            <div className="input-with-toggle">
              <input
                id="signup-confirm"
                type={showConfirm ? "text" : "password"}
                className="form-input"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="toggle-pw-btn"
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                onClick={() => setShowConfirm((prev) => !prev)}
              >
                {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: 6 }}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                Creating Account...
              </>
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        <p style={{ marginTop: 20, textAlign: "center", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          Already registered?{" "}
          <a
            href="#login"
            style={{ fontWeight: 600 }}
            onClick={(e) => {
              e.preventDefault();
              onNavigate("login");
            }}
          >
            Sign In
          </a>
        </p>
      </div>
    </div>
  );
}
