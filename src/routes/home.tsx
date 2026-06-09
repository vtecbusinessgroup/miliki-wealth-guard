import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { HomePlaceholder } from "../components/HomePlaceholder";

export const Route = createFileRoute("/home")({
  component: () => (
    <MobileFrame>
      <HomePlaceholder title="Home" />
    </MobileFrame>
  ),
});
