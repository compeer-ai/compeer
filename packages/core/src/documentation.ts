export const documentation = Symbol.for("@compeer-ai/core/documentation");

export type Documented = {
  [documentation]?: string | undefined;
};
