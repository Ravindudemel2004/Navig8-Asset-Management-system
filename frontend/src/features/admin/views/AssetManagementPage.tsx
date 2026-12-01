import { useAssetTypesViewModel } from "../viewmodels/useAssetTypesViewModel";
import { CreateRecordForm } from "./CreateRecordForm";
import { useAssetManagementViewModel } from "../viewmodels/useAssetManagementViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "../../../shared/components/ui/Input";
import { Button } from "../../../shared/components/ui/Button";
import { Select } from "../../../shared/components/ui/Select";
import { DynamicAttributeForm, readAttributeValues } from "../../../shared/components/DynamicAttributeForm";
import { SupportedWorkInput } from "../../../shared/components/SupportedWorkInput";
import { Modal, ModalHeader } from "../../../shared/components/ui/Modal";
import { readSupportedWork, SUPPORTED_WORK } from "../../assets/models/supportedWork";
import { updateAssetSupportedWork, uploadAssetPhoto } from "../../assets/models/client";
import type { Asset, AttributeDefinition } from "../../assets/models/types";
import { showToast } from "../../../shared/components/ui/Toast";
import { useLocationsViewModel } from "../viewmodels/useLocationsViewModel";
import { roomPath } from "../../assets/models/locations";
import { RoomSelect } from "./RoomSelect";
import { AssetDetailsEditor } from "./AssetDetailsEditor";

const optionalWork: AttributeDefinition = {
  key: SUPPORTED_WORK, label: "Supported work", type: "array", required: false,
};

export function AssetManagementPage() {
  const { assets, loading, error, reload, remove } = useAssetManagementViewModel();
  const { locations } = useLocationsViewModel();

  const { assetTypes, loading: typesLoading, error: typesError } = useAssetTypesViewModel();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedType = assetTypes.find(type => type.id === searchParams.get("typeId"));
  const attributes = selectedType?.attributes.filter(attribute => !attribute.managed) ?? [];
  if (selectedType && !attributes.some(attribute => attribute.key === SUPPORTED_WORK)) {
    attributes.push(optionalWork);
  }

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [editingWork, setEditingWork] = useState<Asset | null>(null);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [savingWork, setSavingWork] = useState(false);
  const [workError, setWorkError] = useState<string | null>(null);

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  const closeWorkEditor = () => {
    if (!savingWork) setEditingWork(null);
  };

  const saveWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingWork || savingWork) return;
    setSavingWork(true);
    setWorkError(null);
    try {
      const form = new FormData(event.currentTarget);
      await updateAssetSupportedWork(editingWork.id, readSupportedWork(form.get("tasks")));
      setEditingWork(null);
      await reload();
      showToast("Supported work saved", "success");
    } catch (err) {
      setWorkError(err instanceof Error ? err.message : "Unable to save supported work");
    } finally {
      setSavingWork(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const url = URL.createObjectURL(file);
      setPhotoUrl(url);
    }
  };

  const handlePhotoUpload = async () => {
    if (!photoFile) return;
    try {
      // Upload photo for the first asset in the list (if exists)
      if (assets.length > 0) {
        await uploadAssetPhoto(assets[0].id, photoFile);
        await reload();
        showToast("Photo uploaded", "success");
      } else {
        showToast("Create an asset first before uploading a photo", "warning");
      }
      setPhotoFile(null);
      setPhotoUrl(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed", "error");
    }
  };

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Asset Management</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Create New Asset</h2>
          {typesError ? (
            <p role="alert">{typesError}</p>
          ) : typesLoading ? (
            <p>Loading asset types…</p>
          ) : assetTypes.length === 0 ? (
            <EmptyState title="No asset types" description="Import a schema or create an asset type first." />
          ) : <CreateRecordForm
            label="Asset"
            endpoint="/api/v1/assets"
            reload={reload}
            fields={f => ({
              typeId: f.get("typeId"),
              locationId: f.get("locationId"),
              attributes: readAttributeValues(f, attributes),
            })}
          >
            <Select
              id="asset-type"
              label="Asset type"
              name="typeId"
              value={selectedType?.id ?? ""}
              onChange={event => setSearchParams({ typeId: event.target.value }, { replace: true })}
              required
            >
              <option value="">Select an asset type</option>
              {assetTypes.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
            </Select>
            <RoomSelect id="create-asset-room" locations={locations} />
            <DynamicAttributeForm key={selectedType?.id} attributes={attributes} />
          </CreateRecordForm>}
        </div>

        <div>
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Upload Asset Photo</h2>
          <div className="rounded-lg border border-gray-200 p-4 space-y-4">
            <Input
              id="asset-photo"
              label="Photo file"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
            />
            {photoUrl && (
              <div className="space-y-2">
                <img
                  src={photoUrl}
                  alt="preview"
                  className="max-w-full max-h-48 rounded"
                />
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handlePhotoUpload}
                  >
                    Upload
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      URL.revokeObjectURL(photoUrl);
                      setPhotoUrl(null);
                      setPhotoFile(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            <p className="text-xs text-gray-500">
              Select a photo then click Upload. If no asset exists yet, create one first.
            </p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Asset List</h2>
        {assets.length === 0 ? (
          <EmptyState title="No assets" description="Add your first asset." />
        ) : (
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <ul>
              {assets.map(r => {
                const place = locations.find(location => location.id === r.locationId);
                return (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-2"
                >
                  <div>
                    <span>{r.name} ({r.status})</span>
                    <p className="text-xs text-muted">{place ? roomPath(place, locations) : "Room not assigned"}</p>
                  </div>
                  {r.photoUrl && (
                    <img
                      src={r.photoUrl}
                      alt={r.name}
                      className="max-w-xs max-h-24 rounded"
                    />
                  )}
                  <Button variant="secondary" size="sm" onClick={() => setEditingAsset(r)}>
                    Edit details
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => {
                    setWorkError(null);
                    setEditingWork(r);
                  }}>
                    Edit supported work
                  </Button>
                  <button
                    className="text-xs text-red-500 underline"
                    onClick={() => {
                      if (window.confirm("Delete " + r.name + "?")) void remove(r.id);
                    }}
                  >
                    Delete
                  </button>
                </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
      {editingAsset && (
        <AssetDetailsEditor
          key={editingAsset.id}
          asset={editingAsset}
          attributes={assetTypes.find(type => type.id === editingAsset.typeId)?.attributes.filter(
            attribute => !attribute.managed && attribute.key !== SUPPORTED_WORK,
          ) ?? []}
          locations={locations}
          onClose={() => setEditingAsset(null)}
          onSaved={() => {
            setEditingAsset(null);
            void reload();
            showToast("Asset details saved", "success");
          }}
        />
      )}
      {editingWork && (
        <Modal isOpen onClose={closeWorkEditor}>
          <ModalHeader title={`Supported work for ${editingWork.name}`} onClose={closeWorkEditor} />
          <form onSubmit={saveWork} className="space-y-4">
            <SupportedWorkInput
              id="edit-supported-work"
              name="tasks"
              value={editingWork.attributes[SUPPORTED_WORK]}
            />
            {workError && <p role="alert" className="text-sm text-danger">{workError}</p>}
            <Button type="submit" isLoading={savingWork}>Save supported work</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
