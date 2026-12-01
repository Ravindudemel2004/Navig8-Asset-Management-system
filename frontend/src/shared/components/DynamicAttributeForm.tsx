import type { AttributeDefinition, AttributeValue } from "../../features/assets/models/types";
import { readSupportedWork, SUPPORTED_WORK } from "../../features/assets/models/supportedWork";
import { SupportedWorkInput } from "./SupportedWorkInput";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";

const fieldName = (key: string) => `attribute:${key}`;

export function readAttributeValues(form: FormData, attributes: AttributeDefinition[]): AttributeValue {
  const entries = attributes.flatMap((attribute): [string, unknown][] => {
    const raw = form.get(fieldName(attribute.key));
    if (attribute.key === SUPPORTED_WORK) {
      return [[attribute.key, readSupportedWork(raw)]];
    }
    if (typeof raw !== "string" || raw === "") return [];

    let value: unknown = raw;
    if (attribute.type === "integer" || attribute.type === "number") {
      value = Number(raw);
      if (!Number.isFinite(value) || (attribute.type === "integer" && !Number.isInteger(value))) {
        throw new Error(`${attribute.label} needs a valid ${attribute.type}.`);
      }
    } else if (attribute.type === "boolean") {
      value = raw === "true";
    } else if (attribute.type === "enum") {
      value = attribute.options?.[Number(raw)];
      if (value === undefined) throw new Error(`Select an option for ${attribute.label}.`);
    } else if (attribute.type === "array" || attribute.type === "object") {
      try {
        value = JSON.parse(raw);
      } catch {
        throw new Error(`${attribute.label} needs a valid JSON ${attribute.type}.`);
      }
      const valid = attribute.type === "array"
        ? Array.isArray(value)
        : value !== null && typeof value === "object" && !Array.isArray(value);
      if (!valid) throw new Error(`${attribute.label} needs a JSON ${attribute.type}.`);
    }
    return [[attribute.key, value]];
  });
  return Object.fromEntries(entries);
}

export function DynamicAttributeForm({ attributes }: { attributes: AttributeDefinition[] }) {
  return (
    <div className="space-y-4">
      {attributes.map((attribute) => {
        const props = {
          id: `attr-${attribute.key}`,
          name: fieldName(attribute.key),
          label: attribute.unit ? `${attribute.label} (${attribute.unit})` : attribute.label,
          required: attribute.required,
        };
        if (attribute.key === SUPPORTED_WORK) {
          return (
            <SupportedWorkInput
              key={attribute.key}
              id={props.id}
              name={props.name}
              required={attribute.required}
              value={attribute.default}
            />
          );
        }
        if (attribute.type === "boolean") {
          return (
            <Select key={attribute.key} {...props}>
              <option value="">Select an option</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </Select>
          );
        }
        if (attribute.type === "enum") {
          return (
            <Select key={attribute.key} {...props}>
              <option value="">Select an option</option>
              {attribute.options?.map((option, index) => (
                <option key={index} value={index}>{option}</option>
              ))}
            </Select>
          );
        }
        const numeric = attribute.type === "integer" || attribute.type === "number";
        return (
          <Input
            key={attribute.key}
            {...props}
            type={numeric ? "number" : attribute.type === "date" ? "date" : "text"}
            step={attribute.type === "integer" ? 1 : numeric ? "any" : undefined}
            placeholder={attribute.type === "array" ? '["item"]' : attribute.type === "object" ? '{"key": "value"}' : undefined}
          />
        );
      })}
    </div>
  );
}
