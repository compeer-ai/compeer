export async function cleanup<T>(
  execute: (defer: (cleanup: () => void | Promise<void>) => void) => Promise<T>,
): Promise<T> {
  const cleanups: Array<() => void | Promise<void>> = [];
  try {
    return await execute(function (cleanup) {
      cleanups.push(cleanup);
    });
  } finally {
    const errors: unknown[] = [];
    for (const cleanup of cleanups.reverse()) {
      try {
        await cleanup();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length) {
      throw new AggregateError(errors, "Middleware cleanup failed");
    }
  }
}
