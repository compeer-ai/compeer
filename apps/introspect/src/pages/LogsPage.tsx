import { useParams } from "@solidjs/router";
import { Spaced } from "@compeer-ai/ui";
import { createSignal, Show } from "solid-js";
import { Logs, type LogResult } from "../components/Logs";
import { Search } from "../components/Search";
import { ServiceViewPage } from "./ServiceViewPage";
import { UtilityPage } from "./UtilityPage";

const results: LogResult[] = [
  { status: "success", content: "Example request completed successfully" },
  { status: "failed", content: "Example request failed" },
  { status: "success", content: "Example request completed successfully" },
];

export function LogsPage() {
  const params = useParams();
  const [search, setSearch] = createSignal("");
  const filteredResults = () => results.filter((result) =>
    result.content.toLowerCase().includes(search().toLowerCase()),
  );
  function content() {
    return (
      <Spaced.VerticalMedium>
        <Search setState={setSearch} />
        <Logs results={filteredResults()} />
      </Spaced.VerticalMedium>
    );
  }
  return (
    <Show when={params.utility} fallback={
      <ServiceViewPage variant="logs">{content()}</ServiceViewPage>
    }>
      <UtilityPage variant="logs">{content()}</UtilityPage>
    </Show>
  );
}
