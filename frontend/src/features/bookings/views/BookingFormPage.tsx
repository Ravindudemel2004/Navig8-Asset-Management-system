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
      <h1 className="text-2xl font-bold text-gray-900">Request a Booking</h1>
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm space-y-4">
        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-600" role="alert">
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
        <Button type="submit" isLoading={isLoading}>
          Submit request
        </Button>
      </form>
    </div>
  );
}