import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { PortfolioScreen } from "../components/PortfolioScreen";

export const Route = createFileRoute("/portfolio")({
  component: () => (
    <MobileFrame>
      <PortfolioScreen />
    </MobileFrame>
  ),
});
