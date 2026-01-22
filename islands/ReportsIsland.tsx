import { useEffect, useState } from "preact/hooks";
import { api } from "../api/client.ts";
import type { AuditLog, CheckInWithDetails } from "../api/types.ts";

type TabType = "active" | "history" | "audit";

export default function ReportsIsland() {
  const [activeCheckIns, setActiveCheckIns] = useState<CheckInWithDetails[]>(
    [],
  );
  const [recentCheckIns, setRecentCheckIns] = useState<CheckInWithDetails[]>(
    [],
  );
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabType>("active");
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
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);

  const filteredActiveCheckIns = activeCheckIns.filter((checkIn) => {
    if (!searchText) return true;
    const query = searchText.toLowerCase();
    return (
      (checkIn.username || checkIn.user_id).toLowerCase().includes(
        query,
      ) ||
      (checkIn.desk_name || checkIn.desk_id).toLowerCase().includes(
        query,
      )
    );
  });

  const filteredRecentCheckIns = recentCheckIns.filter(
    (checkIn: CheckInWithDetails) => {
      const checkInDate = new Date(checkIn.check_in_time);
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setDate(end.getDate() + 1);

      if (checkInDate < start || checkInDate > end) {
        return false;
      }

      if (searchText) {
        const query = searchText.toLowerCase();
        return (
          (checkIn.username || checkIn.user_id).toLowerCase().includes(
            query,
          ) ||
          (checkIn.desk_name || checkIn.desk_id).toLowerCase().includes(
            query,
          )
        );
      }

      return true;
    },
  );

  const filteredAuditLogs = auditLogs.filter((log) => {
    const logDate = new Date(log.created_at);
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setDate(end.getDate() + 1);

    if (logDate < start || logDate > end) {
      return false;
    }

    if (searchText) {
      const query = searchText.toLowerCase();
      const detailsStr = log.details
        ? JSON.stringify(log.details).toLowerCase()
        : "";
      return (
        log.action_type.toLowerCase().includes(query) ||
        log.entity_type.toLowerCase().includes(query) ||
        detailsStr.includes(query)
      );
    }

    return true;
  });

  const searchPlaceholder = tab === "audit"
    ? "Search by action, entity, or username..."
    : "Search by user or desk...";

  useEffect(() => {
    if (!api.auth.isAuthenticated() || !api.auth.isAdmin()) {
      globalThis.location.href = "/dashboard";
      return;
    }
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const [activeData, recentData, auditData] = await Promise.all([
        api.checkIns.getActive(),
        api.checkIns.getHistory(),
        api.auditLogs.list({ limit: 100 }),
      ]);

      setActiveCheckIns(activeData);
      setRecentCheckIns(recentData.slice(0, 50));
      setAuditLogs(auditData);
    } catch (err) {
      console.error("Failed to load reports:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleForceCheckout = async (checkIn: CheckInWithDetails) => {
    if (
      !confirm(
        `Force check out ${checkIn.username || checkIn.user_id} from ${
          checkIn.desk_name || checkIn.desk_id
        }?`,
      )
    ) {
      return;
    }

    setCheckingOutId(checkIn.id);
    try {
      await api.checkIns.checkOut(checkIn.id);
      await loadReports();
    } catch (err) {
      console.error("Failed to force checkout:", err);
      alert("Failed to check out user. Please try again.");
    } finally {
      setCheckingOutId(null);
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

  const getActionBadgeClass = (action: string) => {
    switch (action) {
      case "create":
        return "badge-blue";
      case "delete":
        return "badge-red";
      case "login":
        return "badge-success";
      case "logout":
        return "badge-gray";
      default:
        return "badge-purple";
    }
  };

  const formatDetails = (
    details: Record<string, unknown> | null,
    actionType: string,
    entityType: string,
  ): { primary: string; secondary?: string } | null => {
    if (!details || Object.keys(details).length === 0) return null;

    // Handle login/logout - just show the action was performed (admin_username column shows who)
    if (actionType === "login" || actionType === "logout") {
      return null; // The admin_username column already shows the user
    }

    // Handle check_in entity - check-in and check-out actions
    if (entityType === "check_in") {
      const username = details.username ? String(details.username) : null;
      const deskName = details.desk_name ? String(details.desk_name) : null;
      const deskZone = details.desk_zone ? String(details.desk_zone) : null;
      const forced = details.forced === true;
      const durationSec = details.duration_seconds as number | undefined;

      if (actionType === "create") {
        // Check-in
        const parts: string[] = [];
        if (username) parts.push(username);
        if (deskName) parts.push(`checked in to ${deskName}`);
        if (deskZone) parts.push(`(${deskZone})`);
        return parts.length > 0 ? { primary: parts.join(" ") } : null;
      } else if (actionType === "update") {
        // Check-out
        const parts: string[] = [];
        if (username) parts.push(username);
        if (deskName) parts.push(`checked out from ${deskName}`);
        if (forced) parts.push("[forced]");
        let secondary: string | undefined;
        if (durationSec !== undefined) {
          const hours = Math.floor(durationSec / 3600);
          const minutes = Math.floor((durationSec % 3600) / 60);
          secondary = hours > 0
            ? `Duration: ${hours}h ${minutes}m`
            : `Duration: ${minutes}m`;
        }
        return parts.length > 0
          ? { primary: parts.join(" "), secondary }
          : null;
      }
    }

    // Handle user actions
    if (entityType === "user") {
      const username = details.username ? String(details.username) : null;
      const role = details.role ? String(details.role) : null;
      const softDelete = details.soft_delete === true;
      const changes = details.changes as
        | Array<{ field: string; old: unknown; new: unknown }>
        | undefined;

      if (actionType === "create" && username) {
        return {
          primary: `Created user "${username}"`,
          secondary: role ? `Role: ${role}` : undefined,
        };
      } else if (actionType === "delete" && username) {
        return {
          primary: `Deleted user "${username}"`,
          secondary: softDelete ? "(soft delete)" : undefined,
        };
      } else if (
        actionType === "update" && username && changes && changes.length > 0
      ) {
        const changeDescriptions = changes.map((c) =>
          `${c.field}: ${c.old} → ${c.new}`
        ).join(", ");
        return {
          primary: `Updated user "${username}"`,
          secondary: changeDescriptions,
        };
      }
    }

    // Handle desk actions
    if (entityType === "desk") {
      const name = details.name ? String(details.name) : null;
      const zone = details.zone ? String(details.zone) : null;
      const softDelete = details.soft_delete === true;
      const changes = details.changes as
        | Array<{ field: string; old: unknown; new: unknown }>
        | undefined;

      if (actionType === "create" && name) {
        return {
          primary: `Created desk "${name}"`,
          secondary: zone ? `Zone: ${zone}` : undefined,
        };
      } else if (actionType === "delete" && name) {
        return {
          primary: `Deleted desk "${name}"`,
          secondary: softDelete ? "(soft delete)" : undefined,
        };
      } else if (
        actionType === "update" && name && changes && changes.length > 0
      ) {
        const changeDescriptions = changes.map((c) =>
          `${c.field}: ${c.old} → ${c.new}`
        ).join(", ");
        return {
          primary: `Updated desk "${name}"`,
          secondary: changeDescriptions,
        };
      }
    }

    // Handle zone actions
    if (entityType === "zone") {
      const name = details.name ? String(details.name) : null;
      const softDelete = details.soft_delete === true;
      const changes = details.changes as
        | Array<{ field: string; old: unknown; new: unknown }>
        | undefined;

      if (actionType === "create" && name) {
        return { primary: `Created zone "${name}"` };
      } else if (actionType === "delete" && name) {
        return {
          primary: `Deleted zone "${name}"`,
          secondary: softDelete ? "(soft delete)" : undefined,
        };
      } else if (
        actionType === "update" && name && changes && changes.length > 0
      ) {
        const changeDescriptions = changes.map((c) =>
          `${c.field}: ${c.old} → ${c.new}`
        ).join(", ");
        return {
          primary: `Updated zone "${name}"`,
          secondary: changeDescriptions,
        };
      }
    }

    // Fallback: show key-value pairs nicely
    const entries = Object.entries(details)
      .filter(([k, v]) =>
        v !== null && v !== undefined && v !== "" && k !== "changes"
      )
      .slice(0, 3); // Limit to 3 entries

    if (entries.length === 0) return null;

    const formatted = entries
      .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
      .join(", ");

    return { primary: formatted };
  };

  if (loading) {
    return (
      <div class="loading-container">
        <div>
          <div class="spinner"></div>
          <p class="loading-text">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div class="page-container animate-fade-in">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h1 class="page-title" style={{ marginBottom: "0.25rem" }}>
            Reports
          </h1>
          <p class="text-gray text-sm">Monitor check-ins and system activity</p>
        </div>
        {tab !== "active" && (
          <button
            type="button"
            onClick={() => setShowDateFilter(!showDateFilter)}
            class="btn btn-secondary"
          >
            {formatDateShort(startDate)} - {formatDateShort(endDate)}
          </button>
        )}
      </div>

      {showDateFilter && tab !== "active" && (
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

      {/* Tab Navigation */}
      <div
        class="flex gap-2 mb-6"
        style={{
          borderBottom: "1px solid var(--color-border)",
          paddingBottom: "0.5rem",
        }}
      >
        <button
          type="button"
          onClick={() => {
            setTab("active");
            setSearchText("");
          }}
          class={`btn ${tab === "active" ? "btn-primary" : "btn-secondary"}`}
          style={{ borderRadius: "0.5rem 0.5rem 0 0" }}
        >
          Active Check-ins
          <span
            class="badge badge-gray"
            style={{ marginLeft: "0.5rem", padding: "0.125rem 0.5rem" }}
          >
            {activeCheckIns.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("history");
            setSearchText("");
          }}
          class={`btn ${tab === "history" ? "btn-primary" : "btn-secondary"}`}
          style={{ borderRadius: "0.5rem 0.5rem 0 0" }}
        >
          Recent History
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("audit");
            setSearchText("");
          }}
          class={`btn ${tab === "audit" ? "btn-primary" : "btn-secondary"}`}
          style={{ borderRadius: "0.5rem 0.5rem 0 0" }}
        >
          Audit Logs
        </button>
      </div>

      <div class="mb-4">
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchText}
          onInput={(e) => setSearchText((e.target as HTMLInputElement).value)}
          class="form-input"
          style={{ maxWidth: "400px" }}
        />
      </div>

      {/* Active Check-ins Tab */}
      {tab === "active" && (
        <div class="card" style={{ padding: "0" }}>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid var(--color-border)",
            }}
          >
            <h2 class="card-title" style={{ marginBottom: "0.25rem" }}>
              Currently Checked In Users
            </h2>
            <p class="text-gray text-sm">
              Click "Force Checkout" to manually check out a user
            </p>
          </div>
          {filteredActiveCheckIns.length === 0
            ? (
              <div class="empty-state" style={{ padding: "3rem" }}>
                <div class="empty-state-icon">🏢</div>
                <div class="empty-state-text">
                  {searchText
                    ? `No active check-ins match "${searchText}"`
                    : "No one is currently checked in"}
                </div>
                <div class="empty-state-hint">
                  Users will appear here when they check in
                </div>
              </div>
            )
            : (
              <div class="table-container" style={{ border: "none" }}>
                <table class="table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Desk</th>
                      <th>Check-in Time</th>
                      <th>Duration</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredActiveCheckIns.map((
                      checkIn: CheckInWithDetails,
                    ) => (
                      <tr
                        key={checkIn.id}
                        style={{
                          opacity: checkingOutId === checkIn.id ? "0.5" : "1",
                        }}
                      >
                        <td>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.5rem",
                            }}
                          >
                            <div
                              class="nav-avatar"
                              style={{
                                width: "32px",
                                height: "32px",
                                fontSize: "0.75rem",
                              }}
                            >
                              {(checkIn.username || checkIn.user_id)
                                .charAt(0).toUpperCase()}
                            </div>
                            <strong>
                              {checkIn.username || checkIn.user_id}
                            </strong>
                          </div>
                        </td>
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
                          <span class="badge badge-blue">
                            {formatDuration(checkIn.duration_seconds || 0)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleForceCheckout(checkIn)}
                            disabled={checkingOutId === checkIn.id}
                            class="btn btn-danger btn-sm"
                          >
                            {checkingOutId === checkIn.id
                              ? (
                                <div
                                  class="spinner"
                                  style={{
                                    width: "14px",
                                    height: "14px",
                                    borderWidth: "2px",
                                  }}
                                >
                                </div>
                              )
                              : (
                                "Force Checkout"
                              )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      )}

      {/* History Tab */}
      {tab === "history" && (
        <div class="card" style={{ padding: "0" }}>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid var(--color-border)",
            }}
          >
            <h2 class="card-title" style={{ marginBottom: "0" }}>
              Recent Check-in History
            </h2>
          </div>
          {filteredRecentCheckIns.length === 0
            ? (
              <div class="empty-state" style={{ padding: "3rem" }}>
                <div class="empty-state-icon">📅</div>
                <div class="empty-state-text">
                  {searchText
                    ? `No history matches "${searchText}"`
                    : "No check-in history in selected date range"}
                </div>
              </div>
            )
            : (
              <>
                <div class="table-container" style={{ border: "none" }}>
                  <table class="table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Desk</th>
                        <th>Check In</th>
                        <th>Check Out</th>
                        <th>Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRecentCheckIns.map((
                        checkIn: CheckInWithDetails,
                      ) => (
                        <tr key={checkIn.id}>
                          <td>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.5rem",
                              }}
                            >
                              <div
                                class="nav-avatar"
                                style={{
                                  width: "32px",
                                  height: "32px",
                                  fontSize: "0.75rem",
                                }}
                              >
                                {(checkIn.username || checkIn.user_id)
                                  .charAt(0).toUpperCase()}
                              </div>
                              <strong>
                                {checkIn.username || checkIn.user_id}
                              </strong>
                            </div>
                          </td>
                          <td>
                            {checkIn.desk_name || checkIn.desk_id}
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
                  class="text-gray text-sm"
                  style={{ padding: "1rem 1.5rem" }}
                >
                  Showing {filteredRecentCheckIns.length} of{" "}
                  {recentCheckIns.length} check-ins
                </div>
              </>
            )}
        </div>
      )}

      {/* Audit Logs Tab */}
      {tab === "audit" && (
        <div class="card" style={{ padding: "0" }}>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid var(--color-border)",
            }}
          >
            <h2 class="card-title" style={{ marginBottom: "0" }}>
              System Audit Logs
            </h2>
          </div>
          {filteredAuditLogs.length === 0
            ? (
              <div class="empty-state" style={{ padding: "3rem" }}>
                <div class="empty-state-icon">📋</div>
                <div class="empty-state-text">
                  {searchText
                    ? `No audit logs match "${searchText}"`
                    : "No audit logs in selected date range"}
                </div>
              </div>
            )
            : (
              <>
                <div class="table-container" style={{ border: "none" }}>
                  <table class="table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Action</th>
                        <th>Entity Type</th>
                        <th>Admin</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAuditLogs.map((log: AuditLog) => (
                        <tr key={log.id}>
                          <td>{formatDate(log.created_at)}</td>
                          <td>
                            <span
                              class={`badge ${
                                getActionBadgeClass(log.action_type)
                              }`}
                            >
                              {log.action_type}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontWeight: "500" }}>
                              {log.entity_type}
                            </span>
                          </td>
                          <td>
                            <span class="text-muted">
                              {log.admin_username || "-"}
                            </span>
                          </td>
                          <td>
                            {(() => {
                              const formatted = formatDetails(
                                log.details,
                                log.action_type,
                                log.entity_type,
                              );
                              if (!formatted) {
                                return <span class="text-muted">-</span>;
                              }
                              return (
                                <div>
                                  <span style={{ fontWeight: "500" }}>
                                    {formatted.primary}
                                  </span>
                                  {formatted.secondary && (
                                    <span class="text-muted text-sm">
                                      {formatted.secondary}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div
                  class="text-gray text-sm"
                  style={{ padding: "1rem 1.5rem" }}
                >
                  Showing {filteredAuditLogs.length} of {auditLogs.length} logs
                </div>
              </>
            )}
        </div>
      )}
    </div>
  );
}
