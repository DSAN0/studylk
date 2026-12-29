import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { studentDailyQuestions, studentSubmitDailyQuestion } from '../api/api'
import MathText from '../components/MathText'

const FONT_STACK = "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"

export default function DailyQuestions() {
  const { courseId } = useParams()
  const navigate = useNavigate()

  const [course, setCourse] = useState(null)
  const [todayDate, setTodayDate] = useState('')
  const [todayQuestions, setTodayQuestions] = useState([])
  const [pastQuestions, setPastQuestions] = useState([])
  const [attempts, setAttempts] = useState({})
  const [drafts, setDrafts] = useState({})
  const [retrying, setRetrying] = useState({})
  const [submitting, setSubmitting] = useState({})
  const [activeTab, setActiveTab] = useState('today') // 'today' | 'past'
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [zoomImg, setZoomImg] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await studentDailyQuestions(courseId)
        if (cancelled) return
        const payload = res.data
        // Handle both updated object shape and legacy array shape cleanly
        if (Array.isArray(payload)) {
          setTodayQuestions(payload)
          setPastQuestions([])
        } else {
          setCourse(payload.course || null)
          setTodayDate(payload.today || '')
          const tq = payload.questions || []
          const pq = payload.past_questions || []
          setTodayQuestions(tq)
          setPastQuestions(pq)
          setAttempts(payload.attempts || {})
          if (tq.length === 0 && pq.length > 0) {
            setActiveTab('past')
          }
        }
      } catch (err) {
        if (cancelled) return
        if (err.response?.status === 401) {
          navigate('/login')
          return
        }
        setError(err.response?.data?.detail || 'Could not load daily questions.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [courseId, navigate])

  async function handleSubmit(questionId) {
    const selected = drafts[questionId]
    if (!selected || submitting[questionId]) return

    setSubmitting(prev => ({ ...prev, [questionId]: true }))
    try {
      const res = await studentSubmitDailyQuestion({
        questionId,
        selected_answer: selected,
      })
      setAttempts(prev => ({ ...prev, [String(questionId)]: res.data }))
      setRetrying(prev => ({ ...prev, [questionId]: false }))
    } catch (err) {
      alert(err.response?.data?.detail || 'Could not submit answer. Please try again.')
    } finally {
      setSubmitting(prev => ({ ...prev, [questionId]: false }))
    }
  }

  const visibleList = activeTab === 'today' ? todayQuestions : pastQuestions
  const totalAnswered = visibleList.filter(q => attempts[String(q.id)]).length
  const totalCorrect = visibleList.filter(q => attempts[String(q.id)]?.is_correct).length

  if (loading) {
    return (
      <main style={{
        minHeight: '100vh', paddingTop: 68, background: '#F4F8F4',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 12, fontFamily: FONT_STACK,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          border: '3px solid #D1FAE5', borderTopColor: '#04AA6D',
          animation: 'dqSpin 0.8s linear infinite',
        }} />
        <style>{`@keyframes dqSpin { to { transform: rotate(360deg); } }`}</style>
        <p style={{ color: '#2E7D32', fontWeight: 700, fontSize: '0.92rem' }}>Loading daily questions…</p>
      </main>
    )
  }

  return (
    <>
      <style>{`
        .dq-page {
          min-height: 100vh;
          background: #F4F8F4;
          padding-top: 68px;
          font-family: ${FONT_STACK};
          color: #1A3A1A;
        }
        .dq-hero {
          background: linear-gradient(135deg, #FEF9E7 0%, #FFFBEB 100%);
          border-bottom: 1.5px solid #FDE68A;
          padding: 36px 24px 32px;
        }
        .dq-hero-inner { max-width: 900px; margin: 0 auto; }
        .dq-back-btn {
          display: inline-flex; align-items: center; gap: 6px;
          background: #FFFFFF; border: 1.5px solid #FCD34D; color: #92400E;
          border-radius: 50px; padding: 6px 16px; font-size: 0.8rem; font-weight: 700;
          cursor: pointer; font-family: inherit; margin-bottom: 16px;
        }
        .dq-back-btn:hover { background: #FEF3C7; }
        .dq-title {
          font-family: 'Nunito', sans-serif;
          font-weight: 900;
          font-size: clamp(1.7rem, 3.5vw, 2.3rem);
          color: #1A3A1A;
          margin-bottom: 6px;
        }
        .dq-sub { font-size: 0.94rem; color: #5A7A5A; }
        .dq-body { max-width: 900px; margin: 0 auto; padding: 28px 24px 72px; }
        .dq-toolbar {
          display: flex; justify-content: space-between; align-items: center;
          gap: 12px; flex-wrap: wrap; margin-bottom: 22px;
        }
        .dq-tabs { display: flex; gap: 8px; }
        .dq-tab {
          padding: 8px 16px; border-radius: 50px; border: 1.5px solid #D5E3D8;
          background: #FFFFFF; color: #4A6A4A; font-size: 0.84rem; font-weight: 700;
          cursor: pointer; font-family: inherit;
        }
        .dq-tab.active {
          background: linear-gradient(135deg, #F59E0B, #B45309);
          border-color: transparent; color: #FFFFFF;
          box-shadow: 0 3px 10px rgba(245,158,11,0.3);
        }
        .dq-score {
          background: #FFFFFF; border: 1.5px solid #FDE68A; border-radius: 12px;
          padding: 7px 14px; font-size: 0.82rem; font-weight: 800; color: #92400E;
        }
        .dq-card {
          background: #FFFFFF; border: 1.5px solid #E2ECE4; border-radius: 18px;
          padding: 22px; margin-bottom: 16px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.03);
        }
        .dq-card.correct { border-color: #4ADE80; }
        .dq-card.wrong { border-color: #FCA5A5; }
        .dq-card-top {
          display: flex; justify-content: space-between; align-items: center;
          gap: 10px; margin-bottom: 12px; flex-wrap: wrap;
        }
        .dq-date-pill {
          background: #FEF9E7; border: 1px solid #FDE68A; color: #92400E;
          border-radius: 50px; padding: 3px 11px; font-size: 0.72rem; font-weight: 800;
        }
        .dq-status-pill {
          border-radius: 50px; padding: 3px 11px; font-size: 0.76rem; font-weight: 800;
        }
        .dq-status-pill.ok { background: #DCFCE7; color: #166534; }
        .dq-status-pill.bad { background: #FEE2E2; color: #991B1B; }
        .dq-qtext {
          font-size: 1.04rem; font-weight: 700; color: #0F172A;
          line-height: 1.85; margin-bottom: 14px;
        }
        .dq-img {
          max-width: 100%; max-height: 320px; border-radius: 10px;
          border: 1px solid #E2E8F0; background: #FFFFFF;
          margin-bottom: 14px; cursor: zoom-in; object-fit: contain;
        }
        .dq-opt {
          display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;
          padding: 11px 14px; border-radius: 12px; border: 1.5px solid #CBD5E1;
          background: #FFFFFF; color: #1E293B; font-family: inherit;
          font-size: 0.96rem; line-height: 1.65; cursor: pointer;
          margin-bottom: 8px; transition: all 0.14s;
        }
        .dq-opt:hover:not(:disabled) { border-color: #F59E0B; background: #FFFBEB; }
        .dq-opt:disabled { cursor: default; }
        .dq-opt.selected { border-color: #F59E0B; background: #FEF9E7; }
        .dq-opt.correct { border-color: #16A34A; background: #DCFCE7; color: #14532D; font-weight: 700; }
        .dq-opt.wrong { border-color: #DC2626; background: #FEE2E2; color: #7F1D1D; }
        .dq-letter {
          width: 28px; height: 28px; border-radius: 50%;
          background: #F1F5F9; color: #334155; font-weight: 800; font-size: 0.82rem;
          display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .dq-opt.selected .dq-letter { background: #F59E0B; color: #FFFFFF; }
        .dq-opt.correct .dq-letter { background: #16A34A; color: #FFFFFF; }
        .dq-opt.wrong .dq-letter { background: #DC2626; color: #FFFFFF; }
        .dq-submit-btn {
          background: linear-gradient(135deg, #F59E0B, #B45309);
          color: #FFFFFF; border: none; border-radius: 50px;
          padding: 9px 22px; font-size: 0.88rem; font-weight: 800;
          cursor: pointer; font-family: inherit; margin-top: 6px;
        }
        .dq-submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .dq-retry-btn {
          background: #FFFFFF; color: #334155; border: 1.5px solid #CBD5E1;
          border-radius: 50px; padding: 8px 18px; font-size: 0.84rem;
          font-weight: 700; cursor: pointer; font-family: inherit; margin-top: 6px;
        }
        .dq-exp {
          margin-top: 14px; background: #ECFDF5; border: 1.5px solid #A7F3D0;
          border-left: 4px solid #04AA6D; border-radius: 10px; padding: 14px 16px;
        }
        .dq-empty {
          text-align: center; padding: 48px 24px; background: #FFFFFF;
          border: 1.5px dashed #CBD5E1; border-radius: 18px; color: #64748B;
        }
        .dq-lightbox {
          position: fixed; inset: 0; background: rgba(15,23,42,0.88);
          display: flex; align-items: center; justify-content: center; padding: 24px; z-index: 200;
        }
        .dq-lightbox img { max-width: 92vw; max-height: 85vh; border-radius: 10px; background: #FFFFFF; }
      `}</style>

      <main className="dq-page">
        <section className="dq-hero">
          <div className="dq-hero-inner">
            <button
              className="dq-back-btn"
              onClick={() => navigate(`/my-courses/${courseId}/overview`)}
            >
              ← Back to Course Content
            </button>
            <h1 className="dq-title">✏️ Daily Questions</h1>
            <p className="dq-sub">
              {course?.title ? `${course.title} · ` : ''}
              Practice Sinhala & arithmetic questions set by your teacher{todayDate ? ` · Today: ${todayDate}` : ''}.
            </p>
          </div>
        </section>

        <div className="dq-body">
          {error && (
            <div style={{
              background: '#FEE2E2', border: '1.5px solid #FCA5A5', color: '#991B1B',
              borderRadius: 14, padding: '14px 18px', marginBottom: 20, fontWeight: 600,
            }}>
              ⚠️ {error}
            </div>
          )}

          <div className="dq-toolbar">
            <div className="dq-tabs">
              <button
                className={`dq-tab ${activeTab === 'today' ? 'active' : ''}`}
                onClick={() => setActiveTab('today')}
              >
                📅 Today ({todayQuestions.length})
              </button>
              <button
                className={`dq-tab ${activeTab === 'past' ? 'active' : ''}`}
                onClick={() => setActiveTab('past')}
              >
                🗂 Previous Days ({pastQuestions.length})
              </button>
            </div>

            {visibleList.length > 0 && (
              <div className="dq-score">
                Score: {totalCorrect}/{visibleList.length} ({totalAnswered} answered)
              </div>
            )}
          </div>

          {visibleList.length === 0 ? (
            <div className="dq-empty">
              <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>📭</div>
              <p style={{ fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                {activeTab === 'today' ? 'No daily questions posted for today.' : 'No previous daily questions yet.'}
              </p>
              {activeTab === 'today' && pastQuestions.length > 0 && (
                <button
                  className="dq-submit-btn"
                  style={{ marginTop: 14 }}
                  onClick={() => setActiveTab('past')}
                >
                  Practice Previous Days →
                </button>
              )}
            </div>
          ) : (
            visibleList.map((q, idx) => {
              const att = attempts[String(q.id)]
              const showResult = !!att && !retrying[q.id]
              const selected = showResult ? att.selected_answer : (drafts[q.id] || '')

              return (
                <article
                  key={q.id}
                  className={`dq-card ${showResult ? (att.is_correct ? 'correct' : 'wrong') : ''}`}
                >
                  <div className="dq-card-top">
                    <span className="dq-date-pill">Q{idx + 1} · {q.active_date}</span>
                    {showResult && (
                      <span className={`dq-status-pill ${att.is_correct ? 'ok' : 'bad'}`}>
                        {att.is_correct ? '✓ Correct' : `✕ Incorrect (Answer: ${att.correct_answer})`}
                      </span>
                    )}
                  </div>

                  {q.question_text && (
                    <div className="dq-qtext">
                      <MathText text={q.question_text} />
                    </div>
                  )}
                  {q.question_image_url && (
                    <img
                      src={q.question_image_url}
                      alt="Question"
                      className="dq-img"
                      onClick={() => setZoomImg(q.question_image_url)}
                    />
                  )}

                  {['A', 'B', 'C', 'D'].map(opt => {
                    const txt = q[`option_${opt.toLowerCase()}`]
                    const isCorr = showResult && att.correct_answer === opt
                    const isBad = showResult && att.selected_answer === opt && !att.is_correct
                    const isSel = !showResult && selected === opt
                    let cls = 'dq-opt'
                    if (isCorr) cls += ' correct'
                    else if (isBad) cls += ' wrong'
                    else if (isSel) cls += ' selected'

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={showResult || !!submitting[q.id]}
                        className={cls}
                        onClick={() => setDrafts(prev => ({ ...prev, [q.id]: opt }))}
                      >
                        <span className="dq-letter">{opt}</span>
                        <span style={{ flex: 1 }}>
                          <MathText text={txt} />
                        </span>
                        {isCorr && <strong>✓</strong>}
                        {isBad && <strong>✕</strong>}
                      </button>
                    )
                  })}

                  {!showResult ? (
                    <button
                      type="button"
                      className="dq-submit-btn"
                      disabled={!drafts[q.id] || !!submitting[q.id]}
                      onClick={() => handleSubmit(q.id)}
                    >
                      {submitting[q.id] ? 'Checking…' : 'Check Answer'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="dq-retry-btn"
                      onClick={() => {
                        setRetrying(prev => ({ ...prev, [q.id]: true }))
                        setDrafts(prev => ({ ...prev, [q.id]: '' }))
                      }}
                    >
                      ↻ Try Again
                    </button>
                  )}

                  {showResult && (att.explanation || att.explanation_image_url) && (
                    <div className="dq-exp">
                      <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase', marginBottom: 4 }}>
                        💡 Explanation
                      </div>
                      {att.explanation && (
                        <div style={{ fontSize: '0.94rem', lineHeight: 1.8 }}>
                          <MathText text={att.explanation} />
                        </div>
                      )}
                      {att.explanation_image_url && (
                        <img
                          src={att.explanation_image_url}
                          alt="Explanation"
                          className="dq-img"
                          style={{ marginTop: 10, marginBottom: 0 }}
                          onClick={() => setZoomImg(att.explanation_image_url)}
                        />
                      )}
                    </div>
                  )}
                </article>
              )
            })
          )}
        </div>
      </main>

      {zoomImg && (
        <div className="dq-lightbox" onClick={() => setZoomImg(null)}>
          <img src={zoomImg} alt="Preview" onClick={e => e.stopPropagation()} />
        </div>
      )}
    </>
  )
}
