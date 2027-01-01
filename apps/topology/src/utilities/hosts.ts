const hostsStorageKey = "hosts";

function resolveStorage(storage?: Storage): Storage | null {
  if (storage) {
    return storage;
  }
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readHosts(storage?: Storage): string[] {
  const target = resolveStorage(storage);
  if (!target) {
    return [];
  }
  try {
    const raw = target.getItem(hostsStorageKey);
    if (!raw) {
      return [];
    }
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(function (item): item is string {
      return typeof item === "string" && item.trim().length > 0;
    });
  } catch {
    return [];
  }
}

export function writeHosts(hosts: string[], storage?: Storage): void {
  const target = resolveStorage(storage);
  if (!target) {
    return;
  }
  try {
    target.setItem(hostsStorageKey, JSON.stringify(hosts));
  } catch {}
}

export function addHost(url: string, storage?: Storage): string[] {
  const host = url.trim();
  const hosts = readHosts(storage);
  if (host.length === 0 || hosts.includes(host)) {
    return hosts;
  }
  const next = [...hosts, host];
  writeHosts(next, storage);
  return next;
}
