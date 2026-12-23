import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

async function main() {
  const serverModule = process.env.INTROSPECT_SERVER_MODULE;
  const serverExport = process.env.INTROSPECT_SERVER_EXPORT;

  if (!serverModule) {
    throw new Error("server-module is required");
  }
  if (!serverExport) {
    throw new Error("server-export is required");
  }

  const module = await import(
    pathToFileURL(
      resolve(process.env.GITHUB_WORKSPACE || process.cwd(), serverModule),
    ).href
  );
  const handler = module[serverExport];
  if (!handler || typeof handler.fetch !== "function") {
    throw new Error(
      `Export "${serverExport}" from "${serverModule}" must be a createServer result`,
    );
  }

  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: handler.fetch,
  });
  try {
    const response = await fetch(`http://127.0.0.1:${server.port}/topology`);
    if (!response.ok) {
      throw new Error(`Topology endpoint returned HTTP ${response.status}`);
    }
    const topology = await response.json();
    console.log(JSON.stringify(topology, null, 2));
  } finally {
    server.stop(true);
  }
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exit(1);
}
