import * as v from "valibot";
import { externalResult, type ExternalResult } from "./externalResult";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type HeadersInit = NonNullable<ConstructorParameters<typeof Headers>[0]>;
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
> = (M extends Method.HEAD ? { input?: never } : { input: I }) &
  (T extends "application/json" ? { output: O } : { output?: never });
type RequestFunction<
  M extends Method,
  T extends ResponseType,
  I extends Schema,
  O extends Schema,
> = M extends Method.HEAD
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
        if (method === Method.HEAD) {
          options = inputOrOptions as RequestOptions | undefined;
        }
        let value: unknown;
        if (method !== Method.HEAD && definition.input) {
          const parsedInput = v.safeParse(definition.input, inputOrOptions);
          if (!parsedInput.success) {
            return externalResult.error(parsedInput.issues);
          }
          value = parsedInput.output;
        }

        let response: Response;
        try {
          const url = new URL(path.replace(LEADING_SLASHES, ""), base);
          if (method === Method.GET) {
            appendQuery(url, value);
          }
          const hasBody = method !== Method.GET && method !== Method.HEAD;
          const headers = new Headers(options?.headers);
          if (!headers.has("Accept")) {
            headers.set("Accept", responseType);
          }
          if (!headers.has("Content-Type")) {
            headers.set("Content-Type", responseType);
          }
          let body: string | undefined;
          if (hasBody) {
            if (responseType === RequestMimeType.TEXT) {
              body = String(value);
            } else {
              body = JSON.stringify(value);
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

        async function readResponseBody(): Promise<unknown> {
          const hasEmptyBody =
            method === Method.HEAD ||
            response.status === 204 ||
            response.status === 205;
          if (hasEmptyBody) {
            return responseType === RequestMimeType.TEXT ? "" : undefined;
          }
          if (responseType === RequestMimeType.TEXT) {
            return await response.text();
          }
          return await response.json();
        }

        if (!response.ok) {
          try {
            let error = await readResponseBody();
            if (
              error !== null &&
              typeof error === "object" &&
              "error" in error
            ) {
              error = error.error;
            }
            return externalResult.errorWithStatus(response.status)(error);
          } catch (error) {
            return externalResult.errorWithStatus(response.status)(error);
          }
        }

        let body: unknown;
        try {
          body = await readResponseBody();
        } catch (error) {
          return externalResult.error(error);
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
    get: defineMethod(Method.GET),
    head: defineMethod(Method.HEAD),
    post: defineMethod(Method.POST),
    put: defineMethod(Method.PUT),
    patch: defineMethod(Method.PATCH),
    delete: defineMethod(Method.DELETE),
    options: defineMethod(Method.OPTIONS),
  };

  function defineClient<
    H extends Record<string, (...args: never[]) => unknown>,
  >(defineRequests: (helpers: { request: typeof request }) => H): H {
    return defineRequests({ request });
  }
  return defineClient;
}
