import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ColorModeProvider } from './contexts/ColorModeContext';
import { AuthProvider } from './contexts/AuthContext';
import { AcademicYearProvider, YearRemount } from './contexts/AcademicYearContext';
import PrivateRoute from './components/PrivateRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import TeachersPage from './pages/TeachersPage';
import BatchesPage from './pages/BatchesPage';
import AttendancePage from './pages/AttendancePage';
import FeesPage from './pages/FeesPage';
import ExpensesPage from './pages/ExpensesPage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';
import SchoolsPage from './pages/SchoolsPage';
import OffersPage from './pages/OffersPage';
import EnquiriesPage from './pages/EnquiriesPage';
import PendingFeesPage from './pages/PendingFeesPage';
import AbsenteesPage from './pages/AbsenteesPage';
import ParentUpdatesPage from './pages/ParentUpdatesPage';
import { UserRole } from './types';

function App() {
  return (
    <ColorModeProvider>
      <Router>
        <AuthProvider>
          <AcademicYearProvider>
          <YearRemount>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />

            {/* Private Routes */}
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <DashboardPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/students"
              element={
                <PrivateRoute>
                  <StudentsPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/teachers"
              element={
                <PrivateRoute requiredRoles={[UserRole.ADMIN]}>
                  <TeachersPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/batches"
              element={
                <PrivateRoute>
                  <BatchesPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/attendance"
              element={
                <PrivateRoute>
                  <AttendancePage />
                </PrivateRoute>
              }
            />

            <Route
              path="/fees"
              element={
                <PrivateRoute>
                  <FeesPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/expenses"
              element={
                <PrivateRoute requiredRoles={[UserRole.ADMIN, UserRole.ACCOUNTANT]}>
                  <ExpensesPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/reports"
              element={
                <PrivateRoute>
                  <ReportsPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/users"
              element={
                <PrivateRoute requiredRoles={[UserRole.ADMIN]}>
                  <UsersPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/schools"
              element={
                <PrivateRoute requiredRoles={[UserRole.ADMIN]}>
                  <SchoolsPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/offers"
              element={
                <PrivateRoute requiredRoles={[UserRole.ADMIN]}>
                  <OffersPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/parent-updates"
              element={
                <PrivateRoute>
                  <ParentUpdatesPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/absentees"
              element={
                <PrivateRoute>
                  <AbsenteesPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/pending-fees"
              element={
                <PrivateRoute>
                  <PendingFeesPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/enquiries"
              element={
                <PrivateRoute>
                  <EnquiriesPage />
                </PrivateRoute>
              }
            />

            {/* Default Route */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* 404 */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          </YearRemount>
          </AcademicYearProvider>
        </AuthProvider>
      </Router>
    </ColorModeProvider>
  );
}

export default App;
