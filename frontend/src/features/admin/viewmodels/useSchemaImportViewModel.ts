import { useState, useEffect, useCallback } from "react";
import { getApprovedSchemas, previewSchemaImport, importSchema } from "../models/client";
import type { ApprovedSchema, SchemaImportPreview } from "../models/types";
import { showToast } from "../../../shared/components/ui/Toast";

export function useSchemaImportViewModel() {
  const [schemas, setSchemas] = useState<ApprovedSchema[]>([]);
  const [preview, setPreview] = useState<SchemaImportPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getApprovedSchemas();
      setSchemas(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load schemas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const previewSchema = async (schemaId: string) => {
    try {
      const data = await previewSchemaImport(schemaId);
      setPreview(data);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Preview failed", "error");
    }
  };

  const runImport = async (schemaId: string) => {
    try {
      await importSchema(schemaId, {});
      showToast("Schema imported", "success");
      setPreview(null);
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Import failed", "error");
    }
  };

  return { schemas, preview, loading, error, previewSchema, runImport, reload: load };
}