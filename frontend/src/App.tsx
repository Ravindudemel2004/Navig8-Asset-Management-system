import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider, RouteGuard, AdminRouteGuard } from "./shared/providers/AuthProvider";
import { MotionProvider } from "./shared/motion/MotionProvider";
import { PublicShell } from "./shared/layouts/PublicShell";
import { AdminShell } from "./shared/layouts/AdminShell";
import { Toaster } from "./shared/components/ui/Toast";
const LoginPage = lazy(() =>
  import("./features/auth/views/LoginPage").then((module) => ({ default: module.LoginPage })),
);
const HomePage = lazy(() =>
  import("./features/assets/views/HomePage").then((module) => ({ default: module.HomePage })),
);
const AssetSearchPage = lazy(() =>
  import("./features/assets/views/AssetSearchPage").then((module) => ({
    default: module.AssetSearchPage,
  })),
);
const DepartmentsPage = lazy(() =>
  import("./features/assets/views/DepartmentsPage").then(module => ({ default: module.DepartmentsPage })),
);
const AssetDetailPage = lazy(() =>
  import("./features/assets/views/AssetDetailPage").then((module) => ({
    default: module.AssetDetailPage,
  })),
);
const BookingFormPage = lazy(() =>
  import("./features/bookings/views/BookingFormPage").then((module) => ({
    default: module.BookingFormPage,
  })),
);
const MyBookingsPage = lazy(() =>
  import("./features/bookings/views/MyBookingsPage").then((module) => ({
    default: module.MyBookingsPage,
  })),
);
const BookingApprovalPage = lazy(() =>
  import("./features/admin/views/BookingApprovalPage").then((module) => ({
    default: module.BookingApprovalPage,
  })),
);
const AssetManagementPage = lazy(() =>
  import("./features/admin/views/AssetManagementPage").then((module) => ({
    default: module.AssetManagementPage,
  })),
);
const AssetTypesPage = lazy(() =>
  import("./features/admin/views/AssetTypesPage").then((module) => ({
    default: module.AssetTypesPage,
  })),
);
const SchemaImportPage = lazy(() =>
  import("./features/admin/views/SchemaImportPage").then((module) => ({
    default: module.SchemaImportPage,
  })),
);
const SchemaGenerationPage = lazy(() =>
  import("./features/admin/views/SchemaGenerationPage").then((module) => ({
    default: module.SchemaGenerationPage,
  })),
);
const LocationsPage = lazy(() =>
  import("./features/admin/views/LocationsPage").then((module) => ({
    default: module.LocationsPage,
  })),
);
const UsersPage = lazy(() =>
  import("./features/admin/views/UsersPage").then((module) => ({ default: module.UsersPage })),
);
const AdminDashboard = lazy(() =>
  import("./features/admin/views/AdminDashboard").then((module) => ({
    default: module.AdminDashboard,
  })),
);
const ReportsPage = lazy(() =>
  import("./features/reports/views/ReportsPage").then((module) => ({
    default: module.ReportsPage,
  })),
);
const GymPage = lazy(() =>
  import("./features/external/views/GymPage").then((module) => ({ default: module.GymPage })),
);
const AuditoriumPage = lazy(() =>
  import("./features/external/views/AuditoriumPage").then((module) => ({
    default: module.AuditoriumPage,
  })),
);
const LibraryPage = lazy(() =>
  import("./features/external/views/LibraryPage").then((module) => ({
    default: module.LibraryPage,
  })),
);

const FoundationPage = lazy(() => import("./features/design/views/FoundationPage"));

export default function App() {
  return (
    <MotionProvider>
      <BrowserRouter>
      <AuthProvider>
        <Suspense
          fallback={
            <div role="status" aria-busy="true">
              Loading?
            </div>
          }
        >
          <Routes>
            <Route path="/dev/components" element={<FoundationPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route element={<PublicShell />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/assets" element={<AssetSearchPage />} />
              <Route path="/departments" element={<DepartmentsPage />} />
              <Route path="/assets/:id" element={<AssetDetailPage />} />
              <Route element={<RouteGuard />}>
                <Route path="/bookings" element={<BookingFormPage />} />
                <Route path="/my-bookings" element={<MyBookingsPage />} />
              </Route>
            </Route>
            <Route
              path="/admin/*"
              element={
                <AdminRouteGuard>
                  <AdminShell />
                </AdminRouteGuard>
              }
            >
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="booking-approvals" element={<BookingApprovalPage />} />
              <Route path="asset-management" element={<AssetManagementPage />} />
              <Route path="asset-types" element={<AssetTypesPage />} />
              <Route path="schema-import" element={<SchemaImportPage />} />
              <Route path="schema-generation" element={<SchemaGenerationPage />} />
              <Route path="locations" element={<LocationsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="users" element={<UsersPage />} />
            </Route>
            <Route path="/reports" element={<Navigate to="/admin/reports" replace />} />
            <Route path="/external/gym" element={<GymPage />} />
            <Route path="/external/auditorium" element={<AuditoriumPage />} />
            <Route path="/external/library" element={<LibraryPage />} />
          </Routes>
        </Suspense>
      <Toaster />
      </AuthProvider>
      </BrowserRouter>
    </MotionProvider>
  );
}
