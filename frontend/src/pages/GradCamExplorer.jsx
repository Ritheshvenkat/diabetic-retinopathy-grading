import React from "react";
import QuadrantChart from "../components/QuadrantChart";
import SeverityBadge from "../components/SeverityBadge";

export default function GradCamExplorer({ result, onNavigate }) {
  if (!result) {
    return (
      <div className="card">
        <div className="card-title">Grad-CAM & Quadrant Inspector</div>
        <p style={{ color: "#475569", marginBottom: 14 }}>
          Run a prediction first to inspect Grad-CAM heatmaps, CLAHE enhancement, and anatomical
          quadrant energy maps.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate("upload")}
        >
          Upload Fundus Image
        </button>
      </div>
    );
  }

  const { prediction, gradcam, quadrants } = result;
  const energies = quadrants.energies;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Grad-CAM & Anatomical Quadrant Visualization</h2>
          <p>
            Layer: <code>{gradcam.stats.target_layer}</code> •{" "}
            <SeverityBadge grade={prediction.predicted_grade} label={prediction.predicted_label} />
          </p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="image-frame">
          <img src={gradcam.preprocessed_url} alt="Preprocessed 224x224" />
          <div className="image-caption">1. Preprocessed (224x224)</div>
        </div>
        <div className="image-frame">
          <img src={gradcam.clahe_url} alt="CLAHE Enhanced" />
          <div className="image-caption">2. CLAHE Vessel Contrast</div>
        </div>
        <div className="image-frame">
          <img src={gradcam.overlay_url} alt="Grad-CAM JET Overlay" />
          <div className="image-caption">3. Grad-CAM Heatmap</div>
        </div>
        <div className="image-frame">
          <img src={gradcam.quadrant_url} alt="Anatomical Quadrants" />
          <div className="image-caption">4. Anatomical Quadrants</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Quadrant Energy Breakdown</span>
            <span className="pill">{quadrants.orientation.eye_laterality}</span>
          </div>
          <QuadrantChart energies={energies} />
          <table className="data-table" style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Anatomical Region</th>
                <th>Energy Share</th>
              </tr>
            </thead>
            <tbody>
              {["ST", "SN", "IT", "IN"].map((code) => (
                <tr key={code}>
                  <td><strong>{code}</strong></td>
                  <td>{energies[code].name}</td>
                  <td><strong>{energies[code].percentage.toFixed(2)}%</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Optic Disc Orientation & Spatial Entropy</span>
            <span className="pill">{quadrants.orientation.laterality_code}</span>
          </div>
          <table className="data-table">
            <tbody>
              <tr>
                <td>Optic Disc Anchor (224x224)</td>
                <td>
                  <strong>
                    x = {quadrants.orientation.optic_disc_coords.x}, y ={" "}
                    {quadrants.orientation.optic_disc_coords.y}
                  </strong>
                </td>
              </tr>
              <tr>
                <td>Nasal / Temporal Mapping</td>
                <td>
                  Nasal: <strong>{quadrants.orientation.nasal_side}</strong> • Temporal:{" "}
                  <strong>{quadrants.orientation.temporal_side}</strong>
                </td>
              </tr>
              <tr>
                <td>Dominant Quadrant</td>
                <td>
                  <strong>
                    {quadrants.summary.dominant_quadrant_name} (
                    {quadrants.summary.dominant_percentage.toFixed(1)}%)
                  </strong>
                </td>
              </tr>
              <tr>
                <td>Normalized Shannon Entropy</td>
                <td><strong>{quadrants.summary.shannon_entropy}</strong> (1.0 = uniform)</td>
              </tr>
              <tr>
                <td>Spatial Pattern</td>
                <td><span className="pill">{quadrants.summary.spatial_pattern}</span></td>
              </tr>
              <tr>
                <td>High-Activation Area (&gt;0.6)</td>
                <td><strong>{gradcam.stats.high_activation_area_pct}%</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
