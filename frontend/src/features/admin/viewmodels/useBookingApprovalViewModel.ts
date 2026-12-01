import { useState, useEffect, useCallback } from "react";
import { get, post } from "../../../shared/api/httpClient";
import { showToast } from "../../../shared/components/ui/Toast";
import type { Booking, BookingDecision } from "../../bookings/models/types";

export function useBookingApprovalViewModel() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get<Booking[]>("/api/v1/bookings", {
        params: { status: "PENDING" },
      });
      setBookings(data);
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
    try {
      await post(`/api/v1/bookings/${id}/decision`, decision);
      showToast(`Booking ${decision.decision.toLowerCase()}d`, "success");
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Decision failed", "error");
    }
  };

  return { bookings, loading, error, decide, reload: load };
}