import type { Context } from "@compeer-ai/core/context";
import { createExposedService } from "@compeer-ai/core/exposed-service";
import * as v from "valibot";
import { githubOidcMiddleware } from "@/middlewares/githubOidcMiddleware";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { topologyRepository } from "@/repositories/topologyRepository";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { pullRequestTopologySchema } from "@/schemas/pullRequestTopologySchema";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { githubService } from "@/services/githubService";
import { topologyComment } from "@/utilities/topologyComment";

export const githubWebhookExposedService = createExposedService({
  middleware: [githubOidcMiddleware],
  repositories: {
    githubInstallationRepository,
    githubRepositoryRepository,
    topologyRepository,
  },
  services: { githubConfigurationService, githubService },
  utilities: { topologyComment },
})(function ({ layer, result }) {
  return {
    handle: layer({
      input: v.object({
        repository: v.object({
          owner: v.pipe(v.string(), v.minLength(1)),
          name: v.pipe(v.string(), v.minLength(1)),
        }),
        pullRequestNumber: v.number(),
        headSha: v.pipe(v.string(), v.minLength(1)),
        topology: v.optional(v.nullable(pullRequestTopologySchema)),
      }),
      output: v.object({
        handled: v.boolean(),
        commented: v.boolean(),
      }),
    })(async function (input, { repositories, services, context, utilities }) {
      const requestContext = context as unknown as Context<
        typeof serverContextSchema
      >;
      const repositoryFullName = `${input.repository.owner}/${input.repository.name}`;
      if (
        requestContext.get("githubOidcRepository")?.toLowerCase() !==
        repositoryFullName.toLowerCase()
      ) {
        return result.forbidden(
          "GitHub OIDC token repository does not match the payload",
        );
      }
      const [repository, repositoryError] =
        await repositories.githubRepositoryRepository.findByFullName({
          fullName: repositoryFullName,
        });
      if (repositoryError !== null) {
        return result.internalServerError(repositoryError);
      }
      if (!repository) {
        return result.ok({ handled: false, commented: false });
      }
      if (input.topology !== null && input.topology !== undefined) {
        const [, storeTopologyError] =
          await repositories.topologyRepository.upsert({
            owner: repository.owner,
            name: repository.name,
            revision: input.topology.revision,
            topology: input.topology,
          });
        if (storeTopologyError !== null) {
          return result.internalServerError(storeTopologyError);
        }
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
          tokenError ?? "Unable to create installation token",
        );
      }
      let commentBody: string | null = null;
      let commentError: unknown = null;
      if (input.topology === null || input.topology === undefined) {
        [commentBody, commentError] = await utilities.topologyComment({
          status: "missing",
        });
      } else if (input.topology.revision === input.headSha) {
        [commentBody, commentError] = await utilities.topologyComment({
          status: "matched",
          owner: repository.owner,
          name: repository.name,
          revision: input.topology.revision,
        });
      } else {
        [commentBody, commentError] = await utilities.topologyComment({
          status: "stale",
        });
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
          issueNumber: input.pullRequestNumber,
          body: commentBody,
        });
      if (commentCreationError !== null) {
        return result.badGateway(
          commentCreationError ?? "Unable to create issue comment",
        );
      }
      return result.ok({ handled: true, commented: true });
    }),
  };
});
