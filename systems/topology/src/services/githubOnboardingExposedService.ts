import { createExposedService, type Result } from "@compeer-ai/framework";
import * as v from "valibot";
import type { GithubRepository } from "@/clients/githubAppClient";
import { githubInstallationRepository } from "@/repositories/githubInstallationRepository";
import { githubRepositoryRepository } from "@/repositories/githubRepositoryRepository";
import { githubConfigurationService } from "@/services/githubConfigurationService";
import { githubService } from "@/services/githubService";
import { workingDirectoriesSchema } from "@/schemas/workingDirectoriesSchema";
import { normalizeWorkingDirectories } from "@/utilities/normalizeWorkingDirectories";
import { onboardingWorkflow } from "@/utilities/onboardingWorkflow";

export const githubOnboardingExposedService = createExposedService({
  repositories: {
    githubInstallationRepository,
    githubRepositoryRepository,
  },
  services: { githubConfigurationService, githubService },
  utilities: { normalizeWorkingDirectories, onboardingWorkflow },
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
      }): Promise<Result<string, string>> {
        const branch = "compeer/onboarding";
        const [defaultRef, defaultRefError] =
          await services.githubService.readGitRef({
            token,
            owner,
            name,
            ref: `heads/${defaultBranch}`,
          });
        if (defaultRefError !== null || defaultRef === null) {
          if (isNotFoundError(defaultRefError)) {
            return result.error(
              `Default branch "${defaultBranch}" was not found`,
            );
          }
          return result.error(
            formatGithubError(defaultRefError, "Unable to read default branch"),
          );
        }
        const [existingBranch, existingBranchError] =
          await services.githubService.readGitRef({
            token,
            owner,
            name,
            ref: `heads/${branch}`,
          });
        if (
          existingBranchError !== null &&
          !isNotFoundError(existingBranchError)
        ) {
          return result.error(
            formatGithubError(
              existingBranchError,
              "Unable to read existing onboarding branch",
            ),
          );
        }
        const existingBranchRef =
          existingBranchError === null ? existingBranch : null;
        const parentSha =
          existingBranchRef?.object.sha ?? defaultRef.object.sha;
        const [parentCommit, parentCommitError] =
          await services.githubService.readGitCommit({
            token,
            owner,
            name,
            sha: parentSha,
          });
        if (parentCommitError !== null || parentCommit === null) {
          return result.error(
            formatGithubError(
              parentCommitError,
              "Unable to read parent commit",
            ),
          );
        }
        const [tree, treeError] = await services.githubService.createGitTree({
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
        if (treeError !== null || tree === null) {
          return result.error(
            formatGithubError(treeError, "Unable to create git tree"),
          );
        }
        const [commit, commitError] =
          await services.githubService.createGitCommit({
            token,
            owner,
            name,
            message: "chore: add Compeer topology workflow",
            tree: tree.sha,
            parents: [parentSha],
          });
        if (commitError !== null || commit === null) {
          return result.error(
            formatGithubError(commitError, "Unable to create git commit"),
          );
        }
        if (existingBranchRef !== null) {
          const [, updateError] = await services.githubService.updateGitRef({
            token,
            owner,
            name,
            branch,
            sha: commit.sha,
          });
          if (updateError !== null) {
            return result.error(
              formatGithubError(
                updateError,
                "Unable to update onboarding branch",
              ),
            );
          }
        } else {
          const [, createRefError] = await services.githubService.createGitRef({
            token,
            owner,
            name,
            branch,
            sha: commit.sha,
          });
          if (createRefError !== null) {
            return result.error(
              formatGithubError(
                createRefError,
                "Unable to create onboarding branch",
              ),
            );
          }
        }
        const [existingPullRequests, pullRequestsError] =
          await services.githubService.readAllPullRequestsForHead({
            token,
            owner,
            name,
            branch,
          });
        if (pullRequestsError !== null || existingPullRequests === null) {
          return result.error(
            formatGithubError(
              pullRequestsError,
              "Unable to read onboarding pull requests",
            ),
          );
        }
        const [existingPullRequest] = existingPullRequests;
        if (existingPullRequest) {
          return result.ok(existingPullRequest.html_url);
        }
        const [pullRequest, pullRequestError] =
          await services.githubService.createPullRequest({
            token,
            owner,
            name,
            title: "chore: add Compeer topology workflow",
            head: branch,
            base: defaultBranch,
            body: "Adds the Compeer topology GitHub Action and the `.compeer` directory.",
          });
        if (pullRequestError !== null || pullRequest === null) {
          return result.error(
            formatGithubError(
              pullRequestError,
              "Unable to create pull request",
            ),
          );
        }
        return result.ok(pullRequest.html_url);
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
      const [installation, installationError] =
        await services.githubService.readGithubInstallation({
          appId,
          privateKey,
          installationId: input.installationId,
        });
      if (installationError !== null || installation === null) {
        return result.badGateway(
          formatGithubError(
            installationError,
            "Unable to read GitHub installation",
          ),
        );
      }
      const [token, tokenError] =
        await services.githubService.createGithubInstallationToken({
          appId,
          privateKey,
          installationId: input.installationId,
        });
      if (tokenError !== null || token === null) {
        return result.badGateway(
          formatGithubError(tokenError, "Unable to create installation token"),
        );
      }
      const [installationRepositories, repositoriesError] =
        await services.githubService.readAllInstallationRepositories({ token });
      if (repositoriesError !== null || installationRepositories === null) {
        return result.badGateway(
          formatGithubError(
            repositoriesError,
            "Unable to read installation repositories",
          ),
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
      const webhookUrl = `${publicUrl.replace(/\/+$/, "")}/githubWebhookExposedService/handle`;
      const results = [];
      for (const repository of selectedRepositories) {
        const owner = repository.owner.login;
        const name = repository.name;
        const [existing, existingError] =
          await repositories.githubRepositoryRepository.findByGithubId({
            githubRepositoryId: String(repository.id),
          });
        if (existingError !== null) {
          return result.internalServerError(existingError);
        }
        let webhookId: string;
        if (existing?.webhookId) {
          const [hook, hookError] =
            await services.githubService.updateRepositoryWebhook({
              token,
              owner,
              name,
              webhookId: existing.webhookId,
              url: webhookUrl,
              secret: webhookSecret,
            });
          if (hookError !== null || hook === null) {
            return result.badGateway(
              formatGithubError(
                hookError,
                "Unable to update repository webhook",
              ),
            );
          }
          webhookId = String(hook.id);
        } else {
          const [hook, hookError] =
            await services.githubService.createRepositoryWebhook({
              token,
              owner,
              name,
              url: webhookUrl,
              secret: webhookSecret,
            });
          if (hookError !== null || hook === null) {
            return result.badGateway(
              formatGithubError(
                hookError,
                "Unable to create repository webhook",
              ),
            );
          }
          webhookId = String(hook.id);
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
        const [pullRequestUrl, pullRequestError] =
          await raiseOnboardingPullRequest({
            token,
            owner,
            name,
            defaultBranch: repository.default_branch,
            workflow,
          });
        if (pullRequestError !== null || pullRequestUrl === null) {
          return result.badGateway(
            pullRequestError ?? "Unable to raise onboarding pull request",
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
