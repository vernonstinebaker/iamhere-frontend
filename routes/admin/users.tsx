import { Head } from "$fresh/runtime.ts";
import UsersIsland from "../../islands/UsersIsland.tsx";

export default function AdminUsers() {
  return (
    <>
      <Head>
        <title>Manage Users - iamhere</title>
      </Head>
      <UsersIsland />
    </>
  );
}
