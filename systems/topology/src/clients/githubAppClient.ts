import { createClient } from "@compeer-ai/core/client";
import * as v from "valibot";

const githubApiBaseUrl = new URL("https://api.github.com/");

const githubRepositorySchema = v.object({
  id: v.number(),
  name: v.string(),
  full_name: v.string(),
  default_branch: v.string(),
  owner: v.object({
    login: v.string(),
  }),
});

const githubPullRequestSchema = v.object({
  number: v.number(),
  state: v.string(),
  html_url: v.string(),
});

const githubHookSchema = v.object({
  id: v.number(),
});

export type GithubInstallation = {
  id: number;
  account: {
    id: number;
    login: string;
    type: string;
  };
};

export type GithubRepository = v.InferOutput<typeof githubRepositorySchema>;

export type GithubPullRequest = v.InferOutput<typeof githubPullRequestSchema>;

export type GithubRef = {
  ref: string;
  object: {
    sha: string;
  };
};

export type GithubCommit = {
  sha: string;
  tree: {
    sha: string;
  };
};

type GithubHeaders = {
  headers: Record<string, string>;
};

export const githubClient = createClient({ baseUrl: githubApiBaseUrl })(
  function ({ request }) {
    return {
      readInstallation: request.get({
        path: "app/installations/:installationId",
        input: {
          path: v.object({
            installationId: v.pipe(v.string(), v.minLength(1)),
          }),
        },
        output: v.object({
          id: v.number(),
          account: v.object({
            id: v.number(),
            login: v.string(),
            type: v.string(),
          }),
        }),
      }),
      createAccessToken: request.post({
        path: "app/installations/:installationId/access_tokens",
        input: {
          path: v.object({
            installationId: v.pipe(v.string(), v.minLength(1)),
          }),
        },
        output: v.object({ token: v.string() }),
      }),
      readAllRepositories: request.get({
        path: "installation/repositories",
        input: {
          body: v.object({ per_page: v.number() }),
        },
        output: v.object({ repositories: v.array(githubRepositorySchema) }),
      }),
      readRepository: request.get({
        path: "repos/:owner/:name",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
          }),
        },
        output: githubRepositorySchema,
      }),
      readContent: request.get({
        path: "repos/:owner/:name/contents/:path",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
            path: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({ ref: v.string() }),
        },
        output: v.object({
          type: v.optional(v.string()),
          content: v.optional(v.string()),
          encoding: v.optional(v.string()),
        }),
      }),
      readAllPullRequestsForCommit: request.get({
        path: "repos/:owner/:name/commits/:sha/pulls",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
            sha: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({ per_page: v.number() }),
        },
        output: v.array(githubPullRequestSchema),
      }),
      createComment: request.post({
        path: "repos/:owner/:name/issues/:issueNumber/comments",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
            issueNumber: v.number(),
          }),
          body: v.object({ body: v.string() }),
        },
        output: v.object({
          id: v.number(),
          html_url: v.string(),
        }),
      }),
      readRef: request.get({
        path: "repos/:owner/:name/git/ref/:ref",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
            ref: v.pipe(v.string(), v.minLength(1)),
          }),
        },
        output: v.object({
          ref: v.string(),
          object: v.object({
            sha: v.string(),
          }),
        }),
      }),
      readCommit: request.get({
        path: "repos/:owner/:name/git/commits/:sha",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
            sha: v.pipe(v.string(), v.minLength(1)),
          }),
        },
        output: v.object({
          sha: v.string(),
          tree: v.object({
            sha: v.string(),
          }),
        }),
      }),
      createTree: request.post({
        path: "repos/:owner/:name/git/trees",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({
            base_tree: v.string(),
            tree: v.array(
              v.object({
                path: v.string(),
                mode: v.string(),
                type: v.string(),
                content: v.string(),
              }),
            ),
          }),
        },
        output: v.object({ sha: v.string() }),
      }),
      createCommit: request.post({
        path: "repos/:owner/:name/git/commits",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({
            message: v.string(),
            tree: v.string(),
            parents: v.array(v.string()),
          }),
        },
        output: v.object({ sha: v.string() }),
      }),
      createRef: request.post({
        path: "repos/:owner/:name/git/refs",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({
            ref: v.string(),
            sha: v.string(),
          }),
        },
        output: v.object({ ref: v.string() }),
      }),
      updateRef: request.patch({
        path: "repos/:owner/:name/git/refs/heads/:branch",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
            branch: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({ sha: v.string(), force: v.boolean() }),
        },
        output: v.object({ ref: v.string() }),
      }),
      readAllPullRequestsForHead: request.get({
        path: "repos/:owner/:name/pulls",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({
            state: v.string(),
            head: v.string(),
            per_page: v.number(),
          }),
        },
        output: v.array(githubPullRequestSchema),
      }),
      createPullRequest: request.post({
        path: "repos/:owner/:name/pulls",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({
            title: v.string(),
            head: v.string(),
            base: v.string(),
            body: v.string(),
          }),
        },
        output: v.object({
          number: v.number(),
          html_url: v.string(),
        }),
      }),
      createRepositoryWebhook: request.post({
        path: "repos/:owner/:name/hooks",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({
            name: v.string(),
            active: v.boolean(),
            events: v.array(v.string()),
            config: v.object({
              url: v.string(),
              content_type: v.string(),
            }),
          }),
        },
      }),
      createDeploymentStatus: request.post({
        path: "repos/:owner/:name/deployments/:deploymentId/statuses",
        input: {
          path: v.object({
            owner: v.pipe(v.string(), v.minLength(1)),
            name: v.pipe(v.string(), v.minLength(1)),
            deploymentId: v.pipe(v.string(), v.minLength(1)),
          }),
          body: v.object({
            state: v.string(),
            log_url: v.string(),
          }),
        },
      }),
    };
  },
);
