import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getApprovedSchemas, previewSchemaImport, importSchema } from "../models/client";
import type { ApprovedSchema, SchemaImportPreview } from "../models/types";
import { showToast } from "../../../shared/components/ui/Toast";

export function useSchemaImportViewModel() {
  const navigate = useNavigate();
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
      const { assetTypeId } = await importSchema(schemaId, {});
      showToast("Schema imported", "success");
      navigate(`/admin/asset-management?typeId=${encodeURIComponent(assetTypeId)}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Import failed", "error");
    }
  };

  const onSchemaRemoved = (id: string) => {
    setSchemas(rows => rows.filter(schema => schema.id !== id));
  };

  return {
    schemas,
    preview: preview && schemas.some(schema => schema.id === preview.schemaId) ? preview : null,
    loading,
    error,
    previewSchema,
    runImport,
    onSchemaRemoved,
    reload: load,
  };
}
