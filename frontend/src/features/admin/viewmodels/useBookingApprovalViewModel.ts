import { useState, useEffect, useCallback } from "react";
import { showToast } from "../../../shared/components/ui/Toast";
import { decideBooking, getBookings } from "../../bookings/models/client";
import type { AdminBooking, BookingDecision } from "../../bookings/models/types";

export function useBookingApprovalViewModel() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBookings(await getBookings());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (id: string, decision: BookingDecision) => {
    setDecidingId(id);
    try {
      const result = await decideBooking(id, decision);
      showToast(`Booking ${result.status.toLowerCase()}`, "success");
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Decision failed", "error");
    } finally {
      setDecidingId(null);
    }
  };

  return { bookings, loading, error, decide, decidingId, reload: load };
}
