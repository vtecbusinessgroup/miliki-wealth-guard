import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { SplashScreen } from "../components/SplashScreen";

export const Route = createFileRoute("/")({
  component: () => (
    <MobileFrame>
      <SplashScreen />
    </MobileFrame>
  ),
});
