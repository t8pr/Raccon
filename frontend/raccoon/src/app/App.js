import React, { Suspense, lazy } from "react";
import {
  BrowserRouter,
  Routes, // paths container
  Route, //ربط الباث في الاليمنت
  Navigate, //nav user to another linke
  useLocation, // hooks give u the current link
} from "react-router-dom";

import LandingPage from "../features/landing/LandingPage";
import PageLoader from "../shared/ui/PageLoader/PageLoader";
import { AuthProvider, useAuth } from "../shared/auth/AuthContext";
import ProtectedRoute from "../shared/auth/ProtectedRoute";

import AdminRoute from "../shared/auth/AdminRoute";

// الصفحات تتحمّل وقت الحاجة (lazy)، واللودر يظهر بس لو التحميل طوّل (Suspense)
const RegisterPage = lazy(() => import("../features/auth/RegisterPage"));
const LoginPage = lazy(() => import("../features/auth/LoginPage"));
const ForgotPasswordPage = lazy(() => import("../features/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("../features/auth/ResetPasswordPage"));
const ScanPage = lazy(() => import("../features/journey/ScanPage"));
const HomePage = lazy(() => import("../features/home/HomePage"));
const StorePage = lazy(() => import("../features/store/StorePage"));
const PackagesPage = lazy(() => import("../features/packages/PackagesPage"));
const AdminExperiencesPage = lazy(() => import("../features/admin/AdminExperiencesPage"));
const CreateExperiencePage = lazy(() => import("../features/admin/CreateExperiencePage"));
const UserManagementPage = lazy(() => import("../features/admin/UserManagementPage"));
const AnalyticsPage = lazy(() => import("../features/admin/analytics/AnalyticsPage"));
const ProfilePage = lazy(() => import("../features/profile/ProfilePage"));
const CustomizationPage = lazy(() => import("../features/customization/CustomizationPage"));
const ScanPreviewFrame = lazy(() => import("../features/customization/preview/ScanPreviewFrame"));
const ClaimPage = lazy(() => import("../features/claim/ClaimPage"));

function AppContent() {
  const location = useLocation(); // work only insdie BrowserRouter and App create useLocation(}
  const { accessToken } = useAuth();
  // Pages without Sidebar and Topbar
    const authPaths = [
    "/",
    "/register",
    "/login",
    "/forgot-password",
    "/reset-password",
  ];

  const isAuthPage = authPaths.includes(location.pathname);

  return (
    <div>
      <main className={isAuthPage ? "" : "main-content"}>
        {/* key: كل صفحة لها حد تحميل جديد، فاللودر يبان حتى لما الانتقال من داخل الموقع */}
        <Suspense key={location.pathname} fallback={<PageLoader />}>
        <Routes>
          <Route
            path="/scan"
            element={
              <ProtectedRoute>
                <ScanPage />
              </ProtectedRoute>
            }
          />
          {/* Landing page */}
          <Route path="/" element={<LandingPage />} />
          {/* Element is the jsx file*/}
          {/* Authentication */}
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          {/* The email link opens /reset-password?token=... */}
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          {/*Home page*/}
          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <HomePage /> {/*This is the child in protectect props */}
              </ProtectedRoute>
            }
          />
          {/*Profile page*/}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          {/*Store page*/}
          <Route path="/store" element={<StorePage />} />
          <Route
            path="/packages"
            element={
              <ProtectedRoute>
                <PackagesPage />
              </ProtectedRoute>
            }
          />
          {/*customization --> التخصيص */}
          <Route
            path="/customization"
            element={
              <ProtectedRoute>
                <CustomizationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customization/:eventId"
            element={
              <ProtectedRoute>
                <CustomizationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customization/:eventId/preview/frame"
            element={
              <ProtectedRoute>
                <ScanPreviewFrame />
              </ProtectedRoute>
            }
          />
          <Route path="/claim/:masterAuthHash" element={<ClaimPage />} />
          {/* Admin › إدارة التجارب */}
          <Route
            path="/admin/experiences"
            element={
              <AdminRoute>
                <AdminExperiencesPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/experiences/new"
            element={
              <AdminRoute>
                <CreateExperiencePage />
              </AdminRoute>
            }
          />
          {/* Admin › إدارة المستخدمين */}
          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <UserManagementPage />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/analytics"
            element={
              <AdminRoute>
                <AnalyticsPage />
              </AdminRoute>
            }
          />
        </Routes>
        </Suspense>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
