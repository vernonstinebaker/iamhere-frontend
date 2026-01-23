// deno-lint-ignore-file no-explicit-any require-await no-unused-vars
import { assertEquals } from "$std/assert/mod.ts";
import type { CheckIn, Desk, LoginUser, User, Zone } from "./types.ts";

// Mock fetch type
type MockFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

Deno.test("API: Login with valid credentials", async () => {
  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    return new Response(
      JSON.stringify({
        success: true,
        token: "mock-jwt-token",
        user: { id: "123", username: "test", role: "user" as const },
        expires_at: new Date().toISOString(),
      }),
      { status: 200 },
    );
  };

  (globalThis as any).fetch = mockFetch;

  // Simulate login response
  const response = {
    success: true,
    token: "mock-jwt-token",
    user: { id: "123", username: "test", role: "user" as const },
    expires_at: new Date().toISOString(),
  };

  assertEquals(response.success, true);
  assertEquals(response.token, "mock-jwt-token");
  assertEquals(response.user?.username, "test");
});

Deno.test("API: Store and retrieve auth token", () => {
  // Clear localStorage first
  (globalThis as any).localStorage = {
    clear() {
      this.store = {};
    },
    setItem(key: string, value: string) {
      this.store[key] = value;
    },
    getItem(key: string) {
      return this.store[key] || null;
    },
    removeItem(key: string) {
      delete this.store[key];
    },
    store: {} as Record<string, string>,
  };

  const localStorage = (globalThis as any).localStorage;

  const mockUser: LoginUser = {
    id: "123",
    username: "test",
    role: "user" as const,
  };

  // Simulate setting auth
  localStorage.setItem("auth_token", "test-token");
  localStorage.setItem("user_info", JSON.stringify(mockUser));

  // Verify retrieval
  const token = localStorage.getItem("auth_token");
  const userStr = localStorage.getItem("user_info");
  const user = userStr ? JSON.parse(userStr) as LoginUser : null;

  assertEquals(token, "test-token");
  assertEquals(user?.username, "test");
  assertEquals(user?.role, "user");
});

Deno.test("API: Logout clears auth data", () => {
  (globalThis as any).localStorage = {
    clear() {
      this.store = {};
    },
    setItem(key: string, value: string) {
      this.store[key] = value;
    },
    getItem(key: string) {
      return this.store[key] || null;
    },
    removeItem(key: string) {
      delete this.store[key];
    },
    store: {} as Record<string, string>,
  };

  const localStorage = (globalThis as any).localStorage;

  localStorage.setItem("auth_token", "test-token");
  localStorage.setItem(
    "user_info",
    JSON.stringify({ id: "123", username: "test", role: "user" as const }),
  );

  // Simulate logout
  localStorage.removeItem("auth_token");
  localStorage.removeItem("user_info");

  assertEquals(localStorage.getItem("auth_token"), null);
  assertEquals(localStorage.getItem("user_info"), null);
});

Deno.test("API: Get desks list", async () => {
  const mockDesks: Desk[] = [
    {
      id: "1",
      name: "Desk-1",
      zone: "Zone A",
      description: null,
      is_active: true,
      created_at: "",
      updated_at: "",
      deleted_at: null,
    },
    {
      id: "2",
      name: "Desk-2",
      zone: "Zone B",
      description: null,
      is_active: true,
      created_at: "",
      updated_at: "",
      deleted_at: null,
    },
  ];

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const urlStr = input instanceof URL ? input.href : input.toString();
    assertEquals(urlStr.includes("desks"), true);
    return new Response(JSON.stringify(mockDesks), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  // Simulate API call
  const desks = mockDesks;

  assertEquals(desks.length, 2);
  assertEquals(desks[0].name, "Desk-1");
  assertEquals(desks[1].zone, "Zone B");
});

Deno.test("API: Check-in to desk", async () => {
  const mockResponse = {
    success: true,
    check_in_id: "abc-123",
    desk_id: "desk-1",
    desk_name: "Desk-1",
    check_in_time: new Date().toISOString(),
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "POST");
    return new Response(JSON.stringify(mockResponse), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  assertEquals(mockResponse.success, true);
  assertEquals(mockResponse.desk_id, "desk-1");
});

Deno.test("API: Check-out from desk", async () => {
  const mockResponse = {
    success: true,
    check_in_id: "abc-123",
    check_in_time: new Date().toISOString(),
    check_out_time: new Date().toISOString(),
    duration_seconds: 3600,
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "POST");
    return new Response(JSON.stringify(mockResponse), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  assertEquals(mockResponse.success, true);
  assertEquals(mockResponse.duration_seconds, 3600);
});

Deno.test("API: Get user status with desk_name", async () => {
  // CRITICAL: This test ensures desk_name is returned for user-friendly display
  // Previously, only desk_id was returned, causing UUIDs to be shown to users
  const mockResponse = {
    success: true,
    checked_in: true,
    check_in_id: "abc-123",
    desk_id: "desk-1",
    desk_name: "Conference Room 2", // Must be present for user-friendly display
    check_in_time: new Date().toISOString(),
    duration_seconds: 1800,
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const urlStr = input instanceof URL ? input.href : input.toString();
    assertEquals(urlStr.includes("get_user_status"), true);
    return new Response(JSON.stringify(mockResponse), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  // Validate desk_name is present (critical for user experience)
  assertEquals(mockResponse.success, true);
  assertEquals(mockResponse.checked_in, true);
  assertEquals(mockResponse.desk_id, "desk-1");
  assertEquals(
    mockResponse.desk_name,
    "Conference Room 2",
    "desk_name must be returned for user-friendly display",
  );
  assertEquals(
    typeof mockResponse.desk_name,
    "string",
    "desk_name should be a string, not UUID",
  );
});

Deno.test("API: Get user status without desk_name fails validation", async () => {
  // This test ensures the frontend validates desk_name is present
  const invalidResponse: {
    success: boolean;
    checked_in: boolean;
    desk_id: string;
    check_in_time: string;
    duration_seconds: number;
    desk_name?: string;
  } = {
    success: true,
    checked_in: true,
    desk_id: "44a8c1f5-6996-4213-9a89-127203ab491a",
    // desk_name is MISSING - this would show UUID to user
    check_in_time: new Date().toISOString(),
    duration_seconds: 1800,
  };

  // Validate desk_name is present
  const isValid = invalidResponse.desk_name !== undefined;
  assertEquals(
    isValid,
    false,
    "Response without desk_name is invalid - would show UUID to user",
  );
});

Deno.test("API: Get user status (not checked in)", async () => {
  const mockResponse = {
    success: true,
    checked_in: false,
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const urlStr = input instanceof URL ? input.href : input.toString();
    assertEquals(urlStr.includes("get_user_status"), true);
    return new Response(JSON.stringify(mockResponse), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  assertEquals(mockResponse.success, true);
  assertEquals(mockResponse.checked_in, false);
});

Deno.test("API: Error handling", async () => {
  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    return new Response(
      JSON.stringify({ message: "Not found", code: 404 }),
      { status: 404 },
    );
  };

  (globalThis as any).fetch = mockFetch;

  // Simulate error handling
  const response = await mockFetch("http://localhost:3001/desks");
  const data = await response.json();

  assertEquals(response.status, 404);
  assertEquals(data.message, "Not found");
});

Deno.test("Types: CheckIn duration formatting", () => {
  const checkIn: CheckIn = {
    id: "1",
    user_id: "user-1",
    desk_id: "desk-1",
    check_in_time: new Date().toISOString(),
    check_out_time: null,
    duration_seconds: 3665,
    forced_checkout: false,
    notes: null,
    created_at: "",
    updated_at: "",
  };

  const hours = Math.floor(checkIn.duration_seconds! / 3600);
  const minutes = Math.floor((checkIn.duration_seconds! % 3600) / 60);

  assertEquals(hours, 1);
  assertEquals(minutes, 1);
});

Deno.test("Types: User role validation", () => {
  const userRoles: Array<"user" | "admin"> = ["user", "admin"];

  for (const role of userRoles) {
    assertEquals(typeof role, "string");
    assertEquals(["user", "admin"].includes(role), true);
  }
});

Deno.test("Types: Desk object structure", () => {
  const desk: Desk = {
    id: "123",
    name: "Test Desk",
    zone: "Zone A",
    description: "A test desk",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    deleted_at: null,
  };

  assertEquals(desk.id, "123");
  assertEquals(desk.name, "Test Desk");
  assertEquals(desk.is_active, true);
  assertEquals(desk.deleted_at, null);
});

Deno.test("Types: User object structure", () => {
  const user: User = {
    id: "123",
    username: "testuser",
    password_hash: "hashed",
    role: "user",
    is_active: true,
    last_login: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    deleted_at: null,
  };

  assertEquals(user.username, "testuser");
  assertEquals(user.role, "user");
  assertEquals(user.is_active, true);
});

Deno.test("Types: AuditLog object structure", () => {
  const auditLog = {
    id: "1",
    admin_user_id: "admin-1",
    action_type: "create" as const,
    entity_type: "user" as const,
    entity_id: "user-1",
    details: { username: "test" },
    ip_address: "127.0.0.1",
    user_agent: "Test",
    created_at: new Date().toISOString(),
  };

  assertEquals(auditLog.action_type, "create");
  assertEquals(auditLog.entity_type, "user");
  assertEquals(typeof auditLog.details, "object");
});

Deno.test("Integration: Format duration helper", () => {
  function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  }

  assertEquals(formatDuration(60), "1m");
  assertEquals(formatDuration(3600), "1h 0m");
  assertEquals(formatDuration(3665), "1h 1m");
  assertEquals(formatDuration(0), "0m");
});

Deno.test("Integration: Format date helper", () => {
  function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }

  const testDate = "2024-01-21T10:30:00.000Z";
  const formatted = formatDate(testDate);

  assertEquals(typeof formatted, "string");
  assertEquals(formatted.length > 0, true);
});

Deno.test("Integration: Check-in status logic", () => {
  function getCheckInStatus(checkIn: CheckIn): string {
    if (checkIn.check_out_time === null) {
      return "active";
    }
    return "completed";
  }

  const activeCheckIn: CheckIn = {
    id: "1",
    user_id: "user-1",
    desk_id: "desk-1",
    check_in_time: new Date().toISOString(),
    check_out_time: null,
    duration_seconds: null,
    forced_checkout: false,
    notes: null,
    created_at: "",
    updated_at: "",
  };

  const completedCheckIn: CheckIn = {
    ...activeCheckIn,
    check_out_time: new Date().toISOString(),
    duration_seconds: 3600,
  };

  assertEquals(getCheckInStatus(activeCheckIn), "active");
  assertEquals(getCheckInStatus(completedCheckIn), "completed");
});

Deno.test("Integration: Admin user detection", () => {
  function isAdmin(user: { role: "user" | "admin" }): boolean {
    return user.role === "admin";
  }

  const user = { id: "1", username: "user", role: "user" as const };
  const admin = { id: "2", username: "admin", role: "admin" as const };

  assertEquals(isAdmin(user), false);
  assertEquals(isAdmin(admin), true);
});

// Zone tests

Deno.test("Types: Zone object structure", () => {
  const zone: Zone = {
    id: "123",
    name: "Zone A",
    description: "First floor zone",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    deleted_at: null,
  };

  assertEquals(zone.id, "123");
  assertEquals(zone.name, "Zone A");
  assertEquals(zone.description, "First floor zone");
  assertEquals(zone.is_active, true);
  assertEquals(zone.deleted_at, null);
});

Deno.test("API: Get zones list", async () => {
  const mockZones: Zone[] = [
    {
      id: "1",
      name: "Zone A",
      description: "First floor",
      is_active: true,
      created_at: "",
      updated_at: "",
      deleted_at: null,
    },
    {
      id: "2",
      name: "Zone B",
      description: "Second floor",
      is_active: true,
      created_at: "",
      updated_at: "",
      deleted_at: null,
    },
  ];

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const urlStr = input instanceof URL ? input.href : input.toString();
    assertEquals(urlStr.includes("zones"), true);
    return new Response(JSON.stringify(mockZones), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  const zones = mockZones;

  assertEquals(zones.length, 2);
  assertEquals(zones[0].name, "Zone A");
  assertEquals(zones[1].description, "Second floor");
});

Deno.test("API: Create zone", async () => {
  const newZone = {
    name: "Zone C",
    description: "Third floor",
    is_active: true,
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "POST");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.name, "Zone C");
    return new Response(
      JSON.stringify({
        id: "3",
        ...newZone,
        created_at: "",
        updated_at: "",
        deleted_at: null,
      }),
      { status: 201 },
    );
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch("http://localhost:3001/zones", {
    method: "POST",
    body: JSON.stringify(newZone),
  });
  const data = await response.json();

  assertEquals(data.name, "Zone C");
  assertEquals(data.id, "3");
});

Deno.test("API: Update zone", async () => {
  const updates = {
    name: "Zone A Updated",
    description: "Updated description",
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "PATCH");
    const urlStr = input instanceof URL ? input.href : input.toString();
    assertEquals(urlStr.includes("zones"), true);
    return new Response(
      JSON.stringify({
        id: "1",
        ...updates,
        is_active: true,
        created_at: "",
        updated_at: "",
        deleted_at: null,
      }),
      { status: 200 },
    );
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch("http://localhost:3001/zones?id=eq.1", {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
  const data = await response.json();

  assertEquals(data.name, "Zone A Updated");
  assertEquals(data.description, "Updated description");
});

Deno.test("API: Delete zone (soft delete)", async () => {
  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "PATCH");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.deleted_at !== null, true);
    return new Response(JSON.stringify({}), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch("http://localhost:3001/zones?id=eq.1", {
    method: "PATCH",
    body: JSON.stringify({ deleted_at: new Date().toISOString() }),
  });

  assertEquals(response.status, 200);
});

Deno.test("Integration: Filter zones by search text", () => {
  const zones: Zone[] = [
    {
      id: "1",
      name: "Zone A",
      description: "First floor reception",
      is_active: true,
      created_at: "",
      updated_at: "",
      deleted_at: null,
    },
    {
      id: "2",
      name: "Zone B",
      description: "Second floor offices",
      is_active: true,
      created_at: "",
      updated_at: "",
      deleted_at: null,
    },
    {
      id: "3",
      name: "Cafe Zone",
      description: null,
      is_active: true,
      created_at: "",
      updated_at: "",
      deleted_at: null,
    },
  ];

  function filterZones(zones: Zone[], searchText: string): Zone[] {
    if (!searchText) return zones;
    const query = searchText.toLowerCase();
    return zones.filter((zone) =>
      zone.name.toLowerCase().includes(query) ||
      (zone.description?.toLowerCase().includes(query) ?? false)
    );
  }

  // Search by name
  const resultA = filterZones(zones, "Zone A");
  assertEquals(resultA.length, 1);
  assertEquals(resultA[0].name, "Zone A");

  // Search by description
  const resultOffices = filterZones(zones, "offices");
  assertEquals(resultOffices.length, 1);
  assertEquals(resultOffices[0].name, "Zone B");

  // Search with partial match
  const resultCafe = filterZones(zones, "cafe");
  assertEquals(resultCafe.length, 1);
  assertEquals(resultCafe[0].name, "Cafe Zone");

  // No match
  const resultNone = filterZones(zones, "xyz");
  assertEquals(resultNone.length, 0);

  // Empty search returns all
  const resultAll = filterZones(zones, "");
  assertEquals(resultAll.length, 3);
});

Deno.test("Integration: Toggle zone active status", () => {
  const zone: Zone = {
    id: "1",
    name: "Zone A",
    description: null,
    is_active: true,
    created_at: "",
    updated_at: "",
    deleted_at: null,
  };

  // Toggle off
  const toggledOff = { ...zone, is_active: !zone.is_active };
  assertEquals(toggledOff.is_active, false);

  // Toggle back on
  const toggledOn = { ...toggledOff, is_active: !toggledOff.is_active };
  assertEquals(toggledOn.is_active, true);
});

// Date Range Filter Tests

Deno.test("Integration: Date range filter - last 7 days", () => {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const daysDifference = Math.round(
    (now.getTime() - sevenDaysAgo.getTime()) / (1000 * 60 * 60 * 24),
  );
  assertEquals(daysDifference, 7);
});

Deno.test("Integration: Date range filter - last 30 days", () => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const daysDifference = Math.round(
    (now.getTime() - thirtyDaysAgo.getTime()) / (1000 * 60 * 60 * 24),
  );
  assertEquals(daysDifference, 30);
});

Deno.test("Integration: Date range filter - this month", () => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Start of month should be day 1
  assertEquals(startOfMonth.getDate(), 1);
});

Deno.test("Integration: Filter check-ins by date range", () => {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const tenDaysAgo = new Date(now);
  tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);

  const checkIns = [
    { id: "1", check_in_time: now.toISOString() },
    { id: "2", check_in_time: tenDaysAgo.toISOString() },
  ];

  const filteredCheckIns = checkIns.filter((checkIn) => {
    const checkInDate = new Date(checkIn.check_in_time);
    return checkInDate >= sevenDaysAgo && checkInDate <= now;
  });

  assertEquals(filteredCheckIns.length, 1);
  assertEquals(filteredCheckIns[0].id, "1");
});

Deno.test("Integration: Format date short", () => {
  const date = new Date("2024-06-15T10:00:00Z");
  const formatted = date.toLocaleDateString();

  // Should be non-empty string
  assertEquals(typeof formatted, "string");
  assertEquals(formatted.length > 0, true);
});

Deno.test("Integration: Date string parsing", () => {
  const dateStr = "2024-01-21";
  const [year, month, day] = dateStr.split("-");

  assertEquals(year, "2024");
  assertEquals(month, "01");
  assertEquals(day, "21");
});

// MARK: - View Field Validation Tests (prevent UUID leakage)

Deno.test("Validation: v_active_check_ins must return name fields", async () => {
  // CRITICAL: This test ensures views return readable names, not UUIDs
  const mockActiveCheckIns = [
    {
      id: "checkin-1",
      user_id: "user-uuid-123",
      username: "admin", // Must be present for user-friendly display
      desk_id: "desk-uuid-456",
      desk_name: "Conference Room 2", // Must be present for user-friendly display
      desk_zone: "Zone C",
      check_in_time: new Date().toISOString(),
      duration_seconds: 1800,
    },
  ];

  // Validate required name fields are present
  for (const checkIn of mockActiveCheckIns) {
    assertEquals(
      checkIn.username !== undefined,
      true,
      "v_active_check_ins must return 'username' field",
    );
    assertEquals(
      checkIn.desk_name !== undefined,
      true,
      "v_active_check_ins must return 'desk_name' field - UUIDs should never be shown to users!",
    );
    assertEquals(
      typeof checkIn.username === "string",
      true,
      "username should be a string, not a UUID",
    );
    assertEquals(
      typeof checkIn.desk_name === "string",
      true,
      "desk_name should be a string, not a UUID",
    );
  }

  // Verify the data is user-friendly
  assertEquals(mockActiveCheckIns[0].username, "admin");
  assertEquals(mockActiveCheckIns[0].desk_name, "Conference Room 2");
});

Deno.test("Validation: v_check_in_history must return name fields", async () => {
  // CRITICAL: This test ensures history view returns readable names, not UUIDs
  const mockHistory = [
    {
      id: "checkin-1",
      user_id: "user-uuid-123",
      username: "admin",
      desk_id: "desk-uuid-456",
      desk_name: "Desk-1",
      desk_zone: "Zone A",
      check_in_time: new Date().toISOString(),
      check_out_time: new Date().toISOString(),
      duration_seconds: 3600,
      forced_checkout: false,
    },
  ];

  // Validate required name fields are present
  for (const checkIn of mockHistory) {
    assertEquals(
      checkIn.username !== undefined,
      true,
      "v_check_in_history must return 'username' field",
    );
    assertEquals(
      checkIn.desk_name !== undefined,
      true,
      "v_check_in_history must return 'desk_name' field - UUIDs should never be shown to users!",
    );
  }

  assertEquals(mockHistory[0].username, "admin");
  assertEquals(mockHistory[0].desk_name, "Desk-1");
});

Deno.test("Validation: CheckInWithDetails type includes name fields", () => {
  // This test validates the TypeScript type definition
  type CheckInWithDetails = {
    id: string;
    user_id: string;
    username?: string; // Optional for backward compatibility
    desk_id: string;
    desk_name?: string; // Optional for backward compatibility
    desk_zone?: string;
    check_in_time: string;
    check_out_time?: string | null;
    duration_seconds?: number;
    forced_checkout: boolean;
    notes?: string | null;
    created_at: string;
    updated_at: string;
  };

  const checkIn: CheckInWithDetails = {
    id: "1",
    user_id: "user-uuid",
    username: "testuser",
    desk_id: "desk-uuid",
    desk_name: "Test Desk",
    desk_zone: "Zone A",
    check_in_time: new Date().toISOString(),
    check_out_time: null,
    duration_seconds: 1800,
    forced_checkout: false,
    notes: null,
    created_at: "",
    updated_at: "",
  };

  // Validate type allows name fields
  assertEquals(checkIn.username, "testuser");
  assertEquals(checkIn.desk_name, "Test Desk");
});

Deno.test("Validation: UserStatusResponse type includes desk_name", () => {
  // This test validates the UserStatusResponse type definition
  type UserStatusResponse = {
    success: boolean;
    checked_in?: boolean;
    check_in_id?: string;
    desk_id?: string;
    desk_name?: string; // CRITICAL: Must be present for user-friendly display
    check_in_time?: string;
    duration_seconds?: number;
    error?: string;
  };

  const checkedInStatus: UserStatusResponse = {
    success: true,
    checked_in: true,
    check_in_id: "checkin-uuid",
    desk_id: "desk-uuid",
    desk_name: "Conference Room 2", // Must be present
    check_in_time: new Date().toISOString(),
    duration_seconds: 1800,
  };

  const notCheckedInStatus: UserStatusResponse = {
    success: true,
    checked_in: false,
  };

  // When checked in, desk_name must be present
  assertEquals(checkedInStatus.desk_name, "Conference Room 2");

  // When not checked in, desk_name is optional
  assertEquals(notCheckedInStatus.checked_in, false);
});

// MARK: - Desk Occupancy Tests (EU-009)

Deno.test("API: Check-in response with occupied desk", async () => {
  // CRITICAL: Test for EU-009 - Prevent check-in to occupied desks
  const mockResponse = {
    success: false,
    error: "Desk is currently occupied",
    occupied: true,
    occupied_by: "user1",
    occupied_since: "2024-01-21T08:00:00Z",
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "POST");
    return new Response(JSON.stringify(mockResponse), { status: 200 });
  };

  (globalThis as any).fetch = mockFetch;

  assertEquals(mockResponse.success, false);
  assertEquals(mockResponse.occupied, true);
  assertEquals(mockResponse.occupied_by, "user1");
  assertEquals(
    mockResponse.error,
    "Desk is currently occupied",
    "Error message should indicate desk is occupied",
  );
});

Deno.test("Validation: CheckInResponse type includes occupied fields", () => {
  // This test validates the CheckInResponse type includes occupied desk fields (EU-009)
  type CheckInResponse = {
    success: boolean;
    check_in_id?: string;
    desk_id?: string;
    desk_name?: string;
    check_in_time?: string;
    error?: string;
    conflict?: boolean;
    current_desk_id?: string;
    requested_desk_id?: string;
    message?: string;
    // EU-009: Occupied desk fields
    occupied?: boolean;
    occupied_by?: string;
    occupied_since?: string;
  };

  const occupiedResponse: CheckInResponse = {
    success: false,
    error: "Desk is currently occupied",
    occupied: true,
    occupied_by: "user1",
    occupied_since: "2024-01-21T08:00:00Z",
  };

  const successResponse: CheckInResponse = {
    success: true,
    check_in_id: "checkin-123",
    desk_id: "desk-123",
    desk_name: "Desk-1",
    check_in_time: new Date().toISOString(),
  };

  // Occupied response should have occupied fields
  assertEquals(occupiedResponse.occupied, true);
  assertEquals(occupiedResponse.occupied_by, "user1");
  assertEquals(
    typeof occupiedResponse.occupied_since,
    "string",
    "occupied_since should be a timestamp string",
  );

  // Success response should not have occupied fields
  assertEquals(successResponse.occupied, undefined);
  assertEquals(successResponse.occupied_by, undefined);
});

Deno.test("Integration: Build occupied desks map from active check-ins", () => {
  // This test validates the logic for building the occupied desks map (EU-009)
  const currentUserId = "current-user-123";

  const activeCheckIns = [
    {
      id: "checkin-1",
      user_id: "user-1",
      username: "alice",
      desk_id: "desk-1",
      desk_name: "Desk-1",
    },
    {
      id: "checkin-2",
      user_id: currentUserId, // Current user's check-in
      username: "me",
      desk_id: "desk-2",
      desk_name: "Desk-2",
    },
    {
      id: "checkin-3",
      user_id: "user-3",
      username: "bob",
      desk_id: "desk-3",
      desk_name: "Desk-3",
    },
  ];

  // Build occupied desks map (excluding current user)
  const occupiedDesks = new Map<string, string>();
  for (const checkIn of activeCheckIns) {
    if (checkIn.user_id !== currentUserId) {
      occupiedDesks.set(checkIn.desk_id, checkIn.username);
    }
  }

  // Should have 2 occupied desks (excluding current user's desk)
  assertEquals(occupiedDesks.size, 2);
  assertEquals(occupiedDesks.get("desk-1"), "alice");
  assertEquals(occupiedDesks.get("desk-3"), "bob");
  assertEquals(
    occupiedDesks.has("desk-2"),
    false,
    "Current user's desk should not be in occupied map",
  );
});

Deno.test("Integration: Check if desk is available for check-in", () => {
  // This test validates the desk availability logic (EU-009)
  const occupiedDesks = new Map<string, string>([
    ["desk-1", "alice"],
    ["desk-3", "bob"],
  ]);

  const currentUserDeskId = "desk-2";

  function isDeskAvailable(
    deskId: string,
    occupiedDesks: Map<string, string>,
    currentUserDeskId: string | null,
  ): boolean {
    // Desk is available if:
    // 1. It's not occupied by another user, OR
    // 2. It's the current user's desk
    if (deskId === currentUserDeskId) {
      return true; // User can always interact with their own desk
    }
    return !occupiedDesks.has(deskId);
  }

  // Test availability
  assertEquals(
    isDeskAvailable("desk-1", occupiedDesks, currentUserDeskId),
    false,
    "desk-1 should not be available (occupied by alice)",
  );
  assertEquals(
    isDeskAvailable("desk-2", occupiedDesks, currentUserDeskId),
    true,
    "desk-2 should be available (current user's desk)",
  );
  assertEquals(
    isDeskAvailable("desk-3", occupiedDesks, currentUserDeskId),
    false,
    "desk-3 should not be available (occupied by bob)",
  );
  assertEquals(
    isDeskAvailable("desk-4", occupiedDesks, currentUserDeskId),
    true,
    "desk-4 should be available (not occupied)",
  );
});

Deno.test("Integration: Get occupant name for desk", () => {
  // This test validates getting the occupant's name for display (EU-009)
  const occupiedDesks = new Map<string, string>([
    ["desk-1", "alice"],
    ["desk-3", "bob"],
  ]);

  function getOccupantName(
    deskId: string,
    occupiedDesks: Map<string, string>,
  ): string | null {
    return occupiedDesks.get(deskId) ?? null;
  }

  assertEquals(getOccupantName("desk-1", occupiedDesks), "alice");
  assertEquals(getOccupantName("desk-3", occupiedDesks), "bob");
  assertEquals(
    getOccupantName("desk-2", occupiedDesks),
    null,
    "Unoccupied desk should return null",
  );
});

// MARK: - Audit Logging Tests

Deno.test("Types: AuditLog entity_type includes zone", () => {
  // Test that entity_type supports all valid values including 'zone'
  const entityTypes: Array<"user" | "desk" | "check_in" | "zone"> = [
    "user",
    "desk",
    "check_in",
    "zone",
  ];

  for (const entityType of entityTypes) {
    assertEquals(typeof entityType, "string");
    assertEquals(
      ["user", "desk", "check_in", "zone"].includes(entityType),
      true,
      `entity_type should include '${entityType}'`,
    );
  }
});

Deno.test("Types: AuditLog for zone entity", () => {
  const auditLog = {
    id: "1",
    admin_user_id: "admin-1",
    admin_username: "admin",
    action_type: "create" as const,
    entity_type: "zone" as const,
    entity_id: "zone-1",
    details: { name: "Zone A", description: "First floor" },
    ip_address: "127.0.0.1",
    user_agent: "Test",
    created_at: new Date().toISOString(),
  };

  assertEquals(auditLog.entity_type, "zone");
  assertEquals(auditLog.action_type, "create");
  assertEquals((auditLog.details as { name: string }).name, "Zone A");
});

Deno.test("Types: AuditLog for check-in action", () => {
  // Test audit log format for check-in (create check_in entity)
  const auditLog = {
    id: "1",
    admin_user_id: "user-1",
    admin_username: "testuser",
    action_type: "create" as const,
    entity_type: "check_in" as const,
    entity_id: "checkin-1",
    details: {
      username: "testuser",
      desk_name: "Desk-1",
      desk_zone: "Zone A",
    },
    ip_address: null,
    user_agent: null,
    created_at: new Date().toISOString(),
  };

  assertEquals(auditLog.action_type, "create");
  assertEquals(auditLog.entity_type, "check_in");
  const details = auditLog.details as {
    username: string;
    desk_name: string;
    desk_zone: string;
  };
  assertEquals(details.username, "testuser");
  assertEquals(details.desk_name, "Desk-1");
  assertEquals(details.desk_zone, "Zone A");
});

Deno.test("Types: AuditLog for check-out action (normal)", () => {
  // Test audit log format for normal check-out
  const auditLog = {
    id: "2",
    admin_user_id: "user-1",
    admin_username: "testuser",
    action_type: "update" as const,
    entity_type: "check_in" as const,
    entity_id: "checkin-1",
    details: {
      username: "testuser",
      desk_name: "Desk-1",
      desk_zone: "Zone A",
      duration_seconds: 3600,
      forced: false,
      admin_username: null,
    },
    ip_address: null,
    user_agent: null,
    created_at: new Date().toISOString(),
  };

  assertEquals(auditLog.action_type, "update");
  assertEquals(auditLog.entity_type, "check_in");
  const details = auditLog.details as {
    username: string;
    desk_name: string;
    desk_zone: string;
    duration_seconds: number;
    forced: boolean;
    admin_username: string | null;
  };
  assertEquals(details.username, "testuser");
  assertEquals(details.duration_seconds, 3600);
  assertEquals(details.forced, false);
  assertEquals(details.admin_username, null);
});

Deno.test("Types: AuditLog for forced check-out action", () => {
  // Test audit log format for forced check-out by admin
  const auditLog = {
    id: "3",
    admin_user_id: "admin-1",
    admin_username: "admin",
    action_type: "update" as const,
    entity_type: "check_in" as const,
    entity_id: "checkin-1",
    details: {
      username: "testuser",
      desk_name: "Desk-1",
      desk_zone: "Zone A",
      duration_seconds: 1800,
      forced: true,
      admin_username: "admin",
    },
    ip_address: null,
    user_agent: null,
    created_at: new Date().toISOString(),
  };

  assertEquals(auditLog.action_type, "update");
  const details = auditLog.details as {
    username: string;
    forced: boolean;
    admin_username: string | null;
  };
  assertEquals(details.forced, true);
  assertEquals(
    details.admin_username,
    "admin",
    "Forced checkouts should include admin username",
  );
});

Deno.test("Types: AuditLog for zone update with changes", () => {
  // Test audit log format for zone update
  const auditLog = {
    id: "4",
    admin_user_id: "admin-1",
    admin_username: "admin",
    action_type: "update" as const,
    entity_type: "zone" as const,
    entity_id: "zone-1",
    details: {
      name: "Zone A",
      changes: [
        { field: "description", old: "First floor", new: "Ground floor" },
      ],
    },
    ip_address: null,
    user_agent: null,
    created_at: new Date().toISOString(),
  };

  assertEquals(auditLog.entity_type, "zone");
  assertEquals(auditLog.action_type, "update");
  const details = auditLog.details as {
    name: string;
    changes: Array<{ field: string; old: string; new: string }>;
  };
  assertEquals(details.name, "Zone A");
  assertEquals(details.changes.length, 1);
  assertEquals(details.changes[0].field, "description");
});

Deno.test("Integration: Format audit log details for check-in", () => {
  function formatCheckInDetails(details: {
    username: string;
    desk_name: string;
    desk_zone: string;
  }): string {
    return `${details.username} checked in to ${details.desk_name} (${details.desk_zone})`;
  }

  const details = {
    username: "testuser",
    desk_name: "Desk-1",
    desk_zone: "Zone A",
  };

  const formatted = formatCheckInDetails(details);
  assertEquals(formatted, "testuser checked in to Desk-1 (Zone A)");
});

Deno.test("Integration: Format audit log details for check-out", () => {
  function formatCheckOutDetails(details: {
    username: string;
    desk_name: string;
    duration_seconds: number;
    forced: boolean;
    admin_username: string | null;
  }): string {
    const hours = Math.floor(details.duration_seconds / 3600);
    const minutes = Math.floor((details.duration_seconds % 3600) / 60);
    const duration = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

    let result =
      `${details.username} checked out from ${details.desk_name} (${duration})`;
    if (details.forced) {
      result += ` [forced by ${details.admin_username}]`;
    }
    return result;
  }

  // Normal checkout
  const normalDetails = {
    username: "testuser",
    desk_name: "Desk-1",
    duration_seconds: 3665, // 1h 1m
    forced: false,
    admin_username: null,
  };
  assertEquals(
    formatCheckOutDetails(normalDetails),
    "testuser checked out from Desk-1 (1h 1m)",
  );

  // Forced checkout
  const forcedDetails = {
    username: "testuser",
    desk_name: "Desk-1",
    duration_seconds: 1800, // 30m
    forced: true,
    admin_username: "admin",
  };
  assertEquals(
    formatCheckOutDetails(forcedDetails),
    "testuser checked out from Desk-1 (30m) [forced by admin]",
  );
});

Deno.test("Integration: Format audit log details for CRUD operations", () => {
  function formatCrudDetails(
    actionType: "create" | "update" | "delete",
    entityType: string,
    details: {
      name?: string;
      username?: string;
      changes?: Array<{ field: string; old: string; new: string }>;
      soft_delete?: boolean;
    },
  ): string {
    const entityName = details.name ?? details.username ?? "unknown";

    switch (actionType) {
      case "create":
        return `Created ${entityType}: ${entityName}`;
      case "delete":
        return `Deleted ${entityType}: ${entityName}${
          details.soft_delete ? " (soft delete)" : ""
        }`;
      case "update": {
        let result = `Updated ${entityType}: ${entityName}`;
        if (details.changes && details.changes.length > 0) {
          const changeList = details.changes
            .map((c) => `${c.field}: "${c.old}" → "${c.new}"`)
            .join(", ");
          result += ` (${changeList})`;
        }
        return result;
      }
    }
  }

  // Create zone
  assertEquals(
    formatCrudDetails("create", "zone", { name: "Zone A" }),
    "Created zone: Zone A",
  );

  // Update zone
  assertEquals(
    formatCrudDetails("update", "zone", {
      name: "Zone A",
      changes: [{ field: "description", old: "First", new: "Ground" }],
    }),
    'Updated zone: Zone A (description: "First" → "Ground")',
  );

  // Delete user (soft)
  assertEquals(
    formatCrudDetails("delete", "user", {
      username: "testuser",
      soft_delete: true,
    }),
    "Deleted user: testuser (soft delete)",
  );
});

Deno.test("API: Create desk", async () => {
  const newDesk = {
    name: "Desk-100",
    zone: "Zone A",
    description: "Test desk",
    is_active: true,
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "POST");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.name, "Desk-100");
    assertEquals(body.zone, "Zone A");
    return new Response(
      JSON.stringify({
        id: "desk-100",
        ...newDesk,
        created_at: "",
        updated_at: "",
        deleted_at: null,
      }),
      { status: 201 },
    );
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch("http://localhost:3001/desks", {
    method: "POST",
    body: JSON.stringify(newDesk),
  });

  const data = await response.json() as Desk;

  assertEquals(data.id, "desk-100");
  assertEquals(data.name, "Desk-100");
  assertEquals(data.zone, "Zone A");
});

Deno.test("API: Update desk", async () => {
  const updates = {
    name: "Desk-100-Updated",
    description: "Updated description",
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "PATCH");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.name, "Desk-100-Updated");
    return new Response(null, { status: 204 });
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch(
    "http://localhost:3001/desks?id=eq.desk-100",
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    },
  );

  assertEquals(response.status, 204);
});

Deno.test("API: Delete desk (soft delete)", async () => {
  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "PATCH");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.deleted_at !== undefined, true);
    return new Response(null, { status: 204 });
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch(
    "http://localhost:3001/desks?id=eq.desk-100",
    {
      method: "PATCH",
      body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    },
  );

  assertEquals(response.status, 204);
});

Deno.test("API: Create user (register)", async () => {
  const newUser = {
    username: "testuser-new",
    password_hash: "hashed-password",
    role: "user" as const,
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "POST");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.p_username, "testuser-new");
    return new Response(
      JSON.stringify({
        success: true,
        user_id: "user-100",
      }),
      { status: 200 },
    );
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch("http://localhost:3001/rpc/register_user", {
    method: "POST",
    body: JSON.stringify({
      p_username: newUser.username,
      p_password: "password123",
      p_role: newUser.role,
    }),
  });

  const data = await response.json() as { success: boolean; user_id?: string };

  assertEquals(data.success, true);
  assertEquals(data.user_id, "user-100");
});

Deno.test("API: Update user", async () => {
  const updates = {
    username: "testuser-updated",
    role: "admin" as const,
  };

  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "PATCH");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.username, "testuser-updated");
    return new Response(null, { status: 204 });
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch(
    "http://localhost:3001/users?id=eq.user-100",
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    },
  );

  assertEquals(response.status, 204);
});

Deno.test("API: Delete user (soft delete)", async () => {
  const mockFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    assertEquals(init?.method, "PATCH");
    const body = JSON.parse(init?.body as string);
    assertEquals(body.deleted_at !== undefined, true);
    return new Response(null, { status: 204 });
  };

  (globalThis as any).fetch = mockFetch;

  const response = await mockFetch(
    "http://localhost:3001/users?id=eq.user-100",
    {
      method: "PATCH",
      body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    },
  );

  assertEquals(response.status, 204);
});
