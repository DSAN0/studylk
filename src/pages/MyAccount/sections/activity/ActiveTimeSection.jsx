import { formatActiveDuration, useActiveTime } from '../../../../context/activeTimeHelpers'

const GOAL_OPTIONS = [30, 60, 120, 180, 240]

const PAUSE_LABELS = {
  hidden: 'Paused — Tab is hidden',
  unfocused: 'Paused — Browser window not focused',
  idle: 'Paused — No activity for 60s',
}

export default function ActiveTimeSection() {
  const {
    todaySeconds,
    totalSeconds,
    avgDailySeconds,
    streakDays,
    last7Days,
    sessionSeconds,
    isActive,
    pauseReason,
    idleSecondsLeft,
    dailyGoalMinutes,
    setDailyGoalMinutes,
  } = useActiveTime()

  const goalSeconds = dailyGoalMinutes * 60
  const goalPct = Math.min(100, Math.round((todaySeconds / Math.max(goalSeconds, 1)) * 100))
  const maxDaySeconds = Math.max(
    ...last7Days.map(d => d.seconds || 0),
    goalSeconds,
    60
  )

  return (
    <>
      <style>{`
        @keyframes atPulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(1.25); opacity: 0.65; }
        }
        .at-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
        }
        @media (max-width: 900px) {
          .at-stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 480px) {
          .at-stats-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* ── Live status header card ── */}
        <div
          style={{
            background: 'white',
            border: `1.5px solid ${isActive ? '#A7F3D0' : '#FDE68A'}`,
            borderRadius: 22,
            padding: '26px 28px',
            boxShadow: '0 2px 14px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 14px',
                  borderRadius: 50,
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  background: isActive ? '#ECFDF5' : '#FEF9E7',
                  border: `1.5px solid ${isActive ? '#6EE7B7' : '#FCD34D'}`,
                  color: isActive ? '#047857' : '#92400E',
                  marginBottom: 12,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: isActive ? '#10B981' : '#F59E0B',
                    animation: isActive ? 'atPulse 1.5s infinite' : 'none',
                  }}
                />
                {isActive ? 'Actively Studying Now' : (PAUSE_LABELS[pauseReason] || 'Paused')}
              </div>

              <h2
                style={{
                  fontFamily: "'Nunito', sans-serif",
                  fontWeight: 900,
                  fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                  color: '#1A3A1A',
                  marginBottom: 6,
                }}
              >
                Active Study Time
              </h2>
              <p style={{ fontSize: '0.88rem', color: '#5A7A5A', maxWidth: 520, lineHeight: 1.6 }}>
                Measures <strong>real active engagement</strong> on StudyLK — not idle time when the browser is just left open.
                Counting automatically pauses when you switch tabs, minimize the window, or stop interacting for 60 seconds.
              </p>
            </div>

            {/* Live Big Today Counter */}
            <div
              style={{
                background: isActive
                  ? 'linear-gradient(135deg, #ECFDF5, #D1FAE5)'
                  : '#F8FAFC',
                border: `1.5px solid ${isActive ? '#6EE7B7' : '#E2E8F0'}`,
                borderRadius: 18,
                padding: '16px 24px',
                textAlign: 'center',
                minWidth: 180,
              }}
            >
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Today (Active)
              </div>
              <div
                style={{
                  fontFamily: "'Nunito', sans-serif",
                  fontWeight: 900,
                  fontSize: '2.1rem',
                  color: isActive ? '#047857' : '#334155',
                  lineHeight: 1.15,
                  marginTop: 4,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatActiveDuration(todaySeconds, true)}
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: isActive ? '#059669' : '#94A3B8', marginTop: 4 }}>
                {isActive ? `Auto-pause in ${idleSecondsLeft}s if idle` : 'Move mouse or type to resume'}
              </div>
            </div>
          </div>

          {/* Daily Goal Progress */}
          <div style={{ marginTop: 22, paddingTop: 20, borderTop: '1.5px solid #EEF5EF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
              <div>
                <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1A3A1A' }}>
                  Daily Target: {formatActiveDuration(goalSeconds, false)}
                </span>
                <span style={{ marginLeft: 10, fontSize: '0.8rem', fontWeight: 700, color: '#047857' }}>
                  {goalPct}% completed
                </span>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {GOAL_OPTIONS.map(mins => {
                  const selected = dailyGoalMinutes === mins
                  return (
                    <button
                      key={mins}
                      onClick={() => setDailyGoalMinutes(mins)}
                      style={{
                        padding: '4px 12px',
                        borderRadius: 50,
                        border: selected ? 'none' : '1.5px solid #D5E8D8',
                        background: selected ? 'linear-gradient(135deg, #04AA6D, #047857)' : '#FFFFFF',
                        color: selected ? '#FFFFFF' : '#4A6A4A',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                      }}
                    >
                      {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                    </button>
                  )
                })}
              </div>
            </div>

            <div style={{ height: 10, background: '#E8F5E9', borderRadius: 99, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${goalPct}%`,
                  height: '100%',
                  background: goalPct >= 100
                    ? 'linear-gradient(90deg, #10B981, #047857)'
                    : 'linear-gradient(90deg, #4CAF50, #04AA6D)',
                  borderRadius: 99,
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
          </div>
        </div>

        {/* ── Metric cards ── */}
        <div className="at-stats-grid">
          <StatBox
            icon="🟢"
            label="Current Session"
            value={formatActiveDuration(sessionSeconds, true)}
            sub="Active this visit"
            color="#047857"
            bg="#ECFDF5"
            border="#A7F3D0"
          />
          <StatBox
            icon="📈"
            label="Daily Average"
            value={formatActiveDuration(avgDailySeconds, false)}
            sub="Active study days"
            color="#1D4ED8"
            bg="#EFF6FF"
            border="#BFDBFE"
          />
          <StatBox
            icon="🏅"
            label="Total Active Time"
            value={formatActiveDuration(totalSeconds, false)}
            sub="All-time recorded"
            color="#6D28D9"
            bg="#F5F3FF"
            border="#DDD6FE"
          />
          <StatBox
            icon="🔥"
            label="Active Streak"
            value={`${streakDays} ${streakDays === 1 ? 'day' : 'days'}`}
            sub="≥ 1 min active/day"
            color="#B45309"
            bg="#FEF9E7"
            border="#FDE68A"
          />
        </div>

        {/* ── Last 7 Days Bar Chart ── */}
        <div
          style={{
            background: 'white',
            border: '1.5px solid #E8F5E9',
            borderRadius: 22,
            padding: '24px 28px',
            boxShadow: '0 2px 14px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ fontFamily: "'Nunito', sans-serif", fontWeight: 900, fontSize: '1.05rem', color: '#1A3A1A' }}>
              📊 Last 7 Days — Active Study Time
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#7A9A7A', fontWeight: 600 }}>
              Only active interaction counted
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 10,
              alignItems: 'end',
              height: 180,
              paddingTop: 18,
            }}
          >
            {last7Days.map((day, idx) => {
              const pct = Math.max(day.seconds > 0 ? 6 : 2, Math.round((day.seconds / maxDaySeconds) * 100))
              const isToday = idx === last7Days.length - 1
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${formatActiveDuration(day.seconds, true)}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: isToday ? '#047857' : '#64748B', whiteSpace: 'nowrap' }}>
                    {day.seconds > 0 ? formatActiveDuration(day.seconds, false) : '—'}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 48,
                      height: `${pct}%`,
                      borderRadius: '10px 10px 4px 4px',
                      background: isToday
                        ? 'linear-gradient(180deg, #10B981, #047857)'
                        : day.seconds > 0
                          ? 'linear-gradient(180deg, #86EFAC, #4CAF50)'
                          : '#EEF2F0',
                      transition: 'height 0.4s ease',
                    }}
                  />
                  <span style={{ fontSize: '0.74rem', fontWeight: isToday ? 800 : 600, color: isToday ? '#1A3A1A' : '#7A9A7A' }}>
                    {isToday ? 'Today' : day.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── How tracking works ── */}
        <div
          style={{
            background: '#F0FAF2',
            border: '1.5px solid #C8E6C9',
            borderRadius: 18,
            padding: '18px 22px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 14,
          }}
        >
          <RuleItem icon="👁️" title="Visible Tab Only" desc="Stops instantly when you switch browser tabs or minimize." />
          <RuleItem icon="🖱️" title="Real Interaction" desc="Counts only while scrolling, clicking, typing, or reading actively." />
          <RuleItem icon="⏸️" title="60s Idle Guard" desc="Auto-pauses after 60 seconds with no mouse/keyboard activity." />
          <RuleItem icon="☁️" title="Saved to Account" desc="Synced securely to your student profile every 30 seconds." />
        </div>
      </div>
    </>
  )
}

function StatBox({ icon, label, value, sub, color, bg, border }) {
  return (
    <div
      style={{
        background: 'white',
        border: '1.5px solid #E8F5E9',
        borderRadius: 18,
        padding: '18px 20px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
      }}
    >
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 11,
          background: bg,
          border: `1.5px solid ${border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.1rem',
          marginBottom: 10,
        }}
      >
        {icon}
      </div>
      <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#7A9A7A', marginBottom: 4 }}>
        {label}
      </div>
      <div
        style={{
          fontFamily: "'Nunito', sans-serif",
          fontWeight: 900,
          fontSize: '1.45rem',
          color,
          lineHeight: 1.15,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: 3, fontWeight: 600 }}>
        {sub}
      </div>
    </div>
  )
}

function RuleItem({ icon, title, desc }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <span style={{ fontSize: '1.1rem', lineHeight: 1.2 }}>{icon}</span>
      <div>
        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1A3A1A' }}>{title}</div>
        <div style={{ fontSize: '0.74rem', color: '#5A7A5A', lineHeight: 1.45 }}>{desc}</div>
      </div>
    </div>
  )
}
