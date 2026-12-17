import { decodeParam } from "./decodeParam";

export function instancePath(instance: string | undefined) {
  return `/instances/${encodeURIComponent(decodeParam(instance))}/exposed-services`;
}

export function exposedServicePath(instance: string | undefined, exposedService: string | undefined) {
  return `${instancePath(instance)}/${encodeURIComponent(decodeParam(exposedService))}`;
}
