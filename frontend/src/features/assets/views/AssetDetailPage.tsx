import { useParams, useNavigate } from "react-router-dom";
import { useAssetDetailViewModel } from "../viewmodels/useAssetDetailViewModel";
import { AttributeList } from "../../../shared/components/AttributeList";
import { Button } from "../../../shared/components/ui/Button";
import type { AttributeDefinition } from "../models/types";

export function AssetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { asset, loading, error } = useAssetDetailViewModel(id ?? "");

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;
  if (!asset) return <div className="py-12 text-center text-gray-500">Asset not found.</div>;

  const attributes: AttributeDefinition[] = Object.keys(asset.attributes).map((key) => ({
    key,
    label: key,
    type: "string",
    required: false,
  }));

  return (
    <div className="py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{asset.name}</h1>
          <p className="text-sm text-gray-500">Asset ID: {asset.id}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            Back
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <AttributeList attributes={attributes} values={asset.attributes} />
        </div>
        <div>
          <Button className="w-full" disabled={!asset.bookable || asset.status !== "available"} onClick={() => navigate(`/bookings?asset=${encodeURIComponent(asset.id)}`)}>Create Booking</Button>
        </div>
      </div>
    </div>
  );
}