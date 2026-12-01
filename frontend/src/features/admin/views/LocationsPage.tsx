import { CreateRecordForm } from "./CreateRecordForm";
import { useLocationsViewModel } from "../viewmodels/useLocationsViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";

export function LocationsPage() {
  const { locations, loading, error, reload } = useLocationsViewModel();

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Locations</h1>
      <CreateRecordForm label="Location" endpoint="/api/v1/locations" reload={reload} />
      {locations.length === 0 ? (
        <EmptyState title="No locations" description="Add a location to get started." />
      ) : (
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
          <ul>{locations.map(r => <li key={r.id}>{r.name}</li>)}</ul>
        </div>
      )}
    </div>
  );
}