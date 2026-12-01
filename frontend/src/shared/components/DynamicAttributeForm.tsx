import type { AttributeDefinition, AttributeValue } from "../../features/assets/models/types";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";

interface DynamicAttributeFormProps {
  attributes: AttributeDefinition[];
  values: AttributeValue;
  onChange: (values: AttributeValue) => void;
  errors?: Record<string, string>;
}

export function DynamicAttributeForm({
  attributes,
  values,
  onChange,
  errors,
}: DynamicAttributeFormProps) {
  return (
    <div className="space-y-4">
      {attributes.map((attribute) => {
        const raw = values[attribute.key];
        const stringValue = raw === undefined || raw === null ? "" : String(raw);
        const error = errors?.[attribute.key];
        const setValue = (v: unknown) =>
          onChange({ ...values, [attribute.key]: v });

        return (
          <div key={attribute.key}>
            {attribute.type === "boolean" ? (
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={Boolean(raw)}
                  onChange={(e) => setValue(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {attribute.label}
              </label>
            ) : attribute.type === "enum" ? (
              <Select
                id={`attr-${attribute.key}`}
                label={attribute.label}
                value={stringValue}
                onChange={(e) => setValue(e.target.value)}
                error={error}
              >
                <option value="">Select {attribute.label}</option>
                {(attribute.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                id={`attr-${attribute.key}`}
                label={attribute.label}
                type={
                  attribute.type === "number"
                    ? "number"
                    : attribute.type === "date"
                    ? "date"
                    : "text"
                }
                value={stringValue}
                placeholder={
                  attribute.type === "array" ? "Comma separated" : undefined
                }
                onChange={(e) => setValue(e.target.value)}
                error={error}
              />
            )}
            {attribute.required && (
              <p className="mt-1 text-xs text-gray-400">Required</p>
            )}
          </div>
        );
      })}
    </div>
  );
}