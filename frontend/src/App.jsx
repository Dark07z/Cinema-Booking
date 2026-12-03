import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import { authApi } from './api/auth';

import ErrorBoundary from './components/common/ErrorBoundary';
import PageLoader from './components/common/PageLoader';
import ProtectedRoute from './components/common/ProtectedRoute';

import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AdminLayout from './components/layout/AdminLayout';

const HomePage = lazy(() => import('./pages/HomePage'));
const MoviesPage = lazy(() => import('./pages/MoviesPage'));
const MovieDetailPage = lazy(() => import('./pages/MovieDetailPage'));
const ShowtimesPage = lazy(() => import('./pages/ShowtimesPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const PaymentResultPage = lazy(() => import('./pages/PaymentResultPage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ActivateStaffPage = lazy(() => import('./pages/ActivateStaffPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const CheckInPage = lazy(() => import('./pages/staff/CheckInPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminMoviesPage = lazy(() => import('./pages/admin/AdminMoviesPage'));
const AdminShowtimesPage = lazy(() => import('./pages/admin/AdminShowtimesPage'));
const AdminCinemasPage = lazy(() => import('./pages/admin/AdminCinemasPage'));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage'));
const AdminTransactionsPage = lazy(() => import('./pages/admin/AdminTransactionsPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));

export default function App() {
  const location = useLocation();
  const { user,token, updateUser, logout } = useAuthStore();

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isStaffActivationRoute = location.pathname === '/activate-staff';

  useEffect(() => {
    if (token) {
      authApi
        .getMe()
        .then((userData) => {
          if (userData) updateUser(userData);
        })
        .catch(() => {
          logout();
        });
    }
  }, [token, updateUser, logout]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#0b0f19] text-slate-100">
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#131926',
              color: '#fff',
              border: '1px solid #1e293b',
              borderRadius: '12px',
              fontSize: '13px',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#f43f5e',
                secondary: '#fff',
              },
            },
          }}
        />

        {!isAdminRoute && !isStaffActivationRoute && <Navbar />}

        <div className="flex-1">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route
                path="/"
                element={
                  user?.role === 'admin' ? (
                    <Navigate to="/admin/dashboard" replace />
                  ) : user?.role === 'staff' ? (
                    <Navigate to="/staff/check-in" replace />
                  ) : (
                    <HomePage />
                  )
                }
              />
              <Route path="/movies" element={<MoviesPage />} />
              <Route path="/movies/:id" element={<MovieDetailPage />} />
              <Route path="/showtimes" element={<ShowtimesPage />} />
              <Route path="/booking/:showtimeId" element={<BookingPage />} />
              <Route path="/payment/result" element={<PaymentResultPage />} />
              <Route path="/pricing" element={<PricingPage />} />

              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/activate-staff" element={<ActivateStaffPage />} />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/staff/check-in"
                element={
                  <ProtectedRoute allowedRoles={['staff']}>
                    <CheckInPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="movies" element={<AdminMoviesPage />} />
                <Route path="showtimes" element={<AdminShowtimesPage />} />
                <Route path="cinemas" element={<AdminCinemasPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="transactions" element={<AdminTransactionsPage />} />
                <Route path="users" element={<AdminUsersPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </div>

        {!isAdminRoute && <Footer />}
      </div>
    </ErrorBoundary>
  );
}
