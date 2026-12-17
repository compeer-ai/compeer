import { Box, Row, Spaced, Text } from "@compeer-ai/ui";
import { ArrowUpRight, Check, X } from "lucide-solid";
import { createSignal, Show } from "solid-js";

export function Playground(props: { examplePayload: string }) {
  const [payload, setPayload] = createSignal("");
  const [validationPass, setValidationPass] = createSignal(false);

  function validate(value = payload()) {
    try {
      JSON.parse(value);
      setValidationPass(true);
    } catch {
      setValidationPass(false);
    }
  }

  return (
    <Spaced.VerticalMedium class="border border-gray-300/20 rounded-lg">
      <textarea
        class="block w-full min-h-48 resize-y p-5 outline-none"
        aria-label="JSON payload"
        placeholder={props.examplePayload}
        value={payload()}
        onInput={(event) => {
          setPayload(event.currentTarget.value);
          validate(event.currentTarget.value);
        }}
      />
      <Row class="justify-between items-center p-5" aria-live="polite">
        <div>
          <Show when={payload().trim().length > 0}>
            <Spaced.HorizontalSmall class="items-center">
              <Box
                class={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${validationPass() ? "bg-green-800" : "bg-red-600"}`}
              >
                <Show
                  when={validationPass()}
                  fallback={<X size={14} aria-hidden="true" />}
                >
                  <Check size={14} aria-hidden="true" />
                </Show>
              </Box>
              <Text.Base>
                Payload validation {validationPass() ? "succeeded" : "failed"}
              </Text.Base>
            </Spaced.HorizontalSmall>
          </Show>
        </div>
        <button
          type="button"
          onClick={() => validate()}
          aria-label="Validate payload"
          disabled={!validationPass()}
          class="rounded-md bg-gray-300/8 h-7 flex items-center justify-center w-7"
          classList={{ "cursor-not-allowed": !validationPass() }}
        >
          <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </Row>
    </Spaced.VerticalMedium>
  );
}
