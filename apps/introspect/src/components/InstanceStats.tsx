import { Stack as CompeerStack, Text } from "@compeer-ai/ui";
import { Show } from "solid-js";
import { IncrementingNumber } from "./IncrementingNumber";

export interface InstanceData {
  name: string;
  totalExposedServices: number | null;
  totalServices: number | null;
  totalUtilities: number | null;
}

export function InstanceStats(props: { instance: InstanceData }) {
  return (
    <CompeerStack.Container class="rounded-md border border-gray-300/15 divide-y divide-gray-300/12">
      <Text.Base class="px-3 py-2">
        Exposed services{" "}
        <Show when={props.instance.totalExposedServices != null} fallback="—">
          <IncrementingNumber value={props.instance.totalExposedServices!} />
        </Show>
      </Text.Base>
      <Text.Base class="px-3 py-2">
        Services{" "}
        <Show when={props.instance.totalServices != null} fallback="—">
          <IncrementingNumber value={props.instance.totalServices!} />
        </Show>
      </Text.Base>
      <Text.Base class="px-3 py-2">
        Utilities{" "}
        <Show when={props.instance.totalUtilities != null} fallback="—">
          <IncrementingNumber value={props.instance.totalUtilities!} />
        </Show>
      </Text.Base>
    </CompeerStack.Container>
  );
}
