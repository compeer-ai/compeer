import * as v from "valibot";
import { externalResult, type ExternalResult } from "./externalResult";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type HeadersInit = NonNullable<ConstructorParameters<typeof Headers>[0]>;
type Method = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS";
export enum RequestMimeType {
  JSON = "application/json",
  TEXT = "text/plain",
}

type ResponseType = `${RequestMimeType}`;
type RequestOptions = {
  headers?: HeadersInit;
  abortController?: AbortController;
};
type RequestDefinition<
  M extends Method,
  T extends ResponseType,
  I extends Schema,
  O extends Schema,
> = (M extends "HEAD" ? { input?: never } : { input: I }) &
  (T extends "application/json" ? { output: O } : { output?: never });
type RequestFunction<
  M extends Method,
  T extends ResponseType,
  I extends Schema,
  O extends Schema,
> = M extends "HEAD"
  ? (
      options?: RequestOptions,
    ) => Promise<
      ExternalResult<
        T extends "text/plain" ? string : v.InferOutput<O>,
        unknown
      >
    >
  : (
      input: v.InferInput<I>,
      options?: RequestOptions,
    ) => Promise<
      ExternalResult<
        T extends "text/plain" ? string : v.InferOutput<O>,
        unknown
      >
    >;

const QUERY_VALUE_SCHEMA = v.union([v.string(), v.number(), v.boolean()]);
const LEADING_SLASHES = /^\/+/;

function appendQuery(url: URL, value: unknown) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("GET input must be an object");
  }
  for (const [key, entry] of Object.entries(value)) {
    const entries = Array.isArray(entry) ? entry : [entry];
    for (const item of entries) {
      if (item === undefined || item === null) {
        continue;
      }
      if (!v.is(QUERY_VALUE_SCHEMA, item)) {
        throw new TypeError(`Invalid query value for ${key}`);
      }
      url.searchParams.append(key, String(item));
    }
  }
}

export function createClient({ baseUrl }: { baseUrl: URL }) {
  const base = new URL(baseUrl);
  if (!base.pathname.endsWith("/")) {
    base.pathname += "/";
  }

  function buildRequest<M extends Method, T extends ResponseType>(
    method: M,
    path: string,
    responseType: T,
  ) {
    function defineRequest<I extends Schema, O extends Schema>(
      definition: RequestDefinition<M, T, I, O>,
    ): RequestFunction<M, T, I, O> {
      async function executeRequest(
        inputOrOptions?: v.InferInput<I> | RequestOptions,
        requestOptions?: RequestOptions,
      ): Promise<ExternalResult<unknown, unknown>> {
        let options = requestOptions;
        if (method === "HEAD") {
          options = inputOrOptions as RequestOptions | undefined;
        }
        let value: unknown;
        if (method !== "HEAD" && definition.input) {
          const parsedInput = v.safeParse(definition.input, inputOrOptions);
          if (!parsedInput.success) {
            return externalResult.error(parsedInput.issues);
          }
          value = parsedInput.output;
        }

        let response: Response;
        try {
          const url = new URL(path.replace(LEADING_SLASHES, ""), base);
          if (method === "GET") {
            appendQuery(url, value);
          }
          const hasBody = method !== "GET" && method !== "HEAD";
          const headers = new Headers(options?.headers);
          if (!headers.has("Accept")) {
            headers.set("Accept", responseType);
          }
          if (hasBody && !headers.has("Content-Type")) {
            headers.set("Content-Type", RequestMimeType.JSON);
          }
          response = await globalThis.fetch(url, {
            method,
            headers,
            ...(hasBody ? { body: JSON.stringify(value) } : {}),
            signal: options?.abortController?.signal,
          });
        } catch (error) {
          return externalResult.error(error);
        }

        let body: unknown;
        try {
          const hasEmptyBody =
            method === "HEAD" ||
            response.status === 204 ||
            response.status === 205;
          if (hasEmptyBody) {
            body = responseType === RequestMimeType.TEXT ? "" : undefined;
          } else if (responseType === RequestMimeType.TEXT) {
            body = await response.text();
          } else {
            body = await response.json();
          }
        } catch (error) {
          if (!response.ok) {
            return externalResult.errorWithStatus(response.status)(error);
          }
          return externalResult.error(error);
        }

        if (!response.ok) {
          let error = body;
          if (body !== null && typeof body === "object" && "error" in body) {
            error = body.error;
          }
          return externalResult.errorWithStatus(response.status)(error);
        }
        if (responseType === RequestMimeType.TEXT) {
          return externalResult.ok(body);
        }
        const parsedOutput = v.safeParse(definition.output as O, body);
        if (!parsedOutput.success) {
          return externalResult.error(parsedOutput.issues);
        }
        return externalResult.ok(parsedOutput.output);
      }
      return executeRequest as RequestFunction<M, T, I, O>;
    }
    return defineRequest;
  }

  function defineMethod<M extends Method>(method: M) {
    function defineEndpoint<T extends ResponseType>(
      path: string,
      responseType: T,
    ) {
      return buildRequest(method, path, responseType);
    }
    return defineEndpoint;
  }

  const request = {
    get: defineMethod("GET"),
    head: defineMethod("HEAD"),
    post: defineMethod("POST"),
    put: defineMethod("PUT"),
    patch: defineMethod("PATCH"),
    delete: defineMethod("DELETE"),
    options: defineMethod("OPTIONS"),
  };

  function defineClient<
    H extends Record<string, (...args: never[]) => unknown>,
  >(defineRequests: (helpers: { request: typeof request }) => H): H {
    return defineRequests({ request });
  }
  return defineClient;
}
