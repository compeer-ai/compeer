import { inject } from "@compeer-ai/core/inject";
import { createMiddleware } from "@compeer-ai/core/middleware";
import { githubOidcAudience } from "@/constants";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { githubOidc } from "@/utilities/githubOidc";

export const githubOidcMiddleware = inject({
  context: serverContextSchema,
})(function ({ context }) {
  return createMiddleware({ context })(async function ({
    context,
    middlewareResult,
    next,
  }) {
    const authorization = context.get("githubAuthorization");
    if (!authorization || !authorization.startsWith("Bearer ")) {
      return middlewareResult.unauthorized("Missing GitHub OIDC token");
    }
    const token = authorization.slice("Bearer ".length);
    const [claims, claimsError] = await githubOidc(
      { token, audience: githubOidcAudience },
      context,
    );
    if (claimsError !== null || claims === null) {
      return middlewareResult.unauthorized(
        claimsError ?? "Invalid GitHub OIDC token",
      );
    }
    context.set("githubOidcRepository", claims.repository);
    next();
  });
});
