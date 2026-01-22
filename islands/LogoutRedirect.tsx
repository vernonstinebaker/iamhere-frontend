import { useEffect } from "preact/hooks";
import { api } from "../api/client.ts";

export default function LogoutRedirect() {
  useEffect(() => {
    // Call logoutWithAudit to record in audit log, then redirect
    api.auth.logoutWithAudit().then(() => {
      globalThis.location.href = "/login";
    });
  }, []);

  return <div class="text-xl">Logging out...</div>;
}
