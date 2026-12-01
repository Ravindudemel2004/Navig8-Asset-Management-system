import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { requestBooking } from "../models/client";
import { showToast } from "../../../shared/components/ui/Toast";

export function useBookingViewModel() {
  const [params] = useSearchParams();
  const [assetId, setAssetId] = useState(params.get("asset") ?? "");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [purpose, setPurpose] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!assetId || !start || !end) {
      setError("Asset, start and end are required");
      return;
    }
    if (new Date(start) >= new Date(end)) {
      setError("End must be after start");
      return;
    }

    setIsLoading(true);
    try {
      await requestBooking({ assetId, start: new Date(start).toISOString(), end: new Date(end).toISOString(), purpose });
      showToast("Booking requested", "success");
      navigate("/my-bookings");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    assetId,
    setAssetId,
    start,
    setStart,
    end,
    setEnd,
    purpose,
    setPurpose,
    isLoading,
    error,
    handleSubmit,
  };
}