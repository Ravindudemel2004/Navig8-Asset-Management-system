import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import { get, post, type ApiError } from "../api/httpClient";
import { expireSession, getSessionExpiration, getSessionToken, SESSION_EXPIRED_EVENT, SESSION_TOKEN_KEY } from "../api/session";

export interface User {
  id: string;
  email: string;
  name: string;
  roles: string[];
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [session, setSession] = useState<{ token: string; user: User | null } | null>(() => {
    const token = getSessionToken();
    return token ? { token, user: null } : null;
  });
  const token = session?.token;
  const user = session?.user ?? null;
  const profileToken = user ? undefined : token;

  useEffect(() => {
    const redirectToLogin = () => {
      setSession(null);
      navigate("/login", { replace: true });
    };
    const syncTabs = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage || (event.key && event.key !== SESSION_TOKEN_KEY)) return;
      const saved = getSessionToken();
      if (saved) setSession(current => current?.token === saved ? current : { token: saved, user: null });
      else if (token) redirectToLogin();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, redirectToLogin);
    window.addEventListener("storage", syncTabs);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, redirectToLogin);
      window.removeEventListener("storage", syncTabs);
    };
  }, [navigate, token]);

  useEffect(() => {
    if (!token) return;
    const deadline = getSessionExpiration(token);
    if (deadline === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const checkExpiration = () => {
      clearTimeout(timer);
      const remaining = deadline - Date.now();
      if (remaining <= 0) expireSession(token);
      else timer = setTimeout(checkExpiration, Math.min(remaining, 2_147_483_647));
    };
    checkExpiration();
    window.addEventListener("focus", checkExpiration);
    document.addEventListener("visibilitychange", checkExpiration);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", checkExpiration);
      document.removeEventListener("visibilitychange", checkExpiration);
    };
  }, [token]);

  useEffect(() => {
    if (!profileToken || getSessionToken() !== profileToken) return;
    const controller = new AbortController();
    get<User>("/api/v1/auth/me", { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted && getSessionToken() === profileToken) {
        setSession({ token: profileToken, user: data });
      }
    }).catch(() => {
      if (!controller.signal.aborted && getSessionToken() === profileToken) {
        window.localStorage.removeItem(SESSION_TOKEN_KEY);
        setSession(null);
      }
    });
    return () => controller.abort();
  }, [profileToken]);

  const login = async (email: string, password: string) => {
    const data = await post<{ token: string; user: User }>("/api/v1/auth/login", { email, password });
    window.localStorage.setItem(SESSION_TOKEN_KEY, data.token);
    setSession({ token: data.token, user: data.user });
    return data.user;
  };

  const logout = () => {
    window.localStorage.removeItem(SESSION_TOKEN_KEY);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading: Boolean(profileToken), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

export function RouteGuard({ children }: { children?: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children ? <>{children}</> : <Outlet />;
}

export function AdminRouteGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.roles.includes("admin")) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export type { ApiError };
