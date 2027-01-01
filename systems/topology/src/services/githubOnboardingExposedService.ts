import { createExposedService } from "@compeer-ai/core/exposed-service";
import * as v from "valibot";
import type { GithubRepository } from "@/clients/githubAppClient";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { githubService } from "@/services/githubService";
import { workingDirectoriesSchema } from "@/schemas/workingDirectoriesSchema";
import { normalizeWorkingDirectories } from "@/utilities/normalizeWorkingDirectories";

export const githubOnboardingExposedService = createExposedService({
  repositories: {
    githubInstallationRepository,
    githubRepositoryRepository,
  },
  services: { githubConfigurationService, githubService },
  utilities: { normalizeWorkingDirectories },
})(function ({ layer, result }) {
  return {
    readInstallUrl: layer({
      input: v.object({}),
      output: v.object({ url: v.string() }),
    })(async function (_input, { services }) {
      const [slug, slugError] =
        await services.githubConfigurationService.retrieve({
          key: "GITHUB_APP_SLUG",
        });
      if (slugError !== null || slug === null) {
        return result.internalServerError(
          slugError ?? "GITHUB_APP_SLUG is not set",
        );
      }
      return result.ok({
        url: `https://github.com/apps/${encodeURIComponent(slug)}/installations/new`,
      });
    }),
    onboard: layer({
      input: v.object({
        installationId: v.union([v.string(), v.number()]),
        repositories: v.optional(
          v.array(
            v.object({
              owner: v.pipe(v.string(), v.trim(), v.minLength(1)),
              name: v.pipe(v.string(), v.trim(), v.minLength(1)),
            }),
          ),
        ),
        workingDirectories: v.optional(workingDirectoriesSchema),
      }),
      output: v.object({
        installationId: v.string(),
        workingDirectories: v.array(v.string()),
        repositories: v.array(
          v.object({
            id: v.string(),
            owner: v.string(),
            name: v.string(),
            webhookUrl: v.string(),
          }),
        ),
      }),
    })(async function (input, { repositories, services, utilities }) {
      const installationId = String(input.installationId);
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
      const [publicUrl, publicUrlError] =
        await services.githubConfigurationService.retrieve({
          key: "TOPOLOGY_PUBLIC_URL",
        });
      if (publicUrlError !== null || publicUrl === null) {
        return result.internalServerError(
          publicUrlError ?? "TOPOLOGY_PUBLIC_URL is not set",
        );
      }
      let workingDirectories: string[] = [];
      if (
        input.workingDirectories !== undefined &&
        input.workingDirectories.length > 0
      ) {
        const [normalizedWorkingDirectories, normalizedError] =
          await utilities.normalizeWorkingDirectories({
            workingDirectories: input.workingDirectories,
          });
        if (
          normalizedError !== null ||
          normalizedWorkingDirectories === null
        ) {
          return result.internalServerError(
            normalizedError ?? "Unable to normalize working directories",
          );
        }
        workingDirectories = normalizedWorkingDirectories;
      }
      const [installation, installationError] =
        await services.githubService.readGithubInstallation({
          appId,
          privateKey,
          installationId: installationId,
        });
      if (installationError !== null || installation === null) {
        return result.badGateway(
          installationError ?? "Unable to read GitHub installation",
        );
      }
      const [token, tokenError] =
        await services.githubService.createGithubInstallationToken({
          appId,
          privateKey,
          installationId: installationId,
        });
      if (tokenError !== null || token === null) {
        return result.badGateway(
          tokenError ?? "Unable to create installation token",
        );
      }
      const [installationRepositories, repositoriesError] =
        await services.githubService.readAllInstallationRepositories({ token });
      if (repositoriesError !== null || installationRepositories === null) {
        return result.badGateway(
          repositoriesError ?? "Unable to read installation repositories",
        );
      }
      const selectedRepositories: GithubRepository[] = [];
      if (input.repositories && input.repositories.length > 0) {
        for (const selector of input.repositories) {
          const fullName = `${selector.owner}/${selector.name}`.toLowerCase();
          const repository = installationRepositories.find(function (item) {
            return item.full_name.toLowerCase() === fullName;
          });
          if (!repository) {
            return result.badRequest(
              `Repository "${selector.owner}/${selector.name}" is not accessible to installation ${installationId}`,
            );
          }
          selectedRepositories.push(repository);
        }
      } else {
        selectedRepositories.push(...installationRepositories);
      }
      if (!selectedRepositories.length) {
        return result.badRequest(
          "No repositories are available for onboarding",
        );
      }
      const [installationRow, storeInstallationError] =
        await repositories.githubInstallationRepository.upsert({
          githubInstallationId: String(installation.id),
          accountId: String(installation.account.id),
          accountLogin: installation.account.login,
          accountType: installation.account.type,
        });
      if (storeInstallationError !== null || installationRow === null) {
        return result.internalServerError(
          storeInstallationError ?? "Unable to store GitHub installation",
        );
      }
      const webhookUrl = `${publicUrl.replace(/\/+$/, "")}/githubWebhookExposedService/handleDeploymentStatus`;
      const results = [];
      for (const repository of selectedRepositories) {
        const owner = repository.owner.login;
        const name = repository.name;
        const [repositoryRow, repositoryError] =
          await repositories.githubRepositoryRepository.upsert({
            githubRepositoryId: String(repository.id),
            installationId: installationRow.id,
            owner,
            name,
            fullName: repository.full_name,
            defaultBranch: repository.default_branch,
            workingDirectories,
          });
        if (repositoryError !== null || repositoryRow === null) {
          return result.internalServerError(
            repositoryError ?? "Unable to store GitHub repository",
          );
        }
        const [, webhookError] =
          await services.githubService.createRepositoryWebhook({
            token,
            owner,
            name,
            url: webhookUrl,
            events: ["deployment_status"],
            active: true,
          });
        if (webhookError !== null) {
          return result.badGateway(
            webhookError ?? "Unable to register repository webhook",
          );
        }
        results.push({
          id: repositoryRow.id,
          owner,
          name,
          webhookUrl,
        });
      }
      return result.ok({
        installationId: String(installation.id),
        workingDirectories,
        repositories: results,
      });
    }),
  };
});
