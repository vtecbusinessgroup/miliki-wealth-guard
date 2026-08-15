import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/projector")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/ProjectorScreen"),
    "ProjectorScreen"
  ),
});