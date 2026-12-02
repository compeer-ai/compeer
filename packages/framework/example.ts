import { Database } from "bun:sqlite";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import * as v from "valibot";
import { Repository, result, Service, Utility } from "./index";

const users = sqliteTable("users", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
});

async function repositoryExample() {
  const client = new Database(":memory:");
  const db = drizzle(client);

  try {
    client.run(
      "create table users (id integer primary key, name text not null)",
    );

    const repository = Repository({ db, table: users })(({ query }) => ({
      findByName: query(
        v.object({ name: v.pipe(v.string(), v.trim(), v.minLength(1)) }),
      )(async ({ name, db, table }) => {
        const rows = await db.select().from(table).where(eq(table.name, name));
        return result.ok(rows);
      }),
    }));

    await repository.create({ id: 1, name: "Ada" });
    await repository.create({ id: 2, name: "Grace" });
    console.log("Users:", await repository.read().all(asc(users.id)));
    console.log("First user:", await repository.read().first(asc(users.id)));

    const [matches, error] = await repository.findByName({ name: " Ada " });
    if (error !== null) {
      console.error("Could not find user:", error);
    } else {
      console.log("Matching users:", matches);
    }

    const [, invalidInput] = await repository.findByName({ name: " " });
    if (invalidInput !== null) {
      console.log("Invalid user search:", invalidInput[0]?.message);
    }

    await repository.updateByPredicate(
      { name: "Grace Hopper" },
      eq(users.id, 2),
    );
    console.log(
      "Updated user:",
      await repository.readByPredicate(eq(users.id, 2)).first(asc(users.id)),
    );
    await repository.deleteByPredicate(eq(users.id, 1));
    console.log("Remaining users:", await repository.read().all(asc(users.id)));
  } finally {
    client.close();
  }
}

const formatGreeting = Utility(v.object({ name: v.string() }))(({ name }) => {
  return result.ok(`Hello, ${name}!`);
});

const greetService = Service({ utilities: { formatGreeting } })(
  ({ layer }) => ({
    greet: layer(
      v.object({ name: v.pipe(v.string(), v.trim(), v.minLength(1)) }),
    )(async ({ name, utilities }) => {
      if (name.toLowerCase() === "admin") {
        return result.error("That name is reserved.");
      }

      return utilities.formatGreeting({ name });
    }),
    farewell: layer(v.object({ name: v.string() }))(({ name }) =>
      result.ok(`Goodbye, ${name}!`),
    ),
  }),
);

async function main() {
  await repositoryExample();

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
