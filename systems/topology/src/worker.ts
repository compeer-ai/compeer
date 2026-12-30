import { createServer } from "@compeer-ai/entrypoints/server";
import { createContext } from "@compeer-ai/framework";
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
          const workerCacheStorage = (
            globalThis as { caches?: WorkerCacheStorage }
          ).caches;
          if (workerCacheStorage) {
            if (workerCacheStorage.default) {
              context.set("workerCache", workerCacheStorage.default);
            } else if (typeof workerCacheStorage.open === "function") {
              context.set(
                "workerCache",
                await workerCacheStorage.open("compeer-topology"),
              );
            }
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
