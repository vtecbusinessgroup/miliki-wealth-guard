import { createFileRoute } from '@tanstack/react-router';
import { MaliChat } from '@/components/mali/MaliChat';
import { ClientOnly } from "../components/ClientOnly";

export const Route = createFileRoute('/mali')({
  component: () => (
    <ClientOnly>
      <MaliChat />
    </ClientOnly>
  ),
});