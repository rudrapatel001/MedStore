import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import SignupPage from './pages/SignupPage';
import LoginPage from './pages/LoginPage';
import AppLayout from './layouts/AppLayout';
import PlaceholderPage from './pages/PlaceholderPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Zone */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Private Portal Zone */}
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <PlaceholderPage
                  title="Dashboard"
                  description="Store summary cards and upcoming expiry alerts will appear here."
                />
              }
            />
            <Route
              path="medicine"
              element={
                <PlaceholderPage
                  title="Medicine"
                  description="Add new stock (company, agency, batch, expiry, MRP, purchase price) and search inventory here."
                />
              }
            />
            <Route
              path="sells"
              element={
                <PlaceholderPage
                  title="Sells"
                  description="Record customer sales and automatically reduce available stock here."
                />
              }
            />
            <Route
              path="expenses"
              element={
                <PlaceholderPage
                  title="Expenses"
                  description="Track agency purchase payments and daily store expenses here."
                />
              }
            />
            <Route
              path="shelf"
              element={
                <PlaceholderPage
                  title="Shelf"
                  description="Organize rack and shelf locations so medicines are easy to find."
                />
              }
            />
            <Route
              path="profile"
              element={
                <PlaceholderPage
                  title="Profile"
                  description="Manage store info, custom expiry alert threshold, and account settings."
                />
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}