// File location in your repo: src/routes/mali.tsx
// (adjust the "src/routes" prefix if your project uses a different root)

import { createFileRoute } from '@tanstack/react-router'
import { MaliChat } from '@/components/mali/MaliChat'

export const Route = createFileRoute('/mali')({
  component: MaliChat,
})
