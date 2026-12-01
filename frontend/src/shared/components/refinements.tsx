import React from "react";
import { clsx } from "clsx";
import { Search } from "lucide-react";
import { Input } from "../components/ui/Input";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchBar({ value, onChange, placeholder }: SearchBarProps) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder ?? "Search"}
        type="search"
        maxLength={200}
        className="pl-9"
      />
    </div>
  );
}

interface FilterPanelProps {
  availableFilters: string[];
  selectedFilters: string[];
  onToggleFilter: (filter: string) => void;
}

export function FilterPanel({
  availableFilters,
  selectedFilters,
  onToggleFilter,
}: FilterPanelProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {availableFilters.map((filter) => {
        const selected = selectedFilters.includes(filter);
        return (
          <button
            key={filter}
            onClick={() => onToggleFilter(filter)}
            className={clsx(
              "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
              selected
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
            )}
          >
            {filter}
          </button>
        );
      })}
    </div>
  );
}

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className="text-sm font-medium text-gray-900">{status}</span>;
}

interface BreadcrumbsProps {
  items: { label: string; href?: string }[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <React.Fragment key={index}>
          {index > 0 && <span className="text-gray-400">/</span>}
          {item.href ? (
            <a href={item.href} className="text-blue-600 hover:underline">
              {item.label}
            </a>
          ) : (
            <span className="font-medium text-gray-900">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
