import { createExposedService, type Context } from "@compeer-ai/framework";
import { Buffer } from "node:buffer";
import * as v from "valibot";
import {
  createGithubInstallationToken,
  createIssueComment,
  readRepositoryFileContent,
  readAllPullRequestsForCommit,
} from "@/clients/githubAppClient";
import { githubWebhookMiddleware } from "@/middlewares/githubWebhookMiddleware";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { topologySchema } from "@/schemas/topologySchema";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { topologyComment } from "@/utilities/topologyComment";

export const githubWebhookExposedService = createExposedService({
  middleware: [githubWebhookMiddleware],
  repositories: { githubInstallationRepository, githubRepositoryRepository },
  services: { githubConfigurationService },
  utilities: { topologyComment },
})(function ({ layer, result }) {
  return {
    handle: layer({
      input: v.looseObject({}),
      output: v.object({
        handled: v.boolean(),
        commented: v.boolean(),
      }),
    })(async function (_input, { repositories, services, context, utilities }) {
      const requestContext = context as unknown as Context<
        typeof serverContextSchema
      >;
      const event = requestContext.get("githubWebhookEvent");
      if (event !== "push") {
        return result.ok({ handled: false, commented: false });
      }
      const rawBody = requestContext.get("githubWebhookRawBody");
      if (!rawBody) {
        return result.badRequest("Missing GitHub webhook payload");
      }
      let payloadJson: unknown;
      try {
        payloadJson = JSON.parse(rawBody);
      } catch {
        return result.badRequest("Invalid GitHub webhook payload");
      }
      const parsedPayload = v.safeParse(
        v.object({
          before: v.string(),
          after: v.string(),
          repository: v.object({
            id: v.number(),
            name: v.string(),
            full_name: v.string(),
            owner: v.object({
              login: v.string(),
            }),
          }),
        }),
        payloadJson,
      );
      if (!parsedPayload.success) {
        return result.badRequest(parsedPayload.issues);
      }
      const payload = parsedPayload.output;
      const [repository, repositoryError] =
        await repositories.githubRepositoryRepository.findByGithubId({
          id: String(payload.repository.id),
        });
      if (repositoryError !== null) {
        return result.internalServerError(repositoryError);
      }
      if (!repository) {
        return result.ok({ handled: false, commented: false });
      }
      const [installation, installationError] =
        await repositories.githubInstallationRepository.findById({
          id: repository.installationId,
        });
      if (installationError !== null || !installation) {
        return result.internalServerError(
          installationError ?? "GitHub installation was not found",
        );
      }
      const [appId, appIdError] =
        await services.githubConfigurationService.retrieve({
          key: "GITHUB_APP_ID",
        });
      if (appIdError !== null || appId === null) {
        return result.internalServerError(
          appIdError ?? "GITHUB_APP_ID is not set",
        );
      }
      const [privateKey, privateKeyError] =
        await services.githubConfigurationService.retrieve({
          key: "GITHUB_APP_PRIVATE_KEY",
        });
      if (privateKeyError !== null || privateKey === null) {
        return result.internalServerError(
          privateKeyError ?? "GITHUB_APP_PRIVATE_KEY is not set",
        );
      }
      let token: string;
      let pullRequests;
      let topologyContent: string | null;
      try {
        token = await createGithubInstallationToken({
          appId,
          privateKey,
          installationId: installation.githubInstallationId,
        });
        pullRequests = await readAllPullRequestsForCommit({
          token,
          owner: repository.owner,
          name: repository.name,
          sha: payload.after,
        });
        if (pullRequests.length === 0) {
          return result.ok({ handled: true, commented: false });
        }
        const [file, fileError] = await readRepositoryFileContent({
          token,
          owner: repository.owner,
          name: repository.name,
          path: ".compeer/topology.json",
          ref: payload.after,
        });
        if (fileError !== null) {
          if (fileError.status === 404) {
            topologyContent = null;
          } else {
            return result.badGateway(
              typeof fileError.error === "string"
                ? fileError.error
                : JSON.stringify(fileError.error),
            );
          }
        } else if (
          file.type !== "file" ||
          !file.content ||
          file.encoding !== "base64"
        ) {
          topologyContent = null;
        } else {
          topologyContent = Buffer.from(file.content, "base64").toString(
            "utf8",
          );
        }
      } catch (error) {
        return result.badGateway(
          error instanceof Error ? error.message : String(error),
        );
      }
      const pullRequest =
        pullRequests.find(function (item) {
          return item.state === "open";
        }) ?? pullRequests[0];
      if (!pullRequest) {
        return result.ok({ handled: true, commented: false });
      }
      const [commentBody, commentError] = await (async function () {
        if (topologyContent === null) {
          return utilities.topologyComment({ status: "missing" });
        }
        const topologyFileSchema = v.object({
          revision: v.pipe(v.string(), v.minLength(1)),
          workingDirectories: v.array(
            v.object({
              workingDirectory: v.pipe(v.string(), v.minLength(1)),
              topology: topologySchema,
            }),
          ),
        });
        let topologyFile: v.InferOutput<typeof topologyFileSchema> | null =
          null;
        try {
          const parsed = v.safeParse(
            topologyFileSchema,
            JSON.parse(topologyContent),
          );
          topologyFile = parsed.success ? parsed.output : null;
        } catch {
          topologyFile = null;
        }
        if (topologyFile === null) {
          return utilities.topologyComment({ status: "stale" });
        }
        const matchesLatestRevision =
          topologyFile.revision === payload.before ||
          topologyFile.revision === payload.after;
        if (!matchesLatestRevision) {
          return utilities.topologyComment({ status: "stale" });
        }
        return utilities.topologyComment({
          status: "matched",
          owner: repository.owner,
          name: repository.name,
          revision: topologyFile.revision,
        });
      })();
      if (commentError !== null || commentBody === null) {
        return result.internalServerError(
          commentError ?? "Unable to build topology comment",
        );
      }
      try {
        await createIssueComment({
          token,
          owner: repository.owner,
          name: repository.name,
          issueNumber: pullRequest.number,
          body: commentBody,
        });
      } catch (error) {
        return result.badGateway(
          error instanceof Error ? error.message : String(error),
        );
      }
      return result.ok({ handled: true, commented: true });
    }),
  };
});
