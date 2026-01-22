import { Head } from "$fresh/runtime.ts";
import HistoryIsland from "../islands/HistoryIsland.tsx";

export default function History() {
  return (
    <>
      <Head>
        <title>History - iamhere</title>
      </Head>
      <HistoryIsland />
    </>
  );
}
