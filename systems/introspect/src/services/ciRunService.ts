import { createService } from "@compeer-ai/framework";
import * as v from "valibot";
import {
  ciRunRepository,
  type createCiRunRepository,
} from "../repositories/ciRunRepository";

const paginationNumber = v.pipe(
  v.string(),
  v.transform(Number),
  v.number(),
  v.safeInteger(),
);

export const createCiRunSchema = v.object({
  ...ciRunRepository.insertSchema.entries,
  id: v.optional(v.pipe(v.string(), v.minLength(1))),
  url: v.pipe(v.string(), v.minLength(1)),
});

export function createCiRunService(
  repository: ReturnType<typeof createCiRunRepository>,
) {
  return createService({ repositories: { ciRunRepository: repository } })(
    function ({ layer, result }) {
      return {
        create: layer(createCiRunSchema)(async function (values) {
          const { utilities, repositories, ...run } = values;
          return result.ok(await repositories.ciRunRepository.create(run));
        }),
        readAll: layer(
          v.object({
            limit: v.pipe(paginationNumber, v.minValue(1)),
            offset: paginationNumber,
          }),
        )(async function ({ limit, offset, repositories }) {
          return repositories.ciRunRepository.readPage({ limit, offset });
        }),
        readById: layer(v.object({ id: v.pipe(v.string(), v.minLength(1)) }))(
          async function ({ id, repositories }) {
            return repositories.ciRunRepository.findById({ id });
          },
        ),
      };
    },
  );
}
