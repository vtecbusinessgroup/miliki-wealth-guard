import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/subscription")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/SubscriptionScreen"),
    "SubscriptionScreen"
  ),
});