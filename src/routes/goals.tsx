import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { HomePlaceholder } from "../components/HomePlaceholder";

export const Route = createFileRoute("/goals")({
  component: () => (
    <MobileFrame>
      <HomePlaceholder title="Goals" />
    </MobileFrame>
  ),
});
