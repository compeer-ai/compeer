function instancePath(args: { instance?: string }) {
  return `/instances/${encodeURIComponent(args.instance ?? "")}/exposed-services`;
}

function exposedServicePath(args: { instance?: string; exposedService?: string }) {
  return `${instancePath(args)}/${encodeURIComponent(args.exposedService ?? "")}`;
}

function servicePath(args: {
  instance?: string;
  exposedService?: string;
  service?: string;
  layer?: string;
}) {
  const service = encodeURIComponent(args.service ?? "");
  let base = `/${service}`;
  if (args.instance) {
    base = `${exposedServicePath(args)}/services/${service}`;
  }
  if (args.layer) {
    return `${base}/layers/${encodeURIComponent(args.layer)}`;
  }
  return base;
}

export const paths = { instancePath, exposedServicePath, servicePath };
