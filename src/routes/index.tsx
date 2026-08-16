import { createFileRoute } from "@tanstack/react-router";
import { MobileFrame } from "../components/MobileFrame";
import { SplashScreen } from "../components/SplashScreen";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  component: IndexComponent,
});

function IndexComponent() {
  // Inject the Eruda developer console for mobile debugging
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "//cdn.jsdelivr.net/npm/eruda";
    script.onload = () => {
      // @ts-ignore - ignoring typescript errors since eruda types aren't installed
      if (typeof eruda !== "undefined") eruda.init();
    };
    document.head.appendChild(script);

    // Optional cleanup
    return () => {
      // @ts-ignore
      if (typeof eruda !== "undefined") eruda.destroy();
      script.remove();
    };
  }, []);

  return (
    <MobileFrame>
      <SplashScreen />
    </MobileFrame>
  );
}
