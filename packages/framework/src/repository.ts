import { sql, type AnyColumn, type SQL, type Table } from "drizzle-orm";
import {
  createInsertSchema,
  createSelectSchema,
  createUpdateSchema,
} from "drizzle-valibot";
import * as v from "valibot";
import { formatIssues } from "./issues";
import { result, type Result } from "./result";
import { documentation as _documentation } from "./documentation";

type UpdateValues<T extends Table> = {
  [K in keyof T["$inferInsert"]]?: T["$inferInsert"][K] | SQL;
};

type Database<T extends Table> = {
  select(): {
    from(table: T): {
      where(predicate: SQL): OrderedQuery<T>;
      orderBy(...order: SQL[]): PromiseLike<T["$inferSelect"][]>;
      then: PromiseLike<T["$inferSelect"][]>["then"];
    };
  };
  insert(table: T): {
    values(values: T["$inferInsert"]): PromiseLike<unknown>;
  };
  update(table: T): {
    set(values: UpdateValues<T>): {
      where(predicate: SQL): PromiseLike<unknown>;
    };
  };
  delete(table: T): { where(predicate: SQL): PromiseLike<unknown> };
};

type OrderedQuery<T extends Table> = PromiseLike<T["$inferSelect"][]> & {
  orderBy(...order: SQL[]): PromiseLike<T["$inferSelect"][]>;
};

type NativeResult<T> = Awaited<T>;

type CustomMethod = (...args: never[]) => PromiseLike<unknown>;
type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export function createRepositorySchemas<T extends Table>(table: T) {
  return {
    insertSchema: createInsertSchema(table),
    selectSchema: createSelectSchema(table),
    updateSchema: createUpdateSchema(table),
  };
}

export function createRepository<
  T extends Table,
  D extends Database<NoInfer<T>>,
  L extends Record<string, unknown> = Record<string, never>,
>({
  db,
  table,
  loggers,
  documentation,
}: {
  db: D;
  table: T;
  loggers?: L;
  documentation?: string;
}) {
  const repositoryLoggers = loggers ?? ({} as L);
  type InsertResult = NativeResult<
    ReturnType<ReturnType<D["insert"]>["values"]>
  >;
  type UpdateResult = NativeResult<
    ReturnType<ReturnType<ReturnType<D["update"]>["set"]>["where"]>
  >;
  type DeleteResult = NativeResult<
    ReturnType<ReturnType<D["delete"]>["where"]>
  >;

  async function create(values: T["$inferInsert"]): Promise<InsertResult> {
    return (await db.insert(table).values(values)) as InsertResult;
  }

  function makeRead(predicate?: SQL) {
    function query() {
      const selected = db.select().from(table);
      return predicate === undefined ? selected : selected.where(predicate);
    }

    async function all(
      ...order: (AnyColumn | SQL)[]
    ): Promise<T["$inferSelect"][]> {
      return order.length
        ? await query().orderBy(...order.map((value) => sql`${value}`))
        : await query();
    }

    async function first(order: AnyColumn | SQL, ...rest: (AnyColumn | SQL)[]) {
      const rows = await all(order, ...rest);
      return rows[0];
    }

    async function last(order: AnyColumn | SQL, ...rest: (AnyColumn | SQL)[]) {
      const rows = await all(order, ...rest);
      return rows.at(-1);
    }

    return { all, first, last };
  }

  function read() {
    return makeRead();
  }

  function readByPredicate(predicate: SQL) {
    return makeRead(predicate);
  }

  async function updateByPredicate(
    values: UpdateValues<T>,
    predicate: SQL,
  ): Promise<UpdateResult> {
    return (await db
      .update(table)
      .set(values)
      .where(predicate)) as UpdateResult;
  }

  async function deleteByPredicate(predicate: SQL): Promise<DeleteResult> {
    return (await db.delete(table).where(predicate)) as DeleteResult;
  }

  const defaults = {
    ...createRepositorySchemas(table),
    [_documentation]: documentation,
    create,
    read,
    readByPredicate,
    updateByPredicate,
    deleteByPredicate,
  };

  function query<S extends Schema>(schema: S) {
    function defineQuery<R extends Result<unknown, unknown>>(
      execute: (
        context: {
          db: D;
          table: T;
          loggers: L;
          documentation: string | undefined;
        },
        input: v.InferOutput<S>,
      ) => R | Promise<R>,
    ) {
      async function executeQuery(
        input: v.InferInput<S>,
      ): Promise<R | Result<never, string>> {
        const parsed = v.safeParse(schema, input);
        if (!parsed.success) {
          return result.error(formatIssues(parsed.issues));
        }

        return execute(
          {
            db,
            table,
            loggers: repositoryLoggers,
            documentation,
          },
          parsed.output,
        );
      }
      return executeQuery;
    }
    return defineQuery;
  }

  function defineRepository<C extends Record<string, CustomMethod>>(
    defineQueries: (context: {
      db: D;
      table: T;
      query: typeof query;
      result: typeof result;
      loggers: L;
      documentation: string | undefined;
    }) => C & Record<Extract<keyof C, keyof typeof defaults>, never>,
  ) {
    const methods = defineQueries({
      db,
      table,
      query,
      result,
      loggers: repositoryLoggers,
      documentation,
    });

    for (const name of Object.keys(methods)) {
      if (Object.hasOwn(defaults, name)) {
        throw new Error(
          `Custom repository method conflicts with default: ${name}`,
        );
      }
    }

    return { ...defaults, ...methods };
  }
  return Object.assign(defineRepository, defaults);
}
