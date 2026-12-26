import * as v from "valibot";
import { externalResult, type ExternalResult } from "./externalResult";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type HeadersInit = NonNullable<ConstructorParameters<typeof Headers>[0]>;
type RequestOptions = {
  headers?: HeadersInit;
  abortController?: AbortController;
};
type RequestSchema = Schema | null;
type RequestValue<S extends RequestSchema> = S extends Schema
  ? v.InferInput<S>
  : never;
type ResponseValue<S extends RequestSchema | undefined> = S extends Schema
  ? v.InferOutput<S>
  : undefined;
type RequestFunction<
  I extends RequestSchema,
  O extends RequestSchema | undefined,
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

function schemaMimeType(schema: RequestSchema): RequestMimeType | null {
  if (schema === null) {
    return null;
  }
  if (schema.type === "string") {
    return RequestMimeType.TEXT;
  }
  if (
    ["object", "loose_object", "strict_object", "object_with_rest"].includes(
      schema.type,
    )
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

export function createClient({ baseUrl }: { baseUrl: URL }) {
  const base = new URL(baseUrl);
  if (!base.pathname.endsWith("/")) {
    base.pathname += "/";
  }

  function defineMethod<M extends Method>(method: M) {
    function defineRequest<
      I extends RequestSchema,
      O extends RequestSchema | undefined = undefined,
    >(definition: {
      path: string;
      input: M extends Method.HEAD ? null : I;
      output?: O;
    }): RequestFunction<M extends Method.HEAD ? null : I, O> {
      const inputType = schemaMimeType(definition.input);
      const outputType =
        definition.output === undefined ||
        definition.output?.type === "undefined"
          ? null
          : schemaMimeType(definition.output);
      async function executeRequest(
        inputOrOptions?: unknown,
        requestOptions?: RequestOptions,
      ): Promise<ExternalResult<unknown, unknown>> {
        let options = requestOptions;
        if (definition.input === null) {
          options = inputOrOptions as RequestOptions | undefined;
        }
        let value: unknown;
        if (definition.input !== null) {
          const parsed = v.safeParse(definition.input, inputOrOptions);
          if (!parsed.success) {
            return externalResult.error(parsed.issues);
          }
          value = parsed.output;
        }
        let response: Response;
        try {
          const url = new URL(
            definition.path.replace(LEADING_SLASHES, ""),
            base,
          );
          if (method === Method.GET && definition.input !== null) {
            appendQuery(url, value);
          }
          const headers = new Headers(options?.headers);
          if (outputType !== null && !headers.has("Accept")) {
            headers.set("Accept", outputType);
          }
          const hasBody =
            method !== Method.GET &&
            method !== Method.HEAD &&
            inputType !== null;
          if (hasBody && !headers.has("Content-Type")) {
            headers.set("Content-Type", inputType);
          }
          let body: string | undefined;
          if (hasBody) {
            if (inputType === RequestMimeType.TEXT) {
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
        const parsed = v.safeParse(definition.output, body);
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
