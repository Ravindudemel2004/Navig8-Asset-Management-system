import { clsx } from "clsx";

interface TabsProps {
  tabs: { key: string; label: string }[];
  activeKey: string;
  onChange: (key: string) => void;
}

export function Tabs({ tabs, activeKey, onChange }: TabsProps) {
  return (
    <div className="border-b border-slate-100">
      <nav className="-mb-px flex gap-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={clsx(
              "whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors",
              activeKey === tab.key
                ? "border-teal text-teal"
                : "border-transparent text-muted hover:border-slate-300 hover:text-ink"
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}