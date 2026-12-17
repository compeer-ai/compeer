import { Card, Grid, Heading, Padded, Text } from "@compeer-ai/ui";

export default function Home() {
  return (
    <main class="text-center mx-auto text-gray-700 p-4">
      <Grid.Small class="gap-2">
          <Card.Container class="rounded-md">
            <Padded.Small>
              <Card.Header>
                <Heading.Large class="text-left">
                  <Text.Medium>text</Text.Medium>
                </Heading.Large>
              </Card.Header>
            </Padded.Small>
          </Card.Container>
          <Card.Container class="rounded-md">
            <Padded.Small>
              <Card.Header>
                <Heading.Large class="text-left">
                  <Text.Medium>text</Text.Medium>
                </Heading.Large>
              </Card.Header>
            </Padded.Small>
          </Card.Container>
      </Grid.Small>
    </main>
  );
}
