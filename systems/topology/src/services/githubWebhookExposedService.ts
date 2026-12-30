import { createExposedService, type Context } from "@compeer-ai/framework";
import { Buffer } from "node:buffer";
import * as v from "valibot";
import { githubWebhookMiddleware } from "@/middlewares/githubWebhookMiddleware";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { topologySchema } from "@/schemas/topologySchema";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { githubService } from "@/services/githubService";
import { topologyComment } from "@/utilities/topologyComment";

export const githubWebhookExposedService = createExposedService({
  middleware: [githubWebhookMiddleware],
  repositories: { githubInstallationRepository, githubRepositoryRepository },
  services: { githubConfigurationService, githubService },
  utilities: { topologyComment },
})(function ({ layer, result }) {
  function formatGithubError(error: unknown, fallback: string): string {
    if (error === null || error === undefined) {
      return fallback;
    }
    if (typeof error === "object" && "status" in error && "error" in error) {
      const external = error as { status: number | null; error: unknown };
      const detail =
        typeof external.error === "string"
          ? external.error
          : JSON.stringify(external.error);
      return `${fallback} (${external.status ?? "network"}): ${detail}`;
    }
    return `${fallback}: ${typeof error === "string" ? error : JSON.stringify(error)}`;
  }

  function isNotFoundError(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      (error as { status?: unknown }).status === 404
    );
  }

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
      const parsedPayload = v.safeParse(
        v.pipe(
          v.string(),
          v.parseJson(),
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
        ),
        rawBody,
      );
      if (!parsedPayload.success) {
        return result.badRequest(parsedPayload.issues);
      }
      const payload = parsedPayload.output;
      const [repository, repositoryError] =
        await repositories.githubRepositoryRepository.findByGithubId({
          githubRepositoryId: String(payload.repository.id),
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
      const [token, tokenError] =
        await services.githubService.createGithubInstallationToken({
          appId,
          privateKey,
          installationId: installation.githubInstallationId,
        });
      if (tokenError !== null || token === null) {
        return result.badGateway(
          formatGithubError(tokenError, "Unable to create installation token"),
        );
      }
      const [pullRequests, pullRequestsError] =
        await services.githubService.readAllPullRequestsForCommit({
          token,
          owner: repository.owner,
          name: repository.name,
          sha: payload.after,
        });
      if (pullRequestsError !== null || pullRequests === null) {
        return result.badGateway(
          formatGithubError(
            pullRequestsError,
            "Unable to read pull requests for commit",
          ),
        );
      }
      if (pullRequests.length === 0) {
        return result.ok({ handled: true, commented: false });
      }
      const [file, fileError] =
        await services.githubService.readRepositoryFileContent({
          token,
          owner: repository.owner,
          name: repository.name,
          path: ".compeer/topology.json",
          ref: payload.after,
        });
      let topologyContent: string | null;
      if (fileError !== null && fileError !== undefined) {
        if (isNotFoundError(fileError)) {
          topologyContent = null;
        } else {
          return result.badGateway(
            formatGithubError(fileError, "Unable to read topology file"),
          );
        }
      } else if (
        file === null ||
        file.type !== "file" ||
        !file.content ||
        file.encoding !== "base64"
      ) {
        topologyContent = null;
      } else {
        topologyContent = Buffer.from(file.content, "base64").toString("utf8");
      }
      const pullRequest =
        pullRequests.find(function (item) {
          return item.state === "open";
        }) ?? pullRequests[0];
      if (!pullRequest) {
        return result.ok({ handled: true, commented: false });
      }
      const topologyFileSchema = v.pipe(
        v.string(),
        v.parseJson(),
        v.object({
          revision: v.pipe(v.string(), v.minLength(1)),
          workingDirectories: v.array(
            v.object({
              workingDirectory: v.pipe(v.string(), v.minLength(1)),
              topology: topologySchema,
            }),
          ),
        }),
      );
      let commentBody: string | null = null;
      let commentError: unknown = null;
      if (topologyContent === null) {
        [commentBody, commentError] = await utilities.topologyComment({
          status: "missing",
        });
      } else {
        const parsedTopologyFile = v.safeParse(
          topologyFileSchema,
          topologyContent,
        );
        if (!parsedTopologyFile.success) {
          [commentBody, commentError] = await utilities.topologyComment({
            status: "stale",
          });
        } else {
          const matchesLatestRevision =
            parsedTopologyFile.output.revision === payload.before ||
            parsedTopologyFile.output.revision === payload.after;
          if (!matchesLatestRevision) {
            [commentBody, commentError] = await utilities.topologyComment({
              status: "stale",
            });
          } else {
            [commentBody, commentError] = await utilities.topologyComment({
              status: "matched",
              owner: repository.owner,
              name: repository.name,
              revision: parsedTopologyFile.output.revision,
            });
          }
        }
      }
      if (commentError !== null || commentBody === null) {
        return result.internalServerError(
          commentError ?? "Unable to build topology comment",
        );
      }
      const [, commentCreationError] =
        await services.githubService.createIssueComment({
          token,
          owner: repository.owner,
          name: repository.name,
          issueNumber: pullRequest.number,
          body: commentBody,
        });
      if (commentCreationError !== null) {
        return result.badGateway(
          formatGithubError(
            commentCreationError,
            "Unable to create issue comment",
          ),
        );
      }
      return result.ok({ handled: true, commented: true });
    }),
  };
});
