import { useState } from "react";
import { BarChart2, CalendarCheck, CircleCheck, Package, RefreshCw, Search, Wrench } from "lucide-react";
import { Badge } from "../../../shared/components/ui/Badge";
import { Button } from "../../../shared/components/ui/Button";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Skeleton } from "../../../shared/components/ui/Skeleton";
import { useReportsViewModel, type ReportData, type ReportType } from "../viewmodels/useReportsViewModel";

const reports = {
  availability: {
    label: "Availability",
    icon: CircleCheck,
    title: "Asset availability",
    description: "Current status of assets in the catalog.",
    emptyTitle: "No assets in the catalog",
  },
  utilization: {
    label: "Utilization",
    icon: BarChart2,
    title: "Bookings by asset",
    description: "All-time approved bookings, ranked from highest to lowest.",
    emptyTitle: "No assets to report on",
  },
  maintenance: {
    label: "Maintenance",
    icon: Wrench,
    title: "Maintenance queue",
    description: "Assets currently marked for maintenance.",
    emptyTitle: "No assets under maintenance",
  },
} satisfies Record<ReportType, { label: string; icon: typeof Package; title: string; description: string; emptyTitle: string }>;

const reportTypes: ReportType[] = ["availability", "utilization", "maintenance"];
const numberFormat = new Intl.NumberFormat();

function AssetStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "active":
    case "available":
      return <Badge variant="success">Available</Badge>;
    case "maintenance":
      return <Badge variant="warning">Maintenance</Badge>;
    case "retired":
      return <Badge>Retired</Badge>;
    default:
      return <Badge>{status || "Unknown"}</Badge>;
  }
}

function ReportSummary({ report }: { report: ReportData }) {
  let metrics;
  if (report.type === "utilization") {
    metrics = [
      { label: "Approved bookings", value: report.rows.reduce((total, row) => total + row.approvedBookings, 0), icon: CalendarCheck },
      { label: "Assets with bookings", value: report.rows.filter(row => row.approvedBookings > 0).length, icon: CircleCheck },
      { label: "Assets tracked", value: report.rows.length, icon: Package },
    ];
  } else if (report.type === "maintenance") {
    metrics = [{ label: "Assets under maintenance", value: report.rows.length, icon: Wrench }];
  } else {
    metrics = [
      { label: "Assets tracked", value: report.rows.length, icon: Package },
      { label: "Available", value: report.rows.filter(row => ["active", "available"].includes(row.status)).length, icon: CircleCheck },
      { label: "Under maintenance", value: report.rows.filter(row => row.status === "maintenance").length, icon: Wrench },
    ];
  }

  return (
    <dl className={`grid gap-3 ${metrics.length > 1 ? "sm:grid-cols-3" : ""}`}>
      {metrics.map(({ label, value, icon: Icon }, index) => (
        <div key={label} className={`flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 sm:block sm:p-5 ${index === 0 ? "bg-navy-50" : "bg-card"}`}>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-sm font-medium text-muted">{label}</dt>
            <Icon aria-hidden="true" className="hidden h-5 w-5 shrink-0 text-teal sm:block" />
          </div>
          <dd className="text-2xl font-semibold tabular-nums text-ink sm:mt-2 sm:text-3xl">{numberFormat.format(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReportRows({ report, query }: { report: ReportData; query: string }) {
  const term = query.trim().toLocaleLowerCase();
  const matches = (asset: string) => asset.toLocaleLowerCase().includes(term);
  const utilization = report.type === "utilization";
  const maxBookings = report.type === "utilization"
    ? report.rows.reduce((max, row) => Math.max(max, row.approvedBookings), 0)
    : 0;
  const rows = report.type === "utilization"
    ? report.rows.filter(row => matches(row.asset)).sort((a, b) => b.approvedBookings - a.approvedBookings || a.asset.localeCompare(b.asset))
    : report.rows.filter(row => matches(row.asset));

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<Search aria-hidden="true" className="h-7 w-7" />}
        title="No matching assets"
        description="Try a different asset name."
      />
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">{reports[report.type].title}</caption>
          <thead className="border-y border-slate-100 bg-surface text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-medium sm:px-6">Asset</th>
              <th scope="col" className="px-4 py-3 text-right font-medium sm:px-6">
                {utilization ? "Approved bookings" : "Status"}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => (
              <tr key={`${row.asset}-${index}`} className="hover:bg-surface">
                <th scope="row" className="break-words px-4 py-3.5 text-left font-medium text-ink sm:px-6">{row.asset}</th>
                <td className="px-4 py-3.5 text-right sm:px-6">
                  {"approvedBookings" in row ? (
                    <div className="flex items-center justify-end gap-3">
                      <div aria-hidden="true" className="hidden h-2 w-full max-w-36 overflow-hidden rounded-full bg-slate-100 sm:block">
                        <div
                          className="h-full rounded-full bg-teal"
                          style={{ width: `${maxBookings ? row.approvedBookings / maxBookings * 100 : 0}%` }}
                        />
                      </div>
                      <span className="min-w-7 font-semibold tabular-nums text-ink">{numberFormat.format(row.approvedBookings)}</span>
                    </div>
                  ) : (
                    <AssetStatusBadge status={row.status} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status" className="border-t border-slate-100 px-4 py-3 text-xs text-muted sm:px-6">
        {term ? `${numberFormat.format(rows.length)} of ${numberFormat.format(report.rows.length)} assets` :
          `${numberFormat.format(rows.length)} ${rows.length === 1 ? "asset" : "assets"}`}
      </p>
    </>
  );
}

export function ReportsPage() {
  const { report, loading, error, reportType, setReportType, reload } = useReportsViewModel();
  const [query, setQuery] = useState("");
  const { title, description, emptyTitle, icon: ReportIcon } = reports[reportType];

  return (
    <div className="mx-auto max-w-6xl space-y-5 py-3 sm:space-y-6 sm:py-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-ink">Reports</h1>
        <Button variant="secondary" size="sm" disabled={loading} onClick={reload}>
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          Refresh
        </Button>
      </header>

      <nav aria-label="Report type" className="grid gap-2 rounded-xl border border-slate-100 bg-card p-2 sm:grid-cols-3">
        {reportTypes.map(type => {
          const { icon: Icon, label } = reports[type];
          const selected = type === reportType;
          return (
            <button
              key={type}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                if (selected) return;
                setQuery("");
                setReportType(type);
              }}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                selected ? "bg-navy text-on-accent" : "text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              {label}
            </button>
          );
        })}
      </nav>

      <div aria-busy={loading} className="space-y-5">
        {report && <ReportSummary report={report} />}
        <section aria-labelledby="report-heading" className="overflow-hidden rounded-xl border border-slate-100 bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
            <div>
              <h2 id="report-heading" className="text-lg font-semibold text-ink">{title}</h2>
              <p className="mt-1 text-sm text-muted">{description}</p>
            </div>
            {report && report.rows.length > 0 && (
              <label className="relative w-full sm:w-56">
                <span className="sr-only">Search by asset name</span>
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  placeholder="Search assets"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  className="w-full rounded-lg border border-slate-100 bg-card py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
                />
              </label>
            )}
          </div>
          {loading ? (
            <div role="status" className="space-y-4 border-t border-slate-100 px-4 py-6 sm:px-6">
              <span className="sr-only">Loading report</span>
              {[0, 1, 2].map(row => <Skeleton key={row} className="h-5 w-full" />)}
            </div>
          ) : error ? (
            <div role="alert" className="border-t border-slate-100 px-4 py-8 text-center sm:px-6">
              <p className="text-sm text-danger">{error}</p>
              <Button className="mt-3" size="sm" variant="secondary" onClick={reload}>Try again</Button>
            </div>
          ) : report && report.rows.length > 0 ? (
            <ReportRows report={report} query={query} />
          ) : (
            <EmptyState title={emptyTitle} icon={<ReportIcon aria-hidden="true" className="h-7 w-7" />} className="border-t border-slate-100" />
          )}
        </section>
      </div>
    </div>
  );
}
