import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { LoginResponse, User } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

class ApiService {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          this.logout();
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );

    const storedToken = localStorage.getItem('access_token');
    if (storedToken) {
      this.setToken(storedToken);
    }
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('access_token', token);
  }

  logout() {
    this.token = null;
    localStorage.removeItem('access_token');
  }

  getToken(): string | null {
    return this.token;
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);

    const response = await this.client.post<LoginResponse>('/auth/token', params.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    this.setToken(response.data.access_token);
    return response.data;
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<User>('/auth/me');
    return response.data;
  }

  async generateSchema(propertyName: string, apiKey?: string, model?: string) {
    const params: Record<string, any> = {};
    if (apiKey) params.api_key = apiKey;
    if (model) params.model = model;
    const response = await this.client.post('/generate', { property_name: propertyName, ...params });
    return response.data;
  }

  async listProposals(params?: { status?: string; property_name?: string; limit?: number; offset?: number }) {
    const response = await this.client.get('/proposals', { params });
    return response.data;
  }

  async getProposal(proposalId: string) {
    const response = await this.client.get(`/proposals/${proposalId}`);
    return response.data;
  }

  async updateProposal(proposalId: string, schemaDefinition: any) {
    const response = await this.client.put(`/proposals/${proposalId}`, { schema_definition: schemaDefinition });
    return response.data;
  }

  async reviseProposal(proposalId: string, revisionInstruction: string, apiKey?: string, model?: string) {
    const params: Record<string, any> = { revision_instruction: revisionInstruction };
    if (apiKey) params.api_key = apiKey;
    if (model) params.model = model;
    const response = await this.client.post(`/proposals/${proposalId}/revise`, params);
    return response.data;
  }

  async rejectProposal(proposalId: string, reason: string) {
    const response = await this.client.post(`/proposals/${proposalId}/reject`, { reason });
    return response.data;
  }

  async approveProposal(proposalId: string) {
    const response = await this.client.post(`/approvals/proposals/${proposalId}/approve`, {});
    return response.data;
  }

  async listApprovedSchemas(params?: { property_name?: string; limit?: number; offset?: number }) {
    const response = await this.client.get('/schemas', { params });
    return response.data;
  }

  async getApprovedSchema(schemaId: string) {
    const response = await this.client.get(`/schemas/${schemaId}`);
    return response.data;
  }

  async getSchemaVersions(schemaId: string) {
    const response = await this.client.get(`/schemas/${schemaId}/versions`);
    return response.data;
  }

  async exportSchemaJson(schemaId: string) {
    const response = await this.client.get(`/schemas/${schemaId}/export`);
    return response.data;
  }

  async getDashboardStats() {
    const response = await this.client.get('/schemas/dashboard/stats');
    return response.data;
  }
}

export const api = new ApiService();