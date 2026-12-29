import { query } from "@solidjs/router";
import { prerendered } from "@solidjs/prerender";
import { documentation } from "./documentationData";

export const getDocumentation = query(
  prerendered(async function () {
    "use server";
    return documentation.readAll();
  }),
  "documentation",
);
