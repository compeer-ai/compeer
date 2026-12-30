import * as v from "valibot";
import { externalResult, type ExternalResult } from "./externalResult";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type SplitInput = {
  path?: Schema;
  body?: Schema;
};
type InputSchema = Schema | SplitInput | null;
type OutputSchema = Schema | undefined;
type HeadersInit = NonNullable<ConstructorParameters<typeof Headers>[0]>;
type RequestOptions = {
  headers?: HeadersInit;
  abortController?: AbortController;
};
type RequestValue<S extends InputSchema> = S extends Schema
  ? v.InferInput<S>
  : S extends SplitInput
    ? (S extends { path: infer P extends Schema }
        ? { path: v.InferInput<P> }
        : { path?: undefined }) &
        (S extends { body: infer B extends Schema }
          ? { body: v.InferInput<B> }
          : { body?: undefined })
    : never;
type ResponseValue<S extends OutputSchema> = S extends Schema
  ? v.InferOutput<S>
  : undefined;
type RequestFunction<
  I extends InputSchema,
  O extends OutputSchema,
> = I extends null
  ? (
      options?: RequestOptions,
    ) => Promise<ExternalResult<ResponseValue<O>, unknown>>
  : (
      input: RequestValue<I>,
      options?: RequestOptions,
    ) => Promise<ExternalResult<ResponseValue<O>, unknown>>;

export enum RequestMimeType {
  JSON = "application/json",
  TEXT = "text/plain",
}

enum Method {
  GET = "GET",
  HEAD = "HEAD",
  POST = "POST",
  PUT = "PUT",
  PATCH = "PATCH",
  DELETE = "DELETE",
  OPTIONS = "OPTIONS",
}

const QUERY_VALUE_SCHEMA = v.union([v.string(), v.number(), v.boolean()]);
const LEADING_SLASHES = /^\/+/;
const PATH_PARAMETER = /:([A-Za-z0-9_]+)/g;
const BRACED_PATH_PARAMETER = /\{([A-Za-z0-9_]+)\}/g;

function isSplitInput(value: unknown): value is SplitInput {
  if (value === null || typeof value !== "object" || "type" in value) {
    return false;
  }
  return Object.keys(value).every(function (key) {
    return key === "path" || key === "body";
  });
}

function schemaMimeType(schema: Schema): RequestMimeType {
  if (schema.type === "string") {
    return RequestMimeType.TEXT;
  }
  if (
    [
      "object",
      "loose_object",
      "strict_object",
      "object_with_rest",
      "array",
    ].includes(schema.type)
  ) {
    return RequestMimeType.JSON;
  }
  throw new TypeError(`Unsupported client schema type: ${schema.type}`);
}

function appendQuery(url: URL, value: unknown) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("GET input must be an object");
  }
  for (const [key, entry] of Object.entries(value)) {
    const entries = Array.isArray(entry) ? entry : [entry];
    for (const item of entries) {
      if (item !== undefined && item !== null) {
        if (!v.is(QUERY_VALUE_SCHEMA, item)) {
          throw new TypeError(`Invalid query value for ${key}`);
        }
        url.searchParams.append(key, String(item));
      }
    }
  }
}

function resolvePath(
  template: string,
  parameters: Record<string, unknown> | undefined,
): string {
  if (parameters === undefined) {
    return template;
  }
  function replaceParameter(key: string): string {
    if (!Object.hasOwn(parameters!, key)) {
      throw new TypeError(`Missing path parameter: ${key}`);
    }
    const value = parameters![key];
    if (value === null || value === undefined) {
      throw new TypeError(`Missing path parameter: ${key}`);
    }
    return encodeURIComponent(String(value));
  }
  return template
    .replace(PATH_PARAMETER, function (_match, key: string) {
      return replaceParameter(key);
    })
    .replace(BRACED_PATH_PARAMETER, function (_match, key: string) {
      return replaceParameter(key);
    });
}

export function createClient({ baseUrl }: { baseUrl: URL }) {
  const base = new URL(baseUrl);
  if (!base.pathname.endsWith("/")) {
    base.pathname += "/";
  }

  function defineMethod<M extends Method>(method: M) {
    function defineRequest<
      I extends InputSchema,
      O extends OutputSchema = undefined,
    >(definition: {
      path: string;
      input: M extends Method.HEAD ? null : I;
      output?: O;
    }): RequestFunction<M extends Method.HEAD ? null : I, O> {
      const outputType =
        definition.output === undefined ||
        (definition.output as Schema | undefined)?.type === "undefined"
          ? null
          : schemaMimeType(definition.output as Schema);
      async function executeRequest(
        inputOrOptions?: unknown,
        requestOptions?: RequestOptions,
      ): Promise<ExternalResult<unknown, unknown>> {
        let options = requestOptions;
        let pathParameters: Record<string, unknown> | undefined;
        let bodyValue: unknown;
        let bodySchema: Schema | null = null;
        if (definition.input === null) {
          options = inputOrOptions as RequestOptions | undefined;
        } else if (isSplitInput(definition.input)) {
          const splitInput = inputOrOptions as
            { path?: unknown; body?: unknown } | undefined;
          if (definition.input.path !== undefined) {
            const parsedPath = v.safeParse(
              definition.input.path,
              splitInput?.path,
            );
            if (!parsedPath.success) {
              return externalResult.error(parsedPath.issues);
            }
            if (
              parsedPath.output === null ||
              typeof parsedPath.output !== "object" ||
              Array.isArray(parsedPath.output)
            ) {
              return externalResult.error(
                new TypeError("Path input must be an object"),
              );
            }
            pathParameters = parsedPath.output as Record<string, unknown>;
          }
          if (definition.input.body !== undefined) {
            const parsedBody = v.safeParse(
              definition.input.body,
              splitInput?.body,
            );
            if (!parsedBody.success) {
              return externalResult.error(parsedBody.issues);
            }
            bodyValue = parsedBody.output;
            bodySchema = definition.input.body;
          }
        } else {
          const parsed = v.safeParse(definition.input, inputOrOptions);
          if (!parsed.success) {
            return externalResult.error(parsed.issues);
          }
          bodyValue = parsed.output;
          bodySchema = definition.input;
        }
        let inputType: RequestMimeType | null = null;
        if (bodySchema !== null) {
          inputType = schemaMimeType(bodySchema);
        }
        let response: Response;
        try {
          const url = new URL(
            resolvePath(definition.path, pathParameters).replace(
              LEADING_SLASHES,
              "",
            ),
            base,
          );
          if (method === Method.GET && bodyValue !== undefined) {
            appendQuery(url, bodyValue);
          }
          const headers = new Headers(options?.headers);
          if (outputType !== null && !headers.has("Accept")) {
            headers.set("Accept", outputType);
          }
          const hasBody =
            method !== Method.GET &&
            method !== Method.HEAD &&
            inputType !== null;
          if (hasBody && inputType !== null && !headers.has("Content-Type")) {
            headers.set("Content-Type", inputType);
          }
          let body: string | undefined;
          if (hasBody) {
            if (inputType === RequestMimeType.TEXT) {
              body = String(bodyValue);
            } else {
              body = JSON.stringify(bodyValue);
            }
          }
          response = await globalThis.fetch(url, {
            method,
            headers,
            body,
            signal: options?.abortController?.signal,
          });
        } catch (error) {
          return externalResult.error(error);
        }
        if (!response.ok) {
          return externalResult.errorWithStatus(response.status)(
            `Body yielied for a ${response.status} status code`,
          );
        }
        if (definition.output == null) {
          return externalResult.ok(undefined);
        }
        let body: unknown;
        try {
          if (
            outputType === null ||
            method === Method.HEAD ||
            response.status === 204 ||
            response.status === 205
          ) {
            body = outputType === RequestMimeType.TEXT ? "" : undefined;
          } else if (outputType === RequestMimeType.TEXT) {
            body = await response.text();
          } else {
            body = await response.json();
          }
        } catch (error) {
          return externalResult.errorWithStatus(response.status)(error);
        }
        const parsed = v.safeParse(definition.output as Schema, body);
        if (!parsed.success) {
          return externalResult.errorWithStatus(response.status)(parsed.issues);
        }
        return externalResult.ok(parsed.output);
      }
      return executeRequest as RequestFunction<
        M extends Method.HEAD ? null : I,
        O
      >;
    }
    return defineRequest;
  }
  const request = {
    get: defineMethod(Method.GET),
    head: defineMethod(Method.HEAD),
    post: defineMethod(Method.POST),
    put: defineMethod(Method.PUT),
    patch: defineMethod(Method.PATCH),
    delete: defineMethod(Method.DELETE),
    options: defineMethod(Method.OPTIONS),
  };
  return function defineClient<
    H extends Record<string, (...args: never[]) => unknown>,
  >(defineRequests: (helpers: { request: typeof request }) => H): H {
    return defineRequests({ request });
  };
}
