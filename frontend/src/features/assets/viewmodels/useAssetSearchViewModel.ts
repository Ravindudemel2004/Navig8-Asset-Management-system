import { useState, useCallback, useEffect, useRef } from "react";
import { useAuth } from "../../../shared/providers/AuthProvider";
import { searchAssets } from "../models/client";
import type { Asset } from "../models/types";

export function useAssetSearchViewModel(locationId = "") {
  const [assets, setAssets] = useState<Asset[]>([]);
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [typeId, setTypeId] = useState("");
  const [status, setStatus] = useState<Asset["status"] | "">("");
  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(0);
  const pending = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const search = useCallback(async () => {
    if (authLoading) return;
    clearTimeout(timer.current);
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError(null);
    try {
      const response = await searchAssets({
        page,
        query: query.trim() || undefined,
        typeId: typeId || undefined,
        locationId: locationId || undefined,
        status: status || undefined,
      }, controller.signal);
      if (controller.signal.aborted) return;
      setTotalPages(response.meta?.totalPages ?? 0);
      setAssets(response.assets ?? []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Search failed";
      if (!controller.signal.aborted) setError(message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [authLoading, query, typeId, status, page, locationId]);

  useEffect(() => {
    if (authLoading) return;
    timer.current = setTimeout(search, query.trim() ? 200 : 0);
    return () => {
      clearTimeout(timer.current);
      pending.current?.abort();
    };
  }, [authLoading, query, search, user?.id]);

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
