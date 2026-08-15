import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/AuthScreen"),
    "AuthScreen"
  ),
});