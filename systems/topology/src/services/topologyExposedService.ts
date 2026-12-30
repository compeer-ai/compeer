import { createExposedService } from "@compeer-ai/framework";
import { Buffer } from "node:buffer";
import * as v from "valibot";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { topologySchema } from "@/schemas/topologySchema";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { githubService } from "@/services/githubService";
import { workerCacheService } from "@/services/workerCacheService";

const topologyFilePath = ".compeer/topology.json";

export const topologyExposedService = createExposedService({
  cache: workerCacheService,
  repositories: { githubInstallationRepository, githubRepositoryRepository },
  services: { githubConfigurationService, githubService },
})(function ({ layer, result }) {
  function isNotFoundError(error: unknown): boolean {
    const parsed = v.safeParse(
      v.object({
        status: v.nullable(v.number()),
        error: v.unknown(),
      }),
      error,
    );
    return parsed.success && parsed.output.status === 404;
  }

  return {
    githubPullRequestTopology: layer({
      input: v.object({
        owner: v.pipe(v.string(), v.minLength(1)),
        name: v.pipe(v.string(), v.minLength(1)),
        revision: v.pipe(v.string(), v.minLength(1)),
      }),
      output: topologySchema,
    })(async function ({ owner, name, revision }, { repositories, services }) {
      const [repository, repositoryError] =
        await repositories.githubRepositoryRepository.findByFullName({
          fullName: `${owner}/${name}`,
        });
      if (repositoryError !== null) {
        return result.internalServerError(repositoryError);
      }
      if (!repository) {
        return result.notFound(
          `Repository "${owner}/${name}" has not been onboarded`,
        );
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
      const [file, fileError] =
        await services.githubService.readRepositoryFileContent({
          token,
          owner: repository.owner,
          name: repository.name,
          path: topologyFilePath,
          ref: revision,
        });
      if (fileError !== null || file === null) {
        if (isNotFoundError(fileError)) {
          return result.notFound(
            `The "${topologyFilePath}" file was not found at revision "${revision}"`,
          );
        }
        return result.badGateway(
          fileError ?? "Unable to read topology file content",
        );
      }
      if (typeof file.content !== "string") {
        return result.badGateway(
          `The "${topologyFilePath}" file has no content`,
        );
      }
      let content: string;
      if (file.encoding === "base64") {
        content = Buffer.from(file.content, "base64").toString("utf8");
      } else {
        content = file.content;
      }
      let value: unknown;
      try {
        value = JSON.parse(content);
      } catch {
        return result.badGateway(
          `The "${topologyFilePath}" file is not valid JSON`,
        );
      }
      const parsed = v.safeParse(topologySchema, value);
      if (!parsed.success) {
        return result.badGateway(parsed.issues);
      }
      return result.ok(parsed.output);
    }),
  };
});
