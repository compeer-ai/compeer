import { Card } from "~/components/core/Card";
import { Grid } from "~/components/core/Grid";
import { Heading } from "~/components/core/Heading";
import { Padded } from "~/components/core/Padded";
import { Text } from "~/components/core/Text";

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
