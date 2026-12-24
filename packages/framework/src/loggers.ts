import * as v from "valibot";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
export type LogLevel = "error" | "warning" | "info";
type Logger = { level: LogLevel };
type GroupedLoggers<L extends Record<string, Logger>> = {
  [Level in LogLevel]: {
    [Name in keyof L as L[Name]["level"] extends Level ? Name : never]: L[Name];
  };
};

function createLogger<S extends Schema, Level extends LogLevel, R>(
  input: S,
  level: Level,
  handler: (value: v.InferOutput<S>) => R,
) {
  function executeLogger(value: v.InferInput<S>): R {
    return handler(v.parse(input, value));
  }
  executeLogger.level = level;
  return executeLogger;
}

function withLevel<Level extends LogLevel>(level: Level) {
  function withSchema<S extends Schema>({ input }: { input: S }) {
    function defineLogger<R>(handler: (value: v.InferOutput<S>) => R) {
      return createLogger(input, level, handler);
    }
    return defineLogger;
  }
  return withSchema;
}

const logger = {
  info: withLevel("info"),
  warning: withLevel("warning"),
  error: withLevel("error"),
};

export function createLoggers() {
  function defineLoggers<L extends Record<string, Logger>>(
    define: (helpers: { logger: typeof logger }) => L,
  ): GroupedLoggers<L> {
    const defined = define({ logger });
    const grouped: Record<LogLevel, Record<string, Logger>> = {
      info: {},
      warning: {},
      error: {},
    };
    for (const [name, entry] of Object.entries(defined)) {
      grouped[entry.level] = { ...grouped[entry.level], [name]: entry };
    }
    return grouped as GroupedLoggers<L>;
  }
  return defineLoggers;
}
