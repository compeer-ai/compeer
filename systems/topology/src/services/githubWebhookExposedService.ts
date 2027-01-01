import { createExposedService } from "@compeer-ai/core/exposed-service";
import * as v from "valibot";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { topologySchema } from "@/schemas/topologySchema";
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

function deploymentUrlFallback(input: {
  deploymentUrl?: string | null;
  environmentUrl?: string | null;
  url?: string | null;
  deployment_status?: { url?: string | null } | null;
  deployment?: { url?: string | null } | null;
}): string | null {
  return (
    input.deploymentUrl ??
    input.environmentUrl ??
    input.url ??
    input.deployment_status?.url ??
    input.deployment?.url ??
    null
  );
}

export const githubWebhookExposedService = createExposedService({
  repositories: {
    githubInstallationRepository,
    githubRepositoryRepository,
  },
  services: { githubConfigurationService, githubService },
})(function ({ layer, result }) {
  const handle = layer({
      input: githubWebhookInputSchema,
      output: v.object({
        handled: v.boolean(),
        logged: v.boolean(),
      }),
    })(async function (input, { repositories, services }) {
      const repository =
        typeof input.repository === "object" ? input.repository : null;
      const deployment = input.deployment ?? null;
      const deploymentStatus = input.deployment_status ?? null;
      if (
        deployment === null &&
        deploymentStatus === null &&
        !input.deploymentUrl &&
        !input.environmentUrl &&
        !input.url &&
        !input.environment
      ) {
        return result.badRequest(
          "Expected a GitHub environment or deployment update",
        );
      }
      const owner = repository?.owner?.login ?? input.owner ?? null;
      const name =
        repository?.name ??
        (typeof input.repository === "string" ? input.repository : null) ??
        input.name ??
        null;
      if (!owner || !name) {
        return result.badRequest(
          "Unable to determine the repository from the webhook payload",
        );
      }
      const fullName =
        repository?.full_name ?? `${owner}/${name}`;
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
      const state = deploymentStatus?.state ?? "success";
      if (state !== "success") {
        return result.ok({ handled: true, logged: false });
      }
      const deploymentId = deployment?.id ?? input.deploymentId ?? null;
      const environment =
        deploymentStatus?.environment ??
        deployment?.environment ??
        input.environment ??
        null;
      const deploymentUrl =
        deploymentStatus?.environment_url ??
        deployment?.environment_url ??
        deploymentUrlFallback(input) ??
        deploymentStatus?.target_url ??
        null;
      if (!deploymentId || !environment || !deploymentUrl) {
        return result.ok({ handled: true, logged: false });
      }
      let topologyUrl: string;
      try {
        const url = new URL(deploymentUrl);
        url.pathname = `${url.pathname.replace(/\/+$/, "")}/_topology`;
        url.search = "";
        url.hash = "";
        topologyUrl = url.toString();
      } catch {
        return result.ok({ handled: true, logged: false });
      }
      let topologyResponse: Response;
      try {
        topologyResponse = await fetch(topologyUrl, {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        });
      } catch {
        return result.ok({ handled: true, logged: false });
      }
      if (topologyResponse.status !== 200) {
        return result.ok({ handled: true, logged: false });
      }
      let topologyPayload: unknown;
      try {
        topologyPayload = await topologyResponse.json();
      } catch {
        return result.ok({ handled: true, logged: false });
      }
      const parsedTopology = v.safeParse(topologySchema, topologyPayload);
      if (!parsedTopology.success) {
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
    });
  return {
    handle,
    handleDeploymentStatus: handle,
    handleEnvironmentUpdate: handle,
    handleEnvironmentUpdates: handle,
  };
});
