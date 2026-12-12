import { ChevronRight } from "lucide-solid";
import { Button } from "~/components/core/Button";
import { Divider } from "~/components/core/Divider";
import { Grid } from "~/components/core/Grid";
import { Heading } from "~/components/core/Heading";
import { Padded } from "~/components/core/Padded";
import { Paragraph } from "~/components/core/Paragraph";
import { Spaced } from "~/components/core/Spaced";
import { Navigation } from "~/components/Navigation";
import { Box } from "~/components/core/Box";
import { Text } from "~/components/core/Text";
import { Logo } from "~/components/Logo";

export default function Home() {
  return (
    <div class="flex min-h-screen">
      <div class="sticky top-0 h-screen w-54 shrink-0">
        <Navigation />
      </div>
      <main class="flex-1 text-left mx-auto">
        <Spaced.VerticalMedium>
          <Padded.Large>
            <Spaced.VerticalMedium>
              <Spaced.VerticalSmall>
                <Heading.Large>
                  The fullstack framework that keeps Agents in check
                </Heading.Large>
                <Paragraph.Base>
                  Compeer enables you to build applications quickly without
                  compromising on quality.
                </Paragraph.Base>
              </Spaced.VerticalSmall>
              <Grid.Medium>
                <Box class="rounded-md">
                  <Spaced.VerticalSmall>
                    <Heading.Small>
                      <Heading.Small>Getting started</Heading.Small>
                    </Heading.Small>
                    <Paragraph.Base>Get started with Compeer.</Paragraph.Base>
                    <Button.Tight class="flex items-center space-x-2">
                      <Text.Small>Learn more</Text.Small>
                      <ChevronRight
                        size={13}
                        class="text-black"
                        aria-hidden="true"
                      />
                    </Button.Tight>
                  </Spaced.VerticalSmall>
                </Box>
                <Box class="rounded-md">
                  <Spaced.VerticalSmall>
                    <Heading.Small>Documentation</Heading.Small>
                    <Paragraph.Base>
                      Explore the Compeer documentation.
                    </Paragraph.Base>
                    <Button.Tight class="flex items-center space-x-2">
                      <Text.Small>Learn more</Text.Small>
                      <ChevronRight
                        size={13}
                        class="text-black"
                        aria-hidden="true"
                      />
                    </Button.Tight>
                  </Spaced.VerticalSmall>
                </Box>
                <Box class="rounded-md">
                  <Spaced.VerticalSmall>
                    <Heading.Small>Products</Heading.Small>
                    <Paragraph.Base>Explore Compeer products.</Paragraph.Base>
                    <Button.Tight class="flex items-center space-x-2">
                      <Text.Small>Learn more</Text.Small>
                      <ChevronRight
                        size={13}
                        class="text-black"
                        aria-hidden="true"
                      />
                    </Button.Tight>
                  </Spaced.VerticalSmall>
                </Box>
              </Grid.Medium>
            </Spaced.VerticalMedium>
          </Padded.Large>
          <Divider />
          <Padded.Large>
            <Spaced.HorizontalLarge>
              <Box class="w-72">
                <Heading.Small class="text-left">
                  What is Compeer?
                </Heading.Small>
              </Box>
              <Spaced.VerticalMedium>
                <Paragraph.Base>
                  Compeer is fullstack framework. It is designed for the most
                  efficient means of collaboration, whether that is humans,
                  agents, or both.
                </Paragraph.Base>
                <Grid.Medium>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                </Grid.Medium>
              </Spaced.VerticalMedium>
            </Spaced.HorizontalLarge>
          </Padded.Large>
          <Divider />
          <Padded.Large>
            <Spaced.HorizontalLarge>
              <Box class="w-72">
                <Heading.Small class="text-left">
                  It's already Integrated
                </Heading.Small>
              </Box>
              <Spaced.VerticalMedium>
                <Paragraph.Base>
                  Compeer is fullstack framework. It is designed for the most
                  efficient means of collaboration, whether that is humans,
                  agents, or both.
                </Paragraph.Base>
                <Grid.Medium>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                  <Box>
                    <Spaced.VerticalSmall>
                      <Heading.Small>Card title</Heading.Small>
                      <Paragraph.Base>Card description.</Paragraph.Base>
                    </Spaced.VerticalSmall>
                  </Box>
                </Grid.Medium>
              </Spaced.VerticalMedium>
            </Spaced.HorizontalLarge>
          </Padded.Large>
          <Divider />
          <Padded.Large>
            <Spaced.VerticalSmall>
              <Spaced.HorizontalSmall class="items-center">
                <Logo />
                <Text.Small class="uppercase text-gray-200 font-medium">
                  Framework
                </Text.Small>{" "}
              </Spaced.HorizontalSmall>
              <Heading.Large>Observability for your Codebase</Heading.Large>
              <Paragraph.Base>
                Fine-grained insights on the state of quality and interworkings
                of your codebase. Understand the black-box.
              </Paragraph.Base>
              <Button.Tight class="flex items-center space-x-2">
                <Text.Small>Get Started</Text.Small>
                <ChevronRight size={13} class="text-black" aria-hidden="true" />
              </Button.Tight>
            </Spaced.VerticalSmall>
          </Padded.Large>
          <Divider />
          <Padded.Large>
            <Spaced.VerticalSmall>
              <Spaced.HorizontalSmall class="items-center">
                <Logo />
                <Text.Small class="uppercase text-gray-200 font-medium">
                  OPS
                </Text.Small>
              </Spaced.HorizontalSmall>
              <Heading.Large>Projects built on Compeer</Heading.Large>
              <Paragraph.Base>
                Fine-grained insights on the state of quality and interworkings
                of your codebase. Understand the black-box.
              </Paragraph.Base>
              <Button.Tight class="flex items-center space-x-2">
                <Text.Small>Get Started</Text.Small>
                <ChevronRight size={13} class="text-black" aria-hidden="true" />
              </Button.Tight>
            </Spaced.VerticalSmall>
          </Padded.Large>
          <Divider />
          <Padded.Large>
            <Spaced.VerticalSmall>
              <Spaced.HorizontalSmall class="items-center flex">
                <Logo />
                <Text.Small class="uppercase text-gray-200 font-medium">
                  Labs
                </Text.Small>
              </Spaced.HorizontalSmall>
              <Heading.Large>Projects built on Compeer</Heading.Large>
              <Paragraph.Base>
                Fine-grained insights on the state of quality and interworkings
                of your codebase. Understand the black-box.
              </Paragraph.Base>
              <Button.Tight class="flex items-center space-x-2">
                <Text.Small>Get Started</Text.Small>
                <ChevronRight size={13} class="text-black" aria-hidden="true" />
              </Button.Tight>
            </Spaced.VerticalSmall>
          </Padded.Large>
        </Spaced.VerticalMedium>
      </main>
    </div>
  );
}
