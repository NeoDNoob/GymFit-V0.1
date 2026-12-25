"use client"

import { Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "sonner"
import { AuthProvider, useAuth } from "./contexts/AuthContext"

// Layouts
import DashboardLayout from "./layouts/DashboardLayout"

// Pages
import Login from "./pages/Login"
import Register from "./pages/Register"
import Chat from "./pages/shared/Chat"
import Profile from "./pages/shared/Profile"
import Settings from "./pages/shared/Settings"
import ClientDashboard from "./pages/client/Dashboard"
import ClientSchedule from "./pages/client/Schedule"
import TrainerDashboard from "./pages/trainer/Dashboard"
import TrainerSchedule from "./pages/trainer/Schedule"
import AdminDashboard from "./pages/admin/Dashboard"
import AdminUsers from "./pages/admin/Users"
import AdminInventory from "./pages/admin/Inventory"
import AdminPayments from "./pages/admin/Payments"
import SignUpRequests from "./pages/admin/SignUpRequests"
import AdminReports from "./pages/admin/Reports"
import OwnerDashboard from "./pages/owner/Dashboard"
import OwnerMembers from "./pages/owner/Members"
import OwnerStaff from "./pages/owner/Staff"
import OwnerInventory from "./pages/owner/Inventory"
import OwnerPayments from "./pages/owner/Payments"
import OwnerReports from "./pages/owner/Reports"

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth()

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Map roles to their corresponding routes
  const roleToRouteMap = {
    'trainer': '/trainer/dashboard',
    'trainor': '/trainer/dashboard',
    'trainee': '/client/dashboard',
    'client': '/client/dashboard',
    'admin': '/admin/dashboard',
    'owner': '/owner/dashboard'
  }

  // If user's role is not in allowedRoles, redirect to their dashboard
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const normalizedRole = user.role.toLowerCase()
    const route = roleToRouteMap[normalizedRole]
    if (route) {
      return <Navigate to={route} replace />
    }
  }

  return children
}

// Root Redirect Component
const RootRedirect = () => {
  const { user } = useAuth()
  return (
    <ProtectedRoute>
      <Navigate to={`/${user?.role === 'trainee' ? 'client' : user?.role === 'trainor' ? 'trainer' : user?.role}/dashboard`} replace />
    </ProtectedRoute>
  )
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Root route - redirect to appropriate dashboard */}
        <Route path="/" element={<RootRedirect />} />

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Client Routes */}
        <Route
          path="/client"
          element={
            <ProtectedRoute allowedRoles={["client", "trainee"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<ClientDashboard />} />
          <Route path="schedule" element={<ClientSchedule />} />
          <Route path="chat" element={<Chat />} />
        </Route>

        {/* Trainer Routes */}
        <Route
          path="/trainer"
          element={
            <ProtectedRoute allowedRoles={["trainer", "trainor"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<TrainerDashboard />} />
          <Route path="schedule" element={<TrainerSchedule />} />
          <Route path="chat" element={<Chat />} />
        </Route>

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/:id" element={<AdminUsers />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="signup-requests" element={<SignUpRequests />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="chat" element={<Chat />} />
        </Route>

        {/* Owner Routes */}
        <Route
          path="/owner"
          element={
            <ProtectedRoute allowedRoles={["owner"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<OwnerDashboard />} />
          <Route path="members" element={<OwnerMembers />} />
          <Route path="staff" element={<OwnerStaff />} />
          <Route path="inventory" element={<OwnerInventory />} />
          <Route path="payments" element={<OwnerPayments />} />
          <Route path="chat" element={<Chat />} />
          <Route path="reports" element={<OwnerReports />} />
        </Route>

        {/* Shared routes for every signed-in role */}
        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
      <Toaster position="top-right" richColors />
    </AuthProvider>
  )
}

export default App