import { apiClient } from "@/lib/api/client";

export interface AuditLog {
  id: string;
  userId?: string | null;
  userName?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  resourceLabel?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  changes?: any;
  status: string;
  locationId?: string | null;
  locationName?: string | null;
  timestamp: string;
}

export interface AuditLogQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  userId?: string;
  resource?: string;
  resourceId?: string;
  action?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface AuditLogListResponse {
  items: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class AuditService {
  private readonly basePath = "/audit-logs";

  async getAuditLogs(params?: AuditLogQueryParams): Promise<AuditLogListResponse> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append("page", params.page.toString());
    if (params?.limit) queryParams.append("limit", params.limit.toString());
    if (params?.search) queryParams.append("search", params.search);
    if (params?.userId) queryParams.append("userId", params.userId);
    if (params?.resource) queryParams.append("resource", params.resource);
    if (params?.resourceId) queryParams.append("resourceId", params.resourceId);
    if (params?.action) queryParams.append("action", params.action);
    if (params?.status) queryParams.append("status", params.status);
    if (params?.dateFrom) queryParams.append("dateFrom", params.dateFrom);
    if (params?.dateTo) queryParams.append("dateTo", params.dateTo);
    if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
    if (params?.sortOrder) queryParams.append("sortOrder", params.sortOrder);

    const queryString = queryParams.toString();
    const url = queryString ? `${this.basePath}?${queryString}` : this.basePath;

    return apiClient.get<AuditLogListResponse>(url);
  }

  async getAuditLogById(id: string): Promise<AuditLog> {
    return apiClient.get<AuditLog>(`${this.basePath}/${id}`);
  }
}

export const auditService = new AuditService();


