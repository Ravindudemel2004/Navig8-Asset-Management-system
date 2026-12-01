import { get, post, put } from "../../../shared/api/httpClient";
import type {
  AdminUser,
  Location,
  Tag,
  ApprovedSchema,
  SchemaImportPreview,
  GenerateSchemaResponse,
  SchemaProposal,
} from "./types";

export async function getUsers(): Promise<AdminUser[]> {
  return get<AdminUser[]>("/api/v1/users");
}

export async function getLocations(): Promise<Location[]> {
  return get<Location[]>("/api/v1/locations");
}

export async function createLocation(data: Omit<Location, "id">): Promise<Location> {
  return post<Location>("/api/v1/locations", data);
}

export async function getTags(): Promise<Tag[]> {
  return get<Tag[]>("/api/v1/tags");
}

export async function getApprovedSchemas(): Promise<ApprovedSchema[]> {
  return get<ApprovedSchema[]>("/api/v1/schema-import/schemas");
}

export async function previewSchemaImport(
  schemaId: string
): Promise<SchemaImportPreview> {
  return get<SchemaImportPreview>(`/api/v1/schema-import/${schemaId}/preview`);
}

export async function importSchema(
  schemaId: string,
  settings: Record<string, unknown>
): Promise<{ assetTypeId: string }> {
  return post<{ assetTypeId: string }>(`/api/v1/schema-import/${schemaId}/import`, settings);
}

export async function generateSchemaDraft(
  propertyName: string
): Promise<GenerateSchemaResponse> {
  return post<GenerateSchemaResponse>("/api/v1/schema-generation/generate", {
    property_name: propertyName,
  });
}

export async function getSchemaProposals(status?: string): Promise<SchemaProposal[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return get<SchemaProposal[]>(`/api/v1/schema-generation/proposals${query}`);
}

export async function approveSchemaProposal(
  proposalId: string
): Promise<GenerateSchemaResponse> {
  return post<GenerateSchemaResponse>(
    `/api/v1/schema-generation/proposals/${proposalId}/approve`,
    {}
  );
}

export function updateSchemaProposal(proposalId: string, schema: Record<string, unknown>) {
  return put<SchemaProposal>(`/api/v1/schema-generation/proposals/${proposalId}`, {
    schema_definition: schema,
  });
}

export function reviseSchemaProposal(proposalId: string, instruction: string) {
  return post<SchemaProposal>(`/api/v1/schema-generation/proposals/${proposalId}/revise`, {
    revision_instruction: instruction,
  });
}

export async function rejectSchemaProposal(
  proposalId: string,
  reason: string
): Promise<GenerateSchemaResponse> {
  return post<GenerateSchemaResponse>(
    `/api/v1/schema-generation/proposals/${proposalId}/reject`,
    { reason }
  );
}

export async function importGeneratedSchema(
  schemaId: string,
  bookable: boolean
): Promise<{ assetTypeId: string }> {
  return post<{ assetTypeId: string }>(
    `/api/v1/schema-generation/schemas/${schemaId}/import`,
    { bookable }
  );
}
