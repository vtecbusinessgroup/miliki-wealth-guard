import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/mali")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("@/components/mali/MaliChat"),
    "MaliChat"
  ),
});