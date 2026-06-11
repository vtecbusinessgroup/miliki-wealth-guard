import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { LoadingScreen } from "../components/LoadingScreen";

export const Route = createFileRoute("/loading")({
  component: () => (
    <MobileFrame>
      <LoadingScreen />
    </MobileFrame>
  ),
});
