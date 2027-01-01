import { array, minLength, pipe, safeParse, string, trim } from "valibot";
import { useLocalStorage } from "./useLocalStorage";

const hostSchema = pipe(string(), trim(), minLength(1));
const hostsSchema = array(hostSchema);

export function useHosts() {
  const [hosts, setHosts] = useLocalStorage<string[]>("hosts", hostsSchema, []);

  function addHost(url: string): void {
    const parsed = safeParse(hostSchema, url);
    if (!parsed.success) {
      return;
    }
    const current = hosts();
    if (current.includes(parsed.output)) {
      return;
    }
    setHosts([...current, parsed.output]);
  }

  return { hosts, addHost };
}
