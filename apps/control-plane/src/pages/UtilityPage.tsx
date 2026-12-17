import { Box, Heading, Section, Spaced } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { decodeParam } from "../decodeParam";
import { UtilitySidebar } from "../components/UtilitySidebar";
import { SecondardHeader } from "../components/SecondardHeader";

export function UtilityPage(props: { variant?: "documentation" | "links" | "logs" }) {
  const params = useParams();
  return (
    <>
    <SecondardHeader>{decodeParam(params.utility)}</SecondardHeader>
    <Section class="flex">
      <UtilitySidebar variant={props.variant ?? "documentation"} />
      <Box class="p-7 flex-1 min-w-0">
        <Spaced.VerticalMedium>
          <Heading.Medium>
            {props.variant === "logs" ? "Logs" : props.variant === "links" ? "Links" : "Documentation"}
          </Heading.Medium>
        </Spaced.VerticalMedium>
      </Box>
    </Section>
    </>
  );
}
