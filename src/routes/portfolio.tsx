import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { PortfolioScreen } from "../components/PortfolioScreen";
import { ClientOnly } from "../components/ClientOnly";

export const Route = createFileRoute("/portfolio")({
  component: () => (
    <ClientOnly>
      <MobileFrame>
        <PortfolioScreen />
      </MobileFrame>
    </ClientOnly>
  ),
});