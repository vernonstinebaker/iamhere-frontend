import { useEffect, useState } from "preact/hooks";
import { api } from "../api/client.ts";

interface User {
  username: string;
  role: string;
}

export default function Navigation() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentPath, setCurrentPath] = useState("");

  useEffect(() => {
    // Check if session is expired (isAuthenticated handles this)
    const authenticated = api.auth.isAuthenticated();
    setIsAuthenticated(authenticated);

    if (authenticated) {
      setUser(api.auth.getUser());
    } else if (globalThis.location.pathname !== "/login") {
      // Session expired or not authenticated, redirect to login
      // But only if we're not already on the login page
      const hasToken = !!localStorage.getItem("auth_token");
      if (hasToken) {
        // Had a token but it expired - clear and redirect
        api.auth.logout();
        globalThis.location.href = "/login";
        return;
      }
    }

    setCurrentPath(globalThis.location.pathname);
  }, []);

  const isAdmin = user?.role === "admin";

  const isActive = (path: string) => {
    if (path === "/dashboard" && currentPath === "/") return true;
    return currentPath === path || currentPath.startsWith(path);
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <nav class="nav">
      <div class="nav-container">
        <div class="nav-left">
          <a href="/" class="nav-brand">
            iamhere
          </a>
          <div class="nav-links">
            <a
              href="/dashboard"
              class={`nav-link ${isActive("/dashboard") ? "active" : ""}`}
            >
              Dashboard
            </a>
            <a
              href="/history"
              class={`nav-link ${isActive("/history") ? "active" : ""}`}
            >
              History
            </a>
            {isAdmin && (
              <>
                <a
                  href="/admin/users"
                  class={`nav-link ${isActive("/admin/users") ? "active" : ""}`}
                >
                  Users
                </a>
                <a
                  href="/admin/desks"
                  class={`nav-link ${isActive("/admin/desks") ? "active" : ""}`}
                >
                  Desks
                </a>
                <a
                  href="/admin/zones"
                  class={`nav-link ${isActive("/admin/zones") ? "active" : ""}`}
                >
                  Zones
                </a>
                <a
                  href="/admin/reports"
                  class={`nav-link ${
                    isActive("/admin/reports") ? "active" : ""
                  }`}
                >
                  Reports
                </a>
              </>
            )}
          </div>
        </div>
        <div class="nav-right">
          <div class="nav-user-info">
            <div class="nav-avatar">
              {user?.username.charAt(0).toUpperCase()}
            </div>
            <span class="nav-username">{user?.username}</span>
          </div>
          <span class="nav-role">{user?.role}</span>
          <a href="/logout" class="nav-logout">
            Logout
          </a>
        </div>
      </div>
    </nav>
  );
}
