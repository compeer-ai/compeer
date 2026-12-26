export const documentationKey = Symbol("documentation");

export type Documented = {
  [documentationKey]?: string | undefined;
};
