export interface PropertySchemaField {
  name: string;
  type: 'string' | 'integer' | 'number' | 'boolean' | 'date' | 'array' | 'object';
  description: string;
  required: boolean;
  constraints: Record<string, any>;
  unit?: string;
  example?: string;
}

export interface PropertySchema {
  name: string;
  description: string;
  fields: PropertySchemaField[];
  json_schema?: any;
  id?: string;
  version?: number;
  created_at?: string;
  updated_at?: string;
}

export interface SchemaProposal {
  proposal_id: string;
  property_name: string;
  schema_definition: PropertySchema;
  status: 'pending_approval' | 'approved' | 'rejected';
  ai_provider: string;
  ai_model: string;
  prompt_version: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
  revision_number: number;
  rejection_reason?: string;
}

export interface ApprovedSchema {
  schema_id: string;
  property_name: string;
  schema_definition: PropertySchema;
  version: number;
  approved_by: string;
  approved_at: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_proposals: number;
  pending_approvals: number;
  approved_schemas: number;
  rejected_proposals: number;
}

export interface GenerateSchemaRequest {
  property_name: string;
}

export interface GenerateSchemaResponse {
  proposal_id: string;
  schema: PropertySchema;
  status: string;
}

export interface ReviseSchemaRequest {
  revision_instruction: string;
}

export interface RejectProposalRequest {
  reason: string;
}

export interface ApproveProposalRequest {
  approved_by: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  username: string;
  roles: string[];
}