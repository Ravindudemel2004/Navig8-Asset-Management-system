export const SUPPORTED_WORK = "supported_work";

export function supportedWorkTasks(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((task): task is string => typeof task === "string" && task.trim() !== "")
    : [];
}

export function readSupportedWork(value: FormDataEntryValue | null): string[] {
  return typeof value === "string"
    ? value.split(/\r?\n/).map(task => task.trim()).filter(Boolean)
    : [];
}
