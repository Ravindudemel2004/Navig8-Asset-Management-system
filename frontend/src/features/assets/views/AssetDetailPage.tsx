import { useParams, useNavigate } from "react-router-dom";
import { ChevronLeft, Clock, CheckCircle2, AlertCircle, Wrench, CircleX } from "lucide-react";
import { useAssetDetailViewModel } from "../viewmodels/useAssetDetailViewModel";
import { AttributeList } from "../../../shared/components/AttributeList";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import { AssetImage } from "../../../shared/components/AssetImage";
import type { AttributeDefinition } from "../models/types";

const statusConfig: Record<string, { label: string; variant: "success" | "warning" | "neutral" | "error"; icon: React.ReactNode }> = {
  available: { label: "Available", variant: "success", icon: <CheckCircle2 className="h-3 w-3" /> },
  pending: { label: "Pending", variant: "warning", icon: <Clock className="h-3 w-3" /> },
  maintenance: { label: "Maintenance", variant: "neutral", icon: <Wrench className="h-3 w-3" /> },
  retired: { label: "Retired", variant: "error", icon: <CircleX className="h-3 w-3" /> },
};

export function AssetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { asset, loading, error } = useAssetDetailViewModel(id ?? "");

  if (loading) return <div className="py-12 text-center text-muted">Loading...</div>;
  if (error) return <div className="py-12 text-center text-danger">{error}</div>;
  if (!asset) return <div className="py-12 text-center text-muted">Asset not found.</div>;

  const attributes: AttributeDefinition[] = Object.keys(asset.attributes).map((key) => ({
    key,
    label: key,
    type: "string",
    required: false,
  }));
  const status = statusConfig[asset.status] ?? { label: asset.status, variant: "neutral", icon: <AlertCircle className="h-3 w-3" /> };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ChevronLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-ink">{asset.name}</h1>
            <p className="text-sm text-muted">Asset ID: {asset.id}</p>
          </div>
        </div>
        <Badge variant={status.variant}>
          {status.icon} {status.label}
        </Badge>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Image + Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Asset image */}
          <div className="rounded-xl overflow-hidden bg-surface">
            <AssetImage
              src={asset.photoUrl ?? null}
              domain={asset.typeId as AssetImage["domain"]}
              alt={asset.name}
              width={800}
              height={600}
              aspectRatio="4 / 3"
            />
          </div>

          {/* Attributes */}
          <div className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-ink mb-4">Details</h2>
            <AttributeList attributes={attributes} values={asset.attributes} />
          </div>
        </div>

        {/* Booking panel */}
        <div>
          <div className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm sticky top-24">
            <h2 className="text-lg font-semibold text-ink mb-4">Book this asset</h2>
            <p className="text-sm text-muted mb-4">
              Select dates and purpose to request a booking.
            </p>
            <Button
              className="w-full"
              disabled={!asset.bookable || asset.status !== "available"}
              onClick={() => navigate(`/bookings?asset=${encodeURIComponent(asset.id)}`)}
            >
              Create Booking
            </Button>
            {asset.status !== "available" && (
              <p className="mt-3 text-sm text-muted text-center">
                Asset is not available for booking
              </p>
            )}
            {!asset.bookable && (
              <p className="mt-3 text-sm text-muted text-center">
                This asset cannot be booked
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}