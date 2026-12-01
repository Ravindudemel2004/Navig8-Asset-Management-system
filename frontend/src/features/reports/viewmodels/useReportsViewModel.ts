import { useState, useEffect } from "react";
import { get } from "../../../shared/api/httpClient";

export type ReportType = "availability" | "utilization" | "maintenance";

export type ReportData =
  | { type: "availability" | "maintenance"; rows: { asset: string; status: string }[] }
  | { type: "utilization"; rows: { asset: string; approvedBookings: number }[] };

type ReportResult = { type: ReportType; revision: number } & (
  | { report: ReportData; error: null }
  | { report: null; error: string }
);

export function useReportsViewModel() {
  const [result, setResult] = useState<ReportResult | null>(null);
  const [reportType, setReportType] = useState<ReportType>("availability");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    get<ReportData>(`/api/v1/reports/${reportType}`, { signal: controller.signal })
      .then((report) => {
        if (!controller.signal.aborted) setResult({ type: reportType, revision, report, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          type: reportType,
          revision,
          report: null,
          error: err instanceof Error ? err.message : "Failed to load report",
        });
      });
    return () => controller.abort();
  }, [reportType, revision]);

  const current = result?.type === reportType && result.revision === revision ? result : null;
  return {
    report: current?.report ?? null,
    loading: current === null,
    error: current?.error ?? null,
    reportType,
    setReportType,
    reload: () => setRevision((value) => value + 1),
  };
}
