import { useUsersViewModel } from "../viewmodels/useUsersViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";

export function UsersPage() {
  const { users, loading, error } = useUsersViewModel();

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Users</h1>
      {users.length === 0 ? (
        <EmptyState title="No users" description="Invite users to get started." />
      ) : (
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
          <ul>{users.map(u => <li key={u.id}>{u.email} - {u.roles.join(", ")}</li>)}</ul>
        </div>
      )}
    </div>
  );
}