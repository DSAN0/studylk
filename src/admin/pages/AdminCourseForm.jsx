import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  adminCreateCourse,
  adminDeleteCourse,
  adminGetCourseDetail,
  adminGetSubjects,
  adminGetTutors,
  adminUpdateCourse,
} from '../../api/api'
import AdminLayout from '../components/AdminLayout'

const FONT_STACK = "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"

const emptyForm = {
  id: '',
  subject: '',
  teacher: '',
  title: '',
  desc: '',
  schedule: '',
  mode: 'Online',
  language: 'Sinhala',
  duration: '24 months',
  start_date: '',
  seats: 30,
  seats_left: 30,
  price: 'Rs. 3,500 / month',
  rating: 0,
  review_count: 0,
  tag: '',
  tag_color: 'accent',
  features: '',
  is_active: true,
  ordering: 0,
}

const MODE_OPTIONS = ['Online', 'In-person', 'Hybrid']
const LANGUAGE_OPTIONS = ['Sinhala', 'English', 'Tamil']
const TAG_COLORS = [
  { value: 'accent',   label: 'Gold',   bg: '#FEF9E7', color: '#D97706', border: '#FDE68A' },
  { value: 'science',  label: 'Green',  bg: '#F0FDF4', color: '#15803D', border: '#A7F3D0' },
  { value: 'commerce', label: 'Emerald',bg: '#ECFDF5', color: '#047857', border: '#6EE7B7' },
  { value: 'arts',     label: 'Blue',   bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
  { value: 'tech',     label: 'Purple', bg: '#F5F3FF', color: '#7C3AED', border: '#DDD6FE' },
]

function slugifyCourseId(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

function formatApiError(err) {
  const data = err?.response?.data
  if (!data) return err?.message || 'Request failed. Please try again.'
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  if (Array.isArray(data)) return data.join(' ')
  return Object.entries(data)
    .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
    .join(' · ')
}

function clamp(num, min, max) {
  const n = Number(num)
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, Math.round(n)))
}

export default function AdminCourseForm() {
  const { courseId } = useParams()
  const isNew = !courseId || courseId === 'new'
  const navigate = useNavigate()

  const [subjects, setSubjects] = useState([])
  const [tutors, setTutors] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [saving, setSaving] = useState(false)
  const [disableConfirm, setDisableConfirm] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setServerError('')
      setNotFound(false)
      setSuccessMsg('')
      setDisableConfirm(false)
      setFieldErrors({})

      try {
        const [subjectsRes, tutorsRes] = await Promise.all([
          adminGetSubjects(),
          adminGetTutors(),
        ])
        if (cancelled) return

        const activeSubjects = (subjectsRes.data || []).filter(s => s && s.id)
        setSubjects(activeSubjects)
        setTutors(tutorsRes.data || [])

        if (isNew) {
          setForm(emptyForm)
        } else {
          const courseRes = await adminGetCourseDetail(courseId)
          if (cancelled) return
          const c = courseRes.data
          setForm({
            ...emptyForm,
            id: c.id || '',
            subject: c.subject || '',
            teacher: c.teacher ? String(c.teacher) : '',
            title: c.title || '',
            desc: c.desc || '',
            schedule: c.schedule || '',
            mode: c.mode || 'Online',
            language: c.language || 'Sinhala',
            duration: c.duration || '24 months',
            start_date: c.start_date || '',
            seats: c.seats ?? 30,
            seats_left: c.seats_left ?? 30,
            price: c.price || 'Rs. 3,500 / month',
            rating: Number(c.rating ?? 0),
            review_count: Number(c.review_count ?? 0),
            tag: c.tag || '',
            tag_color: TAG_COLORS.some(t => t.value === c.tag_color) ? c.tag_color : 'accent',
            features: Array.isArray(c.features) ? c.features.join('\n') : '',
            is_active: c.is_active ?? true,
            ordering: Number(c.ordering ?? 0),
          })
        }
      } catch (err) {
        if (cancelled) return
        if (err?.response?.status === 404) {
          setNotFound(true)
          setServerError('Course not found.')
        } else {
          setServerError(formatApiError(err))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [courseId, isNew])

  // Group subjects by stream for clean <optgroup> display
  const groupedSubjects = useMemo(() => {
    const groups = {}
    for (const s of subjects) {
      const groupName = s.stream_name || 'Other Subjects'
      if (!groups[groupName]) groups[groupName] = []
      groups[groupName].push(s)
    }
    return Object.entries(groups)
  }, [subjects])

  // Active tutors + currently assigned inactive tutor (so editing never loses selection)
  const selectableTutors = useMemo(() => {
    return tutors.filter(t => t.is_active || String(t.id) === String(form.teacher))
  }, [tutors, form.teacher])

  const selectedSubject = subjects.find(s => s.id === form.subject)
  const selectedTutor = tutors.find(t => String(t.id) === String(form.teacher))
  const tagStyle = TAG_COLORS.find(t => t.value === form.tag_color) || TAG_COLORS[0]
  const parsedFeatures = useMemo(
    () => form.features.split('\n').map(f => f.trim()).filter(Boolean),
    [form.features]
  )

  const seatsNum = Math.max(1, Number(form.seats) || 1)
  const seatsLeftNum = Math.min(seatsNum, Math.max(0, Number(form.seats_left) || 0))
  const filledCount = seatsNum - seatsLeftNum
  const filledPct = Math.round((filledCount / seatsNum) * 100)

  function setField(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
    setSuccessMsg('')
    if (fieldErrors[field]) {
      setFieldErrors(prev => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  function handleGenerateSlug() {
    const slug = slugifyCourseId(form.title)
    if (slug) {
      setField('id', slug)
    }
  }

  function validate() {
    const errs = {}
    const cleanId = form.id.trim()
    if (!cleanId) {
      errs.id = 'Course ID is required.'
    } else if (!/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
      errs.id = 'Use only letters, numbers, hyphens (-) or underscores (_).'
    }
    if (!form.title.trim()) errs.title = 'Course title is required.'
    if (!form.subject) errs.subject = 'Please select a subject.'
    if (!form.teacher || Number(form.teacher) <= 0) errs.teacher = 'Please select a tutor.'
    if (!form.schedule.trim()) errs.schedule = 'Schedule is required.'
    if (!form.start_date.trim()) errs.start_date = 'Start date is required.'
    if (!form.price.trim()) errs.price = 'Price is required.'
    if (!form.duration.trim()) errs.duration = 'Duration is required.'
    if (seatsNum < 1) errs.seats = 'Total seats must be at least 1.'
    if (seatsLeftNum > seatsNum) errs.seats_left = 'Seats remaining cannot exceed total seats.'
    return errs
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')
    setSuccessMsg('')

    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setTimeout(() => {
        document.querySelector('[data-field-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 20)
      return
    }

    const payload = {
      id: form.id.trim(),
      subject: form.subject,
      teacher: Number(form.teacher),
      title: form.title.trim(),
      desc: form.desc.trim(),
      schedule: form.schedule.trim(),
      mode: form.mode,
      language: form.language,
      duration: form.duration.trim(),
      start_date: form.start_date.trim(),
      seats: seatsNum,
      seats_left: seatsLeftNum,
      price: form.price.trim(),
      rating: Math.min(5, Math.max(0, Number(form.rating) || 0)),
      review_count: Math.max(0, Math.round(Number(form.review_count) || 0)),
      tag: form.tag.trim(),
      tag_color: form.tag_color,
      features: parsedFeatures,
      is_active: !!form.is_active,
      ordering: Math.max(0, Math.round(Number(form.ordering) || 0)),
    }

    try {
      setSaving(true)
      if (isNew) {
        const res = await adminCreateCourse(payload)
        const createdId = res.data?.id || payload.id
        navigate(`/admin/courses/${createdId}`, { replace: true })
        setSuccessMsg('Course created successfully! You can now add content in Start Course.')
      } else {
        await adminUpdateCourse(courseId, payload)
        setSuccessMsg('Course changes saved successfully.')
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const data = err?.response?.data
      if (data && typeof data === 'object' && !Array.isArray(data) && !data.detail) {
        const mapped = {}
        for (const [k, v] of Object.entries(data)) {
          mapped[k] = Array.isArray(v) ? v.join(' ') : String(v)
        }
        setFieldErrors(mapped)
      }
      setServerError(formatApiError(err))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActiveStatus(nextActive) {
    if (isNew) {
      setField('is_active', nextActive)
      return
    }
    setSaving(true)
    setServerError('')
    try {
      if (!nextActive) {
        await adminDeleteCourse(courseId)
      } else {
        await adminUpdateCourse(courseId, { is_active: true })
      }
      setField('is_active', nextActive)
      setDisableConfirm(false)
      setSuccessMsg(nextActive ? 'Course reactivated and visible to students.' : 'Course disabled and hidden from students.')
    } catch (err) {
      setServerError(formatApiError(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout maxWidth={1240}>
        <Styles />
        <div className="acf-loading">
          <div className="acf-spinner" />
          <p>Loading course editor…</p>
        </div>
      </AdminLayout>
    )
  }

  if (notFound) {
    return (
      <AdminLayout maxWidth={900}>
        <Styles />
        <div className="acf-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
          <div style={{ fontSize: '2.6rem', marginBottom: 12 }}>🔍</div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: '#0F2E14', marginBottom: 8 }}>
            Course Not Found
          </h2>
          <p style={{ color: '#64748B', fontSize: '0.92rem', marginBottom: 22 }}>
            The course <code>{courseId}</code> could not be found.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="acf-btn-sec" onClick={() => navigate('/admin/dashboard')}>
              ← Back to Dashboard
            </button>
            <button type="button" className="acf-btn-pri" onClick={() => navigate('/admin/courses/new')}>
              + Create New Course
            </button>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout maxWidth={1260}>
      <Styles />

      {/* Header */}
      <div className="acf-header">
        <div>
          <div className="acf-eyebrow">Admin · Courses</div>
          <h1 className="acf-h1">{isNew ? 'Add New Course' : 'Edit Course'}</h1>
          <p className="acf-sub">
            {isNew
              ? 'Create a new course batch with subject, assigned tutor, schedule, seats, and features.'
              : `Editing "${form.title || courseId}" (${courseId})`}
          </p>
        </div>

        <div className="acf-head-actions">
          {/* Active switch */}
          <button
            type="button"
            className={`acf-status-toggle ${form.is_active ? 'on' : 'off'}`}
            onClick={() => setField('is_active', !form.is_active)}
            title="Toggle whether this course is visible to students"
          >
            <span className="acf-switch-track">
              <span className="acf-switch-knob" />
            </span>
            <span>{form.is_active ? 'Active' : 'Inactive'}</span>
          </button>

          {!isNew && (
            <button
              type="button"
              className="acf-btn-outline"
              onClick={() => navigate(`/admin/start-course?course=${encodeURIComponent(courseId)}`)}
            >
              🚀 Manage Topics
            </button>
          )}

          <button
            type="button"
            className="acf-btn-sec"
            onClick={() => navigate('/admin/dashboard')}
          >
            ← Dashboard
          </button>
        </div>
      </div>

      {/* Feedback banners */}
      {serverError && (
        <div className="acf-alert error">
          <span>⚠️ {serverError}</span>
          <button type="button" onClick={() => setServerError('')}>✕</button>
        </div>
      )}
      {successMsg && (
        <div className="acf-alert success">
          <span>✅ {successMsg}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!isNew && (
              <button
                type="button"
                className="acf-alert-link"
                onClick={() => navigate(`/admin/start-course?course=${encodeURIComponent(courseId)}`)}
              >
                Open Start Course →
              </button>
            )}
            <button type="button" onClick={() => setSuccessMsg('')}>✕</button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="acf-layout">
        {/* ── LEFT: Form sections ── */}
        <div className="acf-main">
          {/* 1. Identity */}
          <section className="acf-card">
            <div className="acf-sec-head">
              <span className="acf-sec-icon">🪪</span>
              <div>
                <h2>Course Identity</h2>
                <p>Basic details displayed across the course catalog.</p>
              </div>
            </div>

            <div className="acf-grid-2">
              <div className="acf-field" data-field-error={!!fieldErrors.title}>
                <label className="acf-label" htmlFor="acf-title">
                  Course Title <span className="req">*</span>
                </label>
                <input
                  id="acf-title"
                  type="text"
                  className={`acf-input ${fieldErrors.title ? 'err' : ''}`}
                  value={form.title}
                  onChange={e => setField('title', e.target.value)}
                  placeholder="e.g. Combined Maths — 2026 A/L Theory"
                />
                {fieldErrors.title && <p className="acf-err">⚠ {fieldErrors.title}</p>}
              </div>

              <div className="acf-field" data-field-error={!!fieldErrors.id}>
                <div className="acf-label-row">
                  <label className="acf-label" htmlFor="acf-id" style={{ marginBottom: 0 }}>
                    Course ID (Slug) <span className="req">*</span>
                  </label>
                  {isNew && form.title.trim() && (
                    <button
                      type="button"
                      className="acf-mini-link"
                      onClick={handleGenerateSlug}
                    >
                      Auto-generate
                    </button>
                  )}
                </div>
                <input
                  id="acf-id"
                  type="text"
                  disabled={!isNew}
                  className={`acf-input ${!isNew ? 'disabled' : ''} ${fieldErrors.id ? 'err' : ''}`}
                  value={form.id}
                  onChange={e => setField('id', e.target.value.replace(/\s+/g, '-'))}
                  placeholder="e.g. cm-2026-theory"
                />
                {fieldErrors.id ? (
                  <p className="acf-err">⚠ {fieldErrors.id}</p>
                ) : (
                  <p className="acf-hint">
                    {isNew ? 'Unique URL slug (letters, numbers, - or _). Cannot be changed later.' : 'Course ID cannot be changed after creation.'}
                  </p>
                )}
              </div>

              <div className="acf-field" data-field-error={!!fieldErrors.subject}>
                <label className="acf-label" htmlFor="acf-subject">
                  Subject <span className="req">*</span>
                </label>
                <select
                  id="acf-subject"
                  className={`acf-input ${fieldErrors.subject ? 'err' : ''}`}
                  value={form.subject}
                  onChange={e => setField('subject', e.target.value)}
                >
                  <option value="">Select subject…</option>
                  {groupedSubjects.map(([streamName, items]) => (
                    <optgroup key={streamName} label={streamName}>
                      {items.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.icon ? `${s.icon} ` : ''}{s.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {fieldErrors.subject && <p className="acf-err">⚠ {fieldErrors.subject}</p>}
              </div>

              <div className="acf-field" data-field-error={!!fieldErrors.teacher}>
                <div className="acf-label-row">
                  <label className="acf-label" htmlFor="acf-teacher" style={{ marginBottom: 0 }}>
                    Assigned Tutor <span className="req">*</span>
                  </label>
                  <button
                    type="button"
                    className="acf-mini-link"
                    onClick={() => navigate('/admin/tutors')}
                  >
                    + Manage Tutors
                  </button>
                </div>
                <select
                  id="acf-teacher"
                  className={`acf-input ${fieldErrors.teacher ? 'err' : ''}`}
                  value={form.teacher}
                  onChange={e => setField('teacher', e.target.value)}
                >
                  <option value="">Select tutor…</option>
                  {selectableTutors.map(t => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name}{!t.is_active ? ' (Inactive)' : ''}
                    </option>
                  ))}
                </select>
                {fieldErrors.teacher && <p className="acf-err">⚠ {fieldErrors.teacher}</p>}
              </div>
            </div>

            <div className="acf-field" style={{ marginBottom: 0 }}>
              <label className="acf-label" htmlFor="acf-desc">Course Description</label>
              <textarea
                id="acf-desc"
                rows={3}
                className="acf-textarea"
                value={form.desc}
                onChange={e => setField('desc', e.target.value)}
                placeholder="Brief overview shown on the course detail page (supports Sinhala & English)…"
              />
            </div>
          </section>

          {/* 2. Schedule & Delivery */}
          <section className="acf-card">
            <div className="acf-sec-head">
              <span className="acf-sec-icon">📅</span>
              <div>
                <h2>Schedule &amp; Delivery</h2>
                <p>Class timing, fee, medium, and learning mode.</p>
              </div>
            </div>

            <div className="acf-grid-2">
              <div className="acf-field" data-field-error={!!fieldErrors.schedule}>
                <label className="acf-label" htmlFor="acf-schedule">
                  Schedule <span className="req">*</span>
                </label>
                <input
                  id="acf-schedule"
                  type="text"
                  className={`acf-input ${fieldErrors.schedule ? 'err' : ''}`}
                  value={form.schedule}
                  onChange={e => setField('schedule', e.target.value)}
                  placeholder="Saturdays · 2:00 PM – 5:00 PM"
                />
                {fieldErrors.schedule && <p className="acf-err">⚠ {fieldErrors.schedule}</p>}
              </div>

              <div className="acf-field" data-field-error={!!fieldErrors.start_date}>
                <label className="acf-label" htmlFor="acf-start">
                  Start Date <span className="req">*</span>
                </label>
                <input
                  id="acf-start"
                  type="text"
                  className={`acf-input ${fieldErrors.start_date ? 'err' : ''}`}
                  value={form.start_date}
                  onChange={e => setField('start_date', e.target.value)}
                  placeholder="e.g. January 2027"
                />
                {fieldErrors.start_date && <p className="acf-err">⚠ {fieldErrors.start_date}</p>}
              </div>

              <div className="acf-field" data-field-error={!!fieldErrors.duration}>
                <label className="acf-label" htmlFor="acf-duration">
                  Duration <span className="req">*</span>
                </label>
                <input
                  id="acf-duration"
                  type="text"
                  className={`acf-input ${fieldErrors.duration ? 'err' : ''}`}
                  value={form.duration}
                  onChange={e => setField('duration', e.target.value)}
                  placeholder="24 months"
                />
                {fieldErrors.duration && <p className="acf-err">⚠ {fieldErrors.duration}</p>}
              </div>

              <div className="acf-field" data-field-error={!!fieldErrors.price}>
                <label className="acf-label" htmlFor="acf-price">
                  Course Fee <span className="req">*</span>
                </label>
                <input
                  id="acf-price"
                  type="text"
                  className={`acf-input ${fieldErrors.price ? 'err' : ''}`}
                  value={form.price}
                  onChange={e => setField('price', e.target.value)}
                  placeholder="Rs. 3,500 / month"
                />
                {fieldErrors.price && <p className="acf-err">⚠ {fieldErrors.price}</p>}
              </div>
            </div>

            <div className="acf-grid-2" style={{ marginTop: 4 }}>
              <div className="acf-field" style={{ marginBottom: 0 }}>
                <span className="acf-label">Class Mode</span>
                <div className="acf-chip-group">
                  {MODE_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      className={`acf-chip-btn ${form.mode === opt ? 'active' : ''}`}
                      onClick={() => setField('mode', opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="acf-field" style={{ marginBottom: 0 }}>
                <span className="acf-label">Language Medium</span>
                <div className="acf-chip-group">
                  {LANGUAGE_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      className={`acf-chip-btn ${form.language === opt ? 'active' : ''}`}
                      onClick={() => setField('language', opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Capacity */}
          <section className="acf-card">
            <div className="acf-sec-head">
              <span className="acf-sec-icon">💺</span>
              <div>
                <h2>Seats &amp; Capacity</h2>
                <p>Manage total batch limit and remaining available seats.</p>
              </div>
            </div>

            <div className="acf-grid-2">
              <div className="acf-field">
                <span className="acf-label">Total Seats</span>
                <div className="acf-stepper">
                  <button
                    type="button"
                    onClick={() => {
                      const next = clamp(seatsNum - 1, 1, 1000)
                      setField('seats', next)
                      if (seatsLeftNum > next) setField('seats_left', next)
                    }}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={form.seats}
                    onChange={e => {
                      const raw = e.target.value
                      if (raw === '') { setField('seats', ''); return }
                      const next = clamp(raw, 1, 1000)
                      setField('seats', next)
                      if (seatsLeftNum > next) setField('seats_left', next)
                    }}
                    onBlur={() => {
                      const fixed = clamp(form.seats || 1, 1, 1000)
                      setField('seats', fixed)
                      if (seatsLeftNum > fixed) setField('seats_left', fixed)
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = clamp(seatsNum + 1, 1, 1000)
                      setField('seats', next)
                    }}
                  >
                    +
                  </button>
                </div>
                {fieldErrors.seats && <p className="acf-err">⚠ {fieldErrors.seats}</p>}
              </div>

              <div className="acf-field">
                <span className="acf-label">Seats Remaining</span>
                <div className="acf-stepper">
                  <button
                    type="button"
                    onClick={() => setField('seats_left', clamp(seatsLeftNum - 1, 0, seatsNum))}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={seatsNum}
                    value={form.seats_left}
                    onChange={e => {
                      const raw = e.target.value
                      if (raw === '') { setField('seats_left', ''); return }
                      setField('seats_left', clamp(raw, 0, seatsNum))
                    }}
                    onBlur={() => setField('seats_left', clamp(form.seats_left === '' ? 0 : form.seats_left, 0, seatsNum))}
                  />
                  <button
                    type="button"
                    onClick={() => setField('seats_left', clamp(seatsLeftNum + 1, 0, seatsNum))}
                  >
                    +
                  </button>
                </div>
                <p className="acf-hint">Cannot exceed {seatsNum} total seats.</p>
                {fieldErrors.seats_left && <p className="acf-err">⚠ {fieldErrors.seats_left}</p>}
              </div>
            </div>

            <div className="acf-cap-bar-wrap">
              <div className="acf-cap-meta">
                <span>Batch Occupancy</span>
                <strong>{filledCount} / {seatsNum} filled ({filledPct}%)</strong>
              </div>
              <div className="acf-cap-track">
                <div
                  className="acf-cap-fill"
                  style={{
                    width: `${filledPct}%`,
                    background: seatsLeftNum === 0
                      ? '#EF4444'
                      : filledPct >= 80
                        ? '#F59E0B'
                        : '#04AA6D',
                  }}
                />
              </div>
            </div>
          </section>

          {/* 4. Tag & Display */}
          <section className="acf-card">
            <div className="acf-sec-head">
              <span className="acf-sec-icon">🏷️</span>
              <div>
                <h2>Tag, Rating &amp; Ordering</h2>
                <p>Optional highlight badge and catalog display settings.</p>
              </div>
            </div>

            <div className="acf-grid-2">
              <div className="acf-field">
                <label className="acf-label" htmlFor="acf-tag">Tag Label (optional)</label>
                <input
                  id="acf-tag"
                  type="text"
                  className="acf-input"
                  value={form.tag}
                  onChange={e => setField('tag', e.target.value)}
                  placeholder="e.g. Most Popular / New Batch"
                />
              </div>

              <div className="acf-field">
                <span className="acf-label">Tag Color</span>
                <div className="acf-chip-group">
                  {TAG_COLORS.map(tc => {
                    const active = form.tag_color === tc.value
                    return (
                      <button
                        key={tc.value}
                        type="button"
                        onClick={() => setField('tag_color', tc.value)}
                        className="acf-color-chip"
                        style={{
                          background: active ? tc.bg : '#FFFFFF',
                          color: active ? tc.color : '#475569',
                          borderColor: active ? tc.color : '#D5E3D8',
                          fontWeight: active ? 800 : 600,
                        }}
                      >
                        <span className="acf-swatch" style={{ background: tc.color }} />
                        {tc.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="acf-field" style={{ marginBottom: 0 }}>
                <label className="acf-label" htmlFor="acf-rating">
                  Rating ({Number(form.rating || 0).toFixed(1)} / 5.0)
                </label>
                <input
                  id="acf-rating"
                  type="range"
                  min={0}
                  max={5}
                  step={0.1}
                  value={form.rating}
                  onChange={e => setField('rating', Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#04AA6D', marginTop: 8 }}
                />
              </div>

              <div className="acf-grid-2" style={{ gap: 12 }}>
                <div className="acf-field" style={{ marginBottom: 0 }}>
                  <label className="acf-label" htmlFor="acf-reviews">Review Count</label>
                  <input
                    id="acf-reviews"
                    type="number"
                    min={0}
                    className="acf-input"
                    value={form.review_count}
                    onChange={e => setField('review_count', e.target.value)}
                  />
                </div>
                <div className="acf-field" style={{ marginBottom: 0 }}>
                  <label className="acf-label" htmlFor="acf-ordering">Order</label>
                  <input
                    id="acf-ordering"
                    type="number"
                    min={0}
                    className="acf-input"
                    value={form.ordering}
                    onChange={e => setField('ordering', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 5. Features */}
          <section className="acf-card">
            <div className="acf-sec-head">
              <span className="acf-sec-icon">✅</span>
              <div>
                <h2>Course Features</h2>
                <p>Enter one feature per line. Shown on the course details page.</p>
              </div>
            </div>

            <div className="acf-field" style={{ marginBottom: 0 }}>
              <textarea
                rows={5}
                className="acf-textarea"
                value={form.features}
                onChange={e => setField('features', e.target.value)}
                placeholder={'Live interactive classes\nSinhala & arithmetic notes\nWeekly practice quizzes\nFull recorded archive'}
              />
            </div>
          </section>

          {/* Bottom actions */}
          <div className="acf-footer-actions">
            <div>
              {!isNew && (
                form.is_active ? (
                  disableConfirm ? (
                    <div className="acf-confirm-row">
                      <span>Disable this course?</span>
                      <button
                        type="button"
                        className="acf-btn-danger"
                        disabled={saving}
                        onClick={() => handleToggleActiveStatus(false)}
                      >
                        Yes, Disable
                      </button>
                      <button
                        type="button"
                        className="acf-btn-sec sm"
                        onClick={() => setDisableConfirm(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="acf-btn-danger-outline"
                      onClick={() => setDisableConfirm(true)}
                    >
                      🚫 Disable Course
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    className="acf-btn-outline"
                    disabled={saving}
                    onClick={() => handleToggleActiveStatus(true)}
                  >
                    ✓ Reactivate Course
                  </button>
                )
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="acf-btn-sec"
                onClick={() => navigate('/admin/dashboard')}
              >
                Cancel
              </button>
              <button type="submit" className="acf-btn-pri" disabled={saving}>
                {saving
                  ? 'Saving…'
                  : isNew
                    ? '+ Create Course'
                    : '✓ Save Changes'}
              </button>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Live Student Card Preview ── */}
        <aside className="acf-preview-col">
          <div className="acf-preview-card">
            <div className="acf-prev-eyebrow">Live Student Preview</div>

            <div className="acf-prev-badges">
              {selectedSubject && (
                <span className="acf-prev-badge green">
                  {selectedSubject.icon ? `${selectedSubject.icon} ` : ''}{selectedSubject.name}
                </span>
              )}
              {form.tag.trim() && (
                <span
                  className="acf-prev-badge"
                  style={{
                    background: tagStyle.bg,
                    color: tagStyle.color,
                    borderColor: tagStyle.border,
                  }}
                >
                  {form.tag.trim()}
                </span>
              )}
              {!form.is_active && (
                <span className="acf-prev-badge muted">Inactive</span>
              )}
            </div>

            <h3 className="acf-prev-title">
              {form.title.trim() || 'Course Title Preview'}
            </h3>

            <p className="acf-prev-tutor">
              {selectedTutor
                ? `${selectedTutor.avatar || '👨‍🏫'} ${selectedTutor.name}`
                : '👨‍🏫 Select a tutor'}
            </p>

            {form.desc.trim() && (
              <p className="acf-prev-desc">{form.desc.trim()}</p>
            )}

            <div className="acf-prev-meta">
              <div><span>📅</span> {form.schedule.trim() || 'Schedule not set'}</div>
              <div><span>💻</span> {form.mode} · {form.language}</div>
              <div><span>⏳</span> {form.duration.trim() || 'Duration'} · Starts {form.start_date.trim() || 'TBD'}</div>
            </div>

            <div className="acf-prev-price-row">
              <strong>{form.price.trim() || 'Fee TBD'}</strong>
              <span className={`acf-prev-seats ${seatsLeftNum === 0 ? 'full' : ''}`}>
                {seatsLeftNum === 0 ? 'Batch Full' : `${seatsLeftNum}/${seatsNum} seats left`}
              </span>
            </div>

            {parsedFeatures.length > 0 && (
              <ul className="acf-prev-features">
                {parsedFeatures.slice(0, 6).map((f, i) => (
                  <li key={i}>
                    <span>✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </form>
    </AdminLayout>
  )
}

function Styles() {
  return (
    <style>{`
      .acf-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 50vh;
        gap: 12px;
        color: #4A6A4A;
        font-weight: 700;
        font-family: ${FONT_STACK};
      }
      .acf-spinner {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 3px solid #D1FAE5;
        border-top-color: #04AA6D;
        animation: acfSpin 0.8s linear infinite;
      }
      @keyframes acfSpin { to { transform: rotate(360deg); } }

      .acf-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 22px;
        font-family: ${FONT_STACK};
      }
      .acf-eyebrow {
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        color: #04AA6D;
        margin-bottom: 3px;
      }
      .acf-h1 {
        font-family: 'Nunito', sans-serif;
        font-weight: 900;
        font-size: clamp(1.6rem, 3vw, 2.15rem);
        color: #0F2E14;
        line-height: 1.15;
      }
      .acf-sub { font-size: 0.88rem; color: #5A705E; margin-top: 4px; }
      .acf-head-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

      .acf-status-toggle {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        border-radius: 99px;
        border: 1.5px solid #D5E3D8;
        background: #FFFFFF;
        font-size: 0.8rem;
        font-weight: 700;
        color: #475569;
        cursor: pointer;
        font-family: inherit;
      }
      .acf-status-toggle.on { border-color: #6EE7B7; background: #ECFDF5; color: #047857; }
      .acf-switch-track {
        width: 32px;
        height: 18px;
        border-radius: 99px;
        background: #CBD5E1;
        position: relative;
        transition: background 0.2s;
      }
      .acf-status-toggle.on .acf-switch-track { background: #04AA6D; }
      .acf-switch-knob {
        position: absolute;
        top: 2px;
        left: 2px;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #FFFFFF;
        box-shadow: 0 1px 3px rgba(0,0,0,0.2);
        transition: transform 0.2s;
      }
      .acf-status-toggle.on .acf-switch-knob { transform: translateX(14px); }

      .acf-alert {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        border-radius: 12px;
        font-size: 0.87rem;
        font-weight: 600;
        margin-bottom: 18px;
        font-family: ${FONT_STACK};
      }
      .acf-alert button {
        background: none;
        border: none;
        color: inherit;
        font-weight: 900;
        cursor: pointer;
        font-size: 0.95rem;
      }
      .acf-alert.error { background: #FEE2E2; border: 1.5px solid #FCA5A5; color: #991B1B; }
      .acf-alert.success { background: #DCFCE7; border: 1.5px solid #86EFAC; color: #166534; }
      .acf-alert-link {
        background: #166534 !important;
        color: #FFFFFF !important;
        padding: 5px 12px !important;
        border-radius: 99px;
        font-size: 0.76rem !important;
      }

      .acf-layout {
        display: grid;
        grid-template-columns: 1fr 330px;
        gap: 20px;
        align-items: start;
        font-family: ${FONT_STACK};
      }
      @media (max-width: 1080px) {
        .acf-layout { grid-template-columns: 1fr; }
        .acf-preview-col { position: static !important; }
      }

      .acf-main { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
      .acf-card {
        background: #FFFFFF;
        border: 1.5px solid #DCE8DE;
        border-radius: 20px;
        padding: 22px 24px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.03);
      }
      .acf-sec-head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 18px;
        padding-bottom: 12px;
        border-bottom: 1px solid #EEF4EF;
      }
      .acf-sec-icon {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        background: #ECFDF5;
        border: 1px solid #A7F3D0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.15rem;
        flex-shrink: 0;
      }
      .acf-sec-head h2 { font-family: 'Nunito', sans-serif; font-size: 1.08rem; font-weight: 900; color: #0F2E14; }
      .acf-sec-head p { font-size: 0.78rem; color: #64748B; }

      .acf-grid-2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px 16px;
      }
      @media (max-width: 680px) {
        .acf-grid-2 { grid-template-columns: 1fr; }
      }

      .acf-field { margin-bottom: 14px; }
      .acf-label-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
        gap: 8px;
      }
      .acf-label {
        display: block;
        font-size: 0.72rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #475569;
        margin-bottom: 6px;
      }
      .req { color: #DC2626; }
      .acf-mini-link {
        background: none;
        border: none;
        color: #047857;
        font-size: 0.72rem;
        font-weight: 800;
        cursor: pointer;
        padding: 0;
        font-family: inherit;
      }
      .acf-mini-link:hover { text-decoration: underline; }

      .acf-input, .acf-textarea {
        width: 100%;
        padding: 10px 13px;
        border-radius: 10px;
        border: 1.5px solid #D5E3D8;
        background: #FAFCFA;
        color: #0F172A;
        font-family: ${FONT_STACK};
        font-size: 0.92rem;
        outline: none;
        transition: border-color 0.16s, box-shadow 0.16s;
      }
      .acf-textarea { resize: vertical; line-height: 1.65; }
      .acf-input:focus, .acf-textarea:focus {
        border-color: #04AA6D;
        background: #FFFFFF;
        box-shadow: 0 0 0 3px rgba(4,170,109,0.14);
      }
      .acf-input.err { border-color: #DC2626; background: #FFFBFB; }
      .acf-input.disabled { background: #F1F5F9; color: #64748B; cursor: not-allowed; }
      .acf-hint { font-size: 0.72rem; color: #64748B; margin-top: 5px; }
      .acf-err { font-size: 0.74rem; color: #DC2626; font-weight: 700; margin-top: 5px; }

      .acf-chip-group { display: flex; flex-wrap: wrap; gap: 7px; }
      .acf-chip-btn {
        padding: 7px 14px;
        border-radius: 99px;
        border: 1.5px solid #D5E3D8;
        background: #FFFFFF;
        color: #475569;
        font-size: 0.82rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.14s;
      }
      .acf-chip-btn:hover { border-color: #04AA6D; color: #047857; }
      .acf-chip-btn.active {
        background: linear-gradient(135deg, #04AA6D, #047857);
        border-color: transparent;
        color: #FFFFFF;
        box-shadow: 0 3px 10px rgba(4,170,109,0.25);
      }
      .acf-color-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 99px;
        border: 1.5px solid #D5E3D8;
        font-size: 0.78rem;
        cursor: pointer;
        font-family: inherit;
      }
      .acf-swatch { width: 9px; height: 9px; border-radius: 50%; }

      .acf-stepper {
        display: inline-flex;
        align-items: center;
        border: 1.5px solid #D5E3D8;
        border-radius: 10px;
        overflow: hidden;
        background: #FFFFFF;
      }
      .acf-stepper button {
        width: 38px;
        height: 38px;
        border: none;
        background: #F1F5F2;
        color: #0F2E14;
        font-size: 1.15rem;
        font-weight: 800;
        cursor: pointer;
      }
      .acf-stepper button:hover { background: #DCFCE7; }
      .acf-stepper input {
        width: 68px;
        height: 38px;
        border: none;
        text-align: center;
        font-family: inherit;
        font-size: 0.94rem;
        font-weight: 800;
        color: #0F172A;
        outline: none;
      }

      .acf-cap-bar-wrap { margin-top: 8px; padding-top: 14px; border-top: 1px solid #EEF4EF; }
      .acf-cap-meta {
        display: flex;
        justify-content: space-between;
        font-size: 0.78rem;
        color: #475569;
        margin-bottom: 6px;
      }
      .acf-cap-track { height: 8px; background: #E2ECE4; border-radius: 99px; overflow: hidden; }
      .acf-cap-fill { height: 100%; border-radius: 99px; transition: width 0.25s ease; }

      .acf-footer-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding: 16px 20px;
        background: #FFFFFF;
        border: 1.5px solid #DCE8DE;
        border-radius: 16px;
      }
      .acf-confirm-row { display: flex; align-items: center; gap: 8px; font-size: 0.84rem; font-weight: 700; color: #991B1B; }

      .acf-btn-pri {
        background: linear-gradient(135deg, #04AA6D, #047857);
        color: #FFFFFF;
        border: none;
        border-radius: 99px;
        padding: 10px 24px;
        font-size: 0.9rem;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
        box-shadow: 0 4px 14px rgba(4,170,109,0.28);
      }
      .acf-btn-pri:hover:not(:disabled) { opacity: 0.94; }
      .acf-btn-pri:disabled { opacity: 0.6; cursor: not-allowed; }
      .acf-btn-sec {
        background: #FFFFFF;
        color: #334155;
        border: 1.5px solid #CBD5E1;
        border-radius: 99px;
        padding: 9px 18px;
        font-size: 0.86rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .acf-btn-sec.sm { padding: 6px 12px; font-size: 0.78rem; }
      .acf-btn-sec:hover { background: #F1F5F9; }
      .acf-btn-outline {
        background: #ECFDF5;
        color: #047857;
        border: 1.5px solid #6EE7B7;
        border-radius: 99px;
        padding: 9px 16px;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .acf-btn-outline:hover { background: #D1FAE5; }
      .acf-btn-danger-outline {
        background: #FFFBFB;
        color: #DC2626;
        border: 1.5px solid #FCA5A5;
        border-radius: 99px;
        padding: 8px 16px;
        font-size: 0.82rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .acf-btn-danger-outline:hover { background: #FEE2E2; }
      .acf-btn-danger {
        background: #DC2626;
        color: #FFFFFF;
        border: none;
        border-radius: 99px;
        padding: 7px 14px;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }

      /* Live Preview */
      .acf-preview-col { position: sticky; top: 88px; }
      .acf-preview-card {
        background: #FFFFFF;
        border: 1.5px solid #A7F3D0;
        border-radius: 22px;
        padding: 22px;
        box-shadow: 0 8px 28px rgba(4,170,109,0.09);
      }
      .acf-prev-eyebrow {
        font-size: 0.68rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #04AA6D;
        margin-bottom: 12px;
      }
      .acf-prev-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; min-height: 22px; }
      .acf-prev-badge {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 99px;
        border: 1px solid #C8E6C9;
      }
      .acf-prev-badge.green { background: #E8F5E9; color: #2E7D32; }
      .acf-prev-badge.muted { background: #F1F5F9; color: #64748B; border-color: #CBD5E1; }
      .acf-prev-title {
        font-family: 'Noto Sans Sinhala', 'Nunito', sans-serif;
        font-size: 1.18rem;
        font-weight: 900;
        color: #0F2E14;
        line-height: 1.3;
        margin-bottom: 6px;
      }
      .acf-prev-tutor { font-size: 0.84rem; font-weight: 700; color: #4A6A4A; margin-bottom: 10px; }
      .acf-prev-desc { font-size: 0.82rem; color: #64748B; line-height: 1.55; margin-bottom: 14px; }
      .acf-prev-meta {
        display: flex;
        flex-direction: column;
        gap: 5px;
        font-size: 0.8rem;
        color: #334155;
        padding: 12px 0;
        border-top: 1px solid #EEF4EF;
        border-bottom: 1px solid #EEF4EF;
        margin-bottom: 14px;
      }
      .acf-prev-price-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }
      .acf-prev-price-row strong {
        font-family: 'Nunito', sans-serif;
        font-size: 1.15rem;
        font-weight: 900;
        color: #047857;
      }
      .acf-prev-seats {
        font-size: 0.72rem;
        font-weight: 800;
        padding: 3px 9px;
        border-radius: 99px;
        background: #ECFDF5;
        color: #047857;
      }
      .acf-prev-seats.full { background: #FEE2E2; color: #DC2626; }
      .acf-prev-features {
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.8rem;
        color: #334155;
      }
      .acf-prev-features li { display: flex; gap: 7px; align-items: flex-start; }
      .acf-prev-features li span:first-child { color: #04AA6D; font-weight: 900; }
    `}</style>
  )
}
