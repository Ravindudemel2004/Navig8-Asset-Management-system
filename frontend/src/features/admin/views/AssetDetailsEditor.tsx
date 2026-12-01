import { useState, type FormEvent } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/ui/Input";
import { Modal, ModalHeader } from "../../../shared/components/ui/Modal";
import { Select } from "../../../shared/components/ui/Select";
import { DynamicAttributeForm, readAttributeValues } from "../../../shared/components/DynamicAttributeForm";
import { updateAsset } from "../../assets/models/client";
import type { Location } from "../../assets/models/locations";
import type { Asset, AttributeDefinition } from "../../assets/models/types";
import { RoomSelect } from "./RoomSelect";

export function AssetDetailsEditor({ asset, attributes, locations, onClose, onSaved }: {
  asset: Asset;
  attributes: AttributeDefinition[];
  locations: Location[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => { if (!saving) onClose(); };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError(null);
    try {
      const values = { ...asset.attributes };
      for (const attribute of attributes) delete values[attribute.key];
      Object.assign(values, readAttributeValues(data, attributes));
      await updateAsset(asset.id, {
        name: String(data.get("name")).trim(),
        locationId: String(data.get("locationId")),
        status: data.get("status") as Asset["status"],
        attributes: values,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update this asset.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={close}>
      <ModalHeader title="Edit asset details" onClose={close} />
      <form className="space-y-4" onSubmit={submit}>
        <Input id="edit-asset-name" label="Name" name="name" defaultValue={asset.name} maxLength={200} required />
        <RoomSelect id="edit-asset-room" locations={locations} value={asset.locationId} />
        <Select id="edit-asset-status" label="Status" name="status" defaultValue={asset.status}>
          <option value="available">Available</option>
          <option value="maintenance">Maintenance</option>
          <option value="retired">Retired</option>
        </Select>
        {attributes.length > 0 && <DynamicAttributeForm attributes={attributes} values={asset.attributes} />}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" isLoading={saving}>Save details</Button>
      </form>
    </Modal>
  );
}
