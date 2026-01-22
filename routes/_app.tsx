import type { PageProps } from "$fresh/server.ts";
import Navigation from "../islands/Navigation.tsx";

export default function App({ Component }: PageProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        <Navigation />
        <main class="main-content">
          <Component />
        </main>
      </body>
    </html>
  );
}
