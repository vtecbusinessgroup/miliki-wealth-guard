import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { ProjectorScreen } from "../components/ProjectorScreen";

export const Route = createFileRoute("/projector")({
  component: () => (
    <MobileFrame>
      <ProjectorScreen />
    </MobileFrame>
  ),
});
