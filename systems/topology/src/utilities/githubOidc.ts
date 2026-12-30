import { createUtility } from "@compeer-ai/framework";
import { Buffer } from "node:buffer";
import * as v from "valibot";
import { githubOidcAudience } from "@/constants";

const githubOidcIssuer = "https://token.actions.githubusercontent.com";
const githubOidcJwksUrl =
  "https://token.actions.githubusercontent.com/.well-known/jwks";

export const githubOidc = createUtility(
  v.object({
    token: v.pipe(v.string(), v.minLength(1)),
    audience: v.optional(v.pipe(v.string(), v.minLength(1))),
  }),
)(async function ({ token, audience }, { result }) {
  function decodeJwtSegment(segment: string): unknown {
    try {
      return JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
    } catch {
      return null;
    }
  }

  const segments = token.split(".");
  if (segments.length !== 3) {
    return result.error("Invalid GitHub OIDC token");
  }
  const [headerSegment, payloadSegment, signatureSegment] = segments;
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return result.error("Invalid GitHub OIDC token");
  }
  const parsedHeader = v.safeParse(
    v.object({
      alg: v.literal("RS256"),
      kid: v.pipe(v.string(), v.minLength(1)),
    }),
    decodeJwtSegment(headerSegment),
  );
  if (!parsedHeader.success) {
    return result.error("Invalid GitHub OIDC token header");
  }
  const parsedClaims = v.safeParse(
    v.object({
      iss: v.string(),
      aud: v.union([v.string(), v.array(v.string())]),
      exp: v.number(),
      iat: v.optional(v.number()),
      repository: v.string(),
      repository_id: v.optional(v.string()),
      sha: v.optional(v.string()),
      ref: v.optional(v.string()),
    }),
    decodeJwtSegment(payloadSegment),
  );
  if (!parsedClaims.success) {
    return result.error("Invalid GitHub OIDC token claims");
  }
  const claims = parsedClaims.output;
  if (claims.iss !== githubOidcIssuer) {
    return result.error("Invalid GitHub OIDC issuer");
  }
  const expectedAudience = audience ?? githubOidcAudience;
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audiences.includes(expectedAudience)) {
    return result.error("Invalid GitHub OIDC audience");
  }
  if (claims.exp <= Math.floor(Date.now() / 1000)) {
    return result.error("GitHub OIDC token has expired");
  }
  try {
    const response = await fetch(githubOidcJwksUrl);
    if (!response.ok) {
      return result.error("Unable to fetch GitHub OIDC keys");
    }
    const parsedKeys = v.safeParse(
      v.object({
        keys: v.array(
          v.object({
            kid: v.string(),
            kty: v.string(),
            n: v.string(),
            e: v.string(),
            alg: v.optional(v.string()),
            use: v.optional(v.string()),
          }),
        ),
      }),
      await response.json(),
    );
    if (!parsedKeys.success) {
      return result.error("Invalid GitHub OIDC keys response");
    }
    const signingKey = parsedKeys.output.keys.find(function (key) {
      return key.kid === parsedHeader.output.kid;
    });
    if (!signingKey) {
      return result.error("GitHub OIDC signing key was not found");
    }
    const cryptoKey = await crypto.subtle.importKey(
      "jwk",
      {
        kty: signingKey.kty,
        n: signingKey.n,
        e: signingKey.e,
        alg: signingKey.alg ?? "RS256",
        use: signingKey.use ?? "sig",
      },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      new Uint8Array(Buffer.from(signatureSegment, "base64url")),
      new TextEncoder().encode(`${headerSegment}.${payloadSegment}`),
    );
    if (!valid) {
      return result.error("Invalid GitHub OIDC signature");
    }
    return result.ok(claims);
  } catch (error) {
    return result.error(error instanceof Error ? error.message : String(error));
  }
});
