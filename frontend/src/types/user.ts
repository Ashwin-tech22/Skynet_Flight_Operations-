export interface Base {
  id: number;
  name: string;
  code: string;
  location: string;
  created_at: string;
}

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'DISPATCHER' | 'INSTRUCTOR' | 'CFI' | 'CADET' | 'MAINTENANCE_OFFICER';
  base_id?: number;
  created_at: string;
  base?: Base;
}
