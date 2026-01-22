import { Head } from "$fresh/runtime.ts";
import HomeRedirect from "../islands/HomeRedirect.tsx";

export default function Home() {
  return (
    <div class="min-h-screen bg-gray-100 flex items-center justify-center">
      <Head>
        <title>iamhere - Desk Check-in System</title>
      </Head>
      <HomeRedirect />
    </div>
  );
}
