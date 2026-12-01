import { CreateRecordForm } from "./CreateRecordForm";
import { useAssetTypesViewModel } from "../viewmodels/useAssetTypesViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";

export function AssetTypesPage() {
  const { assetTypes, loading, error, reload } = useAssetTypesViewModel();

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Asset Types</h1>
      <CreateRecordForm label="Asset type" endpoint="/api/v1/asset-types" reload={reload} fields={f => ({bookable: f.has("bookable")})}><label><input type="checkbox" name="bookable" defaultChecked /> Accept bookings</label></CreateRecordForm>
      {assetTypes.length === 0 ? (
        <EmptyState title="No asset types" description="Create an asset type to get started." />
      ) : (
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
          <ul>{assetTypes.map(r => <li key={r.id}>{r.name}</li>)}</ul>
        </div>
      )}
    </div>
  );
}