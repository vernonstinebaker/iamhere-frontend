import type {
  AuditLog,
  CheckIn,
  CheckInWithDetails,
  Desk,
  LoginResponse,
  LoginUser,
  User,
  Zone,
} from "./types.ts";

const API_BASE = "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const token = localStorage.getItem("auth_token");

  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (!headers.has("Prefer")) {
    headers.set("Prefer", "return=minimal");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 204) {
      // No content - success for updates/deletes
      return null as unknown as T;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.message || data.error || "API request failed",
        response.status,
        data,
      );
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError("Network error", 500, error);
  }
}

export const api = {
  auth: {
    login: async (
      username: string,
      password: string,
    ): Promise<LoginResponse> => {
      return await request<LoginResponse>("/rpc/login_user", {
        method: "POST",
        body: JSON.stringify({ p_username: username, p_password: password }),
      });
    },

    register: async (
      username: string,
      password: string,
      role: "user" | "admin" = "user",
    ): Promise<{ success: boolean; user_id?: string; error?: string }> => {
      return await request<
        { success: boolean; user_id?: string; error?: string }
      >(
        "/rpc/register_user",
        {
          method: "POST",
          body: JSON.stringify({
            p_username: username,
            p_password: password,
            p_role: role,
          }),
        },
      );
    },

    logout: () => {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("user_info");
      localStorage.removeItem("remember_me");
      localStorage.removeItem("session_expires_at");
    },

    /**
     * Logs out the user with audit logging.
     * Call this instead of logout() when the user explicitly logs out.
     * This records the logout in the audit log before clearing local auth.
     */
    logoutWithAudit: async () => {
      // Try to call the server logout endpoint to record in audit log
      // Ignore errors - we'll clear local auth regardless
      try {
        await request<{ success: boolean; message?: string }>(
          "/rpc/logout_user",
          {
            method: "POST",
            body: JSON.stringify({}),
          },
        );
      } catch {
        // Ignore - server may be unreachable but we should still logout locally
      }

      // Clear local auth state
      api.auth.logout();
    },

    getToken: () => {
      return localStorage.getItem("auth_token");
    },

    getUser: (): LoginUser | null => {
      const userInfo = localStorage.getItem("user_info");
      return userInfo ? JSON.parse(userInfo) : null;
    },

    setAuth: (token: string, user: LoginUser, rememberMe: boolean = true) => {
      localStorage.setItem("auth_token", token);
      localStorage.setItem("user_info", JSON.stringify(user));
      localStorage.setItem("remember_me", rememberMe ? "true" : "false");

      if (!rememberMe) {
        // Session expires in 1 hour if "Remember me" is not checked
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);
        localStorage.setItem("session_expires_at", expiresAt.toISOString());
      } else {
        localStorage.removeItem("session_expires_at");
      }
    },

    isSessionExpired: (): boolean => {
      const rememberMe = localStorage.getItem("remember_me") === "true";
      if (rememberMe) {
        return false; // Never expires if "Remember me" is checked
      }

      const expiresAtStr = localStorage.getItem("session_expires_at");
      if (!expiresAtStr) {
        return false; // No expiry set
      }

      const expiresAt = new Date(expiresAtStr);
      return new Date() > expiresAt;
    },

    isAuthenticated: (): boolean => {
      const hasToken = !!localStorage.getItem("auth_token");
      if (!hasToken) return false;

      // Check if session has expired
      if (api.auth.isSessionExpired()) {
        api.auth.logout();
        return false;
      }

      return true;
    },

    isAdmin: (): boolean => {
      const user = api.auth.getUser();
      return user?.role === "admin";
    },
  },

  desks: {
    list: async (
      params?: { is_active?: boolean; zone?: string },
    ): Promise<Desk[]> => {
      const queryParams = new URLSearchParams();
      if (params?.is_active !== undefined) {
        queryParams.append("is_active", `eq.${params.is_active}`);
      }
      if (params?.zone) {
        queryParams.append("zone", `eq.${params.zone}`);
      }

      return await request<Desk[]>(
        `/desks?order=name${
          queryParams.toString() ? `&${queryParams.toString()}` : ""
        }`,
      );
    },

    get: async (id: string): Promise<Desk> => {
      return await request<Desk>(`/desks?id=eq.${id}`);
    },

    create: async (
      desk: Omit<Desk, "id" | "created_at" | "updated_at" | "deleted_at">,
    ): Promise<Desk> => {
      return await request<Desk>("/desks", {
        method: "POST",
        body: JSON.stringify(desk),
      });
    },

    update: async (
      id: string,
      updates: Partial<Desk>,
    ): Promise<void> => {
      await request<void>(`/desks?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
    },

    delete: async (id: string): Promise<void> => {
      await request(`/desks?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({ deleted_at: new Date().toISOString() }),
      });
    },
  },

  zones: {
    list: async (params?: { is_active?: boolean }): Promise<Zone[]> => {
      const queryParams = new URLSearchParams();
      if (params?.is_active !== undefined) {
        queryParams.append("is_active", `eq.${params.is_active}`);
      }

      return await request<Zone[]>(
        `/zones?order=name${
          queryParams.toString() ? `&${queryParams.toString()}` : ""
        }`,
      );
    },

    get: async (id: string): Promise<Zone> => {
      return await request<Zone>(`/zones?id=eq.${id}`);
    },

    create: async (
      zone: Omit<Zone, "id" | "created_at" | "updated_at" | "deleted_at">,
    ): Promise<Zone> => {
      return await request<Zone>("/zones", {
        method: "POST",
        body: JSON.stringify(zone),
      });
    },

    update: async (
      id: string,
      updates: Partial<Zone>,
    ): Promise<void> => {
      await request<void>(`/zones?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
    },

    delete: async (id: string): Promise<void> => {
      await request(`/zones?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({ deleted_at: new Date().toISOString() }),
      });
    },
  },

  checkIns: {
    checkIn: async (
      deskId: string,
      forceCheckout: boolean = false,
    ): Promise<{
      success: boolean;
      check_in_id?: string;
      desk_id?: string;
      desk_name?: string;
      check_in_time?: string;
      error?: string;
      conflict?: boolean;
    }> => {
      return await request("/rpc/check_in_user", {
        method: "POST",
        body: JSON.stringify({
          p_desk_id: deskId,
          p_force_checkout: forceCheckout,
        }),
      });
    },

    checkOut: async (
      checkInId?: string,
    ): Promise<{
      success: boolean;
      check_in_id?: string;
      check_in_time?: string;
      check_out_time?: string;
      duration_seconds?: number;
      error?: string;
    }> => {
      return await request("/rpc/check_out_user", {
        method: "POST",
        body: JSON.stringify(checkInId ? { p_check_in_id: checkInId } : {}),
      });
    },

    getStatus: async (
      userId?: string,
    ): Promise<{
      success: boolean;
      checked_in?: boolean;
      check_in_id?: string;
      desk_id?: string;
      check_in_time?: string;
      duration_seconds?: number;
      error?: string;
    }> => {
      return await request("/rpc/get_user_status", {
        method: "POST",
        body: JSON.stringify(userId ? { p_user_id: userId } : {}),
      });
    },

    getActive: async (): Promise<CheckInWithDetails[]> => {
      return await request<CheckInWithDetails[]>("/v_active_check_ins");
    },

    getHistory: async (
      userId?: string,
    ): Promise<CheckInWithDetails[]> => {
      const queryParams = new URLSearchParams();
      if (userId) {
        queryParams.append("user_id", `eq.${userId}`);
      }
      return await request<CheckInWithDetails[]>(
        `/v_check_in_history?order=check_in_time.desc${
          queryParams.toString() ? `&${queryParams.toString()}` : ""
        }`,
      );
    },

    getMyHistory: (): Promise<CheckIn[]> => {
      const user = api.auth.getUser();
      if (!user) return Promise.resolve([]);
      return api.checkIns.getHistory(user.id);
    },
  },

  users: {
    list: async (params?: {
      role?: "user" | "admin";
      is_active?: boolean;
    }): Promise<User[]> => {
      const queryParams = new URLSearchParams();
      if (params?.role) {
        queryParams.append("role", `eq.${params.role}`);
      }
      if (params?.is_active !== undefined) {
        queryParams.append("is_active", `eq.${params.is_active}`);
      }

      return await request<User[]>(
        `/users?select=id,username,role,is_active,created_at,last_login&order=username${
          queryParams.toString() ? `&${queryParams.toString()}` : ""
        }`,
      );
    },

    get: async (id: string): Promise<User> => {
      return await request<User>(
        `/users?id=eq.${id}&select=id,username,role,is_active,created_at,last_login`,
      );
    },

    create: async (
      user: Omit<User, "id" | "created_at" | "updated_at" | "deleted_at">,
    ): Promise<User> => {
      return await request<User>("/rpc/register_user", {
        method: "POST",
        body: JSON.stringify({
          p_username: user.username,
          p_password: user.password_hash,
          p_role: user.role,
        }),
      });
    },

    update: async (
      id: string,
      updates: Partial<User>,
    ): Promise<void> => {
      await request<void>(`/users?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
    },

    delete: async (id: string): Promise<void> => {
      await request(`/users?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({ deleted_at: new Date().toISOString() }),
      });
    },
  },

  auditLogs: {
    list: async (params?: {
      action_type?: string;
      entity_type?: string;
      limit?: number;
      offset?: number;
    }): Promise<AuditLog[]> => {
      const queryParams = new URLSearchParams();
      if (params?.action_type) {
        queryParams.append("action_type", `eq.${params.action_type}`);
      }
      if (params?.entity_type) {
        queryParams.append("entity_type", `eq.${params.entity_type}`);
      }
      if (params?.limit) {
        queryParams.append("limit", params.limit.toString());
      }
      if (params?.offset) {
        queryParams.append("offset", params.offset.toString());
      }

      return await request<AuditLog[]>(
        `/v_audit_logs?order=created_at.desc${
          queryParams.toString() ? `&${queryParams.toString()}` : ""
        }`,
      );
    },
  },
};
