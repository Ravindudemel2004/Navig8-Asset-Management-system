import { useState } from "react";
import { useBookingApprovalViewModel } from "../viewmodels/useBookingApprovalViewModel";
import type { BookingStatus } from "../../bookings/models/types";
import { Badge } from "../../../shared/components/ui/Badge";
import { Button } from "../../../shared/components/ui/Button";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Select } from "../../../shared/components/ui/Select";

const statuses: Record<BookingStatus, string> = {
  PENDING: "Pending",
  NEGOTIATING: "Negotiating",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

function BookingTime({ value }: { value: string }) {
  const date = new Date(value);
  const month = date.toLocaleString(undefined, { month: "short" });
  const day = date.getDate();
  const year = date.getFullYear();
  const hour = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return <time>{month + " " + day + ", " + year + " at " + hour}</time>;
}

export function BookingApprovalPage() {
  const { bookings, loading, error, decide, decidingId } = useBookingApprovalViewModel();
  const [status, setStatus] = useState("PENDING");
  const visibleBookings = status ? bookings.filter(booking => booking.status === status) : bookings;

  return (
    <div className="py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-slate-100 bg-card p-4 mb-6">
        <h1 className="text-2xl font-bold text-ink">Booking Approvals</h1>
        <Select id="booking-status" label="Status" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </div>
      {loading ? (
        <p className="text-muted" role="status">Loading bookings…</p>
      ) : error ? (
        <p className="text-danger text-sm" role="alert">{error}</p>
      ) : visibleBookings.length === 0 ? (
        <EmptyState title={status ? "No bookings with this status" : "No bookings"} />
      ) : (
        <div className="rounded-xl border border-slate-100 bg-card overflow-hidden">
          {visibleBookings.map(booking => (
            <div key={booking.id} className="rounded-lg border border-slate-100 bg-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-ink">{booking.assetName ?? booking.assetId}</h2>
                  <p className="text-muted text-sm">
                    {[booking.assetTypeName, booking.locationName].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Badge variant={statusVariant(booking.status)}>
                  {statuses[booking.status]}
                </Badge>
              </div>
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-medium">Requested by</dt>
                  <dd className="break-words">
                    {booking.requesterEmail ?? booking.userName ?? booking.userId}
                    {booking.requesterRole && <span className="ml-2 capitalize text-muted">{booking.requesterRole}</span>}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Submitted</dt>
                  <dd><BookingTime value={booking.createdAt} /></dd>
                </div>
                <div>
                  <dt className="font-medium">Starts</dt>
                  <dd><BookingTime value={booking.start} /></dd>
                </div>
                <div>
                  <dt className="font-medium">Ends</dt>
                  <dd><BookingTime value={booking.end} /></dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-medium">Purpose</dt>
                  <dd className="whitespace-pre-wrap break-words">{booking.purpose?.trim() || "No purpose provided"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-medium">Request ID</dt>
                  <dd className="break-all text-muted">{booking.id}</dd>
                </div>
              </dl>
              {(booking.status === "PENDING" || booking.status === "NEGOTIATING") && (
                <div className="flex flex-wrap gap-2" aria-busy={decidingId === booking.id}>
                  <Button size="sm" disabled={decidingId !== null} onClick={() => void decide(booking.id, { decision: "APPROVE" })}>
                    Approve
                  </Button>
                  <Button size="sm" variant="secondary" disabled={decidingId !== null} onClick={() => void decide(booking.id, { decision: "REJECT" })}>
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const statusVariant = (status: string) =>
  status === "APPROVED"
    ? ("success" as const)
    : status === "REJECTED"
    ? ("error" as const)
    : status === "CANCELLED"
    ? ("neutral" as const)
    : ("warning" as const);