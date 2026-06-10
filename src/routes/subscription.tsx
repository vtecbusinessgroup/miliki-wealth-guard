import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { SubscriptionScreen } from "../components/SubscriptionScreen";

export const Route = createFileRoute("/subscription")({
  component: () => (
    <MobileFrame>
      <SubscriptionScreen />
    </MobileFrame>
  ),
});
