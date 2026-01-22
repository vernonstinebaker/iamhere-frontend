import { Head } from "$fresh/runtime.ts";
import ZonesIsland from "../../islands/ZonesIsland.tsx";

export default function AdminZones() {
  return (
    <>
      <Head>
        <title>Manage Zones - iamhere</title>
      </Head>
      <ZonesIsland />
    </>
  );
}
