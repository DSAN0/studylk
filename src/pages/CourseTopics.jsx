import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getCourseSubjectTopics } from '../api/api'
import MathText from '../components/MathText'

const FONT_STACK = "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"

export default function CourseTopics() {
  const { courseId } = useParams()
  const navigate = useNavigate()

  const [course, setCourse] = useState(null)
  const [topics, setTopics] = useState([])
  const [progress, setProgress] = useState({ completed: 0, total: 0, percent: 0 })
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    getCourseSubjectTopics(courseId)
      .then(res => {
        if (cancelled) return
        const data = res.data || {}
        setCourse(data.course || null)
        setTopics(data.subject_topics || [])
        setProgress(data.progress || { completed: 0, total: 0, percent: 0 })
      })
      .catch(err => {
        if (cancelled) return
        const status = err.response?.status
        if (status === 401) {
          setError('Please log in to view course topics.')
        } else if (status === 403) {
          setError('Your enrollment for this course must be approved before accessing topics.')
        } else {
          setError(err.response?.data?.detail || 'Could not load topics. Please try again.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [courseId, retryKey])

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return topics
    return topics.filter(
      t =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
    )
  }, [topics, search])

  if (loading) {
    return (
      <main
        style={{
          minHeight: '100vh',
          paddingTop: 68,
          background: '#F4F8F4',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          fontFamily: FONT_STACK,
        }}
      >
        <style>{`@keyframes ctSpin { to { transform: rotate(360deg); } }`}</style>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: '3.5px solid #D1FAE5',
            borderTopColor: '#04AA6D',
            animation: 'ctSpin 0.8s linear infinite',
          }}
        />
        <p style={{ color: '#2E7D32', fontWeight: 700, fontSize: '0.95rem' }}>
          Loading topics…
        </p>
      </main>
    )
  }

  return (
    <>
      <style>{`
        @keyframes ctFadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .ct-page {
          min-height: 100vh;
          background: #F4F8F4;
          padding-top: 68px;
          font-family: ${FONT_STACK};
          color: #1A3A1A;
        }
        .ct-hero {
          background: linear-gradient(135deg, #ECFDF5 0%, #F0FAF2 100%);
          border-bottom: 1.5px solid #C8E6C9;
          padding: 40px 24px 36px;
          position: relative;
          overflow: hidden;
        }
        .ct-hero::before {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          background-image: radial-gradient(circle, rgba(4,170,109,0.11) 1.5px, transparent 1.5px);
          background-size: 28px 28px;
          mask-image: radial-gradient(ellipse 80% 100% at 0% 50%, black 0%, transparent 75%);
          -webkit-mask-image: radial-gradient(ellipse 80% 100% at 0% 50%, black 0%, transparent 75%);
        }
        .ct-hero-inner {
          max-width: 1120px;
          margin: 0 auto;
          position: relative;
        }
        .ct-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #FFFFFF;
          color: #047857;
          border: 1.5px solid #A7F3D0;
          border-radius: 50px;
          padding: 6px 16px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          margin-bottom: 18px;
          font-family: inherit;
          transition: background 0.15s;
        }
        .ct-back-btn:hover { background: #ECFDF5; }
        .ct-hero-grid {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 24px;
          flex-wrap: wrap;
        }
        .ct-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #D1FAE5;
          color: #047857;
          border: 1px solid #6EE7B7;
          border-radius: 50px;
          padding: 4px 13px;
          font-size: 0.72rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          margin-bottom: 12px;
        }
        .ct-title {
          font-family: 'Noto Sans Sinhala', 'Nunito', sans-serif;
          font-weight: 900;
          font-size: clamp(1.8rem, 4vw, 2.5rem);
          color: #0F2E14;
          line-height: 1.15;
          margin-bottom: 8px;
        }
        .ct-sub {
          font-size: 0.96rem;
          color: #4A6A4A;
          max-width: 560px;
          line-height: 1.6;
        }
        .ct-progress-box {
          background: #FFFFFF;
          border: 1.5px solid #A7F3D0;
          border-radius: 18px;
          padding: 16px 20px;
          min-width: 240px;
          box-shadow: 0 4px 16px rgba(4,170,109,0.08);
        }
        .ct-prog-top {
          display: flex;
          justify-content: space-between;
          font-size: 0.76rem;
          font-weight: 800;
          color: #475569;
          margin-bottom: 7px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .ct-prog-track {
          height: 8px;
          background: #E2ECE4;
          border-radius: 99px;
          overflow: hidden;
        }
        .ct-prog-fill {
          height: 100%;
          background: linear-gradient(90deg, #04AA6D, #047857);
          border-radius: 99px;
          transition: width 0.35s ease;
        }
        .ct-prog-meta {
          font-size: 0.74rem;
          color: #64748B;
          font-weight: 600;
          margin-top: 6px;
        }

        .ct-body {
          max-width: 1120px;
          margin: 0 auto;
          padding: 32px 24px 80px;
        }
        .ct-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 24px;
        }
        .ct-search-wrap {
          position: relative;
          width: 100%;
          max-width: 340px;
        }
        .ct-search-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 0.85rem;
          opacity: 0.6;
          pointer-events: none;
        }
        .ct-search {
          width: 100%;
          padding: 10px 14px 10px 36px;
          border-radius: 50px;
          border: 1.5px solid #D5E3D8;
          background: #FFFFFF;
          color: #0F172A;
          font-family: inherit;
          font-size: 0.9rem;
          outline: none;
        }
        .ct-search:focus {
          border-color: #04AA6D;
          box-shadow: 0 0 0 3px rgba(4,170,109,0.14);
        }
        .ct-count {
          font-size: 0.82rem;
          font-weight: 700;
          color: #4A6A4A;
          background: #FFFFFF;
          border: 1.5px solid #D5E3D8;
          border-radius: 50px;
          padding: 6px 14px;
        }

        .ct-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 20px;
        }
        .ct-card {
          background: #FFFFFF;
          border: 1.5px solid #DCE8DE;
          border-radius: 22px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          box-shadow: 0 2px 14px rgba(0,0,0,0.04);
          transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
          animation: ctFadeUp 0.35s ease both;
          text-align: left;
          font-family: inherit;
        }
        .ct-card:hover {
          transform: translateY(-5px);
          border-color: #04AA6D;
          box-shadow: 0 14px 36px rgba(4,170,109,0.13);
        }
        .ct-card.done {
          border-color: #6EE7B7;
          background: linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%);
        }
        .ct-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
        }
        .ct-card-icon {
          width: 52px;
          height: 52px;
          border-radius: 15px;
          background: linear-gradient(135deg, #ECFDF5, #D1FAE5);
          border: 1.5px solid #A7F3D0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          flex-shrink: 0;
        }
        .ct-num-pill {
          font-size: 0.7rem;
          font-weight: 800;
          padding: 3px 10px;
          border-radius: 50px;
          background: #F1F5F2;
          color: #4A6A4A;
          border: 1px solid #D5E3D8;
          white-space: nowrap;
        }
        .ct-num-pill.done {
          background: #DCFCE7;
          color: #166534;
          border-color: #86EFAC;
        }
        .ct-card-title {
          font-family: 'Noto Sans Sinhala', 'Nunito', sans-serif;
          font-size: 1.2rem;
          font-weight: 900;
          color: #0F2E14;
          line-height: 1.3;
          margin-bottom: 8px;
        }
        .ct-card-desc {
          font-size: 0.88rem;
          color: #5A7A5A;
          line-height: 1.65;
          margin-bottom: 16px;
          flex: 1;
        }
        .ct-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-bottom: 16px;
        }
        .ct-chip {
          font-size: 0.72rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 50px;
          background: #F4F8F4;
          color: #334155;
          border: 1px solid #E2ECE4;
        }
        .ct-card-prog {
          margin-bottom: 18px;
        }
        .ct-open-btn {
          width: 100%;
          padding: 11px 18px;
          border-radius: 50px;
          border: none;
          background: linear-gradient(135deg, #04AA6D, #047857);
          color: #FFFFFF;
          font-family: inherit;
          font-size: 0.88rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          box-shadow: 0 4px 12px rgba(4,170,109,0.28);
          transition: opacity 0.15s;
        }
        .ct-card:hover .ct-open-btn { opacity: 0.94; }

        .ct-empty {
          text-align: center;
          padding: 64px 24px;
          background: #FFFFFF;
          border: 1.5px dashed #CBD5E1;
          border-radius: 22px;
        }
      `}</style>

      <main className="ct-page">
        <section className="ct-hero">
          <div className="ct-hero-inner">
            <button
              type="button"
              className="ct-back-btn"
              onClick={() => navigate(`/my-courses/${courseId}/overview`)}
            >
              ← Back to Course Content
            </button>

            <div className="ct-hero-grid">
              <div>
                <div className="ct-badge">📚 Course Topics</div>
                <h1 className="ct-title">Topics</h1>
                <p className="ct-sub">
                  {course?.title ? `${course.title} — ` : ''}
                  Choose a topic below to start reading lessons, viewing diagrams, and practicing questions.
                </p>
              </div>

              {progress.total > 0 && (
                <div className="ct-progress-box">
                  <div className="ct-prog-top">
                    <span>Course Progress</span>
                    <span style={{ color: '#04AA6D' }}>{progress.percent}%</span>
                  </div>
                  <div className="ct-prog-track">
                    <div
                      className="ct-prog-fill"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                  <div className="ct-prog-meta">
                    {progress.completed} of {progress.total} lessons completed
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="ct-body">
          {error ? (
            <div className="ct-empty">
              <div style={{ fontSize: '2.6rem', marginBottom: 12 }}>🔒</div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A', marginBottom: 8 }}>
                Unable to Open Topics
              </h2>
              <p style={{ color: '#475569', fontSize: '0.92rem', marginBottom: 20 }}>
                {error}
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ct-back-btn"
                  style={{ marginBottom: 0, padding: '10px 20px' }}
                  onClick={() => navigate(`/my-courses/${courseId}/overview`)}
                >
                  ← Back to Course
                </button>
                <button
                  type="button"
                  className="ct-open-btn"
                  style={{ width: 'auto', padding: '10px 22px', cursor: 'pointer' }}
                  onClick={() => {
                    setLoading(true)
                    setError('')
                    setRetryKey(k => k + 1)
                  }}
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="ct-toolbar">
                <div className="ct-search-wrap">
                  <span className="ct-search-icon">🔍</span>
                  <input
                    type="text"
                    className="ct-search"
                    placeholder="Search topics…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <span className="ct-count">
                  {filteredTopics.length} {filteredTopics.length === 1 ? 'Topic' : 'Topics'}
                </span>
              </div>

              {filteredTopics.length === 0 ? (
                <div className="ct-empty">
                  <div style={{ fontSize: '2.8rem', marginBottom: 12 }}>📭</div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F2E14', marginBottom: 6 }}>
                    {search ? 'No matching topics found' : 'Topics Coming Soon'}
                  </h2>
                  <p style={{ color: '#64748B', fontSize: '0.92rem' }}>
                    {search
                      ? 'Try a different keyword.'
                      : 'Your teacher has not added any topics for this course yet.'}
                  </p>
                </div>
              ) : (
                <div className="ct-grid">
                  {filteredTopics.map((topic, idx) => (
                    <button
                      key={topic.id}
                      type="button"
                      className={`ct-card ${topic.is_completed ? 'done' : ''}`}
                      style={{ animationDelay: `${Math.min(idx * 0.05, 0.35)}s` }}
                      onClick={() => navigate(`/my-courses/${courseId}/topics/${topic.id}`)}
                    >
                      <div className="ct-card-top">
                        <div className="ct-card-icon">{topic.icon || '📘'}</div>
                        <span className={`ct-num-pill ${topic.is_completed ? 'done' : ''}`}>
                          {topic.is_completed ? '✓ Completed' : `Topic ${String(idx + 1).padStart(2, '0')}`}
                        </span>
                      </div>

                      <div className="ct-card-title">{topic.title}</div>

                      {topic.description && (
                        <div className="ct-card-desc">
                          <MathText text={topic.description} />
                        </div>
                      )}

                      <div className="ct-chips">
                        <span className="ct-chip">
                          📑 {topic.main_topic_count || 0} Main
                        </span>
                        <span className="ct-chip">
                          📄 {topic.sub_topic_count || 0} Sub
                        </span>
                        {topic.question_count > 0 && (
                          <span className="ct-chip" style={{ background: '#ECFDF5', color: '#047857', borderColor: '#A7F3D0' }}>
                            ✅ {topic.question_count} Questions
                          </span>
                        )}
                      </div>

                      {topic.total_lessons > 0 && (
                        <div className="ct-card-prog">
                          <div className="ct-prog-top" style={{ marginBottom: 5 }}>
                            <span>Progress</span>
                            <span style={{ color: '#04AA6D' }}>{topic.percent}%</span>
                          </div>
                          <div className="ct-prog-track" style={{ height: 6 }}>
                            <div
                              className="ct-prog-fill"
                              style={{ width: `${topic.percent}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="ct-open-btn">
                        Open Topic →
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </>
  )
}
