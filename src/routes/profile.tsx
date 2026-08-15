import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/profile")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/ProfileScreen"),
    "ProfileScreen"
  ),
});