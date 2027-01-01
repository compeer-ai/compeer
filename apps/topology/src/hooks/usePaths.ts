import { useParams } from "@solidjs/router";

export function usePaths() {
  const params = useParams();

  function hostPath(args: { host?: string } = {}) {
    const host = args.host ?? params.host ?? "";
    return `/hosts/${encodeURIComponent(host)}/exposed-services`;
  }

  function exposedServicePath(
    args: { host?: string; exposedService?: string } = {},
  ) {
    const host = args.host ?? params.host ?? "";
    const exposedService = args.exposedService ?? params.exposedService ?? "";
    return `${hostPath({ host })}/${encodeURIComponent(exposedService)}`;
  }

  function servicePath(
    args: { host?: string; exposedService?: string; layer?: string } = {},
  ) {
    const base = exposedServicePath(args);
    const layer = args.layer ?? params.layer;
    if (layer) {
      return `${base}/layers/${encodeURIComponent(layer)}`;
    }
    return base;
  }

  return { hostPath, exposedServicePath, servicePath };
}
