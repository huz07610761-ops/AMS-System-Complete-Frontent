import { useEffect } from "react";

export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 999,
        background: type === "success" ? "#16a34a" : "#dc2626",
        color: "#fff",
        padding: "14px 22px",
        borderRadius: 10,
        boxShadow: "0 4px 14px rgba(0,0,0,0.2)",
        fontSize: 14,
        fontWeight: 500,
        maxWidth: 320,
      }}
    >
      {message}
    </div>
  );
}
