import { createFileRoute } from '@tanstack/react-router'
import MaliChat from '@/components/mali/MaliChat'

export const Route = createFileRoute('/mali')({
  component: MaliChat,
})
