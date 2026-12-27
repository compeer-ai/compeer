import { createContext } from "@compeer-ai/framework";
import type { IntrospectionStorage } from "@/models/introspectionStorage";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";

export function createIntrospectionContext(storage?: IntrospectionStorage) {
  const context = createContext(introspectionStorageSchema);
  if (storage) {
    context.set("introspectionStorage", storage);
  }
  return context;
}
