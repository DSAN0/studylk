import { useEffect, useRef, useState } from 'react'
import {
  adminCreateDailyQuestion,
  adminDeleteDailyQuestion,
  adminGetCourses,
  adminGetDailyQuestions,
  adminUpdateDailyQuestion,
} from '../../api/api'
import AdminLayout from '../components/AdminLayout'
import MathText from '../../components/MathText'
import MathToolbar from '../../components/MathToolbar'

function todayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const makeEmptyForm = () => ({
  course: '',
  question_text: '',
  question_image: null,
  question_image_preview: null,
  clear_question_image: false,
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_answer: 'A',
  explanation: '',
  explanation_image: null,
  explanation_image_preview: null,
  clear_explanation_image: false,
  active_date: todayISO(),
  is_active: true,
})

function formatErr(err) {
  const d = err?.response?.data
  if (!d) return err?.message || 'Save failed.'
  if (typeof d === 'string') return d
  if (d.detail) return d.detail
  return Object.entries(d)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
    .join(' | ')
}

export default function AdminDailyQuestions() {
  const [courses, setCourses] = useState([])
  const [questions, setQuestions] = useState([])
  const [filterCourse, setFilterCourse] = useState('')
  const [form, setForm] = useState(makeEmptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showPreview, setShowPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const qTextRef = useRef(null)
  const expRef = useRef(null)
  const qImgRef = useRef(null)
  const expImgRef = useRef(null)

  async function refreshData() {
    try {
      const [cRes, qRes] = await Promise.all([
        adminGetCourses(),
        adminGetDailyQuestions(),
      ])
      setCourses(cRes.data || [])
      setQuestions(qRes.data || [])
    } catch (err) {
      setError(formatErr(err))
    }
  }

  useEffect(() => {
    let cancelled = false
    Promise.all([adminGetCourses(), adminGetDailyQuestions()])
      .then(([cRes, qRes]) => {
        if (cancelled) return
        setCourses(cRes.data || [])
        setQuestions(qRes.data || [])
      })
      .catch(err => {
        if (!cancelled) setError(formatErr(err))
      })
    return () => { cancelled = true }
  }, [])

  function setField(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function flash(msg) {
    setSuccess(msg)
    setError('')
    setTimeout(() => setSuccess(prev => (prev === msg ? '' : prev)), 3500)
  }

  function resetForm() {
    setEditingId(null)
    setForm(makeEmptyForm())
    setShowPreview(false)
    if (qImgRef.current) qImgRef.current.value = ''
    if (expImgRef.current) expImgRef.current.value = ''
  }

  function startEdit(q) {
    setEditingId(q.id)
    setForm({
      course: q.course || '',
      question_text: q.question_text || '',
      question_image: null,
      question_image_preview: q.question_image_url || null,
      clear_question_image: false,
      option_a: q.option_a || '',
      option_b: q.option_b || '',
      option_c: q.option_c || '',
      option_d: q.option_d || '',
      correct_answer: q.correct_answer || 'A',
      explanation: q.explanation || '',
      explanation_image: null,
      explanation_image_preview: q.explanation_image_url || null,
      clear_explanation_image: false,
      active_date: q.active_date || todayISO(),
      is_active: q.is_active ?? true,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.course) {
      setError('Please select a course.')
      return
    }
    if (!form.question_text.trim() && !form.question_image && !form.question_image_preview) {
      setError('Please enter question text or upload a question photo.')
      return
    }

    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('course', form.course)
      fd.append('question_text', form.question_text || '')
      fd.append('option_a', form.option_a || '')
      fd.append('option_b', form.option_b || '')
      fd.append('option_c', form.option_c || '')
      fd.append('option_d', form.option_d || '')
      fd.append('correct_answer', form.correct_answer)
      fd.append('explanation', form.explanation || '')
      fd.append('active_date', form.active_date || todayISO())
      fd.append('is_active', form.is_active ? 'true' : 'false')

      if (form.question_image) fd.append('question_image', form.question_image)
      else if (editingId && form.clear_question_image) fd.append('clear_question_image', 'true')

      if (form.explanation_image) fd.append('explanation_image', form.explanation_image)
      else if (editingId && form.clear_explanation_image) fd.append('clear_explanation_image', 'true')

      if (editingId) {
        await adminUpdateDailyQuestion(editingId, fd)
        flash('Daily question updated.')
      } else {
        await adminCreateDailyQuestion(fd)
        flash('Daily question added.')
      }

      resetForm()
      await refreshData()
    } catch (err) {
      setError(formatErr(err))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id) {
    if (!confirm('Delete this daily question?')) return
    try {
      await adminDeleteDailyQuestion(id)
      if (editingId === id) resetForm()
      await refreshData()
      flash('Daily question deleted.')
    } catch (err) {
      setError(formatErr(err))
    }
  }

  const filteredQuestions = filterCourse
    ? questions.filter(q => String(q.course) === String(filterCourse))
    : questions

  return (
    <AdminLayout maxWidth={1120}>
      <style>{`
        .adq-eyebrow { font-size: 0.7rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #04AA6D; margin-bottom: 3px; }
        .adq-h1 { font-family: 'Nunito', sans-serif; font-weight: 900; font-size: clamp(1.5rem, 3vw, 2rem); color: #0F2E14; margin-bottom: 20px; }
        .adq-card { background: #FFFFFF; border: 1.5px solid #DCE8DE; border-radius: 20px; padding: 24px; margin-bottom: 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.03); }
        .adq-card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
        .adq-card-head h2 { font-family: 'Nunito', sans-serif; font-weight: 900; font-size: 1.12rem; color: #0F2E14; }
        .adq-label { display: block; font-size: 0.72rem; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px; }
        .adq-input, .adq-textarea {
          width: 100%; padding: 9px 12px; border-radius: 10px;
          border: 1.5px solid #D5E3D8; background: #FAFCFA; color: #0F172A;
          font-family: 'Noto Sans Sinhala', 'Plus Jakarta Sans', sans-serif;
          font-size: 0.92rem; outline: none;
        }
        .adq-textarea.with-tb { border-radius: 0 0 10px 10px; line-height: 1.7; resize: vertical; }
        .adq-input:focus, .adq-textarea:focus { border-color: #04AA6D; background: #FFFFFF; }
        .adq-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
        .adq-field { margin-bottom: 14px; }
        .adq-btn {
          background: linear-gradient(135deg, #04AA6D, #047857); color: #FFFFFF;
          border: none; border-radius: 50px; padding: 10px 22px;
          font-size: 0.88rem; font-weight: 800; cursor: pointer; font-family: inherit;
        }
        .adq-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .adq-btn-sec {
          background: #FFFFFF; color: #334155; border: 1.5px solid #CBD5E1;
          border-radius: 50px; padding: 9px 18px; font-size: 0.84rem;
          font-weight: 700; cursor: pointer; font-family: inherit;
        }
        .adq-item {
          border: 1.5px solid #E2ECE4; border-radius: 14px; padding: 14px 16px;
          background: #FAFCFA; margin-bottom: 10px;
        }
        .adq-img-prev { margin-top: 8px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .adq-img-prev img { max-height: 100px; border-radius: 8px; border: 1px solid #D5E3D8; }
      `}</style>

      <div className="adq-eyebrow">Admin · Daily Practice</div>
      <h1 className="adq-h1">✏️ Daily Questions</h1>

      {error && (
        <div style={{
          background: '#FEE2E2', border: '1.5px solid #FCA5A5', color: '#991B1B',
          borderRadius: 12, padding: '10px 14px', marginBottom: 16, fontSize: '0.86rem', fontWeight: 600,
        }}>
          ⚠️ {error}
        </div>
      )}
      {success && (
        <div style={{
          background: '#DCFCE7', border: '1.5px solid #86EFAC', color: '#166534',
          borderRadius: 12, padding: '10px 14px', marginBottom: 16, fontSize: '0.86rem', fontWeight: 600,
        }}>
          ✅ {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="adq-card">
        <div className="adq-card-head">
          <h2>{editingId ? 'Edit Daily Question' : 'Add Daily Question (Sinhala, Math & Photo)'}</h2>
          <button
            type="button"
            className="adq-btn-sec"
            onClick={() => setShowPreview(p => !p)}
          >
            {showPreview ? 'Hide Preview' : '👁 Live Preview'}
          </button>
        </div>

        <div className="adq-grid-2">
          <div className="adq-field">
            <label className="adq-label">Course</label>
            <select
              className="adq-input"
              value={form.course}
              onChange={e => setField('course', e.target.value)}
              required
            >
              <option value="">Select course…</option>
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div className="adq-field">
            <label className="adq-label">Active Date</label>
            <input
              type="date"
              className="adq-input"
              value={form.active_date}
              onChange={e => setField('active_date', e.target.value)}
              required
            />
          </div>
        </div>

        <div className="adq-field">
          <label className="adq-label">Question Text (supports Sinhala & LaTeX <code>$…$</code> / <code>$$…$$</code>)</label>
          <MathToolbar
            value={form.question_text}
            onChange={v => setField('question_text', v)}
            inputRef={qTextRef}
          />
          <textarea
            ref={qTextRef}
            rows={3}
            className="adq-textarea with-tb"
            value={form.question_text}
            onChange={e => setField('question_text', e.target.value)}
            placeholder="උදා: $2x + 3 = 11$ නම් $x$ හි අගය කුමක්ද?"
          />
        </div>

        <div className="adq-field">
          <label className="adq-label">Question Photo (optional)</label>
          <input
            ref={qImgRef}
            type="file"
            accept="image/*"
            onChange={e => {
              const file = e.target.files?.[0]
              if (!file) return
              setForm(prev => ({
                ...prev,
                question_image: file,
                question_image_preview: URL.createObjectURL(file),
                clear_question_image: false,
              }))
            }}
          />
          {form.question_image_preview && (
            <div className="adq-img-prev">
              <img src={form.question_image_preview} alt="Preview" />
              <button
                type="button"
                className="adq-btn-sec"
                onClick={() => {
                  setForm(prev => ({
                    ...prev,
                    question_image: null,
                    question_image_preview: null,
                    clear_question_image: true,
                  }))
                  if (qImgRef.current) qImgRef.current.value = ''
                }}
              >
                Remove photo
              </button>
            </div>
          )}
        </div>

        <div className="adq-grid-2">
          {['A', 'B', 'C', 'D'].map(l => (
            <div key={l} className="adq-field">
              <label className="adq-label">Option {l}</label>
              <input
                className="adq-input"
                value={form[`option_${l.toLowerCase()}`]}
                onChange={e => setField(`option_${l.toLowerCase()}`, e.target.value)}
                required
                placeholder={`Option ${l} (Sinhala or $math$)`}
              />
            </div>
          ))}
        </div>

        <div className="adq-grid-2">
          <div className="adq-field">
            <label className="adq-label">Correct Answer</label>
            <select
              className="adq-input"
              value={form.correct_answer}
              onChange={e => setField('correct_answer', e.target.value)}
            >
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
              <option value="D">D</option>
            </select>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer', marginTop: 12 }}>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={e => setField('is_active', e.target.checked)}
              style={{ accentColor: '#04AA6D', width: 16, height: 16 }}
            />
            Active (visible to students)
          </label>
        </div>

        <div className="adq-field">
          <label className="adq-label">Explanation (optional)</label>
          <MathToolbar
            value={form.explanation}
            onChange={v => setField('explanation', v)}
            inputRef={expRef}
          />
          <textarea
            ref={expRef}
            rows={2}
            className="adq-textarea with-tb"
            value={form.explanation}
            onChange={e => setField('explanation', e.target.value)}
            placeholder="පිළිතුර ලැබෙන ආකාරය පැහැදිලි කරන්න…"
          />
        </div>

        <div className="adq-field">
          <label className="adq-label">Explanation Photo (optional)</label>
          <input
            ref={expImgRef}
            type="file"
            accept="image/*"
            onChange={e => {
              const file = e.target.files?.[0]
              if (!file) return
              setForm(prev => ({
                ...prev,
                explanation_image: file,
                explanation_image_preview: URL.createObjectURL(file),
                clear_explanation_image: false,
              }))
            }}
          />
          {form.explanation_image_preview && (
            <div className="adq-img-prev">
              <img src={form.explanation_image_preview} alt="Explanation preview" />
              <button
                type="button"
                className="adq-btn-sec"
                onClick={() => {
                  setForm(prev => ({
                    ...prev,
                    explanation_image: null,
                    explanation_image_preview: null,
                    clear_explanation_image: true,
                  }))
                  if (expImgRef.current) expImgRef.current.value = ''
                }}
              >
                Remove photo
              </button>
            </div>
          )}
        </div>

        {showPreview && (
          <div style={{
            padding: 16, borderRadius: 12, border: '1.5px dashed #04AA6D',
            background: '#F8FFFB', marginBottom: 16,
          }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase', marginBottom: 8 }}>
              Student View Preview
            </div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>
              <MathText text={form.question_text} />
            </div>
            {form.question_image_preview && (
              <img src={form.question_image_preview} alt="Q" style={{ maxHeight: 180, borderRadius: 8, marginBottom: 8 }} />
            )}
            <div className="adq-grid-2">
              {['A', 'B', 'C', 'D'].map(l => (
                <div
                  key={l}
                  style={{
                    padding: '6px 10px', borderRadius: 8,
                    border: `1.5px solid ${form.correct_answer === l ? '#16A34A' : '#CBD5E1'}`,
                    background: form.correct_answer === l ? '#DCFCE7' : '#FFFFFF',
                  }}
                >
                  <strong>{l}.</strong> <MathText text={form[`option_${l.toLowerCase()}`]} />
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="submit" className="adq-btn" disabled={saving}>
            {saving ? 'Saving…' : editingId ? '✓ Update Question' : '+ Add Daily Question'}
          </button>
          {editingId && (
            <button type="button" className="adq-btn-sec" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="adq-card">
        <div className="adq-card-head">
          <h2>All Daily Questions ({filteredQuestions.length})</h2>
          <select
            className="adq-input"
            style={{ width: 'auto', minWidth: 220 }}
            value={filterCourse}
            onChange={e => setFilterCourse(e.target.value)}
          >
            <option value="">All courses</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>

        {filteredQuestions.length === 0 ? (
          <p style={{ color: '#64748B', fontSize: '0.9rem' }}>No daily questions found.</p>
        ) : (
          filteredQuestions.map(q => (
            <div key={q.id} className="adq-item">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span style={{ background: '#E8F5E9', color: '#2E7D32', borderRadius: 50, padding: '2px 9px', fontSize: '0.7rem', fontWeight: 700 }}>
                      {q.courseTitle}
                    </span>
                    <span style={{ background: '#FEF9E7', color: '#92400E', borderRadius: 50, padding: '2px 9px', fontSize: '0.7rem', fontWeight: 700 }}>
                      📅 {q.active_date}
                    </span>
                    <span style={{ background: '#DCFCE7', color: '#166534', borderRadius: 50, padding: '2px 9px', fontSize: '0.7rem', fontWeight: 700 }}>
                      Answer: {q.correct_answer}
                    </span>
                    {!q.is_active && (
                      <span style={{ background: '#E2E8F0', color: '#475569', borderRadius: 50, padding: '2px 9px', fontSize: '0.7rem', fontWeight: 700 }}>
                        Hidden
                      </span>
                    )}
                  </div>
                  {q.question_text && (
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 6 }}>
                      <MathText text={q.question_text} />
                    </div>
                  )}
                  {q.question_image_url && (
                    <img src={q.question_image_url} alt="Question" style={{ maxHeight: 120, borderRadius: 8, marginBottom: 6 }} />
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="adq-btn-sec" onClick={() => startEdit(q)}>Edit</button>
                  <button
                    type="button"
                    onClick={() => remove(q.id)}
                    style={{
                      background: '#FFFBFB', color: '#DC2626', border: '1.5px solid #FCA5A5',
                      borderRadius: 50, padding: '8px 14px', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </section>
    </AdminLayout>
  )
}
