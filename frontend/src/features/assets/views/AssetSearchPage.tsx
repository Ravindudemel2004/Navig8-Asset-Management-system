import { Link } from "react-router-dom";
import { useAssetTypesViewModel } from "../../admin/viewmodels/useAssetTypesViewModel";
import { useAssetSearchViewModel } from "../viewmodels/useAssetSearchViewModel";
import { SearchBar } from "../../../shared/components/refinements";
import { Table } from "../../../shared/components/ui/Table";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";
import { useAuth } from "../../../shared/providers/AuthProvider";

const columns = [
  { key: "name", label: "Name" },
  { key: "typeId", label: "Type" },
  { key: "locationId", label: "Location" },
  { key: "status", label: "Status" },
];

export function AssetSearchPage() {
  const {
    assets,
    loading,
    error,
    query,
    setQuery, typeId, status,
    setTypeId,
    setStatus,
    search, page, setPage, totalPages,
  } = useAssetSearchViewModel();
  const { assetTypes } = useAssetTypesViewModel();
  const { user } = useAuth();


  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  const tableData = assets.map((a) => ({
    name: <Link className="text-blue-700" to={`/assets/${a.id}`}>{a.name}</Link>,
    typeId: assetTypes.find(t => t.id === a.typeId)?.name ?? a.typeId,
    locationId: a.locationId,
    status: a.status,
  }));

  return (
    <div className="py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900">Asset Search</h1>
        </div>
        {user && <span className="text-sm text-gray-500">Signed in as {user.email}</span>}
      </div>
      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <SearchBar value={query} onChange={setQuery} placeholder="Search assets..." />
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Type</label>
            <select aria-label="Asset type" value={typeId} onChange={e => setTypeId(e.target.value)}><option value="">All types</option>{assetTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Status</label>
            <select aria-label="Status" value={status} onChange={e => setStatus(e.target.value as typeof status)}><option value="">All statuses</option>{["available","maintenance","retired"].map(s => <option key={s}>{s}</option>)}</select>
          </div>
          <Button className="w-full" onClick={search}>
            Search
          </Button>
        </div>
        {loading ? <p>Loading assets...</p> : assets.length === 0 ? (
          <EmptyState
            title="No assets found"
            description="Try adjusting your search criteria."
          />
        ) : (
          <Table columns={columns} data={tableData} />
        )}
        {totalPages > 1 && <nav className="flex gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {totalPages}</span><button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button></nav>}
      </div>
    </div>
  );
}