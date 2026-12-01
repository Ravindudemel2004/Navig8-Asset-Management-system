import { useState } from "react";
import { useSchemaGenerationViewModel } from "../viewmodels/useSchemaGenerationViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/ui/Input";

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
    notice,
    generating,
    approving,
    rejecting,
    importing,
    saving,
    saveProposal,
    lastImportedAssetTypeId,
    runGenerate,
    runApprove,
    runReject,
    runImport,
  } = useSchemaGenerationViewModel();

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Schema Generation</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 p-4">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Generate New Schema</h2>
            <p className="mb-4 text-sm text-gray-500">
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

          <div className="rounded-lg border border-gray-200 p-4">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Pending Proposals</h2>
            {proposals.length === 0 ? (
              <EmptyState title="No proposals yet" description="Generate a schema to get started." />
            ) : (
              <ul className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                {proposals
                  .filter((p) => p.status === "PENDING_APPROVAL")
                  .map((p) => (
                    <li
                      key={p.proposal_id}
                      className={`flex items-center justify-between px-4 py-3 ${
                        pending?.proposal_id === p.proposal_id
                          ? "bg-blue-50 border-l-4 border-blue-500"
                          : ""
                      }`}
                    >
                      <div>
                        <span className="text-sm font-medium text-gray-900">{p.property_name}</span>
                        <div className="text-xs text-gray-500 mt-0.5">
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
            <div className="rounded-lg border border-gray-200 p-4">
              <h2 className="mb-3 text-lg font-semibold text-gray-900">
                {pending ? "Selected Proposal" : "Generated Schema"}
              </h2>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="font-medium text-gray-700">Asset: </span>
                  {pending?.property_name ?? "—"}
                </p>
                <p>
                  <span className="font-medium text-gray-700">AI Provider: </span>
                  {pending?.ai_provider ?? String(generated?.schema?.ai_provider ?? "—")}
                </p>
                <p>
                  <span className="font-medium text-gray-700">AI Model: </span>
                  {pending?.ai_model ?? String(generated?.schema?.ai_model ?? "—")}
                </p>
                <p>
                  <span className="font-medium text-gray-700">Status: </span>
                  <span
                    className={`ml-1 px-2 py-0.5 rounded text-xs font-medium ${
                      pending?.status === "APPROVED"
                        ? "bg-green-100 text-green-800"
                        : pending?.status === "REJECTED"
                        ? "bg-red-100 text-red-800"
                        : pending?.status === "PENDING_APPROVAL"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {pending?.status ?? generated?.status ?? "GENERATED"}
                  </span>
                </p>
              </div>

              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-gray-700">
                  View full schema JSON
                </summary>
                <pre className="mt-2 text-xs bg-gray-100 p-3 rounded overflow-auto max-h-64">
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
                  <label htmlFor="proposal-draft" className="block text-sm font-medium">
                    {editMode === "edit" ? "Schema JSON" : "Revision instructions"}
                  </label>
                  <textarea
                    id="proposal-draft"
                    className="w-full rounded border border-gray-300 p-2 text-sm"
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
                  <span className="self-center text-sm text-red-600">
                    Proposal was rejected.
                  </span>
                )}
              </div>
            </div>
          )}

          {lastImportedAssetTypeId && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <p className="text-sm text-green-800">
                Successfully imported as Asset Type ID:{" "}
                <code className="ml-2 bg-white px-1.5 py-0.5 rounded font-mono text-xs">
                  {lastImportedAssetTypeId}
                </code>
              </p>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 p-4">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Approved Schemas</h2>
            <ul className="divide-y divide-gray-200">
              {approvedSchemas.map((schema) => (
                  <li
                    key={schema.id}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <span className="text-sm text-gray-900">{schema.title}</span>
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={importing}
                      onClick={() => runImport(schema.id)}
                    >
                      Import
                    </Button>
                  </li>
                ))}
              {approvedSchemas.length === 0 && (
                <li className="py-4 text-center text-sm text-gray-500">
                  No approved schemas to import.
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700 text-sm">
          {notice}
        </div>
      )}
    </div>
  );
}
