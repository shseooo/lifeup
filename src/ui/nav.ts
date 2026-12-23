import { useSyncExternalStore } from 'react'

export const ROUTES = ['today', 'progress', 'tools', 'quests', 'settings'] as const
export type Route = (typeof ROUTES)[number]

const read = (): Route => ROUTES.find((r) => `#${r}` === location.hash) ?? 'today'
const subscribe = (cb: () => void) => {
  addEventListener('hashchange', cb)
  return () => removeEventListener('hashchange', cb)
}

export const useRoute = () => useSyncExternalStore(subscribe, read)
export const go = (route: Route) => {
  location.hash = route
}
