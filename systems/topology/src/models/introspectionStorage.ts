export type IntrospectionStorage = {
  put(key: string, value: string): Promise<void>;
};
