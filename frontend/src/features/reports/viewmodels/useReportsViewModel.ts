import { useState, useEffect, useCallback } from "react";
import { get } from "../../../shared/api/httpClient";

export interface ReportData {
  type: "availability" | "utilization" | "maintenance";
  rows: Record<string, unknown>[];
}

export function useReportsViewModel() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportType, setReportType] = useState<ReportData["type"]>("availability");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get<ReportData>(`/api/v1/reports/${reportType}`);
      setReport(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    } finally {
      setLoading(false);
    }
  }, [reportType]);

  useEffect(() => {
    void load();
  }, [load]);

  return { report, loading, error, reportType, setReportType, reload: load };
}