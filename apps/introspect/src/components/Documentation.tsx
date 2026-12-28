import { Box, Button, Spaced, Text } from "@compeer-ai/ui";
import DOMPurify from "dompurify";
import { ArrowDownToLine, Copy } from "@lucide/solid";
import { marked } from "marked";
import { createMemo, createSignal, Show } from "solid-js";
import { clipboard } from "../utilities/clipboard";
import { useToast } from "../hooks/toast";

export const exampleDocumentation = `# Example documentation

This is **sample content** to demonstrate the documentation view. Visit the [Compeer repository](https://github.com/compeer-ai/compeer) for more information.

## Getting started

1. Configure your service.
2. Start the service.
3. Explore its utilities.

### Available features

- Browse services and utilities
- View links and logs
- Try requests in the playground

Use \`compeer --help\` to see the available commands.

\`\`\`sh
compeer --help
\`\`\`

> This example will be replaced by the service or utility documentation.

## Configuration

Review the configuration for your environment before starting a service. Settings can vary between local development and deployed instances, so check the values and credentials available to your team.

| Setting | Example | Description |
| --- | --- | --- |
| Environment | Development | The environment in which the service runs |
| Status | Active | Whether the service is available |
| Owner | Platform team | The team responsible for the service |

### Before you begin

- Confirm that you have access to the relevant instance.
- Check the service's links for its repository and related resources.
- Review any dependencies before invoking a utility.

## Working with utilities

Utilities expose the operations available through a service. Open a utility to view its documentation, inspect its links, or use the playground to try an operation.

1. Select a service and open its utilities list.
2. Choose the utility you want to explore.
3. Review the documentation and provide any required inputs.
4. Check the result and use the logs to investigate unexpected behavior.

## Troubleshooting

If an operation does not behave as expected, start by checking the service status and its recent logs. Verify that required configuration is present and that dependent services are available.

### Further reading

The links view can point you to the source repository, dashboards, and other resources. Contact the service owner if you need help with configuration or access.
`;

interface Props {
  markdown: string;
}

export function Documentation(props: Props) {
  const toast = useToast();
  const [copyError, setCopyError] = createSignal(false);
  const html = createMemo(() =>
    DOMPurify.sanitize(marked.parse(props.markdown, { async: false })),
  );

  return (
    <Box>
      <Box class="flex justify-end gap-2 mb-5">
        <Button.Tight
          type="button"
          aria-label="Copy markdown"
          title="Copy markdown"
          class="bg-gray-300/10 hover:bg-gray-300/8"
          onClick={async () => {
            try {
              await clipboard.copy(props.markdown);
              setCopyError(false);
              toast.send({ message: "Copied to clipboard" });
            } catch {
              setCopyError(true);
            }
          }}
        >
          <Spaced.HorizontalSmall class="flex items-center">
            <Copy size={18} aria-hidden="true" />
            <Text.Base>Copy Markdown</Text.Base>
          </Spaced.HorizontalSmall>
        </Button.Tight>
        <Button.Tight
          type="button"
          aria-label="Skill"
          title="Skill"
          class="bg-gray-300/10 hover:bg-gray-300/8"
        >
          <Spaced.HorizontalSmall class="flex items-center">
            <ArrowDownToLine size={18} aria-hidden="true" />
            <Text.Base>Install Agent Skill</Text.Base>
          </Spaced.HorizontalSmall>
        </Button.Tight>
      </Box>
      <Show when={copyError()}>
        <Text.Base role="alert">Unable to copy to clipboard.</Text.Base>
      </Show>
      <article class="markdown" innerHTML={html()} />
    </Box>
  );
}
