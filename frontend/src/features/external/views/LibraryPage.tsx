import { useExternalSystemViewModel } from "../viewmodels/useExternalSystemViewModel";
import { Button } from "../../../shared/components/ui/Button";

export function LibraryPage() {
  const { links, loading, error } = useExternalSystemViewModel();
  const library = links.find((l) => l.system === "library");

  if (loading) return <p>Loading facility link...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Library Catalogue</h1>
      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
        <p className="text-gray-500">Browse the library catalogue.</p>
        {!library?.url && <p>The faculty has not configured this link.</p>}
        <Button disabled={!library?.url} onClick={() => window.open(library?.url ?? "#", "_blank", "noopener,noreferrer")} className="mt-4">
          Open Library Catalogue
        </Button>
      </div>
    </div>
  );
}