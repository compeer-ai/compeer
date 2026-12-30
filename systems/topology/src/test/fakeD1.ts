import { Database } from "bun:sqlite";

export class FakeD1PreparedStatement {
  private database: Database;
  private query: string;
  private params: unknown[];

  constructor(database: Database, query: string, params: unknown[] = []) {
    this.database = database;
    this.query = query;
    this.params = params;
  }

  bind(...params: unknown[]): FakeD1PreparedStatement {
    return new FakeD1PreparedStatement(this.database, this.query, params);
  }

  async all(): Promise<{
    results: Record<string, unknown>[];
    success: boolean;
    meta: Record<string, unknown>;
  }> {
    const statement = this.database.prepare(this.query);
    const results = statement.all(...(this.params as never[])) as Record<
      string,
      unknown
    >[];
    return { results, success: true, meta: {} };
  }

  async raw(): Promise<unknown[][]> {
    const statement = this.database.prepare(this.query);
    return statement.values(...(this.params as never[])) as unknown[][];
  }

  async run(): Promise<{
    results: unknown[];
    success: boolean;
    meta: Record<string, unknown>;
  }> {
    const statement = this.database.prepare(this.query);
    const result = statement.run(...(this.params as never[]));
    return {
      results: [],
      success: true,
      meta: {
        changes: result.changes,
        last_row_id: result.lastInsertRowid,
      },
    };
  }
}

export class FakeD1Database {
  readonly sqlite: Database;

  constructor() {
    this.sqlite = new Database(":memory:");
  }

  prepare(query: string): FakeD1PreparedStatement {
    return new FakeD1PreparedStatement(this.sqlite, query);
  }

  exec(sql: string): void {
    this.sqlite.exec(sql);
  }
}
