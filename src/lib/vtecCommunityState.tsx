/**
 * vtecCommunityState.tsx
 * Lightweight context that lets VTECCommunityModal tell the root shell
 * to unmount <SupportChatButton> while the community page is open.
 *
 * Usage
 *   • Wrap the app once with <VTECCommunityProvider> (in __root.tsx)
 *   • Inside VTECCommunityModal: const { setIsOpen } = useVTECCommunity()
 *   • Inside AppInner:          const { isOpen }    = useVTECCommunity()
 */

import { createContext, useContext, useState, type ReactNode } from "react";

interface VTECCommunityCtx {
  isOpen:    boolean;
  setIsOpen: (v: boolean) => void;
}

const VTECCommunityContext = createContext<VTECCommunityCtx>({
  isOpen:    false,
  setIsOpen: () => {},
});

export function VTECCommunityProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <VTECCommunityContext.Provider value={{ isOpen, setIsOpen }}>
      {children}
    </VTECCommunityContext.Provider>
  );
}

export const useVTECCommunity = () => useContext(VTECCommunityContext);
