import { useState } from "react";
import { useSchemaGenerationViewModel } from "../viewmodels/useSchemaGenerationViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/ui/Input";
import { RemoveApprovedSchemaButton } from "./RemoveApprovedSchemaButton";
import { FileCode } from "lucide-react";

export function SchemaGenerationPage() {
  const [editMode, setEditMode] = useState<"edit" | "revise" | null>(null);
  const [draft, setDraft] = useState("");
  const {
    propertyName,
    setPropertyName,
    proposals,
    approvedSchemas,
    pending,
    setPending,
    generated,
    error,
    generating,
    approving,
    rejecting,
    importing,
    saving,
    saveProposal,
    runGenerate,
    runApprove,
    runReject,
    runImport,
    onSchemaRemoved,
  } = useSchemaGenerationViewModel();

  return (
    <div className="py-6 space-y-6">
      <div className="flex items-center gap-3">
        <FileCode className="h-6 w-6 text-muted" />
        <h1 className="text-2xl font-bold text-ink">Schema Generation</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-100 bg-card p-4 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-ink">Generate New Schema</h2>
            <p className="mb-4 text-sm text-muted">
              Enter an asset name (e.g., "water dispenser", "projector", "lab bench") and AI will
              generate a JSON schema proposal.
            </p>
            <div className="flex gap-2">
              <Input
                id="asset-name"
                label="Asset name"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="e.g., water dispenser"
                maxLength={200}
              />
              <Button
                variant="primary"
                isLoading={generating}
                disabled={saving || approving || rejecting}
                onClick={() => {
                  setEditMode(null);
                  void runGenerate(propertyName);
                }}
              >
                Generate
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-card p-4 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-ink">Pending Proposals</h2>
            {proposals.length === 0 ? (
              <EmptyState title="No proposals yet" description="Generate a schema to get started." />
            ) : (
              <ul className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {proposals
                  .filter((p) => p.status === "PENDING_APPROVAL")
                  .map((p) => (
                    <li
                      key={p.proposal_id}
                      className={`flex items-center justify-between px-4 py-3 ${
                        pending?.proposal_id === p.proposal_id
                          ? "bg-info-bg border-l-4 border-info"
                          : ""
                      }`}
                    >
                      <div>
                        <span className="text-sm font-medium text-ink">{p.property_name}</span>
                        <div className="text-xs text-muted mt-0.5">
                          {p.ai_provider} / {p.ai_model}
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={saving || approving || rejecting || generating}
                        onClick={() => {
                          setEditMode(null);
                          setPending(p);
                        }}
                      >
                        Select
                      </Button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {(pending || generated) && (
            <div className="rounded-xl border border-slate-100 bg-card p-4 shadow-sm">
              <h2 className="mb-3 text-lg font-semibold text-ink">
                {pending ? "Selected Proposal" : "Generated Schema"}
              </h2>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="font-medium text-ink">Asset: </span>
                  {pending?.property_name ?? "—"}
                </p>
                <p>
                  <span className="font-medium text-ink">AI Provider: </span>
                  {pending?.ai_provider ?? String(generated?.schema?.ai_provider ?? "—")}
                </p>
                <p>
                  <span className="font-medium text-ink">AI Model: </span>
                  {pending?.ai_model ?? String(generated?.schema?.ai_model ?? "—")}
                </p>
                <p>
                  <span className="font-medium text-ink">Status: </span>
                  <span
                    className={`ml-1 px-2 py-0.5 rounded text-xs font-medium ${
                      pending?.status === "APPROVED"
                        ? "bg-success-bg text-success"
                        : pending?.status === "REJECTED"
                        ? "bg-danger-bg text-danger"
                        : pending?.status === "PENDING_APPROVAL"
                        ? "bg-warning-bg text-warning"
                        : "bg-surface text-ink"
                    }`}
                  >
                    {pending?.status ?? generated?.status ?? "GENERATED"}
                  </span>
                </p>
              </div>

              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-muted">
                  View full schema JSON
                </summary>
                <pre className="mt-2 text-xs bg-surface p-3 rounded overflow-auto max-h-64 text-ink">
                  {JSON.stringify(
                    pending?.schema_definition ?? generated?.schema,
                    null,
                    2
                  )}
                </pre>
              </details>

              {editMode && pending?.status === "PENDING_APPROVAL" && (
                <form className="mt-4 space-y-2" onSubmit={async (event) => {
                  event.preventDefault();
                  if (await saveProposal(draft, editMode)) setEditMode(null);
                }}>
                  <label htmlFor="proposal-draft" className="block text-sm font-medium text-ink">
                    {editMode === "edit" ? "Schema JSON" : "Revision instructions"}
                  </label>
                  <textarea
                    id="proposal-draft"
                    className="w-full rounded border border-slate-300 p-2 text-sm text-ink"
                    rows={editMode === "edit" ? 12 : 3}
                    value={draft}
                    maxLength={editMode === "revise" ? 1000 : undefined}
                    onChange={(event) => setDraft(event.target.value)}
                    disabled={saving}
                    required
                  />
                  <div className="flex gap-2">
                    <Button type="submit" isLoading={saving} disabled={!draft.trim()}>
                      {editMode === "edit" ? "Save edits" : "Revise with AI"}
                    </Button>
                    <Button type="button" disabled={saving} onClick={() => setEditMode(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {pending?.status === "PENDING_APPROVAL" && (
                  <>
                    <Button variant="secondary" disabled={saving || approving || rejecting} onClick={() => {
                      setDraft(JSON.stringify(pending.schema_definition, null, 2));
                      setEditMode("edit");
                    }}>
                      Edit schema
                    </Button>
                    <Button variant="secondary" disabled={saving || approving || rejecting} onClick={() => {
                      setDraft("");
                      setEditMode("revise");
                    }}>
                      Revise schema
                    </Button>
                    <Button
                      variant="success"
                      disabled={saving || rejecting || editMode !== null}
                      isLoading={approving}
                      onClick={runApprove}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      disabled={saving || approving || editMode !== null}
                      isLoading={rejecting}
                      onClick={runReject}
                    >
                      Reject
                    </Button>
                  </>
                )}
                {pending?.status === "REJECTED" && (
                  <span className="self-center text-sm text-danger">
                    Proposal was rejected.
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-100 bg-card p-4 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-ink">Approved Schemas</h2>
            <ul className="divide-y divide-slate-100">
              {approvedSchemas.map((schema) => (
                  <li
                    key={schema.id}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <span className="text-sm text-ink">{schema.title}</span>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="primary" size="sm" isLoading={importing} onClick={() => runImport(schema.id)}>
                        Import
                      </Button>
                      <RemoveApprovedSchemaButton schema={schema} onRemoved={onSchemaRemoved} />
                    </div>
                  </li>
                ))}
              {approvedSchemas.length === 0 && (
                <li className="py-4 text-center text-sm text-muted">
                  No approved schemas to import.
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-danger-bg bg-danger-bg p-4 text-danger text-sm">
          {error}
        </div>
      )}
    </div>
  );
}