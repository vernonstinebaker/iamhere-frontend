import { useState } from "preact/hooks";
import { api } from "../api/client.ts";

export default function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.auth.login(username, password);

      if (response.success && response.token && response.user) {
        api.auth.setAuth(response.token, response.user, rememberMe);
        globalThis.location.href = "/dashboard";
      } else {
        setError(response.error || "Login failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="login-card">
      <h1 class="login-title">iamhere</h1>
      <p class="login-subtitle">Welcome back! Please sign in to continue.</p>

      {error && <div class="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div class="form-group">
          <label for="username" class="form-label">
            Username
          </label>
          <input
            type="text"
            id="username"
            value={username}
            onInput={(e) => setUsername((e.target as HTMLInputElement).value)}
            class="form-input"
            placeholder="Enter your username"
            required
            disabled={loading}
            autoFocus
          />
        </div>

        <div class="form-group">
          <label for="password" class="form-label">
            Password
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
            class="form-input"
            placeholder="Enter your password"
            required
            disabled={loading}
          />
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) =>
                setRememberMe((e.target as HTMLInputElement).checked)}
              disabled={loading}
            />
            <span>Remember me</span>
          </label>
          <p class="form-hint">
            Session expires after 1 hour if unchecked
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          class="btn btn-primary btn-full"
        >
          {loading
            ? (
              <>
                <div
                  class="spinner"
                  style={{ width: "20px", height: "20px", borderWidth: "2px" }}
                >
                </div>
                Signing in...
              </>
            )
            : (
              "Sign In"
            )}
        </button>
      </form>
    </div>
  );
}
