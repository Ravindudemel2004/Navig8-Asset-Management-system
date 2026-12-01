import type { AttributeDefinition, AttributeValue } from "../../features/assets/models/types";

interface AttributeListProps {
  attributes: AttributeDefinition[];
  values: AttributeValue;
}

export function AttributeList({ attributes, values }: AttributeListProps) {
  const entries = Object.entries(values).filter(([key]) =>
    attributes.some((a) => a.key === key)
  );

  return (
    <dl className="divide-y divide-gray-200 rounded-lg border border-gray-200">
      {entries.map(([key, value]) => {
        const attribute = attributes.find((a) => a.key === key);
        return (
          <div
            key={key}
            className="flex items-start justify-between gap-4 px-6 py-3"
          >
            <dt className="text-sm font-medium text-gray-500">
              {attribute?.label ?? key}
            </dt>
            <dd className="text-sm text-gray-900">{String(value)}</dd>
          </div>
        );
      })}
      {entries.length === 0 && (
        <div className="px-6 py-3 text-sm text-gray-400">No attributes</div>
      )}
    </dl>
  );
}