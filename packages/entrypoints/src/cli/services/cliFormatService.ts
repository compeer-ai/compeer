import { createService } from "@compeer-ai/core/service";
import * as v from "valibot";
import type { LayerInfo, ServiceInfo } from "../types";

export const cliFormatService = createService()(function ({ layer, result }) {
  const formatCommandLines = layer({
    input: v.array(
      v.object({ name: v.string(), description: v.optional(v.string()) }),
    ),
  })(function (commands) {
    const width = Math.max(
      "help [command]".length,
      ...commands.map(function (command) {
        return command.name.length;
      }),
    );
    const lines = commands.map(function (command) {
      let description = "";
      if (command.description) {
        description = `  ${command.description}`;
      }
      return `  ${command.name.padEnd(width)}${description}`.trimEnd();
    });
    lines.push(`  ${"help [command]".padEnd(width)}  display help for command`);
    return result.ok(lines);
  });

  const createRootHelp = layer({
    input: v.object({
      programName: v.string(),
      services: v.array(
        v.object({ name: v.string(), description: v.optional(v.string()) }),
      ),
    }),
  })(function ({ programName, services }) {
    const [commands, commandsError] = formatCommandLines(services);
    if (commandsError !== null) {
      return result.error(commandsError);
    }
    if (commands === null) {
      return result.error("failed to format commands");
    }
    const content = [
      `Usage: ${programName} <service> <command> [options]`,
      "",
      "Commands:",
      ...commands,
      "",
      "Options:",
      "  -h, --help  display help for command",
    ].join("\n");
    return result.ok(content);
  });

  return {
    formatCommandLines,
    createRootHelp,
    createServiceHelp: layer({
      input: v.object({ programName: v.string(), service: v.unknown() }),
    })(function ({ programName, service }) {
      const serviceInfo = service as ServiceInfo;
      const [commands, commandsError] = formatCommandLines(serviceInfo.layers);
      if (commandsError !== null) {
        return result.error(commandsError);
      }
      if (commands === null) {
        return result.error("failed to format commands");
      }
      const lines = [
        `Usage: ${programName} ${serviceInfo.name} <command> [options]`,
      ];
      if (serviceInfo.description) {
        lines.push("", serviceInfo.description);
      }
      lines.push("", "Commands:", ...commands);
      lines.push("", "Options:", "  -h, --help  display help for command");
      return result.ok(lines.join("\n"));
    }),
    createLayerHelp: layer({
      input: v.object({
        programName: v.string(),
        service: v.unknown(),
        layer: v.unknown(),
      }),
    })(function ({ programName, service, layer: layerInfo }) {
      const serviceInfo = service as ServiceInfo;
      const info = layerInfo as LayerInfo;
      const lines = [
        `Usage: ${programName} ${serviceInfo.name} ${info.name} [options]`,
      ];
      if (info.description) {
        lines.push("", info.description);
      }
      lines.push("", "Options:");
      const usageWidth = Math.max(
        "-h, --help".length,
        ...info.options.map(function (option) {
          return option.usage.length;
        }),
      );
      for (const option of info.options) {
        const details: string[] = [];
        if (option.type) {
          details.push(option.type);
        }
        if (option.required) {
          details.push("required");
        }
        if (option.defaultValue !== undefined) {
          details.push(`default: ${JSON.stringify(option.defaultValue)}`);
        }
        let detailsText: string | undefined;
        if (details.length > 0) {
          detailsText = `(${details.join(", ")})`;
        }
        const description = [option.description, detailsText]
          .filter(function (value): value is string {
            return value !== undefined && value !== "";
          })
          .join(" ");
        lines.push(
          `  ${option.usage.padEnd(usageWidth)}  ${description}`.trimEnd(),
        );
      }
      lines.push(
        `  ${"-h, --help".padEnd(usageWidth)}  display help for command`,
      );
      return result.ok(lines.join("\n"));
    }),
  };
});
