import { useMyBookingsViewModel } from "../viewmodels/useMyBookingsViewModel";
import { Table } from "../../../shared/components/ui/Table";
import { Badge } from "../../../shared/components/ui/Badge";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";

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

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  const data = bookings.map((b) => ({
    assetName: b.assetName ?? b.assetId,
    start: b.start,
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
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
      {bookings.length === 0 ? (
        <EmptyState title="No bookings yet" description="Request a booking to get started." />
      ) : (
        <Table columns={columns} data={data} />
      )}
    </div>
  );
}