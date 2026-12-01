import { useBookingViewModel } from "../viewmodels/useBookingViewModel";
import { Input } from "../../../shared/components/ui/Input";
import { Button } from "../../../shared/components/ui/Button";
import { DatePicker } from "../../../shared/components/ui/DatePicker";

export function BookingFormPage() {
  const {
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
  } = useBookingViewModel();

  return (
    <div className="py-6 max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-ink">Request a Booking</h1>
      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm space-y-4">
        {error && (
          <div className="rounded-md bg-danger-bg p-3 text-sm text-danger" role="alert">
            {error}
          </div>
        )}
        <Input
          id="assetId"
          label="Asset ID"
          value={assetId}
          onChange={(e) => setAssetId(e.target.value)}
          placeholder="Select an asset"
          required
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DatePicker label="Start" value={start} onChange={setStart} />
          <DatePicker label="End" value={end} onChange={setEnd} />
        </div>
        <Input
          id="purpose"
          label="Purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
        />
        <Button type="submit" className="w-full" isLoading={isLoading}>
          Submit request
        </Button>
      </form>
    </div>
  );
}