import { useEffect } from "preact/hooks";
import { api } from "../api/client.ts";

export default function HomeRedirect() {
  useEffect(() => {
    if (api.auth.isAuthenticated()) {
      globalThis.location.href = "/dashboard";
    } else {
      globalThis.location.href = "/login";
    }
  }, []);

  return <div class="text-xl">Redirecting...</div>;
}
