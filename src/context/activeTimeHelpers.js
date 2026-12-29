import { createContext, useContext } from 'react'

export const ActiveTimeContext = createContext(null)

export function formatActiveDuration(totalSeconds = 0, showSeconds = true) {
  const secs = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (h > 0) {
    return showSeconds && h < 10 ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h ${m}m`
  }
  if (m > 0) {
    return showSeconds ? `${m}m ${String(s).padStart(2, '0')}s` : `${m}m`
  }
  return `${s}s`
}

export function useActiveTime() {
  const ctx = useContext(ActiveTimeContext)
  if (!ctx) {
    return {
      todaySeconds: 0,
      totalSeconds: 0,
      avgDailySeconds: 0,
      streakDays: 0,
      activeDaysCount: 0,
      last7Days: [],
      sessionSeconds: 0,
      isActive: false,
      pauseReason: 'idle',
      idleSecondsLeft: 0,
      dailyGoalMinutes: 60,
      setDailyGoalMinutes: () => {},
      refreshFromServer: () => {},
      formatDuration: formatActiveDuration,
    }
  }
  return ctx
}
