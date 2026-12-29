import { Box, Card, Heading, Row, Spaced, Text } from "@compeer-ai/ui";
import { ArrowUpRight } from "@lucide/solid";
import type { JSX } from "@solidjs/web";

export function Link(props: {
  href: string;
  title: string;
  description: string;
  children?: JSX.Element;
}) {
  return (
    <a href={props.href} target="_blank" rel="noopener noreferrer" class="block h-full group">
      <Card.Container class="h-full bg-gray-300/4 p-5">
        <Spaced.VerticalMedium>
          <Card.Header>
            <Row class="justify-between">
              <Spaced.HorizontalSmall class="flex items-center">
                {props.children}
                <Heading.Medium>{props.title}</Heading.Medium>
              </Spaced.HorizontalSmall>
              <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                <ArrowUpRight size={15} />
              </Box>
            </Row>
          </Card.Header>
          <Card.Body>
            <Text.Base>{props.description}</Text.Base>
          </Card.Body>
        </Spaced.VerticalMedium>
      </Card.Container>
    </a>
  );
}
