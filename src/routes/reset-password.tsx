import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  component: lazyRouteComponent(
    () => import("../components/ResetPassword"),
    "ResetPasswordPage"
  ),
});
