import { useEffect, useState } from "react";
import { get } from "../../../shared/api/httpClient";
export function AdminDashboard() {
  const [stats, setStats] = useState<Record<string,number>>({});
  const [error, setError] = useState("");
  useEffect(() => { get<Record<string,number>>("/api/v1/dashboard").then(setStats).catch(e => setError(e.message)); }, []);
  if (error) return <p role="alert">{error}</p>;
  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Assets" value={String(stats.assets ?? "...")} />
        <StatCard label="Pending Bookings" value={String(stats.pending ?? "...")} />
        <StatCard label="Users" value={String(stats.users ?? "...")} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );
}