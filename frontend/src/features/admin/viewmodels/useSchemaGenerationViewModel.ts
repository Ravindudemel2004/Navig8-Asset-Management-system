import { useCallback, useEffect, useState } from "react";
import {
  approveSchemaProposal,
  generateSchemaDraft,
  getApprovedSchemas,
  getSchemaProposals,
  importGeneratedSchema,
  rejectSchemaProposal,
  reviseSchemaProposal,
  updateSchemaProposal,
} from "../models/client";
import type { ApprovedSchema, GenerateSchemaResponse, SchemaProposal } from "../models/types";
import { showToast } from "../../../shared/components/ui/Toast";

export type ProposalStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED";

export function useSchemaGenerationViewModel() {
  const [proposals, setProposals] = useState<SchemaProposal[]>([]);
  const [approvedSchemas, setApprovedSchemas] = useState<ApprovedSchema[]>([]);
  const [pending, setPending] = useState<SchemaProposal | null>(null);
  const [generated, setGenerated] = useState<GenerateSchemaResponse | null>(null);
  const [propertyName, setPropertyName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastImportedAssetTypeId, setLastImportedAssetTypeId] = useState<string | null>(null);

  const loadProposals = useCallback(async () => {
    try {
      const [rows, approved] = await Promise.all([getSchemaProposals(), getApprovedSchemas()]);
      setProposals(rows);
      setApprovedSchemas(approved);
      return rows;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load proposals");
    }
  }, []);

  useEffect(() => {
    void loadProposals();
  }, [loadProposals]);

  const runGenerate = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter an asset name first.");
      return;
    }
    setGenerating(true);
    setError(null);
    setNotice(null);
    setPending(null);
    setGenerated(null);
    try {
      const result = await generateSchemaDraft(trimmed);
      setGenerated(result);
      setPropertyName(result?.proposal_id ? "" : trimmed);
      const rows = await loadProposals();
      setPending(rows?.find((proposal) => proposal.proposal_id === result.proposal_id) ?? null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Schema generation failed");
      showToast(err instanceof Error ? err.message : "Schema generation failed", "error");
    } finally {
      setGenerating(false);
    }
  };

  const runApprove = async () => {
    if (!pending) return;
    setApproving(true);
    setError(null);
    setNotice(null);
    try {
      const result = await approveSchemaProposal(pending.proposal_id);
      setPending((prev) =>
        prev ? { ...prev, status: (result?.status as ProposalStatus) ?? prev.status } : prev
      );
      setGenerated(result);
      await loadProposals();
      if (result?.status === "APPROVED") {
        showToast("Schema approved", "success");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Approval failed");
      showToast(err instanceof Error ? err.message : "Approval failed", "error");
    } finally {
      setApproving(false);
    }
  };

  const runReject = async () => {
    if (!pending) return;
    setRejecting(true);
    setError(null);
    setNotice(null);
    try {
      await rejectSchemaProposal(pending.proposal_id, "Rejected by administrator");
      setPending((prev) => (prev ? { ...prev, status: "REJECTED" as ProposalStatus } : prev));
      await loadProposals();
      showToast("Schema proposal rejected", "success");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Rejection failed");
      showToast(err instanceof Error ? err.message : "Rejection failed", "error");
    } finally {
      setRejecting(false);
    }
  };

  const saveProposal = async (value: string, mode: "edit" | "revise") => {
    if (!pending) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      let updated: SchemaProposal;
      if (mode === "edit") {
        const schema: unknown = JSON.parse(value);
        if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
          throw new Error("Enter a JSON object for the schema.");
        }
        updated = await updateSchemaProposal(pending.proposal_id, schema as Record<string, unknown>);
      } else {
        updated = await reviseSchemaProposal(pending.proposal_id, value.trim());
      }
      setPending(updated);
      await loadProposals();
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to save the proposal");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const runImport = async (schemaId: string) => {
    setImporting(true);
    setError(null);
    setNotice(null);
    try {
      const result = await importGeneratedSchema(schemaId, true);
      setLastImportedAssetTypeId(result.assetTypeId);
      setNotice("Asset type imported successfully");
      showToast("Asset type imported", "success");
      await loadProposals();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Import failed");
      showToast(err instanceof Error ? err.message : "Import failed", "error");
    } finally {
      setImporting(false);
    }
  };

  const reload = loadProposals;

  return {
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
    reload,
  };
}
