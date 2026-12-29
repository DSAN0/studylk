import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  getStartCourseSyllabus,
  getStartCourseTopicDetail,
  submitStartCourseQuestion,
  updateStartCourseProgress,
} from '../api/api'
import MathText from '../components/MathText'

const CALLOUT_STYLES = {
  text:       { bg: null,      border: null,      accent: null,      label: null,         icon: null },
  definition: { bg: '#EFF6FF', border: '#BFDBFE', accent: '#1D4ED8', label: 'Definition', icon: '📘' },
  example:    { bg: '#F1F5F9', border: '#CBD5E1', accent: '#04AA6D', label: 'Example',    icon: '📝' },
  note:       { bg: '#FFFFCC', border: '#FDE047', accent: '#A16207', label: 'Note',       icon: '💡' },
  important:  { bg: '#FEF2F2', border: '#FECACA', accent: '#B91C1C', label: 'Important',  icon: '⚠️' },
  formula:    { bg: '#ECFDF5', border: '#A7F3D0', accent: '#047857', label: 'Formula',    icon: '🔢' },
  summary:    { bg: '#F5F3FF', border: '#DDD6FE', accent: '#6D28D9', label: 'Summary',    icon: '📋' },
  image:      { bg: '#F8FAFC', border: '#E2E8F0', accent: '#334155', label: 'Photo',      icon: '🖼️' },
}

const FONT_STACK = "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"

function flattenLessons(mainTopics) {
  const flat = []
  for (const mt of mainTopics) {
    const subs = mt.sub_topics || []
    // Include main topic as navigable if it has content/questions OR no sub-topics
    if (mt.content_count > 0 || mt.question_count > 0 || subs.length === 0) {
      flat.push({
        type: 'main',
        id: mt.id,
        title: mt.title,
        mainId: mt.id,
        mainTitle: mt.title,
      })
    }
    for (const st of subs) {
      flat.push({
        type: 'sub',
        id: st.id,
        title: st.title,
        mainId: mt.id,
        mainTitle: mt.title,
      })
    }
  }
  return flat
}

export default function StartCourse() {
  const { courseId, subjectTopicId } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [course, setCourse] = useState(null)
  const [subjectTopic, setSubjectTopic] = useState(null)
  const [mainTopics, setMainTopics] = useState([])
  const [expandedMains, setExpandedMains] = useState({})
  const [searchQuery, setSearchQuery] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [activeRef, setActiveRef] = useState(null) // { type: 'main'|'sub', id: number }
  const [topicData, setTopicData] = useState(null)
  const [contentBlocks, setContentBlocks] = useState([])
  const [questions, setQuestions] = useState([])
  const [attempts, setAttempts] = useState({})
  const [draftSelections, setDraftSelections] = useState({})
  const [submittingQ, setSubmittingQ] = useState({})
  const [retryingQ, setRetryingQ] = useState({})
  const [markingComplete, setMarkingComplete] = useState(false)

  const [loadingSyllabus, setLoadingSyllabus] = useState(true)
  const [loadingTopic, setLoadingTopic] = useState(false)
  const [pageError, setPageError] = useState('')
  const [topicError, setTopicError] = useState('')
  const [zoomImage, setZoomImage] = useState(null)

  const contentScrollRef = useRef(null)

  const flatLessons = useMemo(() => flattenLessons(mainTopics), [mainTopics])

  // Compute progress from mainTopics state
  const progress = useMemo(() => {
    let total = 0
    let completed = 0
    for (const mt of mainTopics) {
      const subs = mt.sub_topics || []
      if (mt.content_count > 0 || mt.question_count > 0 || subs.length === 0) {
        total += 1
        if (mt.is_completed) completed += 1
      }
      for (const st of subs) {
        total += 1
        if (st.is_completed) completed += 1
      }
    }
    return {
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    }
  }, [mainTopics])

  // Filtered tree for sidebar search
  const filteredMainTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return mainTopics
    return mainTopics
      .map(mt => {
        const mainMatch = (mt.title || '').toLowerCase().includes(q)
        const matchingSubs = (mt.sub_topics || []).filter(st =>
          (st.title || '').toLowerCase().includes(q)
        )
        if (mainMatch) return mt
        if (matchingSubs.length > 0) return { ...mt, sub_topics: matchingSubs }
        return null
      })
      .filter(Boolean)
  }, [mainTopics, searchQuery])

  async function openTopic(type, id, closeDrawer = true) {
    setActiveRef({ type, id })
    setSearchParams({ type, topic: String(id) }, { replace: true })
    if (closeDrawer) setSidebarOpen(false)

    // Ensure parent main topic is expanded if opening a sub topic
    if (type === 'sub') {
      const parent = mainTopics.find(mt => (mt.sub_topics || []).some(st => st.id === id))
      if (parent) {
        setExpandedMains(prev => ({ ...prev, [parent.id]: true }))
      }
    }

    setLoadingTopic(true)
    setTopicError('')
    setTopicData(null)
    setContentBlocks([])
    setQuestions([])
    setAttempts({})
    setDraftSelections({})
    setRetryingQ({})

    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTo({ top: 0, behavior: 'instant' })
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }

    try {
      const res = await getStartCourseTopicDetail(type, id)
      setTopicData(res.data.topic)
      setContentBlocks(res.data.content_blocks || [])
      setQuestions(res.data.questions || [])
      setAttempts(res.data.attempts || {})
    } catch (err) {
      setTopicError(err.response?.data?.detail || 'Could not load this topic.')
    } finally {
      setLoadingTopic(false)
    }
  }

  async function loadSyllabus() {
    setLoadingSyllabus(true)
    setPageError('')
    try {
      const res = await getStartCourseSyllabus(courseId, subjectTopicId || null)
      const data = res.data || {}
      setCourse(data.course || null)
      setSubjectTopic(data.subject_topic || null)
      const mts = data.main_topics || []
      setMainTopics(mts)

      const initialExpanded = {}
      mts.forEach(mt => { initialExpanded[mt.id] = true })
      setExpandedMains(initialExpanded)

      const qType = searchParams.get('type')
      const qId = Number(searchParams.get('topic'))
      const flat = flattenLessons(mts)

      let target = null
      if ((qType === 'main' || qType === 'sub') && qId) {
        const exists = mts.some(mt =>
          qType === 'main'
            ? mt.id === qId
            : (mt.sub_topics || []).some(st => st.id === qId)
        )
        if (exists) target = { type: qType, id: qId }
      }
      if (!target && flat.length > 0) {
        target = { type: flat[0].type, id: flat[0].id }
      } else if (!target && mts.length > 0) {
        target = { type: 'main', id: mts[0].id }
      }

      if (target) {
        await openTopic(target.type, target.id, false)
      }
    } catch (err) {
      const status = err.response?.status
      if (status === 401) {
        setPageError('Please log in to access this course.')
      } else if (status === 403) {
        setPageError('Your enrollment for this course must be approved before you can start learning.')
      } else {
        setPageError(err.response?.data?.detail || 'Could not load course content. Please try again.')
      }
    } finally {
      setLoadingSyllabus(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    async function init() {
      try {
        const res = await getStartCourseSyllabus(courseId, subjectTopicId || null)
        if (cancelled) return
        const data = res.data || {}
        setCourse(data.course || null)
        setSubjectTopic(data.subject_topic || null)
        const mts = data.main_topics || []
        setMainTopics(mts)

        const initialExpanded = {}
        mts.forEach(mt => { initialExpanded[mt.id] = true })
        setExpandedMains(initialExpanded)

        const qType = searchParams.get('type')
        const qId = Number(searchParams.get('topic'))
        const flat = flattenLessons(mts)

        let target = null
        if ((qType === 'main' || qType === 'sub') && qId) {
          const exists = mts.some(mt =>
            qType === 'main'
              ? mt.id === qId
              : (mt.sub_topics || []).some(st => st.id === qId)
          )
          if (exists) target = { type: qType, id: qId }
        }
        if (!target && flat.length > 0) {
          target = { type: flat[0].type, id: flat[0].id }
        } else if (!target && mts.length > 0) {
          target = { type: 'main', id: mts[0].id }
        }

        if (target) {
          await openTopic(target.type, target.id, false)
        }
      } catch (err) {
        if (cancelled) return
        const status = err.response?.status
        if (status === 401) {
          setPageError('Please log in to access this course.')
        } else if (status === 403) {
          setPageError('Your enrollment for this course must be approved before you can start learning.')
        } else {
          setPageError(err.response?.data?.detail || 'Could not load course content. Please try again.')
        }
      } finally {
        if (!cancelled) setLoadingSyllabus(false)
      }
    }
    init()
    return () => { cancelled = true }
  }, [courseId, subjectTopicId]) // eslint-disable-line react-hooks/exhaustive-deps

  function updateLocalCompletion(type, id, completed) {
    setMainTopics(prev =>
      prev.map(mt => {
        if (type === 'main' && mt.id === id) {
          return { ...mt, is_completed: completed }
        }
        if (type === 'sub') {
          return {
            ...mt,
            sub_topics: (mt.sub_topics || []).map(st =>
              st.id === id ? { ...st, is_completed: completed } : st
            ),
          }
        }
        return mt
      })
    )
    setTopicData(prev => (prev && prev.type === type && prev.id === id ? { ...prev, is_completed: completed } : prev))
  }

  async function toggleComplete(forceValue = null) {
    if (!activeRef || !topicData || markingComplete) return
    const nextVal = forceValue !== null ? forceValue : !topicData.is_completed
    setMarkingComplete(true)
    try {
      await updateStartCourseProgress({
        topic_type: activeRef.type,
        topic_id: activeRef.id,
        is_completed: nextVal,
      })
      updateLocalCompletion(activeRef.type, activeRef.id, nextVal)
    } catch (err) {
      console.error('Progress update failed:', err)
    } finally {
      setMarkingComplete(false)
    }
  }

  async function handleSubmitAnswer(questionId) {
    const selected = draftSelections[questionId]
    if (!selected || submittingQ[questionId]) return

    setSubmittingQ(prev => ({ ...prev, [questionId]: true }))
    try {
      const res = await submitStartCourseQuestion({
        question_id: questionId,
        selected_answer: selected,
      })
      setAttempts(prev => ({ ...prev, [String(questionId)]: res.data }))
      setRetryingQ(prev => ({ ...prev, [questionId]: false }))
    } catch (err) {
      alert(err.response?.data?.detail || 'Could not submit answer. Please try again.')
    } finally {
      setSubmittingQ(prev => ({ ...prev, [questionId]: false }))
    }
  }

  function handleRetryQuestion(questionId) {
    setRetryingQ(prev => ({ ...prev, [questionId]: true }))
    setDraftSelections(prev => ({ ...prev, [questionId]: '' }))
  }

  function toggleMainExpand(mainId) {
    setExpandedMains(prev => ({ ...prev, [mainId]: !prev[mainId] }))
  }

  const activeFlatIdx = activeRef
    ? flatLessons.findIndex(item => item.type === activeRef.type && item.id === activeRef.id)
    : -1
  const prevLesson = activeFlatIdx > 0 ? flatLessons[activeFlatIdx - 1] : null
  const nextLesson = activeFlatIdx >= 0 && activeFlatIdx < flatLessons.length - 1 ? flatLessons[activeFlatIdx + 1] : null

  async function handleNext() {
    if (activeRef && topicData && !topicData.is_completed) {
      updateStartCourseProgress({
        topic_type: activeRef.type,
        topic_id: activeRef.id,
        is_completed: true,
      })
        .then(() => updateLocalCompletion(activeRef.type, activeRef.id, true))
        .catch(() => {})
    }
    if (nextLesson) {
      await openTopic(nextLesson.type, nextLesson.id)
    }
  }

  // Current main topic object when viewing a main topic
  const activeMainObj = activeRef?.type === 'main'
    ? mainTopics.find(mt => mt.id === activeRef.id) || null
    : null

  // Quiz score summary for current topic
  const quizSummary = useMemo(() => {
    const total = questions.length
    let answered = 0
    let correct = 0
    for (const q of questions) {
      const att = attempts[String(q.id)]
      if (att) {
        answered += 1
        if (att.is_correct) correct += 1
      }
    }
    return { total, answered, correct }
  }, [questions, attempts])

  if (loadingSyllabus) {
    return (
      <>
        <BaseStyles />
        <main style={{
          minHeight: '100vh',
          paddingTop: 68,
          background: '#F4F8F4',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          fontFamily: FONT_STACK,
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: '50%',
            border: '3.5px solid #D1FAE5', borderTopColor: '#04AA6D',
            animation: 'scSpin 0.8s linear infinite',
          }} />
          <p style={{ color: '#2E7D32', fontWeight: 700, fontSize: '0.95rem' }}>Loading course content…</p>
        </main>
      </>
    )
  }

  if (pageError) {
    return (
      <>
        <BaseStyles />
        <main style={{
          minHeight: '100vh',
          paddingTop: 68,
          background: '#F4F8F4',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          fontFamily: FONT_STACK,
        }}>
          <div style={{
            maxWidth: 460,
            width: '100%',
            background: 'white',
            borderRadius: 20,
            border: '1.5px solid #E2E8F0',
            padding: '36px 28px',
            textAlign: 'center',
            boxShadow: '0 8px 30px rgba(0,0,0,0.05)',
          }}>
            <div style={{ fontSize: '2.6rem', marginBottom: 12 }}>🔒</div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginBottom: 8 }}>
              Unable to Open Course
            </h2>
            <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: 1.6, marginBottom: 24 }}>
              {pageError}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate(`/my-courses/${courseId}/topics`)}
                className="sc-btn-secondary"
              >
                ← Back to Topics
              </button>
              <button onClick={loadSyllabus} className="sc-btn-primary">
                Try Again
              </button>
            </div>
          </div>
        </main>
      </>
    )
  }

  const sidebarContent = (
    <div className="sc-sidebar-inner">
      {/* Sidebar header */}
      <div className="sc-sb-header">
        <button
          className="sc-sb-back"
          onClick={() => navigate(`/my-courses/${courseId}/topics`)}
        >
          ← Back to Topics
        </button>

        <h2 className="sc-sb-course-title" title={subjectTopic?.title || course?.title}>
          {subjectTopic ? `${subjectTopic.icon || '📘'} ${subjectTopic.title}` : (course?.title || 'Start Course')}
        </h2>

        {/* Progress */}
        <div className="sc-sb-progress-wrap">
          <div className="sc-sb-progress-top">
            <span>Progress</span>
            <span style={{ color: '#04AA6D', fontWeight: 800 }}>{progress.percent}%</span>
          </div>
          <div className="sc-sb-progress-track">
            <div
              className="sc-sb-progress-fill"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <div className="sc-sb-progress-meta">
            {progress.completed} of {progress.total} topics completed
          </div>
        </div>

        {/* Search */}
        <div className="sc-sb-search-wrap">
          <span className="sc-sb-search-icon">🔍</span>
          <input
            type="text"
            className="sc-sb-search"
            placeholder="Search topics…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="sc-sb-search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Two-level topic tree */}
      <nav className="sc-sb-tree" aria-label="Course syllabus">
        {filteredMainTopics.length === 0 ? (
          <div style={{ padding: '28px 16px', textAlign: 'center', fontSize: '0.85rem', color: '#64748B' }}>
            {searchQuery ? 'No matching topics found.' : 'No topics added to this course yet.'}
          </div>
        ) : (
          filteredMainTopics.map((mt, idx) => {
            const subs = mt.sub_topics || []
            const isExpanded = searchQuery ? true : !!expandedMains[mt.id]
            const isMainActive = activeRef?.type === 'main' && activeRef.id === mt.id

            return (
              <div key={mt.id} className="sc-mt-group">
                {/* Main Topic row */}
                <div className={`sc-mt-row ${isMainActive ? 'active' : ''}`}>
                  <button
                    className="sc-mt-main-btn"
                    onClick={() => openTopic('main', mt.id)}
                  >
                    <span className="sc-mt-index">{idx + 1}</span>
                    <span className="sc-mt-title">{mt.title}</span>
                    {mt.is_completed && (
                      <span className="sc-check-badge" title="Completed">✓</span>
                    )}
                  </button>
                  {subs.length > 0 && (
                    <button
                      className="sc-mt-toggle"
                      onClick={() => toggleMainExpand(mt.id)}
                      aria-label={isExpanded ? 'Collapse sub topics' : 'Expand sub topics'}
                    >
                      {isExpanded ? '▾' : '▸'}
                    </button>
                  )}
                </div>

                {/* Sub Topics list */}
                {isExpanded && subs.length > 0 && (
                  <div className="sc-st-list">
                    {subs.map(st => {
                      const isSubActive = activeRef?.type === 'sub' && activeRef.id === st.id
                      return (
                        <button
                          key={st.id}
                          className={`sc-st-btn ${isSubActive ? 'active' : ''}`}
                          onClick={() => openTopic('sub', st.id)}
                        >
                          <span className={`sc-st-dot ${st.is_completed ? 'done' : ''} ${isSubActive ? 'active' : ''}`} />
                          <span className="sc-st-title">{st.title}</span>
                          {st.question_count > 0 && (
                            <span className="sc-st-qpill" title={`${st.question_count} practice questions`}>
                              Q:{st.question_count}
                            </span>
                          )}
                          {st.is_completed && !isSubActive && (
                            <span className="sc-check-sm">✓</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })
        )}
      </nav>
    </div>
  )

  return (
    <>
      <BaseStyles />
      <div className="sc-shell">
        {/* Desktop Sidebar */}
        <aside className="sc-sidebar">{sidebarContent}</aside>

        {/* Mobile Drawer */}
        <div
          className={`sc-overlay ${sidebarOpen ? 'open' : ''}`}
          onClick={() => setSidebarOpen(false)}
        />
        <aside className={`sc-drawer ${sidebarOpen ? 'open' : ''}`}>
          <div className="sc-drawer-close-bar">
            <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A' }}>Course Topics</span>
            <button onClick={() => setSidebarOpen(false)} className="sc-drawer-close">✕</button>
          </div>
          {sidebarContent}
        </aside>

        {/* Main Content Pane */}
        <main className="sc-main">
          {/* Sticky Sub-topbar */}
          <div className="sc-topbar">
            <button
              className="sc-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
            >
              ☰ Topics
            </button>

            <div className="sc-breadcrumb">
              <button
                className="sc-bc-link"
                onClick={() => navigate(`/my-courses/${courseId}/topics`)}
              >
                Topics
              </button>
              {subjectTopic && (
                <>
                  <span className="sc-bc-sep">›</span>
                  <span className="sc-bc-muted">{subjectTopic.title}</span>
                </>
              )}
              {topicData?.parent && (
                <>
                  <span className="sc-bc-sep">›</span>
                  <button
                    className="sc-bc-link"
                    onClick={() => openTopic('main', topicData.parent.id, false)}
                  >
                    {topicData.parent.title}
                  </button>
                </>
              )}
              {topicData && (
                <>
                  <span className="sc-bc-sep">›</span>
                  <span className="sc-bc-current">{topicData.title}</span>
                </>
              )}
            </div>

            {progress.total > 0 && (
              <div className="sc-topbar-progress">
                <div className="sc-topbar-track">
                  <div className="sc-topbar-fill" style={{ width: `${progress.percent}%` }} />
                </div>
                <span>{progress.completed}/{progress.total}</span>
              </div>
            )}
          </div>

          {/* Scrollable Lesson Area */}
          <div className="sc-scroll" ref={contentScrollRef}>
            <div className="sc-content-wrap">
              {mainTopics.length === 0 ? (
                <div className="sc-empty-box">
                  <div style={{ fontSize: '3rem', marginBottom: 14 }}>📚</div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', marginBottom: 8 }}>
                    Course Content Coming Soon
                  </h2>
                  <p style={{ color: '#64748B', fontSize: '0.94rem', maxWidth: 420, margin: '0 auto 24px' }}>
                    Your teacher hasn't added any topics yet. Check back soon or explore other course sections.
                  </p>
                  <button
                    className="sc-btn-primary"
                    onClick={() => navigate(`/my-courses/${courseId}/topics`)}
                  >
                    ← Back to Topics
                  </button>
                </div>
              ) : loadingTopic ? (
                <div className="sc-topic-loader">
                  <div style={{
                    width: 34, height: 34, borderRadius: '50%',
                    border: '3px solid #D1FAE5', borderTopColor: '#04AA6D',
                    animation: 'scSpin 0.8s linear infinite',
                  }} />
                  <p style={{ color: '#475569', fontWeight: 600, fontSize: '0.9rem' }}>Loading lesson…</p>
                </div>
              ) : topicError ? (
                <div className="sc-empty-box">
                  <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>⚠️</div>
                  <p style={{ color: '#B91C1C', fontWeight: 600, marginBottom: 16 }}>{topicError}</p>
                  <button
                    className="sc-btn-primary"
                    onClick={() => activeRef && openTopic(activeRef.type, activeRef.id, false)}
                  >
                    Retry
                  </button>
                </div>
              ) : topicData ? (
                <>
                  {/* W3Schools Top Prev / Next bar */}
                  <div className="sc-w3-nav">
                    <button
                      className="sc-w3-btn prev"
                      disabled={!prevLesson}
                      onClick={() => prevLesson && openTopic(prevLesson.type, prevLesson.id)}
                    >
                      ❮ Previous
                    </button>

                    <button
                      className={`sc-complete-toggle ${topicData.is_completed ? 'done' : ''}`}
                      onClick={() => toggleComplete()}
                      disabled={markingComplete}
                    >
                      {topicData.is_completed ? '✓ Completed' : 'Mark as Read'}
                    </button>

                    <button
                      className="sc-w3-btn next"
                      disabled={!nextLesson}
                      onClick={handleNext}
                    >
                      Next ❯
                    </button>
                  </div>

                  {/* Lesson Header */}
                  <header className="sc-lesson-header">
                    <div className="sc-lesson-badge">
                      {topicData.type === 'main' ? '📘 Main Topic' : '📄 Sub Topic'}
                    </div>
                    <h1 className="sc-lesson-title">{topicData.title}</h1>
                    {topicData.description && (
                      <div className="sc-lesson-desc">
                        <MathText text={topicData.description} />
                      </div>
                    )}
                  </header>

                  {/* Content Blocks */}
                  {contentBlocks.length > 0 && (
                    <section className="sc-blocks">
                      {contentBlocks.map(block => (
                        <ContentBlockCard
                          key={block.id}
                          block={block}
                          onZoom={img => setZoomImage(img)}
                        />
                      ))}
                    </section>
                  )}

                  {/* If Main Topic has sub-topics, show clean lesson directory cards */}
                  {activeMainObj && (activeMainObj.sub_topics || []).length > 0 && (
                    <section className="sc-sub-directory">
                      <h2 className="sc-section-heading">
                        <span>📑</span> Sub Topics in this Chapter
                      </h2>
                      <div className="sc-sub-grid">
                        {activeMainObj.sub_topics.map((st, i) => (
                          <button
                            key={st.id}
                            className={`sc-sub-card ${st.is_completed ? 'done' : ''}`}
                            onClick={() => openTopic('sub', st.id)}
                          >
                            <div className="sc-sub-card-num">
                              {st.is_completed ? '✓' : i + 1}
                            </div>
                            <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                              <div className="sc-sub-card-title">{st.title}</div>
                              <div className="sc-sub-card-meta">
                                {st.content_count > 0 && <span>{st.content_count} sections</span>}
                                {st.question_count > 0 && <span>{st.question_count} questions</span>}
                                {st.content_count === 0 && st.question_count === 0 && <span>Open lesson</span>}
                              </div>
                            </div>
                            <span className="sc-sub-card-arrow">→</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Empty content state (only if no blocks, no questions, no sub-topics) */}
                  {contentBlocks.length === 0 &&
                    questions.length === 0 &&
                    (!activeMainObj || (activeMainObj.sub_topics || []).length === 0) && (
                      <div className="sc-empty-inline">
                        <div style={{ fontSize: '2.2rem', marginBottom: 8 }}>📭</div>
                        <p style={{ fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                          No content added yet for this topic.
                        </p>
                        <p style={{ fontSize: '0.88rem', color: '#64748B' }}>
                          Content and practice questions added by your teacher will appear here.
                        </p>
                      </div>
                    )}

                  {/* Practice Questions Section (After Reading Topic Content) */}
                  {questions.length > 0 && (
                    <section className="sc-quiz-section" id="topic-questions">
                      <div className="sc-quiz-header">
                        <div>
                          <div className="sc-quiz-eyebrow">✅ Practice Quiz</div>
                          <h2 className="sc-quiz-title">Test Yourself With Questions</h2>
                          <p className="sc-quiz-sub">
                            Check your understanding of <strong>{topicData.title}</strong> before moving on.
                          </p>
                        </div>
                        <div className="sc-score-pill">
                          <div className="sc-score-num">
                            {quizSummary.correct}/{quizSummary.total}
                          </div>
                          <div className="sc-score-lbl">
                            {quizSummary.answered}/{quizSummary.total} answered
                          </div>
                        </div>
                      </div>

                      <div className="sc-questions-list">
                        {questions.map((q, idx) => (
                          <QuestionCard
                            key={q.id}
                            index={idx}
                            question={q}
                            attempt={attempts[String(q.id)]}
                            isRetrying={!!retryingQ[q.id]}
                            draftAnswer={draftSelections[q.id] || ''}
                            isSubmitting={!!submittingQ[q.id]}
                            onSelect={letter =>
                              setDraftSelections(prev => ({ ...prev, [q.id]: letter }))
                            }
                            onSubmit={() => handleSubmitAnswer(q.id)}
                            onRetry={() => handleRetryQuestion(q.id)}
                            onZoom={img => setZoomImage(img)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Bottom W3Schools Prev / Next bar */}
                  <div className="sc-w3-nav bottom">
                    <button
                      className="sc-w3-btn prev"
                      disabled={!prevLesson}
                      onClick={() => prevLesson && openTopic(prevLesson.type, prevLesson.id)}
                    >
                      ❮ Previous
                    </button>

                    {nextLesson ? (
                      <button className="sc-w3-btn next" onClick={handleNext}>
                        Next Lesson ❯
                      </button>
                    ) : (
                      <button
                        className="sc-w3-btn done"
                        onClick={() => toggleComplete(true)}
                      >
                        {topicData.is_completed ? '🎉 Course Completed!' : '✓ Finish Topic'}
                      </button>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </main>
      </div>

      {/* Image Lightbox Modal */}
      {zoomImage && (
        <div
          className="sc-lightbox"
          onClick={() => setZoomImage(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            className="sc-lightbox-close"
            onClick={() => setZoomImage(null)}
            aria-label="Close image preview"
          >
            ✕
          </button>
          <div className="sc-lightbox-inner" onClick={e => e.stopPropagation()}>
            <img src={zoomImage.src} alt={zoomImage.caption || 'Preview'} />
            {zoomImage.caption && (
              <div className="sc-lightbox-caption">
                <MathText text={zoomImage.caption} />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function ContentBlockCard({ block, onZoom }) {
  const cfg = CALLOUT_STYLES[block.content_type] || CALLOUT_STYLES.text
  const hasImage = !!block.image_url
  const hasText = !!(block.content || '').trim()

  if (block.content_type === 'image') {
    return (
      <figure className="sc-img-block">
        {block.title && <h3 className="sc-block-heading">{block.title}</h3>}
        {hasImage && (
          <img
            src={block.image_url}
            alt={block.image_caption || block.title || 'Lesson image'}
            className="sc-lesson-img"
            loading="lazy"
            onClick={() => onZoom({ src: block.image_url, caption: block.image_caption || block.title })}
          />
        )}
        {(block.image_caption || hasText) && (
          <figcaption className="sc-img-caption">
            <MathText text={block.image_caption || block.content} />
          </figcaption>
        )}
      </figure>
    )
  }

  if (block.content_type === 'text' || !cfg.bg) {
    return (
      <div className="sc-text-block">
        {block.title && <h3 className="sc-block-heading">{block.title}</h3>}
        {hasText && (
          <div className="sc-text-body">
            <MathText text={block.content} />
          </div>
        )}
        {hasImage && (
          <figure style={{ marginTop: 14 }}>
            <img
              src={block.image_url}
              alt={block.image_caption || block.title || 'Lesson image'}
              className="sc-lesson-img"
              loading="lazy"
              onClick={() => onZoom({ src: block.image_url, caption: block.image_caption || block.title })}
            />
            {block.image_caption && (
              <figcaption className="sc-img-caption">
                <MathText text={block.image_caption} />
              </figcaption>
            )}
          </figure>
        )}
      </div>
    )
  }

  return (
    <div
      className="sc-callout"
      style={{
        background: cfg.bg,
        border: `1.5px solid ${cfg.border}`,
        borderLeft: `5px solid ${cfg.accent}`,
      }}
    >
      <div className="sc-callout-label" style={{ color: cfg.accent }}>
        <span>{cfg.icon}</span> {cfg.label}
      </div>
      {block.title && (
        <h3 className="sc-callout-title" style={{ color: '#0F172A' }}>
          {block.title}
        </h3>
      )}
      {hasText && (
        <div className="sc-callout-body">
          <MathText text={block.content} />
        </div>
      )}
      {hasImage && (
        <figure style={{ marginTop: 14 }}>
          <img
            src={block.image_url}
            alt={block.image_caption || block.title || 'Lesson image'}
            className="sc-lesson-img"
            loading="lazy"
            onClick={() => onZoom({ src: block.image_url, caption: block.image_caption || block.title })}
          />
          {block.image_caption && (
            <figcaption className="sc-img-caption">
              <MathText text={block.image_caption} />
            </figcaption>
          )}
        </figure>
      )}
    </div>
  )
}

function QuestionCard({
  index,
  question,
  attempt,
  isRetrying,
  draftAnswer,
  isSubmitting,
  onSelect,
  onSubmit,
  onRetry,
  onZoom,
}) {
  const showResult = !!attempt && !isRetrying
  const letters = question.has_option_e ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D']

  const getOptionText = letter => question[`option_${letter.toLowerCase()}`] || ''
  const getOptionImg = letter => question[`option_${letter.toLowerCase()}_image_url`] || null

  return (
    <article className={`sc-q-card ${showResult ? (attempt.is_correct ? 'correct' : 'wrong') : ''}`}>
      <div className="sc-q-top">
        <span className="sc-q-num">Question {index + 1}</span>
        {showResult && (
          <span className={`sc-q-status ${attempt.is_correct ? 'correct' : 'wrong'}`}>
            {attempt.is_correct ? '✓ Correct' : `✕ Incorrect (Answer: ${attempt.correct_answer})`}
          </span>
        )}
      </div>

      {/* Question text & optional image */}
      {question.question_text && (
        <div className="sc-q-text">
          <MathText text={question.question_text} />
        </div>
      )}
      {question.question_image_url && (
        <div style={{ marginBottom: 14 }}>
          <img
            src={question.question_image_url}
            alt={`Question ${index + 1}`}
            className="sc-lesson-img sm"
            loading="lazy"
            onClick={() => onZoom({ src: question.question_image_url, caption: `Question ${index + 1}` })}
          />
        </div>
      )}

      {/* Options */}
      <div className="sc-options-grid">
        {letters.map(letter => {
          const optText = getOptionText(letter)
          const optImg = getOptionImg(letter)
          if (!optText && !optImg) return null

          const isSelected = showResult ? attempt.selected_answer === letter : draftAnswer === letter
          const isCorrectChoice = showResult && attempt.correct_answer === letter
          const isWrongChoice = showResult && attempt.selected_answer === letter && !attempt.is_correct

          let cls = 'sc-opt-btn'
          if (isCorrectChoice) cls += ' is-correct'
          else if (isWrongChoice) cls += ' is-wrong'
          else if (isSelected) cls += ' is-selected'

          return (
            <button
              key={letter}
              type="button"
              className={cls}
              disabled={showResult || isSubmitting}
              onClick={() => onSelect(letter)}
            >
              <span className="sc-opt-letter">{letter}</span>
              <span className="sc-opt-content">
                {optText && <MathText text={optText} />}
                {optImg && (
                  <img
                    src={optImg}
                    alt={`Option ${letter}`}
                    className="sc-opt-img"
                    onClick={e => {
                      e.stopPropagation()
                      onZoom({ src: optImg, caption: `Option ${letter}` })
                    }}
                  />
                )}
              </span>
              {isCorrectChoice && <span className="sc-opt-tag ok">✓</span>}
              {isWrongChoice && <span className="sc-opt-tag bad">✕</span>}
            </button>
          )
        })}
      </div>

      {/* Action buttons */}
      <div className="sc-q-actions">
        {!showResult ? (
          <button
            type="button"
            className="sc-btn-primary"
            disabled={!draftAnswer || isSubmitting}
            onClick={onSubmit}
          >
            {isSubmitting ? 'Checking…' : 'Check Answer'}
          </button>
        ) : (
          <button type="button" className="sc-btn-secondary" onClick={onRetry}>
            ↻ Try Again
          </button>
        )}
      </div>

      {/* Explanation after submission */}
      {showResult && (attempt.explanation || attempt.explanation_image_url) && (
        <div className="sc-explanation">
          <div className="sc-exp-label">💡 Explanation</div>
          {attempt.explanation && (
            <div className="sc-exp-body">
              <MathText text={attempt.explanation} />
            </div>
          )}
          {attempt.explanation_image_url && (
            <img
              src={attempt.explanation_image_url}
              alt="Explanation"
              className="sc-lesson-img sm"
              style={{ marginTop: 10 }}
              onClick={() => onZoom({ src: attempt.explanation_image_url, caption: 'Explanation' })}
            />
          )}
        </div>
      )}
    </article>
  )
}

function BaseStyles() {
  return (
    <style>{`
      @keyframes scSpin { to { transform: rotate(360deg); } }

      .sc-shell {
        display: flex;
        min-height: 100vh;
        height: 100vh;
        padding-top: 68px;
        background: #FFFFFF;
        color: #1E293B;
        font-family: ${FONT_STACK};
      }

      /* ── Sidebar ── */
      .sc-sidebar {
        width: 292px;
        min-width: 292px;
        background: #F1F5F2;
        border-right: 1px solid #D5E3D8;
        height: 100%;
        overflow: hidden;
      }
      .sc-sidebar-inner {
        display: flex;
        flex-direction: column;
        height: 100%;
      }
      .sc-sb-header {
        padding: 16px 14px 12px;
        border-bottom: 1px solid #D5E3D8;
        background: #EBF2EC;
        flex-shrink: 0;
      }
      .sc-sb-back {
        background: none;
        border: none;
        color: #2E7D32;
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
        padding: 0;
        margin-bottom: 10px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-family: inherit;
      }
      .sc-sb-back:hover { text-decoration: underline; }
      .sc-sb-course-title {
        font-family: 'Noto Sans Sinhala', 'Nunito', sans-serif;
        font-size: 1.05rem;
        font-weight: 800;
        color: #0F2E14;
        line-height: 1.3;
        margin-bottom: 12px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .sc-sb-progress-wrap { margin-bottom: 12px; }
      .sc-sb-progress-top {
        display: flex;
        justify-content: space-between;
        font-size: 0.72rem;
        font-weight: 700;
        color: #475569;
        margin-bottom: 5px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .sc-sb-progress-track {
        height: 6px;
        background: #CBDCD0;
        border-radius: 99px;
        overflow: hidden;
      }
      .sc-sb-progress-fill {
        height: 100%;
        background: #04AA6D;
        border-radius: 99px;
        transition: width 0.3s ease;
      }
      .sc-sb-progress-meta {
        font-size: 0.72rem;
        color: #5A705E;
        margin-top: 4px;
        font-weight: 600;
      }
      .sc-sb-search-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .sc-sb-search-icon {
        position: absolute;
        left: 10px;
        font-size: 0.78rem;
        pointer-events: none;
        opacity: 0.65;
      }
      .sc-sb-search {
        width: 100%;
        padding: 7px 28px 7px 30px;
        border-radius: 8px;
        border: 1px solid #C6D8C9;
        background: #FFFFFF;
        color: #0F172A;
        font-size: 0.83rem;
        font-family: inherit;
        outline: none;
      }
      .sc-sb-search:focus {
        border-color: #04AA6D;
        box-shadow: 0 0 0 2px rgba(4,170,109,0.18);
      }
      .sc-sb-search-clear {
        position: absolute;
        right: 8px;
        border: none;
        background: none;
        color: #64748B;
        font-size: 1rem;
        cursor: pointer;
        line-height: 1;
      }

      /* Tree */
      .sc-sb-tree {
        flex: 1;
        overflow-y: auto;
        padding: 8px 0 36px;
      }
      .sc-sb-tree::-webkit-scrollbar { width: 6px; }
      .sc-sb-tree::-webkit-scrollbar-thumb { background: #C2D4C5; border-radius: 3px; }

      .sc-mt-group { margin-bottom: 4px; }
      .sc-mt-row {
        display: flex;
        align-items: stretch;
        transition: background 0.15s;
      }
      .sc-mt-row:hover { background: #E3EDE5; }
      .sc-mt-row.active {
        background: #04AA6D;
        color: #FFFFFF;
      }
      .sc-mt-main-btn {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 9px 10px 9px 14px;
        border: none;
        background: transparent;
        color: inherit;
        text-align: left;
        cursor: pointer;
        font-family: inherit;
        font-size: 0.9rem;
        font-weight: 700;
        line-height: 1.35;
        min-width: 0;
      }
      .sc-mt-index {
        width: 22px;
        height: 22px;
        border-radius: 6px;
        background: rgba(4,170,109,0.14);
        color: #047857;
        font-size: 0.72rem;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .sc-mt-row.active .sc-mt-index {
        background: rgba(255,255,255,0.25);
        color: #FFFFFF;
      }
      .sc-mt-title {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sc-mt-toggle {
        width: 34px;
        border: none;
        background: transparent;
        color: inherit;
        cursor: pointer;
        font-size: 0.85rem;
        opacity: 0.75;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .sc-mt-toggle:hover { opacity: 1; }
      .sc-check-badge {
        font-size: 0.72rem;
        font-weight: 900;
        color: #04AA6D;
        flex-shrink: 0;
      }
      .sc-mt-row.active .sc-check-badge { color: #FFFFFF; }

      .sc-st-list {
        display: flex;
        flex-direction: column;
        padding: 2px 0 4px;
      }
      .sc-st-btn {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 7px 14px 7px 34px;
        border: none;
        background: transparent;
        color: #334155;
        font-family: inherit;
        font-size: 0.85rem;
        font-weight: 500;
        text-align: left;
        cursor: pointer;
        line-height: 1.4;
        transition: background 0.14s, color 0.14s;
      }
      .sc-st-btn:hover { background: #E3EDE5; color: #0F2E14; }
      .sc-st-btn.active {
        background: #04AA6D;
        color: #FFFFFF;
        font-weight: 700;
      }
      .sc-st-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #B8CBB9;
        flex-shrink: 0;
      }
      .sc-st-dot.done { background: #04AA6D; }
      .sc-st-dot.active { background: #FFFFFF; }
      .sc-st-title { flex: 1; min-width: 0; }
      .sc-st-qpill {
        font-size: 0.65rem;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 99px;
        background: #DCFCE7;
        color: #166534;
        flex-shrink: 0;
      }
      .sc-st-btn.active .sc-st-qpill {
        background: rgba(255,255,255,0.25);
        color: #FFFFFF;
      }
      .sc-check-sm {
        font-size: 0.72rem;
        color: #04AA6D;
        font-weight: 800;
        flex-shrink: 0;
      }

      /* ── Main Pane ── */
      .sc-main {
        flex: 1;
        display: flex;
        flex-direction: column;
        height: 100%;
        min-width: 0;
        overflow: hidden;
        background: #FFFFFF;
      }
      .sc-topbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 24px;
        border-bottom: 1px solid #E2E8F0;
        background: #FFFFFF;
        flex-shrink: 0;
      }
      .sc-mobile-toggle {
        display: none;
        background: #04AA6D;
        color: #FFFFFF;
        border: none;
        border-radius: 8px;
        padding: 7px 12px;
        font-weight: 700;
        font-size: 0.82rem;
        cursor: pointer;
        font-family: inherit;
        flex-shrink: 0;
      }
      .sc-breadcrumb {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 0.82rem;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
      }
      .sc-bc-muted { color: #64748B; overflow: hidden; text-overflow: ellipsis; max-width: 180px; }
      .sc-bc-sep { color: #CBD5E1; flex-shrink: 0; }
      .sc-bc-link {
        background: none;
        border: none;
        color: #04AA6D;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        font-size: inherit;
        padding: 0;
      }
      .sc-bc-link:hover { text-decoration: underline; }
      .sc-bc-current { color: #0F172A; font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
      .sc-topbar-progress {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.76rem;
        font-weight: 700;
        color: #475569;
        flex-shrink: 0;
      }
      .sc-topbar-track {
        width: 72px;
        height: 6px;
        background: #E2E8F0;
        border-radius: 99px;
        overflow: hidden;
      }
      .sc-topbar-fill {
        height: 100%;
        background: #04AA6D;
        border-radius: 99px;
        transition: width 0.3s ease;
      }

      /* Scrollable body */
      .sc-scroll {
        flex: 1;
        overflow-y: auto;
        padding: 28px 36px 80px;
      }
      .sc-content-wrap {
        max-width: 860px;
        margin: 0 auto;
      }

      /* W3Schools Nav Buttons */
      .sc-w3-nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 24px;
        flex-wrap: wrap;
      }
      .sc-w3-nav.bottom {
        margin-top: 40px;
        margin-bottom: 0;
        padding-top: 24px;
        border-top: 1px solid #E2E8F0;
      }
      .sc-w3-btn {
        background: #04AA6D;
        color: #FFFFFF;
        border: none;
        border-radius: 6px;
        padding: 10px 20px;
        font-size: 0.9rem;
        font-weight: 700;
        font-family: inherit;
        cursor: pointer;
        transition: background 0.16s, transform 0.12s;
      }
      .sc-w3-btn:hover:not(:disabled) { background: #059862; transform: translateY(-1px); }
      .sc-w3-btn:disabled { background: #CBD5E1; color: #64748B; cursor: not-allowed; transform: none; }
      .sc-w3-btn.done { background: #16A34A; }

      .sc-complete-toggle {
        background: #FFFFFF;
        color: #334155;
        border: 1.5px solid #CBD5E1;
        border-radius: 99px;
        padding: 7px 16px;
        font-size: 0.82rem;
        font-weight: 700;
        font-family: inherit;
        cursor: pointer;
        transition: all 0.15s;
      }
      .sc-complete-toggle:hover { border-color: #04AA6D; color: #04AA6D; }
      .sc-complete-toggle.done {
        background: #DCFCE7;
        color: #166534;
        border-color: #86EFAC;
      }

      /* Lesson Header */
      .sc-lesson-header {
        padding-bottom: 20px;
        border-bottom: 1.5px solid #E2E8F0;
        margin-bottom: 28px;
      }
      .sc-lesson-badge {
        display: inline-block;
        background: #ECFDF5;
        color: #047857;
        border: 1px solid #A7F3D0;
        font-size: 0.72rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        padding: 3px 10px;
        border-radius: 99px;
        margin-bottom: 10px;
      }
      .sc-lesson-title {
        font-family: 'Noto Sans Sinhala', 'Nunito', sans-serif;
        font-size: clamp(1.65rem, 3.2vw, 2.35rem);
        font-weight: 800;
        color: #0F172A;
        line-height: 1.25;
        margin-bottom: 8px;
      }
      .sc-lesson-desc {
        font-size: 1rem;
        color: #475569;
        line-height: 1.75;
      }

      /* Content Blocks */
      .sc-blocks { display: flex; flex-direction: column; gap: 22px; }
      .sc-block-heading {
        font-size: 1.2rem;
        font-weight: 800;
        color: #0F172A;
        margin-bottom: 8px;
      }
      .sc-text-block { color: #1E293B; }
      .sc-text-body {
        font-size: 1.02rem;
        line-height: 1.95;
        color: #1E293B;
      }
      .sc-callout {
        border-radius: 10px;
        padding: 18px 20px;
      }
      .sc-callout-label {
        font-size: 0.72rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        margin-bottom: 6px;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .sc-callout-title {
        font-size: 1.06rem;
        font-weight: 800;
        margin-bottom: 8px;
      }
      .sc-callout-body {
        font-size: 0.99rem;
        line-height: 1.9;
        color: #1E293B;
      }
      .sc-img-block {
        background: #F8FAFC;
        border: 1px solid #E2E8F0;
        border-radius: 12px;
        padding: 16px;
      }
      .sc-lesson-img {
        display: block;
        max-width: 100%;
        max-height: 520px;
        border-radius: 8px;
        border: 1px solid #E2E8F0;
        background: #FFFFFF;
        cursor: zoom-in;
        margin: 0 auto;
        object-fit: contain;
        transition: box-shadow 0.18s;
      }
      .sc-lesson-img:hover { box-shadow: 0 6px 24px rgba(0,0,0,0.12); }
      .sc-lesson-img.sm { max-height: 320px; margin: 0; }
      .sc-img-caption {
        margin-top: 10px;
        text-align: center;
        font-size: 0.86rem;
        color: #475569;
        line-height: 1.6;
      }

      /* Sub-topic Directory Cards */
      .sc-sub-directory {
        margin-top: 32px;
        padding-top: 24px;
        border-top: 1px solid #E2E8F0;
      }
      .sc-section-heading {
        font-size: 1.15rem;
        font-weight: 800;
        color: #0F172A;
        margin-bottom: 14px;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .sc-sub-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 12px;
      }
      .sc-sub-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px;
        border-radius: 12px;
        border: 1.5px solid #E2E8F0;
        background: #F8FAFC;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.16s;
      }
      .sc-sub-card:hover {
        border-color: #04AA6D;
        background: #ECFDF5;
        transform: translateY(-1px);
      }
      .sc-sub-card.done { border-color: #86EFAC; background: #F0FDF4; }
      .sc-sub-card-num {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        background: #04AA6D;
        color: #FFFFFF;
        font-weight: 800;
        font-size: 0.85rem;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .sc-sub-card-title {
        font-size: 0.92rem;
        font-weight: 700;
        color: #0F172A;
        line-height: 1.35;
      }
      .sc-sub-card-meta {
        font-size: 0.76rem;
        color: #64748B;
        display: flex;
        gap: 10px;
        margin-top: 2px;
      }
      .sc-sub-card-arrow { color: #04AA6D; font-weight: 800; }

      /* Quiz Section */
      .sc-quiz-section {
        margin-top: 40px;
        padding: 26px 24px;
        background: #F1F5F2;
        border: 1.5px solid #C8DEC9;
        border-radius: 16px;
      }
      .sc-quiz-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        margin-bottom: 22px;
        flex-wrap: wrap;
      }
      .sc-quiz-eyebrow {
        font-size: 0.72rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #047857;
        margin-bottom: 4px;
      }
      .sc-quiz-title {
        font-size: 1.35rem;
        font-weight: 800;
        color: #0F2E14;
        margin-bottom: 4px;
      }
      .sc-quiz-sub { font-size: 0.9rem; color: #475569; }
      .sc-score-pill {
        background: #FFFFFF;
        border: 1.5px solid #86EFAC;
        border-radius: 12px;
        padding: 10px 18px;
        text-align: center;
        flex-shrink: 0;
      }
      .sc-score-num { font-size: 1.35rem; font-weight: 900; color: #047857; line-height: 1.1; }
      .sc-score-lbl { font-size: 0.7rem; color: #64748B; font-weight: 700; margin-top: 2px; }

      .sc-questions-list { display: flex; flex-direction: column; gap: 18px; }
      .sc-q-card {
        background: #FFFFFF;
        border: 1.5px solid #E2E8F0;
        border-radius: 14px;
        padding: 20px;
      }
      .sc-q-card.correct { border-color: #4ADE80; }
      .sc-q-card.wrong { border-color: #FCA5A5; }
      .sc-q-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 12px;
        flex-wrap: wrap;
      }
      .sc-q-num {
        font-size: 0.74rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #475569;
        background: #F1F5F9;
        padding: 3px 10px;
        border-radius: 99px;
      }
      .sc-q-status {
        font-size: 0.78rem;
        font-weight: 800;
        padding: 3px 11px;
        border-radius: 99px;
      }
      .sc-q-status.correct { background: #DCFCE7; color: #166534; }
      .sc-q-status.wrong { background: #FEE2E2; color: #991B1B; }
      .sc-q-text {
        font-size: 1.02rem;
        font-weight: 600;
        color: #0F172A;
        line-height: 1.85;
        margin-bottom: 14px;
      }

      .sc-options-grid { display: flex; flex-direction: column; gap: 9px; margin-bottom: 16px; }
      .sc-opt-btn {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        text-align: left;
        padding: 11px 14px;
        border-radius: 10px;
        border: 1.5px solid #CBD5E1;
        background: #FFFFFF;
        color: #1E293B;
        font-family: inherit;
        font-size: 0.96rem;
        line-height: 1.65;
        cursor: pointer;
        transition: all 0.14s;
      }
      .sc-opt-btn:hover:not(:disabled) { border-color: #04AA6D; background: #F0FDF4; }
      .sc-opt-btn:disabled { cursor: default; }
      .sc-opt-btn.is-selected {
        border-color: #04AA6D;
        background: #ECFDF5;
        box-shadow: 0 0 0 2px rgba(4,170,109,0.18);
      }
      .sc-opt-btn.is-correct { border-color: #16A34A; background: #DCFCE7; color: #14532D; font-weight: 700; }
      .sc-opt-btn.is-wrong { border-color: #DC2626; background: #FEE2E2; color: #7F1D1D; }
      .sc-opt-letter {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: #F1F5F9;
        color: #334155;
        font-weight: 800;
        font-size: 0.82rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .sc-opt-btn.is-selected .sc-opt-letter { background: #04AA6D; color: #FFFFFF; }
      .sc-opt-btn.is-correct .sc-opt-letter { background: #16A34A; color: #FFFFFF; }
      .sc-opt-btn.is-wrong .sc-opt-letter { background: #DC2626; color: #FFFFFF; }
      .sc-opt-content { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .sc-opt-img { max-height: 150px; max-width: 100%; border-radius: 6px; object-fit: contain; align-self: flex-start; cursor: zoom-in; }
      .sc-opt-tag { font-weight: 900; font-size: 1rem; flex-shrink: 0; }
      .sc-opt-tag.ok { color: #16A34A; }
      .sc-opt-tag.bad { color: #DC2626; }

      .sc-q-actions { display: flex; gap: 10px; }
      .sc-btn-primary {
        background: #04AA6D;
        color: #FFFFFF;
        border: none;
        border-radius: 8px;
        padding: 9px 18px;
        font-size: 0.88rem;
        font-weight: 700;
        font-family: inherit;
        cursor: pointer;
        transition: background 0.15s;
      }
      .sc-btn-primary:hover:not(:disabled) { background: #059862; }
      .sc-btn-primary:disabled { background: #CBD5E1; color: #64748B; cursor: not-allowed; }
      .sc-btn-secondary {
        background: #FFFFFF;
        color: #334155;
        border: 1.5px solid #CBD5E1;
        border-radius: 8px;
        padding: 9px 16px;
        font-size: 0.86rem;
        font-weight: 700;
        font-family: inherit;
        cursor: pointer;
      }
      .sc-btn-secondary:hover { background: #F1F5F9; }

      .sc-explanation {
        margin-top: 14px;
        background: #FFFBEB;
        border: 1.5px solid #FDE68A;
        border-left: 4px solid #D97706;
        border-radius: 10px;
        padding: 14px 16px;
      }
      .sc-exp-label { font-size: 0.75rem; font-weight: 800; color: #92400E; text-transform: uppercase; margin-bottom: 4px; }
      .sc-exp-body { font-size: 0.94rem; color: #1E293B; line-height: 1.8; }

      /* Empty states */
      .sc-empty-box {
        text-align: center;
        padding: 64px 24px;
        background: #F8FAFC;
        border: 1.5px dashed #CBD5E1;
        border-radius: 18px;
        margin-top: 24px;
      }
      .sc-empty-inline {
        text-align: center;
        padding: 40px 20px;
        background: #F8FAFC;
        border: 1.5px dashed #CBD5E1;
        border-radius: 14px;
      }
      .sc-topic-loader {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 80px 0;
        gap: 12px;
      }

      /* Lightbox */
      .sc-lightbox {
        position: fixed;
        inset: 0;
        background: rgba(15,23,42,0.88);
        z-index: 200;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }
      .sc-lightbox-close {
        position: fixed;
        top: 18px;
        right: 22px;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        border: none;
        background: rgba(255,255,255,0.2);
        color: #FFFFFF;
        font-size: 1.2rem;
        cursor: pointer;
      }
      .sc-lightbox-inner {
        max-width: 94vw;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .sc-lightbox-inner img {
        max-width: 92vw;
        max-height: 80vh;
        border-radius: 10px;
        background: #FFFFFF;
        object-fit: contain;
      }
      .sc-lightbox-caption {
        color: #F8FAFC;
        font-size: 0.92rem;
        text-align: center;
        max-width: 720px;
      }

      /* Mobile Drawer */
      .sc-overlay {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.45);
        z-index: 120;
      }
      .sc-drawer {
        display: none;
        position: fixed;
        top: 0; left: 0; bottom: 0;
        width: 300px;
        max-width: 86vw;
        background: #F1F5F2;
        z-index: 130;
        flex-direction: column;
        transform: translateX(-100%);
        transition: transform 0.24s ease;
        box-shadow: 4px 0 30px rgba(0,0,0,0.25);
      }
      .sc-drawer-close-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 14px;
        border-bottom: 1px solid #D5E3D8;
        background: #FFFFFF;
      }
      .sc-drawer-close {
        border: none;
        background: none;
        font-size: 1.15rem;
        color: #475569;
        cursor: pointer;
      }

      @media (max-width: 900px) {
        .sc-sidebar { display: none; }
        .sc-mobile-toggle { display: inline-flex; align-items: center; gap: 5px; }
        .sc-overlay.open { display: block; }
        .sc-drawer { display: flex; }
        .sc-drawer.open { transform: translateX(0); }
        .sc-scroll { padding: 20px 16px 72px; }
        .sc-topbar { padding: 10px 14px; }
        .sc-bc-muted, .sc-bc-sep:first-of-type { display: none; }
        .sc-quiz-section { padding: 18px 14px; }
      }
    `}</style>
  )
}
