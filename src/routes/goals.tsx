import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/goals")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/GoalsScreen"),
    "GoalsScreen"
  ),
});