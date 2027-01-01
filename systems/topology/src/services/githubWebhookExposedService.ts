import { createExposedService } from "@compeer-ai/core/exposed-service";
import * as v from "valibot";
import { createTopologyClient } from "@/clients/topologyClient";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { githubService } from "@/services/githubService";

const deploymentStatusSchema = v.looseObject({
  state: v.optional(v.nullable(v.string())),
  environment: v.optional(v.nullable(v.string())),
  environment_url: v.optional(v.nullable(v.string())),
  target_url: v.optional(v.nullable(v.string())),
  url: v.optional(v.nullable(v.string())),
});

const deploymentSchema = v.looseObject({
  id: v.optional(v.nullable(v.union([v.string(), v.number()]))),
  environment: v.optional(v.nullable(v.string())),
  environment_url: v.optional(v.nullable(v.string())),
  url: v.optional(v.nullable(v.string())),
});

const repositorySchema = v.looseObject({
  name: v.optional(v.nullable(v.string())),
  full_name: v.optional(v.nullable(v.string())),
  owner: v.optional(
    v.nullable(
      v.looseObject({
        login: v.optional(v.nullable(v.string())),
      }),
    ),
  ),
});

const githubWebhookInputSchema = v.looseObject({
  repository: v.optional(
    v.nullable(v.union([repositorySchema, v.string()])),
  ),
  deployment: v.optional(v.nullable(deploymentSchema)),
  deployment_status: v.optional(v.nullable(deploymentStatusSchema)),
  owner: v.optional(v.nullable(v.string())),
  name: v.optional(v.nullable(v.string())),
  deploymentId: v.optional(v.nullable(v.union([v.string(), v.number()]))),
  environment: v.optional(v.nullable(v.string())),
  deploymentUrl: v.optional(v.nullable(v.string())),
  environmentUrl: v.optional(v.nullable(v.string())),
  url: v.optional(v.nullable(v.string())),
});

const deploymentUrlSchema = v.pipe(
  v.string(),
  v.url(),
  v.transform(function (value) {
    return new URL(value);
  }),
);

export const githubWebhookExposedService = createExposedService({
  repositories: {
    githubInstallationRepository,
    githubRepositoryRepository,
  },
  services: { githubConfigurationService, githubService },
})(function ({ layer, result }) {
  return {
    handleDeploymentStatus: layer({
      input: githubWebhookInputSchema,
      output: v.object({
        handled: v.boolean(),
        logged: v.boolean(),
      }),
    })(async function (input, { repositories, services }) {
      let repository = null;
      if (typeof input.repository === "object") {
        repository = input.repository;
      }
      let repositoryName = null;
      if (typeof input.repository === "string") {
        repositoryName = input.repository;
      }
      const deployment = input.deployment ?? null;
      const deploymentStatus = input.deployment_status ?? null;
      const owner = repository?.owner?.login ?? input.owner ?? null;
      const name = repositoryName ?? input.name ?? null;
      const fullName =
        repository?.full_name ??
        (owner !== null && name !== null ? `${owner}/${name}` : null);
      if (fullName === null) {
        return result.badRequest(
          "Unable to determine the repository from the webhook payload",
        );
      }
      const state = deploymentStatus?.state ?? "success";
      const deploymentId = deployment?.id ?? input.deploymentId ?? null;
      const environment =
        deploymentStatus?.environment ??
        deployment?.environment ??
        input.environment ??
        null;
      const deploymentUrl =
        deploymentStatus?.environment_url ??
        deployment?.environment_url ??
        input.deploymentUrl ??
        input.environmentUrl ??
        input.url ??
        deploymentStatus?.url ??
        deployment?.url ??
        deploymentStatus?.target_url ??
        null;
      const [repositoryRow, repositoryError] =
        await repositories.githubRepositoryRepository.findByFullName({
          fullName,
        });
      if (repositoryError !== null) {
        return result.internalServerError(repositoryError);
      }
      if (!repositoryRow) {
        return result.ok({ handled: false, logged: false });
      }
      if (state !== "success") {
        return result.ok({ handled: true, logged: false });
      }
      if (!deploymentId || !environment || !deploymentUrl) {
        return result.ok({ handled: true, logged: false });
      }
      const parsedDeploymentUrl = v.safeParse(
        deploymentUrlSchema,
        deploymentUrl,
      );
      if (!parsedDeploymentUrl.success) {
        return result.ok({ handled: true, logged: false });
      }
      const topologyClient = createTopologyClient(parsedDeploymentUrl.output);
      const [, topologyError] = await topologyClient.readTopology();
      if (topologyError !== null) {
        return result.ok({ handled: true, logged: false });
      }
      const [installation, installationError] =
        await repositories.githubInstallationRepository.findById({
          id: repositoryRow.installationId,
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
      const logUrl = `https://cloud.compeer.dev/topology/${encodeURIComponent(repositoryRow.owner)}/${encodeURIComponent(repositoryRow.name)}/${encodeURIComponent(environment)}`;
      const [, statusError] =
        await services.githubService.createDeploymentStatus({
          token,
          owner: repositoryRow.owner,
          name: repositoryRow.name,
          deploymentId: String(deploymentId),
          state,
          logUrl,
        });
      if (statusError !== null) {
        return result.badGateway(
          statusError ?? "Unable to create deployment status",
        );
      }
      return result.ok({ handled: true, logged: true });
    }),
  };
});
