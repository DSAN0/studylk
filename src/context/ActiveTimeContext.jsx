import { useCallback, useEffect, useRef, useState } from 'react'
import { getStudentActivitySummary, pingStudentActivity } from '../api/api'
import { ActiveTimeContext, formatActiveDuration } from './activeTimeHelpers'

const IDLE_TIMEOUT_MS = 60_000 // Pause after 60 seconds with no user interaction
const SYNC_INTERVAL_MS = 30_000 // Sync active delta to backend every 30 seconds
const API_BASE = import.meta.env.VITE_API_URL || 'https://studylk-backend.onrender.com/api'

function getLocalDateKey() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getUserStorageKey() {
  try {
    const raw = localStorage.getItem('studentUser')
    if (raw) {
      const user = JSON.parse(raw)
      if (user?.id || user?.email) {
        return `studylk_active_time_v1:${user.id || user.email}`
      }
    }
  } catch { /* ignore */ }
  return 'studylk_active_time_v1:guest'
}

function readLocalStore(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { days: {} }
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed.days === 'object' ? parsed : { days: {} }
  } catch {
    return { days: {} }
  }
}

function writeLocalStore(storageKey, data) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch { /* ignore */ }
}

function buildLocalLast7Days(daysMap) {
  const today = new Date()
  const result = []
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(today)
    dt.setDate(today.getDate() - offset)
    const y = dt.getFullYear()
    const m = String(dt.getMonth() + 1).padStart(2, '0')
    const d = String(dt.getDate()).padStart(2, '0')
    const key = `${y}-${m}-${d}`
    const label = dt.toLocaleDateString('en-US', { weekday: 'short' })
    result.push({ date: key, label, seconds: daysMap[key] || 0 })
  }
  return result
}

function computeLocalStats(daysMap) {
  const todayKey = getLocalDateKey()
  const todaySeconds = daysMap[todayKey] || 0
  const allDates = Object.keys(daysMap)
  const totalSeconds = allDates.reduce((sum, k) => sum + (daysMap[k] || 0), 0)
  const activeDates = allDates.filter(k => (daysMap[k] || 0) >= 60)
  const avgDailySeconds = activeDates.length > 0 ? Math.round(totalSeconds / activeDates.length) : todaySeconds

  let streak = 0
  const cursor = new Date()
  if ((daysMap[todayKey] || 0) < 60) {
    cursor.setDate(cursor.getDate() - 1)
  }
  for (let i = 0; i < 365; i++) {
    const y = cursor.getFullYear()
    const m = String(cursor.getMonth() + 1).padStart(2, '0')
    const d = String(cursor.getDate()).padStart(2, '0')
    const key = `${y}-${m}-${d}`
    if ((daysMap[key] || 0) >= 60) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }

  return {
    todaySeconds,
    totalSeconds,
    avgDailySeconds,
    streakDays: streak,
    activeDaysCount: activeDates.length,
    last7Days: buildLocalLast7Days(daysMap),
  }
}

export function ActiveTimeProvider({ children }) {
  const storageKeyRef = useRef('')
  const daysRef = useRef({})
  const pendingDeltaRef = useRef(0)
  const lastActivityRef = useRef(0)
  const lastInteractionEventRef = useRef(0)

  const [sessionSeconds, setSessionSeconds] = useState(0)
  const [isActive, setIsActive] = useState(true)
  const [pauseReason, setPauseReason] = useState(null) // null | 'hidden' | 'unfocused' | 'idle'
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(IDLE_TIMEOUT_MS / 1000)
  const [stats, setStats] = useState(() => computeLocalStats(readLocalStore(getUserStorageKey()).days || {}))
  const [dailyGoalMinutes, setDailyGoalMinutesState] = useState(() => {
    const saved = parseInt(localStorage.getItem('studylk_daily_active_goal_min') || '60', 10)
    return Number.isFinite(saved) && saved >= 15 ? saved : 60
  })

  const setDailyGoalMinutes = useCallback(mins => {
    setDailyGoalMinutesState(mins)
    try {
      localStorage.setItem('studylk_daily_active_goal_min', String(mins))
    } catch { /* ignore */ }
  }, [])

  const refreshFromServer = useCallback(async () => {
    const token = localStorage.getItem('studentAccessToken')
    if (!token) return
    try {
      const res = await getStudentActivitySummary()
      const data = res.data
      if (!data) return

      const merged = { ...daysRef.current }
      if (Array.isArray(data.last_7_days)) {
        for (const item of data.last_7_days) {
          merged[item.date] = Math.max(merged[item.date] || 0, item.seconds || 0)
        }
      }
      if (data.today) {
        merged[data.today] = Math.max(merged[data.today] || 0, data.today_seconds || 0)
      }
      daysRef.current = merged
      writeLocalStore(storageKeyRef.current, { days: merged })

      const localComputed = computeLocalStats(merged)
      setStats({
        todaySeconds: localComputed.todaySeconds,
        totalSeconds: Math.max(data.total_seconds || 0, localComputed.totalSeconds),
        avgDailySeconds: Math.max(data.avg_daily_seconds || 0, localComputed.avgDailySeconds),
        streakDays: Math.max(data.streak_days || 0, localComputed.streakDays),
        activeDaysCount: Math.max(data.active_days_count || 0, localComputed.activeDaysCount),
        last7Days: localComputed.last7Days,
      })
    } catch {
      // Silently keep local tracking if offline or unauthenticated
    }
  }, [])

  const flushPending = useCallback(async (useKeepalive = false) => {
    const delta = pendingDeltaRef.current
    if (delta <= 0) return
    const token = localStorage.getItem('studentAccessToken')
    if (!token) return

    pendingDeltaRef.current = 0
    const safeDelta = Math.min(delta, 300)

    if (useKeepalive && typeof fetch === 'function') {
      try {
        fetch(`${API_BASE}/students/activity/ping/`, {
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ seconds: safeDelta }),
        }).catch(() => {})
      } catch { /* ignore */ }
      return
    }

    try {
      await pingStudentActivity(safeDelta)
    } catch {
      pendingDeltaRef.current = Math.min(pendingDeltaRef.current + safeDelta, 300)
    }
  }, [])

  useEffect(() => {
    storageKeyRef.current = getUserStorageKey()
    daysRef.current = readLocalStore(storageKeyRef.current).days || {}
    lastActivityRef.current = Date.now()
    refreshFromServer()

    const onUserActivity = () => {
      const now = Date.now()
      if (now - lastInteractionEventRef.current < 1000) return
      lastInteractionEventRef.current = now
      lastActivityRef.current = now
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click', 'pointerdown']
    events.forEach(ev => window.addEventListener(ev, onUserActivity, { passive: true }))

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPending(true)
        setIsActive(false)
        setPauseReason('hidden')
      } else {
        lastActivityRef.current = Date.now()
        const currentKey = getUserStorageKey()
        if (currentKey !== storageKeyRef.current) {
          storageKeyRef.current = currentKey
          daysRef.current = readLocalStore(currentKey).days || {}
          setSessionSeconds(0)
          setStats(computeLocalStats(daysRef.current))
          refreshFromServer()
        }
      }
    }

    const onBeforeUnload = () => {
      writeLocalStore(storageKeyRef.current, { days: daysRef.current })
      flushPending(true)
    }

    const onFocus = () => {
      lastActivityRef.current = Date.now()
    }

    const onBlur = () => {
      setIsActive(false)
      setPauseReason('unfocused')
      flushPending(true)
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('focus', onFocus)
    window.addEventListener('blur', onBlur)

    const tickInterval = setInterval(() => {
      const currentKey = getUserStorageKey()
      if (currentKey !== storageKeyRef.current) {
        storageKeyRef.current = currentKey
        daysRef.current = readLocalStore(currentKey).days || {}
        pendingDeltaRef.current = 0
        setSessionSeconds(0)
        setStats(computeLocalStats(daysRef.current))
        refreshFromServer()
      }

      if (document.visibilityState !== 'visible') {
        setIsActive(false)
        setPauseReason('hidden')
        return
      }
      if (!document.hasFocus()) {
        setIsActive(false)
        setPauseReason('unfocused')
        return
      }

      const elapsedIdle = Date.now() - lastActivityRef.current
      const remaining = Math.max(0, Math.ceil((IDLE_TIMEOUT_MS - elapsedIdle) / 1000))
      setIdleSecondsLeft(remaining)

      if (elapsedIdle >= IDLE_TIMEOUT_MS) {
        setIsActive(false)
        setPauseReason('idle')
        return
      }

      setIsActive(true)
      setPauseReason(null)
      const todayKey = getLocalDateKey()
      daysRef.current = {
        ...daysRef.current,
        [todayKey]: (daysRef.current[todayKey] || 0) + 1,
      }
      pendingDeltaRef.current += 1

      setSessionSeconds(prev => prev + 1)
      setStats(computeLocalStats(daysRef.current))

      if (daysRef.current[todayKey] % 5 === 0) {
        writeLocalStore(storageKeyRef.current, { days: daysRef.current })
      }
    }, 1000)

    const syncInterval = setInterval(() => {
      writeLocalStore(storageKeyRef.current, { days: daysRef.current })
      flushPending(false)
    }, SYNC_INTERVAL_MS)

    return () => {
      events.forEach(ev => window.removeEventListener(ev, onUserActivity))
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('blur', onBlur)
      clearInterval(tickInterval)
      clearInterval(syncInterval)
      writeLocalStore(storageKeyRef.current, { days: daysRef.current })
      flushPending(true)
    }
  }, [flushPending, refreshFromServer])

  const value = {
    ...stats,
    sessionSeconds,
    isActive,
    pauseReason,
    idleSecondsLeft,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    refreshFromServer,
    formatDuration: formatActiveDuration,
  }

  return (
    <ActiveTimeContext.Provider value={value}>
      {children}
    </ActiveTimeContext.Provider>
  )
}
