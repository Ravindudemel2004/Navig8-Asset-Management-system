import { useBookingApprovalViewModel } from "../viewmodels/useBookingApprovalViewModel";
import { Table } from "../../../shared/components/ui/Table";
import { EmptyState } from "../../../shared/components/ui/EmptyState";

const columns = [
  { key: "assetName", label: "Asset" },
  { key: "start", label: "Start" },
  { key: "end", label: "End" },
  { key: "status", label: "Status" },
  { key: "actions", label: "Decision" },
];

export function BookingApprovalPage() {
  const { bookings, loading, error, decide } = useBookingApprovalViewModel();

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  const data = bookings.map((b) => ({
    assetName: b.assetName ?? b.assetId,
    start: b.start,
    end: b.end,
    status: b.status,
    actions: <div className="flex gap-3"><button onClick={() => decide(b.id,{decision:"APPROVE"})}>Approve</button><button onClick={() => decide(b.id,{decision:"REJECT"})}>Reject</button></div>,
  }));

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Booking Approvals</h1>
      {bookings.length === 0 ? (
        <EmptyState title="No pending bookings" description="All bookings have been decided." />
      ) : (
        <Table columns={columns} data={data} />
      )}
    </div>
  );
}