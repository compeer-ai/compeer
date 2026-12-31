import { createServer } from "@compeer-ai/entrypoints/server";
import { createContext } from "@compeer-ai/core/context";
import { createDatabase } from "@/database";
import type { WorkerCacheStorage } from "@/models/workerCache";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { githubOnboardingExposedService } from "@/services/githubOnboardingExposedService";
import { githubWebhookExposedService } from "@/services/githubWebhookExposedService";
import { topologyExposedService } from "@/services/topologyExposedService";

type WorkerEnvironment = {
  TOPOLOGY_DB?: unknown;
};

export default {
  fetch: async function (request: Request, env?: WorkerEnvironment) {
    const server = createServer(
      {
        githubOnboardingExposedService,
        githubWebhookExposedService,
        topologyExposedService,
      },
      {
        context: async function (request) {
          const context = createContext(serverContextSchema);
          if (env?.TOPOLOGY_DB) {
            context.set("db", createDatabase(env.TOPOLOGY_DB));
          }
          const { caches } = globalThis as { caches?: WorkerCacheStorage };
          if (caches?.default) {
            context.set("workerCache", caches.default);
          }
          const pathname = new URL(request.url).pathname;
          if (pathname === "/githubWebhookExposedService/handle") {
            const authorization = request.headers.get("authorization");
            if (authorization) {
              context.set("githubAuthorization", authorization);
            }
          }
          return context;
        },
      },
    );
    return server.fetch(request);
  },
};
