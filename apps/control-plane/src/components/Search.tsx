import { Spaced } from "@compeer-ai/ui";
import { Search as SearchIcon } from "lucide-solid";

interface Props {
  onChange: (input: string) => void;
}

export function Search(props: Props) {
  return (
    <Spaced.HorizontalSmall class="items-center w-fit border-gray-300/20 border rounded-md bg-gray-300/4 h-10 px-3">
      <SearchIcon size={12} aria-hidden="true" />
      <input
        placeholder="Search"
        aria-label="Search"
        class="outline-none"
        onInput={(event) => props.onChange(event.currentTarget.value)}
      />
    </Spaced.HorizontalSmall>
  );
}
