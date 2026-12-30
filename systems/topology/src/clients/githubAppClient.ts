import { Buffer } from "node:buffer";
import * as v from "valibot";

const githubApiBaseUrl = "https://api.github.com";

type Fetch = typeof fetch;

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

export async function getGithubInstallation({
  appId,
  privateKey,
  installationId,
  fetchImpl = fetch,
}: {
  appId: string;
  privateKey: string;
  installationId: string;
  fetchImpl?: Fetch;
}): Promise<GithubInstallation> {
  const jwt = await createGithubAppJwt({ appId, privateKey });
  return requestJson(
    jwt,
    `/app/installations/${encodeURIComponent(installationId)}`,
    undefined,
    fetchImpl,
    v.object({
      id: v.number(),
      account: v.object({
        id: v.number(),
        login: v.string(),
        type: v.string(),
      }),
    }),
  );
}

export async function createGithubInstallationToken({
  appId,
  privateKey,
  installationId,
  fetchImpl = fetch,
}: {
  appId: string;
  privateKey: string;
  installationId: string;
  fetchImpl?: Fetch;
}): Promise<string> {
  const jwt = await createGithubAppJwt({ appId, privateKey });
  const response = await requestJson(
    jwt,
    `/app/installations/${encodeURIComponent(installationId)}/access_tokens`,
    { method: "POST" },
    fetchImpl,
    v.object({ token: v.string() }),
  );
  return response.token;
}

export async function listInstallationRepositories(
  token: string,
  fetchImpl: Fetch = fetch,
): Promise<GithubRepository[]> {
  const response = await requestJson(
    token,
    "/installation/repositories?per_page=100",
    undefined,
    fetchImpl,
    v.object({ repositories: v.array(githubRepositorySchema) }),
  );
  return response.repositories;
}

export async function getRepository({
  token,
  owner,
  name,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  fetchImpl?: Fetch;
}): Promise<GithubRepository> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
    undefined,
    fetchImpl,
    githubRepositorySchema,
  );
}

export async function createRepositoryWebhook({
  token,
  owner,
  name,
  url,
  secret,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  url: string;
  secret: string;
  fetchImpl?: Fetch;
}): Promise<{ id: number }> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/hooks`,
    {
      method: "POST",
      body: JSON.stringify({
        name: "web",
        active: true,
        events: ["push"],
        config: {
          url,
          content_type: "json",
          secret,
          insecure_ssl: "0",
        },
      }),
    },
    fetchImpl,
    githubHookSchema,
  );
}

export async function updateRepositoryWebhook({
  token,
  owner,
  name,
  webhookId,
  url,
  secret,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  webhookId: string;
  url: string;
  secret: string;
  fetchImpl?: Fetch;
}): Promise<{ id: number }> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/hooks/${encodeURIComponent(webhookId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        active: true,
        events: ["push"],
        config: {
          url,
          content_type: "json",
          secret,
          insecure_ssl: "0",
        },
      }),
    },
    fetchImpl,
    githubHookSchema,
  );
}

export async function getRepositoryFileContent({
  token,
  owner,
  name,
  path,
  ref,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  path: string;
  ref: string;
  fetchImpl?: Fetch;
}): Promise<string | null> {
  const encodedPath = path
    .split("/")
    .map(function (segment) {
      return encodeURIComponent(segment);
    })
    .join("/");
  const response = await fetchImpl(
    `${githubApiBaseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`,
    {
      headers: githubHeaders(token),
    },
  );
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status} ${path}: ${body}`);
  }
  const parsed = v.safeParse(
    v.object({
      type: v.optional(v.string()),
      content: v.optional(v.string()),
      encoding: v.optional(v.string()),
    }),
    await response.json(),
  );
  if (!parsed.success) {
    throw new Error(
      `Invalid GitHub content response for ${path}: ${JSON.stringify(parsed.issues)}`,
    );
  }
  const data = parsed.output;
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
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  sha: string;
  fetchImpl?: Fetch;
}): Promise<GithubPullRequest[]> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/commits/${encodeURIComponent(sha)}/pulls?per_page=100`,
    undefined,
    fetchImpl,
    v.array(githubPullRequestSchema),
  );
}

export async function createIssueComment({
  token,
  owner,
  name,
  issueNumber,
  body,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  issueNumber: number;
  body: string;
  fetchImpl?: Fetch;
}): Promise<{ id: number; html_url: string }> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/issues/${issueNumber}/comments`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
    fetchImpl,
    v.object({
      id: v.number(),
      html_url: v.string(),
    }),
  );
}

export async function getGitRef({
  token,
  owner,
  name,
  ref,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  ref: string;
  fetchImpl?: Fetch;
}): Promise<GithubRef | null> {
  const encodedRef = ref
    .split("/")
    .map(function (segment) {
      return encodeURIComponent(segment);
    })
    .join("/");
  const response = await fetchImpl(
    `${githubApiBaseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/ref/${encodedRef}`,
    {
      headers: githubHeaders(token),
    },
  );
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status} ref ${ref}: ${body}`);
  }
  const parsed = v.safeParse(
    v.object({
      ref: v.string(),
      object: v.object({
        sha: v.string(),
      }),
    }),
    await response.json(),
  );
  if (!parsed.success) {
    throw new Error(
      `Invalid GitHub ref response for ${ref}: ${JSON.stringify(parsed.issues)}`,
    );
  }
  return parsed.output;
}

export async function getGitCommit({
  token,
  owner,
  name,
  sha,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  sha: string;
  fetchImpl?: Fetch;
}): Promise<GithubCommit> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/commits/${encodeURIComponent(sha)}`,
    undefined,
    fetchImpl,
    v.object({
      sha: v.string(),
      tree: v.object({
        sha: v.string(),
      }),
    }),
  );
}

export async function createGitTree({
  token,
  owner,
  name,
  baseTree,
  files,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  baseTree: string;
  files: { path: string; content: string }[];
  fetchImpl?: Fetch;
}): Promise<{ sha: string }> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/trees`,
    {
      method: "POST",
      body: JSON.stringify({
        base_tree: baseTree,
        tree: files.map(function (file) {
          return {
            path: file.path,
            mode: "100644",
            type: "blob",
            content: file.content,
          };
        }),
      }),
    },
    fetchImpl,
    v.object({ sha: v.string() }),
  );
}

export async function createGitCommit({
  token,
  owner,
  name,
  message,
  tree,
  parents,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  message: string;
  tree: string;
  parents: string[];
  fetchImpl?: Fetch;
}): Promise<{ sha: string }> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/commits`,
    {
      method: "POST",
      body: JSON.stringify({
        message,
        tree,
        parents,
      }),
    },
    fetchImpl,
    v.object({ sha: v.string() }),
  );
}

export async function createGitRef({
  token,
  owner,
  name,
  branch,
  sha,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  branch: string;
  sha: string;
  fetchImpl?: Fetch;
}): Promise<unknown> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/refs`,
    {
      method: "POST",
      body: JSON.stringify({
        ref: `refs/heads/${branch}`,
        sha,
      }),
    },
    fetchImpl,
    v.object({ ref: v.string() }),
  );
}

export async function updateGitRef({
  token,
  owner,
  name,
  branch,
  sha,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  branch: string;
  sha: string;
  fetchImpl?: Fetch;
}): Promise<unknown> {
  const encodedBranch = branch
    .split("/")
    .map(function (segment) {
      return encodeURIComponent(segment);
    })
    .join("/");
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/refs/heads/${encodedBranch}`,
    {
      method: "PATCH",
      body: JSON.stringify({ sha, force: true }),
    },
    fetchImpl,
    v.object({ ref: v.string() }),
  );
}

export async function listPullRequestsForHead({
  token,
  owner,
  name,
  branch,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  branch: string;
  fetchImpl?: Fetch;
}): Promise<GithubPullRequest[]> {
  const head = `${owner}:${branch}`;
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls?state=open&head=${encodeURIComponent(head)}`,
    undefined,
    fetchImpl,
    v.array(githubPullRequestSchema),
  );
}

export async function createPullRequest({
  token,
  owner,
  name,
  title,
  head,
  base,
  body,
  fetchImpl = fetch,
}: {
  token: string;
  owner: string;
  name: string;
  title: string;
  head: string;
  base: string;
  body: string;
  fetchImpl?: Fetch;
}): Promise<{ number: number; html_url: string }> {
  return requestJson(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls`,
    {
      method: "POST",
      body: JSON.stringify({
        title,
        head,
        base,
        body,
      }),
    },
    fetchImpl,
    v.object({
      number: v.number(),
      html_url: v.string(),
    }),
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

async function requestJson<
  S extends v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>,
>(
  token: string,
  path: string,
  init: RequestInit | undefined,
  fetchImpl: Fetch,
  schema: S,
): Promise<v.InferOutput<S>> {
  const headers = githubHeaders(token);
  const response = await fetchImpl(`${githubApiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...((init?.headers as Record<string, string> | undefined) ?? {}),
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status} ${path}: ${body}`);
  }
  if (response.status === 204) {
    return undefined as v.InferOutput<S>;
  }
  const parsed = v.safeParse(schema, await response.json());
  if (!parsed.success) {
    throw new Error(
      `Invalid GitHub API response for ${path}: ${JSON.stringify(parsed.issues)}`,
    );
  }
  return parsed.output;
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
