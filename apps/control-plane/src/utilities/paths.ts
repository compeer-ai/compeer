import { decodeParam } from "../decodeParam";

function instancePath(instance: string | undefined) {
  return `/instances/${encodeURIComponent(decodeParam(instance))}/exposed-services`;
}

function exposedServicePath(
  instance: string | undefined,
  exposedService: string | undefined,
) {
  return `${instancePath(instance)}/${encodeURIComponent(decodeParam(exposedService))}`;
}

function servicePath(params: {
  instance?: string;
  exposedService?: string;
  service?: string;
  layer?: string;
}) {
  const service = encodeURIComponent(decodeParam(params.service));
  let base = `/${service}`;
  if (params.instance) {
    base = `${exposedServicePath(params.instance, params.exposedService)}/services/${service}`;
  }
  if (params.layer) {
    return `${base}/layers/${encodeURIComponent(decodeParam(params.layer))}`;
  }
  return base;
}

export const paths = { instancePath, exposedServicePath, servicePath };
