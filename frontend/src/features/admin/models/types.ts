export interface AdminUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
  createdAt: string;
}

export interface Location {
  id: string;
  name: string;
  building?: string;
  floor?: string;
}

export interface Tag {
  id: string;
  name: string;
}

export interface ApprovedSchema {
  id: string;
  title: string;
  description?: string;
  approvedAt: string;
}

export interface SchemaImportPreview {
  schemaId: string;
  draft: {
    name: string;
    attributes: { key: string; label: string; type: string; required: boolean }[];
  };
  warnings: string[];
}

export interface GenerateSchemaResponse {
  proposal_id: string;
  schema: Record<string, unknown>;
  status: string;
}

export interface SchemaProposal {
  proposal_id: string;
  property_name: string;
  schema_definition: Record<string, unknown>;
  status: string;
  ai_provider: string;
  ai_model: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AssetPhoto {
  id: string;
  assetId: string;
  url: string;
  thumbnailUrl: string;
  fileName: string;
  uploadedAt: string;
}