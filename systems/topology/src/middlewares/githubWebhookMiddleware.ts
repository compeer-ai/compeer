import { createMiddleware, inject } from "@compeer-ai/framework";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { environmentVariablesService } from "@/services/environmentVariablesService";
import { githubWebhookSignature } from "@/utilities/githubWebhookSignature";

export const githubWebhookMiddleware = inject({
  context: serverContextSchema,
})(function ({ context }) {
  return createMiddleware({ context })(async function ({
    context,
    middlewareResult,
    next,
  }) {
    const payload = context.get("githubWebhookRawBody");
    const signature = context.get("githubWebhookSignature");
    if (!payload || !signature) {
      return middlewareResult.unauthorized("Missing GitHub webhook signature");
    }
    const [secret, secretError] = await environmentVariablesService.retrieve(
      { key: "GITHUB_WEBHOOK_SECRET" },
      context,
    );
    if (secretError !== null || !secret) {
      return middlewareResult.internalServerError(
        secretError ?? "GitHub webhook secret is not configured",
      );
    }
    const [valid, signatureError] = await githubWebhookSignature(
      { payload, signature, secret },
      context,
    );
    if (signatureError !== null) {
      return middlewareResult.internalServerError(signatureError);
    }
    if (!valid) {
      return middlewareResult.unauthorized("Invalid GitHub webhook signature");
    }
    next();
  });
});
