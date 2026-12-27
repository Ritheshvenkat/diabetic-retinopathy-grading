import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Upload,
} from "lucide-react";
import ProbabilityChart from "../components/ProbabilityChart";
import QuadrantChart from "../components/QuadrantChart";
import SeverityBadge from "../components/SeverityBadge";
import { predictImage, predictSample } from "../services/api";
import { downloadAnalysisPdf } from "../utils/pdfReport";

const ACCEPTED_MIME = new Set(["image/jpeg", "image/jpg", "image/png"]);

export default function DetectionPage({
  health,
  samples = [],
  user,
  onPredictionComplete,
  onNavigate,
}) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [selectedSampleId, setSelectedSampleId] = useState("");
  const [modelVariant, setModelVariant] = useState("weighted");
  const [compareBoth, setCompareBoth] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [latestResult, setLatestResult] = useState(null);

  const backendOnline = health?.status === "ok";
  const modelAvailable =
    modelVariant === "weighted"
      ? health?.models?.weighted_available
      : health?.models?.baseline_available;

  const handleFileSelection = (file) => {
    setError("");
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ACCEPTED_MIME.has(file.type) && !["jpg", "jpeg", "png"].includes(ext)) {
      setError("Unsupported file format. Please upload a JPG, JPEG, or PNG retinal fundus image.");
      return;
    }
    setSelectedSampleId("");
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelection(file);
  };

  const handleAnalyze = async () => {
    if (!backendOnline) {
      setError("Analysis service is not connected. Please start the Flask backend server.");
      return;
    }
    if (!selectedFile && !selectedSampleId) {
      setError("Please upload a retinal fundus image or select an IDRiD test sample first.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const result = selectedFile
        ? await predictImage(selectedFile, modelVariant, compareBoth)
        : await predictSample(selectedSampleId, modelVariant, compareBoth);
      setLatestResult(result);
      onPredictionComplete(result, false);
    } catch (err) {
      setError(err.message || "Retinal image analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">Live PyTorch Inference</span>
          <h1>Retinal Fundus Detection & Grading</h1>
          <p>
            Upload a retinal fundus photograph (JPG, JPEG, PNG) to run real-time ResNet-18 DR
            severity grading, Grad-CAM explainability, and ST/SN/IT/IN quadrant analysis.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {!health && (
            <div className="alert alert-warning" style={{ marginBottom: 20 }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Analysis service is not connected. Start the Flask backend on port 5000 to run real
                ResNet-18 model inference.
              </span>
            </div>
          )}

          {health && modelAvailable === false && (
            <div className="alert alert-error" style={{ marginBottom: 20 }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                The selected {modelVariant} ResNet-18 checkpoint file was not found on the server.
              </span>
            </div>
          )}

          {!user && (
            <div className="alert alert-info" style={{ marginBottom: 20 }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                You are running in guest mode.{" "}
                <a
                  href="#login"
                  style={{ fontWeight: 600 }}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate("login");
                  }}
                >
                  Sign in
                </a>{" "}
                to automatically save analyses and reports to your MySQL clinical history.
              </span>
            </div>
          )}

          <div className="split-grid" style={{ marginBottom: 32 }}>
            {/* Upload & Configuration Panel */}
            <div className="panel">
              <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>1. Upload Fundus Photograph</h2>

              <div
                className={`dropzone ${isDragging ? "dragging" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  style={{ display: "none" }}
                  onChange={(e) => handleFileSelection(e.target.files?.[0])}
                />
                <Upload size={28} color="#315C48" style={{ marginBottom: 10 }} />
                <div style={{ fontWeight: 600, marginBottom: 4 }}>
                  Drag and drop retinal image here, or click to browse
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Supported formats: JPG, JPEG, PNG (Max 20 MB)
                </div>
                {selectedFile && (
                  <div style={{ marginTop: 10, fontSize: "0.84rem", color: "var(--forest)", fontWeight: 600 }}>
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </div>
                )}
              </div>

              {/* Model Options */}
              <div style={{ marginTop: 20, display: "grid", gap: 14 }}>
                <div>
                  <label className="form-label" htmlFor="model-select">Trained Model Variant</label>
                  <select
                    id="model-select"
                    className="form-input"
                    value={modelVariant}
                    onChange={(e) => setModelVariant(e.target.value)}
                  >
                    <option value="weighted">Class-Weighted ResNet-18 (Recommended)</option>
                    <option value="baseline">Baseline ResNet-18 (Standard Cross-Entropy)</option>
                  </select>
                </div>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.88rem", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={compareBoth}
                    onChange={(e) => setCompareBoth(e.target.checked)}
                  />
                  Also compute secondary model comparison
                </label>

                {error && (
                  <div className="alert alert-error">
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAnalyze}
                  disabled={loading || !backendOnline}
                >
                  {loading ? (
                    <>
                      <Loader2 size={17} className="spin" />
                      Running ResNet-18 & Grad-CAM Pipeline...
                    </>
                  ) : (
                    "Analyze Image"
                  )}
                </button>
              </div>
            </div>

            {/* Preview & Sample Selector */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div className="panel">
                <h2 style={{ fontSize: "1.15rem", marginBottom: 12 }}>2. Image Preview</h2>
                <div className="preview-box">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Uploaded retinal fundus preview" />
                  ) : selectedSampleId ? (
                    <div style={{ color: "#E8E5DC", textAlign: "center", padding: 20 }}>
                      <ImageIcon size={28} style={{ marginBottom: 8 }} />
                      <div>Held-out IDRiD Sample Selected: <strong>{selectedSampleId}.jpg</strong></div>
                      <div style={{ fontSize: "0.8rem", color: "#A8B9A0", marginTop: 4 }}>
                        Click "Analyze Image" to run inference.
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: "#A8B9A0", textAlign: "center", padding: 20, fontSize: "0.88rem" }}>
                      No retinal image selected yet.
                    </div>
                  )}
                </div>
              </div>

              {samples.length > 0 && (
                <div className="panel">
                  <h3 style={{ fontSize: "1rem", marginBottom: 6 }}>Or Test with Held-Out IDRiD Samples</h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: 12 }}>
                    Real test-set fundus images from the IDRiD dataset.
                  </p>
                  <div className="sample-grid">
                    {samples.slice(0, 6).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`sample-btn ${selectedSampleId === s.id ? "selected" : ""}`}
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl("");
                          setSelectedSampleId(s.id);
                          setError("");
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>{s.id}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                          True: G{s.true_grade} ({s.true_label})
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Inline Live Analysis Output */}
          {latestResult && (
            <div className="panel" style={{ borderColor: "var(--forest)" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 14,
                  paddingBottom: 16,
                  marginBottom: 20,
                  borderBottom: "1px solid var(--stone)",
                }}
              >
                <div>
                  <span className="eyebrow">Analysis Complete</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <SeverityBadge
                      grade={latestResult.predicted_grade}
                      label={latestResult.severity_name}
                    />
                    <strong style={{ fontSize: "1.1rem" }}>
                      Confidence: {latestResult.confidence}% ({latestResult.prediction?.confidence_tier})
                    </strong>
                  </div>
                  {latestResult.saved_to_db && (
                    <div style={{ fontSize: "0.8rem", color: "var(--forest)", marginTop: 6, display: "flex", alignItems: "center", gap: 6 }}>
                      <CheckCircle2 size={14} />
                      Saved to your MySQL analysis history (Record #{latestResult.id}).
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadAnalysisPdf(latestResult)}
                  >
                    <Download size={15} />
                    Download PDF Report
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onNavigate("results")}
                  >
                    <FileText size={15} />
                    View Full Results Page
                  </button>
                </div>
              </div>

              <div className="split-grid" style={{ marginBottom: 24 }}>
                <div>
                  <h3 style={{ fontSize: "1rem", marginBottom: 10 }}>Grade-Wise Probability Distribution</h3>
                  <ProbabilityChart classProbabilities={latestResult.prediction?.class_probabilities} />
                </div>
                <div>
                  <h3 style={{ fontSize: "1rem", marginBottom: 10 }}>Quadrant Attention (ST, SN, IT, IN)</h3>
                  <QuadrantChart energies={latestResult.quadrants?.energies} />
                </div>
              </div>

              <div className="split-grid">
                <figure className="figure-frame">
                  <img src={latestResult.gradcam?.overlay_url} alt="Grad-CAM Overlay" />
                  <figcaption>
                    <strong>Grad-CAM Localization:</strong> layer4[-1] activation overlay on 224x224 fundus.
                  </figcaption>
                </figure>
                <figure className="figure-frame">
                  <img src={latestResult.gradcam?.quadrant_url} alt="Quadrant Analysis Overlay" />
                  <figcaption>
                    <strong>Quadrant Mapping ({latestResult.quadrants?.orientation?.eye_laterality}):</strong>{" "}
                    Dominant {latestResult.quadrants?.summary?.dominant_quadrant_name} (
                    {latestResult.quadrants?.summary?.dominant_percentage}%).
                  </figcaption>
                </figure>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
