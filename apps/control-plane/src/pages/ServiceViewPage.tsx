import { Box, Heading, Section, Spaced } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { ServiceSidebar, type ServiceView } from "../components/ServiceSidebar";
import { decodeParam } from "../decodeParam";
import { SecondardHeader } from "../components/SecondardHeader";

export function ServiceViewPage(props: { variant: Exclude<ServiceView, "utilities"> }) {
  const params = useParams();
  const titles = { documentation: "Documentation", links: "Links", playground: "Playground", logs: "Logs" };

  return (
    <>
    <SecondardHeader>{decodeParam(params.service)}</SecondardHeader>
    <Section class="flex">
      <ServiceSidebar variant={props.variant} />
      <Box class="p-7 flex-1 min-w-0">
        <Spaced.VerticalMedium>
          <Heading.Medium>{titles[props.variant]}</Heading.Medium>
        </Spaced.VerticalMedium>
      </Box>
    </Section>
    </>
  );
}
