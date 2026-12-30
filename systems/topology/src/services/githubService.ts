import {
  createService,
  type ExternalResult,
  type Result,
} from "@compeer-ai/framework";
import { Buffer } from "node:buffer";
import * as v from "valibot";
import { githubClient } from "@/clients/githubAppClient";

const nonEmptyString = v.pipe(v.string(), v.minLength(1));

export const githubService = createService()(function ({ layer, result }) {
  function createGithubHeaders(token: string) {
    return {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "compeer-topology",
      },
    };
  }

  async function unwrapGithubResult<T>(
    request: Promise<ExternalResult<T, unknown>>,
  ): Promise<Result<T, { status: number | null; error: unknown }>> {
    const [value, error] = await request;
    if (error !== null) {
      return result.error(error);
    }
    return result.ok(value as T);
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

  async function createAppJwt({
    appId,
    privateKey,
    now = Math.floor(Date.now() / 1000),
  }: {
    appId: string;
    privateKey: string;
    now?: number;
  }): Promise<Result<string, string>> {
    try {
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
      return result.ok(
        `${unsignedToken}.${base64UrlEncodeBytes(new Uint8Array(signature))}`,
      );
    } catch (error) {
      return result.error(
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  return {
    createGithubAppJwt: layer({
      input: v.object({
        appId: nonEmptyString,
        privateKey: nonEmptyString,
        now: v.optional(v.number()),
      }),
    })(async function (input) {
      return createAppJwt(input);
    }),
    readGithubInstallation: layer({
      input: v.object({
        appId: nonEmptyString,
        privateKey: nonEmptyString,
        installationId: nonEmptyString,
      }),
    })(async function ({ appId, privateKey, installationId }) {
      const [jwt, jwtError] = await createAppJwt({ appId, privateKey });
      if (jwtError !== null || jwt === null) {
        return result.error(jwtError ?? "Unable to create GitHub App JWT");
      }
      return unwrapGithubResult(
        githubClient.readInstallation(
          { path: { installationId } },
          createGithubHeaders(jwt),
        ),
      );
    }),
    createGithubInstallationToken: layer({
      input: v.object({
        appId: nonEmptyString,
        privateKey: nonEmptyString,
        installationId: nonEmptyString,
      }),
    })(async function ({ appId, privateKey, installationId }) {
      const [jwt, jwtError] = await createAppJwt({ appId, privateKey });
      if (jwtError !== null || jwt === null) {
        return result.error(jwtError ?? "Unable to create GitHub App JWT");
      }
      const [response, responseError] = await unwrapGithubResult(
        githubClient.createAccessToken(
          { path: { installationId } },
          createGithubHeaders(jwt),
        ),
      );
      if (responseError !== null || response === null) {
        return result.error(
          responseError ?? "Unable to create installation token",
        );
      }
      return result.ok(response.token);
    }),
    readAllInstallationRepositories: layer({
      input: v.object({ token: nonEmptyString }),
    })(async function ({ token }) {
      const [response, responseError] = await unwrapGithubResult(
        githubClient.readAllRepositories(
          { body: { per_page: 100 } },
          createGithubHeaders(token),
        ),
      );
      if (responseError !== null || response === null) {
        return result.error(
          responseError ?? "Unable to read installation repositories",
        );
      }
      return result.ok(response.repositories);
    }),
    readRepository: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
      }),
    })(async function ({ token, owner, name }) {
      return unwrapGithubResult(
        githubClient.readRepository(
          { path: { owner, name } },
          createGithubHeaders(token),
        ),
      );
    }),
    createRepositoryWebhook: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        url: nonEmptyString,
        secret: nonEmptyString,
      }),
    })(async function ({ token, owner, name, url, secret }) {
      return unwrapGithubResult(
        githubClient.createWebhook(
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
          createGithubHeaders(token),
        ),
      );
    }),
    updateRepositoryWebhook: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        webhookId: nonEmptyString,
        url: nonEmptyString,
        secret: nonEmptyString,
      }),
    })(async function ({ token, owner, name, webhookId, url, secret }) {
      return unwrapGithubResult(
        githubClient.updateWebhook(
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
          createGithubHeaders(token),
        ),
      );
    }),
    readRepositoryFileContent: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        path: nonEmptyString,
        ref: nonEmptyString,
      }),
    })(async function ({ token, owner, name, path, ref }) {
      return unwrapGithubResult(
        githubClient.readContent(
          {
            path: { owner, name, path },
            body: { ref },
          },
          createGithubHeaders(token),
        ),
      );
    }),
    readAllPullRequestsForCommit: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        sha: nonEmptyString,
      }),
    })(async function ({ token, owner, name, sha }) {
      return unwrapGithubResult(
        githubClient.readAllPullRequestsForCommit(
          {
            path: { owner, name, sha },
            body: { per_page: 100 },
          },
          createGithubHeaders(token),
        ),
      );
    }),
    createIssueComment: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        issueNumber: v.number(),
        body: v.string(),
      }),
    })(async function ({ token, owner, name, issueNumber, body }) {
      return unwrapGithubResult(
        githubClient.createComment(
          {
            path: { owner, name, issueNumber },
            body: { body },
          },
          createGithubHeaders(token),
        ),
      );
    }),
    readGitRef: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        ref: nonEmptyString,
      }),
    })(async function ({ token, owner, name, ref }) {
      return unwrapGithubResult(
        githubClient.readRef(
          { path: { owner, name, ref } },
          createGithubHeaders(token),
        ),
      );
    }),
    readGitCommit: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        sha: nonEmptyString,
      }),
    })(async function ({ token, owner, name, sha }) {
      return unwrapGithubResult(
        githubClient.readCommit(
          { path: { owner, name, sha } },
          createGithubHeaders(token),
        ),
      );
    }),
    createGitTree: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        baseTree: nonEmptyString,
        files: v.array(
          v.object({
            path: nonEmptyString,
            content: v.string(),
          }),
        ),
      }),
    })(async function ({ token, owner, name, baseTree, files }) {
      return unwrapGithubResult(
        githubClient.createTree(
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
          createGithubHeaders(token),
        ),
      );
    }),
    createGitCommit: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        message: nonEmptyString,
        tree: nonEmptyString,
        parents: v.array(nonEmptyString),
      }),
    })(async function ({ token, owner, name, message, tree, parents }) {
      return unwrapGithubResult(
        githubClient.createCommit(
          {
            path: { owner, name },
            body: {
              message,
              tree,
              parents,
            },
          },
          createGithubHeaders(token),
        ),
      );
    }),
    createGitRef: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        branch: nonEmptyString,
        sha: nonEmptyString,
      }),
    })(async function ({ token, owner, name, branch, sha }) {
      return unwrapGithubResult(
        githubClient.createRef(
          {
            path: { owner, name },
            body: {
              ref: `refs/heads/${branch}`,
              sha,
            },
          },
          createGithubHeaders(token),
        ),
      );
    }),
    updateGitRef: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        branch: nonEmptyString,
        sha: nonEmptyString,
      }),
    })(async function ({ token, owner, name, branch, sha }) {
      return unwrapGithubResult(
        githubClient.updateRef(
          {
            path: { owner, name, branch },
            body: { sha, force: true },
          },
          createGithubHeaders(token),
        ),
      );
    }),
    readAllPullRequestsForHead: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        branch: nonEmptyString,
      }),
    })(async function ({ token, owner, name, branch }) {
      return unwrapGithubResult(
        githubClient.readAllPullRequestsForHead(
          {
            path: { owner, name },
            body: {
              state: "open",
              head: `${owner}:${branch}`,
              per_page: 100,
            },
          },
          createGithubHeaders(token),
        ),
      );
    }),
    createPullRequest: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        title: nonEmptyString,
        head: nonEmptyString,
        base: nonEmptyString,
        body: v.string(),
      }),
    })(async function ({ token, owner, name, title, head, base, body }) {
      return unwrapGithubResult(
        githubClient.createPullRequest(
          {
            path: { owner, name },
            body: {
              title,
              head,
              base,
              body,
            },
          },
          createGithubHeaders(token),
        ),
      );
    }),
  };
});
