import { useState, useEffect, useCallback } from "react";
import { get } from "../../../shared/api/httpClient";
import type { AssetType } from "../../assets/models/types";

export function useAssetTypesViewModel() {
  const [assetTypes, setAssetTypes] = useState<AssetType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get<AssetType[]>("/api/v1/asset-types");
      setAssetTypes(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load asset types");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { assetTypes, loading, error, reload: load };
}