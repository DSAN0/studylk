import { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import {
  adminGetCourseDetail,
  adminGetMaterials,
  adminCreateMaterial,
  adminDeleteMaterial,
  adminGetDailyQuestions,
  adminCreateDailyQuestion,
  adminDeleteDailyQuestion,
  adminGetQuestionPapers,
  adminCreateQuestionPaper,
  adminDeleteQuestionPaper,
  adminGetPaperQuestions,
  adminCreatePaperQuestion,
  adminDeletePaperQuestion,
  adminGetTopics,
  adminCreateTopic,
  adminDeleteTopic,
  adminGetTopicQuestions,
  adminCreateTopicQuestion,
  adminDeleteTopicQuestion,
  adminGetTheoryTopics,
  adminCreateTheoryTopic,
  adminDeleteTheoryTopic,
  adminGetTheorySections,
  adminCreateTheorySection,
  adminDeleteTheorySection,
  adminGetPastPapers,
  adminCreatePastPaper,
  adminDeletePastPaper,
  adminGetPastPaperMCQQuestions,
  adminCreatePastPaperMCQQuestion,
  adminDeletePastPaperMCQQuestion,
  adminGetPastPaperEssayQuestions,
  adminCreatePastPaperEssayQuestion,
  adminDeletePastPaperEssayQuestion,
  adminGetApprovedStudents,
  adminGetEnrollments,
  adminApproveEnrollment,
  adminRejectEnrollment,
} from '../../api/api'

const TABS = [
  { id: 'overview',    label: 'Overview',        icon: '📊' },
  { id: 'startcourse', label: 'Start Course',    icon: '🚀' },
  { id: 'daily',       label: 'Daily MCQs',      icon: '⚡' },
  { id: 'papers',      label: 'Question Papers', icon: '📝' },
  { id: 'students',    label: 'Students',        icon: '👥' },
]

export default function TutorCourseManage() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeTab = searchParams.get('tab') || 'overview'

  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tabLoading, setTabLoading] = useState(false)

  // Data states per tab
  const [materials, setMaterials] = useState([])
  const [dailyQuestions, setDailyQuestions] = useState([])
  const [questionPapers, setQuestionPapers] = useState([])
  const [topics, setTopics] = useState([])
  const [theoryTopics, setTheoryTopics] = useState([])
  const [pastPapers, setPastPapers] = useState([])
  const [students, setStudents] = useState([])
  const [enrollments, setEnrollments] = useState([])

  // Selection states inside tabs
  const [selectedPaper, setSelectedPaper] = useState(null)
  const [paperQuestions, setPaperQuestions] = useState([])
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [topicQuestions, setTopicQuestions] = useState([])
  const [selectedTheoryTopic, setSelectedTheoryTopic] = useState(null)
  const [theorySections, setTheorySections] = useState([])
  const [selectedPastPaper, setSelectedPastPaper] = useState(null)
  const [pastPaperMCQs, setPastPaperMCQs] = useState([])
  const [pastPaperEssays, setPastPaperEssays] = useState([])

  // Modal / Form states
  const [showModal, setShowModal] = useState(null)
  const [formData, setFormData] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadCourse()
  }, [courseId])

  useEffect(() => {
    if (course) {
      loadTabData(activeTab)
    }
  }, [activeTab, course])

  async function loadCourse() {
    try {
      setLoading(true)
      const res = await adminGetCourseDetail(courseId)
      setCourse(res.data)
    } catch (err) {
      console.error(err)
      alert('Could not load course. You may not have access.')
      navigate('/tutor/dashboard')
    } finally {
      setLoading(false)
    }
  }

  async function loadTabData(tab) {
    setTabLoading(true)
    try {
      if (tab === 'materials') {
        const res = await adminGetMaterials()
        setMaterials((res.data || []).filter(m => String(m.course) === String(courseId) || m.course?.id === courseId))
      } else if (tab === 'daily') {
        const res = await adminGetDailyQuestions()
        setDailyQuestions((res.data || []).filter(q => String(q.course) === String(courseId) || q.course?.id === courseId))
      } else if (tab === 'papers') {
        const res = await adminGetQuestionPapers()
        const coursePapers = (res.data || []).filter(p => String(p.course) === String(courseId) || p.course?.id === courseId)
        setQuestionPapers(coursePapers)
        if (coursePapers.length > 0 && !selectedPaper) {
          selectPaper(coursePapers[0])
        }
      } else if (tab === 'topics') {
        const res = await adminGetTopics()
        const courseTopics = (res.data || []).filter(t => String(t.course) === String(courseId) || t.course?.id === courseId)
        setTopics(courseTopics)
        if (courseTopics.length > 0 && !selectedTopic) {
          selectTopic(courseTopics[0])
        }
      } else if (tab === 'theory') {
        const res = await adminGetTheoryTopics()
        const courseTheory = (res.data || []).filter(t => String(t.course) === String(courseId) || t.course?.id === courseId)
        setTheoryTopics(courseTheory)
        if (courseTheory.length > 0 && !selectedTheoryTopic) {
          selectTheoryTopic(courseTheory[0])
        }
      } else if (tab === 'pastpapers') {
        const res = await adminGetPastPapers()
        const coursePast = (res.data || []).filter(p => String(p.course) === String(courseId) || p.course?.id === courseId)
        setPastPapers(coursePast)
        if (coursePast.length > 0 && !selectedPastPaper) {
          selectPastPaper(coursePast[0])
        }
      } else if (tab === 'students') {
        const [studRes, enrollRes] = await Promise.all([
          adminGetApprovedStudents(),
          adminGetEnrollments(),
        ])
        setStudents((studRes.data || []).filter(e => String(e.course?.id || e.course) === String(courseId)))
        setEnrollments((enrollRes.data || []).filter(e => String(e.course?.id || e.course) === String(courseId)))
      }
    } catch (err) {
      console.error('Failed to load tab data:', err)
    } finally {
      setTabLoading(false)
    }
  }

  // ── Sub-resource selections ──
  async function selectPaper(paper) {
    setSelectedPaper(paper)
    try {
      const res = await adminGetPaperQuestions(paper.id)
      setPaperQuestions(res.data || [])
    } catch (err) {
      console.error(err)
    }
  }

  async function selectTopic(topic) {
    setSelectedTopic(topic)
    try {
      const res = await adminGetTopicQuestions(topic.id)
      setTopicQuestions(res.data || [])
    } catch (err) {
      console.error(err)
    }
  }

  async function selectTheoryTopic(topic) {
    setSelectedTheoryTopic(topic)
    try {
      const res = await adminGetTheorySections(topic.id)
      setTheorySections(res.data || [])
    } catch (err) {
      console.error(err)
    }
  }

  async function selectPastPaper(paper) {
    setSelectedPastPaper(paper)
    try {
      if (paper.is_mcq) {
        const res = await adminGetPastPaperMCQQuestions(paper.id)
        setPastPaperMCQs(res.data || [])
      } else {
        const res = await adminGetPastPaperEssayQuestions(paper.id)
        setPastPaperEssays(res.data || [])
      }
    } catch (err) {
      console.error(err)
    }
  }

  // ── Actions ──
  async function handleDeleteMaterial(id) {
    if (!window.confirm('Delete this material?')) return
    try {
      await adminDeleteMaterial(id)
      loadTabData('materials')
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeleteDailyQ(id) {
    if (!window.confirm('Delete this question?')) return
    try {
      await adminDeleteDailyQuestion(id)
      loadTabData('daily')
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeletePaper(id) {
    if (!window.confirm('Delete this entire question paper?')) return
    try {
      await adminDeleteQuestionPaper(id)
      setSelectedPaper(null)
      loadTabData('papers')
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeletePaperQ(id) {
    if (!window.confirm('Delete this question?')) return
    try {
      await adminDeletePaperQuestion(id)
      if (selectedPaper) selectPaper(selectedPaper)
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeleteTopic(id) {
    if (!window.confirm('Delete this practice topic?')) return
    try {
      await adminDeleteTopic(id)
      setSelectedTopic(null)
      loadTabData('topics')
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeleteTopicQ(id) {
    if (!window.confirm('Delete this topic question?')) return
    try {
      await adminDeleteTopicQuestion(id)
      if (selectedTopic) selectTopic(selectedTopic)
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeleteTheoryTopic(id) {
    if (!window.confirm('Delete this theory topic?')) return
    try {
      await adminDeleteTheoryTopic(id)
      setSelectedTheoryTopic(null)
      loadTabData('theory')
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeleteTheorySec(id) {
    if (!window.confirm('Delete this section?')) return
    try {
      await adminDeleteTheorySection(id)
      if (selectedTheoryTopic) selectTheoryTopic(selectedTheoryTopic)
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeletePastPaper(id) {
    if (!window.confirm('Delete this past paper?')) return
    try {
      await adminDeletePastPaper(id)
      setSelectedPastPaper(null)
      loadTabData('pastpapers')
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeletePastPaperMCQ(id) {
    if (!window.confirm('Delete this MCQ?')) return
    try {
      await adminDeletePastPaperMCQQuestion(id)
      if (selectedPastPaper) selectPastPaper(selectedPastPaper)
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleDeletePastPaperEssay(id) {
    if (!window.confirm('Delete this Essay question?')) return
    try {
      await adminDeletePastPaperEssayQuestion(id)
      if (selectedPastPaper) selectPastPaper(selectedPastPaper)
    } catch (err) {
      alert('Delete failed')
    }
  }

  async function handleApprove(id) {
    try {
      await adminApproveEnrollment(id)
      loadTabData('students')
    } catch (err) {
      alert(JSON.stringify(err.response?.data || 'Approve failed'))
    }
  }

  async function handleReject(id) {
    const reason = prompt('Reason for rejection?') || ''
    try {
      await adminRejectEnrollment(id, { admin_note: reason })
      loadTabData('students')
    } catch (err) {
      alert(JSON.stringify(err.response?.data || 'Reject failed'))
    }
  }

  // ── Generic Modal Submissions ──
  async function handleModalSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (showModal === 'new_material') {
        const payload = new FormData()
        payload.append('course', courseId)
        payload.append('title', formData.title || '')
        payload.append('material_type', formData.material_type || 'note')
        payload.append('description', formData.description || '')
        payload.append('video_url', formData.video_url || '')
        payload.append('ordering', formData.ordering || 0)
        payload.append('is_active', true)
        if (formData.file) payload.append('file', formData.file)
        await adminCreateMaterial(payload)
        loadTabData('materials')
      } else if (showModal === 'new_daily_q') {
        await adminCreateDailyQuestion({
          course: courseId,
          active_date: formData.active_date || new Date().toISOString().split('T')[0],
          question_text: formData.question_text || '',
          option_a: formData.option_a || '',
          option_b: formData.option_b || '',
          option_c: formData.option_c || '',
          option_d: formData.option_d || '',
          correct_answer: formData.correct_answer || 'A',
          explanation: formData.explanation || '',
          is_active: true,
        })
        loadTabData('daily')
      } else if (showModal === 'new_paper') {
        await adminCreateQuestionPaper({
          course: courseId,
          title: formData.title || '',
          description: formData.description || '',
          duration_minutes: formData.duration_minutes || 120,
          is_active: true,
          ordering: formData.ordering || 0,
        })
        loadTabData('papers')
      } else if (showModal === 'new_paper_q') {
        await adminCreatePaperQuestion(selectedPaper.id, {
          paper: selectedPaper.id,
          question_text: formData.question_text || '',
          option_a: formData.option_a || '',
          option_b: formData.option_b || '',
          option_c: formData.option_c || '',
          option_d: formData.option_d || '',
          correct_answer: formData.correct_answer || 'A',
          explanation: formData.explanation || '',
          marks: formData.marks || 1,
          ordering: formData.ordering || 0,
        })
        selectPaper(selectedPaper)
      } else if (showModal === 'new_topic') {
        await adminCreateTopic({
          course: courseId,
          title: formData.title || '',
          description: formData.description || '',
          ordering: formData.ordering || 0,
          is_active: true,
        })
        loadTabData('topics')
      } else if (showModal === 'new_topic_q') {
        await adminCreateTopicQuestion(selectedTopic.id, {
          topic: selectedTopic.id,
          question_text: formData.question_text || '',
          option_a: formData.option_a || '',
          option_b: formData.option_b || '',
          option_c: formData.option_c || '',
          option_d: formData.option_d || '',
          correct_answer: formData.correct_answer || 'A',
          explanation: formData.explanation || '',
          ordering: formData.ordering || 0,
          is_active: true,
        })
        selectTopic(selectedTopic)
      } else if (showModal === 'new_theory_topic') {
        await adminCreateTheoryTopic({
          course: courseId,
          title: formData.title || '',
          ordering: formData.ordering || 0,
          is_active: true,
        })
        loadTabData('theory')
      } else if (showModal === 'new_theory_sec') {
        await adminCreateTheorySection(selectedTheoryTopic.id, {
          topic: selectedTheoryTopic.id,
          title: formData.title || '',
          content: formData.content || '',
          type: formData.type || 'text',
          ordering: formData.ordering || 0,
          is_active: true,
        })
        selectTheoryTopic(selectedTheoryTopic)
      } else if (showModal === 'new_past_paper') {
        await adminCreatePastPaper({
          course: courseId,
          year: formData.year || 2024,
          part_number: formData.part_number || 1,
          part_label: formData.part_label || '',
          is_mcq: formData.is_mcq !== false,
          is_active: true,
          ordering: formData.ordering || 0,
        })
        loadTabData('pastpapers')
      } else if (showModal === 'new_past_mcq') {
        await adminCreatePastPaperMCQQuestion(selectedPastPaper.id, {
          paper: selectedPastPaper.id,
          question_text: formData.question_text || '',
          option_a: formData.option_a || '',
          option_b: formData.option_b || '',
          option_c: formData.option_c || '',
          option_d: formData.option_d || '',
          option_e: formData.option_e || '',
          correct_answer: formData.correct_answer || 'A',
          explanation: formData.explanation || '',
          ordering: formData.ordering || 0,
          is_active: true,
        })
        selectPastPaper(selectedPastPaper)
      } else if (showModal === 'new_past_essay') {
        await adminCreatePastPaperEssayQuestion(selectedPastPaper.id, {
          paper: selectedPastPaper.id,
          question_text: formData.question_text || '',
          answer: formData.answer || '',
          marks: formData.marks || 10,
          ordering: formData.ordering || 0,
          is_active: true,
        })
        selectPastPaper(selectedPastPaper)
      }

      setShowModal(null)
      setFormData({})
    } catch (err) {
      alert(JSON.stringify(err.response?.data || 'Failed to save'))
    } finally {
      setSaving(false)
    }
  }

  if (loading || !course) {
    return (
      <main className="min-h-screen bg-[#0d140e] pt-[80px] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">Opening Course Studio...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#0d140e] pt-[76px] pb-16 px-4 sm:px-6 lg:px-8 text-white">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* ── BREADCRUMB & COURSE HEADER ── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
              <Link to="/tutor/dashboard" className="hover:text-emerald-400 transition-colors">
                ← Back to Tutor Dashboard
              </Link>
              <span>/</span>
              <span className="text-emerald-400 font-medium">{course.subject_name || 'Subject'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
              {course.title}
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                {course.mode}
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/streams/${course.subject || ''}/${course.id}`}
              target="_blank"
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold transition-all flex items-center gap-1.5"
            >
              <span>👁️</span> Student View
            </Link>
          </div>
        </div>

        {/* ── NAVIGATION TABS ── */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none border-b border-white/[0.08]">
          {TABS.map(tab => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id === 'startcourse') {
                    navigate(`/tutor/courses/${courseId}/start-course`)
                  } else {
                    setSearchParams({ tab: tab.id })
                  }
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-2 ${
                  active
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* ── TAB CONTENT AREA ── */}
        {tabLoading ? (
          <div className="py-24 text-center">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-gray-400">Loading tab content...</p>
          </div>
        ) : (
          <div className="space-y-6">

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[#141f16] border border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-400 mb-2">About This Course</h3>
                    <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">
                      {course.desc || 'No description added for this course.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
                    <div className="bg-[#0d140e] p-4 rounded-2xl border border-white/5">
                      <div className="text-[11px] text-gray-400">Schedule</div>
                      <div className="font-semibold text-sm text-white mt-1">{course.schedule}</div>
                    </div>
                    <div className="bg-[#0d140e] p-4 rounded-2xl border border-white/5">
                      <div className="text-[11px] text-gray-400">Monthly Fee</div>
                      <div className="font-semibold text-sm text-emerald-400 mt-1">{course.price}</div>
                    </div>
                    <div className="bg-[#0d140e] p-4 rounded-2xl border border-white/5">
                      <div className="text-[11px] text-gray-400">Language</div>
                      <div className="font-semibold text-sm text-white mt-1">{course.language}</div>
                    </div>
                    <div className="bg-[#0d140e] p-4 rounded-2xl border border-white/5">
                      <div className="text-[11px] text-gray-400">Duration</div>
                      <div className="font-semibold text-sm text-white mt-1">{course.duration}</div>
                    </div>
                    <div className="bg-[#0d140e] p-4 rounded-2xl border border-white/5">
                      <div className="text-[11px] text-gray-400">Total Seats</div>
                      <div className="font-semibold text-sm text-white mt-1">{course.seats}</div>
                    </div>
                    <div className="bg-[#0d140e] p-4 rounded-2xl border border-white/5">
                      <div className="text-[11px] text-gray-400">Seats Left</div>
                      <div className="font-semibold text-sm text-amber-400 mt-1">{course.seats_left}</div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-4">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">Studio Quick Actions</h3>
                  <div className="space-y-2.5">
                    <button
                      onClick={() => navigate(`/tutor/courses/${courseId}/start-course`)}
                      className="w-full text-left p-3.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-semibold flex items-center justify-between transition-colors text-emerald-200"
                    >
                      <span>🚀 Manage Start Course (Topics, Content & Qs)</span>
                      <span className="text-emerald-400">→</span>
                    </button>
                    <button
                      onClick={() => setSearchParams({ tab: 'daily' })}
                      className="w-full text-left p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-semibold flex items-center justify-between transition-colors"
                    >
                      <span>⚡ Post Daily MCQ Practice</span>
                      <span className="text-emerald-400">→</span>
                    </button>
                    <button
                      onClick={() => setSearchParams({ tab: 'papers' })}
                      className="w-full text-left p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-semibold flex items-center justify-between transition-colors"
                    >
                      <span>📝 Create Question Paper / Quiz</span>
                      <span className="text-emerald-400">→</span>
                    </button>
                    <button
                      onClick={() => setSearchParams({ tab: 'students' })}
                      className="w-full text-left p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-semibold flex items-center justify-between transition-colors"
                    >
                      <span>👥 View Enrolled Students</span>
                      <span className="text-emerald-400">→</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MATERIALS */}
            {activeTab === 'materials' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">Course Materials</h3>
                    <p className="text-xs text-gray-400">Upload notes, worksheets, model papers, and video lectures.</p>
                  </div>
                  <button
                    onClick={() => {
                      setFormData({ material_type: 'note' })
                      setShowModal('new_material')
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                  >
                    <span>+</span> Add Material
                  </button>
                </div>

                {materials.length === 0 ? (
                  <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center text-gray-400 text-sm">
                    No materials uploaded for this course yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {materials.map(m => (
                      <div key={m.id} className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-5 space-y-3 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              {m.material_type}
                            </span>
                            <span className="text-[11px] text-gray-500">Order #{m.ordering}</span>
                          </div>
                          <h4 className="font-bold text-sm text-white">{m.title}</h4>
                          {m.description && <p className="text-xs text-gray-400 line-clamp-2 mt-1">{m.description}</p>}
                          {m.video_url && <p className="text-[11px] text-cyan-400 truncate mt-1">🎬 {m.video_url}</p>}
                        </div>

                        <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                          {m.file ? (
                            <a href={m.file} target="_blank" rel="noreferrer" className="text-xs text-emerald-400 hover:underline">
                              Download File 📥
                            </a>
                          ) : (
                            <span className="text-xs text-gray-500">No file attached</span>
                          )}
                          <button
                            onClick={() => handleDeleteMaterial(m.id)}
                            className="text-xs text-rose-400 hover:text-rose-300 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: DAILY QUESTIONS */}
            {activeTab === 'daily' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">Daily MCQ Practice</h3>
                    <p className="text-xs text-gray-400">Post one question per day for continuous student engagement.</p>
                  </div>
                  <button
                    onClick={() => {
                      setFormData({ active_date: new Date().toISOString().split('T')[0], correct_answer: 'A' })
                      setShowModal('new_daily_q')
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                  >
                    <span>+</span> Add Daily Question
                  </button>
                </div>

                {dailyQuestions.length === 0 ? (
                  <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center text-gray-400 text-sm">
                    No daily questions published yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {dailyQuestions.map(q => (
                      <div key={q.id} className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md">
                            📅 Active Date: {q.active_date}
                          </span>
                          <button
                            onClick={() => handleDeleteDailyQ(q.id)}
                            className="text-xs text-rose-400 hover:text-rose-300"
                          >
                            Delete
                          </button>
                        </div>
                        <p className="text-sm font-medium text-white">{q.question_text}</p>
                        <div className="grid grid-cols-2 gap-2 text-xs text-gray-300">
                          <div className={`p-2 rounded-lg border ${q.correct_answer === 'A' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 bg-[#0d140e]'}`}>
                            A) {q.option_a}
                          </div>
                          <div className={`p-2 rounded-lg border ${q.correct_answer === 'B' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 bg-[#0d140e]'}`}>
                            B) {q.option_b}
                          </div>
                          <div className={`p-2 rounded-lg border ${q.correct_answer === 'C' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 bg-[#0d140e]'}`}>
                            C) {q.option_c}
                          </div>
                          <div className={`p-2 rounded-lg border ${q.correct_answer === 'D' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 bg-[#0d140e]'}`}>
                            D) {q.option_d}
                          </div>
                        </div>
                        {q.explanation && (
                          <div className="text-[11px] text-gray-400 bg-white/5 p-2.5 rounded-xl">
                            💡 <span className="font-semibold text-gray-300">Explanation:</span> {q.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: QUESTION PAPERS */}
            {activeTab === 'papers' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Papers list */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-base">Question Papers</h3>
                    <button
                      onClick={() => {
                        setFormData({ duration_minutes: 120 })
                        setShowModal('new_paper')
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      + New Paper
                    </button>
                  </div>

                  {questionPapers.length === 0 ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-6 text-center text-xs text-gray-400">
                      No question papers created.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {questionPapers.map(p => (
                        <div
                          key={p.id}
                          onClick={() => selectPaper(p)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                            selectedPaper?.id === p.id
                              ? 'bg-emerald-500/15 border-emerald-500 text-white'
                              : 'bg-[#141f16] border-white/5 text-gray-300 hover:bg-white/5'
                          }`}
                        >
                          <div>
                            <h4 className="font-bold text-xs">{p.title}</h4>
                            <span className="text-[11px] text-gray-400">⏱️ {p.duration_minutes} mins</span>
                          </div>
                          <button
                            onClick={e => {
                              e.stopPropagation()
                              handleDeletePaper(p.id)
                            }}
                            className="text-rose-400 hover:text-rose-300 text-xs p-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selected Paper questions */}
                <div className="lg:col-span-2 space-y-4">
                  {selectedPaper ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-6 space-y-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <div>
                          <h3 className="font-bold text-lg text-white">{selectedPaper.title}</h3>
                          <p className="text-xs text-gray-400">
                            {paperQuestions.length} Questions | Duration: {selectedPaper.duration_minutes} minutes
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setFormData({ correct_answer: 'A', marks: 1 })
                            setShowModal('new_paper_q')
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1"
                        >
                          <span>+</span> Add Question
                        </button>
                      </div>

                      {paperQuestions.length === 0 ? (
                        <div className="py-12 text-center text-xs text-gray-400">
                          No questions added to this paper yet. Click "+ Add Question" to add questions.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {paperQuestions.map((q, idx) => (
                            <div key={q.id} className="bg-[#0d140e] border border-white/5 rounded-2xl p-4 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-emerald-400">
                                  Q{idx + 1} ({q.marks} Mark{q.marks > 1 ? 's' : ''})
                                </span>
                                <button
                                  onClick={() => handleDeletePaperQ(q.id)}
                                  className="text-xs text-rose-400 hover:text-rose-300"
                                >
                                  Delete
                                </button>
                              </div>
                              <p className="text-xs text-white font-medium">{q.question_text}</p>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'A' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  A) {q.option_a}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'B' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  B) {q.option_b}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'C' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  C) {q.option_c}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'D' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  D) {q.option_d}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center text-xs text-gray-400">
                      Select or create a question paper on the left.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: TOPIC PRACTICE */}
            {activeTab === 'topics' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Topics list */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-base">Practice Topics</h3>
                    <button
                      onClick={() => {
                        setFormData({})
                        setShowModal('new_topic')
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      + New Topic
                    </button>
                  </div>

                  {topics.length === 0 ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-6 text-center text-xs text-gray-400">
                      No topics added yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {topics.map(t => (
                        <div
                          key={t.id}
                          onClick={() => selectTopic(t)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                            selectedTopic?.id === t.id
                              ? 'bg-emerald-500/15 border-emerald-500 text-white'
                              : 'bg-[#141f16] border-white/5 text-gray-300 hover:bg-white/5'
                          }`}
                        >
                          <div>
                            <h4 className="font-bold text-xs">{t.title}</h4>
                            <span className="text-[11px] text-gray-400">Order #{t.ordering}</span>
                          </div>
                          <button
                            onClick={e => {
                              e.stopPropagation()
                              handleDeleteTopic(t.id)
                            }}
                            className="text-rose-400 hover:text-rose-300 text-xs p-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selected Topic questions */}
                <div className="lg:col-span-2 space-y-4">
                  {selectedTopic ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-6 space-y-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <div>
                          <h3 className="font-bold text-lg text-white">{selectedTopic.title}</h3>
                          <p className="text-xs text-gray-400">{topicQuestions.length} Practice MCQs</p>
                        </div>
                        <button
                          onClick={() => {
                            setFormData({ correct_answer: 'A' })
                            setShowModal('new_topic_q')
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1"
                        >
                          <span>+</span> Add MCQ
                        </button>
                      </div>

                      {topicQuestions.length === 0 ? (
                        <div className="py-12 text-center text-xs text-gray-400">
                          No practice questions in this topic yet.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {topicQuestions.map((q, idx) => (
                            <div key={q.id} className="bg-[#0d140e] border border-white/5 rounded-2xl p-4 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-emerald-400">Question #{idx + 1}</span>
                                <button
                                  onClick={() => handleDeleteTopicQ(q.id)}
                                  className="text-xs text-rose-400 hover:text-rose-300"
                                >
                                  Delete
                                </button>
                              </div>
                              <p className="text-xs text-white font-medium">{q.question_text}</p>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'A' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  A) {q.option_a}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'B' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  B) {q.option_b}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'C' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  C) {q.option_c}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'D' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  D) {q.option_d}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center text-xs text-gray-400">
                      Select or create a topic on the left.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: THEORY */}
            {activeTab === 'theory' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Theory topics list */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-base">Theory Topics</h3>
                    <button
                      onClick={() => {
                        setFormData({})
                        setShowModal('new_theory_topic')
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      + New Topic
                    </button>
                  </div>

                  {theoryTopics.length === 0 ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-6 text-center text-xs text-gray-400">
                      No theory topics added yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {theoryTopics.map(t => (
                        <div
                          key={t.id}
                          onClick={() => selectTheoryTopic(t)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                            selectedTheoryTopic?.id === t.id
                              ? 'bg-emerald-500/15 border-emerald-500 text-white'
                              : 'bg-[#141f16] border-white/5 text-gray-300 hover:bg-white/5'
                          }`}
                        >
                          <div>
                            <h4 className="font-bold text-xs">{t.title}</h4>
                            <span className="text-[11px] text-gray-400">Order #{t.ordering}</span>
                          </div>
                          <button
                            onClick={e => {
                              e.stopPropagation()
                              handleDeleteTheoryTopic(t.id)
                            }}
                            className="text-rose-400 hover:text-rose-300 text-xs p-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Theory sections */}
                <div className="lg:col-span-2 space-y-4">
                  {selectedTheoryTopic ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-6 space-y-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <div>
                          <h3 className="font-bold text-lg text-white">{selectedTheoryTopic.title}</h3>
                          <p className="text-xs text-gray-400">{theorySections.length} Content Blocks</p>
                        </div>
                        <button
                          onClick={() => {
                            setFormData({ type: 'text' })
                            setShowModal('new_theory_sec')
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1"
                        >
                          <span>+</span> Add Section
                        </button>
                      </div>

                      {theorySections.length === 0 ? (
                        <div className="py-12 text-center text-xs text-gray-400">
                          No sections in this theory topic yet. Click "+ Add Section" to add content.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {theorySections.map(sec => (
                            <div key={sec.id} className="bg-[#0d140e] border border-white/5 rounded-2xl p-4 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">
                                  {sec.type}
                                </span>
                                <button
                                  onClick={() => handleDeleteTheorySec(sec.id)}
                                  className="text-xs text-rose-400 hover:text-rose-300"
                                >
                                  Delete
                                </button>
                              </div>
                              {sec.title && <h4 className="font-semibold text-sm text-white">{sec.title}</h4>}
                              <p className="text-xs text-gray-300 whitespace-pre-line leading-relaxed">{sec.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center text-xs text-gray-400">
                      Select or create a theory topic on the left.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 7: PAST PAPERS */}
            {activeTab === 'pastpapers' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Past papers list */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-base">Course Past Papers</h3>
                    <button
                      onClick={() => {
                        setFormData({ year: 2024, part_number: 1, is_mcq: true })
                        setShowModal('new_past_paper')
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      + New Paper
                    </button>
                  </div>

                  {pastPapers.length === 0 ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-6 text-center text-xs text-gray-400">
                      No past papers added.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {pastPapers.map(p => (
                        <div
                          key={p.id}
                          onClick={() => selectPastPaper(p)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                            selectedPastPaper?.id === p.id
                              ? 'bg-emerald-500/15 border-emerald-500 text-white'
                              : 'bg-[#141f16] border-white/5 text-gray-300 hover:bg-white/5'
                          }`}
                        >
                          <div>
                            <h4 className="font-bold text-xs">{p.year} – {p.part_label || `Part ${p.part_number}`}</h4>
                            <span className="text-[11px] text-gray-400">{p.is_mcq ? 'MCQ Paper' : 'Essay Paper'}</span>
                          </div>
                          <button
                            onClick={e => {
                              e.stopPropagation()
                              handleDeletePastPaper(p.id)
                            }}
                            className="text-rose-400 hover:text-rose-300 text-xs p-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Past paper details */}
                <div className="lg:col-span-2 space-y-4">
                  {selectedPastPaper ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-6 space-y-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <div>
                          <h3 className="font-bold text-lg text-white">
                            {selectedPastPaper.year} – {selectedPastPaper.part_label || `Part ${selectedPastPaper.part_number}`}
                          </h3>
                          <p className="text-xs text-gray-400">
                            {selectedPastPaper.is_mcq ? `${pastPaperMCQs.length} MCQ Questions` : `${pastPaperEssays.length} Essay Questions`}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            if (selectedPastPaper.is_mcq) {
                              setFormData({ correct_answer: 'A' })
                              setShowModal('new_past_mcq')
                            } else {
                              setFormData({ marks: 10 })
                              setShowModal('new_past_essay')
                            }
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1"
                        >
                          <span>+</span> Add {selectedPastPaper.is_mcq ? 'MCQ' : 'Essay'} Question
                        </button>
                      </div>

                      {selectedPastPaper.is_mcq ? (
                        <div className="space-y-4">
                          {pastPaperMCQs.map((q, idx) => (
                            <div key={q.id} className="bg-[#0d140e] border border-white/5 rounded-2xl p-4 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-emerald-400">MCQ #{idx + 1}</span>
                                <button
                                  onClick={() => handleDeletePastPaperMCQ(q.id)}
                                  className="text-xs text-rose-400 hover:text-rose-300"
                                >
                                  Delete
                                </button>
                              </div>
                              <p className="text-xs text-white font-medium">{q.question_text}</p>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'A' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  A) {q.option_a}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'B' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  B) {q.option_b}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'C' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  C) {q.option_c}
                                </div>
                                <div className={`p-2 rounded-lg border ${q.correct_answer === 'D' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-semibold' : 'border-white/5 text-gray-400'}`}>
                                  D) {q.option_d}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {pastPaperEssays.map((q, idx) => (
                            <div key={q.id} className="bg-[#0d140e] border border-white/5 rounded-2xl p-4 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-emerald-400">Essay Question #{idx + 1} ({q.marks} Marks)</span>
                                <button
                                  onClick={() => handleDeletePastPaperEssay(q.id)}
                                  className="text-xs text-rose-400 hover:text-rose-300"
                                >
                                  Delete
                                </button>
                              </div>
                              <p className="text-xs text-white font-medium whitespace-pre-line">{q.question_text}</p>
                              {q.answer && (
                                <div className="text-[11px] text-gray-300 bg-white/5 p-3 rounded-xl">
                                  <div className="font-semibold text-emerald-400 mb-1">Model Answer / Marking Scheme:</div>
                                  <div className="whitespace-pre-line">{q.answer}</div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center text-xs text-gray-400">
                      Select or create a past paper on the left.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 8: STUDENTS */}
            {activeTab === 'students' && (
              <div className="space-y-6">
                {/* Pending Enrollments */}
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>⏳</span> Pending Enrollments ({enrollments.filter(e => e.status === 'pending').length})
                  </h3>
                  {enrollments.filter(e => e.status === 'pending').length === 0 ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-6 text-center text-xs text-gray-400">
                      No pending enrollment requests.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {enrollments.filter(e => e.status === 'pending').map(e => (
                        <div key={e.id} className="bg-[#141f16] border border-amber-500/20 rounded-2xl p-4 flex items-center justify-between gap-4">
                          <div>
                            <div className="font-bold text-sm text-white">{e.student?.first_name} {e.student?.last_name}</div>
                            <div className="text-xs text-gray-400">{e.student?.email} • {e.student?.phone || 'No phone'}</div>
                            {e.payment_note && <div className="text-[11px] text-amber-400 mt-1">Note: {e.payment_note}</div>}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleApprove(e.id)}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(e.id)}
                              className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Approved Students */}
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>👥</span> Approved Active Students ({students.length})
                  </h3>
                  {students.length === 0 ? (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-8 text-center text-xs text-gray-400">
                      No approved students yet.
                    </div>
                  ) : (
                    <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl overflow-hidden">
                      <table className="w-full text-left text-xs text-gray-300">
                        <thead className="bg-[#0d140e] text-gray-400 uppercase font-semibold text-[10px] border-b border-white/10">
                          <tr>
                            <th className="p-3.5">Student Name</th>
                            <th className="p-3.5">Email</th>
                            <th className="p-3.5">Phone</th>
                            <th className="p-3.5">Enrolled Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {students.map(e => (
                            <tr key={e.id} className="hover:bg-white/5 transition-colors">
                              <td className="p-3.5 font-semibold text-white">{e.student?.first_name} {e.student?.last_name}</td>
                              <td className="p-3.5">{e.student?.email}</td>
                              <td className="p-3.5">{e.student?.phone || '–'}</td>
                              <td className="p-3.5 text-gray-500">{new Date(e.created_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        )}

      </div>

      {/* ── MODAL DIALOGS ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#162118] border border-emerald-500/30 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-base font-bold text-white capitalize">
                {showModal.replace(/_/g, ' ')}
              </h3>
              <button
                onClick={() => setShowModal(null)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4 text-xs">
              
              {/* Form for Material */}
              {showModal === 'new_material' && (
                <>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={formData.title || ''}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      placeholder="e.g. Unit 1 Physics Theory Summary Notes"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Type</label>
                    <select
                      value={formData.material_type || 'note'}
                      onChange={e => setFormData({ ...formData, material_type: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    >
                      <option value="note">Note (PDF / Document)</option>
                      <option value="paper">Paper / Worksheet</option>
                      <option value="video">Video Recording Link</option>
                      <option value="other">Other Asset</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Description (Optional)</label>
                    <textarea
                      rows={2}
                      value={formData.description || ''}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Video URL (Optional)</label>
                    <input
                      type="url"
                      value={formData.video_url || ''}
                      onChange={e => setFormData({ ...formData, video_url: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Attach File (PDF, etc.)</label>
                    <input
                      type="file"
                      onChange={e => setFormData({ ...formData, file: e.target.files[0] })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2 text-white"
                    />
                  </div>
                </>
              )}

              {/* Form for Daily Question */}
              {showModal === 'new_daily_q' && (
                <>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Active Date</label>
                    <input
                      type="date"
                      required
                      value={formData.active_date || ''}
                      onChange={e => setFormData({ ...formData, active_date: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Question Text</label>
                    <textarea
                      rows={3}
                      required
                      value={formData.question_text || ''}
                      onChange={e => setFormData({ ...formData, question_text: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option A</label>
                      <input
                        type="text"
                        required
                        value={formData.option_a || ''}
                        onChange={e => setFormData({ ...formData, option_a: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option B</label>
                      <input
                        type="text"
                        required
                        value={formData.option_b || ''}
                        onChange={e => setFormData({ ...formData, option_b: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option C</label>
                      <input
                        type="text"
                        required
                        value={formData.option_c || ''}
                        onChange={e => setFormData({ ...formData, option_c: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option D</label>
                      <input
                        type="text"
                        required
                        value={formData.option_d || ''}
                        onChange={e => setFormData({ ...formData, option_d: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Correct Answer</label>
                    <select
                      value={formData.correct_answer || 'A'}
                      onChange={e => setFormData({ ...formData, correct_answer: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    >
                      <option value="A">Option A</option>
                      <option value="B">Option B</option>
                      <option value="C">Option C</option>
                      <option value="D">Option D</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Explanation (Optional)</label>
                    <textarea
                      rows={2}
                      value={formData.explanation || ''}
                      onChange={e => setFormData({ ...formData, explanation: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2 text-white resize-none"
                    />
                  </div>
                </>
              )}

              {/* Form for Paper */}
              {showModal === 'new_paper' && (
                <>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Paper Title</label>
                    <input
                      type="text"
                      required
                      value={formData.title || ''}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      placeholder="e.g. Monthly Term Test 1"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Duration (Minutes)</label>
                    <input
                      type="number"
                      required
                      value={formData.duration_minutes || 120}
                      onChange={e => setFormData({ ...formData, duration_minutes: Number(e.target.value) })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Description (Optional)</label>
                    <textarea
                      rows={2}
                      value={formData.description || ''}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                    />
                  </div>
                </>
              )}

              {/* Form for Paper Question */}
              {(showModal === 'new_paper_q' || showModal === 'new_topic_q' || showModal === 'new_past_mcq') && (
                <>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Question Text</label>
                    <textarea
                      rows={3}
                      required
                      value={formData.question_text || ''}
                      onChange={e => setFormData({ ...formData, question_text: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option A</label>
                      <input
                        type="text"
                        required
                        value={formData.option_a || ''}
                        onChange={e => setFormData({ ...formData, option_a: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option B</label>
                      <input
                        type="text"
                        required
                        value={formData.option_b || ''}
                        onChange={e => setFormData({ ...formData, option_b: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option C</label>
                      <input
                        type="text"
                        required
                        value={formData.option_c || ''}
                        onChange={e => setFormData({ ...formData, option_c: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option D</label>
                      <input
                        type="text"
                        required
                        value={formData.option_d || ''}
                        onChange={e => setFormData({ ...formData, option_d: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                  {showModal === 'new_past_mcq' && (
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Option E (Optional)</label>
                      <input
                        type="text"
                        value={formData.option_e || ''}
                        onChange={e => setFormData({ ...formData, option_e: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Correct Answer</label>
                      <select
                        value={formData.correct_answer || 'A'}
                        onChange={e => setFormData({ ...formData, correct_answer: e.target.value })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      >
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                        {showModal === 'new_past_mcq' && <option value="E">Option E</option>}
                      </select>
                    </div>
                    {showModal === 'new_paper_q' && (
                      <div>
                        <label className="block text-gray-400 font-semibold mb-1">Marks</label>
                        <input
                          type="number"
                          value={formData.marks || 1}
                          onChange={e => setFormData({ ...formData, marks: Number(e.target.value) })}
                          className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Form for Topic / Theory Topic */}
              {(showModal === 'new_topic' || showModal === 'new_theory_topic') && (
                <>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Topic Title</label>
                    <input
                      type="text"
                      required
                      value={formData.title || ''}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      placeholder="e.g. Newton's Laws of Motion"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Order Index</label>
                    <input
                      type="number"
                      value={formData.ordering || 0}
                      onChange={e => setFormData({ ...formData, ordering: Number(e.target.value) })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                </>
              )}

              {/* Form for Theory Section */}
              {showModal === 'new_theory_sec' && (
                <>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Section Type</label>
                    <select
                      value={formData.type || 'text'}
                      onChange={e => setFormData({ ...formData, type: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    >
                      <option value="text">Regular Text</option>
                      <option value="definition">Definition</option>
                      <option value="formula">Formula</option>
                      <option value="note">Key Note</option>
                      <option value="important">Important / Alert</option>
                      <option value="example">Example</option>
                      <option value="summary">Summary</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Sub-heading (Optional)</label>
                    <input
                      type="text"
                      value={formData.title || ''}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Content / Explanation</label>
                    <textarea
                      rows={4}
                      required
                      value={formData.content || ''}
                      onChange={e => setFormData({ ...formData, content: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                    />
                  </div>
                </>
              )}

              {/* Form for Past Paper */}
              {showModal === 'new_past_paper' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Year</label>
                      <input
                        type="number"
                        required
                        value={formData.year || 2024}
                        onChange={e => setFormData({ ...formData, year: Number(e.target.value) })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold mb-1">Part Number</label>
                      <select
                        value={formData.part_number || 1}
                        onChange={e => setFormData({ ...formData, part_number: Number(e.target.value) })}
                        className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      >
                        <option value={1}>Part 1</option>
                        <option value={2}>Part 2</option>
                        <option value={3}>Part 3</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Format</label>
                    <select
                      value={formData.is_mcq ? 'mcq' : 'essay'}
                      onChange={e => setFormData({ ...formData, is_mcq: e.target.value === 'mcq' })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    >
                      <option value="mcq">MCQ Paper</option>
                      <option value="essay">Structured / Essay Paper</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Label (Optional)</label>
                    <input
                      type="text"
                      value={formData.part_label || ''}
                      onChange={e => setFormData({ ...formData, part_label: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                      placeholder="e.g. Part 1 – MCQ"
                    />
                  </div>
                </>
              )}

              {/* Form for Past Paper Essay Question */}
              {showModal === 'new_past_essay' && (
                <>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Essay Question Text</label>
                    <textarea
                      rows={4}
                      required
                      value={formData.question_text || ''}
                      onChange={e => setFormData({ ...formData, question_text: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Model Answer / Marking Scheme</label>
                    <textarea
                      rows={3}
                      value={formData.answer || ''}
                      onChange={e => setFormData({ ...formData, answer: e.target.value })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-semibold mb-1">Total Marks</label>
                    <input
                      type="number"
                      value={formData.marks || 10}
                      onChange={e => setFormData({ ...formData, marks: Number(e.target.value) })}
                      className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowModal(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-2"
                >
                  {saving ? 'Saving...' : 'Save & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </main>
  )
}
