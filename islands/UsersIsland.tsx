import { useEffect, useState } from "preact/hooks";
import { api } from "../api/client.ts";
import type { User } from "../api/types.ts";

export default function UsersIsland() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [searchText, setSearchText] = useState("");
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    role: "user" as "user" | "admin",
  });
  const [editFormData, setEditFormData] = useState({
    username: "",
    role: "user" as "user" | "admin",
    is_active: true,
  });
  const [error, setError] = useState("");

  const filteredUsers = users.filter((user) => {
    if (!searchText) return true;
    const query = searchText.toLowerCase();
    return (
      user.username.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query)
    );
  });

  useEffect(() => {
    if (!api.auth.isAuthenticated() || !api.auth.isAdmin()) {
      globalThis.location.href = "/dashboard";
      return;
    }
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await api.users.list();
      setUsers(data);
    } catch (err) {
      console.error("Failed to load users:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: Event) => {
    e.preventDefault();
    setError("");
    try {
      const response = await api.users.create({
        username: formData.username,
        password_hash: formData.password,
        role: formData.role,
        is_active: true,
        last_login: null,
      });

      if (response) {
        setShowAddModal(false);
        setFormData({ username: "", password: "", role: "user" });
        loadUsers();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setEditFormData({
      username: user.username,
      role: user.role,
      is_active: user.is_active,
    });
    setError("");
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e: Event) => {
    e.preventDefault();
    if (!editingUser) return;

    setError("");
    try {
      await api.users.update(editingUser.id, {
        username: editFormData.username !== editingUser.username
          ? editFormData.username
          : undefined,
        role: editFormData.role !== editingUser.role
          ? editFormData.role
          : undefined,
        is_active: editFormData.is_active !== editingUser.is_active
          ? editFormData.is_active
          : undefined,
      });
      setShowEditModal(false);
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;

    try {
      await api.users.delete(userId);
      loadUsers();
    } catch (err) {
      alert(
        "Failed to delete user: " +
          (err instanceof Error ? err.message : "Unknown error"),
      );
    }
  };

  const handleToggleActive = async (userId: string, currentStatus: boolean) => {
    try {
      await api.users.update(userId, { is_active: !currentStatus });
      loadUsers();
    } catch (err) {
      alert(
        "Failed to update user: " +
          (err instanceof Error ? err.message : "Unknown error"),
      );
    }
  };

  if (loading) {
    return (
      <div class="loading-container">
        <div>
          <div class="spinner"></div>
          <p class="loading-text">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div class="page-container animate-fade-in">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h1 class="page-title" style={{ marginBottom: "0.25rem" }}>
            Manage Users
          </h1>
          <p class="text-gray text-sm">Manage user accounts and permissions</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          class="btn btn-primary"
        >
          Add User
        </button>
      </div>

      <div class="mb-6">
        <input
          type="text"
          placeholder="Search users by name or role..."
          value={searchText}
          onInput={(e) => setSearchText((e.target as HTMLInputElement).value)}
          class="form-input"
          style={{ maxWidth: "350px" }}
        />
      </div>

      {filteredUsers.length === 0
        ? (
          <div class="card" style={{ padding: "4rem 2rem" }}>
            <div class="empty-state">
              <div class="empty-state-icon">👥</div>
              <div class="empty-state-text">
                {searchText
                  ? `No users match "${searchText}"`
                  : "No users found"}
              </div>
              <div class="empty-state-hint">
                {searchText
                  ? "Try a different search term"
                  : "Add your first user to get started"}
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
                    <th>Username</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user: User) => (
                    <tr key={user.id}>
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
                            {user.username.charAt(0).toUpperCase()}
                          </div>
                          <strong>{user.username}</strong>
                        </div>
                      </td>
                      <td>
                        <span
                          class={`badge ${
                            user.role === "admin"
                              ? "badge-purple"
                              : "badge-gray"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleActive(user.id, user.is_active)}
                          class={`badge ${
                            user.is_active ? "badge-success" : "badge-red"
                          }`}
                          style={{
                            cursor: "pointer",
                            border: "none",
                            transition: "all 0.2s ease",
                          }}
                        >
                          {user.is_active ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td>
                        {user.last_login
                          ? new Date(user.last_login).toLocaleDateString()
                          : <span class="text-muted">Never</span>}
                      </td>
                      <td>
                        <div class="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditUser(user)}
                            class="btn btn-secondary btn-sm"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user.id)}
                            class="btn btn-danger btn-sm"
                          >
                            Delete
                          </button>
                        </div>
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
              Showing {filteredUsers.length} of {users.length} users
            </div>
          </div>
        )}

      {showAddModal && (
        <div
          class="modal-overlay"
          onClick={() => setShowAddModal(false)}
        >
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">Add New User</h2>
            </div>
            <form onSubmit={handleAddUser}>
              <div class="modal-body">
                {error && <div class="alert alert-error">{error}</div>}
                <div class="form-group">
                  <label class="form-label">Username</label>
                  <input
                    type="text"
                    value={formData.username}
                    onInput={(e) =>
                      setFormData({
                        ...formData,
                        username: (e.target as HTMLInputElement).value,
                      })}
                    class="form-input"
                    required
                    autoFocus
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onInput={(e) =>
                      setFormData({
                        ...formData,
                        password: (e.target as HTMLInputElement).value,
                      })}
                    class="form-input"
                    required
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        role: (e.target as HTMLSelectElement).value as
                          | "user"
                          | "admin",
                      })}
                    class="form-select"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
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
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingUser && (
        <div
          class="modal-overlay"
          onClick={() => {
            setShowEditModal(false);
            setEditingUser(null);
          }}
        >
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">Edit User</h2>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div class="modal-body">
                {error && <div class="alert alert-error">{error}</div>}
                <div class="form-group">
                  <label class="form-label">Username</label>
                  <input
                    type="text"
                    value={editFormData.username}
                    onInput={(e) =>
                      setEditFormData({
                        ...editFormData,
                        username: (e.target as HTMLInputElement).value,
                      })}
                    class="form-input"
                    required
                    autoFocus
                  />
                </div>
                <div class="form-group">
                  <label class="form-label">Role</label>
                  <select
                    value={editFormData.role}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        role: (e.target as HTMLSelectElement).value as
                          | "user"
                          | "admin",
                      })}
                    class="form-select"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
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
                    Active User
                  </label>
                </div>
                {editingUser.last_login && (
                  <div class="form-group">
                    <label class="form-label">Last Login</label>
                    <p class="text-sm text-gray">
                      {new Date(editingUser.last_login).toLocaleString()}
                    </p>
                  </div>
                )}
                <div class="form-group">
                  <label class="form-label">Created</label>
                  <p class="text-sm text-gray">
                    {new Date(editingUser.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div class="modal-footer">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingUser(null);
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
