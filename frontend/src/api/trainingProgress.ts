import apiClient from './client';
import { TrainingProgress } from '../types/trainingProgress';

export const submitTrainingProgress = async (data: {
  sortie_id: number;
  cadet_id: number;
  instructor_id: number;
  lesson_type: string;
  maneuver_score: number;
  communication_score: number;
  situational_awareness_score: number;
  remarks: string;
}): Promise<TrainingProgress> => {
  const response = await apiClient.post<TrainingProgress>('/training-progress', data);
  return response.data;
};

export const getTrainingProgress = async (sortieId: number): Promise<TrainingProgress> => {
  const response = await apiClient.get<TrainingProgress>(`/training-progress/${sortieId}`);
  return response.data;
};

export const approveTrainingProgress = async (id: number): Promise<TrainingProgress> => {
  const response = await apiClient.patch<TrainingProgress>(`/training-progress/${id}/approve`);
  return response.data;
};

export const rejectTrainingProgress = async (id: number, remarks: string): Promise<TrainingProgress> => {
  const response = await apiClient.patch<TrainingProgress>(`/training-progress/${id}/reject`, { remarks });
  return response.data;
};
