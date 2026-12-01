import { useState, useCallback, useEffect, useRef } from "react";
import { get } from "../../../shared/api/httpClient";
import type { Asset, AssetSearchQuery, PaginatedResponse } from "../models/types";

export function useAssetSearchViewModel() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [typeId, setTypeId] = useState("");
  const [status, setStatus] = useState<Asset["status"] | "">("");
  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(0);
  const latest = useRef(0);
  const search = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const params: AssetSearchQuery = { page };
      if (query) params.query = query;
      if (typeId) params.typeId = typeId;
      if (status) params.status = status;
      const response = await get<PaginatedResponse<Asset>>("/api/v1/assets", { params });
      if (request !== latest.current) return;
      setTotalPages(response.meta?.totalPages ?? 0);
      setAssets(response.assets ?? []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Search failed";
      if (request === latest.current) setError(message);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [query, typeId, status, page]);

  useEffect(() => { const timer = setTimeout(search, 200); return () => { clearTimeout(timer); latest.current++; }; }, [search]);

  return {
    assets,
    loading,
    error,
    query,
    setQuery: (value: string) => { setPage(1); setQuery(value); },
    setTypeId: (value: string) => { setPage(1); setTypeId(value); },
    setStatus: (value: Asset["status"] | "") => { setPage(1); setStatus(value); },
    totalPages,
    typeId, status,
    search,
    page,
    setPage,
  };
}