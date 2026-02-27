import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import { Sidebar } from "@/components/Sidebar";
import LoginPage from "@/pages/LoginPage";
import AdminDashboard from "@/pages/AdminDashboard";
import TeacherDashboard from "@/pages/TeacherDashboard";
import StudentDashboard from "@/pages/StudentDashboard";
import ManageStudents from "@/pages/ManageStudents";
import ManageTeachers from "@/pages/ManageTeachers";
import ManageSubjects from "@/pages/ManageSubjects";
import AddMarks from "@/pages/AddMarks";
import Results from "@/pages/Results";
import "@/App.css";

function ProtectedRoute({ allowedRoles, children }) {
  const { user } = useAuth();
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function DashboardPage() {
  const { user } = useAuth();
  if (user?.role === "admin") return <AdminDashboard />;
  if (user?.role === "teacher") return <TeacherDashboard />;
  return <StudentDashboard />;
}

function AuthenticatedLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="loading-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto mt-14 md:mt-0">
        <Outlet />
      </main>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login/:role" element={<LoginPage />} />
            <Route element={<AuthenticatedLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/students" element={<ProtectedRoute allowedRoles={["admin"]}><ManageStudents /></ProtectedRoute>} />
              <Route path="/teachers" element={<ProtectedRoute allowedRoles={["admin"]}><ManageTeachers /></ProtectedRoute>} />
              <Route path="/subjects" element={<ProtectedRoute allowedRoles={["admin"]}><ManageSubjects /></ProtectedRoute>} />
              <Route path="/marks" element={<ProtectedRoute allowedRoles={["admin", "teacher"]}><AddMarks /></ProtectedRoute>} />
              <Route path="/results" element={<Results />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
