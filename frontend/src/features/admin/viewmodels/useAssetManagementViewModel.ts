import { useState, useEffect, useCallback } from "react";
import { get, del } from "../../../shared/api/httpClient";
import type { Asset } from "../../assets/models/types";
import { showToast } from "../../../shared/components/ui/Toast";

export function useAssetManagementViewModel() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get<{ assets: Asset[] }>("/api/v1/assets");
      setAssets(data.assets ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load assets");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    try {
      await del(`/api/v1/assets/${id}`);
      showToast("Asset deleted", "success");
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  return { assets, loading, error, remove, reload: load };
}