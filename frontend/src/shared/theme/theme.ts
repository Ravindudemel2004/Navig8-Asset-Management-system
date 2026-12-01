import { useSyncExternalStore } from "react";
import { preference, resolveTheme, type Mode } from "./preference";
const key = "navig8.theme";
const query = window.matchMedia("(prefers-color-scheme: dark)");
function read() {
  try {
    return preference(localStorage.getItem(key));
  } catch {
    return "system" as const;
  }
}
let mode = read();
const listeners = new Set<() => void>();
function apply() {
  document.documentElement.dataset.theme = resolveTheme(mode, query.matches);
  listeners.forEach((fn) => fn());
}
query.addEventListener("change", apply);
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) {
    mode = read();
    apply();
  }
});
apply();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useTheme() {
  return useSyncExternalStore(subscribe, () => mode);
}
export function setTheme(value: Mode) {
  mode = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Keep the session preference when storage is unavailable. */
  }
  apply();
}
