import apiClient from './client';
import { Aircraft } from '../types/aircraft';
import { Defect } from '../types/trainingProgress';

export const getAircraft = async (): Promise<Aircraft[]> => {
  const response = await apiClient.get<Aircraft[]>('/aircraft');
  return response.data;
};

export const getAircraftDetail = async (id: number): Promise<Aircraft> => {
  const response = await apiClient.get<Aircraft>(`/aircraft/${id}`);
  return response.data;
};

export const groundAircraft = async (id: number): Promise<Aircraft> => {
  const response = await apiClient.patch<Aircraft>(`/aircraft/${id}/ground`);
  return response.data;
};

export const readyAircraft = async (id: number): Promise<Aircraft> => {
  const response = await apiClient.patch<Aircraft>(`/aircraft/${id}/ready`);
  return response.data;
};

export const getDefects = async (): Promise<Defect[]> => {
  const response = await apiClient.get<Defect[]>('/defects');
  return response.data;
};

export const reportDefect = async (data: {
  aircraft_id: number;
  description: string;
  severity: string;
  sortie_id?: number | null;
}): Promise<Defect> => {
  const response = await apiClient.post<Defect>('/defects', data);
  return response.data;
};

export const resolveDefect = async (id: number): Promise<Defect> => {
  const response = await apiClient.patch<Defect>(`/defects/${id}/resolve`);
  return response.data;
};
