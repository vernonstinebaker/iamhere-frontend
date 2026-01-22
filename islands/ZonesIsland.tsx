import { useEffect, useState } from "preact/hooks";
import { api } from "../api/client.ts";
import type { Zone } from "../api/types.ts";

export default function ZonesIsland() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [searchText, setSearchText] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [editFormData, setEditFormData] = useState({
    name: "",
    description: "",
    is_active: true,
  });
  const [error, setError] = useState("");

  const filteredZones = zones.filter((zone) => {
    if (!searchText) return true;
    const query = searchText.toLowerCase();
    return (
      zone.name.toLowerCase().includes(query) ||
      (zone.description?.toLowerCase().includes(query) ?? false)
    );
  });

  useEffect(() => {
    if (!api.auth.isAuthenticated() || !api.auth.isAdmin()) {
      globalThis.location.href = "/dashboard";
      return;
    }
    loadZones();
  }, []);

  const loadZones = async () => {
    try {
      const data = await api.zones.list();
      setZones(data);
    } catch (err) {
      console.error("Failed to load zones:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddZone = async (e: Event) => {
    e.preventDefault();
    setError("");
    try {
      const response = await api.zones.create({
        name: formData.name,
        description: formData.description || null,
        is_active: true,
      });

      if (response) {
        setShowAddModal(false);
        setFormData({ name: "", description: "" });
        loadZones();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleEditZone = (zone: Zone) => {
    setEditingZone(zone);
    setEditFormData({
      name: zone.name,
      description: zone.description || "",
      is_active: zone.is_active,
    });
    setError("");
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e: Event) => {
    e.preventDefault();
    if (!editingZone) return;

    setError("");
    try {
      await api.zones.update(editingZone.id, {
        name: editFormData.name !== editingZone.name
          ? editFormData.name
          : undefined,
        description:
          editFormData.description !== (editingZone.description || "")
            ? (editFormData.description || null)
            : undefined,
        is_active: editFormData.is_active !== editingZone.is_active
          ? editFormData.is_active
          : undefined,
      });
      setShowEditModal(false);
      setEditingZone(null);
      loadZones();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleDeleteZone = async (zoneId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this zone? Desks in this zone will not be affected.",
      )
    ) return;

    try {
      await api.zones.delete(zoneId);
      loadZones();
    } catch (err) {
      alert(
        "Failed to delete zone: " +
          (err instanceof Error ? err.message : "Unknown error"),
      );
    }
  };

  const handleToggleActive = async (zoneId: string, currentStatus: boolean) => {
    try {
      await api.zones.update(zoneId, { is_active: !currentStatus });
      loadZones();
    } catch (err) {
      alert(
        "Failed to update zone: " +
          (err instanceof Error ? err.message : "Unknown error"),
      );
    }
  };

  if (loading) {
    return (
      <div class="loading-container">
        <div>
          <div class="spinner"></div>
          <p class="loading-text">Loading zones...</p>
        </div>
      </div>
    );
  }

  return (
    <div class="page-container animate-fade-in">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h1 class="page-title" style={{ marginBottom: "0.25rem" }}>
            Manage Zones
          </h1>
          <p class="text-gray text-sm">
            Organize desks into logical zones or areas
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          class="btn btn-primary"
        >
          Add Zone
        </button>
      </div>

      <div class="mb-6">
        <input
          type="text"
          placeholder="Search zones by name or description..."
          value={searchText}
          onInput={(e) => setSearchText((e.target as HTMLInputElement).value)}
          class="form-input"
          style={{ maxWidth: "400px" }}
        />
      </div>

      {filteredZones.length === 0
        ? (
          <div class="card" style={{ padding: "4rem 2rem" }}>
            <div class="empty-state">
              <div class="empty-state-icon">🗺️</div>
              <div class="empty-state-text">
                {searchText
                  ? `No zones match "${searchText}"`
                  : "No zones found"}
              </div>
              <div class="empty-state-hint">
                {searchText
                  ? "Try a different search term"
                  : "Create your first zone to organize desks"}
              </div>
            </div>
          </div>
        )
        : (
          <div class="grid grid-3">
            {filteredZones.map((zone: Zone) => (
              <div
                key={zone.id}
                class="card"
                style={{ opacity: zone.is_active ? "1" : "0.5" }}
              >
                <div class="flex justify-between items-start mb-4">
                  <div
                    class="nav-avatar"
                    style={{
                      width: "40px",
                      height: "40px",
                      fontSize: "1.125rem",
                      background:
                        "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                    }}
                  >
                    🗺️
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(zone.id, zone.is_active)}
                    class={`badge ${
                      zone.is_active ? "badge-success" : "badge-red"
                    }`}
                    style={{ cursor: "pointer", border: "none" }}
                  >
                    {zone.is_active ? "Active" : "Inactive"}
                  </button>
                </div>

                <h3
                  style={{
                    fontSize: "1.25rem",
                    fontWeight: "700",
                    marginBottom: "0.5rem",
                    color: "var(--color-text-primary)",
                  }}
                >
                  {zone.name}
                </h3>

                <div
                  class="text-sm text-gray"
                  style={{ marginBottom: "1.5rem" }}
                >
                  {zone.description
                    ? (
                      <p style={{ lineHeight: "1.5", marginBottom: "0.75rem" }}>
                        {zone.description}
                      </p>
                    )
                    : (
                      <p
                        class="text-muted"
                        style={{ fontStyle: "italic", marginBottom: "0.75rem" }}
                      >
                        No description
                      </p>
                    )}
                  <p class="text-muted" style={{ fontSize: "0.75rem" }}>
                    Created {new Date(zone.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div class="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditZone(zone)}
                    class="btn btn-secondary"
                    style={{ flex: "1" }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteZone(zone.id)}
                    class="btn btn-danger"
                    style={{ flex: "1" }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      {showAddModal && (
        <div
          class="modal-overlay"
          onClick={() => setShowAddModal(false)}
        >
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">Add New Zone</h2>
            </div>
            <form onSubmit={handleAddZone}>
              <div class="modal-body">
                {error && <div class="alert alert-error">{error}</div>}
                <div class="form-group">
                  <label class="form-label">Zone Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onInput={(e) =>
                      setFormData({
                        ...formData,
                        name: (e.target as HTMLInputElement).value,
                      })}
                    class="form-input"
                    required
                    autoFocus
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">Description (optional)</label>
                  <textarea
                    value={formData.description}
                    onInput={(e) =>
                      setFormData({
                        ...formData,
                        description: (e.target as HTMLTextAreaElement).value,
                      })}
                    class="form-textarea"
                    rows={3}
                  />
                </div>
              </div>
              <div class="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  class="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" class="btn btn-primary">
                  Create Zone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingZone && (
        <div
          class="modal-overlay"
          onClick={() => {
            setShowEditModal(false);
            setEditingZone(null);
          }}
        >
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">Edit Zone</h2>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div class="modal-body">
                {error && <div class="alert alert-error">{error}</div>}
                <div class="form-group">
                  <label class="form-label">Zone Name</label>
                  <input
                    type="text"
                    value={editFormData.name}
                    onInput={(e) =>
                      setEditFormData({
                        ...editFormData,
                        name: (e.target as HTMLInputElement).value,
                      })}
                    class="form-input"
                    required
                    autoFocus
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">Description (optional)</label>
                  <textarea
                    value={editFormData.description}
                    onInput={(e) =>
                      setEditFormData({
                        ...editFormData,
                        description: (e.target as HTMLTextAreaElement).value,
                      })}
                    class="form-textarea"
                    rows={3}
                  />
                </div>
                <div class="form-group">
                  <label
                    class="form-label"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={editFormData.is_active}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          is_active: (e.target as HTMLInputElement).checked,
                        })}
                    />
                    Active Zone
                  </label>
                </div>
                <div class="form-group">
                  <label class="form-label">Created</label>
                  <p class="text-sm text-gray">
                    {new Date(editingZone.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div class="modal-footer">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingZone(null);
                  }}
                  class="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" class="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
