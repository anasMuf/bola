import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import type { RouterContext } from '../app/context'

export const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <main className="min-h-screen bg-neutral-950 p-4 text-neutral-100">
      <Outlet />
    </main>
  ),
})
