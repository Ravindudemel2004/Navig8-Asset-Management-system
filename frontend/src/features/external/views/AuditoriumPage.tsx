import { useExternalSystemViewModel } from "../viewmodels/useExternalSystemViewModel";
import { Button } from "../../../shared/components/ui/Button";

export function AuditoriumPage() {
  const { links, loading, error } = useExternalSystemViewModel();
  const auditorium = links.find((l) => l.system === "auditorium");

  if (loading) return <p>Loading facility link...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Auditorium Booking</h1>
      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
        <p className="text-gray-500">Reserve auditoriums for events.</p>
        {!auditorium?.url && <p>The faculty has not configured this link.</p>}
        <Button disabled={!auditorium?.url} onClick={() => window.open(auditorium?.url ?? "#", "_blank", "noopener,noreferrer")} className="mt-4">
          Open Auditorium System
        </Button>
      </div>
    </div>
  );
}