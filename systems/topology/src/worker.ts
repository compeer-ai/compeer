import { createServer } from "@compeer-ai/entrypoints/server";
import { createContext } from "@compeer-ai/framework";
import { createDatabase } from "@/database";
import type { IntrospectionStorage } from "@/models/introspectionStorage";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { githubOnboardingExposedService } from "@/services/githubOnboardingExposedService";
import { githubWebhookExposedService } from "@/services/githubWebhookExposedService";
import { introspectionExposedService } from "@/services/introspectionExposedService";

type WorkerEnvironment = {
  INTROSPECTIONS?: IntrospectionStorage;
  TOPOLOGY_DB?: unknown;
};

export default {
  fetch: async function (request: Request, env?: WorkerEnvironment) {
    const server = createServer(
      {
        githubOnboardingExposedService,
        githubWebhookExposedService,
        introspectionExposedService,
      },
      {
        context: async function (request) {
          const context = createContext(serverContextSchema);
          if (env?.INTROSPECTIONS) {
            context.set("introspectionStorage", env.INTROSPECTIONS);
          }
          if (env?.TOPOLOGY_DB) {
            context.set("db", createDatabase(env.TOPOLOGY_DB));
          }
          const pathname = new URL(request.url).pathname;
          if (pathname === "/githubWebhookExposedService/handle") {
            context.set("githubWebhookRawBody", await request.text());
            const signature = request.headers.get("x-hub-signature-256");
            if (signature) {
              context.set("githubWebhookSignature", signature);
            }
            const event = request.headers.get("x-github-event");
            if (event) {
              context.set("githubWebhookEvent", event);
            }
            const delivery = request.headers.get("x-github-delivery");
            if (delivery) {
              context.set("githubWebhookDelivery", delivery);
            }
          }
          return context;
        },
      },
    );
    return server.fetch(request);
  },
};
