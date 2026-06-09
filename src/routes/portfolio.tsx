import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { HomePlaceholder } from "../components/HomePlaceholder";

export const Route = createFileRoute("/portfolio")({
  component: () => (
    <MobileFrame>
      <HomePlaceholder title="Portfolio" />
    </MobileFrame>
  ),
});
