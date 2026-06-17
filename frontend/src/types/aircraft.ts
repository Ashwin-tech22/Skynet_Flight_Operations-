export type AircraftStatus = 'READY' | 'SCHEDULED' | 'AIRBORNE' | 'LANDED' | 'GROUNDED' | 'MAINTENANCE';

export interface Aircraft {
  id: number;
  registration: string;
  aircraft_type: string;
  base_id?: number;
  status: AircraftStatus;
  tbo_remaining_hours: number;
  created_at: string;
  defect_count: number;
  active_defect_severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | null;
}
