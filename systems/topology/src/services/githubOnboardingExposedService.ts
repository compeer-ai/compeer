import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import {
  createGitCommit,
  createGitRef,
  createGitTree,
  createGithubInstallationToken,
  createPullRequest,
  createRepositoryWebhook,
  readGitCommit,
  readGitRef,
  readGithubInstallation,
  type GithubInstallation,
  type GithubRepository,
  readAllInstallationRepositories,
  readAllPullRequestsForHead,
  updateGitRef,
  updateRepositoryWebhook,
} from "@/clients/githubAppClient";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { workingDirectoriesSchema } from "@/schemas/workingDirectoriesSchema";
import { normalizeWorkingDirectories } from "@/utilities/normalizeWorkingDirectories";
import { onboardingWorkflow } from "@/utilities/onboardingWorkflow";

export const githubOnboardingExposedService = createExposedService({
  repositories: {
    githubInstallationRepository,
    githubRepositoryRepository,
  },
  services: { githubConfigurationService },
  utilities: { normalizeWorkingDirectories, onboardingWorkflow },
})(function ({ layer, result }) {
  async function raiseOnboardingPullRequest({
    token,
    owner,
    name,
    defaultBranch,
    workflow,
  }: {
    token: string;
    owner: string;
    name: string;
    defaultBranch: string;
    workflow: string;
  }): Promise<string> {
    const branch = "compeer/onboarding";
    const [defaultRef, defaultRefError] = await readGitRef({
      token,
      owner,
      name,
      ref: `heads/${defaultBranch}`,
    });
    if (defaultRefError !== null) {
      if (defaultRefError.status === 404) {
        throw new Error(`Default branch "${defaultBranch}" was not found`);
      }
      throw new Error(
        `GitHub API read git ref failed (${defaultRefError.status}): ${typeof defaultRefError.error === "string" ? defaultRefError.error : JSON.stringify(defaultRefError.error)}`,
      );
    }
    const [existingBranch, existingBranchError] = await readGitRef({
      token,
      owner,
      name,
      ref: `heads/${branch}`,
    });
    if (existingBranchError !== null && existingBranchError.status !== 404) {
      throw new Error(
        `GitHub API read git ref failed (${existingBranchError.status}): ${typeof existingBranchError.error === "string" ? existingBranchError.error : JSON.stringify(existingBranchError.error)}`,
      );
    }
    const existingBranchRef =
      existingBranchError === null ? existingBranch : null;
    const parentSha = existingBranchRef?.object.sha ?? defaultRef.object.sha;
    const parentCommit = await readGitCommit({
      token,
      owner,
      name,
      sha: parentSha,
    });
    const tree = await createGitTree({
      token,
      owner,
      name,
      baseTree: parentCommit.tree.sha,
      files: [
        { path: ".compeer/.gitkeep", content: "" },
        {
          path: ".github/workflows/compeer-topology.yml",
          content: workflow,
        },
      ],
    });
    const commit = await createGitCommit({
      token,
      owner,
      name,
      message: "chore: add Compeer topology workflow",
      tree: tree.sha,
      parents: [parentSha],
    });
    if (existingBranchRef !== null) {
      await updateGitRef({
        token,
        owner,
        name,
        branch,
        sha: commit.sha,
      });
    } else {
      await createGitRef({
        token,
        owner,
        name,
        branch,
        sha: commit.sha,
      });
    }
    const existingPullRequests = await readAllPullRequestsForHead({
      token,
      owner,
      name,
      branch,
    });
    const [existingPullRequest] = existingPullRequests;
    if (existingPullRequest) {
      return existingPullRequest.html_url;
    }
    const pullRequest = await createPullRequest({
      token,
      owner,
      name,
      title: "chore: add Compeer topology workflow",
      head: branch,
      base: defaultBranch,
      body: "Adds the Compeer topology GitHub Action and the `.compeer` directory.",
    });
    return pullRequest.html_url;
  }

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
        installationId: v.pipe(
          v.union([v.string(), v.number()]),
          v.transform(function (value) {
            return String(value);
          }),
          v.regex(/^[0-9]+$/, "installationId must be numeric"),
        ),
        repositories: v.optional(
          v.array(
            v.object({
              owner: v.pipe(v.string(), v.trim(), v.minLength(1)),
              name: v.pipe(v.string(), v.trim(), v.minLength(1)),
            }),
          ),
        ),
        workingDirectories: workingDirectoriesSchema,
      }),
      output: v.object({
        installationId: v.string(),
        workingDirectories: v.array(v.string()),
        repositories: v.array(
          v.object({
            id: v.string(),
            owner: v.string(),
            name: v.string(),
            webhookId: v.string(),
            pullRequestUrl: v.string(),
          }),
        ),
      }),
    })(async function (input, { repositories, services, utilities }) {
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
      const [webhookSecret, webhookSecretError] =
        await services.githubConfigurationService.retrieve({
          key: "GITHUB_WEBHOOK_SECRET",
        });
      if (webhookSecretError !== null || webhookSecret === null) {
        return result.internalServerError(
          webhookSecretError ?? "GITHUB_WEBHOOK_SECRET is not set",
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
      const [workingDirectories, workingDirectoriesError] =
        await utilities.normalizeWorkingDirectories({
          workingDirectories: input.workingDirectories,
        });
      if (workingDirectoriesError !== null || workingDirectories === null) {
        return result.internalServerError(
          workingDirectoriesError ?? "Unable to normalize working directories",
        );
      }
      const [workflow, workflowError] = await utilities.onboardingWorkflow({
        workingDirectories,
      });
      if (workflowError !== null || workflow === null) {
        return result.internalServerError(
          workflowError ?? "Unable to build onboarding workflow",
        );
      }
      let installation: GithubInstallation;
      let token: string;
      let installationRepositories: GithubRepository[];
      try {
        installation = await readGithubInstallation({
          appId,
          privateKey,
          installationId: input.installationId,
        });
        token = await createGithubInstallationToken({
          appId,
          privateKey,
          installationId: input.installationId,
        });
        installationRepositories = await readAllInstallationRepositories(token);
      } catch (error) {
        return result.badGateway(
          error instanceof Error ? error.message : String(error),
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
              `Repository "${selector.owner}/${selector.name}" is not accessible to installation ${input.installationId}`,
            );
          }
          selectedRepositories.push(repository);
        }
      } else {
        selectedRepositories.push(...installationRepositories);
      }
      if (selectedRepositories.length === 0) {
        return result.badRequest(
          "No repositories are available for onboarding",
        );
      }
      const [installationRow, installationError] =
        await repositories.githubInstallationRepository.upsert({
          githubInstallationId: String(installation.id),
          accountId: String(installation.account.id),
          accountLogin: installation.account.login,
          accountType: installation.account.type,
        });
      if (installationError !== null || installationRow === null) {
        return result.internalServerError(
          installationError ?? "Unable to store GitHub installation",
        );
      }
      const webhookUrl = `${publicUrl.replace(/\/+$/, "")}/githubWebhookExposedService/handle`;
      const results = [];
      for (const repository of selectedRepositories) {
        const owner = repository.owner.login;
        const name = repository.name;
        const [existing, existingError] =
          await repositories.githubRepositoryRepository.findByGithubId({
            id: String(repository.id),
          });
        if (existingError !== null) {
          return result.internalServerError(existingError);
        }
        let webhookId: string;
        try {
          if (existing?.webhookId) {
            const hook = await updateRepositoryWebhook({
              token,
              owner,
              name,
              webhookId: existing.webhookId,
              url: webhookUrl,
              secret: webhookSecret,
            });
            webhookId = String(hook.id);
          } else {
            const hook = await createRepositoryWebhook({
              token,
              owner,
              name,
              url: webhookUrl,
              secret: webhookSecret,
            });
            webhookId = String(hook.id);
          }
        } catch (error) {
          return result.badGateway(
            error instanceof Error ? error.message : String(error),
          );
        }
        const [repositoryRow, repositoryError] =
          await repositories.githubRepositoryRepository.upsert({
            githubRepositoryId: String(repository.id),
            installationId: installationRow.id,
            owner,
            name,
            fullName: repository.full_name,
            defaultBranch: repository.default_branch,
            workingDirectories,
            webhookId,
          });
        if (repositoryError !== null || repositoryRow === null) {
          return result.internalServerError(
            repositoryError ?? "Unable to store GitHub repository",
          );
        }
        let pullRequestUrl: string;
        try {
          pullRequestUrl = await raiseOnboardingPullRequest({
            token,
            owner,
            name,
            defaultBranch: repository.default_branch,
            workflow,
          });
        } catch (error) {
          return result.badGateway(
            error instanceof Error ? error.message : String(error),
          );
        }
        results.push({
          id: repositoryRow.id,
          owner,
          name,
          webhookId,
          pullRequestUrl,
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
