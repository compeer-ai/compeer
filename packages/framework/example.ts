import * as v from "valibot";
import { result, Service, Utility } from "./index";

const formatGreeting = Utility({
  schema: v.object({ name: v.string() }),
  handler: ({ name }) => result.ok(`Hello, ${name}!`),
});

const greetService = Service({
  schema: v.object({
    name: v.pipe(v.string(), v.trim(), v.minLength(1)),
  }),
  utilities: { formatGreeting },
  handler: async ({ name, utilities }) => {
    if (name.toLowerCase() === "admin") {
      return result.error("That name is reserved.");
    }

    return utilities.formatGreeting({ name });
  },
});

async function main() {
  for (const name of [" Ada ", " ", "admin"]) {
    const [greeting, error] = await greetService({ name });

    if (error !== null) {
      console.error("Could not greet:", error);
      continue;
    }

    console.log(greeting);
  }
}

await main();
