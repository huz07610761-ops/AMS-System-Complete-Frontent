import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";

export default function TeacherRegister() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [expertiseCourse, setExpertiseCourse] = useState("");
  const [preferredShift, setPreferredShift] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch available courses from backend for teacher expertise selection
  useEffect(() => {
    api
      .get("/public/courses")
      .then(({ data }) => setCourses(data))
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { data } = await api.post("/teachers/register", { 
        name, 
        email, 
        password, 
        expertiseCourse, 
        preferredShift 
      });

      setMessage(data.message || "Registration successful!");
      setTimeout(() => navigate("/"), 3000);
    } catch (err) {
      setMessage(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: "420px", margin: "60px auto", padding: "30px", background: "#fff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.05)", border: "1px solid #e2e8f0", fontFamily: "sans-serif" }}>
      <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", color: "#0f172a", fontWeight: "800" }}>Teacher Registration</h2>
      <p style={{ margin: "0 0 20px 0", fontSize: "13px", color: "#64748b" }}>Sign up and select your expertise course & shift.</p>

      {message && (
        <div style={{ padding: "10px 14px", borderRadius: "8px", fontSize: "13px", marginBottom: "16px", background: message.includes("successful") ? "#dcfce7" : "#fef2f2", color: message.includes("successful") ? "#166534" : "#dc2626", fontWeight: "600" }}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: "700", color: "#334155", marginBottom: "4px" }}>Full Name</label>
          <input type="text" required placeholder="Sir Ali" value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: "700", color: "#334155", marginBottom: "4px" }}>Email</label>
          <input type="email" required placeholder="teacher@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: "700", color: "#334155", marginBottom: "4px" }}>Password</label>
          <input type="password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: "700", color: "#334155", marginBottom: "4px" }}>Expertise Course</label>
          <select value={expertiseCourse} onChange={(e) => setExpertiseCourse(e.target.value)} required style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", boxSizing: "border-box", background: "#fff" }}>
            <option value="">-- Select Course --</option>
            {courses.map((c) => (
              <option key={c._id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: "700", color: "#334155", marginBottom: "4px" }}>Preferred Shift / Timing</label>
          <select value={preferredShift} onChange={(e) => setPreferredShift(e.target.value)} required style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", boxSizing: "border-box", background: "#fff" }}>
            <option value="">-- Select Shift --</option>
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
          </select>
        </div>

        <button type="submit" disabled={loading} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "12px", borderRadius: "8px", fontWeight: "700", cursor: "pointer", marginTop: "10px" }}>
          {loading ? "Submitting..." : "Register & Auto-Assign"}
        </button>
      </form>
    </div>
  );
}