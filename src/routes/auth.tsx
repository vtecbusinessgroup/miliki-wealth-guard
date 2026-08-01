import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { AuthScreen } from "../components/AuthScreen";

export const Route = createFileRoute("/auth")({
  component: () => (
    <MobileFrame>
      <AuthScreen />
    </MobileFrame>
  ),
});
