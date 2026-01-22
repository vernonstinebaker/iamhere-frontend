import { Head } from "$fresh/runtime.ts";
import LogoutRedirect from "../islands/LogoutRedirect.tsx";

export default function Logout() {
  return (
    <div class="min-h-screen bg-gray-100 flex items-center justify-center">
      <Head>
        <title>Logging out - iamhere</title>
      </Head>
      <LogoutRedirect />
    </div>
  );
}
