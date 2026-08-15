import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { ProjectorScreen } from "../components/ProjectorScreen";
import { ClientOnly } from "../components/ClientOnly";

export const Route = createFileRoute("/projector")({
  component: () => (
    <ClientOnly>
      <MobileFrame>
        <ProjectorScreen />
      </MobileFrame>
    </ClientOnly>
  ),
});