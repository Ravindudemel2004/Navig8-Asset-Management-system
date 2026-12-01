import { CreateRecordForm } from "./CreateRecordForm";
import { useLocationsViewModel } from "../viewmodels/useLocationsViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { MapPin } from "lucide-react";

export function LocationsPage() {
  const { locations, loading, error, reload } = useLocationsViewModel();

  if (loading) return <div className="py-12 text-center text-muted">Loading...</div>;
  if (error) return <div className="py-12 text-center text-danger">{error}</div>;

  return (
    <div className="py-6 space-y-6">
      <div className="flex items-center gap-3">
        <MapPin className="h-6 w-6 text-muted" />
        <h1 className="text-2xl font-bold text-ink">Locations</h1>
      </div>
      <CreateRecordForm label="Location" endpoint="/api/v1/locations" reload={reload} />
      {locations.length === 0 ? (
        <EmptyState title="No locations" description="Add a location to get started." />
      ) : (
        <div className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm">
          <ul className="space-y-2">
            {locations.map(r => <li key={r.id} className="text-ink">{r.name}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}