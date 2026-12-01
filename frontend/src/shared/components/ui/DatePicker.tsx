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
      {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
      <input
        type="datetime-local" aria-label={label} required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          error ? "border-red-500" : "border-gray-300"
        }`}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}