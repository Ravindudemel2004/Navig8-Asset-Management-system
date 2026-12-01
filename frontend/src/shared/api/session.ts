export const SESSION_TOKEN_KEY = "token";
export const SESSION_EXPIRED_EVENT = "navig8:session-expired";

export function getSessionToken(): string | null {
  return typeof window === "undefined" ? null : window.localStorage.getItem(SESSION_TOKEN_KEY);
}

export function getSessionExpiration(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && Number.isFinite(exp * 1000) ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function expireSession(token: string): void {
  if (getSessionToken() !== token) return;
  window.localStorage.removeItem(SESSION_TOKEN_KEY);
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}
