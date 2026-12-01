import { useState, useEffect, useCallback } from "react";
import { deleteAssetType, getAssetTypes } from "../../assets/models/client";
import type { AssetType } from "../../assets/models/types";

export function useAssetTypesViewModel() {
  const [assetTypes, setAssetTypes] = useState<AssetType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAssetTypes();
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

  const remove = async (id: string) => {
    await deleteAssetType(id);
    setAssetTypes(types => types.filter(type => type.id !== id));
  };

  return { assetTypes, loading, error, reload: load, remove };
}
