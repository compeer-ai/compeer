import type * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import type { Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export const servicesInterfaceLayer = Symbol("servicesInterfaceLayer");
export const servicesInterfaceLayers = Symbol("servicesInterfaceLayers");

export type ServicesInterfaceLayerMetadata = {
  input: ObjectSchema;
  output: Schema | undefined;
  documentation: string | undefined;
};

export type ServicesInterfaceLayer<
  I extends ObjectSchema = ObjectSchema,
  O extends Schema | undefined = Schema | undefined,
> = {
  readonly [servicesInterfaceLayer]: {
    input: I;
    output: O;
  };
  readonly documentation: string | undefined;
};

export type ServicesInterface = {
  readonly [servicesInterfaceLayers]: Record<
    string,
    ServicesInterfaceLayerMetadata
  >;
};

export type ServicesInterfaceService<D extends ServicesInterface> = {
  [K in Extract<keyof D, string>]: D[K] extends ServicesInterfaceLayer<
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

export type MissingServicesInterfaceLayers<I extends ServicesInterface, H> = {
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
  }): ServicesInterfaceLayer<I, O> {
    const descriptor: ServicesInterfaceLayer<I, O> = {
      [servicesInterfaceLayer]: { input, output: output as O },
      documentation: layerDocumentation,
    };
    return descriptor;
  }

  function defineInterface<
    L extends Record<
      string,
      ServicesInterfaceLayer<ObjectSchema, Schema | undefined>
    >,
  >(
    defineLayers: (helpers: {
      layer: typeof layer;
      documentation: string | undefined;
    }) => L,
  ): L & ServicesInterface {
    const defined = defineLayers({ layer, documentation });
    const metadata: Record<string, ServicesInterfaceLayerMetadata> = {};
    for (const [name, descriptor] of Object.entries(defined)) {
      const value = descriptor[servicesInterfaceLayer];
      metadata[name] = {
        input: value.input,
        output: value.output,
        documentation: descriptor.documentation,
      };
    }
    Object.defineProperty(defined, servicesInterfaceLayers, {
      value: metadata,
    });
    return defined as L & ServicesInterface;
  }
  return defineInterface;
}
