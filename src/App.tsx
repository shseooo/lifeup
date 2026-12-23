import { useEffect } from 'react'
import { timerEnd, useStore, useToday } from './core/store'
import { Onboarding } from './features/onboarding/Onboarding'
import { ProgressScreen } from './features/progress/ProgressScreen'
import { QuestsScreen } from './features/quests/QuestsScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { TodayScreen } from './features/today/TodayScreen'
import { ToolsScreen } from './features/tools/ToolsScreen'
import { useRoute, type Route } from './ui/nav'

const TABS: [Route, string][] = [
  ['today', '오늘'],
  ['progress', '성장'],
  ['tools', '도구'],
  ['settings', '설정'],
]
const SCREENS: Record<Route, () => React.JSX.Element> = {
  today: TodayScreen,
  progress: ProgressScreen,
  tools: ToolsScreen,
  quests: QuestsScreen,
  settings: SettingsScreen,
}

export function App() {
  const route = useRoute()
  const today = useToday()
  const started = useStore((s) => s.program !== null)
  const sync = useStore((s) => s.sync)
  const timer = useStore((s) => s.timer)
  useEffect(() => sync(), [today, route, sync])
  useEffect(() => {
    if (!timer) return
    // The tools screen finishes its own timer; this covers every other screen.
    const id = setTimeout(sync, Math.max(0, timerEnd(timer) - Date.now()) + 1000)
    return () => clearTimeout(id)
  }, [timer, sync])
  useEffect(() => {
    // Braces matter: scrollTo returns a promise in current Chrome, which React would call as cleanup.
    window.scrollTo(0, 0)
  }, [route])

  if (!started) return <main className="screen"><Onboarding /></main>
  const Screen = SCREENS[route]
  return (
    <>
      <main className="screen"><Screen /></main>
      <nav className="tabs" aria-label="주요 화면">
        {TABS.map(([r, label]) => (
          <a
            key={r}
            href={`#${r}`}
            aria-current={route === r || (r === 'today' && route === 'quests') ? 'page' : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
    </>
  )
}
