function hostPath(args: { host?: string }) {
  return `/hosts/${encodeURIComponent(args.host ?? "")}/exposed-services`;
}

function exposedServicePath(args: { host?: string; exposedService?: string }) {
  return `${hostPath(args)}/${encodeURIComponent(args.exposedService ?? "")}`;
}

function servicePath(args: {
  host?: string;
  exposedService?: string;
  layer?: string;
}) {
  const base = exposedServicePath(args);
  if (args.layer) {
    return `${base}/layers/${encodeURIComponent(args.layer)}`;
  }
  return base;
}

export const paths = { hostPath, exposedServicePath, servicePath };
