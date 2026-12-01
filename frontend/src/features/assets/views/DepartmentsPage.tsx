import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Building2 } from "lucide-react";
import { useLocationsViewModel } from "../../admin/viewmodels/useLocationsViewModel";
import { EmptyState } from "../../../shared/components/ui/EmptyState";
import { isRoom, roomLabels } from "../models/locations";

export function DepartmentsPage() {
  const { locations, loading, error } = useLocationsViewModel();
  const [params] = useSearchParams();
  const filter = params.get("kind");
  const departments = locations.filter(location => location.kind === "department").map(department => ({
    ...department,
    rooms: locations.filter(room => room.parentId === department.id && isRoom(room.kind) && (!filter || room.kind === filter)),
  })).filter(department => !filter || department.rooms.length > 0);

  return (
    <div className="space-y-5 py-4">
      <header>
        <Link to="/" className="text-sm font-medium text-teal hover:underline">Home</Link>
        <h1 className="mt-2 font-display text-3xl text-ink">Departments and rooms</h1>
      </header>
      <nav aria-label="Room type" className="flex flex-wrap gap-2">
        {[["", "All rooms"], ...Object.entries(roomLabels)].map(([kind, label]) => (
          <Link
            key={kind}
            to={kind ? `/departments?kind=${kind}` : "/departments"}
            aria-current={(filter ?? "") === kind ? "page" : undefined}
            className={`rounded-md border border-slate-100 px-3 py-1.5 text-sm ${(filter ?? "") === kind ? "bg-navy text-on-accent" : "bg-card text-ink hover:bg-surface"}`}
          >{label}</Link>
        ))}
      </nav>
      {loading ? <p role="status" className="text-muted">Loading rooms…</p>
        : error ? <p role="alert" className="text-danger">{error}</p>
        : departments.length === 0 ? <EmptyState title="No rooms to show" description="Try another room type." />
        : departments.map(department => (
          <section key={department.id} className="rounded-xl border border-slate-100 bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><Building2 className="h-5 w-5 text-teal" aria-hidden="true" />{department.name}</h2>
              <Link className="text-sm font-medium text-teal hover:underline" to={`/assets?location=${encodeURIComponent(department.id)}`}>View department assets</Link>
            </div>
            {department.rooms.length === 0 ? <p className="mt-3 text-sm text-muted">No rooms listed yet.</p> : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {department.rooms.map(room => (
                  <li key={room.id}>
                    <Link className="flex h-full items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 hover:border-teal" to={`/assets?location=${encodeURIComponent(room.id)}`}>
                      <span className="text-sm font-medium text-ink">{room.name}<span className="block text-xs text-muted">{isRoom(room.kind) && roomLabels[room.kind]}</span></span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-teal" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
    </div>
  );
}
