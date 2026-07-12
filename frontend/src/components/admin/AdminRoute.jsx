import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import AdminLayout from "@/components/admin/AdminLayout";

export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-fm-muted">Loading...</div>;
  if (!user) return <Navigate to="/login?redirect=/admin" replace />;
  if (user.role === "user") return <Navigate to="/" replace />;
  return <AdminLayout>{children}</AdminLayout>;
}
