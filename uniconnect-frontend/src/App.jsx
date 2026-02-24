import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/authContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Results from './pages/Results';
import Universities from './pages/Universities';
import Applications from './pages/Applications';
import Profile from './pages/Profile';

// ✅ Admin Pages
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminApplications from './pages/Admin/AdminApplications';
import AdminStudents from './pages/Admin/AdminStudents';          
import AdminApplicationsDetails from './pages/Admin/AdminApplicationDetails';
import AdminUniversities from './pages/Admin/AdminUniversities';  
import AdminReports from './pages/Admin/AdminReports';    
import AdminStudentDetails from './pages/Admin/AdminStudentDetails';

function App() {
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Protected Student Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />

            <Route path="/results" element={
              <ProtectedRoute>
                <Results />
              </ProtectedRoute>
            } />

            <Route path="/universities" element={
              <ProtectedRoute>
                <Universities />
              </ProtectedRoute>
            } />

            <Route path="/applications" element={
              <ProtectedRoute>
                <Applications />
              </ProtectedRoute>
            } />

            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            {/* ✅ Admin Routes */}
            <Route path="/admin" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminDashboard />
              </ProtectedRoute>
            } />

            <Route path="/admin/applications" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminApplications />
              </ProtectedRoute>
            } />

            {/* ✅ ADD THESE */}
            <Route path="/admin/students" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminStudents />
              </ProtectedRoute>
            } />

            <Route path="/admin/universities" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminUniversities />
              </ProtectedRoute>
            } />

            {/* ✅ Optional if your sidebar has it */}
            <Route path="/admin/reports" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminReports />
              </ProtectedRoute>
            } />

              <Route path="/admin/applications/:id" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminApplicationsDetails />
              </ProtectedRoute>
            } />
<Route path="/admin/students/:id" element={
  <ProtectedRoute requireAdmin={true}>
    <AdminStudentDetails />
  </ProtectedRoute>
} />

            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Optional: catch-all */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </div>
  );
}

export default App;
