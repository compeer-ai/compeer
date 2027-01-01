import type { Result } from "@compeer-ai/core/result";
import { createService } from "@compeer-ai/core/service";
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

  const createGithubAppJwt = layer({
    input: v.object({
      appId: nonEmptyString,
      privateKey: nonEmptyString,
      now: v.optional(v.number()),
    }),
  })(async function ({
    appId,
    privateKey,
    now = Math.floor(Date.now() / 1000),
  }) {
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
  });

  return {
    createGithubAppJwt,
    readGithubInstallation: layer({
      input: v.object({
        appId: nonEmptyString,
        privateKey: nonEmptyString,
        installationId: nonEmptyString,
      }),
    })(async function ({ appId, privateKey, installationId }) {
      const [jwt, jwtError] = await createGithubAppJwt({ appId, privateKey });
      if (jwtError !== null || jwt === null) {
        return result.error(jwtError ?? "Unable to create GitHub App JWT");
      }
      const headers = createGithubHeaders(jwt);
      return await githubClient.readInstallation(
        { path: { installationId } },
        headers,
      );
    }),
    createGithubInstallationToken: layer({
      input: v.object({
        appId: nonEmptyString,
        privateKey: nonEmptyString,
        installationId: nonEmptyString,
      }),
    })(async function ({ appId, privateKey, installationId }) {
      const [jwt, jwtError] = await createGithubAppJwt({ appId, privateKey });
      if (jwtError !== null || jwt === null) {
        return result.error(jwtError ?? "Unable to create GitHub App JWT");
      }
      const headers = createGithubHeaders(jwt);
      const [response, responseError] = await githubClient.createAccessToken(
        { path: { installationId } },
        headers,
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
      const headers = createGithubHeaders(token);
      const [response, responseError] = await githubClient.readAllRepositories(
        { body: { per_page: 100 } },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.readRepository(
        { path: { owner, name } },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.readContent(
        {
          path: { owner, name, path },
          body: { ref },
        },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.readAllPullRequestsForCommit(
        {
          path: { owner, name, sha },
          body: { per_page: 100 },
        },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.createComment(
        {
          path: { owner, name, issueNumber },
          body: { body },
        },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.readRef(
        { path: { owner, name, ref } },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.readCommit(
        { path: { owner, name, sha } },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.createTree(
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
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.createCommit(
        {
          path: { owner, name },
          body: {
            message,
            tree,
            parents,
          },
        },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.createRef(
        {
          path: { owner, name },
          body: {
            ref: `refs/heads/${branch}`,
            sha,
          },
        },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.updateRef(
        {
          path: { owner, name, branch },
          body: { sha, force: true },
        },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.readAllPullRequestsForHead(
        {
          path: { owner, name },
          body: {
            state: "open",
            head: `${owner}:${branch}`,
            per_page: 100,
          },
        },
        headers,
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
      const headers = createGithubHeaders(token);
      return await githubClient.createPullRequest(
        {
          path: { owner, name },
          body: {
            title,
            head,
            base,
            body,
          },
        },
        headers,
      );
    }),
    createRepositoryWebhook: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        url: nonEmptyString,
        events: v.array(nonEmptyString),
        active: v.optional(v.boolean()),
      }),
    })(async function ({ token, owner, name, url, events, active = true }) {
      const headers = createGithubHeaders(token);
      return await githubClient.createRepositoryWebhook(
        {
          path: { owner, name },
          body: {
            name: "web",
            active,
            events,
            config: {
              url,
              content_type: "json",
            },
          },
        },
        headers,
      );
    }),
    createDeploymentStatus: layer({
      input: v.object({
        token: nonEmptyString,
        owner: nonEmptyString,
        name: nonEmptyString,
        deploymentId: nonEmptyString,
        state: nonEmptyString,
        logUrl: nonEmptyString,
      }),
    })(async function ({ token, owner, name, deploymentId, state, logUrl }) {
      const headers = createGithubHeaders(token);
      return await githubClient.createDeploymentStatus(
        {
          path: { owner, name, deploymentId },
          body: {
            state,
            log_url: logUrl,
          },
        },
        headers,
      );
    }),
  };
});
