import apiClient from './client';
import { AuditLog } from '../types/trainingProgress';

export const getAuditLogs = async (filters?: {
  entity_type?: string;
  entity_id?: number;
  actor_role?: string;
  action?: string;
}): Promise<AuditLog[]> => {
  const response = await apiClient.get<AuditLog[]>('/audit-logs', { params: filters });
  return response.data;
};
