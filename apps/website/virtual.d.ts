declare module "virtual:documentation" {
  export const documentation: import("./src/models/DocumentationPage").DocumentationPage[];
}

declare module "virtual:llms-txt" {
  export const llmsTxt: Record<string, string>;
  export const llmsTxtHeaders: Record<string, string>;
}
