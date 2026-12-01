import { useMyBookingsViewModel } from "../viewmodels/useMyBookingsViewModel";
import { Table } from "../../../shared/components/ui/Table";
import { Badge } from "../../../shared/components/ui/Badge";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";
import { Calendar } from "lucide-react";

const columns = [
  { key: "assetName", label: "Asset" },
  { key: "start", label: "Start" },
  { key: "end", label: "End" },
  { key: "status", label: "Status" },
  { key: "actions", label: "" },
];

const statusVariant = (status: string) =>
  status === "APPROVED"
    ? ("success" as const)
    : status === "REJECTED"
    ? ("error" as const)
    : status === "CANCELLED"
    ? ("neutral" as const)
    : ("warning" as const);

export function MyBookingsPage() {
  const { bookings, loading, error, cancel } = useMyBookingsViewModel();

  if (loading) return <div className="py-12 text-center text-muted">Loading...</div>;
  if (error) return <div className="py-12 text-center text-danger">{error}</div>;

  const data = bookings.map((b) => ({
    assetName: b.assetName ?? b.assetId,
    start: <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-muted" /> {b.start}</span>,
    end: b.end,
    status: <Badge variant={statusVariant(b.status)}>{b.status}</Badge>,
    actions:
      b.status === "APPROVED" || b.status === "PENDING" ? (
        <Button variant="danger" size="sm" onClick={() => cancel(b.id)}>
          Cancel
        </Button>
      ) : null,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">My Bookings</h1>
      {bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-100 bg-card p-8 shadow-sm">
          <EmptyState
            illustration="/images/empty-states/no-bookings.svg"
            title="No bookings yet"
            description="Request a booking to get started."
          />
        </div>
      ) : (
        <div className="rounded-xl border border-slate-100 bg-card shadow-sm overflow-hidden">
          <Table columns={columns} data={data} />
        </div>
      )}
    </div>
  );
}