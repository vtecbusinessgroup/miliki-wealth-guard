import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { GoalsScreen } from "../components/GoalsScreen";

export const Route = createFileRoute("/goals")({
  component: () => (
    <MobileFrame>
      <GoalsScreen />
    </MobileFrame>
  ),
});
