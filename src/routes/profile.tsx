import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { ProfileScreen } from "../components/ProfileScreen";

export const Route = createFileRoute("/profile")({
  component: () => (
    <MobileFrame>
      <ProfileScreen />
    </MobileFrame>
  ),
});
