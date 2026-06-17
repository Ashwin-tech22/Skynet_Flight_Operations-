import { User } from './user';
import { Aircraft } from './aircraft';

export type SortieStatus = 
  | 'SCHEDULED' 
  | 'RELEASED' 
  | 'AIRBORNE' 
  | 'LANDED' 
  | 'TRAINING_SUBMITTED' 
  | 'TRAINING_APPROVED' 
  | 'CLOSED' 
  | 'CANCELLED' 
  | 'AIRCRAFT_GROUNDED' 
  | 'RECOVERY_REQUIRED';

export interface Sortie {
  id: number;
  sortie_number: string;
  cadet_id?: number;
  instructor_id?: number;
  aircraft_id?: number;
  base_id?: number;
  lesson_type: string;
  scheduled_start: string;
  scheduled_end: string;
  actual_start?: string | null;
  actual_end?: string | null;
  status: SortieStatus;
  delay_minutes: number;
  recovery_decision?: string | null;
  created_at: string;
  updated_at: string;
  
  cadet?: User | null;
  instructor?: User | null;
  aircraft?: Aircraft | null;
}
