import { useSchemaImportViewModel } from "../viewmodels/useSchemaImportViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";
import { RemoveApprovedSchemaButton } from "./RemoveApprovedSchemaButton";

export function SchemaImportPage() {
  const { schemas, preview, loading, error, previewSchema, runImport, onSchemaRemoved } =
    useSchemaImportViewModel();

  if (loading) return <div className="py-12 text-center">Loading...</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Schema Import</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Approved Schemas</h2>
          {schemas.length === 0 ? (
            <EmptyState title="No approved schemas" description="Nothing available to import." />
          ) : (
            <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
              {schemas.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm text-gray-900">{s.title}</span>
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
          <div className="rounded-lg border border-gray-200 p-4">
            <h2 className="mb-3 text-lg font-semibold text-gray-900">Schema Preview</h2>
            <p className="text-sm text-gray-500">{preview.draft.name}</p>
            <ul>{preview.draft.attributes.map(a => <li key={a.key}>{a.label} ({a.type}{a.required ? ", required" : ""})</li>)}</ul>
            {(preview.warnings ?? []).map((w, i) => (
              <p key={i} className="mt-1 text-xs text-yellow-600">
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
