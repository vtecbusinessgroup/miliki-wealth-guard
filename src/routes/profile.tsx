import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { ProfileScreen } from "../components/ProfileScreen";
import { ClientOnly } from "../components/ClientOnly";

export const Route = createFileRoute("/profile")({
  component: () => (
    <ClientOnly>
      <MobileFrame>
        <ProfileScreen />
      </MobileFrame>
    </ClientOnly>
  ),
});