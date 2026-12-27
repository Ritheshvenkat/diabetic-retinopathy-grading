import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { changeUserPassword, updateStoredUser, updateUserProfile } from "../services/api";
import { DashboardSidebar } from "./DashboardPage";

export default function ProfilePage({ user, historyData, onNavigate, onLogout, onUserUpdated }) {
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const totalAnalyses = user?.total_analyses ?? historyData?.summary?.total_predictions ?? 0;

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");

    if (fullName.trim().length < 2) {
      setProfileErr("Full name must be at least 2 characters.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateUserProfile(fullName.trim());
      updateStoredUser(res.user);
      onUserUpdated(res.user);
      setProfileMsg("Full name updated successfully.");
    } catch (err) {
      setProfileErr(err.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPwMsg("");
    setPwErr("");

    if (!currentPassword) {
      setPwErr("Current password is required.");
      return;
    }
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPwErr("New password must be at least 8 characters with uppercase, lowercase, and a number.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwErr("New passwords do not match.");
      return;
    }

    setSavingPw(true);
    try {
      await changeUserPassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setPwMsg("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwErr(err.message || "Failed to update password.");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="container">
      <div className="dashboard-shell">
        <DashboardSidebar
          activeTab="profile"
          onNavigate={onNavigate}
          onLogout={onLogout}
          user={user}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Account Summary */}
          <div className="panel">
            <span className="eyebrow">Account Overview</span>
            <h1 style={{ fontSize: "1.55rem", marginBottom: 16 }}>User Profile</h1>
            <div className="grid-3">
              <div>
                <div className="metric-label">Full Name</div>
                <div style={{ fontWeight: 600 }}>{user?.full_name}</div>
              </div>
              <div>
                <div className="metric-label">Email Address</div>
                <div style={{ fontWeight: 600 }}>{user?.email}</div>
              </div>
              <div>
                <div className="metric-label">Account Created / Total Analyses</div>
                <div style={{ fontWeight: 600 }}>
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"} · {totalAnalyses} scans
                </div>
              </div>
            </div>
          </div>

          <div className="split-grid">
            {/* Update Name */}
            <div className="panel">
              <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>Update Profile Details</h2>
              {profileMsg && (
                <div className="alert alert-success" style={{ marginBottom: 14 }}>
                  <CheckCircle2 size={16} />
                  <span>{profileMsg}</span>
                </div>
              )}
              {profileErr && (
                <div className="alert alert-error" style={{ marginBottom: 14 }}>
                  <AlertCircle size={16} />
                  <span>{profileErr}</span>
                </div>
              )}

              <form onSubmit={handleProfileSave}>
                <div className="form-group">
                  <label className="form-label" htmlFor="profile-fullname">Full Name</label>
                  <input
                    id="profile-fullname"
                    type="text"
                    className="form-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="profile-email">Email (Read-Only)</label>
                  <input
                    id="profile-email"
                    type="email"
                    className="form-input"
                    value={user?.email || ""}
                    disabled
                    style={{ backgroundColor: "var(--bg-ivory)", color: "var(--text-muted)" }}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                  {savingProfile ? <><Loader2 size={14} className="spin" /> Saving...</> : "Save Name"}
                </button>
              </form>
            </div>

            {/* Change Password */}
            <div className="panel">
              <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>Change Password</h2>
              {pwMsg && (
                <div className="alert alert-success" style={{ marginBottom: 14 }}>
                  <CheckCircle2 size={16} />
                  <span>{pwMsg}</span>
                </div>
              )}
              {pwErr && (
                <div className="alert alert-error" style={{ marginBottom: 14 }}>
                  <AlertCircle size={16} />
                  <span>{pwErr}</span>
                </div>
              )}

              <form onSubmit={handlePasswordSave}>
                <div className="form-group">
                  <label className="form-label" htmlFor="pw-current">Current Password</label>
                  <input
                    id="pw-current"
                    type="password"
                    className="form-input"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="pw-new">New Password</label>
                  <input
                    id="pw-new"
                    type="password"
                    className="form-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="pw-confirm">Confirm New Password</label>
                  <input
                    id="pw-confirm"
                    type="password"
                    className="form-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-secondary btn-sm" disabled={savingPw}>
                  {savingPw ? <><Loader2 size={14} className="spin" /> Updating...</> : "Update Password"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
