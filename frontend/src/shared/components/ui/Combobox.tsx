import React from "react";
import { clsx } from "clsx";

export interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxProps {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

export function Combobox({
  options,
  value,
  onChange,
  placeholder = "Search...",
  label,
  className,
}: ComboboxProps) {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className={clsx("relative flex flex-col gap-1.5", className)}>
      {label && <label className="text-sm font-medium text-ink">{label}</label>}
      <input
        type="text"
        className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal"
        placeholder={placeholder}
        value={open ? query : selected?.label ?? ""}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && (
        <ul className="absolute top-full z-10 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-100 bg-card shadow-lg">
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">No results</li>
          ) : (
            filtered.map((opt) => (
              <li
                key={opt.value}
                className="cursor-pointer px-3 py-2 text-sm hover:bg-surface"
                onClick={() => {
                  onChange(opt.value);
                  setQuery("");
                  setOpen(false);
                }}
              >
                {opt.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}