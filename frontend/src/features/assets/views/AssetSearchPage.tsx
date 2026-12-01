import { Link, useSearchParams } from "react-router-dom";
import { Library, BookOpen, Dumbbell, Mic, FlaskConical, Presentation, Search } from "lucide-react";
import { useAssetTypesViewModel } from "../../admin/viewmodels/useAssetTypesViewModel";
import { useAssetSearchViewModel } from "../viewmodels/useAssetSearchViewModel";
import { SearchBar } from "../../../shared/components/refinements";
import { Table } from "../../../shared/components/ui/Table";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { Button } from "../../../shared/components/ui/Button";
import { useAuth } from "../../../shared/providers/AuthProvider";
import { SUPPORTED_WORK, supportedWorkTasks } from "../models/supportedWork";
import { roomPath } from "../models/locations";
import { useLocationsViewModel } from "../../admin/viewmodels/useLocationsViewModel";

const columns = [
  { key: "name", label: "Name" },
  { key: "work", label: "Supported work" },
  { key: "typeId", label: "Type" },
  { key: "locationId", label: "Location" },
  { key: "status", label: "Status" },
];

const categories = [
  { label: "Library", icon: Library, href: "/external/library" },
  { label: "Study rooms", icon: BookOpen, href: "/departments?kind=study_room" },
  { label: "Sports", icon: Dumbbell, href: "/external/gym" },
  { label: "Auditorium", icon: Mic, href: "/external/auditorium" },
  { label: "Labs", icon: FlaskConical, href: "/departments?kind=lab" },
  { label: "Lecture rooms", icon: Presentation, href: "/departments?kind=lecture_room" },
];

export function AssetSearchPage() {
  const [params, setParams] = useSearchParams();
  const locationId = params.get("location") ?? "";
  const { locations } = useLocationsViewModel();
  const placesById = new Map(locations.map(place => [place.id, place]));
  const selectedPlace = placesById.get(locationId);
  const {
    assets,
    loading,
    error,
    query,
    setQuery, typeId, status,
    setTypeId,
    setStatus,
    search, page, setPage, totalPages,
  } = useAssetSearchViewModel(locationId);
  const { assetTypes } = useAssetTypesViewModel();
  const { user } = useAuth();
  const canSearchWork = !user?.roles.includes("admin");

  if (error) return <div className="py-12 text-center text-danger">{error}</div>;

  const tableData = assets.map((a) => ({
    name: <Link className="text-teal hover:underline" to={`/assets/${a.id}`}>{a.name}</Link>,
    work: (
      <span className="block max-w-xs whitespace-normal">
        {supportedWorkTasks(a.attributes[SUPPORTED_WORK]).join(" · ") || "—"}
      </span>
    ),
    typeId: assetTypes.find(t => t.id === a.typeId)?.name ?? a.typeId,
    locationId: a.locationId && placesById.has(a.locationId)
      ? roomPath(placesById.get(a.locationId)!, locations) : "Room not assigned",
    status: a.status,
  }));

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl">
        <picture>
          <source
            type="image/webp"
            srcSet="/images/hero/home-hero-640.webp 640w, /images/hero/home-hero-1280.webp 1280w, /images/hero/home-hero-1920.webp 1920w"
            sizes="100vw"
          />
          <img
            src="/images/hero/home-hero-1280.jpg"
            alt=""
            width="1600"
            height="900"
            fetchPriority="high"
            className="h-56 w-full object-cover sm:h-64 lg:h-80"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-r from-ink/75 to-transparent" />
        <div className="relative z-10 flex h-full max-w-2xl flex-col justify-center p-8 sm:p-12">
          <h1 className="font-display text-3xl text-white sm:text-4xl">
            What do you want to book?
          </h1>
          <p className="mt-2 text-sm text-white/80 sm:text-base">
            {canSearchWork ? "Find an asset by name or by what you need to do." : "Search laboratories, study rooms, sports facilities and more."}
          </p>
          <form className="mt-6 flex flex-col gap-3 sm:flex-row" onSubmit={event => {
            event.preventDefault();
            void search();
          }}>
            <SearchBar value={query} onChange={setQuery} placeholder={canSearchWork ? "Asset name or task" : "Asset name"} />
            <Button type="submit" className="shrink-0">
              <Search className="h-4 w-4" /> Search
            </Button>
          </form>
        </div>
      </section>

      {/* Category tiles */}
      <section>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.label}
              to={cat.href}
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-100 bg-card p-4 text-center shadow-sm transition-colors hover:border-teal hover:bg-surface"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal/10 text-teal">
                <cat.icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-ink">{cat.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Search results */}
      <section className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-ink">{selectedPlace ? roomPath(selectedPlace, locations) : "Browse assets"}</h2>
            <Link to="/departments" className="text-sm font-medium text-teal hover:underline">Browse departments and rooms</Link>
          </div>
          {user && <span className="text-sm text-muted">Signed in as {user.email}</span>}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase text-muted">Type</label>
            <select
              aria-label="Asset type"
              value={typeId}
              onChange={e => setTypeId(e.target.value)}
              className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal"
            >
              <option value="">All types</option>
              {assetTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase text-muted">Status</label>
            <select
              aria-label="Status"
              value={status}
              onChange={e => setStatus(e.target.value as typeof status)}
              className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal"
            >
              <option value="">All statuses</option>
              {["available","maintenance","retired"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="asset-location-filter" className="text-xs font-medium uppercase text-muted">Location</label>
            <select id="asset-location-filter" value={locationId} onChange={event => {
              const next = new URLSearchParams(params);
              if (event.target.value) next.set("location", event.target.value);
              else next.delete("location");
              setPage(1);
              setParams(next);
            }} className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
              <option value="">All departments and rooms</option>
              {locations.map(place => <option key={place.id} value={place.id}>{roomPath(place, locations)}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-6">
          {loading ? <p className="text-muted">Loading assets...</p> : assets.length === 0 ? (
            <EmptyState
              illustration="/images/empty-states/no-results.svg"
              title="No assets found"
              description={canSearchWork ? "Try another asset name or task, or change the filters." : "Try another asset name or change the filters."}
            />
          ) : (
            <Table columns={canSearchWork ? columns : columns.filter(column => column.key !== "work")} data={tableData} />
          )}
        </div>
        {totalPages > 1 && (
          <nav className="mt-4 flex gap-4">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </nav>
        )}
      </section>
    </div>
  );
}
