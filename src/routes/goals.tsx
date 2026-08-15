import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { GoalsScreen } from "../components/GoalsScreen";
import { ClientOnly } from "../components/ClientOnly";

export const Route = createFileRoute("/goals")({
  component: () => (
    <ClientOnly>
      <MobileFrame>
        <GoalsScreen />
      </MobileFrame>
    </ClientOnly>
  ),
});