import type * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import type { Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export const interfaceLayer = Symbol("interfaceLayer");
export const interfaceLayers = Symbol("interfaceLayers");

export type InterfaceLayerMetadata = {
  input: ObjectSchema;
  output: Schema | undefined;
  documentation: string | undefined;
};

export type InterfaceLayer<
  I extends ObjectSchema = ObjectSchema,
  O extends Schema | undefined = Schema | undefined,
> = {
  readonly [interfaceLayer]: {
    input: I;
    output: O;
  };
  readonly documentation: string | undefined;
};

export type InterfaceDefinition = {
  readonly [interfaceLayers]: Record<string, InterfaceLayerMetadata>;
};

export type InterfaceService<D extends InterfaceDefinition> = {
  [K in Extract<keyof D, string>]: D[K] extends InterfaceLayer<infer I, infer O>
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

export type MissingInterfaceLayers<I extends InterfaceDefinition, H> = {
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
  }): InterfaceLayer<I, O> {
    const descriptor: InterfaceLayer<I, O> = {
      [interfaceLayer]: { input, output: output as O },
      documentation: layerDocumentation,
    };
    return descriptor;
  }

  function defineInterface<
    L extends Record<string, InterfaceLayer<ObjectSchema, Schema | undefined>>,
  >(
    defineLayers: (helpers: {
      layer: typeof layer;
      documentation: string | undefined;
    }) => L,
  ): L & InterfaceDefinition {
    const defined = defineLayers({ layer, documentation });
    const metadata: Record<string, InterfaceLayerMetadata> = {};
    for (const [name, descriptor] of Object.entries(defined)) {
      const value = descriptor[interfaceLayer];
      metadata[name] = {
        input: value.input,
        output: value.output,
        documentation: descriptor.documentation,
      };
    }
    Object.defineProperty(defined, interfaceLayers, {
      value: metadata,
    });
    return defined as L & InterfaceDefinition;
  }
  return defineInterface;
}

export function getInterfaceLayers(
  definition: InterfaceDefinition,
): Record<string, InterfaceLayerMetadata> {
  return definition[interfaceLayers];
}
