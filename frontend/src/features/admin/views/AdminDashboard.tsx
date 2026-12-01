import { useEffect, useState } from "react";
import { get } from "../../../shared/api/httpClient";
import { BookOpen, CalendarDays, Clock, Users } from "lucide-react";
import type { DashboardStats } from "../models/types";
import { Button } from "../../../shared/components/ui/Button";
import { Table } from "../../../shared/components/ui/Table";

const statusLabels: Record<string, string> = {
  PENDING: "Pending",
  NEGOTIATING: "Negotiating",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-500",
  NEGOTIATING: "bg-blue-500",
  APPROVED: "bg-emerald-600",
  REJECTED: "bg-rose-500",
  CANCELLED: "bg-slate-400",
};

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    get<DashboardStats>("/api/v1/dashboard")
      .then(setStats)
      .catch(e => setError(e.message));
  }, []);

  if (error) return <div className="py-6 text-center text-danger">{error}</div>;

  const statsList = [
    { label: "Assets", key: "assets", icon: BookOpen },
    { label: "Booking Requests", key: "totalBookings", icon: CalendarDays },
    { label: "Pending Bookings", key: "pending", icon: Clock },
    { label: "Users", key: "users", icon: Users },
  ] as const;

  const statusRows = Object.entries(stats?.bookingStatuses ?? {});
  const requesterColumns = [
    { key: "requester", label: "Requester" },
    { key: "role", label: "Role" },
    { key: "total", label: "Total" },
    ...statusRows.map(([status]) => ({ key: status, label: statusLabels[status] ?? status })),
  ];
  const requesterRows = (stats?.requesterBookings ?? []).map(requester => ({
    ...Object.fromEntries(statusRows.map(([status]) => [status, requester.statuses[status] ?? 0])),
    requester: requester.email ?? requester.userId,
    role: requester.role ?? "Unknown",
    total: requester.total,
  }));

  return (
    <div className="py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink mb-1">Dashboard</h1>
        <p className="text-muted text-sm">Welcome back, admin</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statsList.map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.key} className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted">{stat.label}</p>
                <Icon className="h-5 w-5 text-muted" />
              </div>
              <p className="mt-3 text-3xl font-bold text-ink">{stats?.[stat.key] ?? "…"}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.location.href = "/admin/booking-approvals"}>
          <Clock className="h-4 w-4 mr-1" /> Pending Approvals
        </Button>
        <Button variant="secondary" onClick={() => window.location.href = "/admin/asset-management"}>
          <BookOpen className="h-4 w-4 mr-1" /> Manage Assets
        </Button>
      </div>

      {stats && (
        <>
          <section aria-labelledby="booking-status-heading" className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm">
            <h2 id="booking-status-heading" className="text-lg font-semibold text-ink">Bookings by status</h2>
            <p className="mt-1 text-sm text-muted">All-time requests by current status</p>
            <ul className="mt-5 space-y-4">
              {statusRows.map(([status, count]) => (
                <li key={status}>
                  <div className="mb-1 flex justify-between gap-4 text-sm text-ink">
                    <span>{statusLabels[status] ?? status}</span>
                    <span className="font-semibold tabular-nums">{count.toLocaleString()}</span>
                  </div>
                  <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface">
                    <div
                      className={`h-full rounded-full ${statusColors[status] ?? "bg-slate-500"}`}
                      style={{ width: `${stats.totalBookings ? (count / stats.totalBookings) * 100 : 0}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="requester-bookings-heading" className="space-y-3">
            <div>
              <h2 id="requester-bookings-heading" className="text-lg font-semibold text-ink">Bookings by requester</h2>
              <p className="mt-1 text-sm text-muted">All-time requests per account, ordered by booking count</p>
            </div>
            {requesterRows.length > 0 ? (
              <Table columns={requesterColumns} data={requesterRows} />
            ) : (
              <p className="rounded-xl border border-slate-100 bg-card p-6 text-sm text-muted">No bookings have been requested yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
