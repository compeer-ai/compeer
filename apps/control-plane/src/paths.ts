import { decodeParam } from "./decodeParam";

export function instancePath(instance: string | undefined) {
  return `/instances/${encodeURIComponent(decodeParam(instance))}/exposed-services`;
}

export function exposedServicePath(instance: string | undefined, exposedService: string | undefined) {
  return `${instancePath(instance)}/${encodeURIComponent(decodeParam(exposedService))}`;
}

export function servicePath(params: { instance?: string; exposedService?: string; service?: string; layer?: string }) {
  const service = encodeURIComponent(decodeParam(params.service));
  const base = params.instance
    ? `${exposedServicePath(params.instance, params.exposedService)}/services/${service}`
    : `/${service}`;
  return params.layer ? `${base}/layers/${encodeURIComponent(decodeParam(params.layer))}` : base;
}
