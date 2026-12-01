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

const dateTime = new Intl.DateTimeFormat(undefined, {
  year: "numeric", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit", timeZoneName: "short",
});

function BookingTime({ value }: { value: string }) {
  return <time dateTime={value}>{dateTime.format(new Date(value))}</time>;
}

export function BookingApprovalPage() {
  const { bookings, loading, error, decide, decidingId } = useBookingApprovalViewModel();
  const [status, setStatus] = useState("PENDING");
  const visibleBookings = status ? bookings.filter(booking => booking.status === status) : bookings;

  return (
    <div className="py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Booking Approvals</h1>
        <Select id="booking-status" label="Status" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </div>
      {loading ? (
        <p role="status">Loading bookings…</p>
      ) : error ? (
        <p role="alert" className="text-red-600">{error}</p>
      ) : visibleBookings.length === 0 ? (
        <EmptyState title={status ? "No bookings with this status" : "No bookings"} />
      ) : (
        <ul className="space-y-4">
          {visibleBookings.map(booking => (
            <li key={booking.id} className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-gray-900">{booking.assetName ?? booking.assetId}</h2>
                  <p className="text-sm text-gray-600">
                    {[booking.assetTypeName, booking.locationName].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Badge variant={booking.status === "PENDING" ? "warning" : "neutral"}>
                  {statuses[booking.status]}
                </Badge>
              </div>
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-medium">Requested by</dt>
                  <dd className="break-words">
                    {booking.requesterEmail ?? booking.userName ?? booking.userId}
                    {booking.requesterRole && <span className="ml-2 capitalize text-gray-600">{booking.requesterRole}</span>}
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
                  <dd className="break-all text-gray-600">{booking.id}</dd>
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
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
