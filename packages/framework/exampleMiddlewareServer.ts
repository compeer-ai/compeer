import * as v from "valibot";
import {
  createContext,
  createExposedService,
  createMiddleware,
  createServer,
  type Context,
} from "./index";

const contextSchema = v.object({
  userId: v.string(),
  userRole: v.string(),
});

function authorize(context: Context<typeof contextSchema>) {
  return createMiddleware({ context })(function ({
    context,
    errorWithStatus,
    next,
  }) {
    if (context.get("userRole") !== "admin") {
      return errorWithStatus(403)("Administrator access required");
    }
    next();
  });
}

const accountService = createExposedService({ middleware: [authorize] })(
  function ({ layer, result }) {
    return {
      greet: layer({
        input: v.object({ name: v.string() }),
        output: v.object({ greeting: v.string() }),
      })(function ({ name }, { context }) {
        return result.ok({
          greeting: `Hello ${name}, requested by ${context.get("userId")}`,
        });
      }),
    };
  },
);

const server = createServer(
  { accountService },
  {
    context: function (request) {
      const context = createContext(contextSchema);
      context.set("userId", request.headers.get("x-user-id") ?? "anonymous");
      context.set("userRole", request.headers.get("x-user-role") ?? "guest");
      return context;
    },
  },
);

async function demonstrateRequest(role: string) {
  const response = await server.fetch(
    new Request("http://localhost/accountService/greet", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "user-123",
        "x-user-role": role,
      },
      body: JSON.stringify({ name: "Ada" }),
    }),
  );
  console.log(role, response.status, await response.json());
}

await demonstrateRequest("admin");
await demonstrateRequest("guest");
