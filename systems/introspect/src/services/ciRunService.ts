import { createService } from "@compeer-ai/framework";
import * as v from "valibot";
import type { createCiRunRepository } from "../repositories/ciRunRepository";

const paginationNumber = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.number(),
  v.safeInteger(),
);

export const createCiRunSchema = v.object({
  id: v.optional(v.pipe(v.string(), v.minLength(1))),
  url: v.pipe(v.string(), v.minLength(1)),
  sourceSystem: v.picklist(["GITHUB", "GITLAB", "BITBUCKET"]),
  timestamp: v.optional(v.date()),
});

export function createCiRunService(
  repository: ReturnType<typeof createCiRunRepository>,
) {
  return createService({})(function ({ layer, result }) {
    return {
      create: layer(createCiRunSchema)(async function (values) {
        const { utilities, ...run } = values;
        return result.ok(await repository.create(run));
      }),
      readAll: layer(
        v.object({
          limit: v.pipe(paginationNumber, v.minValue(1)),
          offset: paginationNumber,
        }),
      )(async function ({ limit, offset }) {
        return repository.readPage({ limit, offset });
      }),
      readById: layer(v.object({ id: v.pipe(v.string(), v.minLength(1)) }))(
        async function ({ id }) {
          return repository.findById({ id });
        },
      ),
    };
  });
}
