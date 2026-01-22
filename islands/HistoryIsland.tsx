import { useEffect, useState } from "preact/hooks";
import { api } from "../api/client.ts";
import type { CheckInWithDetails } from "../api/types.ts";

export default function HistoryIsland() {
  const [checkIns, setCheckIns] = useState<CheckInWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [showDateFilter, setShowDateFilter] = useState(false);

  const filteredCheckIns = checkIns.filter((checkIn) => {
    const checkInDate = new Date(checkIn.check_in_time);
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setDate(end.getDate() + 1);

    if (checkInDate < start || checkInDate > end) {
      return false;
    }

    if (searchText) {
      const query = searchText.toLowerCase();
      const deskName = checkIn.desk_name || checkIn.desk_id;
      return deskName.toLowerCase().includes(query);
    }

    return true;
  });

  useEffect(() => {
    if (!api.auth.isAuthenticated()) {
      globalThis.location.href = "/login";
      return;
    }
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await api.checkIns.getMyHistory();
      setCheckIns(data);
    } catch (err) {
      console.error("Failed to load history:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number): string => {
    if (!seconds) return "-";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleString();
  };

  const formatDateShort = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString();
  };

  const setQuickRange = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    setStartDate(start.toISOString().split("T")[0]);
    setEndDate(end.toISOString().split("T")[0]);
  };

  const setThisMonth = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    setStartDate(start.toISOString().split("T")[0]);
    setEndDate(now.toISOString().split("T")[0]);
  };

  if (loading) {
    return (
      <div class="loading-container">
        <div>
          <div class="spinner"></div>
          <p class="loading-text">Loading your history...</p>
        </div>
      </div>
    );
  }

  // Calculate stats
  const totalHours =
    filteredCheckIns.reduce((acc, c) => acc + (c.duration_seconds || 0), 0) /
    3600;
  const avgDuration = filteredCheckIns.length > 0
    ? Math.round(
      filteredCheckIns.reduce((acc, c) => acc + (c.duration_seconds || 0), 0) /
        filteredCheckIns.length / 60,
    )
    : 0;

  return (
    <div class="page-container animate-fade-in">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h1 class="page-title" style={{ marginBottom: "0.25rem" }}>
            Check-in History
          </h1>
          <p class="text-gray text-sm">
            View your past desk check-ins and time spent
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDateFilter(!showDateFilter)}
          class="btn btn-secondary"
        >
          {formatDateShort(startDate)} - {formatDateShort(endDate)}
        </button>
      </div>

      {showDateFilter && (
        <div class="card mb-6 animate-fade-in" style={{ padding: "1.25rem" }}>
          <div class="flex gap-4 items-end flex-wrap">
            <div>
              <label class="form-label">From</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) =>
                  setStartDate((e.target as HTMLInputElement).value)}
                class="form-input"
              />
            </div>
            <div>
              <label class="form-label">To</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) =>
                  setEndDate((e.target as HTMLInputElement).value)}
                class="form-input"
              />
            </div>
            <div class="flex gap-2 flex-wrap">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                onClick={() =>
                  setQuickRange(7)}
              >
                Last 7 days
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                onClick={() => setQuickRange(30)}
              >
                Last 30 days
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                onClick={() => setQuickRange(90)}
              >
                Last 90 days
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                onClick={setThisMonth}
              >
                This month
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div class="grid grid-3 mb-6">
        <div class="card stat-card">
          <div class="stat-value">{filteredCheckIns.length}</div>
          <div class="stat-label">Total Check-ins</div>
        </div>
        <div class="card stat-card">
          <div class="stat-value">{totalHours.toFixed(1)}h</div>
          <div class="stat-label">Total Time</div>
        </div>
        <div class="card stat-card">
          <div class="stat-value">{avgDuration}m</div>
          <div class="stat-label">Avg. Duration</div>
        </div>
      </div>

      <div class="mb-4">
        <input
          type="text"
          placeholder="Search by desk..."
          value={searchText}
          onInput={(e) => setSearchText((e.target as HTMLInputElement).value)}
          class="form-input"
          style={{ maxWidth: "300px" }}
        />
      </div>

      {filteredCheckIns.length === 0
        ? (
          <div class="card" style={{ padding: "4rem 2rem" }}>
            <div class="empty-state">
              <div class="empty-state-icon">📅</div>
              <div class="empty-state-text">
                {searchText
                  ? `No check-ins match "${searchText}"`
                  : "No check-in history found"}
              </div>
              <div class="empty-state-hint">
                {searchText
                  ? "Try a different search term"
                  : "Check in to a desk to start tracking your history"}
              </div>
            </div>
          </div>
        )
        : (
          <div class="card" style={{ padding: "0" }}>
            <div
              class="table-container"
              style={{
                border: "none",
                borderRadius: "1rem",
                overflow: "hidden",
              }}
            >
              <table class="table">
                <thead>
                  <tr>
                    <th>Desk</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCheckIns.map((checkIn: CheckInWithDetails) => (
                    <tr key={checkIn.id}>
                      <td>
                        <div style={{ fontWeight: "600" }}>
                          {checkIn.desk_name || checkIn.desk_id}
                        </div>
                        {checkIn.desk_zone && (
                          <div class="text-sm text-muted">
                            {checkIn.desk_zone}
                          </div>
                        )}
                      </td>
                      <td>{formatDate(checkIn.check_in_time)}</td>
                      <td>
                        {checkIn.check_out_time
                          ? formatDate(checkIn.check_out_time)
                          : (
                            <span class="badge badge-success">
                              Still checked in
                            </span>
                          )}
                      </td>
                      <td>
                        <span style={{ fontWeight: "600" }}>
                          {formatDuration(checkIn.duration_seconds || 0)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              class="mt-4 text-gray text-sm"
              style={{ padding: "0 1.25rem 1.25rem" }}
            >
              Showing {filteredCheckIns.length} of {checkIns.length} check-ins
            </div>
          </div>
        )}
    </div>
  );
}
