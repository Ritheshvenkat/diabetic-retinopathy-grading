import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  FileImage,
  Loader2,
  Play,
  UploadCloud,
} from "lucide-react";
import { predictImage, predictSample } from "../services/api";

export default function UploadPredict({ samples, onPredictionComplete }) {
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [inputMode, setInputMode] = useState("upload"); // "upload" | "webcam"
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageSource, setImageSource] = useState(null); // "upload" | "webcam"
  const [previewUrl, setPreviewUrl] = useState(null);
  const [modelVariant, setModelVariant] = useState("weighted");
  const [compareBoth, setCompareBoth] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const updateSelectedImage = (file, source) => {
    setSelectedFile(file);
    setImageSource(source);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileSelect = (file) => {
    setError("");
    if (!file) return;
    const validTypes = ["image/jpeg", "image/png", "image/bmp", "image/tiff"];
    const validExt = /\.(jpg|jpeg|png|bmp|tif|tiff)$/i.test(file.name);
    if (!validTypes.includes(file.type) && !validExt) {
      setError("Unsupported file format. Please upload a JPG, PNG, BMP, or TIFF fundus image.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("File exceeds 20 MB maximum size.");
      return;
    }
    updateSelectedImage(file, "upload");
  };

  const startCamera = async () => {
    setCameraError("");
    setError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Webcam API is not supported in this browser or requires a secure (localhost/HTTPS) context."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setCameraError(
        err?.message
          ? `Unable to access webcam: ${err.message}`
          : "Unable to access webcam. Please check browser camera permissions."
      );
      stopCamera();
    }
  };

  const captureFrame = () => {
    setError("");
    setCameraError("");
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraActive || video.videoWidth === 0) {
      setCameraError("Camera stream is not ready yet. Please start the webcam and wait a moment.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("Failed to capture image frame from webcam.");
          return;
        }
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const capturedFile = new File([blob], `webcam_capture_${timestamp}.png`, {
          type: "image/png",
        });
        updateSelectedImage(capturedFile, "webcam");
      },
      "image/png"
    );
  };

  const handleModeSwitch = (mode) => {
    setInputMode(mode);
    setError("");
    setCameraError("");
    if (mode !== "webcam") {
      stopCamera();
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a retinal fundus image or capture an image from the webcam first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await predictImage(selectedFile, modelVariant, compareBoth);
      onPredictionComplete(result);
    } catch (err) {
      setError(err.message || "Prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSampleRun = async (sampleId) => {
    setLoading(true);
    setError("");
    try {
      const result = await predictSample(sampleId, modelVariant, compareBoth);
      onPredictionComplete(result);
    } catch (err) {
      setError(err.message || "Sample prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Analyze Retinal Fundus Image</h2>
          <p>
            Upload a fundus photograph or capture a test frame, classify across 5 ICDR grades, generate Grad-CAM heatmaps, and analyze ST/SN/IT/IN quadrants.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid-2">
        <form className="card" onSubmit={handleUploadSubmit}>
          <div className="card-title">
            <span>1. Select or Capture Input Image</span>
            <span className="pill">JPG / PNG / TIFF</span>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <button
              type="button"
              className={`btn ${inputMode === "upload" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => handleModeSwitch("upload")}
            >
              <UploadCloud size={16} /> Image Upload
            </button>
            <button
              type="button"
              className={`btn ${inputMode === "webcam" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => handleModeSwitch("webcam")}
            >
              <Camera size={16} /> Webcam Capture
            </button>
          </div>

          {inputMode === "upload" ? (
            <div
              className={`upload-zone ${dragOver ? "drag-over" : ""}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFileSelect(e.dataTransfer.files?.[0]);
              }}
            >
              <UploadCloud size={40} color="#0284c7" style={{ marginBottom: 10 }} />
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                Click to browse or drag & drop a retinal fundus image
              </div>
              <div style={{ fontSize: "0.82rem", color: "#64748b" }}>
                Images are automatically audited for retinal ROI coverage and resized to 224x224
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.bmp,.tif,.tiff"
                style={{ display: "none" }}
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
            </div>
          ) : (
            <div
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 12,
                padding: 14,
                background: "#f8fafc",
              }}
            >
              <div className="alert alert-warning" style={{ marginBottom: 12 }}>
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: "0.82rem" }}>
                  <strong>Clinical Limitation Notice:</strong> A standard laptop or phone webcam{" "}
                  <strong>is not suitable for retinal fundus imaging</strong>. True retinal
                  photographs require specialized fundus camera optics and coaxial illumination to
                  image the posterior pole through the pupil. Use this option only to test camera
                  capture or photograph an existing printed/displayed fundus image.
                </div>
              </div>

              {cameraError && (
                <div className="alert alert-error" style={{ marginBottom: 12 }}>
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: "0.84rem" }}>{cameraError}</span>
                </div>
              )}

              <div
                style={{
                  background: "#0f172a",
                  borderRadius: 8,
                  overflow: "hidden",
                  minHeight: 210,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
              >
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: "100%", maxHeight: 260, objectFit: "contain" }}
                  />
                ) : (
                  <div style={{ color: "#94a3b8", textAlign: "center", padding: 20, fontSize: "0.86rem" }}>
                    <CameraOff size={32} style={{ marginBottom: 8, opacity: 0.7 }} />
                    <div>Webcam is off. Click "Start Webcam" to preview and capture a frame.</div>
                  </div>
                )}
              </div>

              <canvas ref={canvasRef} style={{ display: "none" }} />

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {!cameraActive ? (
                  <button type="button" className="btn btn-primary" onClick={startCamera}>
                    <Camera size={16} /> Start Webcam
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary" onClick={captureFrame}>
                      <Camera size={16} /> Capture Frame
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={stopCamera}>
                      <CameraOff size={16} /> Stop Webcam
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {previewUrl && (
            <div
              style={{
                marginTop: 16,
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: 10,
                background: "#f8fafc",
                borderRadius: 8,
                border: "1px solid #e2e8f0",
              }}
            >
              <img
                src={previewUrl}
                alt="Selected fundus preview"
                style={{
                  width: 96,
                  height: 96,
                  objectFit: "cover",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                }}
              />
              <div>
                <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                  <FileImage size={16} color="#0284c7" />
                  {selectedFile?.name}
                </div>
                <div style={{ fontSize: "0.82rem", color: "#64748b", marginTop: 4 }}>
                  Source: {imageSource === "webcam" ? "Webcam Capture" : "Uploaded File"} • Size:{" "}
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </div>
              </div>
            </div>
          )}

          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label style={{ fontWeight: 600, fontSize: "0.88rem", display: "block", marginBottom: 6 }}>
                Primary Inference Model
              </label>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className={`btn ${modelVariant === "weighted" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setModelVariant("weighted")}
                >
                  Class-Weighted ResNet-18 (Recommended)
                </button>
                <button
                  type="button"
                  className={`btn ${modelVariant === "baseline" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setModelVariant("baseline")}
                >
                  Baseline ResNet-18 (Standard CE)
                </button>
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.88rem", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={compareBoth}
                onChange={(e) => setCompareBoth(e.target.checked)}
              />
              Also run side-by-side comparison against the alternate loss model
            </label>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" /> Running Pipeline...
                </>
              ) : (
                <>
                  <Play size={18} /> Analyze Fundus Image
                </>
              )}
            </button>
          </div>
        </form>

        <div className="card">
          <div className="card-title">
            <span>2. Quick Test on Held-Out IDRiD Samples</span>
            <span className="pill">{samples.length} Samples</span>
          </div>
          <p style={{ fontSize: "0.86rem", color: "#475569", marginBottom: 14 }}>
            Run real-time PyTorch inference, Grad-CAM, and quadrant analysis directly on unseen
            IDRiD test set photographs across all 5 DR grades:
          </p>

          <div className="sample-grid">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                className="sample-btn"
                disabled={loading}
                onClick={() => handleSampleRun(s.id)}
              >
                <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "#0f172a" }}>
                  {s.id}
                </div>
                <div style={{ fontSize: "0.78rem", color: "#0284c7", marginTop: 2 }}>
                  True: Grade {s.true_grade} ({s.true_label})
                </div>
              </button>
            ))}
          </div>

          <div className="alert alert-warning" style={{ marginTop: 18, marginBottom: 0 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: "0.82rem" }}>
              All predictions are computed live using the trained PyTorch checkpoints
              (<code>resnet18_weighted_epoch5.pth</code> and <code>resnet18_baseline_epoch5.pth</code>)
              and saved to SQLite history.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
