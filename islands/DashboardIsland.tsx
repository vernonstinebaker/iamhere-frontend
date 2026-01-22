import { useEffect, useState } from "preact/hooks";
import { api } from "../api/client.ts";
import type { Desk } from "../api/types.ts";

interface UserStatus {
  success: boolean;
  checked_in?: boolean;
  check_in_id?: string;
  desk_id?: string;
  desk_name?: string;
  check_in_time?: string;
  duration_seconds?: number;
  error?: string;
}

interface CheckInResponse {
  success: boolean;
  check_in_id?: string;
  desk_id?: string;
  desk_name?: string;
  check_in_time?: string;
  error?: string;
  conflict?: boolean;
  current_desk_id?: string;
  requested_desk_id?: string;
}

// Track occupied desks
interface OccupiedDesk {
  deskId: string;
  occupiedBy: string;
}

export default function DashboardIsland() {
  const [status, setStatus] = useState<UserStatus | null>(null);
  const [desks, setDesks] = useState<Desk[]>([]);
  const [occupiedDesks, setOccupiedDesks] = useState<Map<string, string>>(
    new Map(),
  ); // desk_id -> username
  const [selectedDesk, setSelectedDesk] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!api.auth.isAuthenticated()) {
      globalThis.location.href = "/login";
      return;
    }
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statusData, desksData, activeCheckIns] = await Promise.all([
        api.checkIns.getStatus(),
        api.desks.list({ is_active: true }),
        api.checkIns.getActive(),
      ]);

      // Build map of occupied desks (excluding current user's desk)
      const currentUserId = api.auth.getUser()?.id;
      const occupied = new Map<string, string>();

      for (const checkIn of activeCheckIns) {
        // Don't mark the current user's desk as occupied
        if (checkIn.user_id !== currentUserId) {
          occupied.set(checkIn.desk_id, checkIn.username || "Someone");
        }
      }

      setStatus(statusData);
      setDesks(desksData);
      setOccupiedDesks(occupied);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const handleCheckIn = async () => {
    if (!selectedDesk) {
      setError("Please select a desk");
      return;
    }

    setCheckingIn(true);
    setError("");
    setMessage("");

    try {
      const response: CheckInResponse = await api.checkIns.checkIn(
        selectedDesk,
        false,
      );

      if (response.success) {
        setMessage("Checked in successfully!");
        await loadDashboardData();
        setSelectedDesk("");
      } else if (response.conflict) {
        const confirmed = confirm(
          `You are already checked in to desk ${response.current_desk_id} since ${
            new Date(
              response.check_in_time!,
            ).toLocaleTimeString()
          }. Do you want to check out and check into the new desk?`,
        );

        if (confirmed) {
          const forceResponse: CheckInResponse = await api.checkIns.checkIn(
            selectedDesk,
            true,
          );

          if (forceResponse.success) {
            setMessage(
              "Checked out from previous desk and checked into new desk!",
            );
            await loadDashboardData();
            setSelectedDesk("");
          } else {
            setError(forceResponse.error || "Check-in failed");
          }
        }
      } else {
        setError(response.error || "Check-in failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    setCheckingOut(true);
    setError("");
    setMessage("");

    try {
      const response = await api.checkIns.checkOut();

      if (response.success) {
        const duration = formatDuration(response.duration_seconds || 0);
        setMessage(`Checked out! Total time: ${duration}`);
        await loadDashboardData();
      } else {
        setError(response.error || "Check-out failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-out failed");
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) {
    return (
      <div class="loading-container">
        <div>
          <div class="spinner"></div>
          <p class="loading-text">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const getDeskEmoji = (zone: string): string => {
    const zoneEmojis: Record<string, string> = {
      "a": "🏢",
      "b": "🏬",
      "c": "🏭",
      "d": "🏪",
      "e": "🏫",
      "zone a": "🏢",
      "zone b": "🏬",
      "zone c": "🏭",
      "zone d": "🏪",
      "zone e": "🏫",
      "reception": "🏨",
      "main": "🏛️",
      "office": "🏢",
      "lab": "🔬",
    };
    const normalized = zone.toLowerCase().trim();
    return zoneEmojis[normalized] || "🪑";
  };

  const user = api.auth.getUser();

  return (
    <div class="page-container animate-fade-in">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h1 class="page-title" style={{ marginBottom: "0.25rem" }}>
            Welcome back, {user?.username}!
          </h1>
          <p class="text-gray text-sm">
            Manage your desk check-ins and view your status
          </p>
        </div>
      </div>

      {error && <div class="alert alert-error animate-fade-in">{error}</div>}
      {message && (
        <div class="alert alert-success animate-fade-in">{message}</div>
      )}

      <div class="grid grid-2">
        {/* Status Card */}
        <div class="card">
          <div class="card-title">
            <span>Current Status</span>
            {status?.checked_in
              ? <span class="badge badge-success">Checked In</span>
              : <span class="badge badge-gray">Not Checked In</span>}
          </div>

          {status?.checked_in
            ? (
              <>
                <div
                  class="stat-card"
                  style={{ marginTop: "1.5rem", padding: "1.25rem" }}
                >
                  <div class="stat-value" style={{ fontSize: "1.75rem" }}>
                    {status.duration_seconds
                      ? formatDuration(status.duration_seconds)
                      : "Loading..."}
                  </div>
                  <div class="stat-label">Time Since Check-In</div>
                </div>

                <div class="flex gap-4 mb-4">
                  <div class="flex-1">
                    <div class="text-sm text-gray mb-2">Desk</div>
                    <div style={{ fontWeight: "600", fontSize: "1.125rem" }}>
                      {status.desk_name || status.desk_id || "-"}
                    </div>
                  </div>
                  <div class="flex-1">
                    <div class="text-sm text-gray mb-2">Checked In At</div>
                    <div style={{ fontWeight: "600", fontSize: "1rem" }}>
                      {status.check_in_time
                        ? new Date(status.check_in_time).toLocaleTimeString()
                        : "-"}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCheckOut}
                  disabled={checkingOut}
                  class="btn btn-danger btn-full"
                >
                  {checkingOut
                    ? (
                      <>
                        <div
                          class="spinner"
                          style={{
                            width: "18px",
                            height: "18px",
                            borderWidth: "2px",
                          }}
                        >
                        </div>
                        Checking Out...
                      </>
                    )
                    : (
                      "Check Out"
                    )}
                </button>
              </>
            )
            : (
              <>
                <div class="empty-state" style={{ padding: "2rem 1rem" }}>
                  <div class="empty-state-icon">🏢</div>
                  <div class="empty-state-text">Not Checked In</div>
                  <div class="empty-state-hint">
                    Select a desk below to check in
                  </div>
                </div>
              </>
            )}
        </div>

        {/* Check In Card */}
        {!status?.checked_in && (
          <div class="card">
            <h2 class="card-title">Check In</h2>

            <div class="form-group">
              <label class="form-label">Select Desk</label>
              <div class="desk-grid">
                {desks.map((desk: Desk) => {
                  const isOccupied = occupiedDesks.has(desk.id);
                  const occupiedBy = occupiedDesks.get(desk.id);

                  return (
                    <button
                      key={desk.id}
                      type="button"
                      onClick={() => !isOccupied && setSelectedDesk(desk.id)}
                      disabled={checkingIn || isOccupied}
                      class={`desk-card ${
                        selectedDesk === desk.id ? "selected" : ""
                      } ${isOccupied ? "occupied" : ""}`}
                    >
                      <div class="desk-card-icon">
                        {isOccupied ? "👤" : getDeskEmoji(desk.zone)}
                      </div>
                      <div class="desk-card-content">
                        <div class="desk-card-name">{desk.name}</div>
                        <div class="desk-card-zone">
                          {isOccupied ? occupiedBy : desk.zone}
                        </div>
                      </div>
                      {selectedDesk === desk.id && !isOccupied && (
                        <div class="desk-card-check">✓</div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {desks.length === 0
              ? (
                <div class="empty-state" style={{ padding: "1.5rem" }}>
                  <div class="empty-state-icon">📋</div>
                  <div class="empty-state-text">No Desks Available</div>
                  <div class="empty-state-hint">
                    Contact an administrator to set up desks
                  </div>
                </div>
              )
              : (
                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={checkingIn || !selectedDesk}
                  class="btn btn-primary btn-full"
                  style={{ marginTop: "auto" }}
                >
                  {checkingIn
                    ? (
                      <>
                        <div
                          class="spinner"
                          style={{
                            width: "18px",
                            height: "18px",
                            borderWidth: "2px",
                          }}
                        >
                        </div>
                        Checking In...
                      </>
                    )
                    : (
                      "Check In"
                    )}
                </button>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
