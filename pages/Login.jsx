import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const [role, setRole] = useState("admin"); // "admin", "teacher", or "student"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      let endpoint = "/auth/admin/login";
      if (role === "teacher") endpoint = "/teachers/login";
      if (role === "student") endpoint = "/auth/student/login";

      const { data } = await api.post(endpoint, { email, password });
      
      // Handle token and user object flexibly for admin, teacher, and student
      const token = data.token;
      const userObj = data.user || data.teacher || { ...data, role: "teacher" };
      if (!userObj.role) userObj.role = role;
      login(token, userObj);

      // Agar role teacher hai, toh localStorage mein teacherId save karein
      if (role === "teacher") {
        const teacherId = userObj.id || userObj._id;
        if (teacherId) {
          localStorage.setItem("teacherId", teacherId);
        }
      }

      if (role === "admin") navigate("/admin");
      else if (role === "teacher") navigate("/teacher");
      else navigate("/portal");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-box">
        <h1>Smart QR Student Portal</h1>
        <p>NWebSolution Center Management System</p>

        {/* 3 Tabs for Admin, Teacher, and Student */}
        <div className="tabs" style={{ display: "flex", gap: "6px", marginBottom: "20px" }}>
          <button 
            type="button" 
            className={role === "admin" ? "active" : ""} 
            onClick={() => setRole("admin")}
            style={{ flex: 1, padding: "8px", cursor: "pointer" }}
          >
            Admin
          </button>
          <button 
            type="button" 
            className={role === "teacher" ? "active" : ""} 
            onClick={() => setRole("teacher")}
            style={{ flex: 1, padding: "8px", cursor: "pointer" }}
          >
            Teacher
          </button>
          <button 
            type="button" 
            className={role === "student" ? "active" : ""} 
            onClick={() => setRole("student")}
            style={{ flex: 1, padding: "8px", cursor: "pointer" }}
          >
            Student
          </button>
        </div>

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

          <button type="submit" className="btn" style={{ width: "100%", marginBottom: "10px" }} disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        <a href="https://ams-system-student-admission-form-r.vercel.app/" target="_blank" rel="noreferrer" style={{ textAlign: "center", display: "block" }}>Create an Account</a>
      </div>
    </div>
  );
}