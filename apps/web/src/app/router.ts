import { createMemoryHistory, createRouter } from '@tanstack/react-router'
import { matchRoute } from '../routes/match'
import { rootRoute } from '../routes/root'
import type { RouterContext } from './context'

const routeTree = rootRoute.addChildren([matchRoute])

export const createAppRouter = (context: RouterContext) =>
  createRouter({
    routeTree,
    context,
    // memory history agar build bisa dibuka dari path mana pun
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
