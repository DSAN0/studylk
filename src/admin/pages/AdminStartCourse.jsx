import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  adminGetCourses,
  adminGetStartCourseTree,
  adminCreateSubjectTopic,
  adminUpdateSubjectTopic,
  adminDeleteSubjectTopic,
  adminCreateMainTopic,
  adminUpdateMainTopic,
  adminDeleteMainTopic,
  adminCreateSubTopic,
  adminUpdateSubTopic,
  adminDeleteSubTopic,
  adminGetStartCourseContent,
  adminCreateStartCourseContent,
  adminUpdateStartCourseContent,
  adminDeleteStartCourseContent,
  adminGetStartCourseQuestions,
  adminCreateStartCourseQuestion,
  adminUpdateStartCourseQuestion,
  adminDeleteStartCourseQuestion,
} from '../../api/api'
import MathText from '../../components/MathText'
import MathToolbar from '../../components/MathToolbar'
import AdminLayout from '../components/AdminLayout'

const FONT_STACK = "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"

const CONTENT_TYPES = [
  { value: 'text',       label: 'Text',       icon: '📝', bg: '#F8FAFC', border: '#CBD5E1', color: '#334155' },
  { value: 'definition', label: 'Definition', icon: '📘', bg: '#EFF6FF', border: '#BFDBFE', color: '#1D4ED8' },
  { value: 'example',    label: 'Example',    icon: '🔍', bg: '#F1F5F9', border: '#CBD5E1', color: '#04AA6D' },
  { value: 'note',       label: 'Note',       icon: '💡', bg: '#FFFFCC', border: '#FDE047', color: '#A16207' },
  { value: 'important',  label: 'Important',  icon: '⚠️', bg: '#FEF2F2', border: '#FECACA', color: '#B91C1C' },
  { value: 'formula',    label: 'Formula',    icon: '🔢', bg: '#ECFDF5', border: '#A7F3D0', color: '#047857' },
  { value: 'summary',    label: 'Summary',    icon: '📋', bg: '#F5F3FF', border: '#DDD6FE', color: '#6D28D9' },
  { value: 'image',      label: 'Photo Only', icon: '🖼️', bg: '#F0F9FF', border: '#BAE6FD', color: '#0369A1' },
]

const TYPE_MAP = Object.fromEntries(CONTENT_TYPES.map(t => [t.value, t]))
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E']

const emptyBlockForm = {
  content_type: 'text',
  title: '',
  content: '',
  image: null,
  image_preview: null,
  clear_image: false,
  image_caption: '',
  ordering: 0,
  is_active: true,
}

const emptyQuestionForm = {
  question_text: '',
  question_image: null,
  question_image_preview: null,
  clear_question_image: false,

  option_a: '',
  option_a_image: null,
  option_a_image_preview: null,
  clear_option_a_image: false,

  option_b: '',
  option_b_image: null,
  option_b_image_preview: null,
  clear_option_b_image: false,

  option_c: '',
  option_c_image: null,
  option_c_image_preview: null,
  clear_option_c_image: false,

  option_d: '',
  option_d_image: null,
  option_d_image_preview: null,
  clear_option_d_image: false,

  option_e: '',
  option_e_image: null,
  option_e_image_preview: null,
  clear_option_e_image: false,

  correct_answer: 'A',
  explanation: '',
  explanation_image: null,
  explanation_image_preview: null,
  clear_explanation_image: false,

  ordering: 0,
  is_active: true,
}

function formatApiError(err) {
  const data = err?.response?.data
  if (!data) return err?.message || 'Request failed.'
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  if (Array.isArray(data)) return data.join(' ')
  return Object.entries(data)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
    .join(' | ')
}

export default function AdminStartCourse({ role = 'admin' }) {
  const navigate = useNavigate()
  const { courseId: routeCourseId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const isTutor = role === 'tutor'

  const [courses, setCourses] = useState([])
  const [selectedCourseId, setSelectedCourseId] = useState(
    routeCourseId || searchParams.get('course') || ''
  )
  const [subjectTopics, setSubjectTopics] = useState([])
  const [activeSubjectTopicId, setActiveSubjectTopicId] = useState(null)
  const [mainTopics, setMainTopics] = useState([])
  const [expandedMains, setExpandedMains] = useState({})
  const [selectedTopic, setSelectedTopic] = useState(null) // { type: 'main'|'sub', id, title, mainTopicId }

  const [editorTab, setEditorTab] = useState('content') // 'content' | 'questions'
  const [blocks, setBlocks] = useState([])
  const [questions, setQuestions] = useState([])

  // Topic create/edit modal
  const [topicModal, setTopicModal] = useState(null)
  // { mode: 'create'|'edit', type: 'subject'|'main'|'sub', mainTopicId?, item? }
  const [topicForm, setTopicForm] = useState({
    title: '',
    description: '',
    icon: '📘',
    subject_topic: '',
    ordering: 0,
    is_active: true,
  })
  const [savingTopic, setSavingTopic] = useState(false)

  // Block form
  const [blockForm, setBlockForm] = useState(emptyBlockForm)
  const [editingBlockId, setEditingBlockId] = useState(null)
  const [showBlockPreview, setShowBlockPreview] = useState(false)
  const [savingBlock, setSavingBlock] = useState(false)
  const blockContentRef = useRef(null)
  const blockImageRef = useRef(null)

  // Question form
  const [qForm, setQForm] = useState(emptyQuestionForm)
  const [editingQId, setEditingQId] = useState(null)
  const [showQPreview, setShowQPreview] = useState(false)
  const [savingQ, setSavingQ] = useState(false)
  const qTextRef = useRef(null)
  const qExpRef = useRef(null)

  const [loadingCourses, setLoadingCourses] = useState(true)
  const [loadingTree, setLoadingTree] = useState(false)
  const [loadingItems, setLoadingItems] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadCourses()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedCourseId) {
      setSearchParams({ course: selectedCourseId }, { replace: true })
      loadTree(selectedCourseId)
    }
  }, [selectedCourseId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedTopic) {
      loadTopicItems(selectedTopic.type, selectedTopic.id)
    }
  }, [selectedTopic?.type, selectedTopic?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleSelectTopic(topic) {
    setSelectedTopic(topic)
    setEditingBlockId(null)
    setBlockForm(emptyBlockForm)
    setShowBlockPreview(false)
    if (blockImageRef.current) blockImageRef.current.value = ''
    setEditingQId(null)
    setQForm(emptyQuestionForm)
    setShowQPreview(false)
    if (!topic) {
      setBlocks([])
      setQuestions([])
    }
  }

  function flashSuccess(msg) {
    setSuccess(msg)
    setError('')
    setTimeout(() => setSuccess(prev => (prev === msg ? '' : prev)), 3500)
  }

  async function loadCourses() {
    if (isTutor && routeCourseId) {
      setSelectedCourseId(routeCourseId)
      setLoadingCourses(false)
      return
    }
    setLoadingCourses(true)
    try {
      const res = await adminGetCourses()
      const list = res.data || []
      setCourses(list)
      const fromUrl = routeCourseId || searchParams.get('course')
      if (fromUrl && list.some(c => c.id === fromUrl)) {
        setSelectedCourseId(fromUrl)
      } else if (list.length > 0) {
        setSelectedCourseId(list[0].id)
      }
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoadingCourses(false)
    }
  }

  async function loadTree(courseId, keepSelection = false, preferredSubjectTopicId = null) {
    setLoadingTree(true)
    setError('')
    try {
      const res = await adminGetStartCourseTree(courseId)
      const sts = res.data?.subject_topics || []
      const mts = res.data?.main_topics || []
      setSubjectTopics(sts)
      setMainTopics(mts)

      setExpandedMains(prev => {
        const next = { ...prev }
        mts.forEach(mt => {
          if (next[mt.id] === undefined) next[mt.id] = true
        })
        return next
      })

      let nextStId = preferredSubjectTopicId ?? (keepSelection ? activeSubjectTopicId : null)
      if (nextStId !== null && !sts.some(s => s.id === nextStId)) {
        nextStId = null
      }
      if (nextStId === null && sts.length > 0) {
        nextStId = sts[0].id
      }
      setActiveSubjectTopicId(nextStId)

      const scopedMains = nextStId
        ? mts.filter(mt => mt.subject_topic === nextStId)
        : mts

      if (!keepSelection) {
        if (scopedMains.length > 0) {
          setSelectedTopic({
            type: 'main',
            id: scopedMains[0].id,
            title: scopedMains[0].title,
            mainTopicId: scopedMains[0].id,
          })
        } else {
          setSelectedTopic(null)
        }
      } else if (selectedTopic) {
        // Refresh title if edited
        let found = null
        for (const mt of mts) {
          if (selectedTopic.type === 'main' && mt.id === selectedTopic.id) {
            found = { type: 'main', id: mt.id, title: mt.title, mainTopicId: mt.id }
          }
          for (const st of mt.sub_topics || []) {
            if (selectedTopic.type === 'sub' && st.id === selectedTopic.id) {
              found = { type: 'sub', id: st.id, title: st.title, mainTopicId: mt.id }
            }
          }
        }
        setSelectedTopic(found)
      }
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoadingTree(false)
    }
  }

  async function loadTopicItems(type, id) {
    setLoadingItems(true)
    try {
      const [cRes, qRes] = await Promise.all([
        adminGetStartCourseContent(type, id),
        adminGetStartCourseQuestions(type, id),
      ])
      setBlocks(cRes.data || [])
      setQuestions(qRes.data || [])
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoadingItems(false)
    }
  }

  // ── Subject Topic selector ──
  function handleSelectSubjectTopic(stId) {
    setActiveSubjectTopicId(stId)
    const scopedMains = mainTopics.filter(mt => mt.subject_topic === stId)
    if (scopedMains.length > 0) {
      handleSelectTopic({
        type: 'main',
        id: scopedMains[0].id,
        title: scopedMains[0].title,
        mainTopicId: scopedMains[0].id,
      })
    } else {
      handleSelectTopic(null)
    }
  }

  // ── Topic modal handlers ──
  function openCreateSubjectTopic() {
    setTopicForm({
      title: '',
      description: '',
      icon: '📘',
      subject_topic: '',
      ordering: subjectTopics.length + 1,
      is_active: true,
    })
    setTopicModal({ mode: 'create', type: 'subject' })
  }

  function openEditSubjectTopic(st) {
    setTopicForm({
      title: st.title || '',
      description: st.description || '',
      icon: st.icon || '📘',
      subject_topic: '',
      ordering: st.ordering ?? 0,
      is_active: st.is_active ?? true,
    })
    setTopicModal({ mode: 'edit', type: 'subject', item: st })
  }

  function openCreateMainTopic() {
    if (subjectTopics.length === 0) {
      setError('Please create a Subject Topic first before adding Main Topics.')
      openCreateSubjectTopic()
      return
    }
    const targetStId = activeSubjectTopicId || subjectTopics[0].id
    const scopedCount = mainTopics.filter(mt => mt.subject_topic === targetStId).length
    setTopicForm({
      title: '',
      description: '',
      icon: '📘',
      subject_topic: String(targetStId),
      ordering: scopedCount + 1,
      is_active: true,
    })
    setTopicModal({ mode: 'create', type: 'main' })
  }

  function openEditMainTopic(mt) {
    setTopicForm({
      title: mt.title || '',
      description: mt.description || '',
      icon: '📘',
      subject_topic: mt.subject_topic ? String(mt.subject_topic) : '',
      ordering: mt.ordering ?? 0,
      is_active: mt.is_active ?? true,
    })
    setTopicModal({ mode: 'edit', type: 'main', item: mt })
  }

  function openCreateSubTopic(mt) {
    const subs = mt.sub_topics || []
    setTopicForm({
      title: '',
      description: '',
      icon: '📘',
      subject_topic: '',
      ordering: subs.length + 1,
      is_active: true,
    })
    setTopicModal({ mode: 'create', type: 'sub', mainTopicId: mt.id, parentTitle: mt.title })
  }

  function openEditSubTopic(st, mainTopicId) {
    setTopicForm({
      title: st.title || '',
      description: st.description || '',
      icon: '📘',
      subject_topic: '',
      ordering: st.ordering ?? 0,
      is_active: st.is_active ?? true,
    })
    setTopicModal({ mode: 'edit', type: 'sub', mainTopicId, item: st })
  }

  async function handleSaveTopic(e) {
    e.preventDefault()
    if (!topicModal || !topicForm.title.trim()) return
    setSavingTopic(true)
    setError('')
    try {
      const payload = {
        title: topicForm.title.trim(),
        description: topicForm.description || '',
        ordering: Number(topicForm.ordering) || 0,
        is_active: !!topicForm.is_active,
      }
      if (topicModal.type === 'subject') {
        payload.icon = (topicForm.icon || '📘').trim()
        if (topicModal.mode === 'create') {
          const res = await adminCreateSubjectTopic({ ...payload, course: selectedCourseId })
          await loadTree(selectedCourseId, false, res.data.id)
          flashSuccess('Subject Topic added.')
        } else {
          await adminUpdateSubjectTopic(topicModal.item.id, payload)
          await loadTree(selectedCourseId, true, topicModal.item.id)
          flashSuccess('Subject Topic updated.')
        }
      } else if (topicModal.type === 'main') {
        const stId = topicForm.subject_topic ? Number(topicForm.subject_topic) : (activeSubjectTopicId || null)
        if (topicModal.mode === 'create') {
          const res = await adminCreateMainTopic({
            ...payload,
            course: selectedCourseId,
            subject_topic: stId,
          })
          await loadTree(selectedCourseId, true, stId)
          setExpandedMains(prev => ({ ...prev, [res.data.id]: true }))
          handleSelectTopic({ type: 'main', id: res.data.id, title: res.data.title, mainTopicId: res.data.id })
          flashSuccess('Main topic added.')
        } else {
          await adminUpdateMainTopic(topicModal.item.id, {
            ...payload,
            subject_topic: stId,
          })
          await loadTree(selectedCourseId, true, stId)
          flashSuccess('Main topic updated.')
        }
      } else {
        if (topicModal.mode === 'create') {
          const res = await adminCreateSubTopic(topicModal.mainTopicId, payload)
          await loadTree(selectedCourseId, true)
          setExpandedMains(prev => ({ ...prev, [topicModal.mainTopicId]: true }))
          handleSelectTopic({
            type: 'sub',
            id: res.data.id,
            title: res.data.title,
            mainTopicId: topicModal.mainTopicId,
          })
          flashSuccess('Sub topic added.')
        } else {
          await adminUpdateSubTopic(topicModal.item.id, payload)
          await loadTree(selectedCourseId, true)
          flashSuccess('Sub topic updated.')
        }
      }
      setTopicModal(null)
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setSavingTopic(false)
    }
  }

  async function handleDeleteSubjectTopic(st) {
    if (!confirm(`Delete Subject Topic "${st.title}" and ALL its main topics, sub topics, content, and questions?`)) return
    try {
      await adminDeleteSubjectTopic(st.id)
      const resetSel = activeSubjectTopicId === st.id
      if (resetSel) handleSelectTopic(null)
      await loadTree(selectedCourseId, !resetSel, resetSel ? null : activeSubjectTopicId)
      flashSuccess('Subject Topic deleted.')
    } catch (err) {
      setError(formatApiError(err))
    }
  }

  async function handleDeleteMainTopic(mt) {
    if (!confirm(`Delete main topic "${mt.title}" and ALL its sub topics, content, and questions?`)) return
    try {
      await adminDeleteMainTopic(mt.id)
      const resetSel = selectedTopic?.mainTopicId === mt.id
      await loadTree(selectedCourseId, !resetSel)
      flashSuccess('Main topic deleted.')
    } catch (err) {
      setError(formatApiError(err))
    }
  }

  async function handleDeleteSubTopic(st) {
    if (!confirm(`Delete sub topic "${st.title}" and all its content and questions?`)) return
    try {
      await adminDeleteSubTopic(st.id)
      const resetSel = selectedTopic?.type === 'sub' && selectedTopic?.id === st.id
      await loadTree(selectedCourseId, !resetSel)
      flashSuccess('Sub topic deleted.')
    } catch (err) {
      setError(formatApiError(err))
    }
  }

  // ── Content block handlers ──
  function resetBlockForm() {
    setEditingBlockId(null)
    setBlockForm({ ...emptyBlockForm, ordering: blocks.length + 1 })
    setShowBlockPreview(false)
    if (blockImageRef.current) blockImageRef.current.value = ''
  }

  function startEditBlock(block) {
    setEditingBlockId(block.id)
    setBlockForm({
      content_type: block.content_type || 'text',
      title: block.title || '',
      content: block.content || '',
      image: null,
      image_preview: block.image_url || null,
      clear_image: false,
      image_caption: block.image_caption || '',
      ordering: block.ordering ?? 0,
      is_active: block.is_active ?? true,
    })
    setEditorTab('content')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleBlockFileChange(file) {
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be 10 MB or smaller.')
      return
    }
    setBlockForm(prev => ({
      ...prev,
      image: file,
      image_preview: URL.createObjectURL(file),
      clear_image: false,
    }))
  }

  async function handleSaveBlock(e) {
    e.preventDefault()
    if (!selectedTopic) return
    if (!blockForm.content.trim() && !blockForm.image && !blockForm.image_preview) {
      setError('Please enter text content or attach a photo.')
      return
    }

    setSavingBlock(true)
    setError('')
    try {
      const fd = new FormData()
      if (!editingBlockId) {
        if (selectedTopic.type === 'main') fd.append('main_topic', selectedTopic.id)
        else fd.append('sub_topic', selectedTopic.id)
      }
      fd.append('content_type', blockForm.content_type)
      fd.append('title', blockForm.title || '')
      fd.append('content', blockForm.content || '')
      fd.append('image_caption', blockForm.image_caption || '')
      fd.append('ordering', Number(blockForm.ordering) || 0)
      fd.append('is_active', blockForm.is_active ? 'true' : 'false')
      if (blockForm.image) {
        fd.append('image', blockForm.image)
      } else if (editingBlockId && blockForm.clear_image) {
        fd.append('clear_image', 'true')
      }

      if (editingBlockId) {
        await adminUpdateStartCourseContent(editingBlockId, fd)
        flashSuccess('Content block updated.')
      } else {
        await adminCreateStartCourseContent(fd)
        flashSuccess('Content block added.')
      }

      await loadTopicItems(selectedTopic.type, selectedTopic.id)
      await loadTree(selectedCourseId, true)
      setEditingBlockId(null)
      setBlockForm({ ...emptyBlockForm, ordering: blocks.length + (editingBlockId ? 1 : 2) })
      if (blockImageRef.current) blockImageRef.current.value = ''
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setSavingBlock(false)
    }
  }

  async function handleDeleteBlock(id) {
    if (!confirm('Delete this content block?')) return
    try {
      await adminDeleteStartCourseContent(id)
      if (editingBlockId === id) resetBlockForm()
      await loadTopicItems(selectedTopic.type, selectedTopic.id)
      await loadTree(selectedCourseId, true)
      flashSuccess('Content block deleted.')
    } catch (err) {
      setError(formatApiError(err))
    }
  }

  // ── Question handlers ──
  function resetQForm() {
    setEditingQId(null)
    setQForm({ ...emptyQuestionForm, ordering: questions.length + 1 })
    setShowQPreview(false)
  }

  function startEditQuestion(q) {
    setEditingQId(q.id)
    setQForm({
      question_text: q.question_text || '',
      question_image: null,
      question_image_preview: q.question_image_url || null,
      clear_question_image: false,

      option_a: q.option_a || '',
      option_a_image: null,
      option_a_image_preview: q.option_a_image_url || null,
      clear_option_a_image: false,

      option_b: q.option_b || '',
      option_b_image: null,
      option_b_image_preview: q.option_b_image_url || null,
      clear_option_b_image: false,

      option_c: q.option_c || '',
      option_c_image: null,
      option_c_image_preview: q.option_c_image_url || null,
      clear_option_c_image: false,

      option_d: q.option_d || '',
      option_d_image: null,
      option_d_image_preview: q.option_d_image_url || null,
      clear_option_d_image: false,

      option_e: q.option_e || '',
      option_e_image: null,
      option_e_image_preview: q.option_e_image_url || null,
      clear_option_e_image: false,

      correct_answer: q.correct_answer || 'A',
      explanation: q.explanation || '',
      explanation_image: null,
      explanation_image_preview: q.explanation_image_url || null,
      clear_explanation_image: false,

      ordering: q.ordering ?? 0,
      is_active: q.is_active ?? true,
    })
    setEditorTab('questions')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleQImageChange(field, file) {
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be 10 MB or smaller.')
      return
    }
    setQForm(prev => ({
      ...prev,
      [field]: file,
      [`${field}_preview`]: URL.createObjectURL(file),
      [`clear_${field}`]: false,
    }))
  }

  function handleQImageClear(field) {
    setQForm(prev => ({
      ...prev,
      [field]: null,
      [`${field}_preview`]: null,
      [`clear_${field}`]: true,
    }))
  }

  async function handleSaveQuestion(e) {
    e.preventDefault()
    if (!selectedTopic) return

    if (!qForm.question_text.trim() && !qForm.question_image && !qForm.question_image_preview) {
      setError('Question must have either text or a photo.')
      return
    }

    const correctKey = `option_${qForm.correct_answer.toLowerCase()}`
    if (!qForm[correctKey].trim() && !qForm[`${correctKey}_image`] && !qForm[`${correctKey}_image_preview`]) {
      setError(`Option ${qForm.correct_answer} is empty, so it cannot be the correct answer.`)
      return
    }

    setSavingQ(true)
    setError('')
    try {
      const fd = new FormData()
      if (!editingQId) {
        if (selectedTopic.type === 'main') fd.append('main_topic', selectedTopic.id)
        else fd.append('sub_topic', selectedTopic.id)
      }

      fd.append('question_text', qForm.question_text || '')
      fd.append('correct_answer', qForm.correct_answer)
      fd.append('explanation', qForm.explanation || '')
      fd.append('ordering', Number(qForm.ordering) || 0)
      fd.append('is_active', qForm.is_active ? 'true' : 'false')

      for (const letter of ['a', 'b', 'c', 'd', 'e']) {
        fd.append(`option_${letter}`, qForm[`option_${letter}`] || '')
      }

      const imageFields = [
        'question_image',
        'option_a_image',
        'option_b_image',
        'option_c_image',
        'option_d_image',
        'option_e_image',
        'explanation_image',
      ]
      for (const f of imageFields) {
        if (qForm[f]) {
          fd.append(f, qForm[f])
        } else if (editingQId && qForm[`clear_${f}`]) {
          fd.append(`clear_${f}`, 'true')
        }
      }

      if (editingQId) {
        await adminUpdateStartCourseQuestion(editingQId, fd)
        flashSuccess('Question updated.')
      } else {
        await adminCreateStartCourseQuestion(fd)
        flashSuccess('Question added.')
      }

      await loadTopicItems(selectedTopic.type, selectedTopic.id)
      await loadTree(selectedCourseId, true)
      setEditingQId(null)
      setQForm({ ...emptyQuestionForm, ordering: questions.length + (editingQId ? 1 : 2) })
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setSavingQ(false)
    }
  }

  async function handleDeleteQuestion(id) {
    if (!confirm('Delete this question?')) return
    try {
      await adminDeleteStartCourseQuestion(id)
      if (editingQId === id) resetQForm()
      await loadTopicItems(selectedTopic.type, selectedTopic.id)
      await loadTree(selectedCourseId, true)
      flashSuccess('Question deleted.')
    } catch (err) {
      setError(formatApiError(err))
    }
  }

  const pageContent = (
    <>
      <Styles />
      <main className={`asc-page ${isTutor ? '' : 'in-admin-layout'}`}>
        {/* Top bar */}
        <header className="asc-header">
          <div className="asc-header-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              {isTutor && (
                <button
                  className="asc-back-btn"
                  onClick={() => navigate(`/tutor/courses/${routeCourseId}`)}
                >
                  ← Course Studio
                </button>
              )}
              <div>
                <div className="asc-eyebrow">{isTutor ? 'Tutor' : 'Admin'} · Start Course Builder</div>
                <h1 className="asc-title">Course Topics, Content & Questions</h1>
              </div>
            </div>

            {!isTutor && (
              <div className="asc-course-picker">
                <label htmlFor="asc-course-select">Course:</label>
                <select
                  id="asc-course-select"
                  value={selectedCourseId}
                  onChange={e => {
                    const val = e.target.value
                    setSelectedCourseId(val)
                    if (!val) {
                      setMainTopics([])
                      handleSelectTopic(null)
                    }
                  }}
                  disabled={loadingCourses}
                >
                  {courses.length === 0 && <option value="">No courses found</option>}
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </header>

        <div className="asc-body">
          {error && (
            <div className="asc-alert error">
              <span>⚠️ {error}</span>
              <button onClick={() => setError('')}>✕</button>
            </div>
          )}
          {success && (
            <div className="asc-alert success">
              <span>✅ {success}</span>
              <button onClick={() => setSuccess('')}>✕</button>
            </div>
          )}

          {!selectedCourseId ? (
            <div className="asc-empty-card">
              <p>Select or create a course first to build its Start Course syllabus.</p>
            </div>
          ) : (
            <>
              {/* ── STEP 1: SUBJECT TOPICS BAR (Topics page cards) ── */}
              <section className="asc-stbar">
                <div className="asc-stbar-head">
                  <div>
                    <div className="asc-stbar-eyebrow">Step 1 · Shown on the &ldquo;Topics&rdquo; Page</div>
                    <h3>Subject Topics ({subjectTopics.length})</h3>
                  </div>
                  <button className="asc-add-main-btn" onClick={openCreateSubjectTopic}>
                    + Add Subject Topic
                  </button>
                </div>

                {subjectTopics.length === 0 ? (
                  <p className="asc-muted-p">
                    No Subject Topics yet. Click <strong>+ Add Subject Topic</strong> to create the main chapter cards students see after clicking Start Course.
                  </p>
                ) : (
                  <div className="asc-stbar-list">
                    {subjectTopics.map((st, idx) => {
                      const active = activeSubjectTopicId === st.id
                      return (
                        <div
                          key={st.id}
                          className={`asc-stcard ${active ? 'active' : ''}`}
                          onClick={() => handleSelectSubjectTopic(st.id)}
                        >
                          <div className="asc-stcard-top">
                            <span className="asc-stcard-icon">{st.icon || '📘'}</span>
                            <div className="asc-row-actions" onClick={e => e.stopPropagation()}>
                              <button
                                type="button"
                                title="Edit subject topic"
                                onClick={() => openEditSubjectTopic(st)}
                              >
                                ✎
                              </button>
                              <button
                                type="button"
                                title="Delete subject topic"
                                className="danger"
                                onClick={() => handleDeleteSubjectTopic(st)}
                              >
                                🗑
                              </button>
                            </div>
                          </div>
                          <div className="asc-stcard-title">
                            {idx + 1}. {st.title}
                            {!st.is_active && <em className="asc-hidden-tag">Hidden</em>}
                          </div>
                          <div className="asc-stcard-meta">
                            <span>{st.main_topic_count || 0} main</span>
                            <span>·</span>
                            <span>{st.sub_topic_count || 0} sub</span>
                            <span>·</span>
                            <span>{st.question_count || 0} Qs</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              <div className="asc-layout">
              {/* ── LEFT: Two-Level Topic Tree (scoped to active Subject Topic) ── */}
              <aside className="asc-sidebar">
                <div className="asc-sb-head">
                  <div style={{ minWidth: 0 }}>
                    <h3>
                      {subjectTopics.find(s => s.id === activeSubjectTopicId)?.title || 'Main Topics'}
                    </h3>
                    <span>Step 2 · Main &amp; Sub Topics</span>
                  </div>
                  <button className="asc-add-main-btn" onClick={openCreateMainTopic}>
                    + Main Topic
                  </button>
                </div>

                <div className="asc-tree">
                  {loadingTree ? (
                    <div className="asc-sb-loading">Loading topics…</div>
                  ) : (() => {
                    const visibleMains = activeSubjectTopicId
                      ? mainTopics.filter(mt => mt.subject_topic === activeSubjectTopicId)
                      : mainTopics
                    if (visibleMains.length === 0) {
                      return (
                        <div className="asc-sb-empty">
                          <p>
                            {subjectTopics.length === 0
                              ? 'Add a Subject Topic above first.'
                              : 'No main topics in this Subject Topic yet.'}
                          </p>
                          <button className="asc-add-main-btn" onClick={openCreateMainTopic}>
                            {subjectTopics.length === 0 ? '+ Add Subject Topic' : '+ Add First Main Topic'}
                          </button>
                        </div>
                      )
                    }
                    return visibleMains.map((mt, idx) => {
                      const subs = mt.sub_topics || []
                      const isExpanded = !!expandedMains[mt.id]
                      const isSelected = selectedTopic?.type === 'main' && selectedTopic.id === mt.id

                      return (
                        <div key={mt.id} className="asc-mt-box">
                          <div className={`asc-mt-row ${isSelected ? 'selected' : ''}`}>
                            <button
                              className="asc-mt-chevron"
                              onClick={() => setExpandedMains(prev => ({ ...prev, [mt.id]: !prev[mt.id] }))}
                              title={isExpanded ? 'Collapse' : 'Expand'}
                            >
                              {isExpanded ? '▾' : '▸'}
                            </button>
                            <button
                              className="asc-mt-select"
                              onClick={() =>
                                handleSelectTopic({ type: 'main', id: mt.id, title: mt.title, mainTopicId: mt.id })
                              }
                            >
                              <span className="asc-mt-num">{idx + 1}</span>
                              <span className="asc-mt-label">
                                {mt.title}
                                {!mt.is_active && <em className="asc-hidden-tag">Hidden</em>}
                              </span>
                            </button>
                            <div className="asc-row-actions">
                              <button
                                title="Edit main topic"
                                onClick={() => openEditMainTopic(mt)}
                              >
                                ✎
                              </button>
                              <button
                                title="Delete main topic"
                                className="danger"
                                onClick={() => handleDeleteMainTopic(mt)}
                              >
                                🗑
                              </button>
                            </div>
                          </div>

                          <div className="asc-mt-counts">
                            <span>{mt.content_count || 0} blocks</span>
                            <span>·</span>
                            <span>{mt.question_count || 0} Qs</span>
                            <span>·</span>
                            <span>{subs.length} sub</span>
                          </div>

                          {isExpanded && (
                            <div className="asc-sub-list">
                              {subs.map(st => {
                                const isSubSel = selectedTopic?.type === 'sub' && selectedTopic.id === st.id
                                return (
                                  <div key={st.id} className={`asc-st-row ${isSubSel ? 'selected' : ''}`}>
                                    <button
                                      className="asc-st-select"
                                      onClick={() =>
                                        handleSelectTopic({
                                          type: 'sub',
                                          id: st.id,
                                          title: st.title,
                                          mainTopicId: mt.id,
                                        })
                                      }
                                    >
                                      <span className="asc-st-bullet" />
                                      <span className="asc-st-label">
                                        {st.title}
                                        {!st.is_active && <em className="asc-hidden-tag">Hidden</em>}
                                      </span>
                                      <span className="asc-st-mini">
                                        {st.content_count || 0}/{st.question_count || 0}Q
                                      </span>
                                    </button>
                                    <div className="asc-row-actions">
                                      <button
                                        title="Edit sub topic"
                                        onClick={() => openEditSubTopic(st, mt.id)}
                                      >
                                        ✎
                                      </button>
                                      <button
                                        title="Delete sub topic"
                                        className="danger"
                                        onClick={() => handleDeleteSubTopic(st)}
                                      >
                                        🗑
                                      </button>
                                    </div>
                                  </div>
                                )
                              })}

                              <button
                                className="asc-add-sub-btn"
                                onClick={() => openCreateSubTopic(mt)}
                              >
                                + Add Sub Topic
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })
                  })()}
                </div>
              </aside>

              {/* ── RIGHT: Content & Questions Editor ── */}
              <section className="asc-editor">
                {!selectedTopic ? (
                  <div className="asc-empty-card">
                    <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>👈</div>
                    <h3>Select a Main Topic or Sub Topic</h3>
                    <p>Click any topic on the left panel to add Sinhala / English / arithmetic text, photos, and MCQ questions.</p>
                  </div>
                ) : (
                  <>
                    <div className="asc-editor-head">
                      <div>
                        <span className="asc-topic-pill">
                          {selectedTopic.type === 'main' ? '📘 Main Topic' : '📄 Sub Topic'}
                        </span>
                        <h2 className="asc-editor-title">{selectedTopic.title}</h2>
                      </div>

                      <div className="asc-tab-switch">
                        <button
                          className={editorTab === 'content' ? 'active' : ''}
                          onClick={() => setEditorTab('content')}
                        >
                          📖 Content ({blocks.length})
                        </button>
                        <button
                          className={editorTab === 'questions' ? 'active' : ''}
                          onClick={() => setEditorTab('questions')}
                        >
                          ✅ Questions ({questions.length})
                        </button>
                      </div>
                    </div>

                    {loadingItems ? (
                      <div className="asc-empty-card">Loading…</div>
                    ) : editorTab === 'content' ? (
                      /* ── CONTENT BLOCKS TAB ── */
                      <div className="asc-tab-body">
                        <form onSubmit={handleSaveBlock} className="asc-form-card">
                          <div className="asc-form-head">
                            <h3>{editingBlockId ? 'Edit Content Block' : 'Add Content Block (Text / Sinhala / Math / Photo)'}</h3>
                            <button
                              type="button"
                              className={`asc-preview-toggle ${showBlockPreview ? 'on' : ''}`}
                              onClick={() => setShowBlockPreview(p => !p)}
                            >
                              {showBlockPreview ? 'Hide Preview' : '👁 Live Preview'}
                            </button>
                          </div>

                          {/* Content Type Selector */}
                          <div className="asc-field">
                            <label>Block Type</label>
                            <div className="asc-type-grid">
                              {CONTENT_TYPES.map(t => {
                                const active = blockForm.content_type === t.value
                                return (
                                  <button
                                    key={t.value}
                                    type="button"
                                    className={`asc-type-chip ${active ? 'active' : ''}`}
                                    style={active ? { background: t.bg, borderColor: t.color, color: t.color } : {}}
                                    onClick={() => setBlockForm(prev => ({ ...prev, content_type: t.value }))}
                                  >
                                    <span>{t.icon}</span> {t.label}
                                  </button>
                                )
                              })}
                            </div>
                          </div>

                          <div className="asc-row-2">
                            <div className="asc-field">
                              <label>Heading / Title (optional — Sinhala or English)</label>
                              <input
                                type="text"
                                className="asc-input"
                                value={blockForm.title}
                                onChange={e => setBlockForm(prev => ({ ...prev, title: e.target.value }))}
                                placeholder="e.g. සරල සමීකරණ / Introduction"
                              />
                            </div>
                            <div className="asc-field" style={{ maxWidth: 130 }}>
                              <label>Order</label>
                              <input
                                type="number"
                                className="asc-input"
                                min={0}
                                value={blockForm.ordering}
                                onChange={e => setBlockForm(prev => ({ ...prev, ordering: e.target.value }))}
                              />
                            </div>
                          </div>

                          {/* Text Content with Math Toolbar */}
                          <div className="asc-field">
                            <label>
                              Text Content (Sinhala, English & arithmetic — use <code>$…$</code> for inline math or <code>$$…$$</code> for equation block)
                            </label>
                            <MathToolbar
                              value={blockForm.content}
                              onChange={val => setBlockForm(prev => ({ ...prev, content: val }))}
                              inputRef={blockContentRef}
                            />
                            <textarea
                              ref={blockContentRef}
                              className="asc-textarea with-toolbar"
                              rows={5}
                              value={blockForm.content}
                              onChange={e => setBlockForm(prev => ({ ...prev, content: e.target.value }))}
                              placeholder={'උදා: $2x + 5 = 11$ විසඳන්න.\n$$x = \\frac{11 - 5}{2} = 3$$'}
                            />
                          </div>

                          {/* Photo upload */}
                          <div className="asc-row-2">
                            <div className="asc-field">
                              <label>Photo / Diagram (optional, PNG/JPG/WebP/SVG, max 10 MB)</label>
                              <input
                                ref={blockImageRef}
                                type="file"
                                accept="image/*"
                                className="asc-file-input"
                                onChange={e => handleBlockFileChange(e.target.files?.[0])}
                              />
                              {blockForm.image_preview && (
                                <div className="asc-img-preview-box">
                                  <img src={blockForm.image_preview} alt="Preview" />
                                  <button
                                    type="button"
                                    className="asc-img-remove"
                                    onClick={() => {
                                      setBlockForm(prev => ({
                                        ...prev,
                                        image: null,
                                        image_preview: null,
                                        clear_image: true,
                                      }))
                                      if (blockImageRef.current) blockImageRef.current.value = ''
                                    }}
                                  >
                                    Remove photo
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="asc-field">
                              <label>Photo Caption (optional)</label>
                              <input
                                type="text"
                                className="asc-input"
                                value={blockForm.image_caption}
                                onChange={e => setBlockForm(prev => ({ ...prev, image_caption: e.target.value }))}
                                placeholder="e.g. රූපය 1.1: ත්‍රිකෝණයේ කෝණ"
                              />
                              <label className="asc-checkbox-row">
                                <input
                                  type="checkbox"
                                  checked={blockForm.is_active}
                                  onChange={e => setBlockForm(prev => ({ ...prev, is_active: e.target.checked }))}
                                />
                                <span>Active (visible to students)</span>
                              </label>
                            </div>
                          </div>

                          {/* Live Preview */}
                          {showBlockPreview && (
                            <div className="asc-preview-box">
                              <div className="asc-preview-lbl">Student View Preview</div>
                              {blockForm.title && <h4 style={{ marginBottom: 6, fontWeight: 800 }}>{blockForm.title}</h4>}
                              {blockForm.content && (
                                <div style={{ lineHeight: 1.9, fontSize: '0.98rem' }}>
                                  <MathText text={blockForm.content} />
                                </div>
                              )}
                              {blockForm.image_preview && (
                                <figure style={{ marginTop: 10 }}>
                                  <img
                                    src={blockForm.image_preview}
                                    alt="Preview"
                                    style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 8 }}
                                  />
                                  {blockForm.image_caption && (
                                    <figcaption style={{ fontSize: '0.82rem', color: '#475569', marginTop: 4 }}>
                                      <MathText text={blockForm.image_caption} />
                                    </figcaption>
                                  )}
                                </figure>
                              )}
                            </div>
                          )}

                          <div className="asc-form-actions">
                            <button type="submit" className="asc-btn-primary" disabled={savingBlock}>
                              {savingBlock ? 'Saving…' : editingBlockId ? '✓ Update Block' : '+ Add Content Block'}
                            </button>
                            {editingBlockId && (
                              <button type="button" className="asc-btn-secondary" onClick={resetBlockForm}>
                                Cancel
                              </button>
                            )}
                          </div>
                        </form>

                        {/* Existing blocks list */}
                        <div className="asc-list-card">
                          <h3>Saved Content Blocks ({blocks.length})</h3>
                          {blocks.length === 0 ? (
                            <p className="asc-muted-p">No content blocks yet. Use the form above to add text or photos.</p>
                          ) : (
                            <div className="asc-items-stack">
                              {blocks.map((b, i) => {
                                const info = TYPE_MAP[b.content_type] || TYPE_MAP.text
                                return (
                                  <div key={b.id} className="asc-block-item">
                                    <div className="asc-block-item-top">
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                        <span className="asc-order-badge">#{b.ordering || i + 1}</span>
                                        <span
                                          className="asc-type-pill"
                                          style={{ background: info.bg, borderColor: info.border, color: info.color }}
                                        >
                                          {info.icon} {info.label}
                                        </span>
                                        {b.title && <strong>{b.title}</strong>}
                                        {!b.is_active && <span className="asc-hidden-pill">Hidden</span>}
                                      </div>
                                      <div style={{ display: 'flex', gap: 6 }}>
                                        <button className="asc-mini-btn edit" onClick={() => startEditBlock(b)}>
                                          Edit
                                        </button>
                                        <button className="asc-mini-btn del" onClick={() => handleDeleteBlock(b.id)}>
                                          Delete
                                        </button>
                                      </div>
                                    </div>
                                    {b.content && (
                                      <div className="asc-block-item-text">
                                        <MathText text={b.content} />
                                      </div>
                                    )}
                                    {b.image_url && (
                                      <div className="asc-block-item-img">
                                        <img src={b.image_url} alt={b.image_caption || 'Content'} />
                                        {b.image_caption && <span>{b.image_caption}</span>}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* ── QUESTIONS TAB ── */
                      <div className="asc-tab-body">
                        <form onSubmit={handleSaveQuestion} className="asc-form-card">
                          <div className="asc-form-head">
                            <h3>{editingQId ? 'Edit Question' : 'Add Practice Question (MCQ)'}</h3>
                            <button
                              type="button"
                              className={`asc-preview-toggle ${showQPreview ? 'on' : ''}`}
                              onClick={() => setShowQPreview(p => !p)}
                            >
                              {showQPreview ? 'Hide Preview' : '👁 Live Preview'}
                            </button>
                          </div>

                          <div className="asc-field">
                            <label>Question Text (Sinhala, English & arithmetic / LaTeX)</label>
                            <MathToolbar
                              value={qForm.question_text}
                              onChange={val => setQForm(prev => ({ ...prev, question_text: val }))}
                              inputRef={qTextRef}
                            />
                            <textarea
                              ref={qTextRef}
                              className="asc-textarea with-toolbar"
                              rows={3}
                              value={qForm.question_text}
                              onChange={e => setQForm(prev => ({ ...prev, question_text: e.target.value }))}
                              placeholder="උදා: $3x - 6 = 9$ නම් $x$ හි අගය කුමක්ද?"
                            />
                          </div>

                          <div className="asc-field">
                            <label>Question Photo (optional)</label>
                            <input
                              type="file"
                              accept="image/*"
                              className="asc-file-input"
                              onChange={e => handleQImageChange('question_image', e.target.files?.[0])}
                            />
                            {qForm.question_image_preview && (
                              <div className="asc-img-preview-box">
                                <img src={qForm.question_image_preview} alt="Question preview" />
                                <button
                                  type="button"
                                  className="asc-img-remove"
                                  onClick={() => handleQImageClear('question_image')}
                                >
                                  Remove photo
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Options A - E */}
                          <div className="asc-options-editor">
                            {OPTION_LETTERS.map(letter => {
                              const key = `option_${letter.toLowerCase()}`
                              const imgField = `${key}_image`
                              const isCorrect = qForm.correct_answer === letter
                              return (
                                <div key={letter} className={`asc-opt-editor-card ${isCorrect ? 'is-correct' : ''}`}>
                                  <div className="asc-opt-editor-top">
                                    <label className="asc-correct-radio">
                                      <input
                                        type="radio"
                                        name="correct_answer"
                                        checked={isCorrect}
                                        onChange={() => setQForm(prev => ({ ...prev, correct_answer: letter }))}
                                      />
                                      <span>
                                        Option {letter} {letter === 'E' ? '(optional)' : ''}{' '}
                                        {isCorrect && <strong>✓ Correct</strong>}
                                      </span>
                                    </label>
                                  </div>
                                  <input
                                    type="text"
                                    className="asc-input"
                                    value={qForm[key]}
                                    onChange={e => setQForm(prev => ({ ...prev, [key]: e.target.value }))}
                                    placeholder={`Option ${letter} text (supports Sinhala & $math$)`}
                                  />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="asc-file-input sm"
                                    onChange={e => handleQImageChange(imgField, e.target.files?.[0])}
                                  />
                                  {qForm[`${imgField}_preview`] && (
                                    <div className="asc-img-preview-box sm">
                                      <img src={qForm[`${imgField}_preview`]} alt={`Option ${letter}`} />
                                      <button
                                        type="button"
                                        className="asc-img-remove"
                                        onClick={() => handleQImageClear(imgField)}
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>

                          {/* Explanation */}
                          <div className="asc-field" style={{ marginTop: 14 }}>
                            <label>Explanation / Answer Solution (optional — Sinhala & math supported)</label>
                            <MathToolbar
                              value={qForm.explanation}
                              onChange={val => setQForm(prev => ({ ...prev, explanation: val }))}
                              inputRef={qExpRef}
                            />
                            <textarea
                              ref={qExpRef}
                              className="asc-textarea with-toolbar"
                              rows={3}
                              value={qForm.explanation}
                              onChange={e => setQForm(prev => ({ ...prev, explanation: e.target.value }))}
                              placeholder="පිළිතුර ලැබෙන ආකාරය පැහැදිලි කරන්න…"
                            />
                          </div>

                          <div className="asc-row-2">
                            <div className="asc-field">
                              <label>Explanation Photo (optional)</label>
                              <input
                                type="file"
                                accept="image/*"
                                className="asc-file-input"
                                onChange={e => handleQImageChange('explanation_image', e.target.files?.[0])}
                              />
                              {qForm.explanation_image_preview && (
                                <div className="asc-img-preview-box">
                                  <img src={qForm.explanation_image_preview} alt="Explanation preview" />
                                  <button
                                    type="button"
                                    className="asc-img-remove"
                                    onClick={() => handleQImageClear('explanation_image')}
                                  >
                                    Remove photo
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="asc-field">
                              <label>Order</label>
                              <input
                                type="number"
                                className="asc-input"
                                min={0}
                                value={qForm.ordering}
                                onChange={e => setQForm(prev => ({ ...prev, ordering: e.target.value }))}
                                style={{ maxWidth: 120 }}
                              />
                              <label className="asc-checkbox-row">
                                <input
                                  type="checkbox"
                                  checked={qForm.is_active}
                                  onChange={e => setQForm(prev => ({ ...prev, is_active: e.target.checked }))}
                                />
                                <span>Active (visible to students)</span>
                              </label>
                            </div>
                          </div>

                          {showQPreview && (
                            <div className="asc-preview-box">
                              <div className="asc-preview-lbl">Student Question Preview</div>
                              {qForm.question_text && (
                                <div style={{ fontWeight: 700, marginBottom: 8 }}>
                                  <MathText text={qForm.question_text} />
                                </div>
                              )}
                              {qForm.question_image_preview && (
                                <img
                                  src={qForm.question_image_preview}
                                  alt="Q"
                                  style={{ maxHeight: 200, borderRadius: 8, marginBottom: 8 }}
                                />
                              )}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                {OPTION_LETTERS.map(l => {
                                  const txt = qForm[`option_${l.toLowerCase()}`]
                                  const img = qForm[`option_${l.toLowerCase()}_image_preview`]
                                  if (!txt && !img) return null
                                  return (
                                    <div
                                      key={l}
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: 6,
                                        border: `1.5px solid ${qForm.correct_answer === l ? '#16A34A' : '#CBD5E1'}`,
                                        background: qForm.correct_answer === l ? '#DCFCE7' : '#FFFFFF',
                                      }}
                                    >
                                      <strong>{l}.</strong> <MathText text={txt} />
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )}

                          <div className="asc-form-actions">
                            <button type="submit" className="asc-btn-primary" disabled={savingQ}>
                              {savingQ ? 'Saving…' : editingQId ? '✓ Update Question' : '+ Add Question'}
                            </button>
                            {editingQId && (
                              <button type="button" className="asc-btn-secondary" onClick={resetQForm}>
                                Cancel
                              </button>
                            )}
                          </div>
                        </form>

                        {/* Existing questions list */}
                        <div className="asc-list-card">
                          <h3>Saved Questions ({questions.length})</h3>
                          {questions.length === 0 ? (
                            <p className="asc-muted-p">No questions added yet for this topic.</p>
                          ) : (
                            <div className="asc-items-stack">
                              {questions.map((q, i) => (
                                <div key={q.id} className="asc-block-item">
                                  <div className="asc-block-item-top">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                      <span className="asc-order-badge">Q{q.ordering || i + 1}</span>
                                      <span className="asc-correct-pill">Answer: {q.correct_answer}</span>
                                      {!q.is_active && <span className="asc-hidden-pill">Hidden</span>}
                                    </div>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                      <button className="asc-mini-btn edit" onClick={() => startEditQuestion(q)}>
                                        Edit
                                      </button>
                                      <button className="asc-mini-btn del" onClick={() => handleDeleteQuestion(q.id)}>
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                  {q.question_text && (
                                    <div className="asc-block-item-text" style={{ fontWeight: 600 }}>
                                      <MathText text={q.question_text} />
                                    </div>
                                  )}
                                  {q.question_image_url && (
                                    <div className="asc-block-item-img">
                                      <img src={q.question_image_url} alt="Question" />
                                    </div>
                                  )}
                                  <div className="asc-q-opts-preview">
                                    {OPTION_LETTERS.map(l => {
                                      const txt = q[`option_${l.toLowerCase()}`]
                                      const img = q[`option_${l.toLowerCase()}_image_url`]
                                      if (!txt && !img) return null
                                      return (
                                        <div
                                          key={l}
                                          className={`asc-q-opt-line ${q.correct_answer === l ? 'ok' : ''}`}
                                        >
                                          <strong>{l})</strong> <MathText text={txt || '(image)'} />
                                        </div>
                                      )
                                    })}
                                  </div>
                                  {q.explanation && (
                                    <div className="asc-q-exp-line">
                                      💡 <MathText text={q.explanation} />
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
            </>
          )}
        </div>
      </main>

      {/* Subject / Main / Sub Topic Modal */}
      {topicModal && (
        <div className="asc-modal-overlay" onClick={() => !savingTopic && setTopicModal(null)}>
          <div className="asc-modal" onClick={e => e.stopPropagation()}>
            <h3>
              {topicModal.mode === 'create' ? 'Add' : 'Edit'}{' '}
              {topicModal.type === 'subject'
                ? 'Subject Topic'
                : topicModal.type === 'main'
                  ? 'Main Topic'
                  : 'Sub Topic'}
            </h3>
            {topicModal.type === 'subject' && (
              <p className="asc-modal-sub">
                Shown as a card on the student <strong>Topics</strong> page after clicking <strong>Start Course</strong>.
              </p>
            )}
            {topicModal.parentTitle && (
              <p className="asc-modal-sub">Under Main Topic: <strong>{topicModal.parentTitle}</strong></p>
            )}
            <form onSubmit={handleSaveTopic}>
              {topicModal.type === 'subject' && (
                <div className="asc-field" style={{ maxWidth: 120 }}>
                  <label>Icon (Emoji)</label>
                  <input
                    type="text"
                    className="asc-input"
                    value={topicForm.icon}
                    onChange={e => setTopicForm(prev => ({ ...prev, icon: e.target.value }))}
                    placeholder="📘"
                  />
                </div>
              )}
              {topicModal.type === 'main' && subjectTopics.length > 0 && (
                <div className="asc-field">
                  <label>Subject Topic</label>
                  <select
                    className="asc-input"
                    value={topicForm.subject_topic}
                    onChange={e => setTopicForm(prev => ({ ...prev, subject_topic: e.target.value }))}
                    required
                  >
                    {subjectTopics.map(st => (
                      <option key={st.id} value={st.id}>
                        {st.icon || '📘'} {st.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="asc-field">
                <label>Title (Sinhala or English)</label>
                <input
                  type="text"
                  className="asc-input"
                  value={topicForm.title}
                  onChange={e => setTopicForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder={
                    topicModal.type === 'subject'
                      ? 'e.g. වීජ ගණිතය / Algebra'
                      : topicModal.type === 'main'
                        ? 'e.g. 1. සරල සමීකරණ'
                        : 'e.g. 1.1 උදාහරණ සහ ගැටලු'
                  }
                  required
                  autoFocus
                />
              </div>
              <div className="asc-field">
                <label>Short Description (optional)</label>
                <textarea
                  className="asc-textarea"
                  rows={2}
                  value={topicForm.description}
                  onChange={e => setTopicForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional intro shown at the top of the topic…"
                />
              </div>
              <div className="asc-row-2">
                <div className="asc-field" style={{ maxWidth: 140 }}>
                  <label>Order</label>
                  <input
                    type="number"
                    className="asc-input"
                    min={0}
                    value={topicForm.ordering}
                    onChange={e => setTopicForm(prev => ({ ...prev, ordering: e.target.value }))}
                  />
                </div>
                <label className="asc-checkbox-row" style={{ alignSelf: 'center', marginTop: 12 }}>
                  <input
                    type="checkbox"
                    checked={topicForm.is_active}
                    onChange={e => setTopicForm(prev => ({ ...prev, is_active: e.target.checked }))}
                  />
                  <span>Active (visible to students)</span>
                </label>
              </div>

              <div className="asc-form-actions" style={{ marginTop: 18 }}>
                <button type="submit" className="asc-btn-primary" disabled={savingTopic}>
                  {savingTopic ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  className="asc-btn-secondary"
                  onClick={() => setTopicModal(null)}
                  disabled={savingTopic}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )

  return isTutor ? pageContent : <AdminLayout maxWidth={1440}>{pageContent}</AdminLayout>
}

function Styles() {
  return (
    <style>{`
      .asc-page {
        min-height: 100vh;
        background: #F4F8F4;
        color: #1E293B;
        padding-top: 68px;
        font-family: ${FONT_STACK};
      }
      .asc-page.in-admin-layout {
        min-height: auto;
        padding-top: 0;
        background: transparent;
      }
      .asc-page.in-admin-layout .asc-header {
        border: 1.5px solid #D5E3D8;
        border-radius: 16px;
        margin-bottom: 18px;
      }
      .asc-page.in-admin-layout .asc-body {
        padding: 0 0 40px;
      }
      .asc-header {
        background: #FFFFFF;
        border-bottom: 1.5px solid #D5E3D8;
        padding: 16px 24px;
      }
      .asc-header-inner {
        max-width: 1440px;
        margin: 0 auto;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
      }
      .asc-back-btn {
        background: #FFFFFF;
        border: 1.5px solid #CBDCD0;
        color: #2E7D32;
        border-radius: 99px;
        padding: 7px 14px;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .asc-back-btn:hover { background: #ECFDF5; }
      .asc-eyebrow {
        font-size: 0.68rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #04AA6D;
      }
      .asc-title { font-size: 1.35rem; font-weight: 900; color: #0F2E14; line-height: 1.2; }
      .asc-course-picker {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.84rem;
        font-weight: 700;
        color: #334155;
      }
      .asc-course-picker select {
        padding: 8px 12px;
        border-radius: 10px;
        border: 1.5px solid #CBDCD0;
        background: #F8FBF8;
        color: #0F172A;
        font-family: inherit;
        font-size: 0.88rem;
        font-weight: 600;
        min-width: 240px;
        max-width: 360px;
      }

      .asc-body { max-width: 1440px; margin: 0 auto; padding: 20px 24px 64px; }
      .asc-alert {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 11px 16px;
        border-radius: 12px;
        font-size: 0.86rem;
        font-weight: 600;
        margin-bottom: 16px;
      }
      .asc-alert button { border: none; background: none; cursor: pointer; font-weight: 900; font-size: 1rem; color: inherit; }
      .asc-alert.error { background: #FEE2E2; border: 1.5px solid #FCA5A5; color: #991B1B; }
      .asc-alert.success { background: #DCFCE7; border: 1.5px solid #86EFAC; color: #166534; }

      /* Subject Topics Bar */
      .asc-stbar {
        background: #FFFFFF;
        border: 1.5px solid #D5E3D8;
        border-radius: 16px;
        padding: 16px 20px;
        margin-bottom: 18px;
      }
      .asc-stbar-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .asc-stbar-eyebrow {
        font-size: 0.66rem;
        font-weight: 800;
        color: #04AA6D;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .asc-stbar-head h3 { font-size: 1rem; font-weight: 800; color: #0F2E14; }
      .asc-stbar-list {
        display: flex;
        gap: 10px;
        overflow-x: auto;
        padding-bottom: 4px;
      }
      .asc-stcard {
        min-width: 195px;
        max-width: 240px;
        flex-shrink: 0;
        border: 1.5px solid #DCE8DE;
        border-radius: 12px;
        padding: 10px 12px;
        background: #FAFCFA;
        cursor: pointer;
        transition: all 0.15s;
      }
      .asc-stcard:hover { border-color: #04AA6D; background: #F0FDF4; }
      .asc-stcard.active {
        border-color: #04AA6D;
        background: #ECFDF5;
        box-shadow: 0 0 0 2px rgba(4,170,109,0.18);
      }
      .asc-stcard-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
      }
      .asc-stcard-icon { font-size: 1.25rem; line-height: 1; }
      .asc-stcard-title {
        font-size: 0.86rem;
        font-weight: 800;
        color: #0F2E14;
        line-height: 1.3;
        margin-bottom: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .asc-stcard-meta {
        display: flex;
        gap: 5px;
        font-size: 0.69rem;
        color: #64748B;
        font-weight: 600;
      }

      .asc-layout {
        display: grid;
        grid-template-columns: 330px 1fr;
        gap: 20px;
        align-items: start;
      }

      /* Sidebar */
      .asc-sidebar {
        background: #FFFFFF;
        border: 1.5px solid #D5E3D8;
        border-radius: 16px;
        overflow: hidden;
        position: sticky;
        top: 84px;
        max-height: calc(100vh - 104px);
        min-height: 0;
        display: flex;
        flex-direction: column;
      }
      .asc-sb-head {
        flex-shrink: 0;
        padding: 14px 16px;
        border-bottom: 1px solid #E2ECE4;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        background: #F1F5F2;
      }
      .asc-sb-head h3 { font-size: 0.95rem; font-weight: 800; color: #0F2E14; }
      .asc-sb-head span { font-size: 0.72rem; color: #5A705E; }
      .asc-add-main-btn {
        background: #04AA6D;
        color: #FFFFFF;
        border: none;
        border-radius: 8px;
        padding: 6px 11px;
        font-size: 0.76rem;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
      }
      .asc-add-main-btn:hover { background: #059862; }

      .asc-tree {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        padding: 10px 10px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        scrollbar-width: thin;
        scrollbar-color: #B8CEBD transparent;
      }
      .asc-tree::-webkit-scrollbar { width: 7px; }
      .asc-tree::-webkit-scrollbar-track { background: transparent; }
      .asc-tree::-webkit-scrollbar-thumb { background: #B8CEBD; border-radius: 99px; }
      .asc-tree::-webkit-scrollbar-thumb:hover { background: #8FB398; }
      .asc-sb-loading, .asc-sb-empty { padding: 28px 12px; text-align: center; font-size: 0.85rem; color: #64748B; display: flex; flex-direction: column; gap: 10px; align-items: center; }

      .asc-mt-box {
        flex-shrink: 0;
        border: 1px solid #DCE8DE;
        border-radius: 12px;
        background: #FAFCFA;
        overflow: hidden;
      }
      .asc-mt-row {
        display: flex;
        align-items: center;
        gap: 2px;
        padding: 6px 6px;
        background: #FFFFFF;
      }
      .asc-mt-row.selected { background: #DCFCE7; }
      .asc-mt-chevron {
        border: none; background: none; cursor: pointer;
        width: 24px; height: 24px; color: #475569; font-size: 0.85rem;
      }
      .asc-mt-select {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 7px;
        border: none;
        background: transparent;
        text-align: left;
        cursor: pointer;
        font-family: inherit;
        padding: 4px 2px;
        min-width: 0;
      }
      .asc-mt-num {
        width: 20px; height: 20px; border-radius: 5px;
        background: #04AA6D; color: #FFFFFF;
        font-size: 0.68rem; font-weight: 800;
        display: inline-flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .asc-mt-label {
        font-size: 0.86rem; font-weight: 800; color: #0F2E14;
        line-height: 1.3; overflow: hidden; text-overflow: ellipsis;
      }
      .asc-mt-counts {
        display: flex; gap: 5px; padding: 2px 12px 6px 34px;
        font-size: 0.69rem; color: #64748B; background: #FFFFFF;
        border-bottom: 1px solid #EEF4EF;
      }
      .asc-row-actions { display: flex; gap: 2px; flex-shrink: 0; }
      .asc-row-actions button {
        border: none; background: transparent; cursor: pointer;
        padding: 3px 5px; border-radius: 5px; font-size: 0.78rem; color: #475569;
      }
      .asc-row-actions button:hover { background: #E2E8F0; }
      .asc-row-actions button.danger:hover { background: #FEE2E2; color: #DC2626; }

      .asc-sub-list { padding: 6px 8px 8px 20px; display: flex; flex-direction: column; gap: 5px; }
      .asc-st-row {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        gap: 2px;
        border-radius: 8px;
        padding: 5px 4px 5px 6px;
        background: #FFFFFF;
        border: 1px solid #E6EEE7;
      }
      .asc-st-row.selected { background: #DCFCE7; border-color: #04AA6D; }
      .asc-st-select {
        flex: 1; display: flex; align-items: center; gap: 6px;
        border: none; background: transparent; text-align: left;
        cursor: pointer; font-family: inherit; min-width: 0;
      }
      .asc-st-bullet { width: 6px; height: 6px; border-radius: 50%; background: #04AA6D; flex-shrink: 0; }
      .asc-st-label { font-size: 0.82rem; font-weight: 600; color: #1E293B; flex: 1; overflow: hidden; text-overflow: ellipsis; }
      .asc-st-mini { font-size: 0.66rem; color: #64748B; font-weight: 700; flex-shrink: 0; }
      .asc-add-sub-btn {
        flex-shrink: 0;
        margin-top: 3px;
        background: #ECFDF5;
        border: 1px dashed #6EE7B7;
        color: #047857;
        border-radius: 8px;
        padding: 5px 10px;
        font-size: 0.76rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        text-align: left;
      }
      @media (max-width: 980px) {
        .asc-layout { grid-template-columns: 1fr; }
        .asc-sidebar { position: static; max-height: 70vh; }
      }
      .asc-add-sub-btn:hover { background: #D1FAE5; }
      .asc-hidden-tag {
        margin-left: 5px; font-style: normal; font-size: 0.62rem;
        background: #E2E8F0; color: #475569; padding: 1px 5px; border-radius: 4px;
      }

      /* Editor */
      .asc-editor { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      .asc-editor-head {
        background: #FFFFFF;
        border: 1.5px solid #D5E3D8;
        border-radius: 16px;
        padding: 18px 22px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
      }
      .asc-topic-pill {
        display: inline-block;
        background: #ECFDF5; color: #047857;
        border: 1px solid #A7F3D0;
        font-size: 0.7rem; font-weight: 800;
        padding: 2px 9px; border-radius: 99px; margin-bottom: 5px;
      }
      .asc-editor-title { font-size: 1.35rem; font-weight: 800; color: #0F2E14; }
      .asc-tab-switch { display: flex; gap: 8px; }
      .asc-tab-switch button {
        padding: 8px 16px;
        border-radius: 99px;
        border: 1.5px solid #CBDCD0;
        background: #FFFFFF;
        color: #334155;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .asc-tab-switch button.active {
        background: #04AA6D;
        border-color: #04AA6D;
        color: #FFFFFF;
      }

      .asc-tab-body { display: flex; flex-direction: column; gap: 18px; }
      .asc-form-card, .asc-list-card, .asc-empty-card {
        background: #FFFFFF;
        border: 1.5px solid #D5E3D8;
        border-radius: 16px;
        padding: 22px;
      }
      .asc-empty-card { text-align: center; color: #64748B; padding: 48px 24px; }
      .asc-empty-card h3 { color: #0F2E14; margin-bottom: 6px; font-weight: 800; }
      .asc-form-head {
        display: flex; justify-content: space-between; align-items: center;
        gap: 12px; margin-bottom: 16px; flex-wrap: wrap;
      }
      .asc-form-head h3, .asc-list-card h3 { font-size: 1.02rem; font-weight: 800; color: #0F2E14; }
      .asc-list-card h3 { margin-bottom: 14px; }
      .asc-preview-toggle {
        background: #F1F5F2; border: 1.5px solid #C6D8C9; color: #1E3A23;
        border-radius: 8px; padding: 6px 12px; font-size: 0.78rem;
        font-weight: 700; cursor: pointer; font-family: inherit;
      }
      .asc-preview-toggle.on { background: #04AA6D; color: #FFFFFF; border-color: #04AA6D; }

      .asc-field { margin-bottom: 14px; flex: 1; }
      .asc-field > label {
        display: block; font-size: 0.74rem; font-weight: 800;
        color: #475569; text-transform: uppercase; letter-spacing: 0.04em;
        margin-bottom: 6px;
      }
      .asc-field code { background: #E2E8F0; padding: 1px 4px; border-radius: 4px; text-transform: none; }
      .asc-row-2 { display: flex; gap: 14px; flex-wrap: wrap; }
      .asc-input, .asc-textarea {
        width: 100%;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1.5px solid #D5E3D8;
        background: #FAFCFA;
        color: #0F172A;
        font-family: ${FONT_STACK};
        font-size: 0.92rem;
        outline: none;
      }
      .asc-textarea.with-toolbar { border-radius: 0 0 10px 10px; line-height: 1.7; resize: vertical; }
      .asc-input:focus, .asc-textarea:focus { border-color: #04AA6D; background: #FFFFFF; }
      .asc-file-input { font-size: 0.82rem; font-family: inherit; color: #334155; max-width: 100%; }
      .asc-file-input.sm { font-size: 0.75rem; margin-top: 6px; }
      .asc-checkbox-row {
        display: inline-flex; align-items: center; gap: 7px;
        font-size: 0.84rem; font-weight: 600; color: #334155; cursor: pointer;
        margin-top: 8px;
      }

      .asc-type-grid { display: flex; flex-wrap: wrap; gap: 7px; }
      .asc-type-chip {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 6px 11px; border-radius: 8px;
        border: 1.5px solid #DCE8DE; background: #FFFFFF;
        color: #475569; font-size: 0.8rem; font-weight: 700;
        cursor: pointer; font-family: inherit;
      }
      .asc-type-chip.active { box-shadow: 0 1px 6px rgba(0,0,0,0.08); }

      .asc-img-preview-box {
        margin-top: 8px; padding: 8px; border: 1px solid #D5E3D8;
        border-radius: 10px; background: #F8FBF8;
        display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
      }
      .asc-img-preview-box img { max-height: 110px; max-width: 180px; border-radius: 6px; object-fit: contain; background: #FFFFFF; }
      .asc-img-preview-box.sm img { max-height: 60px; }
      .asc-img-remove {
        border: 1px solid #FCA5A5; background: #FEE2E2; color: #B91C1C;
        font-size: 0.74rem; font-weight: 700; border-radius: 6px;
        padding: 4px 8px; cursor: pointer; font-family: inherit;
      }

      .asc-preview-box {
        margin-bottom: 14px; padding: 14px 16px;
        border: 1.5px dashed #04AA6D; border-radius: 12px;
        background: #F8FFFB;
      }
      .asc-preview-lbl {
        font-size: 0.68rem; font-weight: 800; color: #047857;
        text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;
      }

      .asc-options-editor {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 10px;
      }
      .asc-opt-editor-card {
        border: 1.5px solid #DCE8DE; border-radius: 12px;
        padding: 10px 12px; background: #FAFCFA;
      }
      .asc-opt-editor-card.is-correct { border-color: #16A34A; background: #F0FDF4; }
      .asc-opt-editor-top { margin-bottom: 7px; }
      .asc-correct-radio {
        display: inline-flex; align-items: center; gap: 6px;
        font-size: 0.8rem; font-weight: 700; color: #1E293B; cursor: pointer;
      }
      .asc-correct-radio strong { color: #15803D; }

      .asc-form-actions { display: flex; gap: 10px; flex-wrap: wrap; }
      .asc-btn-primary {
        background: #04AA6D; color: #FFFFFF; border: none;
        border-radius: 8px; padding: 10px 20px;
        font-size: 0.88rem; font-weight: 800; cursor: pointer; font-family: inherit;
      }
      .asc-btn-primary:hover:not(:disabled) { background: #059862; }
      .asc-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
      .asc-btn-secondary {
        background: #FFFFFF; color: #334155;
        border: 1.5px solid #CBD5E1; border-radius: 8px;
        padding: 10px 18px; font-size: 0.86rem; font-weight: 700;
        cursor: pointer; font-family: inherit;
      }

      .asc-items-stack { display: flex; flex-direction: column; gap: 12px; }
      .asc-block-item {
        border: 1.5px solid #E2ECE4; border-radius: 12px;
        padding: 14px 16px; background: #FAFCFA;
      }
      .asc-block-item-top {
        display: flex; justify-content: space-between; align-items: center;
        gap: 10px; flex-wrap: wrap; margin-bottom: 8px;
      }
      .asc-order-badge {
        background: #E2E8F0; color: #334155;
        font-size: 0.72rem; font-weight: 800;
        padding: 2px 8px; border-radius: 99px;
      }
      .asc-type-pill {
        border: 1px solid; font-size: 0.72rem; font-weight: 800;
        padding: 2px 9px; border-radius: 99px;
      }
      .asc-correct-pill {
        background: #DCFCE7; color: #166534;
        font-size: 0.72rem; font-weight: 800;
        padding: 2px 9px; border-radius: 99px;
      }
      .asc-hidden-pill {
        background: #F1F5F9; color: #64748B;
        font-size: 0.7rem; font-weight: 700;
        padding: 2px 8px; border-radius: 99px;
      }
      .asc-mini-btn {
        border: 1px solid; background: #FFFFFF; border-radius: 6px;
        padding: 4px 10px; font-size: 0.75rem; font-weight: 700;
        cursor: pointer; font-family: inherit;
      }
      .asc-mini-btn.edit { border-color: #04AA6D; color: #047857; }
      .asc-mini-btn.edit:hover { background: #ECFDF5; }
      .asc-mini-btn.del { border-color: #FCA5A5; color: #B91C1C; }
      .asc-mini-btn.del:hover { background: #FEE2E2; }

      .asc-block-item-text { font-size: 0.94rem; line-height: 1.75; color: #1E293B; }
      .asc-block-item-img { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
      .asc-block-item-img img { max-height: 180px; max-width: 100%; object-fit: contain; border-radius: 8px; align-self: flex-start; border: 1px solid #E2E8F0; background: #FFFFFF; }
      .asc-block-item-img span { font-size: 0.78rem; color: #64748B; }
      .asc-q-opts-preview { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 5px; margin-top: 8px; }
      .asc-q-opt-line {
        font-size: 0.84rem; padding: 4px 8px; border-radius: 6px;
        background: #FFFFFF; border: 1px solid #E2E8F0;
      }
      .asc-q-opt-line.ok { background: #DCFCE7; border-color: #86EFAC; color: #14532D; font-weight: 700; }
      .asc-q-exp-line {
        margin-top: 8px; font-size: 0.82rem; color: #78350F;
        background: #FFFBEB; border: 1px solid #FDE68A;
        padding: 6px 10px; border-radius: 8px;
      }
      .asc-muted-p { font-size: 0.86rem; color: #64748B; }

      /* Modal */
      .asc-modal-overlay {
        position: fixed; inset: 0; background: rgba(15,23,42,0.55);
        display: flex; align-items: center; justify-content: center;
        padding: 20px; z-index: 200;
      }
      .asc-modal {
        background: #FFFFFF; border-radius: 18px;
        width: 100%; max-width: 480px;
        padding: 24px; box-shadow: 0 20px 60px rgba(0,0,0,0.25);
      }
      .asc-modal h3 { font-size: 1.2rem; font-weight: 800; color: #0F2E14; margin-bottom: 6px; }
      .asc-modal-sub { font-size: 0.84rem; color: #475569; margin-bottom: 14px; }
    `}</style>
  )
}
