import type * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import type { Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export const serviceInterfaceLayer = Symbol.for(
  "@compeer-ai/core/serviceInterfaceLayer",
);
export const serviceInterfaceLayers = Symbol.for(
  "@compeer-ai/core/serviceInterfaceLayers",
);

export type ServiceInterfaceLayerMetadata = {
  input: ObjectSchema;
  output: Schema | undefined;
  documentation: string | undefined;
};

export type ServiceInterfaceLayer<
  I extends ObjectSchema = ObjectSchema,
  O extends Schema | undefined = Schema | undefined,
> = {
  readonly [serviceInterfaceLayer]: {
    input: I;
    output: O;
  };
  readonly documentation: string | undefined;
};

export type ServiceInterface = {
  readonly [serviceInterfaceLayers]: Record<
    string,
    ServiceInterfaceLayerMetadata
  >;
};

export type ServiceInterfaceService<D extends ServiceInterface> = {
  [K in Extract<keyof D, string>]: D[K] extends ServiceInterfaceLayer<
    infer I,
    infer O
  >
    ? O extends Schema
      ? (
          input: v.InferInput<I>,
          context?: unknown,
        ) =>
          | Result<v.InferOutput<O>, unknown>
          | Promise<Result<v.InferOutput<O>, unknown>>
      : (
          input: v.InferInput<I>,
          context?: unknown,
        ) => Result<unknown, unknown> | Promise<Result<unknown, unknown>>
    : never;
};

export type MissingServiceInterfaceLayers<I extends ServiceInterface, H> = {
  [K in Exclude<Extract<keyof I, string>, keyof H>]: "Missing interface layer";
};

export function createInterface({
  documentation,
}: {
  documentation?: string;
} = {}) {
  function layer<
    I extends ObjectSchema,
    O extends Schema | undefined = undefined,
  >({
    input,
    output,
    documentation: layerDocumentation = documentation,
  }: {
    input: I;
    output?: O;
    documentation?: string;
  }): ServiceInterfaceLayer<I, O> {
    const descriptor: ServiceInterfaceLayer<I, O> = {
      [serviceInterfaceLayer]: { input, output: output as O },
      documentation: layerDocumentation,
    };
    return descriptor;
  }

  function defineInterface<
    L extends Record<
      string,
      ServiceInterfaceLayer<ObjectSchema, Schema | undefined>
    >,
  >(
    defineLayers: (helpers: {
      layer: typeof layer;
      documentation: string | undefined;
    }) => L,
  ): L & ServiceInterface {
    const defined = defineLayers({ layer, documentation });
    const metadata: Record<string, ServiceInterfaceLayerMetadata> = {};
    for (const [name, descriptor] of Object.entries(defined)) {
      const value = descriptor[serviceInterfaceLayer];
      metadata[name] = {
        input: value.input,
        output: value.output,
        documentation: descriptor.documentation,
      };
    }
    Object.defineProperty(defined, serviceInterfaceLayers, {
      value: metadata,
    });
    return defined as L & ServiceInterface;
  }
  return defineInterface;
}
