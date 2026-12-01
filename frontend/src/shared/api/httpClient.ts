import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosError,
} from "axios";
import { expireSession, getSessionToken } from "./session";

export interface ApiError {
  code: string;
  message: string;
  details: unknown | null;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const anonymousAuthEndpoints = new Set(["/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/token"]);

const httpClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  paramsSerializer: { indexes: null },
  headers: {
    "Content-Type": "application/json",
  },
});

httpClient.interceptors.request.use(
  (config) => {
    const token = anonymousAuthEndpoints.has(config.url ?? "") ? null : getSessionToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

httpClient.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const token = getSessionToken();
      if (token && error.config?.headers.get("Authorization") === `Bearer ${token}`) {
        expireSession(token);
      }
    }
    const responseData = error.response?.data as
      | { detail?: string; error?: { code?: string; message?: string; details?: unknown } }
      | undefined;
    const message = responseData?.error?.message ?? responseData?.detail ?? error.message ?? "An unexpected error occurred";
    const code = responseData?.error?.code ?? "UNKNOWN_ERROR";
    const details = responseData?.error?.details ?? null;
    return Promise.reject(Object.assign(new Error(message), { code, details }));
  }
);

export function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return httpClient.get(url, config) as unknown as Promise<T>;
}

export function post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return httpClient.post(url, data, config) as unknown as Promise<T>;
}

export function postMultipart<T>(url: string, formData: FormData): Promise<T> {
  return httpClient.post(url, formData as unknown as AxiosRequestConfig["data"], {
    headers: { "Content-Type": "multipart/form-data" },
  }) as unknown as Promise<T>;
}

export function put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return httpClient.put(url, data, config) as unknown as Promise<T>;
}

export function patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return httpClient.patch(url, data, config) as unknown as Promise<T>;
}

export function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return httpClient.delete(url, config) as unknown as Promise<T>;
}

export { httpClient };
