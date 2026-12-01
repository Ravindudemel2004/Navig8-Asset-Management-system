import { useReportsViewModel } from "../viewmodels/useReportsViewModel";
import { Tabs } from "../../../shared/components/ui/Tabs";
import { Table } from "../../../shared/components/ui/Table";
import { EmptyState } from "../../../shared/components/ui/EmptyState";

const tabs = [
  { key: "availability", label: "Availability" },
  { key: "utilization", label: "Utilization" },
  { key: "maintenance", label: "Maintenance" },
];

export function ReportsPage() {
  const { report, loading, error, reportType, setReportType } = useReportsViewModel();

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
      <Tabs tabs={tabs} activeKey={reportType} onChange={(k) => setReportType(k as typeof reportType)} />
      {loading ? (
        <div className="py-12 text-center">Loading...</div>
      ) : error ? (
        <div className="py-12 text-center text-red-600">{error}</div>
      ) : !report?.rows?.length ? (
        <EmptyState title="No report data" description="There is no data for this report." />
      ) : (
        <Table
          columns={Object.keys(report.rows[0]).map((key) => ({ key, label: key }))}
          data={report.rows}
        />
      )}
    </div>
  );
}