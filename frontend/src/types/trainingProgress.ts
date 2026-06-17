export interface TrainingProgress {
  id: number;
  sortie_id: number;
  cadet_id: number;
  instructor_id: number;
  lesson_type: string;
  maneuver_score: number;
  communication_score: number;
  situational_awareness_score: number;
  remarks: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  submitted_at?: string;
  approved_by?: number;
  approved_at?: string;
}

export interface Defect {
  id: number;
  aircraft_id: number;
  sortie_id?: number;
  reported_by: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  status: 'ACTIVE' | 'RESOLVED';
  created_at: string;
  reporter_name?: string;
  aircraft_registration?: string;
}

export interface AuditLog {
  id: number;
  actor_id?: number;
  action: string;
  entity_type: string;
  entity_id: number;
  old_value?: string;
  new_value?: string;
  created_at: string;
  actor_name?: string;
  actor_role?: string;
}
