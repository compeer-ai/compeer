import worker from "@/worker";

Bun.serve({
  fetch: function (request) {
    return worker.fetch(request);
  },
});
