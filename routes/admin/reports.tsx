import { Head } from "$fresh/runtime.ts";
import ReportsIsland from "../../islands/ReportsIsland.tsx";

export default function AdminReports() {
  return (
    <>
      <Head>
        <title>Reports - iamhere</title>
      </Head>
      <ReportsIsland />
    </>
  );
}
