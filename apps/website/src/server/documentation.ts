import { query } from "@solidjs/router";
import { prerendered } from "@solidjs/prerender";
import { documentationMetadata } from "./documentationMetadata";

export const queryDocumentation = query(
  prerendered(async function () {
    "use server";
    return documentationMetadata.readAll();
  }),
  "documentation",
);
