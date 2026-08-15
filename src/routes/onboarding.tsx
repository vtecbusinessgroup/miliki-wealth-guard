import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/OnboardingScreen"),
    "OnboardingScreen"
  ),
});