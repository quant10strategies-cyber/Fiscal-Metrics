import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const ROLES = ["super_admin", "admin", "editor", "reviewer", "author", "finance_manager", "support_manager", "analyst", "user"];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const { user: me } = useAuth();
  const load = () => api.get("/admin/users").then((r) => setUsers(r.data));
  useEffect(() => { load(); }, []);

  const updateRole = async (id, role) => {
    await api.put(`/admin/users/${id}/role`, { role });
    toast.success("Role updated.");
    load();
  };
  const toggleActive = async (id, is_active) => {
    await api.put(`/admin/users/${id}/status`, null, { params: { is_active: !is_active } });
    load();
  };

  return (
    <div data-testid="admin-users-page">
      <h1 className="font-serif text-3xl mb-8">Users & Roles</h1>
      <table className="w-full text-sm bg-white border border-fm-borderLight">
        <thead><tr className="text-left border-b border-fm-borderLight text-xs uppercase text-fm-muted"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-fm-borderLight" data-testid={`user-row-${u.email}`}>
              <td className="p-3">{u.name}</td>
              <td className="p-3">{u.email}</td>
              <td className="p-3">
                {me?.role === "super_admin" ? (
                  <select value={u.role} onChange={(e) => updateRole(u.id, e.target.value)} data-testid={`role-select-${u.email}`} className="border border-fm-borderLight px-2 py-1 text-sm">
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                ) : <span className="capitalize">{u.role}</span>}
              </td>
              <td className="p-3">{u.is_active ? "Active" : "Disabled"}</td>
              <td className="p-3">
                <button onClick={() => toggleActive(u.id, u.is_active)} data-testid={`toggle-status-${u.email}`} className="text-fm-accent hover:underline">
                  {u.is_active ? "Disable" : "Enable"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
