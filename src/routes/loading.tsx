import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/loading")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/LoadingScreen"),
    "LoadingScreen"
  ),
});