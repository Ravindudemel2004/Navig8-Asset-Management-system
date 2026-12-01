import { get, post, patch, del, postMultipart } from "../../../shared/api/httpClient";
import type { Asset, AssetType, AssetSearchQuery, PaginatedResponse } from "./types";

export async function searchAssets(
  query: AssetSearchQuery,
  signal?: AbortSignal,
): Promise<PaginatedResponse<Asset>> {
  return get<PaginatedResponse<Asset>>("/api/v1/assets", { params: query, signal });
}

export async function getAsset(id: string): Promise<Asset> {
  return get<Asset>(`/api/v1/assets/${id}`);
}

export async function createAsset(
  data: Omit<Asset, "id" | "createdAt" | "updatedAt">
): Promise<Asset> {
  return post<Asset>("/api/v1/assets", data);
}

export async function uploadAssetPhoto(assetId: string, file: File): Promise<Asset> {
  const formData = new FormData();
  formData.append("file", file);
  return postMultipart<Asset>(`/api/v1/assets/${assetId}/photo`, formData);
}

export async function updateAsset(
  id: string,
  data: Partial<Omit<Asset, "id" | "createdAt" | "updatedAt">>
): Promise<Asset> {
  return patch<Asset>(`/api/v1/assets/${id}`, data);
}

export function updateAssetSupportedWork(id: string, tasks: string[]): Promise<Asset> {
  return patch<Asset>(`/api/v1/assets/${encodeURIComponent(id)}/supported-work`, { tasks });
}

export async function deleteAsset(id: string): Promise<void> {
  return del<void>(`/api/v1/assets/${id}`);
}

export async function getAssetTypes(): Promise<AssetType[]> {
  return get<AssetType[]>("/api/v1/asset-types");
}

export async function getAssetType(id: string): Promise<AssetType> {
  return get<AssetType>(`/api/v1/asset-types/${id}`);
}

export async function updateAssetType(
  id: string,
  data: Partial<AssetType>
): Promise<AssetType> {
  return patch<AssetType>(`/api/v1/asset-types/${id}`, data);
}

export function deleteAssetType(id: string): Promise<void> {
  return del<void>(`/api/v1/asset-types/${encodeURIComponent(id)}`);
}
