export type AttributeType =
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "enum"
  | "date"
  | "array"
  | "object";

export interface AttributeDefinition {
  key: string;
  label: string;
  type: AttributeType;
  required: boolean;
  unit?: string;
  options?: (string | number)[] | null;
  managed?: boolean;
  default?: unknown;
}

export interface AttributeValue {
  [key: string]: unknown;
}

export interface AssetType {
  id: string;
  name: string;
  version: number;
  attributes: AttributeDefinition[];
  createdAt: string;
  updatedAt: string;
}

export interface Asset {
  id: string;
  name: string;
  typeId: string;
  attributes: AttributeValue;
  locationId: string | null;
  photoUrl?: string | null;
  tags: string[];
  status: "available" | "maintenance" | "retired";
  createdAt: string;
  updatedAt: string;
}

export interface AssetSearchQuery {
  query?: string;
  typeId?: string;
  locationId?: string;
  tags?: string[];
  status?: Asset["status"];
  page?: number;
  pageSize?: number;
}

export interface AssetSearchResult {
  assets: Asset[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PaginatedResponse<T> {
  assets: T[];
  meta?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages?: number;
  };
}
