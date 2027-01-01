import { array, minLength, pipe, safeParse, string, trim } from "valibot";
import { useLocalStorage } from "./useLocalStorage";

export function useHosts() {
  const hostSchema = pipe(string(), trim(), minLength(1));
  const hostsSchema = array(hostSchema);
  const [hosts, setHosts] = useLocalStorage<string[]>({
    key: "hosts",
    schema: hostsSchema,
    fallback: [],
  });

  function addHost(args: { url: string }): void {
    const parsed = safeParse(hostSchema, args.url);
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
