export const documentation = Symbol("documentation");

export type Documented = {
  [documentation]?: string | undefined;
};
