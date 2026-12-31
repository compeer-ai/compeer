import * as v from "valibot";
import { documentation as documentationSymbol } from "@compeer-ai/core/documentation";
import type { ExposedResult } from "@compeer-ai/core/exposed-result";
import { layerSchemas } from "@compeer-ai/core/exposed-service";

export type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export type Layer = ((
  input: never,
  context: never,
) => Promise<ExposedResult<unknown, unknown>>) & {
  [layerSchemas]: { input: Schema; output: Schema };
} & {
  [documentationSymbol]?: string;
};

export type ExposedService = Record<string, Layer> & {
  [documentationSymbol]?: string;
};

export type JsonSchema = {
  type?: string | string[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  description?: string;
  default?: unknown;
};

export type ValibotSchemaShape = {
  type: string;
  wrapped?: ValibotSchemaShape;
  item?: ValibotSchemaShape;
  pipe?: ValibotSchemaShape[];
};

export type OptionInfo = {
  key: string;
  flag: string;
  usage: string;
  description: string | undefined;
  required: boolean;
  defaultValue: unknown;
  type: string | undefined;
  schema: JsonSchema;
};

export type LayerInfo = {
  name: string;
  layer: Layer;
  description: string | undefined;
  options: OptionInfo[];
};

export type ServiceInfo = {
  name: string;
  description: string | undefined;
  layers: LayerInfo[];
};
