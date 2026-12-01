interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
  className?: string;
}

export function DatePicker({ value, onChange, label, error, className }: DatePickerProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      {label && <label className="text-sm font-medium text-ink">{label}</label>}
      <input
        type="datetime-local" aria-label={label} required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`block w-full rounded-md border px-3 py-2 text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal ${
          error ? "border-coral" : "border-slate-300"
        }`}
      />
      {error && <p className="text-xs text-coral">{error}</p>}
    </div>
  );
}