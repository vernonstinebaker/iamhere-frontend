import { Head } from "$fresh/runtime.ts";
import DashboardIsland from "../islands/DashboardIsland.tsx";

export default function Dashboard() {
  return (
    <>
      <Head>
        <title>Dashboard - iamhere</title>
      </Head>
      <DashboardIsland />
    </>
  );
}
