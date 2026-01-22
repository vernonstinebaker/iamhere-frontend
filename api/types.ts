export type UserRole = "user" | "admin";

export interface User {
  id: string;
  username: string;
  password_hash?: string;
  role: UserRole;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Desk {
  id: string;
  name: string;
  zone: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Zone {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CheckIn {
  id: string;
  user_id: string;
  desk_id: string;
  check_in_time: string;
  check_out_time: string | null;
  duration_seconds: number | null;
  forced_checkout: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CheckInWithDetails extends CheckIn {
  username?: string;
  desk_name?: string;
  desk_zone?: string;
}

export interface AuditLog {
  id: string;
  admin_user_id: string | null;
  admin_username: string | null;
  action_type: "create" | "update" | "delete" | "login" | "logout";
  entity_type: "user" | "desk" | "check_in" | "zone";
  entity_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface LoginUser {
  id: string;
  username: string;
  role: UserRole;
}

export interface LoginResponse {
  success: boolean;
  token?: string;
  user?: LoginUser;
  expires_at?: string;
  error?: string;
}

export interface CheckInResponse {
  success: boolean;
  check_in_id?: string;
  desk_id?: string;
  desk_name?: string;
  check_in_time?: string;
  error?: string;
  conflict?: boolean;
  message?: string;
  current_desk_id?: string;
  requested_desk_id?: string;
  // Desk occupied fields
  occupied?: boolean;
  occupied_by?: string;
  occupied_since?: string;
}

export interface CheckOutResponse {
  success: boolean;
  check_in_id?: string;
  check_in_time?: string;
  check_out_time?: string;
  duration_seconds?: number;
  error?: string;
}

export interface UserStatusResponse {
  success: boolean;
  checked_in?: boolean;
  check_in_id?: string;
  desk_id?: string;
  desk_name?: string;
  check_in_time?: string;
  duration_seconds?: number;
  error?: string;
}
