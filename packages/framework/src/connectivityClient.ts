import { externalResult, type ExternalResult } from "./externalResult";

type HeadersInit = [string, string][] | Record<string, string> | Headers;

export type ConnectivityRequestOptions = {
  headers?: HeadersInit;
  signal?: AbortSignal;
};

type ConnectivityLayer<Layer> = Layer extends (
  input: infer Input,
  ...args: never[]
) => Promise<infer Result>
  ? (
      input: Input,
      options?: ConnectivityRequestOptions,
    ) => Promise<
      ExternalResult<
        Result extends [infer Output, null] ? Output : never,
        unknown
      >
    >
  : never;

export type ConnectivityClient<Services> = {
  [Service in keyof Services as Service extends string ? Service : never]: {
    [
      Layer in keyof Services[Service] as Layer extends string
        ? Services[Service][Layer] extends (...args: never[]) => unknown
          ? Layer
          : never
        : never
    ]: ConnectivityLayer<Services[Service][Layer]>;
  };
};

/**
 * Create a browser-safe client from a type-only exposed-service registry.
 * Layer inputs and outputs must be representable as JSON.
 */
export function createConnectivityClient<Services>({
  baseUrl,
  headers: defaultHeaders,
  fetch: fetchRequest = globalThis.fetch,
}: {
  baseUrl: URL | string;
  headers?: HeadersInit;
  fetch?: (input: URL, init: RequestInit) => Promise<Response>;
}): ConnectivityClient<Services> {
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
        return async function (
          input: unknown,
          options?: ConnectivityRequestOptions,
        ) {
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
            return externalResult.error(error);
          }

          let body: unknown;
          try {
            body = await response.json();
          } catch (error) {
            return externalResult.errorWithStatus(response.status)(error);
          }
          if (!response.ok) {
            let error = body;
            if (body !== null && typeof body === "object" && "error" in body) {
              error = body.error;
            }
            return externalResult.errorWithStatus(response.status)(error);
          }
          return externalResult.ok(body);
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
  }) as ConnectivityClient<Services>;
}
