export const modes = ["system", "light", "dark"] as const;
export type Mode = (typeof modes)[number];
export function preference(value: string | null): Mode {
  return value === "dark" || value === "light" ? value : "system";
}
export function resolveTheme(mode: Mode, systemDark: boolean) {
  return mode === "system" ? (systemDark ? "dark" : "light") : mode;
}
