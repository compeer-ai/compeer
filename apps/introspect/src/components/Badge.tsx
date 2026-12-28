import { Box } from "@compeer-ai/ui";
import { Check, X } from "@lucide/solid";
import { Show } from "solid-js";

export type LogStatus = "success" | "failed";

export function Badge(props: { status: LogStatus }) {
  return (
    <Box
      class={`items-center flex justify-center h-5 w-5 shrink-0 rounded-full text-white ${props.status === "success" ? "bg-green-800" : "bg-red-800"}`}
      role="img"
      aria-label={props.status === "success" ? "Success" : "Failed"}
    >
      <Show
        when={props.status === "success"}
        fallback={<X size={12} aria-hidden="true" />}
      >
        <Check size={12} aria-hidden="true" />
      </Show>
    </Box>
  );
}
