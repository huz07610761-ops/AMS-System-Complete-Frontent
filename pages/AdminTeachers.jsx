import { useEffect, useState } from "react";
import api from "../api/axios.js";

export default function AdminTeachers() {
  const [pendingTeachers, setPendingTeachers] = useState([]);
  const [availableBatches, setAvailableBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState({});
  const [loading, setLoading] = useState(true);

  async function loadData() {
    try {
      setLoading(true);
      const [pendingRes, batchesRes] = await Promise.all([
        api.get("/teachers/pending"),
        api.get("/teachers/available-batches"),
      ]);
      setPendingTeachers(pendingRes.data);
      setAvailableBatches(batchesRes.data);
    } catch (err) {
      console.error("Error loading pending teachers:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleApproveAndAssign(teacherId) {
    const batch = selectedBatch[teacherId];
    if (!batch) {
      alert("Please select an available batch first!");
      return;
    }

    try {
      await api.put(`/teachers/${teacherId}/assign-batch`, {
        assignedBatches: [batch],
      });
      alert("Teacher approved, batch assigned, and notification email sent!");
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to assign batch.");
    }
  }

  return (
    <div style={{ background: "#fff", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", fontFamily: "sans-serif" }}>
      <h3 style={{ margin: "0 0 16px 0", fontSize: "18px", fontWeight: "800", color: "#0f172a" }}>
        ⏳ Pending Teacher Approvals & Batch Assignment
      </h3>

      {loading ? (
        <div style={{ color: "#64748b", fontSize: "13px" }}>Loading pending requests...</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {pendingTeachers.map((teacher) => (
            <div key={teacher._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px", background: "#f8fafc", borderRadius: "12px", border: "1px solid #e2e8f0", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h4 style={{ margin: "0 0 4px 0", fontSize: "15px", color: "#0f172a" }}>{teacher.name}</h4>
                <p style={{ margin: "0", fontSize: "13px", color: "#64748b" }}>{teacher.email}</p>
                <span style={{ fontSize: "11px", color: "#d97706", fontWeight: "700" }}>Status: Pending Approval</span>
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <select
                  value={selectedBatch[teacher._id] || ""}
                  onChange={(e) => setSelectedBatch({ ...selectedBatch, [teacher._id]: e.target.value })}
                  style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                >
                  <option value="">-- Select Unassigned Batch --</option>
                  {availableBatches.map((batch) => (
                    <option key={batch} value={batch}>{batch}</option>
                  ))}
                </select>

                <button
                  onClick={() => handleApproveAndAssign(teacher._id)}
                  style={{ background: "#16a34a", color: "#fff", border: "none", padding: "8px 16px", borderRadius: "8px", fontWeight: "700", cursor: "pointer", fontSize: "13px" }}
                >
                  Approve & Assign ✓
                </button>
              </div>
            </div>
          ))}

          {pendingTeachers.length === 0 && (
            <div style={{ textAlign: "center", padding: "30px", color: "#94a3b8" }}>No pending teacher requests.</div>
          )}
        </div>
      )}
    </div>
  );
}