import React from "react";
import { Building2, GraduationCap, Users } from "lucide-react";

const TEAM_MEMBERS = [
  { name: "Pathakamuri Rithesh Venkat", usn: "1TE24CS202" },
  { name: "E Karthik Reddy", usn: "1TE24CS112" },
  { name: "Pruthvi H K", usn: "1TD24CS212" },
  { name: "Manikanta VC", usn: "1TD24CS147" },
];

export default function ContactPage() {
  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">Academic Attribution</span>
          <h1>Project Team & Institution</h1>
          <p>
            Explainable Quadrant-Aware Diabetic Retinopathy Grading Using Retinal Fundus Images and
            Probabilistic ETDRS 4-2-1 Reasoning — B.E. Mini-Project (BCS506).
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="split-grid" style={{ marginBottom: 32 }}>
            <div className="panel">
              <div className="panel-title">
                <span>Faculty Guide</span>
                <GraduationCap size={20} color="#315C48" />
              </div>
              <h3 style={{ fontSize: "1.25rem", marginBottom: 4 }}>Dr. Chinamma M</h3>
              <p style={{ fontSize: "0.92rem", color: "var(--forest)", fontWeight: 600, marginBottom: 8 }}>
                Professor, Department of Computer Science and Engineering
              </p>
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                BMS Institute of Technology and Management, Bengaluru
              </p>
            </div>

            <div className="panel-sage">
              <div className="panel-title">
                <span>Institution & Department</span>
                <Building2 size={20} color="#315C48" />
              </div>
              <h3 style={{ fontSize: "1.15rem", marginBottom: 6 }}>
                BMS Institute of Technology and Management
              </h3>
              <p style={{ fontSize: "0.9rem", color: "var(--charcoal)", marginBottom: 6 }}>
                Department of Computer Science and Engineering
              </p>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                Doddaballapura Main Road, Avalahalli, Yelahanka, Bengaluru - 560119, Karnataka, India
                (Autonomous Institution under Visvesvaraya Technological University, Belagavi).
                Academic Year: 2026–2027.
              </p>
            </div>
          </div>

          <div className="panel">
            <div className="panel-title">
              <span>Student Project Team</span>
              <Users size={20} color="#315C48" />
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Student Name</th>
                    <th>University Seat Number (USN)</th>
                    <th>Program & Department</th>
                  </tr>
                </thead>
                <tbody>
                  {TEAM_MEMBERS.map((member, idx) => (
                    <tr key={member.usn}>
                      <td>{idx + 1}</td>
                      <td><strong>{member.name}</strong></td>
                      <td style={{ fontFamily: "monospace", fontSize: "0.88rem" }}>{member.usn}</td>
                      <td>B.E. Computer Science & Engineering</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
