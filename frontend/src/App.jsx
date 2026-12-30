import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import AdminAnalyticsPage from "./pages/AdminAnalyticsPage";
import AdminDepartmentsPage from "./pages/AdminDepartmentsPage";
import AdminQueuePage from "./pages/AdminQueuePage";
import AuthPage from "./pages/AuthPage";
import ComplaintDetailPage from "./pages/ComplaintDetailPage";
import LiveMapPage from "./pages/LiveMapPage";
import MyReportsPage from "./pages/MyReportsPage";
import ReportIssuePage from "./pages/ReportIssuePage";
import StaffTasksPage from "./pages/StaffTasksPage";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LiveMapPage />} />
        <Route path="/map" element={<LiveMapPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route
          path="/track/:code"
          element={<ComplaintDetailPage byTrackingCode />}
        />

        {/* Authenticated Citizen+ */}
        <Route
          path="/report"
          element={
            <ProtectedRoute roles={["citizen", "staff", "admin"]}>
              <ReportIssuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-reports"
          element={
            <ProtectedRoute roles={["citizen", "staff", "admin"]}>
              <MyReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/complaints/:id"
          element={
            <ProtectedRoute roles={["citizen", "staff", "admin"]}>
              <ComplaintDetailPage />
            </ProtectedRoute>
          }
        />

        {/* Field Staff */}
        <Route
          path="/staff/tasks"
          element={
            <ProtectedRoute roles={["staff", "admin"]}>
              <StaffTasksPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Console */}
        <Route
          path="/admin/complaints"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminQueuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/departments"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDepartmentsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
