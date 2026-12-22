import { createService } from "@compeer-ai/framework";
import * as v from "valibot";
import { ciRunRepository } from "@/repositories/ciRunRepository";
import { paginationSchema } from "@/schemas/paginationSchema";

export const ciRunService = createService({
  repositories: { ciRunRepository },
})(function ({ layer, result, repositories: { ciRunRepository } }) {
  return {
    create: layer(
      v.object({
        ...ciRunRepository.insertSchema.entries,
        id: v.optional(v.pipe(v.string(), v.minLength(1))),
        url: v.pipe(v.string(), v.minLength(1)),
      }),
    )(async function (values) {
      const { utilities, repositories, ...run } = values;
      return result.ok(await ciRunRepository.create(run));
    }),
    readAll: layer(paginationSchema)(async function ({ limit, offset }) {
      return ciRunRepository.readPage({ limit, offset });
    }),
    readById: layer(v.object({ id: v.pipe(v.string(), v.minLength(1)) }))(
      async function ({ id }) {
        return ciRunRepository.findById({ id });
      },
    ),
  };
});
