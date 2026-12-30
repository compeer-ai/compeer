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

export async function createGithubAppJwt({
  appId,
  privateKey,
  now = Math.floor(Date.now() / 1000),
}: {
  appId: string;
  privateKey: string;
  now?: number;
}): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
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

export async function readGithubInstallation({
  appId,
  privateKey,
  installationId,
}: {
  appId: string;
  privateKey: string;
  installationId: string;
}): Promise<GithubInstallation> {
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      readInstallation: request.get({
        path: `app/installations/${encodeURIComponent(installationId)}`,
        input: null,
        output: v.object({
          id: v.number(),
          account: v.object({
            id: v.number(),
            login: v.string(),
            type: v.string(),
          }),
        }),
      }),
    };
  });
  const jwt = await createGithubAppJwt({ appId, privateKey });
  return assertGithubResult(
    await client.readInstallation({ headers: githubHeaders(jwt) }),
    "get installation",
  );
}

export async function createGithubInstallationToken({
  appId,
  privateKey,
  installationId,
}: {
  appId: string;
  privateKey: string;
  installationId: string;
}): Promise<string> {
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      createAccessToken: request.post({
        path: `app/installations/${encodeURIComponent(installationId)}/access_tokens`,
        input: null,
        output: v.object({ token: v.string() }),
      }),
    };
  });
  const jwt = await createGithubAppJwt({ appId, privateKey });
  const response = assertGithubResult(
    await client.createAccessToken({ headers: githubHeaders(jwt) }),
    "create installation token",
  );
  return response.token;
}

export async function listInstallationRepositories(
  token: string,
): Promise<GithubRepository[]> {
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      listRepositories: request.get({
        path: "installation/repositories",
        input: v.object({ per_page: v.number() }),
        output: v.object({ repositories: v.array(githubRepositorySchema) }),
      }),
    };
  });
  const response = assertGithubResult(
    await client.listRepositories(
      { per_page: 100 },
      { headers: githubHeaders(token) },
    ),
    "list installation repositories",
  );
  return response.repositories;
}

export async function readRepository({
  token,
  owner,
  name,
}: {
  token: string;
  owner: string;
  name: string;
}): Promise<GithubRepository> {
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      readRepository: request.get({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
        input: null,
        output: githubRepositorySchema,
      }),
    };
  });
  return assertGithubResult(
    await client.readRepository({ headers: githubHeaders(token) }),
    "get repository",
  );
}

export async function createRepositoryWebhook({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      createWebhook: request.post({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/hooks`,
        input: v.object({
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
        output: githubHookSchema,
      }),
    };
  });
  return assertGithubResult(
    await client.createWebhook(
      {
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
      { headers: githubHeaders(token) },
    ),
    "create repository webhook",
  );
}

export async function updateRepositoryWebhook({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      updateWebhook: request.patch({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/hooks/${encodeURIComponent(webhookId)}`,
        input: v.object({
          active: v.boolean(),
          events: v.array(v.string()),
          config: v.object({
            url: v.string(),
            content_type: v.string(),
            secret: v.string(),
            insecure_ssl: v.string(),
          }),
        }),
        output: githubHookSchema,
      }),
    };
  });
  return assertGithubResult(
    await client.updateWebhook(
      {
        active: true,
        events: ["push"],
        config: {
          url,
          content_type: "json",
          secret,
          insecure_ssl: "0",
        },
      },
      { headers: githubHeaders(token) },
    ),
    "update repository webhook",
  );
}

export async function readRepositoryFileContent({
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
}): Promise<string | null> {
  const encodedPath = path
    .split("/")
    .map(function (segment) {
      return encodeURIComponent(segment);
    })
    .join("/");
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      readContent: request.get({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contents/${encodedPath}`,
        input: v.object({ ref: v.string() }),
        output: v.object({
          type: v.optional(v.string()),
          content: v.optional(v.string()),
          encoding: v.optional(v.string()),
        }),
      }),
    };
  });
  const [data, error] = await client.readContent(
    { ref },
    { headers: githubHeaders(token) },
  );
  if (error !== null) {
    if (error.status === 404) {
      return null;
    }
    throwGithubError("get repository content", error);
  }
  if (data.type !== "file" || !data.content || data.encoding !== "base64") {
    return null;
  }
  return Buffer.from(data.content, "base64").toString("utf8");
}

export async function listPullRequestsForCommit({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      listPullRequests: request.get({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/commits/${encodeURIComponent(sha)}/pulls`,
        input: v.object({ per_page: v.number() }),
        output: v.string(),
      }),
    };
  });
  const response = assertGithubResult(
    await client.listPullRequests(
      { per_page: 100 },
      { headers: githubHeaders(token) },
    ),
    "list pull requests for commit",
  );
  return parseGithubPullRequests(response);
}

export async function createIssueComment({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      createComment: request.post({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/issues/${issueNumber}/comments`,
        input: v.object({ body: v.string() }),
        output: v.object({
          id: v.number(),
          html_url: v.string(),
        }),
      }),
    };
  });
  return assertGithubResult(
    await client.createComment({ body }, { headers: githubHeaders(token) }),
    "create issue comment",
  );
}

export async function readGitRef({
  token,
  owner,
  name,
  ref,
}: {
  token: string;
  owner: string;
  name: string;
  ref: string;
}): Promise<GithubRef | null> {
  const encodedRef = ref
    .split("/")
    .map(function (segment) {
      return encodeURIComponent(segment);
    })
    .join("/");
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      readRef: request.get({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/ref/${encodedRef}`,
        input: null,
        output: v.object({
          ref: v.string(),
          object: v.object({
            sha: v.string(),
          }),
        }),
      }),
    };
  });
  const [data, error] = await client.readRef({
    headers: githubHeaders(token),
  });
  if (error !== null) {
    if (error.status === 404) {
      return null;
    }
    throwGithubError("get git ref", error);
  }
  return data;
}

export async function readGitCommit({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      readCommit: request.get({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/commits/${encodeURIComponent(sha)}`,
        input: null,
        output: v.object({
          sha: v.string(),
          tree: v.object({
            sha: v.string(),
          }),
        }),
      }),
    };
  });
  return assertGithubResult(
    await client.readCommit({ headers: githubHeaders(token) }),
    "get git commit",
  );
}

export async function createGitTree({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      createTree: request.post({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/trees`,
        input: v.object({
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
        output: v.object({ sha: v.string() }),
      }),
    };
  });
  return assertGithubResult(
    await client.createTree(
      {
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
      { headers: githubHeaders(token) },
    ),
    "create git tree",
  );
}

export async function createGitCommit({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      createCommit: request.post({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/commits`,
        input: v.object({
          message: v.string(),
          tree: v.string(),
          parents: v.array(v.string()),
        }),
        output: v.object({ sha: v.string() }),
      }),
    };
  });
  return assertGithubResult(
    await client.createCommit(
      {
        message,
        tree,
        parents,
      },
      { headers: githubHeaders(token) },
    ),
    "create git commit",
  );
}

export async function createGitRef({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      createRef: request.post({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/refs`,
        input: v.object({
          ref: v.string(),
          sha: v.string(),
        }),
        output: v.object({ ref: v.string() }),
      }),
    };
  });
  return assertGithubResult(
    await client.createRef(
      {
        ref: `refs/heads/${branch}`,
        sha,
      },
      { headers: githubHeaders(token) },
    ),
    "create git ref",
  );
}

export async function updateGitRef({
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
  const encodedBranch = branch
    .split("/")
    .map(function (segment) {
      return encodeURIComponent(segment);
    })
    .join("/");
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      updateRef: request.patch({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/refs/heads/${encodedBranch}`,
        input: v.object({ sha: v.string(), force: v.boolean() }),
        output: v.object({ ref: v.string() }),
      }),
    };
  });
  return assertGithubResult(
    await client.updateRef(
      { sha, force: true },
      { headers: githubHeaders(token) },
    ),
    "update git ref",
  );
}

export async function listPullRequestsForHead({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      listPullRequests: request.get({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls`,
        input: v.object({
          state: v.string(),
          head: v.string(),
          per_page: v.number(),
        }),
        output: v.string(),
      }),
    };
  });
  const response = assertGithubResult(
    await client.listPullRequests(
      { state: "open", head: `${owner}:${branch}`, per_page: 100 },
      { headers: githubHeaders(token) },
    ),
    "list pull requests for head",
  );
  return parseGithubPullRequests(response);
}

export async function createPullRequest({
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
  const client = createClient({ baseUrl: githubApiBaseUrl })(function ({
    request,
  }) {
    return {
      createPullRequest: request.post({
        path: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls`,
        input: v.object({
          title: v.string(),
          head: v.string(),
          base: v.string(),
          body: v.string(),
        }),
        output: v.object({
          number: v.number(),
          html_url: v.string(),
        }),
      }),
    };
  });
  return assertGithubResult(
    await client.createPullRequest(
      {
        title,
        head,
        base,
        body,
      },
      { headers: githubHeaders(token) },
    ),
    "create pull request",
  );
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "compeer-topology",
  };
}

function parseGithubPullRequests(response: string): GithubPullRequest[] {
  let body: unknown;
  try {
    body = JSON.parse(response);
  } catch {
    throw new Error("GitHub API returned invalid pull request JSON");
  }
  const parsed = v.safeParse(v.array(githubPullRequestSchema), body);
  if (!parsed.success) {
    throw new Error(
      `Invalid GitHub pull request response: ${JSON.stringify(parsed.issues)}`,
    );
  }
  return parsed.output;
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

function throwGithubError(
  operation: string,
  error: { status: number | null; error: unknown },
): never {
  const detail =
    typeof error.error === "string" ? error.error : JSON.stringify(error.error);
  const status = error.status !== null ? ` (${error.status})` : "";
  throw new Error(`GitHub API ${operation} failed${status}: ${detail}`);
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
