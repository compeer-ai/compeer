import type { ExternalResult } from "./externalResult";

type HeadersInit = [string, string][] | Record<string, string> | Headers;

export type RpcRequestOptions = {
  headers?: HeadersInit;
  signal?: AbortSignal;
};

type RpcLayer<Layer> = Layer extends (
  input: infer Input,
  ...args: never[]
) => Promise<infer Result>
  ? (
      input: Input,
      options?: RpcRequestOptions,
    ) => Promise<
      ExternalResult<
        Result extends [infer Output, null] ? Output : never,
        unknown
      >
    >
  : never;

export type RpcClient<Services> = {
  [Service in keyof Services as Service extends string ? Service : never]: {
    [
      Layer in keyof Services[Service] as Layer extends string
        ? Services[Service][Layer] extends (...args: never[]) => unknown
          ? Layer
          : never
        : never
    ]: RpcLayer<Services[Service][Layer]>;
  };
};

/**
 * Create a browser-safe client from a type-only exposed-service registry.
 * Layer inputs and outputs must be representable as JSON.
 */
export function createRpcClient<Services>({
  baseUrl,
  headers: defaultHeaders,
  fetch: fetchRequest = globalThis.fetch,
}: {
  baseUrl: URL | string;
  headers?: HeadersInit;
  fetch?: (input: URL, init: RequestInit) => Promise<Response>;
}): RpcClient<Services> {
  const base = new URL(baseUrl);
  if (!base.pathname.endsWith("/")) {
    base.pathname += "/";
  }

  function serviceProxy(service: string) {
    return new Proxy(Object.create(null), {
      get: function (_target, layer) {
        if (typeof layer !== "string" || layer === "then") {
          return undefined;
        }
        return async function (input: unknown, options?: RpcRequestOptions) {
          let response: Response;
          try {
            const url = new URL(
              `${encodeURIComponent(service)}/${encodeURIComponent(layer)}`,
              base,
            );
            const headers = new Headers(defaultHeaders);
            const requestHeaders = new Headers(options?.headers);
            requestHeaders.forEach(function (value, key) {
              headers.set(key, value);
            });
            if (!headers.has("Content-Type")) {
              headers.set("Content-Type", "application/json");
            }
            if (!headers.has("Accept")) {
              headers.set("Accept", "application/json");
            }
            response = await fetchRequest(url, {
              method: "POST",
              headers,
              body: JSON.stringify(input),
              signal: options?.signal,
            });
          } catch (error) {
            return [null, { status: null, error }];
          }

          let body: unknown;
          try {
            body = await response.json();
          } catch (error) {
            return [null, { status: response.status, error }];
          }
          if (!response.ok) {
            let error = body;
            if (body !== null && typeof body === "object" && "error" in body) {
              error = body.error;
            }
            return [null, { status: response.status, error }];
          }
          return [body, null];
        };
      },
    });
  }

  return new Proxy(Object.create(null), {
    get: function (_target, service) {
      if (typeof service !== "string" || service === "then") {
        return undefined;
      }
      return serviceProxy(service);
    },
  }) as RpcClient<Services>;
}
