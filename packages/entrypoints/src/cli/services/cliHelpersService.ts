import { createService } from "@compeer-ai/framework";
import * as v from "valibot";
import type { ServiceInfo } from "../types";
import { cliArgsService } from "./cliArgsService";
import { cliFormatService } from "./cliFormatService";
import { cliOptionService } from "./cliOptionService";

export const cliHelpersService = createService({
  services: { cliArgsService, cliFormatService, cliOptionService },
})(function ({ layer, result }) {
  return {
    findService: layer({
      input: v.object({ name: v.string(), serviceInfos: v.unknown() }),
    })(function ({ name, serviceInfos }) {
      const infos = serviceInfos as ServiceInfo[];
      const service = infos.find(function (info) {
        return info.name === name;
      });
      if (service === undefined) {
        return result.error(`unknown command '${name}'`);
      }
      return result.ok(service);
    }),
    findLayer: layer({
      input: v.object({
        serviceName: v.string(),
        layerName: v.string(),
        serviceInfos: v.unknown(),
      }),
    })(function ({ serviceName, layerName, serviceInfos }) {
      const infos = serviceInfos as ServiceInfo[];
      const service = infos.find(function (info) {
        return info.name === serviceName;
      });
      if (service === undefined) {
        return result.error(`unknown command '${serviceName}'`);
      }
      const layerInfo = service.layers.find(function (info) {
        return info.name === layerName;
      });
      if (layerInfo === undefined) {
        return result.error(`unknown command '${layerName}'`);
      }
      return result.ok({ service, layer: layerInfo });
    }),
    createHelp: layer({
      input: v.object({
        programName: v.string(),
        serviceName: v.optional(v.string()),
        layerName: v.optional(v.string()),
        serviceInfos: v.unknown(),
      }),
    })(async function (
      { programName, serviceName, layerName, serviceInfos },
      { services },
    ) {
      const infos = serviceInfos as ServiceInfo[];
      if (serviceName === undefined) {
        const [text] = await services.cliFormatService.createRootHelp({
          programName,
          services: infos,
        });
        if (text === null) {
          return result.error("failed to create help");
        }
        return result.ok(text);
      }
      const service = infos.find(function (info) {
        return info.name === serviceName;
      });
      if (service === undefined) {
        return result.error(`unknown command '${serviceName}'`);
      }
      if (layerName === undefined) {
        const [text] = await services.cliFormatService.createServiceHelp({
          programName,
          service,
        });
        if (text === null) {
          return result.error("failed to create help");
        }
        return result.ok(text);
      }
      const layerInfo = service.layers.find(function (info) {
        return info.name === layerName;
      });
      if (layerInfo === undefined) {
        return result.error(`unknown command '${layerName}'`);
      }
      const [text] = await services.cliFormatService.createLayerHelp({
        programName,
        service,
        layer: layerInfo,
      });
      if (text === null) {
        return result.error("failed to create help");
      }
      return result.ok(text);
    }),
    parseLayerInput: layer({
      input: v.object({
        serviceName: v.string(),
        layerName: v.string(),
        args: v.array(v.string()),
        serviceInfos: v.unknown(),
      }),
    })(async function (
      { serviceName, layerName, args, serviceInfos },
      { services },
    ) {
      const infos = serviceInfos as ServiceInfo[];
      const service = infos.find(function (info) {
        return info.name === serviceName;
      });
      if (service === undefined) {
        return result.error(`unknown command '${serviceName}'`);
      }
      const layerInfo = service.layers.find(function (info) {
        return info.name === layerName;
      });
      if (layerInfo === undefined) {
        return result.error(`unknown command '${layerName}'`);
      }
      const input: Record<string, unknown> = {};
      const provided = new Set<string>();
      let index = 0;
      let stopOptions = false;
      while (index < args.length) {
        const token = args[index];
        index++;
        if (token === undefined) {
          break;
        }
        if (stopOptions) {
          return result.error(`unexpected argument '${token}'`);
        }
        if (token === "--") {
          stopOptions = true;
          continue;
        }
        const [tokenIsHelp] = await services.cliArgsService.isHelpFlag({
          value: token,
        });
        if (tokenIsHelp === true) {
          return result.ok({});
        }
        if (!token.startsWith("-")) {
          return result.error(`unexpected argument '${token}'`);
        }
        if (!token.startsWith("--")) {
          return result.error(`unknown option '${token}'`);
        }
        const equalsIndex = token.indexOf("=");
        let name = token.slice(2);
        let inlineValue: string | undefined;
        if (equalsIndex !== -1) {
          name = token.slice(2, equalsIndex);
          inlineValue = token.slice(equalsIndex + 1);
        }
        let negated = false;
        if (name.startsWith("no-")) {
          const positiveFlag = name.slice(3);
          const [positiveOption] = await services.cliOptionService.findOption({
            layer: layerInfo,
            flag: positiveFlag,
          });
          if (positiveOption?.schema.type === "boolean") {
            name = positiveFlag;
            negated = true;
          }
        }
        const [option, optionError] =
          await services.cliOptionService.findOption({
            layer: layerInfo,
            flag: name,
          });
        if (optionError !== null) {
          return result.error("failed to find option");
        }
        if (option === null) {
          return result.error(`unknown option '${token}'`);
        }
        let value: string | boolean;
        if (option.schema.type === "boolean") {
          if (negated) {
            if (inlineValue !== undefined) {
              return result.error(
                `option '--no-${option.flag}' does not take a value`,
              );
            }
            value = false;
          } else if (inlineValue !== undefined) {
            value = inlineValue;
          } else {
            const next = args[index];
            if (next === "true" || next === "false") {
              index++;
              value = next;
            } else {
              value = true;
            }
          }
        } else if (inlineValue !== undefined) {
          value = inlineValue;
        } else {
          const next = args[index];
          if (next === undefined || next === "--") {
            return result.error(`option '--${option.flag}' argument missing`);
          }
          const [nextIsHelp] = await services.cliArgsService.isHelpFlag({
            value: next,
          });
          if (nextIsHelp === true) {
            return result.error(`option '--${option.flag}' argument missing`);
          }
          if (next.startsWith("--")) {
            const [nextOption] = await services.cliOptionService.findOption({
              layer: layerInfo,
              flag: next.slice(2),
            });
            if (nextOption !== null) {
              return result.error(`option '--${option.flag}' argument missing`);
            }
          }
          index++;
          value = next;
        }
        const [parsedValue, parseError] =
          await services.cliOptionService.parseOption({
            value,
            schema: option.schema,
          });
        if (parseError !== null) {
          const [message] = await services.cliFormatService.toErrorMessage({
            error: parseError,
          });
          return result.error(
            `invalid value for '--${option.flag}': ${message ?? "unknown error"}`,
          );
        }
        input[option.key] = parsedValue;
        provided.add(option.key);
      }
      for (const option of layerInfo.options) {
        if (option.required && !provided.has(option.key)) {
          return result.error(
            `required option '${option.usage}' not specified`,
          );
        }
      }
      return result.ok(input);
    }),
  };
});
