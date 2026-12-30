import { createClient, type ExternalResult } from "@compeer-ai/framework";
import { Buffer } from "node:buffer";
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

type GithubRequestContext = {
  headers: Record<string, string>;
};

const githubClient = createClient({ baseUrl: githubApiBaseUrl })(function ({
  request,
}) {
  const requests = {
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
    listRepositories: request.get({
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
    createWebhook: request.post({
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
            secret: v.string(),
            insecure_ssl: v.string(),
          }),
        }),
      },
      output: githubHookSchema,
    }),
    updateWebhook: request.patch({
      path: "repos/:owner/:name/hooks/:webhookId",
      input: {
        path: v.object({
          owner: v.pipe(v.string(), v.minLength(1)),
          name: v.pipe(v.string(), v.minLength(1)),
          webhookId: v.pipe(v.string(), v.minLength(1)),
        }),
        body: v.object({
          active: v.boolean(),
          events: v.array(v.string()),
          config: v.object({
            url: v.string(),
            content_type: v.string(),
            secret: v.string(),
            insecure_ssl: v.string(),
          }),
        }),
      },
      output: githubHookSchema,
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
    listPullRequestsForCommit: request.get({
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
    listPullRequestsForHead: request.get({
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
  };

  function createGithubRequestContext(token: string): GithubRequestContext {
    return {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "compeer-topology",
      },
    };
  }

  function throwGithubError(
    operation: string,
    error: { status: number | null; error: unknown },
  ): never {
    const detail =
      typeof error.error === "string"
        ? error.error
        : JSON.stringify(error.error);
    const status = error.status !== null ? ` (${error.status})` : "";
    throw new Error(`GitHub API ${operation} failed${status}: ${detail}`);
  }

  function assertGithubResult<T>(
    result: ExternalResult<T, unknown>,
    operation: string,
  ): T {
    const [value, error] = result;
    if (error !== null) {
      throwGithubError(operation, error);
    }
    return value;
  }

  async function importPrivateKey(privateKey: string): Promise<CryptoKey> {
    const normalized = privateKey.replaceAll("\\n", "\n");
    const base64 = normalized
      .replace(/-----BEGIN [^-]+-----/g, "")
      .replace(/-----END [^-]+-----/g, "")
      .replace(/\s+/g, "");
    const der = new Uint8Array(Buffer.from(base64, "base64"));
    return crypto.subtle.importKey(
      "pkcs8",
      der,
      {
        name: "RSASSA-PKCS1-v1_5",
        hash: "SHA-256",
      },
      false,
      ["sign"],
    );
  }

  function base64UrlEncode(value: string): string {
    return base64UrlEncodeBytes(new TextEncoder().encode(value));
  }

  function base64UrlEncodeBytes(value: Uint8Array): string {
    return Buffer.from(value).toString("base64url");
  }

  async function createGithubAppJwt({
    appId,
    privateKey,
    now = Math.floor(Date.now() / 1000),
  }: {
    appId: string;
    privateKey: string;
    now?: number;
  }): Promise<string> {
    const header = base64UrlEncode(
      JSON.stringify({ alg: "RS256", typ: "JWT" }),
    );
    const payload = base64UrlEncode(
      JSON.stringify({
        iat: now - 60,
        exp: now + 540,
        iss: appId,
      }),
    );
    const unsignedToken = `${header}.${payload}`;
    const key = await importPrivateKey(privateKey);
    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      key,
      new TextEncoder().encode(unsignedToken),
    );
    return `${unsignedToken}.${base64UrlEncodeBytes(new Uint8Array(signature))}`;
  }

  async function readGithubInstallation({
    appId,
    privateKey,
    installationId,
  }: {
    appId: string;
    privateKey: string;
    installationId: string;
  }): Promise<GithubInstallation> {
    const jwt = await createGithubAppJwt({ appId, privateKey });
    const context = createGithubRequestContext(jwt);
    return assertGithubResult(
      await requests.readInstallation({ path: { installationId } }, context),
      "get installation",
    );
  }

  async function createGithubInstallationToken({
    appId,
    privateKey,
    installationId,
  }: {
    appId: string;
    privateKey: string;
    installationId: string;
  }): Promise<string> {
    const jwt = await createGithubAppJwt({ appId, privateKey });
    const context = createGithubRequestContext(jwt);
    const response = assertGithubResult(
      await requests.createAccessToken({ path: { installationId } }, context),
      "create installation token",
    );
    return response.token;
  }

  async function listInstallationRepositories(
    token: string,
  ): Promise<GithubRepository[]> {
    const context = createGithubRequestContext(token);
    const response = assertGithubResult(
      await requests.listRepositories({ body: { per_page: 100 } }, context),
      "list installation repositories",
    );
    return response.repositories;
  }

  async function readRepository({
    token,
    owner,
    name,
  }: {
    token: string;
    owner: string;
    name: string;
  }): Promise<GithubRepository> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.readRepository({ path: { owner, name } }, context),
      "get repository",
    );
  }

  async function createRepositoryWebhook({
    token,
    owner,
    name,
    url,
    secret,
  }: {
    token: string;
    owner: string;
    name: string;
    url: string;
    secret: string;
  }): Promise<{ id: number }> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.createWebhook(
        {
          path: { owner, name },
          body: {
            name: "web",
            active: true,
            events: ["push"],
            config: {
              url,
              content_type: "json",
              secret,
              insecure_ssl: "0",
            },
          },
        },
        context,
      ),
      "create repository webhook",
    );
  }

  async function updateRepositoryWebhook({
    token,
    owner,
    name,
    webhookId,
    url,
    secret,
  }: {
    token: string;
    owner: string;
    name: string;
    webhookId: string;
    url: string;
    secret: string;
  }): Promise<{ id: number }> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.updateWebhook(
        {
          path: { owner, name, webhookId },
          body: {
            active: true,
            events: ["push"],
            config: {
              url,
              content_type: "json",
              secret,
              insecure_ssl: "0",
            },
          },
        },
        context,
      ),
      "update repository webhook",
    );
  }

  async function readRepositoryFileContent({
    token,
    owner,
    name,
    path,
    ref,
  }: {
    token: string;
    owner: string;
    name: string;
    path: string;
    ref: string;
  }): Promise<
    ExternalResult<
      {
        type?: string;
        content?: string;
        encoding?: string;
      },
      unknown
    >
  > {
    const context = createGithubRequestContext(token);
    return await requests.readContent(
      {
        path: { owner, name, path },
        body: { ref },
      },
      context,
    );
  }

  async function listPullRequestsForCommit({
    token,
    owner,
    name,
    sha,
  }: {
    token: string;
    owner: string;
    name: string;
    sha: string;
  }): Promise<GithubPullRequest[]> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.listPullRequestsForCommit(
        {
          path: { owner, name, sha },
          body: { per_page: 100 },
        },
        context,
      ),
      "list pull requests for commit",
    );
  }

  async function createIssueComment({
    token,
    owner,
    name,
    issueNumber,
    body,
  }: {
    token: string;
    owner: string;
    name: string;
    issueNumber: number;
    body: string;
  }): Promise<{ id: number; html_url: string }> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.createComment(
        {
          path: { owner, name, issueNumber },
          body: { body },
        },
        context,
      ),
      "create issue comment",
    );
  }

  async function readGitRef({
    token,
    owner,
    name,
    ref,
  }: {
    token: string;
    owner: string;
    name: string;
    ref: string;
  }): Promise<ExternalResult<GithubRef, unknown>> {
    const context = createGithubRequestContext(token);
    return await requests.readRef({ path: { owner, name, ref } }, context);
  }

  async function readGitCommit({
    token,
    owner,
    name,
    sha,
  }: {
    token: string;
    owner: string;
    name: string;
    sha: string;
  }): Promise<GithubCommit> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.readCommit({ path: { owner, name, sha } }, context),
      "get git commit",
    );
  }

  async function createGitTree({
    token,
    owner,
    name,
    baseTree,
    files,
  }: {
    token: string;
    owner: string;
    name: string;
    baseTree: string;
    files: { path: string; content: string }[];
  }): Promise<{ sha: string }> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.createTree(
        {
          path: { owner, name },
          body: {
            base_tree: baseTree,
            tree: files.map(function (file) {
              return {
                path: file.path,
                mode: "100644",
                type: "blob",
                content: file.content,
              };
            }),
          },
        },
        context,
      ),
      "create git tree",
    );
  }

  async function createGitCommit({
    token,
    owner,
    name,
    message,
    tree,
    parents,
  }: {
    token: string;
    owner: string;
    name: string;
    message: string;
    tree: string;
    parents: string[];
  }): Promise<{ sha: string }> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.createCommit(
        {
          path: { owner, name },
          body: {
            message,
            tree,
            parents,
          },
        },
        context,
      ),
      "create git commit",
    );
  }

  async function createGitRef({
    token,
    owner,
    name,
    branch,
    sha,
  }: {
    token: string;
    owner: string;
    name: string;
    branch: string;
    sha: string;
  }): Promise<unknown> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.createRef(
        {
          path: { owner, name },
          body: {
            ref: `refs/heads/${branch}`,
            sha,
          },
        },
        context,
      ),
      "create git ref",
    );
  }

  async function updateGitRef({
    token,
    owner,
    name,
    branch,
    sha,
  }: {
    token: string;
    owner: string;
    name: string;
    branch: string;
    sha: string;
  }): Promise<unknown> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.updateRef(
        {
          path: { owner, name, branch },
          body: { sha, force: true },
        },
        context,
      ),
      "update git ref",
    );
  }

  async function listPullRequestsForHead({
    token,
    owner,
    name,
    branch,
  }: {
    token: string;
    owner: string;
    name: string;
    branch: string;
  }): Promise<GithubPullRequest[]> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.listPullRequestsForHead(
        {
          path: { owner, name },
          body: {
            state: "open",
            head: `${owner}:${branch}`,
            per_page: 100,
          },
        },
        context,
      ),
      "list pull requests for head",
    );
  }

  async function createPullRequest({
    token,
    owner,
    name,
    title,
    head,
    base,
    body,
  }: {
    token: string;
    owner: string;
    name: string;
    title: string;
    head: string;
    base: string;
    body: string;
  }): Promise<{ number: number; html_url: string }> {
    const context = createGithubRequestContext(token);
    return assertGithubResult(
      await requests.createPullRequest(
        {
          path: { owner, name },
          body: {
            title,
            head,
            base,
            body,
          },
        },
        context,
      ),
      "create pull request",
    );
  }

  return {
    ...requests,
    createGithubAppJwt,
    readGithubInstallation,
    createGithubInstallationToken,
    listInstallationRepositories,
    readRepository,
    createRepositoryWebhook,
    updateRepositoryWebhook,
    readRepositoryFileContent,
    listPullRequestsForCommit,
    createIssueComment,
    readGitRef,
    readGitCommit,
    createGitTree,
    createGitCommit,
    createGitRef,
    updateGitRef,
    listPullRequestsForHead,
    createPullRequest,
  };
});

export const createGithubAppJwt = githubClient.createGithubAppJwt;
export const readGithubInstallation = githubClient.readGithubInstallation;
export const createGithubInstallationToken =
  githubClient.createGithubInstallationToken;
export const listInstallationRepositories =
  githubClient.listInstallationRepositories;
export const readRepository = githubClient.readRepository;
export const createRepositoryWebhook = githubClient.createRepositoryWebhook;
export const updateRepositoryWebhook = githubClient.updateRepositoryWebhook;
export const readRepositoryFileContent = githubClient.readRepositoryFileContent;
export const listPullRequestsForCommit = githubClient.listPullRequestsForCommit;
export const createIssueComment = githubClient.createIssueComment;
export const readGitRef = githubClient.readGitRef;
export const readGitCommit = githubClient.readGitCommit;
export const createGitTree = githubClient.createGitTree;
export const createGitCommit = githubClient.createGitCommit;
export const createGitRef = githubClient.createGitRef;
export const updateGitRef = githubClient.updateGitRef;
export const listPullRequestsForHead = githubClient.listPullRequestsForHead;
export const createPullRequest = githubClient.createPullRequest;
