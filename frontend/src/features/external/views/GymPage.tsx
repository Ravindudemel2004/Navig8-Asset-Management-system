import { useExternalSystemViewModel } from "../viewmodels/useExternalSystemViewModel";
import { Button } from "../../../shared/components/ui/Button";

export function GymPage() {
  const { links, loading, error } = useExternalSystemViewModel();
  const gym = links.find((l) => l.system === "gym");

  if (loading) return <p>Loading facility link...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <div className="py-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Gym Management</h1>
      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
        <p className="text-gray-500">Connect to the gym booking system.</p>
        {!gym?.url && <p>The faculty has not configured this link.</p>}
        <Button disabled={!gym?.url} onClick={() => window.open(gym?.url ?? "#", "_blank", "noopener,noreferrer")} className="mt-4">
          Open Gym System
        </Button>
      </div>
    </div>
  );
}