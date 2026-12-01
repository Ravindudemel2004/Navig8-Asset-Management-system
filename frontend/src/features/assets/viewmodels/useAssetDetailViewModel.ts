import { useState, useEffect, useCallback } from "react";
import { get } from "../../../shared/api/httpClient";
import type { Location } from "../models/locations";

export interface AssetDetail {
  id: string;
  name: string;
  typeId: string;
  attributes: Record<string, unknown>;
  status: string;
  bookable: boolean;
  photoUrl?: string | null;
  location?: Location | null;
  department?: Location | null;
}

export function useAssetDetailViewModel(id: string) {
  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAsset = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get<AssetDetail>(`/api/v1/assets/${id}`);
      setAsset(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load asset");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchAsset();
  }, [fetchAsset]);

  return { asset, loading, error, refresh: fetchAsset };
}
