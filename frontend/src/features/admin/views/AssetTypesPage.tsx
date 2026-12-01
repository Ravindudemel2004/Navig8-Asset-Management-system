import { useState } from "react";
import { Boxes } from "lucide-react";
import { CreateRecordForm } from "./CreateRecordForm";
import { useAssetTypesViewModel } from "../viewmodels/useAssetTypesViewModel";
import type { AssetType } from "../../assets/models/types";
import { Button } from "../../../shared/components/ui/Button";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { showToast } from "../../../shared/components/ui/Toast";

export function AssetTypesPage() {
  const { assetTypes, loading, error, reload, remove } = useAssetTypesViewModel();
  const [selected, setSelected] = useState<AssetType | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  if (loading) return <div className="py-12 text-center text-muted">Loading...</div>;
  if (error) return <div className="py-12 text-center text-danger">{error}</div>;

  const confirmRemoval = async () => {
    if (!selected || removing) return;
    setSelected(null);
    setRemoving(selected.id);
    setRemoveError(null);
    try {
      await remove(selected.id);
      showToast("Asset type removed", "success");
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Unable to remove the asset type");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Boxes className="h-6 w-6 text-muted" />
        <h1 className="text-2xl font-bold text-ink">Asset Types</h1>
      </div>
      <CreateRecordForm label="Asset type" endpoint="/api/v1/asset-types" reload={reload} fields={f => ({bookable: f.has("bookable")})}><label><input type="checkbox" name="bookable" defaultChecked /> Accept bookings</label></CreateRecordForm>
      {assetTypes.length === 0 ? (
        <EmptyState title="No asset types" description="Create an asset type to get started." />
      ) : (
        <div className="rounded-xl border border-slate-100 bg-card overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {assetTypes.map(type => (
              <li key={type.id} className="flex items-center justify-between gap-4 py-4 px-6">
                <span className="text-ink">{type.name}</span>
                <Button size="sm" variant="danger" disabled={removing !== null}
                  isLoading={removing === type.id} onClick={() => setSelected(type)}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {removeError && <p role="alert" className="text-sm text-danger">{removeError}</p>}
      <ConfirmDialog
        isOpen={selected !== null}
        title="Remove asset type?"
        message={`“${selected?.name ?? ""}” and its attribute definitions will be removed from the catalog.`}
        confirmText="Remove"
        onConfirm={() => void confirmRemoval()}
        onCancel={() => setSelected(null)}
      />
    </div>
  );
}
