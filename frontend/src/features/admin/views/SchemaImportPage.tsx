import { useSchemaImportViewModel } from "../viewmodels/useSchemaImportViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";
import { RemoveApprovedSchemaButton } from "./RemoveApprovedSchemaButton";
import { FileCode } from "lucide-react";

export function SchemaImportPage() {
  const { schemas, preview, loading, error, previewSchema, runImport, onSchemaRemoved } =
    useSchemaImportViewModel();

  if (loading) return <div className="py-12 text-center text-muted">Loading...</div>;
  if (error) return <div className="py-12 text-center text-danger">{error}</div>;

  return (
    <div className="py-6 space-y-6">
      <div className="flex items-center gap-3">
        <FileCode className="h-6 w-6 text-muted" />
        <h1 className="text-2xl font-bold text-ink">Schema Import</h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h2 className="mb-3 text-lg font-semibold text-ink">Approved Schemas</h2>
          {schemas.length === 0 ? (
            <EmptyState title="No approved schemas" description="Nothing available to import." />
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-card shadow-sm">
              {schemas.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-5 py-3">
                  <span className="text-sm text-ink">{s.title}</span>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => previewSchema(s.id)}>
                      Preview
                    </Button>
                    <RemoveApprovedSchemaButton schema={s} onRemoved={onSchemaRemoved} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {preview && (
          <div className="rounded-xl border border-slate-100 bg-card p-4 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold text-ink">Schema Preview</h2>
            <p className="text-sm text-muted">{preview.draft.name}</p>
            <ul className="mt-2 space-y-1 text-sm text-ink">
              {preview.draft.attributes.map(a => <li key={a.key}>{a.label} ({a.type}{a.required ? ", required" : ""})</li>)}
            </ul>
            {(preview.warnings ?? []).map((w, i) => (
              <p key={i} className="mt-1 text-xs text-warning">
                {w}
              </p>
            ))}
            <Button className="mt-3" onClick={() => runImport(preview.schemaId)}>
              Import
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}