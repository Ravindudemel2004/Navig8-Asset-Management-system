import { useExternalSystemViewModel } from "../viewmodels/useExternalSystemViewModel";
import { Button } from "../../../shared/components/ui/Button";
import { BookOpen } from "lucide-react";

export function LibraryPage() {
  const { links, loading, error } = useExternalSystemViewModel();
  const library = links.find((l) => l.system === "library");

  if (loading) return <div className="py-12 text-center text-muted">Loading facility link...</div>;
  if (error) return <div className="py-12 text-center text-danger">{error}</div>;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl">
        <picture>
          <source
            type="image/webp"
            srcSet="/images/hero/library-hero-640.webp 640w, /images/hero/library-hero-1280.webp 1280w, /images/hero/library-hero-1920.webp 1920w"
            sizes="100vw"
          />
          <img
            src="/images/hero/library-hero-1280.jpg"
            alt=""
            width="1600"
            height="900"
            className="h-56 w-full object-cover sm:h-64 lg:h-80"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-r from-ink/75 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-end p-8 sm:p-12">
          <div className="flex items-center gap-2 mb-2 text-teal">
            <BookOpen className="h-5 w-5" />
            <span className="font-medium">Library</span>
          </div>
          <h1 className="font-display text-3xl text-white sm:text-4xl">Library Catalogue</h1>
          <p className="mt-2 text-sm text-white/80 sm:text-base">
            Browse books, journals and reserve study rooms in the Faculty library.
          </p>
        </div>
      </section>

      <div className="rounded-xl border border-slate-100 bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <BookOpen className="h-5 w-5 text-muted" />
          <p className="text-muted">Browse the library catalogue.</p>
        </div>
        {!library?.url && <p className="mt-3 text-muted">The faculty has not configured this link.</p>}
        <Button disabled={!library?.url} onClick={() => window.open(library?.url ?? "#", "_blank", "noopener,noreferrer")} className="mt-4">
          Open Library Catalogue
        </Button>
      </div>
    </div>
  );
}