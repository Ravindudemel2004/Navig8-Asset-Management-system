import { useState, type FormEvent } from "react";
import { MapPin } from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/ui/Input";
import { Select } from "../../../shared/components/ui/Select";
import { showToast } from "../../../shared/components/ui/Toast";
import { createLocation, isRoom, roomLabels, updateLocation, type Location, type LocationInput } from "../../assets/models/locations";
import { useLocationsViewModel } from "../viewmodels/useLocationsViewModel";

const emptyForm: LocationInput = { name: "", kind: "department", parentId: null };

export function LocationsPage() {
  const { locations, loading, error, reload } = useLocationsViewModel();
  const [draft, setDraft] = useState<LocationInput>(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const departments = locations.filter(place => place.kind === "department");

  const reset = () => {
    setEditId(null);
    setDraft(emptyForm);
    setSaveError(null);
  };

  const edit = (place: Location) => {
    setEditId(place.id);
    setDraft({ name: place.name, kind: place.kind === "location" ? "department" : place.kind, parentId: place.parentId });
    setSaveError(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const data = { ...draft, parentId: draft.kind === "department" ? null : draft.parentId };
      if (editId) await updateLocation(editId, data);
      else await createLocation(data);
      showToast(editId ? "Location updated" : "Location created", "success");
      reset();
      await reload();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Unable to save the location.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 py-6">
      <div className="flex items-center gap-3">
        <MapPin className="h-6 w-6 text-teal" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-ink">Departments and rooms</h1>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-100 bg-card p-5">
        <h2 className="font-semibold text-ink">{editId ? "Edit location" : "Add a department or room"}</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Input id="place-name" label="Name" value={draft.name} required maxLength={200}
            onChange={event => setDraft({ ...draft, name: event.target.value })} />
          <Select id="place-kind" label="Type" value={draft.kind}
            onChange={event => setDraft({ ...draft, kind: event.target.value as LocationInput["kind"] })}>
            <option value="department">Department</option>
            {Object.entries(roomLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
          {draft.kind !== "department" && (
            <Select id="place-department" label="Department" value={draft.parentId ?? ""} required
              onChange={event => setDraft({ ...draft, parentId: event.target.value || null })}>
              <option value="">Select a department</option>
              {departments.filter(place => place.id !== editId).map(place => <option key={place.id} value={place.id}>{place.name}</option>)}
            </Select>
          )}
        </div>
        {saveError && <p role="alert" className="text-sm text-danger">{saveError}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isLoading={saving}>{editId ? "Save changes" : "Add location"}</Button>
          {editId && <Button type="button" variant="ghost" onClick={reset} disabled={saving}>Cancel</Button>}
        </div>
      </form>
      {loading && <p role="status" className="text-muted">Loading locations…</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!loading && !error && departments.length === 0 && <p className="text-muted">Add a department to organize its rooms.</p>}
      {departments.map(department => (
        <section key={department.id} className="rounded-xl border border-slate-100 bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-ink">{department.name}</h2>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => {
                reset();
                setDraft({ name: "", kind: "lab", parentId: department.id });
                document.getElementById("place-name")?.focus();
              }}>Add room</Button>
              <Button size="sm" variant="ghost" onClick={() => {
                edit(department);
                document.getElementById("place-name")?.focus();
              }}>Edit department</Button>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-slate-100">
            {locations.filter(place => place.parentId === department.id && isRoom(place.kind)).map(room => (
              <li key={room.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-sm text-ink">{room.name} <span className="text-muted">· {isRoom(room.kind) && roomLabels[room.kind]}</span></span>
                <Button size="sm" variant="ghost" onClick={() => {
                  edit(room);
                  document.getElementById("place-name")?.focus();
                }}>Edit room</Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {locations.some(place => place.kind === "location") && (
        <section className="rounded-xl border border-slate-100 bg-card p-5">
          <h2 className="font-semibold text-ink">Unclassified locations</h2>
          {locations.filter(place => place.kind === "location").map(place => (
            <div key={place.id} className="flex items-center justify-between gap-3 py-2">
              <span>{place.name}</span><Button variant="ghost" size="sm" onClick={() => edit(place)}>Classify location</Button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
