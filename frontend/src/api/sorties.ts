import apiClient from './client';
import { Sortie } from '../types/sortie';

export const getSorties = async (): Promise<Sortie[]> => {
  const response = await apiClient.get<Sortie[]>('/sorties');
  return response.data;
};

export const getSortie = async (id: number): Promise<Sortie> => {
  const response = await apiClient.get<Sortie>(`/sorties/${id}`);
  return response.data;
};

export const createSortie = async (data: {
  cadet_id: number;
  instructor_id: number;
  aircraft_id: number;
  base_id: number;
  lesson_type: string;
  scheduled_start: string;
  scheduled_end: string;
}): Promise<Sortie> => {
  const response = await apiClient.post<Sortie>('/sorties', data);
  return response.data;
};

export const releaseSortie = async (id: number): Promise<Sortie> => {
  const response = await apiClient.patch<Sortie>(`/sorties/${id}/release`);
  return response.data;
};

export const markAirborne = async (id: number): Promise<Sortie> => {
  const response = await apiClient.patch<Sortie>(`/sorties/${id}/airborne`);
  return response.data;
};

export const markLanded = async (id: number): Promise<Sortie> => {
  const response = await apiClient.patch<Sortie>(`/sorties/${id}/landed`);
  return response.data;
};

export const cancelSortie = async (id: number): Promise<Sortie> => {
  const response = await apiClient.patch<Sortie>(`/sorties/${id}/cancel`);
  return response.data;
};

export const closeSortie = async (id: number): Promise<Sortie> => {
  const response = await apiClient.patch<Sortie>(`/sorties/${id}/close`);
  return response.data;
};

export const submitRecoveryDecision = async (id: number, recovery_decision: string): Promise<Sortie> => {
  const response = await apiClient.patch<Sortie>(`/sorties/${id}/recovery`, { recovery_decision });
  return response.data;
};
