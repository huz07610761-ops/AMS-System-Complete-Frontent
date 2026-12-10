
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios.js";

const API = "/teachers";

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const initialStats = {
  totalBatches: 0,
  totalStudents: 0,
  attendance: {
    present: 0,
    absent: 0,
    late: 0,
    leave: 0,
  },
  attendanceMarked: 0,
  attendancePending: 0,
};

const statusOptions = ["present", "absent", "late", "leave"];

function getError(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getId(value) {
  return String(value?._id || value?.id || value || "");
}

function getName(student) {
  return student?.name || "Unknown Student";
}

function getStudentId(student) {
  return getId(student?.student || student);
}

function formatDate(date) {
  if (!date) return "—";

  const parts = String(date).split("-");
  if (parts.length !== 3) return date;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function titleCase(value = "") {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function StatCard({ title, value, icon, description }) {
  return (
    <div className="tp-stat-card">
      <div className="tp-stat-top">
        <span className="tp-stat-icon">{icon}</span>
        <span className="tp-stat-label">{title}</span>
      </div>

      <div className="tp-stat-value">{value ?? 0}</div>

      <div className="tp-muted tp-stat-description">
        {description}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  if (!status) {
    return <span className="tp-badge pending">Not marked</span>;
  }

  return (
    <span className={`tp-badge ${status}`}>
      {titleCase(status)}
    </span>
  );
}

export default function TeacherPortal() {
  const [page, setPage] = useState("dashboard");
  const [teacher, setTeacher] = useState(null);

  const [dashboard, setDashboard] = useState(initialStats);
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [history, setHistory] = useState([]);
  const [report, setReport] = useState(null);

  const [selectedBatch, setSelectedBatch] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(today());
  const [historyDate, setHistoryDate] = useState("");
  const [historyMonth, setHistoryMonth] = useState("");
  const [historyBatch, setHistoryBatch] = useState("");
  const [search, setSearch] = useState("");
  const [reportStudent, setReportStudent] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [attendanceMap, setAttendanceMap] = useState({});
  const [attendanceLoaded, setAttendanceLoaded] = useState(false);

  const selectedBatchData = useMemo(
    () => batches.find((batch) => getId(batch) === selectedBatch),
    [batches, selectedBatch]
  );

  const selectedBatchName =
    selectedBatchData?.name ||
    selectedBatchData?.batchName ||
    selectedBatchData?.title ||
    "Selected Batch";

  const showMessage = (message) => {
    setNotice(message);
    setError("");
  };

  const showError = (message) => {
    setError(message);
    setNotice("");
  };
  const loadDashboard = useCallback(async () => {
    const response = await api.get(`${API}/dashboard`);
    
    const data = response.data || {};

    setTeacher(data.teacher || null);
    setDashboard({
      ...initialStats,
      ...data,
      attendance: {
        ...initialStats.attendance,
        ...(data.attendance || {}),
      },
    });
  }, []);
  
  
  const loadBatches = useCallback(async () => {
    const response = await api.get(`${API}/batches`);
    const list = response.data?.batches || [];

    setBatches(list);

    setSelectedBatch((current) => {
      if (current && list.some((batch) => getId(batch) === current)) {
        return current;
      }

      return list.length ? getId(list[0]) : "";
    });

    return list;
  }, []);

  const loadAttendance = useCallback(async () => {
    if (!selectedBatch || !attendanceDate) {
      setStudents([]);
      setAttendanceMap({});
      setAttendanceLoaded(false);
      return;
    }

    setLoading(true);
    setError("");
    setAttendanceLoaded(false);

    try {
      const response = await api.get(`${API}/attendance`, {
        params: {
          batchId: selectedBatch,
          date: attendanceDate,
        },
      });

      const list = response.data?.students || [];

      setStudents(list);

      const nextMap = {};

      list.forEach((item) => {
        const studentId = getStudentId(item);
        const savedStatus = item.attendance?.status;

        nextMap[studentId] = statusOptions.includes(savedStatus)
          ? savedStatus
          : "";
      });

      setAttendanceMap(nextMap);
      setAttendanceLoaded(true);
    } catch (err) {
      showError(getError(err));
      setStudents([]);
      setAttendanceMap({});
    } finally {
      setLoading(false);
    }
  }, [selectedBatch, attendanceDate]);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = {};

      if (historyBatch) params.batchId = historyBatch;
      if (historyDate) params.date = historyDate;
      if (historyMonth) params.month = historyMonth;

      console.log(historyBatch)
      const response = await api.get(`${API}/history`, { params });
      setHistory(response.data?.records || []);
    } catch (err) {
      showError(getError(err));
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [historyBatch, historyDate, historyMonth]);

  const loadReport = useCallback(async () => {
    if (!reportStudent) {
      setReport(null);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = {};

      if (historyMonth) params.month = historyMonth;

      const response = await api.get(
        `${API}/reports/${reportStudent}`,
        { params }
      );

      setReport(response.data || null);
    } catch (err) {
      showError(getError(err));
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [reportStudent, historyMonth]);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setLoading(true);
      setError("");

      try {
        const [, batchResponse] = await Promise.all([
          api.get(`teachers/dashboard`),
          api.get(`teachers/batches`),
        ]);

        if (cancelled) return;

        const dashboardResponse = await api.get(`teachers/dashboard`);

        if (cancelled) return;

        const data = dashboardResponse.data || {};

        setTeacher(data.teacher || null);
        setDashboard({
          ...initialStats,
          ...data,
          attendance: {
            ...initialStats.attendance,
            ...(data.attendance || {}),
          },
        });

        const list = batchResponse.data?.batches || [];
        setBatches(list);

        setSelectedBatch((current) => {
          if (current && list.some((batch) => getId(batch) === current)) {
            return current;
          }

          return list.length ? getId(list[0]) : "";
        });
      } catch (err) {
        if (!cancelled) {
          showError(getError(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (page === "attendance") {
      loadAttendance();
    }
  }, [page, loadAttendance]);

  useEffect(() => {
    if (page === "history") {
      loadHistory();
    }
  }, [page, loadHistory]);

  useEffect(() => {
    if (page === "reports" && reportStudent) {
      loadReport();
    }
  }, [page, reportStudent, loadReport]);

  const filteredStudents = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return students;

    return students.filter((student) => {
      const name = getName(student).toLowerCase();
      const roll = String(student.rollNumber || "").toLowerCase();

      return name.includes(value) || roll.includes(value);
    });
  }, [students, search]);

  const counts = useMemo(() => {
    const result = {
      present: 0,
      absent: 0,
      late: 0,
      leave: 0,
      unmarked: 0,
    };

    Object.values(attendanceMap).forEach((status) => {
      if (statusOptions.includes(status)) {
        result[status]++;
      } else {
        result.unmarked++;
      }
    });

    return result;
  }, [attendanceMap]);

  const changeStatus = (studentId, status) => {
    setAttendanceMap((previous) => ({
      ...previous,
      [studentId]: status,
    }));
  };

  const markAllPresent = () => {
    const next = {};

    students.forEach((student) => {
      next[getStudentId(student)] = "present";
    });

    setAttendanceMap(next);
  };

  const saveAttendance = async () => {
    if (!selectedBatch) {
      showError("Please select a batch.");
      return;
    }

    if (!attendanceLoaded) {
      showError("Attendance has not loaded. Please reload it first.");
      return;
    }

    if (!students.length) {
      showError("There are no students in this batch.");
      return;
    }

    const missing = students.filter(
      (student) => !statusOptions.includes(attendanceMap[getStudentId(student)])
    );

    if (missing.length) {
      showError(
        `Please mark attendance for all students. ${missing.length} still unmarked.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Save attendance for ${selectedBatchName} on ${formatDate(attendanceDate)}?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const records = students.map((student) => ({
        studentId: getStudentId(student),
        status: attendanceMap[getStudentId(student)],
      }));

      const response = await api.post(`${API}/attendance`, {
        batchId: selectedBatch,
        date: attendanceDate,
        records,
      });

      showMessage(response.data?.message || "Attendance saved successfully.");

      await Promise.all([
        loadAttendance(),
        loadDashboard(),
      ]);
    } catch (err) {
      showError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const openPage = (nextPage) => {
    setPage(nextPage);
    setError("");
    setNotice("");
    setSearch("");
    setMobileMenu(false);
  };

  const logout = () => {
    const confirmed = window.confirm("Are you sure you want to logout?");
    if (!confirmed) return;

    // Apne authentication system ke mutabiq token cleanup yahan karein.
    // Example: localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const exportHistoryCSV = () => {
    if (!history.length) {
      showError("There is no attendance history to export.");
      return;
    }

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = [
      ["Date", "Student", "Roll Number", "Status", "Time"],
      ...history.map((record) => [
        record.date,
        record.student?.name || "",
        record.student?.rollNumber || "",
        record.status || "",
        record.time || "",
      ]),
    ];

    const csv = rows.map((row) => row.map(escapeCSV).join(",")).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "attendance-history.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const navigation = [
    { id: "dashboard", label: "Dashboard", icon: "▦" },
    { id: "batches", label: "My Batches", icon: "▤" },
    { id: "attendance", label: "Mark Attendance", icon: "✓" },
    { id: "history", label: "Attendance History", icon: "◷" },
    { id: "reports", label: "Reports", icon: "▥" },
    { id: "profile", label: "My Profile", icon: "♙" },
  ];

  return (
    <div className="teacher-portal">
      <style>{`
        .teacher-portal {
          --tp-primary: #3949ab;
          --tp-primary-light: #eef0ff;
          --tp-bg: #f5f7fb;
          --tp-text: #20283b;
          --tp-muted: #758096;
          --tp-border: #e7eaf1;
          min-height: 100vh;
          display: flex;
          background: var(--tp-bg);
          color: var(--tp-text);
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
          font-size: 14px;
        }
        .teacher-portal * { box-sizing: border-box; }
        .tp-sidebar {
          width: 250px;
          flex-shrink: 0;
          min-height: 100vh;
          padding: 24px 15px;
          background: #fff;
          border-right: 1px solid var(--tp-border);
          display: flex;
          flex-direction: column;
        }
        .tp-brand {
          display: flex;
          gap: 11px;
          align-items: center;
          padding: 0 9px 28px;
        }
        .tp-brand-icon {
          width: 43px;
          height: 43px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          background: var(--tp-primary);
          color: white;
          font-weight: 800;
          font-size: 20px;
        }
        .tp-brand-title { font-size: 16px; font-weight: 800; }
        .tp-brand-sub { font-size: 11px; color: var(--tp-muted); margin-top: 3px; }
        .tp-nav-heading {
          padding: 12px 10px;
          color: #9aa3b4;
          font-size: 10px;
          letter-spacing: 1.3px;
          font-weight: 800;
        }
        .tp-nav {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .tp-nav button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 13px;
          border: 0;
          border-radius: 10px;
          background: transparent;
          color: #677188;
          font: inherit;
          text-align: left;
          cursor: pointer;
        }
        .tp-nav button:hover { background: #f5f6fb; }
        .tp-nav button.active {
          background: var(--tp-primary-light);
          color: var(--tp-primary);
          font-weight: 700;
        }
        .tp-nav-icon { width: 20px; text-align: center; font-size: 18px; }
        .tp-sidebar-bottom { margin-top: auto; padding-top: 28px; }
        .tp-teacher-mini {
          padding: 13px 8px;
          border-top: 1px solid var(--tp-border);
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }
        .tp-avatar {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #e9ecff;
          color: var(--tp-primary);
          font-weight: 800;
          flex-shrink: 0;
        }
        .tp-teacher-info { min-width: 0; flex: 1; }
        .tp-teacher-name {
          font-size: 13px;
          font-weight: 700;
          overflow-wrap: anywhere;
        }
        .tp-muted { color: var(--tp-muted); }
        .tp-small { font-size: 12px; }
        .tp-main { min-width: 0; flex: 1; }
        .tp-header {
          height: 76px;
          padding: 0 32px;
          background: #fff;
          border-bottom: 1px solid var(--tp-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }
        .tp-header h1 { font-size: 20px; margin: 0; font-weight: 800; }
        .tp-header-sub { color: var(--tp-muted); font-size: 12px; margin-top: 5px; }
        .tp-header-right { display: flex; align-items: center; gap: 12px; }
        .tp-date-chip {
          background: #f5f6fb;
          border: 1px solid var(--tp-border);
          padding: 10px 12px;
          border-radius: 9px;
          color: #59647b;
          font-size: 12px;
        }
        .tp-mobile-menu { display: none !important; }
        .tp-content { max-width: 1500px; padding: 28px 32px 40px; margin: auto; }
        .tp-welcome {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 25px;
        }
        .tp-welcome h2 { font-size: 24px; margin: 0 0 8px; }
        .tp-welcome p { margin: 0; color: var(--tp-muted); line-height: 1.6; }
        .tp-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border: 1px solid var(--tp-border);
          border-radius: 9px;
          padding: 10px 14px;
          background: #fff;
          color: #39435a;
          font: inherit;
          font-weight: 650;
          cursor: pointer;
          text-decoration: none;
        }
        .tp-btn:hover { filter: brightness(.98); }
        .tp-btn:disabled { opacity: .55; cursor: not-allowed; }
        .tp-btn-primary { background: var(--tp-primary); border-color: var(--tp-primary); color: white; }
        .tp-btn-light { background: var(--tp-primary-light); border-color: transparent; color: var(--tp-primary); }
        .tp-btn-danger { color: #c83c4d; }
        .tp-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
          margin-bottom: 24px;
        }
        .tp-stat-card, .tp-panel {
          background: white;
          border: 1px solid var(--tp-border);
          border-radius: 14px;
          box-shadow: 0 3px 12px rgba(24, 38, 74, .025);
        }
        .tp-stat-card { padding: 20px; min-width: 0; }
        .tp-stat-top { display: flex; align-items: center; gap: 10px; }
        .tp-stat-icon {
          width: 38px; height: 38px;
          display: grid; place-items: center;
          border-radius: 11px;
          background: var(--tp-primary-light);
          color: var(--tp-primary);
          font-size: 19px;
        }
        .tp-stat-label { font-size: 12px; color: var(--tp-muted); font-weight: 650; }
        .tp-stat-value { font-size: 29px; font-weight: 800; margin: 16px 0 7px; }
        .tp-stat-description { font-size: 11px; }
        .tp-grid-2 { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 20px; }
        .tp-panel { overflow: hidden; margin-bottom: 20px; }
        .tp-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 19px 21px;
          border-bottom: 1px solid var(--tp-border);
        }
        .tp-panel-head h3 { margin: 0; font-size: 15px; }
        .tp-panel-body { padding: 20px; }
        .tp-link-btn {
          border: 0; background: transparent; color: var(--tp-primary);
          cursor: pointer; font: inherit; font-weight: 700; font-size: 12px;
        }
        .tp-batch-list { display: flex; flex-direction: column; gap: 12px; }
        .tp-batch-row {
          display: flex; align-items: center; gap: 12px;
          padding: 14px; border: 1px solid var(--tp-border); border-radius: 11px;
        }
        .tp-batch-symbol {
          width: 42px; height: 42px; display: grid; place-items: center;
          border-radius: 11px; background: #f0f2ff; color: var(--tp-primary);
          font-size: 19px; flex-shrink: 0;
        }
        .tp-batch-detail { min-width: 0; flex: 1; }
        .tp-batch-detail strong { display: block; margin-bottom: 5px; }
        .tp-batch-detail p { margin: 0; font-size: 12px; color: var(--tp-muted); }
        .tp-badge {
          display: inline-block; border-radius: 20px; padding: 5px 9px;
          font-size: 11px; font-weight: 750; white-space: nowrap;
          background: #f1f2f6; color: #70798b;
        }
        .tp-badge.present { background: #e3f8ed; color: #16814e; }
        .tp-badge.absent { background: #ffeaec; color: #c93648; }
        .tp-badge.late { background: #fff2d8; color: #a66a00; }
        .tp-badge.leave { background: #e7f1ff; color: #285eb4; }
        .tp-badge.pending { background: #f1f2f6; color: #70798b; }
        .tp-toolbar {
          display: flex; flex-wrap: wrap; align-items: end;
          gap: 13px; margin-bottom: 18px;
        }
        .tp-field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
        .tp-field label { color: #657087; font-size: 12px; font-weight: 700; }
        .tp-input, .tp-select {
          width: 100%; min-width: 0; min-height: 41px;
          border: 1px solid #dfe3ec; border-radius: 8px;
          padding: 9px 11px; background: white; color: var(--tp-text);
          font: inherit; outline: none;
        }
        .tp-input:focus, .tp-select:focus { border-color: var(--tp-primary); box-shadow: 0 0 0 3px #3949ab15; }
        .tp-field-grow { flex: 1; min-width: 160px; }
        .tp-toolbar .tp-field { min-width: 150px; }
        .tp-toolbar .tp-field-grow { flex: 1; }
        .tp-table-wrap { width: 100%; overflow-x: auto; }
        .tp-table { width: 100%; border-collapse: collapse; text-align: left; }
        .tp-table th {
          background: #f8f9fc; padding: 13px 16px;
          font-size: 11px; color: #7b8599; font-weight: 800;
          white-space: nowrap; border-bottom: 1px solid var(--tp-border);
        }
        .tp-table td {
          padding: 14px 16px; border-bottom: 1px solid #eff1f6;
          font-size: 12px; vertical-align: middle;
        }
        .tp-table tbody tr:last-child td { border-bottom: 0; }
        .tp-student-cell { display: flex; align-items: center; gap: 10px; min-width: 170px; }
        .tp-student-avatar {
          width: 34px; height: 34px; border-radius: 50%;
          background: #edf0ff; color: var(--tp-primary);
          display: grid; place-items: center; font-weight: 800; flex-shrink: 0;
        }
        .tp-status-select { min-width: 115px; padding: 8px; }
        .tp-status-counters { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 17px; }
        .tp-counter {
          padding: 9px 12px; border-radius: 8px; background: white;
          border: 1px solid var(--tp-border); font-size: 12px; color: #657087;
        }
        .tp-counter strong { color: var(--tp-text); margin-left: 5px; }
        .tp-notice, .tp-error {
          padding: 13px 15px; border-radius: 9px; margin-bottom: 18px; line-height: 1.5;
        }
        .tp-notice { background: #e8f8ef; border: 1px solid #c8eed7; color: #176c42; }
        .tp-error { background: #fff0f1; border: 1px solid #f6d0d4; color: #a52c3c; }
        .tp-empty { padding: 42px 15px; text-align: center; color: var(--tp-muted); }
        .tp-empty strong { display: block; color: #4c566b; margin-bottom: 7px; }
        .tp-section-title { font-size: 21px; margin: 0 0 7px; }
        .tp-section-description { color: var(--tp-muted); margin: 0 0 23px; line-height: 1.6; }
        .tp-batch-cards {
          display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 17px;
        }
        .tp-batch-card {
          background: white; border: 1px solid var(--tp-border);
          border-radius: 14px; padding: 20px; min-width: 0;
        }
        .tp-batch-card h3 { font-size: 16px; margin: 14px 0 7px; }
        .tp-batch-card p { color: var(--tp-muted); font-size: 12px; line-height: 1.7; margin: 0 0 16px; }
        .tp-batch-card-bottom {
          border-top: 1px solid var(--tp-border); padding-top: 14px;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
        }
        .tp-report-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 13px; margin: 20px 0; }
        .tp-report-metric { border: 1px solid var(--tp-border); border-radius: 11px; padding: 17px; background: #fff; }
        .tp-report-metric strong { display: block; font-size: 24px; margin-bottom: 6px; }
        .tp-report-metric span { font-size: 12px; color: var(--tp-muted); }
        .tp-progress { height: 9px; background: #edf0f5; border-radius: 20px; overflow: hidden; margin: 12px 0; }
        .tp-progress-fill { height: 100%; background: #16814e; border-radius: inherit; }
        .tp-profile-card { max-width: 700px; }
        .tp-profile-row { display: grid; grid-template-columns: 150px minmax(0,1fr); gap: 15px; padding: 15px 0; border-bottom: 1px solid var(--tp-border); }
        .tp-profile-row:last-child { border-bottom: 0; }
        .tp-profile-label { color: var(--tp-muted); }
        .tp-loading { text-align: center; padding: 24px; color: var(--tp-muted); }
        .tp-footer-note { font-size: 11px; color: #8992a4; margin-top: 18px; line-height: 1.6; }
        @media (max-width: 1100px) {
          .tp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .tp-batch-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .tp-grid-2 { grid-template-columns: 1fr; }
          .tp-content { padding: 24px 20px; }
        }
        @media (max-width: 760px) {
          .tp-sidebar {
            position: fixed; inset: 0 auto 0 0; z-index: 50;
            transform: translateX(-100%); transition: transform .2s ease;
            box-shadow: none;
          }
          .tp-sidebar.open { transform: translateX(0); box-shadow: 15px 0 40px #11182720; }
          .tp-mobile-menu { display: inline-flex !important; }
          .tp-header { height: 68px; padding: 0 16px; }
          .tp-header h1 { font-size: 17px; }
          .tp-header-sub, .tp-date-chip { display: none; }
          .tp-content { padding: 21px 14px 30px; }
          .tp-welcome { align-items: flex-start; flex-direction: column; }
          .tp-welcome h2 { font-size: 21px; }
          .tp-stats { gap: 10px; }
          .tp-stat-card { padding: 14px; }
          .tp-stat-value { font-size: 25px; }
          .tp-stat-top { align-items: flex-start; flex-direction: column; gap: 8px; }
          .tp-batch-cards { grid-template-columns: 1fr; }
          .tp-panel-head, .tp-panel-body { padding: 15px; }
          .tp-report-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
          .tp-toolbar { align-items: stretch; }
          .tp-toolbar .tp-field, .tp-toolbar .tp-field-grow { min-width: 100%; }
          .tp-profile-row { grid-template-columns: 1fr; gap: 6px; }
        }
      `}</style>

      <aside className={`tp-sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="tp-brand">
          <div className="tp-brand-icon">A</div>
          <div>
            <div className="tp-brand-title">AMS Portal</div>
            <div className="tp-brand-sub">Teacher Workspace</div>
          </div>
        </div>

        <div className="tp-nav-heading">MAIN MENU</div>

        <nav className="tp-nav">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={page === item.id ? "active" : ""}
              onClick={() => openPage(item.id)}
            >
              <span className="tp-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="tp-sidebar-bottom">
          <button
            className="tp-btn tp-btn-danger"
            style={{ width: "100%", justifyContent: "flex-start" }}
            onClick={logout}
          >
            ↪ Logout
          </button>

          <div className="tp-teacher-mini">
            <div className="tp-avatar">
              {(teacher?.name || "T").charAt(0).toUpperCase()}
            </div>
            <div className="tp-teacher-info">
              <div className="tp-teacher-name">
                {teacher?.name || "Teacher"}
              </div>
              <div className="tp-muted tp-small">Teacher Account</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="tp-main">
        <header className="tp-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              className="tp-btn tp-mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobileMenu((value) => !value)}
            >
              ☰
            </button>

            <div>
              <h1>
                {navigation.find((item) => item.id === page)?.label ||
                  "Teacher Portal"}
              </h1>
              <div className="tp-header-sub">
                Manage your classes and student attendance
              </div>
            </div>
          </div>

          <div className="tp-header-right">
            <div className="tp-date-chip">▦ {formatDate(today())}</div>
            <div className="tp-avatar">
              {(teacher?.name || "T").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="tp-content">
          {error && (
            <div className="tp-error" role="alert">
              {error}
            </div>
          )}

          {notice && (
            <div className="tp-notice" role="status">
              {notice}
            </div>
          )}

          {/* DASHBOARD */}
          {page === "dashboard" && (
            <>
              <div className="tp-welcome">
                <div>
                  <h2>
                    Welcome back{teacher?.name ? `, ${teacher.name}` : ""}!
                  </h2>
                  <p>
                    Here is your attendance overview for {formatDate(today())}.
                  </p>
                </div>

                <button
                  className="tp-btn tp-btn-primary"
                  onClick={() => openPage("attendance")}
                >
                  + Mark Attendance
                </button>
              </div>

              <div className="tp-stats">
                <StatCard
                  title="Assigned Batches"
                  value={dashboard.totalBatches}
                  icon="▤"
                  description="Batches assigned to you"
                />
                <StatCard
                  title="Total Students"
                  value={dashboard.totalStudents}
                  icon="♙"
                  description="Students in your batches"
                />
                <StatCard
                  title="Present Today"
                  value={dashboard.attendance?.present}
                  icon="✓"
                  description="Marked present"
                />
                <StatCard
                  title="Absent Today"
                  value={dashboard.attendance?.absent}
                  icon="!"
                  description="Marked absent"
                />
              </div>

              <div className="tp-grid-2">
                <section className="tp-panel">
                  <div className="tp-panel-head">
                    <h3>My Assigned Batches</h3>
                    <button
                      className="tp-link-btn"
                      onClick={() => openPage("batches")}
                    >
                      View all →
                    </button>
                  </div>

                  <div className="tp-panel-body">
                    {batches.length ? (
                      <div className="tp-batch-list">
                        {batches.slice(0, 4).map((batch) => (
                          <div className="tp-batch-row" key={getId(batch)}>
                            <div className="tp-batch-symbol">▤</div>
                            <div className="tp-batch-detail">
                              <strong>
                                {batch.name ||
                                  batch.batchName ||
                                  batch.title ||
                                  "Unnamed Batch"}
                              </strong>
                              <p>
                                {batch.course?.name ||
                                  batch.courseName ||
                                  "Course"}{" "}
                                · {batch.totalStudents ?? 0} students
                              </p>
                            </div>
                            <button
                              className="tp-btn"
                              onClick={() => {
                                setSelectedBatch(getId(batch));
                                openPage("attendance");
                              }}
                            >
                              Open
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="tp-empty">
                        <strong>No assigned batches</strong>
                        Ask your administrator to assign a batch to your account.
                      </div>
                    )}
                  </div>
                </section>

                <section className="tp-panel">
                  <div className="tp-panel-head">
                    <h3>Today's Summary</h3>
                    <span className="tp-muted tp-small">
                      {formatDate(today())}
                    </span>
                  </div>

                  <div className="tp-panel-body">
                    {[
                      ["Present", dashboard.attendance?.present, "present"],
                      ["Absent", dashboard.attendance?.absent, "absent"],
                      ["Late", dashboard.attendance?.late, "late"],
                      ["Leave", dashboard.attendance?.leave, "leave"],
                    ].map(([label, value, status]) => (
                      <div
                        key={status}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 19,
                        }}
                      >
                        <StatusBadge status={status} />
                        <strong style={{ fontSize: 17 }}>{value ?? 0}</strong>
                      </div>
                    ))}

                    <div className="tp-muted tp-small">
                      Attendance records: {dashboard.attendanceMarked ?? 0}
                    </div>
                    <div className="tp-muted tp-small" style={{ marginTop: 6 }}>
                      Students without a record: {dashboard.attendancePending ?? 0}
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* MY BATCHES */}
          {page === "batches" && (
            <>
              <h2 className="tp-section-title">My Batches</h2>
              <p className="tp-section-description">
                View the batches assigned to your teacher account.
              </p>

              {batches.length ? (
                <div className="tp-batch-cards">
                  {batches.map((batch) => (
                    <div className="tp-batch-card" key={getId(batch)}>
                      <div className="tp-batch-symbol">▤</div>

                      <h3>
                        {batch.name ||
                          batch.batchName ||
                          batch.title ||
                          "Unnamed Batch"}
                      </h3>

                      <p>
                        Course:{" "}
                        {batch.course?.name ||
                          batch.courseName ||
                          (typeof batch.course === "string"
                            ? batch.course
                            : "Not specified")}
                        <br />
                        Students: {batch.totalStudents ?? 0}
                        <br />
                        Timing:{" "}
                        {batch.timing ||
                          batch.schedule ||
                          batch.timings ||
                          "Not specified"}
                      </p>

                      <div className="tp-batch-card-bottom">
                        <span className="tp-muted tp-small">
                          Assigned batch
                        </span>
                        <button
                          className="tp-btn tp-btn-primary"
                          onClick={() => {
                            setSelectedBatch(getId(batch));
                            openPage("attendance");
                          }}
                        >
                          View Attendance
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="tp-panel tp-empty">
                  <strong>No batches assigned</strong>
                  Your assigned batches will appear here.
                </div>
              )}
            </>
          )}

          {/* MARK ATTENDANCE */}
          {page === "attendance" && (
            <>
              <h2 className="tp-section-title">Mark Student Attendance</h2>
              <p className="tp-section-description">
                Select your assigned batch and date, then mark every student's
                attendance.
              </p>

              <section className="tp-panel">
                <div className="tp-panel-body">
                  <div className="tp-toolbar">
                    <div className="tp-field tp-field-grow">
                      <label htmlFor="attendance-batch">Select Batch</label>
                      <select
                        id="attendance-batch"
                        className="tp-select"
                        value={selectedBatch}
                        onChange={(event) => {
                          setSelectedBatch(event.target.value);
                          setAttendanceLoaded(false);
                        }}
                      >
                        <option value="">Choose a batch</option>
                        {batches.map((batch) => (
                          <option key={getId(batch)} value={getId(batch)}>
                            {batch.name ||
                              batch.batchName ||
                              batch.title ||
                              "Unnamed Batch"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tp-field">
                      <label htmlFor="attendance-date">Attendance Date</label>
                      <input
                        id="attendance-date"
                        className="tp-input"
                        type="date"
                        value={attendanceDate}
                        max={today()}
                        onChange={(event) => {
                          setAttendanceDate(event.target.value);
                          setAttendanceLoaded(false);
                        }}
                      />
                    </div>

                    <button
                      className="tp-btn"
                      disabled={!selectedBatch || loading}
                      onClick={loadAttendance}
                    >
                      ↻ Load
                    </button>
                  </div>

                  <div className="tp-status-counters">
                    <div className="tp-counter">
                      Present <strong>{counts.present}</strong>
                    </div>
                    <div className="tp-counter">
                      Absent <strong>{counts.absent}</strong>
                    </div>
                    <div className="tp-counter">
                      Late <strong>{counts.late}</strong>
                    </div>
                    <div className="tp-counter">
                      Leave <strong>{counts.leave}</strong>
                    </div>
                    <div className="tp-counter">
                      Unmarked <strong>{counts.unmarked}</strong>
                    </div>
                  </div>

                  <div className="tp-toolbar">
                    <div className="tp-field tp-field-grow">
                      <label htmlFor="student-search">Search Student</label>
                      <input
                        id="student-search"
                        className="tp-input"
                        placeholder="Search name or roll number..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                      />
                    </div>

                    <button
                      className="tp-btn tp-btn-light"
                      disabled={!students.length || loading}
                      onClick={markAllPresent}
                    >
                      ✓ Mark All Present
                    </button>
                  </div>
                </div>

                {loading ? (
                  <div className="tp-loading">Loading attendance...</div>
                ) : !selectedBatch ? (
                  <div className="tp-empty">
                    <strong>Select a batch</strong>
                    Choose one of your assigned batches to view its students.
                  </div>
                ) : !students.length ? (
                  <div className="tp-empty">
                    <strong>No students found</strong>
                    There are no active students in this batch, or the batch
                    has not been assigned any students.
                  </div>
                ) : (
                  <div className="tp-table-wrap">
                    <table className="tp-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Student</th>
                          <th>Roll Number</th>
                          <th>Previous Status</th>
                          <th>Mark Attendance</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredStudents.map((student, index) => {
                          const id = getStudentId(student);

                          return (
                            <tr key={id}>
                              <td>{index + 1}</td>
                              <td>
                                <div className="tp-student-cell">
                                  <div className="tp-student-avatar">
                                    {getName(student)
                                      .charAt(0)
                                      .toUpperCase()}
                                  </div>
                                  <strong>{getName(student)}</strong>
                                </div>
                              </td>
                              <td>{student.rollNumber || "—"}</td>
                              <td>
                                <StatusBadge
                                  status={student.attendance?.status}
                                />
                              </td>
                              <td>
                                <select
                                  className="tp-select tp-status-select"
                                  aria-label={`Attendance for ${getName(student)}`}
                                  value={attendanceMap[id] || ""}
                                  disabled={!attendanceLoaded}
                                  onChange={(event) =>
                                    changeStatus(id, event.target.value)
                                  }
                                >
                                  <option value="">Select status</option>
                                  {statusOptions.map((status) => (
                                    <option key={status} value={status}>
                                      {titleCase(status)}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div
                  className="tp-panel-body"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <span className="tp-muted tp-small">
                    {students.length} students · {formatDate(attendanceDate)}
                  </span>

                  <button
                    className="tp-btn tp-btn-primary"
                    disabled={
                      saving ||
                      loading ||
                      !attendanceLoaded ||
                      !students.length
                    }
                    onClick={saveAttendance}
                  >
                    {saving ? "Saving..." : "Save Attendance"}
                  </button>
                </div>
              </section>
            </>
          )}

          {/* ATTENDANCE HISTORY */}
          {page === "history" && (
            <>
              <h2 className="tp-section-title">Attendance History</h2>
              <p className="tp-section-description">
                Review saved attendance records for your assigned batches.
              </p>

              <section className="tp-panel">
                <div className="tp-panel-body">
                  <div className="tp-toolbar">
                    <div className="tp-field tp-field-grow">
                      <label htmlFor="history-batch">Batch</label>
                      <select
                        id="history-batch"
                        className="tp-select"
                        value={historyBatch}
                        onChange={(event) => setHistoryBatch(event.target.value)}
                      >
                        <option value="">All assigned batches</option>
                        {batches.map((batch) => (
                          <option key={getName(batch)} value={getName(batch)}>
                            {batch.name ||
                              batch.batchName ||
                              batch.title ||
                              "Unnamed Batch"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tp-field">
                      <label htmlFor="history-date">Specific Date</label>
                      <input
                        id="history-date"
                        className="tp-input"
                        type="date"
                        value={historyDate}
                        onChange={(event) => {
                          setHistoryDate(event.target.value);
                          if (event.target.value) setHistoryMonth("");
                        }}
                      />
                    </div>

                    <div className="tp-field">
                      <label htmlFor="history-month">Month</label>
                      <input
                        id="history-month"
                        className="tp-input"
                        type="month"
                        value={historyMonth}
                        onChange={(event) => {
                          setHistoryMonth(event.target.value);
                          if (event.target.value) setHistoryDate("");
                        }}
                      />
                    </div>

                    <button
                      className="tp-btn tp-btn-primary"
                      disabled={loading}
                      onClick={loadHistory}
                    >
                      Apply Filters
                    </button>

                    <button className="tp-btn" onClick={exportHistoryCSV}>
                      Export CSV
                    </button>
                  </div>
                </div>

                {loading ? (
                  <div className="tp-loading">Loading history...</div>
                ) : history.length ? (
                  <div className="tp-table-wrap">
                    <table className="tp-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Student</th>
                          <th>Roll Number</th>
                          <th>Status</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((record) => (
                          <tr key={getId(record)}>
                            <td>{formatDate(record.date)}</td>
                            <td>{record.student?.name || "Unknown"}</td>
                            <td>{record.student?.rollNumber || "—"}</td>
                            <td><StatusBadge status={record.status} /></td>
                            <td>{record.time || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="tp-empty">
                    <strong>No attendance records found</strong>
                    Try a different date or batch filter.
                  </div>
                )}
              </section>
            </>
          )}

          {/* REPORTS */}
          {page === "reports" && (
            <>
              <h2 className="tp-section-title">Attendance Reports</h2>
              <p className="tp-section-description">
                Review an individual student's attendance summary.
              </p>

              <section className="tp-panel">
                <div className="tp-panel-body">
                  <div className="tp-toolbar">
                    <div className="tp-field tp-field-grow">
                      <label htmlFor="report-batch">Assigned Batch</label>
                      <select
                        id="report-batch"
                        className="tp-select"
                        value={selectedBatch}
                        onChange={(event) => {
                          setSelectedBatch(event.target.value);
                          setReportStudent("");
                          setReport(null);
                        }}
                      >
                        <option value="">Choose a batch</option>
                        {batches.map((batch) => (
                          <option key={getId(batch)} value={getId(batch)}>
                            {batch.name ||
                              batch.batchName ||
                              batch.title ||
                              "Unnamed Batch"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tp-field tp-field-grow">
                      <label htmlFor="report-student">Student</label>
                      <select
                        id="report-student"
                        className="tp-select"
                        value={reportStudent}
                        onChange={(event) => setReportStudent(event.target.value)}
                        disabled={!selectedBatch}
                      >
                        <option value="">Choose a student</option>
                        {students.map((student) => (
                          <option
                            key={getStudentId(student)}
                            value={getStudentId(student)}
                          >
                            {getName(student)} — {student.rollNumber || "No roll"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tp-field">
                      <label htmlFor="report-month">Month (optional)</label>
                      <input
                        id="report-month"
                        className="tp-input"
                        type="month"
                        value={historyMonth}
                        onChange={(event) => setHistoryMonth(event.target.value)}
                      />
                    </div>

                    <button
                      className="tp-btn"
                      disabled={!selectedBatch || loading}
                      onClick={async () => {
                        try {
                          setLoading(true);
                          setError("");

                          const response = await api.get(
                            `${API}/batches/${selectedBatch}/students`
                          );

                          setStudents(response.data?.students || []);
                        } catch (err) {
                          showError(getError(err));
                        } finally {
                          setLoading(false);
                        }
                      }}
                    >
                      Load Students
                    </button>
                  </div>

                  {!reportStudent ? (
                    <div className="tp-empty">
                      <strong>Select a student</strong>
                      Load your selected batch's students, then choose one to
                      view their report.
                    </div>
                  ) : loading ? (
                    <div className="tp-loading">Generating report...</div>
                  ) : report ? (
                    <>
                      <div className="tp-profile-row">
                        <strong>Student</strong>
                        <span>{report.student?.name || "—"}</span>
                      </div>
                      <div className="tp-profile-row">
                        <strong>Roll Number</strong>
                        <span>{report.student?.rollNumber || "—"}</span>
                      </div>

                      <div className="tp-report-grid">
                        {[
                          ["Present", report.summary?.present, "present"],
                          ["Absent", report.summary?.absent, "absent"],
                          ["Late", report.summary?.late, "late"],
                          ["Leave", report.summary?.leave, "leave"],
                        ].map(([label, value, key]) => (
                          <div className="tp-report-metric" key={key}>
                            <strong>{value ?? 0}</strong>
                            <span>{label}</span>
                          </div>
                        ))}
                      </div>

                      <div className="tp-panel" style={{ padding: 18 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                          <strong>Attendance Percentage</strong>
                          <strong>{report.attendancePercentage ?? 0}%</strong>
                        </div>
                        <div className="tp-progress">
                          <div
                            className="tp-progress-fill"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, report.attendancePercentage || 0)
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="tp-muted tp-small">
                          Based on recorded present, late and absent days;
                          leave is excluded.
                        </span>
                      </div>

                      <h3>Student Attendance Records</h3>
                      <div className="tp-table-wrap">
                        <table className="tp-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Status</th>
                              <th>Time</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(report.records || []).map((record) => (
                              <tr key={getId(record)}>
                                <td>{formatDate(record.date)}</td>
                                <td><StatusBadge status={record.status} /></td>
                                <td>{record.time || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <div className="tp-empty">
                      <strong>No report loaded</strong>
                      Choose a student to generate their report.
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {/* PROFILE */}
          {page === "profile" && (
            <>
              <h2 className="tp-section-title">My Profile</h2>
              <p className="tp-section-description">
                View your teacher account information.
              </p>

              <section className="tp-panel tp-profile-card">
                <div className="tp-panel-body">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 15,
                      paddingBottom: 22,
                      borderBottom: "1px solid var(--tp-border)",
                    }}
                  >
                    <div className="tp-avatar" style={{ width: 58, height: 58, fontSize: 21 }}>
                      {(teacher?.name || "T").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 style={{ margin: "0 0 6px" }}>
                        {teacher?.name || "Teacher"}
                      </h3>
                      <span className="tp-muted tp-small">
                        Teacher Account
                      </span>
                    </div>
                  </div>

                  <div className="tp-profile-row">
                    <span className="tp-profile-label">Full Name</span>
                    <strong>{teacher?.name || "Not available"}</strong>
                  </div>

                  <div className="tp-profile-row">
                    <span className="tp-profile-label">Email Address</span>
                    <strong>{teacher?.email || "Not available"}</strong>
                  </div>

                  <div className="tp-profile-row">
                    <span className="tp-profile-label">Assigned Batches</span>
                    <strong>{batches.length}</strong>
                  </div>

                  <div className="tp-profile-row">
                    <span className="tp-profile-label">Total Students</span>
                    <strong>{dashboard.totalStudents ?? 0}</strong>
                  </div>

                  <p className="tp-footer-note">
                    Profile editing and password change require corresponding
                    authenticated backend endpoints. They are not enabled in
                    this frontend yet.
                  </p>
                </div>
              </section>
            </>
          )}

          <div className="tp-footer-note">
            Attendance Management System · Teacher Portal
          </div>
        </div>
      </main>
    </div>
  );
}
