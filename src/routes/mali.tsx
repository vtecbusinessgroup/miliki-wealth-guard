import { createFileRoute } from '@tanstack/react-router'
import { MaliChatScreen } from '@/components/mali/MaliChat'

export const Route = createFileRoute('/mali')({
  component: MaliChatScreen,
})
