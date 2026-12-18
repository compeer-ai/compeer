import { Spaced } from "@compeer-ai/ui";
import { Grid2x2 } from "lucide-solid";
import { TableDictionary } from "./icons/TableDictionary";

export type ListView = "cards" | "stack";

export function ViewToggle(props: { view: ListView; onChange: (view: ListView) => void; label: string }) {
  return (
    <Spaced.HorizontalSmall class="flex rounded-md border border-gray-300/20 bg-gray-300/4 p-3 items-center h-10" role="group" aria-label={props.label}>
      <button type="button" aria-label="Card view" aria-pressed={props.view === "cards"} onClick={() => props.onChange("cards")}
        class="rounded p-1 transition-colors cursor-pointer"
        classList={{ "bg-gray-300/20": props.view === "cards", "hover:bg-gray-300/10": props.view !== "cards" }}>
        <Grid2x2 size={15} aria-hidden="true" />
      </button>
      <button type="button" aria-label="Stack view" aria-pressed={props.view === "stack"} onClick={() => props.onChange("stack")}
        class="rounded p-1 transition-colors cursor-pointer"
        classList={{ "bg-gray-300/20": props.view === "stack", "hover:bg-gray-300/10": props.view !== "stack" }}>
        <TableDictionary width={15} height={15} aria-hidden="true" />
      </button>
    </Spaced.HorizontalSmall>
  );
}
