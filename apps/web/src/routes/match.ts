import { createRoute } from '@tanstack/react-router'
import { MatchScreen } from '../features/match/components/match-screen'
import { rootRoute } from './root'

export const matchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: MatchScreen,
})
