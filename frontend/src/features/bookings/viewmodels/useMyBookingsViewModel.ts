import { useState, useEffect, useCallback } from "react";
import { getMyBookings, cancelBooking } from "../models/client";
import type { Booking } from "../models/types";
import { showToast } from "../../../shared/components/ui/Toast";

export function useMyBookingsViewModel() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyBookings();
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

  const cancel = async (id: string) => {
    try {
      await cancelBooking(id);
      showToast("Booking cancelled", "success");
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Cancel failed", "error");
    }
  };

  return { bookings, loading, error, cancel, reload: load };
}