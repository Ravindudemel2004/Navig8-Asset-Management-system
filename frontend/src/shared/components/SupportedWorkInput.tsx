import { supportedWorkTasks } from "../../features/assets/models/supportedWork";

export function SupportedWorkInput({
  id,
  name,
  value,
  required,
}: {
  id: string;
  name: string;
  value?: unknown;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">Supported work</label>
      <textarea
        id={id}
        name={name}
        defaultValue={supportedWorkTasks(value).join("\n")}
        required={required}
        rows={3}
        aria-describedby={`${id}-help`}
        className="block w-full rounded-md border border-slate-300 bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-teal"
      />
      <p id={`${id}-help`} className="text-xs text-muted">
        Enter one task per line. These are the tasks people can search for.
      </p>
    </div>
  );
}
