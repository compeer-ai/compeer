import { createService } from "@compeer-ai/core/service";
import * as v from "valibot";
import type { JsonSchema, LayerInfo } from "../types";

export const cliOptionService = createService()(function ({ layer, result }) {
  return {
    findOption: layer({
      input: v.object({ layer: v.unknown(), flag: v.string() }),
    })(function ({ layer: layerInfo, flag }) {
      const info = layerInfo as LayerInfo;
      const option = info.options.find(function (candidate) {
        return candidate.flag === flag;
      });
      return result.ok(option ?? null);
    }),
    parseOption: layer({
      input: v.object({
        value: v.union([v.string(), v.boolean()]),
        schema: v.unknown(),
      }),
    })(function ({ value, schema }) {
      const jsonSchema = schema as JsonSchema;
      if (jsonSchema.type === "string") {
        return result.ok(value);
      }
      if (jsonSchema.type === "boolean") {
        if (value === true || value === "true") {
          return result.ok(true);
        }
        if (value === false || value === "false") {
          return result.ok(false);
        }
        return result.error("expected true or false.");
      }
      if (jsonSchema.type === "number" || jsonSchema.type === "integer") {
        if (
          typeof value !== "string" ||
          value.trim() === "" ||
          !Number.isFinite(Number(value))
        ) {
          return result.error("expected a number.");
        }
        return result.ok(Number(value));
      }
      try {
        return result.ok(JSON.parse(String(value)));
      } catch {
        return result.error("expected a JSON value.");
      }
    }),
  };
});
