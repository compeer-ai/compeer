import * as v from "valibot";
import { result, Service, Utility } from "./index";

const formatGreeting = Utility(v.object({ name: v.string() }))(({ name }) => {
  return result.ok(`Hello, ${name}!`);
});

const greetService = Service({ utilities: { formatGreeting } })(
  ({ handler }) => ({
    greet: handler(
      v.object({ name: v.pipe(v.string(), v.trim(), v.minLength(1)) }),
    )(async ({ name, utilities }) => {
      if (name.toLowerCase() === "admin") {
        return result.error("That name is reserved.");
      }

      return utilities.formatGreeting({ name });
    }),
    farewell: handler(v.object({ name: v.string() }))(({ name }) =>
      result.ok(`Goodbye, ${name}!`),
    ),
  }),
);

async function main() {
  for (const name of [" Ada ", " ", "admin"]) {
    const [greeting, error] = await greetService.greet({ name });

    if (error !== null) {
      console.error("Could not greet:", error);
      continue;
    }

    console.log(greeting);
  }
}

await main();
