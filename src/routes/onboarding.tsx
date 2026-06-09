import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { OnboardingScreen } from "../components/OnboardingScreen";

export const Route = createFileRoute("/onboarding")({
  component: () => (
    <MobileFrame>
      <OnboardingScreen />
    </MobileFrame>
  ),
});
