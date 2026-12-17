import { Box } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { Github } from "../components/icons/Github";
import { Link } from "../components/Link";
import { ServiceViewPage } from "./ServiceViewPage";
import { UtilityPage } from "./UtilityPage";

function LinksContent() {
  return (
    <Box class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Link
        href="https://example.com"
        title="Repository"
        description="Example source repository"
      >
        <Github width={20} height={20} />
      </Link>
      <Link
        href="https://example.com"
        title="Project"
        description="Example project page"
      >
        <Github width={20} height={20} />
      </Link>
    </Box>
  );
}

export function LinksPage() {
  const params = useParams();
  return params.utility ? (
    <UtilityPage variant="links">
      <LinksContent />
    </UtilityPage>
  ) : (
    <ServiceViewPage variant="links">
      <LinksContent />
    </ServiceViewPage>
  );
}
