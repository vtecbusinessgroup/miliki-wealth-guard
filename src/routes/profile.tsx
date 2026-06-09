import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { HomePlaceholder } from "../components/HomePlaceholder";

export const Route = createFileRoute("/profile")({
  component: () => (
    <MobileFrame>
      <HomePlaceholder title="Profile" />
    </MobileFrame>
  ),
});
