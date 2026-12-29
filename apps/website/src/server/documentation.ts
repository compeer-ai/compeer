import { query } from "@solidjs/router";
import { prerendered } from "@solidjs/prerender";
import { readDocumentation } from "./documentationData";

export const getDocumentation = query(
  prerendered(async function () {
    "use server";
    return readDocumentation();
  }),
  "documentation",
);
