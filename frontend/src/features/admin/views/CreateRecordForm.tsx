import { useState, type FormEvent, type ReactNode } from "react";
import { post } from "../../../shared/api/httpClient";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/ui/Input";

interface Props {
  label: string;
  endpoint: string;
  reload: () => Promise<void>;
  children?: ReactNode;
  fields?: (form: FormData) => Record<string, unknown>;
}

export function CreateRecordForm({ label, endpoint, reload, children, fields }: Props) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setError("");
    try {
      const values = new FormData(form);
      await post(endpoint, { name: values.get("name"), ...fields?.(values) });
      form.reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save");
    } finally {
      setSaving(false);
    }
  }
  return <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-100 bg-card p-4 shadow-sm">
    <Input id="record-name" label={label + " name"} name="name" required maxLength={200} />
    {children}
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <Button type="submit" isLoading={saving}>Add {label.toLowerCase()}</Button>
  </form>;
}