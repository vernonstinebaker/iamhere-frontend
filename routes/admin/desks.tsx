import { Head } from "$fresh/runtime.ts";
import DesksIsland from "../../islands/DesksIsland.tsx";

export default function AdminDesks() {
  return (
    <>
      <Head>
        <title>Manage Desks - iamhere</title>
      </Head>
      <DesksIsland />
    </>
  );
}
