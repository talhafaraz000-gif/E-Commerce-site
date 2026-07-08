import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        height: "100vh", fontSize: "18px", color: "#1e3a5f"
      }}>
        ⏳ Loading...
      </div>
    );
  }

  return token ? children : <Navigate to="/login" replace />;
}
