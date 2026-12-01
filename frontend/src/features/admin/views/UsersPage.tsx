import { useUsersViewModel } from "../viewmodels/useUsersViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Users as UsersIcon } from "lucide-react";

export function UsersPage() {
  const { users, loading, error } = useUsersViewModel();

  if (loading) return <div className="py-12 text-center text-muted">Loading...</div>;
  if (error) return <div className="py-12 text-center text-danger">{error}</div>;

  return (
    <div className="py-6 space-y-6">
      <div className="flex items-center gap-3">
        <UsersIcon className="h-6 w-6 text-muted" />
        <h1 className="text-2xl font-bold text-ink">Users</h1>
      </div>
      {users.length === 0 ? (
        <EmptyState title="No users" description="Invite users to get started." />
      ) : (
        <div className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm">
          <ul className="divide-y divide-slate-100">
            {users.map(u => (
              <li key={u.id} className="flex items-center justify-between py-3">
                <span className="text-ink">{u.email}</span>
                <span className="text-sm text-muted">{u.roles.join(", ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}