import { useEffect, useState } from "preact/hooks";
import { api } from "../api/client.ts";
import type { Desk } from "../api/types.ts";

export default function DesksIsland() {
  const [desks, setDesks] = useState<Desk[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingDesk, setEditingDesk] = useState<Desk | null>(null);
  const [searchText, setSearchText] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    zone: "",
    description: "",
  });
  const [editFormData, setEditFormData] = useState({
    name: "",
    zone: "",
    description: "",
    is_active: true,
  });
  const [error, setError] = useState("");

  const filteredDesks = desks.filter((desk) => {
    if (!searchText) return true;
    const query = searchText.toLowerCase();
    return (
      desk.name.toLowerCase().includes(query) ||
      desk.zone.toLowerCase().includes(query) ||
      (desk.description?.toLowerCase().includes(query) ?? false)
    );
  });

  useEffect(() => {
    if (!api.auth.isAuthenticated() || !api.auth.isAdmin()) {
      globalThis.location.href = "/dashboard";
      return;
    }
    loadDesks();
  }, []);

  const loadDesks = async () => {
    try {
      const data = await api.desks.list();
      setDesks(data);
    } catch (err) {
      console.error("Failed to load desks:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDesk = async (e: Event) => {
    e.preventDefault();
    setError("");
    try {
      const response = await api.desks.create({
        name: formData.name,
        zone: formData.zone,
        description: formData.description || null,
        is_active: true,
      });

      if (response) {
        setShowAddModal(false);
        setFormData({ name: "", zone: "", description: "" });
        loadDesks();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleEditDesk = (desk: Desk) => {
    setEditingDesk(desk);
    setEditFormData({
      name: desk.name,
      zone: desk.zone,
      description: desk.description || "",
      is_active: desk.is_active,
    });
    setError("");
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e: Event) => {
    e.preventDefault();
    if (!editingDesk) return;

    setError("");
    try {
      await api.desks.update(editingDesk.id, {
        name: editFormData.name !== editingDesk.name
          ? editFormData.name
          : undefined,
        zone: editFormData.zone !== editingDesk.zone
          ? editFormData.zone
          : undefined,
        description:
          editFormData.description !== (editingDesk.description || "")
            ? (editFormData.description || null)
            : undefined,
        is_active: editFormData.is_active !== editingDesk.is_active
          ? editFormData.is_active
          : undefined,
      });
      setShowEditModal(false);
      setEditingDesk(null);
      loadDesks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleDeleteDesk = async (deskId: string) => {
    if (!confirm("Are you sure you want to delete this desk?")) return;

    try {
      await api.desks.delete(deskId);
      loadDesks();
    } catch (err) {
      alert(
        "Failed to delete desk: " +
          (err instanceof Error ? err.message : "Unknown error"),
      );
    }
  };

  const handleToggleActive = async (deskId: string, currentStatus: boolean) => {
    try {
      await api.desks.update(deskId, { is_active: !currentStatus });
      loadDesks();
    } catch (err) {
      alert(
        "Failed to update desk: " +
          (err instanceof Error ? err.message : "Unknown error"),
      );
    }
  };

  if (loading) {
    return (
      <div class="loading-container">
        <div>
          <div class="spinner"></div>
          <p class="loading-text">Loading desks...</p>
        </div>
      </div>
    );
  }

  return (
    <div class="page-container animate-fade-in">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h1 class="page-title" style={{ marginBottom: "0.25rem" }}>
            Manage Desks
          </h1>
          <p class="text-gray text-sm">Create and manage desk locations</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          class="btn btn-primary"
        >
          Add Desk
        </button>
      </div>

      <div class="mb-6">
        <input
          type="text"
          placeholder="Search desks by name, zone, or description..."
          value={searchText}
          onInput={(e) => setSearchText((e.target as HTMLInputElement).value)}
          class="form-input"
          style={{ maxWidth: "400px" }}
        />
      </div>

      {filteredDesks.length === 0
        ? (
          <div class="card" style={{ padding: "4rem 2rem" }}>
            <div class="empty-state">
              <div class="empty-state-icon">📋</div>
              <div class="empty-state-text">
                {searchText
                  ? `No desks match "${searchText}"`
                  : "No desks found"}
              </div>
              <div class="empty-state-hint">
                {searchText
                  ? "Try a different search term"
                  : "Add your first desk to get started"}
              </div>
            </div>
          </div>
        )
        : (
          <div class="grid grid-3">
            {filteredDesks.map((desk: Desk) => (
              <div
                key={desk.id}
                class="card"
                style={{ opacity: desk.is_active ? "1" : "0.5" }}
              >
                <div class="flex justify-between items-start mb-4">
                  <div
                    class="nav-avatar"
                    style={{
                      width: "40px",
                      height: "40px",
                      fontSize: "1.125rem",
                      background: "var(--gradient-green)",
                    }}
                  >
                    🪑
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(desk.id, desk.is_active)}
                    class={`badge ${
                      desk.is_active ? "badge-success" : "badge-red"
                    }`}
                    style={{ cursor: "pointer", border: "none" }}
                  >
                    {desk.is_active ? "Active" : "Inactive"}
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
                  {desk.name}
                </h3>

                <div
                  class="text-sm text-gray"
                  style={{ marginBottom: "1.5rem" }}
                >
                  <div class="flex items-center gap-2 mb-2">
                    <span style={{ fontWeight: "600" }}>Zone:</span>
                    <span>{desk.zone}</span>
                  </div>
                  {desk.description && (
                    <p style={{ lineHeight: "1.5" }}>
                      {desk.description}
                    </p>
                  )}
                </div>

                <div class="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditDesk(desk)}
                    class="btn btn-secondary"
                    style={{ flex: "1" }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDesk(desk.id)}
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
              <h2 class="modal-title">Add New Desk</h2>
            </div>
            <form onSubmit={handleAddDesk}>
              <div class="modal-body">
                {error && <div class="alert alert-error">{error}</div>}
                <div class="form-group">
                  <label class="form-label">Desk Name</label>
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
                  <label class="form-label">Zone</label>
                  <input
                    type="text"
                    value={formData.zone}
                    onInput={(e) =>
                      setFormData({
                        ...formData,
                        zone: (e.target as HTMLInputElement).value,
                      })}
                    class="form-input"
                    required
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
                  Create Desk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingDesk && (
        <div
          class="modal-overlay"
          onClick={() => {
            setShowEditModal(false);
            setEditingDesk(null);
          }}
        >
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">Edit Desk</h2>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div class="modal-body">
                {error && <div class="alert alert-error">{error}</div>}
                <div class="form-group">
                  <label class="form-label">Desk Name</label>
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
                  <label class="form-label">Zone</label>
                  <input
                    type="text"
                    value={editFormData.zone}
                    onInput={(e) =>
                      setEditFormData({
                        ...editFormData,
                        zone: (e.target as HTMLInputElement).value,
                      })}
                    class="form-input"
                    required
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
                    Active Desk
                  </label>
                </div>
                <div class="form-group">
                  <label class="form-label">Created</label>
                  <p class="text-sm text-gray">
                    {new Date(editingDesk.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div class="modal-footer">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingDesk(null);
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
